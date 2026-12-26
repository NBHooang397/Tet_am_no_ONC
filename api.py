import base64
import gc
import io
import json
import logging
from pathlib import Path

import numpy as np
from PIL import Image
from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

logging.getLogger("streamlit").setLevel(logging.ERROR)

import chart  # noqa: E402
import palette as pal_mod  # noqa: E402
import processor  # noqa: E402

ROOT = Path(__file__).parent
MODELS_DIR = ROOT / "models"
DIST_DIR = ROOT / "frontend" / "dist"


def _rgb_to_hex(rgb):
    r, g, b = (int(v) for v in rgb)
    return f"#{r:02X}{g:02X}{b:02X}"


def _format_palette(pal_list):
    out = []
    for c in pal_list:
        rgb = [int(v) for v in c["rgb"]]
        out.append(
            {
                "code": str(c["code"]),
                "id": str(c.get("id", c["code"])),
                "name": str(c["name"]),
                "rgb": rgb,
                "hex": _rgb_to_hex(rgb),
                "is_clear": bool(c.get("is_clear", False)),
            }
        )
    return out


def _normalize_palette_for_python(pal_list):
    return [
        {
            "code": str(c["code"]),
            "id": str(c.get("id", c["code"])),
            "name": str(c["name"]),
            "rgb": tuple(int(v) for v in c["rgb"]),
            "is_clear": bool(c.get("is_clear", False)),
        }
        for c in pal_list
    ]


def _rgba_to_data_url(rgba, max_side=320):
    img = Image.fromarray(rgba, mode="RGBA")
    img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _array_to_data_url(arr, mode="RGB", max_side=720, resample=Image.Resampling.LANCZOS):
    img = Image.fromarray(arr, mode=mode)
    img.thumbnail((max_side, max_side), resample)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}", img.width, img.height


def _parse_bool(val, default=False):
    if val is None:
        return default
    return str(val).strip().lower() in ("1", "true", "yes", "on")


def _parse_int(val, default, lo=None, hi=None):
    try:
        v = int(float(val))
    except (TypeError, ValueError):
        v = default
    if lo is not None:
        v = max(lo, v)
    if hi is not None:
        v = min(hi, v)
    return v


def _parse_float(val, default, lo=None, hi=None):
    try:
        v = float(val)
    except (TypeError, ValueError):
        v = default
    if lo is not None:
        v = max(lo, v)
    if hi is not None:
        v = min(hi, v)
    return v


async def health(request: Request):
    models = sorted(p.name for p in MODELS_DIR.glob("*.onnx")) if MODELS_DIR.exists() else []
    try:
        has_u2net = any(
            p.exists()
            for p in (
                MODELS_DIR / "u2netp.onnx",
                MODELS_DIR / "u2net.onnx",
                Path.home() / ".u2net" / "u2netp.onnx",
                Path.home() / ".u2net" / "u2net.onnx",
            )
        )
    except OSError:
        has_u2net = False
    return JSONResponse(
        {
            "status": "ok",
            "models": models,
            "hasU2net": has_u2net,
            "styles": list(processor.STYLES.keys()),
            "sketchModes": processor.SKETCH_MODES,
            "calibrated": pal_mod.CALIBRATION_FILE.exists(),
        }
    )


async def get_palette(request: Request):
    return JSONResponse({"palette": _format_palette(pal_mod.all_colors())})


async def segment_image(request: Request):
    try:
        form = await request.form()
        upload = form.get("file")
        if upload is None:
            return JSONResponse({"error": "Thiếu file ảnh tải lên."}, status_code=400)
        file_bytes = await upload.read()
        if not file_bytes:
            return JSONResponse({"error": "File ảnh rỗng."}, status_code=400)

        bg_threshold = _parse_float(form.get("bg_threshold"), 0.5, 0.1, 0.9)
        warning = None
        try:
            orig_rgb, auto_alpha = processor.load_and_segment(file_bytes, True)
        except Exception as exc:
            warning = f"Chưa tách nền tự động được ({exc}). Bạn có thể dùng cọ để tô giữ/xóa trực tiếp."
            orig_rgb, auto_alpha = processor.load_and_segment(file_bytes, False)

        mask_arr = processor.apply_mask_ops(auto_alpha, bg_threshold, [])
        if not (mask_arr > 16).any():
            mask_arr = np.full_like(auto_alpha, 255)
            warning = "Ngưỡng tách nền quá cao làm mất đối tượng. Đã tạm giữ toàn bộ ảnh."

        orig_url, w, h = _array_to_data_url(orig_rgb, mode="RGB", max_side=720, resample=Image.Resampling.LANCZOS)
        mask_url, _, _ = _array_to_data_url(mask_arr, mode="L", max_side=720, resample=Image.Resampling.NEAREST)

        return JSONResponse(
            {
                "origImage": orig_url,
                "maskImage": mask_url,
                "width": w,
                "height": h,
                "warning": warning,
            }
        )
    except Exception as exc:
        logging.exception("Error segmenting image")
        return JSONResponse({"error": f"Lỗi tách nền ảnh: {exc}"}, status_code=500)
    finally:
        gc.collect()


async def process_image(request: Request):
    try:
        form = await request.form()
        upload = form.get("file")
        if upload is None:
            return JSONResponse({"error": "Thiếu file ảnh tải lên."}, status_code=400)
        file_bytes = await upload.read()
        if not file_bytes:
            return JSONResponse({"error": "File ảnh rỗng."}, status_code=400)

        mode = str(form.get("mode", "chibi")).strip().lower()
        grid_w = _parse_int(form.get("grid_w"), 29, 12, 100)
        bead_mm = _parse_float(form.get("bead_mm"), 2.6, 1.0, 10.0)
        remove_bg = _parse_bool(form.get("remove_bg"), True)
        bg_threshold = _parse_float(form.get("bg_threshold"), 0.5, 0.1, 0.9)
        use_image_colors = _parse_bool(form.get("use_image_colors"), False)

        raw_disabled = form.get("disabled_codes", '["19"]')
        try:
            parsed_disabled = json.loads(raw_disabled) if raw_disabled else []
            disabled_codes = {str(x) for x in parsed_disabled}
        except (json.JSONDecodeError, TypeError):
            disabled_codes = {"19"}

        if not use_image_colors and len(disabled_codes) >= len(pal_mod.all_colors()):
            return JSONResponse(
                {"error": "Bạn đã tắt toàn bộ 24 màu. Hãy giữ lại ít nhất 1 màu."},
                status_code=400,
            )

        outline_mode = str(form.get("outline_mode", "auto")).strip().lower()
        if outline_mode not in ("auto", "off", "on"):
            outline_mode = "auto"
        outline_code = str(form.get("outline_code", "24")).strip()

        sketch_mode = str(form.get("sketch_mode", processor.SKETCH_FULL))
        if sketch_mode not in processor.SKETCH_MODES:
            sketch_mode = processor.SKETCH_FULL

        # Luôn dùng chế độ Ảnh thật sắc nét (không AI)
        style = processor.DIRECT
        preset = processor.STYLES[style]

        contrast = _parse_float(form.get("contrast"), preset["contrast"], 0.5, 2.0)
        saturation = _parse_float(form.get("saturation"), preset["saturation"], 0.2, 2.2)
        brightness = _parse_int(form.get("brightness"), 0, -60, 60)
        dither = _parse_bool(form.get("dither"), False)
        cleanup = _parse_bool(form.get("cleanup"), True)
        cols_1to1 = _parse_int(form.get("cols_1to1"), 0, 0, 120)
        rows_1to1 = _parse_int(form.get("rows_1to1"), 0, 0, 120)

        custom_mask_upload = form.get("custom_mask")
        custom_mask_bytes = None
        if custom_mask_upload is not None and hasattr(custom_mask_upload, "read"):
            raw_mask = await custom_mask_upload.read()
            if raw_mask:
                custom_mask_bytes = raw_mask

        bg_warning = None
        if custom_mask_bytes is not None:
            orig_rgb, auto_alpha = processor.load_and_segment(file_bytes, False)
            mask_img = Image.open(io.BytesIO(custom_mask_bytes)).convert("L")
            mask_resized = mask_img.resize((orig_rgb.shape[1], orig_rgb.shape[0]), Image.Resampling.NEAREST)
            edited_alpha = (np.array(mask_resized, dtype=np.uint8) >= 128).astype(np.uint8) * 255
        else:
            try:
                orig_rgb, auto_alpha = processor.load_and_segment(file_bytes, remove_bg)
            except Exception as exc:
                if remove_bg:
                    bg_warning = f"Không tách được nền ({exc}). Đang giữ ảnh gốc."
                    orig_rgb, auto_alpha = processor.load_and_segment(file_bytes, False)
                else:
                    raise
            edited_alpha = processor.apply_mask_ops(auto_alpha, bg_threshold, [])

        if brightness != 0:
            shifted = orig_rgb.astype(np.float32) + brightness * 1.8
            orig_rgb = np.clip(shifted, 0, 255).astype(np.uint8)

        if not (edited_alpha > 16).any():
            edited_alpha = np.full_like(auto_alpha, 255)
            bg_warning = "Vùng tách nền quá nhỏ làm mất đối tượng. Đã tạm giữ toàn bộ ảnh."

        cropped_rgba = processor.compose_cropped_rgba(orig_rgb, edited_alpha)
        cutout_preview = _rgba_to_data_url(cropped_rgba, max_side=320)

        method_label = mode
        est_mae = None

        if mode == "1to1":
            tight_rgb, tight_alpha = processor.tight_crop_to_beads(
                cropped_rgba[..., :3], cropped_rgba[..., 3]
            )
            if cols_1to1 <= 0 or rows_1to1 <= 0:
                cols_1to1, rows_1to1, est_mae = processor.optimize_pixel_grid(tight_rgb, tight_alpha)
            snapped_rgba = np.dstack([tight_rgb, tight_alpha])
            idx, pal, pieces = processor.build_pixel_1to1_plan(
                snapped_rgba,
                cols_1to1,
                rows_1to1,
                disabled_codes=disabled_codes,
                use_image_colors=use_image_colors,
            )
            method_label = f"Pixel 1:1 ({cols_1to1}×{rows_1to1})"
        elif mode == "photo":
            _mid, method_label, idx, pal, pieces = processor.build_bead_plan(
                cropped_rgba,
                grid_w=grid_w,
                style=style,
                strength=preset["strength"],
                contrast=contrast,
                saturation=saturation,
                keep_brightness=True,
                smooth=preset["smooth"],
                kmeans_k=10,
                detail_boost=preset["detail_boost"],
                edge_darken=preset["edge_darken"],
                dither=0.35 if dither else float(preset["dither"]),
                disabled_codes=disabled_codes,
                use_ciede2000=True,
                use_despeckle=cleanup,
                protect_details=True,
                remove_small=cleanup,
                keep_largest=False,
                enable_outline=(outline_mode == "on"),
                outline_thickness=1,
                outline_code=outline_code,
                outline_conn=4,
                max_colors=None,
                min_beads=1,
                mini_mode=False,
                protect_accents=True,
                internal_lines=0.0,
                sketch_mode=sketch_mode,
                sketch_fill_code="19",
            )
        else:
            idx, pal, pieces, _outlined = processor.build_chibi_plan(
                cropped_rgba,
                fixed_grid_w=grid_w,
                disabled_codes=disabled_codes,
                sketch_mode=sketch_mode,
                is_mini=True,
                outline_mode=outline_mode,
                outline_code=outline_code,
                use_image_colors=use_image_colors,
            )
            method_label = "Chibi / Đồ vật 2D (SLIC + CIEDE2000)"

        if not (idx >= 0).any():
            return JSONResponse(
                {"error": "Không tạo được hạt nào. Thử tắt tách nền hoặc tăng kích thước lưới."},
                status_code=400,
            )

        pal_fmt = _format_palette(pal)
        h, w = int(idx.shape[0]), int(idx.shape[1])
        total_beads = int((idx >= 0).sum())
        colors_used = int(sum(1 for i in range(len(pal)) if (idx == i).any()))
        est_minutes = list(processor.estimate_minutes(total_beads, colors_used, bead_mm))
        summary = processor.summarize(idx, pal, fixed_24=(not use_image_colors))

        return JSONResponse(
            {
                "width": w,
                "height": h,
                "grid": idx.flatten().astype(int).tolist(),
                "palette": pal_fmt,
                "totalBeads": total_beads,
                "colorsUsed": colors_used,
                "estMinutes": est_minutes,
                "pieces": int(pieces),
                "summary": summary,
                "cutoutPreview": cutout_preview,
                "methodLabel": method_label,
                "detectedGrid": {"cols": cols_1to1, "rows": rows_1to1, "mae": est_mae}
                if mode == "1to1"
                else None,
                "warning": bg_warning,
            }
        )
    except Exception as exc:
        logging.exception("Error processing image")
        return JSONResponse({"error": f"Lỗi xử lý ảnh: {exc}"}, status_code=500)
    finally:
        gc.collect()


async def export_pdf(request: Request):
    try:
        body = await request.json()
        w = int(body["width"])
        h = int(body["height"])
        grid = np.array(body["grid"], dtype=int).reshape((h, w))
        pal = _normalize_palette_for_python(body["palette"])
        bead_mm = float(body.get("bead_mm", 2.6))
        true_scale = bool(body.get("true_scale", False))
        pdf_bytes = chart.make_pdf(grid, pal, bead_mm, true_scale)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="TetXua_BanVe_{w}x{h}.pdf"'},
        )
    except Exception as exc:
        logging.exception("Error exporting PDF")
        return JSONResponse({"error": f"Lỗi xuất PDF: {exc}"}, status_code=500)
    finally:
        gc.collect()


async def export_png(request: Request):
    try:
        body = await request.json()
        w = int(body["width"])
        h = int(body["height"])
        grid = np.array(body["grid"], dtype=int).reshape((h, w))
        pal = _normalize_palette_for_python(body["palette"])
        img = chart.render_chart(grid, pal)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return Response(
            content=buf.getvalue(),
            media_type="image/png",
            headers={"Content-Disposition": f'attachment; filename="TetXua_BanVe_{w}x{h}.png"'},
        )
    except Exception as exc:
        logging.exception("Error exporting PNG")
        return JSONResponse({"error": f"Lỗi xuất PNG: {exc}"}, status_code=500)
    finally:
        gc.collect()


routes = [
    Route("/api/health", health, methods=["GET"]),
    Route("/api/palette", get_palette, methods=["GET"]),
    Route("/api/segment", segment_image, methods=["POST"]),
    Route("/api/process", process_image, methods=["POST"]),
    Route("/api/export/pdf", export_pdf, methods=["POST"]),
    Route("/api/export/png", export_png, methods=["POST"]),
]

if DIST_DIR.exists():
    routes.append(Mount("/", StaticFiles(directory=str(DIST_DIR), html=True), name="static"))

class StaticCacheMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        path = request.url.path
        if request.method == "GET" and response.status_code == 200:
            if path.startswith("/assets/"):
                response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
            elif path == "/logo-onc.jpg":
                response.headers["Cache-Control"] = "public, max-age=86400"
            elif path in ("/", "/index.html"):
                response.headers["Cache-Control"] = "no-cache"
        return response


app = Starlette(
    routes=routes,
    middleware=[
        Middleware(
            CORSMiddleware,
            allow_origins=["*"],
            allow_methods=["*"],
            allow_headers=["*"],
        ),
        Middleware(GZipMiddleware, minimum_size=500),
        Middleware(StaticCacheMiddleware),
    ],
)
