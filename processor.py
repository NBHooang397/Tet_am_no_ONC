import io
import os
import urllib.request
from collections import Counter
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageOps
from skimage.color import deltaE_ciede2000, rgb2lab
from skimage.morphology import skeletonize
from palette import all_colors, get_active_palette

LOW_MEMORY_MODE = os.environ.get("LOW_MEMORY_MODE") == "1"

try:
    import streamlit as st  # type: ignore
except ImportError:
    st = None

if st is not None and not LOW_MEMORY_MODE:
    _cache_resource = st.cache_resource
    _cache_data = st.cache_data
else:
    def _cache_resource(func):
        return lru_cache(maxsize=1)(func)

    def _cache_data(*_args, **_kwargs):
        def _decorator(func):
            return func
        return _decorator

MODELS = Path(__file__).parent / "models"
U2NET_URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net.onnx"
U2NETP_URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx"

DIRECT = "Ảnh thật sắc nét (không AI – khuyên dùng)"
PORTRAIT = "Chân dung rõ nét (không AI – giữ mắt mũi)"
KMEANS = "Phẳng màu K-Means (không AI, thương mại được)"
SMOOTH = "Làm mịn cơ bản (không AI)"

SKETCH_FULL = "Đầy đủ (truyền thống)"
SKETCH_HOLLOW = "Phác thảo nét (để trống mảng lớn)"
SKETCH_TWO_STEP = "Phác thảo 2 bước (khung nét + lấp trong suốt/trắng)"
SKETCH_MODES = [SKETCH_FULL, SKETCH_HOLLOW, SKETCH_TWO_STEP]

STYLES = {
    DIRECT: {
        "file": None, "strength": 1.00, "contrast": 1.05, "saturation": 1.10,
        "detail_boost": 0.45, "edge_darken": 0.35, "dither": 0.00, "smooth": 1,
    },
    PORTRAIT: {
        "file": None, "strength": 1.00, "contrast": 1.05, "saturation": 1.05,
        "detail_boost": 0.50, "edge_darken": 0.45, "dither": 0.25, "smooth": 1,
    },
    KMEANS: {
        "file": None, "strength": 1.00, "contrast": 1.05, "saturation": 1.08,
        "detail_boost": 0.25, "edge_darken": 0.20, "dither": 0.00, "smooth": 2,
    },
    SMOOTH: {
        "file": None, "strength": 1.00, "contrast": 1.00, "saturation": 1.00,
        "detail_boost": 0.00, "edge_darken": 0.00, "dither": 0.00, "smooth": 2,
    },
    "Hayao – hoạt hình hoa lá, cây cỏ": {
        "file": "Hayao.onnx", "strength": 1.00, "contrast": 1.05, "saturation": 1.10,
        "detail_boost": 0.15, "edge_darken": 0.15, "dither": 0.00, "smooth": 1,
    },
    "Shinkai – hoạt hình phong cảnh": {
        "file": "Shinkai.onnx", "strength": 1.00, "contrast": 1.15, "saturation": 1.15,
        "detail_boost": 0.15, "edge_darken": 0.15, "dither": 0.00, "smooth": 1,
    },
    "Paprika – hoạt hình màu đậm": {
        "file": "Paprika.onnx", "strength": 0.85, "contrast": 1.00, "saturation": 1.00,
        "detail_boost": 0.15, "edge_darken": 0.15, "dither": 0.00, "smooth": 1,
    },
    "Chân dung hoạt hình (face_paint)": {
        "file": "face_paint_512_v2.onnx", "strength": 1.00, "contrast": 1.10, "saturation": 1.05,
        "detail_boost": 0.15, "edge_darken": 0.15, "dither": 0.00, "smooth": 1,
    },
}

_BAYER_4X4 = (
    np.array(
        [
            [0, 8, 2, 10],
            [12, 4, 14, 6],
            [3, 11, 1, 9],
            [15, 7, 13, 5],
        ],
        dtype=np.float32,
    )
    / 16.0
    - 0.46875
)  # căn giữa về xấp xỉ [-0.5, +0.5]


@_cache_resource
def u2net_session():
    """Tải (nếu chưa có) và nạp trực tiếp mô hình tách nền u2netp.onnx / u2net.onnx bằng onnxruntime."""
    prefer_lite = os.environ.get("USE_U2NETP") == "1"
    candidates = [
        MODELS / "u2netp.onnx",
        Path.home() / ".u2net" / "u2netp.onnx",
        MODELS / "u2net.onnx",
        Path.home() / ".u2net" / "u2net.onnx",
    ]
    if not prefer_lite:
        candidates = [
            MODELS / "u2netp.onnx",
            MODELS / "u2net.onnx",
            Path.home() / ".u2net" / "u2netp.onnx",
            Path.home() / ".u2net" / "u2net.onnx",
        ]

    model_path = None
    for cand in candidates:
        try:
            if cand.exists():
                model_path = cand
                break
        except OSError:
            continue

    if model_path is None:
        target_name = "u2netp.onnx" if prefer_lite else "u2net.onnx"
        target_url = U2NETP_URL if prefer_lite else U2NET_URL
        cache_model = Path.home() / ".u2net" / target_name
        cache_model.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = cache_model.with_suffix(".onnx.part")
        try:
            urllib.request.urlretrieve(target_url, tmp_path)
            tmp_path.replace(cache_model)
        except Exception as exc:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            raise RuntimeError(
                f"Không tự tải được mô hình tách nền {target_name} ({exc}). "
                f"Bạn hãy tải thủ công từ {target_url} và đặt vào thư mục models/{target_name}."
            ) from exc
        model_path = cache_model
    opts = ort.SessionOptions()
    if LOW_MEMORY_MODE:
        opts.intra_op_num_threads = 1
        opts.inter_op_num_threads = 1
        opts.enable_cpu_mem_arena = False
        opts.enable_mem_pattern = False
    return ort.InferenceSession(str(model_path), sess_options=opts, providers=["CPUExecutionProvider"])


def remove_background(img):
    """Tách nền ảnh RGBA bằng U2Net chạy trực tiếp trên onnxruntime (không cần rembg)."""
    session = u2net_session()
    rgb = img.convert("RGB").resize((320, 320), Image.Resampling.LANCZOS)
    arr = np.asarray(rgb, dtype=np.float32)
    arr = arr / max(float(arr.max()), 1e-6)
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    arr = ((arr - mean) / std).transpose(2, 0, 1)[None]

    input_name = session.get_inputs()[0].name
    out = session.run(None, {input_name: arr})[0]
    pred = out[:, 0, :, :]
    p_min, p_max = float(pred.min()), float(pred.max())
    pred = (pred - p_min) / max(p_max - p_min, 1e-6)
    mask_arr = (pred[0] * 255.0).clip(0, 255).astype(np.uint8)
    mask = Image.fromarray(mask_arr, mode="L").resize(img.size, Image.Resampling.LANCZOS)

    result = img.convert("RGBA")
    alpha = ImageChops.darker(result.getchannel("A"), mask)
    result.putalpha(alpha)
    return result


@_cache_resource
def onnx_session(path):
    opts = ort.SessionOptions()
    if LOW_MEMORY_MODE:
        opts.intra_op_num_threads = 1
        opts.inter_op_num_threads = 1
        opts.enable_cpu_mem_arena = False
        opts.enable_mem_pattern = False
    return ort.InferenceSession(path, sess_options=opts, providers=["CPUExecutionProvider"])


@_cache_data(max_entries=5)
def load_and_segment(data, remove_bg):
    """Đọc ảnh, xoay EXIF, tách nền và giữ nguyên RGB gốc để người dùng khôi phục vùng bị xóa nhầm."""
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGBA")
    max_dim = 960 if LOW_MEMORY_MODE else 1600
    img.thumbnail((max_dim, max_dim))
    orig_rgb = np.array(img.convert("RGB"), dtype=np.uint8)
    if remove_bg:
        seg = remove_background(img)
        auto_alpha = np.array(seg.getchannel("A"), dtype=np.uint8)
    else:
        auto_alpha = np.array(img.getchannel("A"), dtype=np.uint8)
    return orig_rgb, auto_alpha


def apply_mask_ops(base_alpha, threshold, ops):
    """Áp dụng ngưỡng tách nền và chuỗi thao tác giữ lại / xóa đi (tọa độ chuẩn hóa 0..1)."""
    h, w = base_alpha.shape
    mask = (base_alpha >= int(round(threshold * 255))).astype(np.uint8) * 255
    for op in ops or ():
        val = 255 if op.get("mode") == "keep" else 0
        op_type = op.get("type")
        if op_type == "box":
            x0, y0, x1, y1 = op["coords"]
            ix0 = max(0, min(w, int(round(min(x0, x1) * w))))
            ix1 = max(0, min(w, int(round(max(x0, x1) * w))))
            iy0 = max(0, min(h, int(round(min(y0, y1) * h))))
            iy1 = max(0, min(h, int(round(max(y0, y1) * h))))
            if ix1 > ix0 and iy1 > iy0:
                mask[iy0:iy1, ix0:ix1] = val
        elif op_type == "lasso":
            pts = op.get("coords") or []
            if len(pts) >= 3:
                arr = np.array(
                    [[int(round(x * w)), int(round(y * h))] for x, y in pts],
                    dtype=np.int32,
                )
                arr[:, 0] = np.clip(arr[:, 0], 0, max(0, w - 1))
                arr[:, 1] = np.clip(arr[:, 1], 0, max(0, h - 1))
                cv2.fillPoly(mask, [arr], val)
    return mask


def compose_cropped_rgba(orig_rgb, edited_alpha):
    """Ghép ảnh RGB gốc với mặt nạ đã chỉnh sửa và cắt sát vùng đối tượng."""
    rgba = np.dstack([orig_rgb, edited_alpha])
    ys, xs = np.where(edited_alpha > 16)
    if ys.size == 0 or xs.size == 0:
        return rgba
    return rgba[int(ys.min()):int(ys.max()) + 1, int(xs.min()):int(xs.max()) + 1]


def render_mask_overlay(orig_rgb, edited_alpha, max_side=640):
    """Tạo ảnh xem trước tách nền: vùng phông phủ đỏ tối, mép đối tượng viền xanh lá."""
    h, w = edited_alpha.shape
    scale = min(1.0, max_side / max(h, w))
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    rgb_s = cv2.resize(orig_rgb, (nw, nh), interpolation=cv2.INTER_AREA) if scale < 1.0 else orig_rgb.copy()
    alpha_s = cv2.resize(edited_alpha, (nw, nh), interpolation=cv2.INTER_NEAREST) if scale < 1.0 else edited_alpha

    fg = alpha_s >= 128
    overlay = rgb_s.astype(np.float32)
    tint = np.array([150.0, 35.0, 35.0], dtype=np.float32)
    overlay[~fg] = overlay[~fg] * 0.30 + tint * 0.70
    out = np.clip(overlay, 0, 255).astype(np.uint8)

    contours, _ = cv2.findContours(fg.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if contours:
        cv2.drawContours(out, contours, -1, (45, 235, 95), thickness=2)
    return out


@_cache_data(max_entries=5)
def cut_out(data, remove_bg):
    """Đọc ảnh, xoay theo EXIF, tách nền, cắt sát chủ thể. Trả về mảng RGBA."""
    orig_rgb, auto_alpha = load_and_segment(data, remove_bg)
    return compose_cropped_rgba(orig_rgb, auto_alpha)


def _pad_to_multiple(rgb, multiple=32, min_side=256):
    """Pad ảnh phía phải/dưới để không làm méo tỉ lệ khi đưa vào AnimeGAN."""
    h, w = rgb.shape[:2]
    target_h = max(min_side, ((h + multiple - 1) // multiple) * multiple)
    target_w = max(min_side, ((w + multiple - 1) // multiple) * multiple)
    pad_b = target_h - h
    pad_r = target_w - w
    if pad_b == 0 and pad_r == 0:
        return rgb
    border_type = cv2.BORDER_REFLECT_101 if (pad_b < h and pad_r < w) else cv2.BORDER_REPLICATE
    return cv2.copyMakeBorder(rgb, 0, pad_b, 0, pad_r, borderType=border_type)


@_cache_data(max_entries=10)
def run_animegan(rgb, path, max_side=512):
    """Chạy AnimeGANv2 ONNX có pad giữ nguyên tỉ lệ (hỗ trợ cả đầu vào cố định và động)."""
    session = onnx_session(path)
    meta = session.get_inputs()[0]
    nchw = len(meta.shape) == 4 and meta.shape[1] == 3
    exp_h, exp_w = (meta.shape[2], meta.shape[3]) if nchw else (meta.shape[1], meta.shape[2])

    h, w = rgb.shape[:2]
    if isinstance(exp_h, int) and isinstance(exp_w, int):
        scale = min(exp_w / w, exp_h / h)
        nw = max(1, min(exp_w, round(w * scale)))
        nh = max(1, min(exp_h, round(h * scale)))
        interp = cv2.INTER_AREA if scale <= 1.0 else cv2.INTER_CUBIC
        resized = cv2.resize(rgb, (nw, nh), interpolation=interp)
        pad_b = exp_h - nh
        pad_r = exp_w - nw
        if pad_b > 0 or pad_r > 0:
            border_type = cv2.BORDER_REFLECT_101 if (pad_b < nh and pad_r < nw) else cv2.BORDER_REPLICATE
            padded = cv2.copyMakeBorder(resized, 0, pad_b, 0, pad_r, borderType=border_type)
        else:
            padded = resized
    else:
        scale = min(1.0, max_side / max(w, h))
        nw = max(1, round(w * scale))
        nh = max(1, round(h * scale))
        resized = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_AREA)
        padded = _pad_to_multiple(resized, multiple=32, min_side=256)

    x = padded.astype(np.float32) / 127.5 - 1.0
    x = x.transpose(2, 0, 1)[None] if nchw else x[None]
    y = session.run(None, {meta.name: x})[0][0]
    if nchw:
        y = y.transpose(1, 2, 0)
    y = np.clip((y + 1.0) * 127.5, 0, 255).astype(np.uint8)
    cropped = y[:nh, :nw]
    return cv2.resize(cropped, (w, h), interpolation=cv2.INTER_CUBIC)


def _kmeans_flatten(rgb, k=16):
    """Gom mảng màu phẳng bằng K-Means (không AI, phù hợp mục đích thương mại)."""
    pixels = rgb.reshape(-1, 3).astype(np.float32)
    k = max(2, min(k, len(pixels)))
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    _, labels, centers = cv2.kmeans(pixels, k, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
    centers = np.clip(centers, 0, 255).astype(np.uint8)
    return centers[labels.flatten()].reshape(rgb.shape)


def enhance_details(rgb, amount):
    """Tăng tương phản cục bộ (CLAHE kênh L) và làm nét (Unsharp Mask) trước khi chia lưới."""
    if amount <= 0:
        return rgb
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    l_chan, a_chan, b_chan = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=1.0 + 2.5 * float(amount), tileGridSize=(8, 8))
    l_clahe = clahe.apply(l_chan)
    l_blend = np.clip(l_chan * (1.0 - 0.65 * amount) + l_clahe * (0.65 * amount), 0, 255).astype(np.uint8)
    enhanced = cv2.cvtColor(cv2.merge([l_blend, a_chan, b_chan]), cv2.COLOR_LAB2RGB)

    blur = cv2.GaussianBlur(enhanced, (0, 0), sigmaX=1.2 + 0.8 * float(amount))
    sharpen_w = 0.75 * float(amount)
    return cv2.addWeighted(enhanced, 1.0 + sharpen_w, blur, -sharpen_w, 0)


def simplify(
    rgba,
    style,
    strength,
    contrast,
    saturation,
    keep_brightness,
    smooth,
    kmeans_k=16,
    detail_boost=0.0,
):
    """Trả về (ảnh RGB trung gian, tên phương pháp thực tế đã dùng, có dùng AI hay không)."""
    a = rgba[..., 3:].astype(np.float32) / 255.0
    rgb = (rgba[..., :3] * a + 255 * (1 - a)).astype(np.uint8)
    file = STYLES[style]["file"]
    used_ai = bool(file) and (MODELS / file).exists()
    method_label = style

    if used_ai:
        out = run_animegan(rgb, str(MODELS / file)).astype(np.float32)
        if keep_brightness:
            weight = a[..., 0]
            total = max(weight.sum(), 1.0)
            before = (rgb.mean(axis=2) * weight).sum() / total
            after = (out.mean(axis=2) * weight).sum() / total
            out = out * (before / max(after, 1.0))
        rgb = np.clip(out * strength + rgb * (1 - strength), 0, 255).astype(np.uint8)
    elif style == KMEANS:
        filtered = rgb
        for _ in range(smooth):
            filtered = cv2.bilateralFilter(filtered, 9, 75, 75)
        out = _kmeans_flatten(filtered, k=kmeans_k).astype(np.float32)
        rgb = np.clip(out * strength + rgb * (1 - strength), 0, 255).astype(np.uint8)
        method_label = KMEANS
    elif style in (DIRECT, PORTRAIT):
        # Giữ biên sắc nét, chỉ khử nhiễu bề mặt nhẹ theo thanh trượt smooth
        filtered = rgb
        d_val = 5 if style == PORTRAIT else 7
        sigma_c = 35 if style == PORTRAIT else 45
        for _ in range(smooth):
            filtered = cv2.bilateralFilter(filtered, d_val, sigma_c, 45)
        rgb = filtered
        method_label = style
    else:
        for _ in range(smooth):
            rgb = cv2.bilateralFilter(rgb, 9, 75, 75)
        method_label = SMOOTH

    if detail_boost > 0:
        rgb = enhance_details(rgb, detail_boost)

    img = ImageEnhance.Contrast(Image.fromarray(rgb)).enhance(contrast)
    return np.array(ImageEnhance.Color(img).enhance(saturation)), method_label, used_ai


def to_grid(rgb, alpha, grid_w):
    """Thu nhỏ theo trọng số alpha để nền không lem vào viền."""
    h, w = alpha.shape
    size = (grid_w, max(1, round(grid_w * h / w)))
    a = alpha.astype(np.float32) / 255.0
    small_a = cv2.resize(a, size, interpolation=cv2.INTER_AREA)
    small = cv2.resize(rgb.astype(np.float32) * a[..., None], size, interpolation=cv2.INTER_AREA)
    small = small / np.maximum(small_a, 1e-6)[..., None]
    return np.clip(small, 0, 255), small_a >= 0.5


def clean_silhouette(alpha, grid_w):
    """Làm gọn hình bóng (loại răng cưa vụn) cho bản tối giản trước khi thu nhỏ."""
    h, w = alpha.shape
    fg = (alpha >= 128).astype(np.uint8) * 255
    orig_area = int((fg > 0).sum())
    if orig_area == 0:
        return alpha
    k = max(3, min(15, int(round(0.45 * (w / max(1, grid_w))))))
    if k % 2 == 0:
        k += 1
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    cleaned = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, kernel)
    cleaned = cv2.morphologyEx(cleaned, cv2.MORPH_OPEN, kernel)
    if int((cleaned > 0).sum()) >= 0.75 * orig_area:
        return cleaned
    return alpha


def to_grid_mini(rgb, alpha, grid_w, k_clusters=8):
    """Thu nhỏ bản tối giản theo Màu chủ đạo (Mode) + Điểm nổi bật (Saliency Override)."""
    h, w = alpha.shape
    grid_h = max(1, round(grid_w * h / w))

    # Tăng nhẹ độ tách màu riêng cho bản mini
    img_enh = ImageEnhance.Contrast(Image.fromarray(rgb)).enhance(1.08)
    rgb_enh = np.array(ImageEnhance.Color(img_enh).enhance(1.15), dtype=np.uint8)

    # Thu nhỏ tạm về tối đa 320px để K-Means chạy nhanh mà vẫn giữ nét chi tiết
    scale = min(1.0, 320.0 / max(h, w))
    ww, wh = max(grid_w, round(w * scale)), max(grid_h, round(h * scale))
    work_rgb = cv2.resize(rgb_enh, (ww, wh), interpolation=cv2.INTER_AREA)
    work_alpha = cv2.resize(alpha, (ww, wh), interpolation=cv2.INTER_NEAREST)
    work_rgb_smooth = cv2.bilateralFilter(work_rgb, 7, 45, 45)

    fg_w = work_alpha >= 128
    small = np.zeros((grid_h, grid_w, 3), dtype=np.float32)
    mask = np.zeros((grid_h, grid_w), dtype=bool)
    if not fg_w.any():
        return small, mask

    # Gom mảng màu phẳng K-Means chỉ trên vùng đối tượng
    fg_pixels = work_rgb_smooth[fg_w].astype(np.float32)
    k = max(2, min(int(max(6, k_clusters)), len(fg_pixels)))
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    _, labels_fg, centers = cv2.kmeans(fg_pixels, k, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
    centers = np.clip(centers, 0, 255).astype(np.float32)
    label_map = np.full((wh, ww), -1, dtype=np.int32)
    label_map[fg_w] = labels_fg.flatten()

    # Bản đồ điểm nổi bật cục bộ (mắt, lỗ mũi, nhụy hoa, nét tương phản cao)
    gray = cv2.cvtColor(work_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    sigma = max(1.5, ww / max(1, grid_w) * 1.1)
    blur = cv2.GaussianBlur(gray, (0, 0), sigmaX=sigma)
    sal = np.abs(gray - blur)
    sal_vals = sal[fg_w]
    sal_thr = float(np.percentile(sal_vals, 92)) if sal_vals.size > 0 else 0.0

    ys = np.linspace(0, wh, grid_h + 1, dtype=int)
    xs = np.linspace(0, ww, grid_w + 1, dtype=int)
    for r in range(grid_h):
        y0 = int(ys[r])
        y1 = max(y0 + 1, int(ys[r + 1]))
        for c in range(grid_w):
            x0 = int(xs[c])
            x1 = max(x0 + 1, int(xs[c + 1]))
            cell_fg = fg_w[y0:y1, x0:x1]
            total = cell_fg.size
            fg_count = int(cell_fg.sum())
            if fg_count == 0 or fg_count / total < 0.45:
                continue
            mask[r, c] = True

            cell_sal = sal[y0:y1, x0:x1][cell_fg]
            hi_mask = cell_sal >= sal_thr if sal_thr > 1e-3 else np.zeros(fg_count, dtype=bool)
            if hi_mask.sum() >= max(1, int(np.ceil(0.12 * fg_count))):
                cell_rgb = work_rgb[y0:y1, x0:x1][cell_fg]
                small[r, c] = cell_rgb[hi_mask].mean(axis=0)
            else:
                cell_lbl = label_map[y0:y1, x0:x1][cell_fg]
                vals, cnts = np.unique(cell_lbl, return_counts=True)
                dom = int(vals[cnts.argmax()])
                small[r, c] = centers[dom]

    return np.clip(small, 0, 255), mask


def extract_detail_grid(rgb, alpha, grid_size):
    """Trích xuất bản đồ nét tối (gân lá, mí mắt, sống mũi, nếp gấp) theo block max-pooling."""
    grid_w, grid_h = grid_size
    h, w = alpha.shape
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)

    sigma = max(1.5, w / max(1, grid_w) * 1.1)
    blur = cv2.GaussianBlur(gray, (0, 0), sigmaX=sigma)
    valley = np.clip(blur - gray, 0.0, 255.0)

    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    grad = cv2.magnitude(gx, gy) * 0.25

    fg = (alpha >= 128).astype(np.uint8)
    erode_k = max(3, int(round(max(1.0, w / max(1, grid_w)) * 0.8)))
    if erode_k % 2 == 0:
        erode_k += 1
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (erode_k, erode_k))
    interior = cv2.erode(fg, kernel)
    if not interior.any():
        interior = fg

    score = (0.75 * valley + 0.25 * grad) * interior.astype(np.float32)

    ys = np.linspace(0, h, grid_h + 1, dtype=int)
    xs = np.linspace(0, w, grid_w + 1, dtype=int)
    pooled = np.zeros((grid_h, grid_w), dtype=np.float32)
    for r in range(grid_h):
        y0 = int(ys[r])
        y1 = max(y0 + 1, int(ys[r + 1]))
        for c in range(grid_w):
            x0 = int(xs[c])
            x1 = max(x0 + 1, int(xs[c + 1]))
            pooled[r, c] = float(score[y0:y1, x0:x1].max())

    nz = pooled[pooled > 0]
    if nz.size == 0:
        return pooled
    ref = max(float(np.percentile(nz, 98)), 1e-6)
    return np.clip(pooled / ref, 0.0, 1.0)


def apply_edge_darkening(small, detail_grid, strength):
    """Làm đậm/tối nhẹ các ô hạt nằm trên đường nét đặc thù bên trong chủ thể."""
    if strength <= 0:
        return small
    excess = np.clip((detail_grid - 0.28) / 0.72, 0.0, 1.0)
    factor = 1.0 - float(strength) * 0.55 * excess
    return np.clip(small * factor[..., None], 0.0, 255.0)


def apply_bayer_dither(small, strength):
    """Pha màu chuyển sắc có thứ tự (Bayer 4x4) để vùng da/cánh hoa mềm hơn với 24 màu."""
    if strength <= 0:
        return small
    h, w = small.shape[:2]
    tile = np.tile(_BAYER_4X4, ((h + 3) // 4, (w + 3) // 4))[:h, :w]
    offset = tile * (float(strength) * 42.0)
    return np.clip(small + offset[..., None], 0.0, 255.0)


def clean_mask(mask, remove_small, keep_largest):
    """Xóa cụm dưới 3 hạt (nối 4 hướng). Trả về (mặt nạ, số mảnh còn lại)."""
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=4)
    keep = list(range(1, n))
    if remove_small:
        keep = [i for i in keep if stats[i, cv2.CC_STAT_AREA] >= 3]
    if keep_largest and keep:
        keep = [max(keep, key=lambda i: stats[i, cv2.CC_STAT_AREA])]
    return np.isin(labels, keep), len(keep)


def count_pieces(idx):
    """Đếm số mảnh rời nhau (nối 4 hướng) trên lưới hạt hiện tại."""
    n, _, _, _ = cv2.connectedComponentsWithStats((idx >= 0).astype(np.uint8), connectivity=4)
    return max(0, n - 1)


def map_colors(small, mask, disabled_codes=None, use_ciede2000=True):
    """Trả về (lưới chỉ số màu, -1 là ô trống; danh sách màu đang bật)."""
    palette, pal_lab = get_active_palette(disabled_codes)
    idx = np.full(mask.shape, -1, dtype=int)
    if not palette or not mask.any():
        return idx, palette

    lab = rgb2lab(small / 255.0)
    pixels = lab[mask]
    if use_ciede2000:
        dist = deltaE_ciede2000(pixels[:, None, :], pal_lab[None, :, :])
    else:
        dist = np.linalg.norm(pixels[:, None, :] - pal_lab[None, :, :], axis=2)
    idx[mask] = dist.argmin(axis=1)
    return idx, palette


def despeckle_grid(idx, min_neighbors=2, protected_mask=None):
    """Khử hạt lạc màu: chạy 1 lượt trên 4 ô lân cận có hạt, bỏ qua ô trong protected_mask."""
    h, w = idx.shape
    out = idx.copy()
    for y in range(h):
        for x in range(w):
            cur = idx[y, x]
            if cur < 0:
                continue
            if protected_mask is not None and protected_mask[y, x]:
                continue
            neighbors = []
            if y > 0 and idx[y - 1, x] >= 0:
                neighbors.append(int(idx[y - 1, x]))
            if y + 1 < h and idx[y + 1, x] >= 0:
                neighbors.append(int(idx[y + 1, x]))
            if x > 0 and idx[y, x - 1] >= 0:
                neighbors.append(int(idx[y, x - 1]))
            if x + 1 < w and idx[y, x + 1] >= 0:
                neighbors.append(int(idx[y, x + 1]))
            if not neighbors:
                continue
            same_count = neighbors.count(int(cur))
            if same_count < min_neighbors:
                most_common, _ = Counter(neighbors).most_common(1)[0]
                out[y, x] = most_common
    return out


def add_outline(idx, palette, thickness=1, color_code="24", connectivity=4, source_mask=None):
    """Thêm đường viền bao ngoài chủ thể bằng phép giãn nở hình thái học."""
    src = (source_mask if source_mask is not None else (idx >= 0)).astype(np.uint8)
    if thickness <= 0 or not (src > 0).any():
        return idx, list(palette)

    padded = np.pad(idx, pad_width=thickness, mode="constant", constant_values=-1)
    src_padded = np.pad(src, pad_width=thickness, mode="constant", constant_values=0)
    kernel = (
        np.ones((3, 3), dtype=np.uint8)
        if connectivity == 8
        else np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=np.uint8)
    )
    dilated = cv2.dilate(src_padded, kernel, iterations=int(thickness))
    outline_mask = (dilated > 0) & (src_padded == 0)

    new_palette = list(palette)
    outline_idx = next((i for i, c in enumerate(new_palette) if c["code"] == color_code), None)
    if outline_idx is None:
        matched = next((c for c in all_colors() if c["code"] == color_code), None)
        if matched is None:
            return idx, new_palette
        new_palette.append(matched)
        outline_idx = len(new_palette) - 1

    padded[outline_mask] = outline_idx
    return padded, new_palette


def apply_sketch_style(idx, palette, detail_grid, sketch_mode=SKETCH_FULL, fill_code="19"):
    """Biến đổi mảng màu phẳng lớn thành rỗng ruột hoặc lấp 1 màu nền (trong suốt/trắng)."""
    if sketch_mode == SKETCH_FULL or not palette or not (idx >= 0).any():
        return idx, list(palette), 0

    orig_fg = idx >= 0
    total_fg = int(orig_fg.sum())
    p = np.pad(idx, pad_width=1, mode="constant", constant_values=-1)
    up, dn, lf, rt = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]

    outer_edge = orig_fg & ((up < 0) | (dn < 0) | (lf < 0) | (rt < 0))
    color_edge = orig_fg & ((up != idx) | (dn != idx) | (lf != idx) | (rt != idx))
    detail_keep = orig_fg & (detail_grid >= 0.32)

    accent_thr = max(18, int(0.18 * total_fg))
    accent_keep = np.zeros_like(orig_fg)
    for i in range(len(palette)):
        m = idx == i
        cnt = int(m.sum())
        if 0 < cnt <= accent_thr:
            accent_keep |= m

    keep_mask = outer_edge | color_edge | detail_keep | accent_keep
    hollow_mask = orig_fg & (~keep_mask)
    hollow_count = int(hollow_mask.sum())
    if hollow_count == 0:
        return idx, list(palette), 0

    out_idx = idx.copy()
    new_palette = list(palette)
    if sketch_mode == SKETCH_HOLLOW:
        out_idx[hollow_mask] = -1
        return out_idx, new_palette, hollow_count

    fill_idx = next((i for i, c in enumerate(new_palette) if c["code"] == fill_code), None)
    if fill_idx is None:
        matched = next((c for c in all_colors() if c["code"] == fill_code), None)
        if matched is None:
            out_idx[hollow_mask] = -1
            return out_idx, new_palette, hollow_count
        new_palette.append(matched)
        fill_idx = len(new_palette) - 1
    out_idx[hollow_mask] = fill_idx
    return out_idx, new_palette, hollow_count


def limit_palette_colors(idx, palette, max_colors=8, min_beads=5, protect_accents=True, accent_delta_e=22.0):
    """Giới hạn tối đa max_colors màu chủ đạo, gộp màu lẻ nhưng vẫn giữ màu điểm nhấn tương phản mạnh."""
    if not palette or not (idx >= 0).any():
        return idx, list(palette)

    counts = [(i, int((idx == i).sum())) for i in range(len(palette))]
    used = [(i, n) for i, n in counts if n > 0]
    if not used:
        return idx, list(palette)

    used.sort(key=lambda item: item[1], reverse=True)
    kept = [i for i, n in used if n >= min_beads][:max_colors]
    if not kept:
        kept = [used[0][0]]

    pal_rgb = np.array([c["rgb"] for c in palette], dtype=np.float64) / 255.0
    pal_lab = rgb2lab(pal_rgb.reshape(1, -1, 3)).reshape(-1, 3)

    if protect_accents:
        kept_set = set(kept)
        added_accents = 0
        for old_i, n in used:
            if old_i in kept_set or n >= min_beads:
                continue
            min_dist = float(deltaE_ciede2000(pal_lab[old_i:old_i + 1], pal_lab[kept]).min())
            if min_dist >= accent_delta_e:
                kept.append(old_i)
                kept_set.add(old_i)
                added_accents += 1
                if added_accents >= 2:
                    break

    kept_set = set(kept)
    if len(kept) == len(used):
        remap = {old_i: new_i for new_i, old_i in enumerate(kept)}
        new_palette = [palette[i] for i in kept]
        new_idx = np.full_like(idx, -1)
        for old_i, new_i in remap.items():
            new_idx[idx == old_i] = new_i
        return new_idx, new_palette

    kept_lab = pal_lab[kept]
    remap = {old_i: new_i for new_i, old_i in enumerate(kept)}
    for old_i, _ in used:
        if old_i in kept_set:
            continue
        dists = deltaE_ciede2000(pal_lab[old_i:old_i + 1], kept_lab)
        remap[old_i] = int(dists.argmin())

    new_palette = [palette[i] for i in kept]
    new_idx = np.full_like(idx, -1)
    for old_i, new_i in remap.items():
        new_idx[idx == old_i] = new_i
    return new_idx, new_palette


def apply_internal_lines(idx, palette, detail_grid, strength, outline_code="24"):
    """Nhấn các đường cấu trúc mạnh bên trong chủ thể cho bản tối giản (kiểu sticker/icon)."""
    if strength <= 0 or not palette or not (idx >= 0).any():
        return idx, list(palette)
    h, w = idx.shape
    if h < 3 or w < 3:
        return idx, list(palette)

    fg = idx >= 0
    interior = np.zeros_like(fg)
    interior[1:-1, 1:-1] = (
        fg[1:-1, 1:-1] & fg[:-2, 1:-1] & fg[2:, 1:-1] & fg[1:-1, :-2] & fg[1:-1, 2:]
    )
    thr = 1.0 - 0.55 * float(strength)
    line_mask = interior & (detail_grid >= thr)
    if not line_mask.any():
        return idx, list(palette)

    new_palette = list(palette)
    line_idx = None
    if strength >= 0.6:
        line_idx = next((i for i, c in enumerate(new_palette) if c["code"] == outline_code), None)
        if line_idx is None:
            matched = next((c for c in all_colors() if c["code"] == outline_code), None)
            if matched is not None:
                new_palette.append(matched)
                line_idx = len(new_palette) - 1
    if line_idx is None:
        # Chọn màu tối nhất hiện có trong palette
        lums = [0.299 * c["rgb"][0] + 0.587 * c["rgb"][1] + 0.114 * c["rgb"][2] for c in new_palette]
        line_idx = int(np.argmin(lums))

    out_idx = idx.copy()
    out_idx[line_mask] = line_idx
    return out_idx, new_palette


def find_grid_w_for_budget(
    alpha,
    target_beads=300,
    min_w=14,
    max_w=46,
    outline_thickness=1,
    outline_conn=4,
    strict_max=False,
):
    """Tìm chiều rộng lưới sát target_beads; nếu strict_max=True sẽ đảm bảo tổng số hạt <= target_beads."""
    h, w = alpha.shape
    if h == 0 or w == 0:
        return min_w
    a = alpha.astype(np.float32) / 255.0
    kernel = (
        np.ones((3, 3), dtype=np.uint8)
        if outline_conn == 8
        else np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=np.uint8)
    )

    def count_for_w(gw):
        gh = max(1, round(gw * h / w))
        small_a = cv2.resize(a, (gw, gh), interpolation=cv2.INTER_AREA)
        fg = (small_a >= 0.48).astype(np.uint8)
        if not fg.any():
            return 0
        if outline_thickness > 0:
            fg = np.pad(fg, pad_width=outline_thickness, mode="constant", constant_values=0)
            fg = cv2.dilate(fg, kernel, iterations=int(outline_thickness))
        return int(fg.sum())

    if strict_max:
        lo, hi = min_w, max_w
        best_w = min_w
        while lo <= hi:
            mid_w = (lo + hi) // 2
            if count_for_w(mid_w) <= target_beads:
                best_w = mid_w
                lo = mid_w + 1
            else:
                hi = mid_w - 1
        return best_w

    lo, hi = min_w, max_w
    best_w, best_diff = lo, abs(count_for_w(lo) - target_beads)
    while lo <= hi:
        mid_w = (lo + hi) // 2
        cnt = count_for_w(mid_w)
        diff = abs(cnt - target_beads)
        if diff < best_diff:
            best_w, best_diff = mid_w, diff
        if cnt < target_beads:
            lo = mid_w + 1
        elif cnt > target_beads:
            hi = mid_w - 1
        else:
            return mid_w
    return best_w


def has_dark_border(rgb, alpha, lum_thresh=105, ratio_thresh=0.45):
    """Nhận diện ảnh 2D/Chibi đã có sẵn viền tối hoặc viền màu đậm hơn nền bên trong."""
    h, w = alpha.shape
    fg = (alpha >= 128).astype(np.uint8)
    if not fg.any():
        return False
    erode_px = max(2, int(round(0.03 * min(h, w))))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode(fg, kernel, iterations=erode_px)
    border = (fg > 0) & (eroded == 0)
    if not border.any():
        return False
    r = rgb[..., 0].astype(np.float32)
    g = rgb[..., 1].astype(np.float32)
    b = rgb[..., 2].astype(np.float32)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if (lum[border] < lum_thresh).mean() >= ratio_thresh:
        return True
    interior = eroded > 0
    if interior.any():
        inner_med = float(np.median(lum[interior]))
        if (lum[border] < (inner_med - 30.0)).mean() >= 0.50:
            return True
    return False


def to_grid_2d_clean(rgb, alpha, grid_w, dark_lum=80, dark_ratio_thresh=0.42):
    """Thu nhỏ ảnh 2D/Chibi tách riêng nét tối và mảng màu sáng, tránh nhòe xỉn và tránh phồng nét đen."""
    h, w = alpha.shape
    grid_h = max(1, round(grid_w * h / w))
    fg_all = alpha >= 128
    lum_all = (
        0.299 * rgb[..., 0].astype(np.float32)
        + 0.587 * rgb[..., 1].astype(np.float32)
        + 0.114 * rgb[..., 2].astype(np.float32)
    )

    ys = np.linspace(0, h, grid_h + 1, dtype=int)
    xs = np.linspace(0, w, grid_w + 1, dtype=int)
    small = np.zeros((grid_h, grid_w, 3), dtype=np.float32)
    mask = np.zeros((grid_h, grid_w), dtype=bool)

    for r in range(grid_h):
        y0 = int(ys[r])
        y1 = max(y0 + 1, int(ys[r + 1]))
        for c in range(grid_w):
            x0 = int(xs[c])
            x1 = max(x0 + 1, int(xs[c + 1]))
            cell_fg = fg_all[y0:y1, x0:x1]
            fg_count = int(cell_fg.sum())
            if fg_count == 0 or fg_count / cell_fg.size < 0.48:
                continue
            mask[r, c] = True
            fg_rgb = rgb[y0:y1, x0:x1][cell_fg]
            fg_lum = lum_all[y0:y1, x0:x1][cell_fg]
            dark_m = fg_lum < dark_lum
            if dark_m.mean() >= dark_ratio_thresh:
                small[r, c] = np.median(fg_rgb[dark_m], axis=0)
            else:
                bright_m = ~dark_m
                if bright_m.any():
                    small[r, c] = np.median(fg_rgb[bright_m], axis=0)
                else:
                    small[r, c] = np.median(fg_rgb, axis=0)

    return np.clip(small, 0, 255), mask


def to_grid_line_first(rgb, alpha, grid_w, already_outlined=True, dark_lum=75, max_rgb_thresh=98):
    """Tonal Line-Art-First: bắt cả nét đen lẫn nét cùng tông đậm hơn (hồng đậm, xanh đậm, nâu), giữ nguyên màu nét."""
    h, w = alpha.shape
    grid_h = max(1, round(grid_w * h / w))

    # 1. Tạo mặt nạ đối tượng trên lưới và lọc cụm nhiễu rời
    a_norm = alpha.astype(np.float32) / 255.0
    small_a = cv2.resize(a_norm, (grid_w, grid_h), interpolation=cv2.INTER_AREA)
    mask, _ = clean_mask(small_a >= 0.48, remove_small=True, keep_largest=False)

    # 2. Tách lớp nét tối tuyệt đối & nét đậm tương đối cùng tông ở độ phân giải làm việc (tối đa 360px)
    scale = min(1.0, 360.0 / max(h, w))
    ww, wh = max(grid_w, round(w * scale)), max(grid_h, round(h * scale))
    work_rgb = cv2.resize(rgb, (ww, wh), interpolation=cv2.INTER_AREA) if scale < 1.0 else rgb
    work_alpha = cv2.resize(alpha, (ww, wh), interpolation=cv2.INTER_NEAREST) if scale < 1.0 else alpha
    fg_hi = work_alpha >= 128

    lum_hi = (
        0.299 * work_rgb[..., 0].astype(np.float32)
        + 0.587 * work_rgb[..., 1].astype(np.float32)
        + 0.114 * work_rgb[..., 2].astype(np.float32)
    )
    max_rgb_hi = work_rgb.max(axis=2)
    dark_ink = fg_hi & (lum_hi < dark_lum) & (max_rgb_hi < max_rgb_thresh)

    cell_px = ww / max(1, grid_w)
    cell_area = max(1.0, (ww / max(1, grid_w)) * (wh / max(1, grid_h)))

    # Dò nét đậm cùng tông trong không gian CIELAB (ví dụ hồng sen trên hồng phấn, xanh lá đậm trên xanh nhạt)
    lab_hi = cv2.cvtColor(work_rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    l_hi = lab_hi[..., 0]
    c_hi = np.hypot(lab_hi[..., 1] - 128.0, lab_hi[..., 2] - 128.0)
    sigma = max(2.0, cell_px * 1.4)
    l_blur = cv2.GaussianBlur(l_hi, (0, 0), sigmaX=sigma)
    c_blur = cv2.GaussianBlur(c_hi, (0, 0), sigmaX=sigma)
    l_drop = l_blur - l_hi
    c_boost = c_hi - c_blur
    tonal_score = np.clip(l_drop, 0.0, None) + 0.45 * np.clip(c_boost, 0.0, None)
    tonal_ink = fg_hi & (l_drop >= 14.0) & (tonal_score >= 22.0)

    stroke_hi = dark_ink | tonal_ink

    ys = np.linspace(0, wh, grid_h + 1, dtype=int)
    xs = np.linspace(0, ww, grid_w + 1, dtype=int)

    dark_ratio = np.zeros((grid_h, grid_w), dtype=np.float32)
    stroke_ratio = np.zeros((grid_h, grid_w), dtype=np.float32)
    for r in range(grid_h):
        y0, y1 = int(ys[r]), max(int(ys[r]) + 1, int(ys[r + 1]))
        for c in range(grid_w):
            x0, x1 = int(xs[c]), max(int(xs[c]) + 1, int(xs[c + 1]))
            cfg = fg_hi[y0:y1, x0:x1]
            if cfg.any():
                dark_ratio[r, c] = float(dark_ink[y0:y1, x0:x1][cfg].mean())
                stroke_ratio[r, c] = float(stroke_hi[y0:y1, x0:x1][cfg].mean())

    # 3a. Viền ngoài khép kín (giữ đúng màu viền nâu/đen của ảnh gốc)
    outer_line = np.zeros((grid_h, grid_w), dtype=bool)
    if already_outlined and mask.any():
        cross = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=np.uint8)
        m_pad = np.pad(mask.astype(np.uint8), 1, mode="constant", constant_values=0)
        eroded = cv2.erode(m_pad, cross)[1:-1, 1:-1]
        boundary = mask & (eroded == 0)
        outer_line = boundary & (stroke_ratio >= 0.12)

    # 3b. Vùng tối đặc (giày đen, thắt lưng dày, mảng tóc đen)
    solid_dark = mask & (dark_ratio >= 0.58)

    # 3c. Xương nét bên trong (cả nét đen lẫn nét cùng tông đậm hơn, làm mảnh đúng 1 hạt)
    thin_grid = np.zeros((grid_h, grid_w), dtype=bool)
    if stroke_hi.any():
        skel_hi = skeletonize(stroke_hi).astype(np.uint8)
        n_sk, lbl_sk, stats_sk, _ = cv2.connectedComponentsWithStats(skel_hi, connectivity=8)
        min_len = max(4, int(round(0.4 * cell_px)))
        keep_sk = [i for i in range(1, n_sk) if stats_sk[i, cv2.CC_STAT_AREA] >= min_len]
        clean_sk = np.isin(lbl_sk, keep_sk) if keep_sk else np.zeros_like(skel_hi, dtype=bool)

        thin_raw = np.zeros((grid_h, grid_w), dtype=bool)
        for r in range(grid_h):
            y0, y1 = int(ys[r]), max(int(ys[r]) + 1, int(ys[r + 1]))
            for c in range(grid_w):
                if not mask[r, c] or outer_line[r, c] or solid_dark[r, c]:
                    continue
                x0, x1 = int(xs[c]), max(int(xs[c]) + 1, int(xs[c + 1]))
                if stroke_ratio[r, c] >= 0.20 and clean_sk[y0:y1, x0:x1].any():
                    thin_raw[r, c] = True
        if thin_raw.any():
            thin_grid = skeletonize(thin_raw)

    # 3d. Điểm mắt / chấm đặc trưng nhỏ gọn bên trong (từ nét tối)
    eye_dots = np.zeros((grid_h, grid_w), dtype=bool)
    if dark_ink.any():
        er_k = max(3, int(round(cell_px * 0.6)))
        if er_k % 2 == 0:
            er_k += 1
        fg_inner = cv2.erode(fg_hi.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (er_k, er_k))) > 0
        ink_inner = (dark_ink & fg_inner).astype(np.uint8)
        n_cc, _, stats_cc, centroids_cc = cv2.connectedComponentsWithStats(ink_inner, connectivity=8)
        for i in range(1, n_cc):
            area = float(stats_cc[i, cv2.CC_STAT_AREA])
            bw = int(stats_cc[i, cv2.CC_STAT_WIDTH])
            bh = int(stats_cc[i, cv2.CC_STAT_HEIGHT])
            if 0.15 * cell_area <= area <= 1.6 * cell_area and max(bw, bh) / max(1, min(bw, bh)) <= 2.2:
                cx, cy = centroids_cc[i]
                gc = max(0, min(grid_w - 1, int(cx * grid_w / ww)))
                gr = max(0, min(grid_h - 1, int(cy * grid_h / wh)))
                if mask[gr, gc] and not outer_line[gr, gc]:
                    eye_dots[gr, gc] = True

    line_grid = mask & (outer_line | solid_dark | thin_grid | eye_dots)

    # 4. Gán màu trung thực theo chính màu nét (nâu giữ nâu, hồng đậm giữ hồng đậm, xanh đậm giữ xanh đậm)
    small = np.zeros((grid_h, grid_w, 3), dtype=np.float32)
    for r in range(grid_h):
        y0, y1 = int(ys[r]), max(int(ys[r]) + 1, int(ys[r + 1]))
        for c in range(grid_w):
            if not mask[r, c]:
                continue
            x0, x1 = int(xs[c]), max(int(xs[c]) + 1, int(xs[c + 1]))
            cfg = fg_hi[y0:y1, x0:x1]
            if not cfg.any():
                small[r, c] = (24.0, 24.0, 24.0) if line_grid[r, c] else (255.0, 255.0, 255.0)
                continue
            fg_rgb = work_rgb[y0:y1, x0:x1][cfg]
            fg_lum = lum_hi[y0:y1, x0:x1][cfg]
            fg_stroke = stroke_hi[y0:y1, x0:x1][cfg]
            if line_grid[r, c]:
                if fg_stroke.any():
                    small[r, c] = np.median(fg_rgb[fg_stroke], axis=0)
                else:
                    q35 = float(np.percentile(fg_lum, 35))
                    dk = fg_lum <= q35
                    small[r, c] = np.median(fg_rgb[dk], axis=0) if dk.any() else np.median(fg_rgb, axis=0)
            else:
                fill_m = ~fg_stroke
                small[r, c] = np.median(fg_rgb[fill_m], axis=0) if fill_m.any() else np.median(fg_rgb, axis=0)

    return np.clip(small, 0, 255), mask, line_grid


def quantize_image_colors(small, mask, merge_delta_e=6.5, max_colors=None):
    """Tạo bảng màu động theo màu thật của ảnh, chỉ gộp sắc độ trùng do nén JPEG (CIEDE2000)."""
    idx = np.full(mask.shape, -1, dtype=int)
    if not mask.any():
        return idx, []

    pixels_rgb = np.clip(small[mask], 0, 255).astype(np.float64)
    pixels_lab = rgb2lab(pixels_rgb.reshape(1, -1, 3) / 255.0).reshape(-1, 3)

    # Gom cụm tham lam theo khoảng cách CIEDE2000
    centers_lab = []
    cluster_indices = []
    for i in range(len(pixels_lab)):
        p = pixels_lab[i:i + 1]
        if not centers_lab:
            centers_lab.append(pixels_lab[i].copy())
            cluster_indices.append([i])
            continue
        c_arr = np.asarray(centers_lab, dtype=np.float64)
        dists = deltaE_ciede2000(p, c_arr)
        best = int(dists.argmin())
        if float(dists[best]) < merge_delta_e:
            cluster_indices[best].append(i)
        else:
            centers_lab.append(pixels_lab[i].copy())
            cluster_indices.append([i])

    # Tính lại RGB đại diện (trung vị) cho từng cụm
    clusters = []
    for members in cluster_indices:
        med_rgb = np.round(np.median(pixels_rgb[members], axis=0)).astype(int)
        med_rgb = tuple(int(np.clip(v, 0, 255)) for v in med_rgb)
        clusters.append({"members": members, "rgb": med_rgb})

    # Nếu có giới hạn max_colors, tiếp tục gộp cặp cụm gần nhau nhất
    while max_colors is not None and len(clusters) > max_colors:
        c_rgb = np.array([c["rgb"] for c in clusters], dtype=np.float64) / 255.0
        c_lab = rgb2lab(c_rgb.reshape(1, -1, 3)).reshape(-1, 3)
        n_c = len(clusters)
        best_pair = (0, 1)
        best_d = float("inf")
        for a in range(n_c - 1):
            d_row = deltaE_ciede2000(c_lab[a:a + 1], c_lab[a + 1:])
            j_rel = int(d_row.argmin())
            d_val = float(d_row[j_rel])
            if d_val < best_d:
                best_d = d_val
                best_pair = (a, a + 1 + j_rel)
        a, b = best_pair
        merged_members = clusters[a]["members"] + clusters[b]["members"]
        med_rgb = np.round(np.median(pixels_rgb[merged_members], axis=0)).astype(int)
        med_rgb = tuple(int(np.clip(v, 0, 255)) for v in med_rgb)
        clusters[a] = {"members": merged_members, "rgb": med_rgb}
        clusters.pop(b)

    clusters.sort(key=lambda c: len(c["members"]), reverse=True)
    palette = []
    flat_idx = np.zeros(len(pixels_rgb), dtype=int)
    for new_i, cl in enumerate(clusters, start=1):
        rgb_t = cl["rgb"]
        hex_c = "#%02X%02X%02X" % rgb_t
        palette.append(
            {
                "code": f"{new_i:02d}",
                "id": hex_c,
                "name": f"Màu {new_i:02d} ({hex_c})",
                "rgb": rgb_t,
                "is_clear": False,
            }
        )
        flat_idx[cl["members"]] = new_i - 1

    idx[mask] = flat_idx
    return idx, palette


def to_grid_slic_pixel_art(
    rgb, alpha, grid_w, already_outlined=True, n_iters=6, compactness=26.0
):
    """Pixelated Image Abstraction (Gerstner et al.): SLIC superpixel vector hóa trên không gian CIELAB."""
    h, w = alpha.shape
    grid_h = max(1, round(grid_w * h / max(1, w)))

    # 1. Tạo mặt nạ lưới đối tượng và lọc cụm nhiễu rời
    a_norm = alpha.astype(np.float32) / 255.0
    small_a = cv2.resize(a_norm, (grid_w, grid_h), interpolation=cv2.INTER_AREA)
    mask, _ = clean_mask(small_a >= 0.48, remove_small=True, keep_largest=False)
    if not mask.any():
        return np.zeros((grid_h, grid_w, 3), dtype=np.float32), mask, np.zeros_like(mask)

    # 2. Ảnh làm việc tối đa 280px trong không gian CIELAB
    scale = min(1.0, 280.0 / max(1, max(h, w)))
    ww, wh = max(grid_w, round(w * scale)), max(grid_h, round(h * scale))
    work_rgb = cv2.resize(rgb, (ww, wh), interpolation=cv2.INTER_AREA) if scale < 1.0 else rgb
    work_alpha = cv2.resize(alpha, (ww, wh), interpolation=cv2.INTER_NEAREST) if scale < 1.0 else alpha
    fg_hi = work_alpha >= 128
    if not fg_hi.any():
        return np.zeros((grid_h, grid_w, 3), dtype=np.float32), mask, np.zeros_like(mask)

    lab_hi = rgb2lab(work_rgb.astype(np.float32) / 255.0).astype(np.float32)
    lum_hi = (
        0.299 * work_rgb[..., 0].astype(np.float32)
        + 0.587 * work_rgb[..., 1].astype(np.float32)
        + 0.114 * work_rgb[..., 2].astype(np.float32)
    )
    max_rgb_hi = work_rgb.max(axis=2)
    dark_ink = fg_hi & (lum_hi < 75.0) & (max_rgb_hi < 98)

    cell_w = ww / max(1, grid_w)
    cell_h = wh / max(1, grid_h)
    cell_size = max(1.0, 0.5 * (cell_w + cell_h))
    cell_area = max(1.0, cell_w * cell_h)

    # Nét đậm cùng tông (CIELAB) để bảo vệ viền nâu/hồng/xanh & tăng trọng số chi tiết
    cv_lab = cv2.cvtColor(work_rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    l_cv = cv_lab[..., 0]
    c_cv = np.hypot(cv_lab[..., 1] - 128.0, cv_lab[..., 2] - 128.0)
    sigma = max(1.8, cell_size * 1.3)
    l_drop = cv2.GaussianBlur(l_cv, (0, 0), sigmaX=sigma) - l_cv
    c_boost = c_cv - cv2.GaussianBlur(c_cv, (0, 0), sigmaX=sigma)
    tonal_score = np.clip(l_drop, 0.0, None) + 0.45 * np.clip(c_boost, 0.0, None)
    tonal_ink = fg_hi & (l_drop >= 14.0) & (tonal_score >= 22.0)
    stroke_hi = dark_ink | tonal_ink

    gray = cv2.cvtColor(work_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    grad = cv2.magnitude(gx, gy)
    g_ref = max(float(np.percentile(grad[fg_hi], 95)), 1e-3)
    edge_norm = np.clip(grad / g_ref, 0.0, 1.0)
    weight_hi = (1.0 + 1.5 * np.maximum(stroke_hi.astype(np.float32), edge_norm)).astype(np.float32)

    # 3. Khởi tạo tâm superpixel đúng giữa từng ô lưới
    ys_c = (np.arange(grid_h, dtype=np.float32) + 0.5) * cell_h
    xs_c = (np.arange(grid_w, dtype=np.float32) + 0.5) * cell_w
    base_cx, base_cy = np.meshgrid(xs_c, ys_c)
    cx = base_cx.copy()
    cy = base_cy.copy()

    n_cells = grid_h * grid_w
    ys_fg, xs_fg = np.where(fg_hi)
    p_x = xs_fg.astype(np.float32) + 0.5
    p_y = ys_fg.astype(np.float32) + 0.5
    p_L = lab_hi[ys_fg, xs_fg, 0]
    p_a = lab_hi[ys_fg, xs_fg, 1]
    p_b = lab_hi[ys_fg, xs_fg, 2]
    p_w = weight_hi[ys_fg, xs_fg]
    p_rgb = work_rgb[ys_fg, xs_fg].astype(np.float32)

    r0 = np.clip((p_y / cell_h).astype(np.int32), 0, grid_h - 1)
    c0 = np.clip((p_x / cell_w).astype(np.int32), 0, grid_w - 1)
    init_id = r0 * grid_w + c0

    w_sum = np.bincount(init_id, weights=p_w, minlength=n_cells).astype(np.float32)
    valid_init = w_sum > 0
    denom_init = np.maximum(w_sum, 1e-6)
    cL = (np.bincount(init_id, weights=p_L * p_w, minlength=n_cells) / denom_init).astype(np.float32)
    ca = (np.bincount(init_id, weights=p_a * p_w, minlength=n_cells) / denom_init).astype(np.float32)
    cb = (np.bincount(init_id, weights=p_b * p_w, minlength=n_cells) / denom_init).astype(np.float32)
    if not valid_init.all():
        mean_L = float(p_L.mean())
        mean_a = float(p_a.mean())
        mean_b = float(p_b.mean())
        cL[~valid_init] = mean_L
        ca[~valid_init] = mean_a
        cb[~valid_init] = mean_b

    mask_flat = mask.ravel()
    max_shift = 0.45 * cell_size
    inv_cell = np.float32(compactness / cell_size)
    best_cell = init_id.copy()

    # 4. Vòng lặp SLIC vector hóa (E-step + M-step)
    for _ in range(n_iters):
        cx_f = cx.ravel()
        cy_f = cy.ravel()
        best_dist = np.full(len(p_x), np.float32(1e9), dtype=np.float32)
        for dr in (-1, 0, 1):
            nr = np.clip(r0 + dr, 0, grid_h - 1)
            row_off = nr * grid_w
            for dc in (-1, 0, 1):
                nc = np.clip(c0 + dc, 0, grid_w - 1)
                nid = row_off + nc
                dL = p_L - cL[nid]
                da = p_a - ca[nid]
                db = p_b - cb[nid]
                dx = p_x - cx_f[nid]
                dy = p_y - cy_f[nid]
                dist = np.sqrt(dL * dL + da * da + db * db) + inv_cell * np.sqrt(dx * dx + dy * dy)
                better = mask_flat[nid] & (dist < best_dist)
                if better.any():
                    best_dist[better] = dist[better]
                    best_cell[better] = nid[better]

        w_sum = np.bincount(best_cell, weights=p_w, minlength=n_cells).astype(np.float32)
        has_pix = w_sum > 0
        denom = np.maximum(w_sum, 1e-6)
        new_cL = (np.bincount(best_cell, weights=p_L * p_w, minlength=n_cells) / denom).astype(np.float32)
        new_ca = (np.bincount(best_cell, weights=p_a * p_w, minlength=n_cells) / denom).astype(np.float32)
        new_cb = (np.bincount(best_cell, weights=p_b * p_w, minlength=n_cells) / denom).astype(np.float32)
        cL[has_pix] = new_cL[has_pix]
        ca[has_pix] = new_ca[has_pix]
        cb[has_pix] = new_cb[has_pix]

        new_cx = (np.bincount(best_cell, weights=p_x * p_w, minlength=n_cells) / denom).astype(np.float32).reshape(grid_h, grid_w)
        new_cy = (np.bincount(best_cell, weights=p_y * p_w, minlength=n_cells) / denom).astype(np.float32).reshape(grid_h, grid_w)
        hp_2d = has_pix.reshape(grid_h, grid_w)
        cx = np.where(hp_2d, new_cx, cx)
        cy = np.where(hp_2d, new_cy, cy)

        # Làm mượt Laplacian nhẹ để lưới không bị xô lệch hỗn loạn
        cx_pad = np.pad(cx, 1, mode="edge")
        cy_pad = np.pad(cy, 1, mode="edge")
        cx_nb = 0.25 * (cx_pad[:-2, 1:-1] + cx_pad[2:, 1:-1] + cx_pad[1:-1, :-2] + cx_pad[1:-1, 2:])
        cy_nb = 0.25 * (cy_pad[:-2, 1:-1] + cy_pad[2:, 1:-1] + cy_pad[1:-1, :-2] + cy_pad[1:-1, 2:])
        cx = 0.75 * cx + 0.25 * cx_nb
        cy = 0.75 * cy + 0.25 * cy_nb
        cx = np.clip(cx, base_cx - max_shift, base_cx + max_shift)
        cy = np.clip(cy, base_cy - max_shift, base_cy + max_shift)

    # 5. Tính màu đại diện RGB sạch cho từng superpixel (ưu tiên màu trung vị trong cụm, tránh trộn biên đục)
    small = np.zeros((grid_h, grid_w, 3), dtype=np.float32)
    has_pix_2d = np.bincount(best_cell, minlength=n_cells).reshape(grid_h, grid_w) > 0
    order = np.argsort(best_cell, kind="stable")
    sorted_cells = best_cell[order]
    sorted_rgb = p_rgb[order]
    sorted_stroke = stroke_hi[ys_fg, xs_fg][order]
    boundaries = np.searchsorted(sorted_cells, np.arange(n_cells + 1))

    for cid in range(n_cells):
        s_i, e_i = int(boundaries[cid]), int(boundaries[cid + 1])
        if e_i <= s_i:
            continue
        r, c = divmod(cid, grid_w)
        c_rgb = sorted_rgb[s_i:e_i]
        c_st = sorted_stroke[s_i:e_i]
        # Nếu phần lớn ô là nét thì lấy trung vị nét; ngược lại chỉ lấy trung vị vùng màu sạch
        if float(c_st.mean()) >= 0.48:
            small[r, c] = np.median(c_rgb[c_st], axis=0)
        elif (~c_st).any():
            small[r, c] = np.median(c_rgb[~c_st], axis=0)
        else:
            small[r, c] = np.median(c_rgb, axis=0)

    # Nếu ô mask nào không nhận được pixel sau vòng lặp, lấy màu trung bình cục bộ theo lưới gốc
    empty_mask = mask & (~has_pix_2d)
    if empty_mask.any():
        fb = cv2.resize(work_rgb, (grid_w, grid_h), interpolation=cv2.INTER_AREA).astype(np.float32)
        small[empty_mask] = fb[empty_mask]

    # Bảo vệ viền ngoài khép kín (khi ảnh gốc đã có viền) và điểm mắt nhỏ gọn
    protected_grid = np.zeros((grid_h, grid_w), dtype=bool)
    ys = np.linspace(0, wh, grid_h + 1, dtype=int)
    xs = np.linspace(0, ww, grid_w + 1, dtype=int)
    if already_outlined:
        cross = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=np.uint8)
        m_pad = np.pad(mask.astype(np.uint8), 1, mode="constant", constant_values=0)
        boundary = mask & (cv2.erode(m_pad, cross)[1:-1, 1:-1] == 0)
        for r in range(grid_h):
            y0, y1 = int(ys[r]), max(int(ys[r]) + 1, int(ys[r + 1]))
            for c in range(grid_w):
                if not boundary[r, c]:
                    continue
                x0, x1 = int(xs[c]), max(int(xs[c]) + 1, int(xs[c + 1]))
                cfg = fg_hi[y0:y1, x0:x1]
                if not cfg.any():
                    continue
                cst = stroke_hi[y0:y1, x0:x1][cfg]
                if float(cst.mean()) >= 0.12:
                    protected_grid[r, c] = True
                    small[r, c] = np.median(work_rgb[y0:y1, x0:x1][cfg][cst], axis=0)

    if dark_ink.any():
        er_k = max(3, int(round(cell_size * 0.6)))
        if er_k % 2 == 0:
            er_k += 1
        fg_inner = cv2.erode(fg_hi.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (er_k, er_k))) > 0
        ink_inner = (dark_ink & fg_inner).astype(np.uint8)
        n_cc, _, stats_cc, centroids_cc = cv2.connectedComponentsWithStats(ink_inner, connectivity=8)
        for i in range(1, n_cc):
            area = float(stats_cc[i, cv2.CC_STAT_AREA])
            bw = int(stats_cc[i, cv2.CC_STAT_WIDTH])
            bh = int(stats_cc[i, cv2.CC_STAT_HEIGHT])
            if 0.15 * cell_area <= area <= 1.6 * cell_area and max(bw, bh) / max(1, min(bw, bh)) <= 2.2:
                cx_i, cy_i = centroids_cc[i]
                gc = max(0, min(grid_w - 1, int(cx_i * grid_w / ww)))
                gr = max(0, min(grid_h - 1, int(cy_i * grid_h / wh)))
                if mask[gr, gc] and not protected_grid[gr, gc]:
                    protected_grid[gr, gc] = True
                    y0, y1 = int(ys[gr]), max(int(ys[gr]) + 1, int(ys[gr + 1]))
                    x0, x1 = int(xs[gc]), max(int(xs[gc]) + 1, int(xs[gc + 1]))
                    cfg = fg_hi[y0:y1, x0:x1]
                    cdk = dark_ink[y0:y1, x0:x1][cfg]
                    if cdk.any():
                        small[gr, gc] = np.median(work_rgb[y0:y1, x0:x1][cfg][cdk], axis=0)

    return np.clip(small, 0, 255), mask, protected_grid


def build_chibi_plan(
    rgba,
    *,
    target_beads=450,
    fixed_grid_w=None,
    disabled_codes=None,
    sketch_mode=SKETCH_FULL,
    sketch_fill_code="19",
    is_mini=True,
    outline_mode="auto",
    outline_code="24",
    use_image_colors=True,
):
    """Quy trình thống nhất duy nhất tối ưu cho ảnh 2D Chibi / hoa / đồ vật móc khóa."""
    alpha = rgba[..., 3]
    a_f = alpha.astype(np.float32)[..., None] / 255.0
    rgb = np.clip(rgba[..., :3].astype(np.float32) * a_f + 255.0 * (1.0 - a_f), 0, 255).astype(np.uint8)

    already_outlined = has_dark_border(rgb, alpha)
    should_add_outline = (outline_mode == "on") or (outline_mode == "auto" and not already_outlined)
    outline_t = 1 if should_add_outline else 0

    if fixed_grid_w is None:
        grid_w = find_grid_w_for_budget(
            alpha,
            target_beads=target_beads,
            min_w=14,
            max_w=46,
            outline_thickness=outline_t,
            outline_conn=4,
            strict_max=True,
        )
    else:
        grid_w = int(fixed_grid_w)

    small, mask, line_grid = to_grid_slic_pixel_art(
        rgb, alpha, grid_w, already_outlined=already_outlined
    )

    if use_image_colors:
        idx, palette = quantize_image_colors(
            small, mask, merge_delta_e=6.5, max_colors=None
        )
    else:
        idx, palette = map_colors(small, mask, disabled_codes=disabled_codes, use_ciede2000=True)

    if is_mini:
        idx = despeckle_grid(idx, min_neighbors=2, protected_mask=line_grid)
        if not use_image_colors:
            idx, palette = limit_palette_colors(
                idx, palette, max_colors=10, min_beads=3, protect_accents=True
            )

    orig_fg = idx >= 0
    if is_mini and sketch_mode != SKETCH_FULL:
        detail_grid = extract_detail_grid(rgb, alpha, (small.shape[1], small.shape[0]))
        if line_grid is not None:
            detail_grid = np.maximum(detail_grid, line_grid.astype(np.float32))
        idx, palette, _ = apply_sketch_style(
            idx, palette, detail_grid, sketch_mode=sketch_mode, fill_code=sketch_fill_code
        )

    if should_add_outline:
        idx, palette = add_outline(
            idx,
            palette,
            thickness=1,
            color_code=outline_code,
            connectivity=4,
            source_mask=orig_fg,
        )

    return idx, palette, count_pieces(idx), already_outlined


def tight_crop_to_beads(rgb, alpha, bg_tol=20.0):
    """Cắt sát triệt để 4 cạnh ảnh mẫu sao cho khung cắt chạm đúng mép hạt đầu và cuối."""
    h, w = alpha.shape
    fg = alpha >= 128
    if not fg.any():
        return rgb, alpha

    # Đo màu nền từ các pixel ngoài vùng fg (hoặc viền ảnh nếu không có vùng trong suốt)
    bg_samples = rgb[~fg] if (~fg).any() else np.vstack([rgb[0, :], rgb[-1, :]])
    if bg_samples.size > 0:
        bg_color = np.median(bg_samples.reshape(-1, 3), axis=0).astype(np.float32)
        diff = np.linalg.norm(rgb.astype(np.float32) - bg_color[None, None, :], axis=2)
        strict_fg = fg & (diff > bg_tol)
        if strict_fg.sum() >= 0.25 * fg.sum():
            fg = strict_fg

    ys, xs = np.where(fg)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    return rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]


def _snap_axis(signal, fg_proj, pitch):
    """Tìm độ lệch pha tốt nhất để đường lưới bắt dính đúng vào khe hở giữa các hạt."""
    n = len(fg_proj)
    best_off = 0.0
    best_score = -1.0
    step = 0.5
    off = 0.0
    while off < pitch:
        pos = off
        total = 0.0
        count = 0
        while pos < len(signal):
            idx = int(round(pos))
            if 0 <= idx < len(signal):
                total += float(signal[idx])
                count += 1
            pos += pitch
        score = total / max(1, count)
        if score > best_score:
            best_score = score
            best_off = off
        off += step

    nz = np.where(fg_proj > 0)[0]
    first_fg = int(nz[0]) if nz.size else 0
    last_fg = int(nz[-1]) if nz.size else n - 1

    # Lùi/tiến bội số pitch để bao sát mép hạt đầu và hạt cuối
    k_start = int(np.floor((first_fg - best_off) / pitch))
    k_end = int(np.ceil((last_fg - best_off) / pitch))
    start = max(0, int(round(best_off + k_start * pitch)))
    end = min(n, int(round(best_off + k_end * pitch)))
    if end <= start + 4:
        start, end = 0, n
    cells = max(5, min(120, int(round((end - start) / pitch))))
    return start, end, cells


def snap_pixel_grid(rgb, alpha):
    """Tự ước lượng bước ô vuông và căn pha lưới dính sát khe hở giữa các hạt."""
    h, w = alpha.shape
    min_dim = min(h, w)
    lo = max(4, min_dim // 80)
    hi = max(lo + 4, min_dim // 8)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    dx = np.abs(np.diff(gray, axis=1)).mean(axis=0)
    dy = np.abs(np.diff(gray, axis=0)).mean(axis=1)

    px = _estimate_pitch_1d(dx, lo, hi)
    py = _estimate_pitch_1d(dy, lo, hi)
    if px is None and py is not None:
        px = py
    elif py is None and px is not None:
        py = px
    elif px is None and py is None:
        cols = 29
        rows = max(5, min(120, round(cols * h / max(1, w))))
        return 0, 0, w, h, cols, rows

    if abs(px - py) / max(px, py) < 0.15:
        avg_p = 0.5 * (px + py)
        px = py = avg_p

    fg = (alpha >= 128).astype(np.uint8)
    x0, x1, cols = _snap_axis(dx, fg.sum(axis=0), px)
    y0, y1, rows = _snap_axis(dy, fg.sum(axis=1), py)
    return x0, y0, x1, y1, cols, rows


def _estimate_pitch_1d(signal, lo, hi):
    """Ước lượng chu kỳ lặp (bước ô hạt) bằng tự tương quan của biên 1D."""
    n = len(signal)
    if n <= lo + 2:
        return None
    hi = min(hi, n - 1)
    if hi <= lo:
        return None
    s = signal.astype(np.float64) - float(signal.mean())
    if float(np.std(s)) < 1e-6:
        return None
    ac = np.correlate(s, s, mode="full")[n - 1:]
    if ac[0] <= 1e-9:
        return None
    ac = ac / ac[0]
    window = ac[lo:hi + 1]
    best_val = float(window.max())
    if best_val < 0.12:
        return None
    # Ưu tiên đỉnh cục bộ đầu tiên đạt >= 82% cực đại để tránh chọn nhầm bội số 2x bước ô
    thr = 0.82 * best_val
    for lag in range(lo, hi + 1):
        val = float(ac[lag])
        if val >= thr:
            prev_v = float(ac[lag - 1]) if lag > lo else -1.0
            next_v = float(ac[lag + 1]) if lag < hi else -1.0
            if val >= prev_v and val >= next_v:
                return float(lag)
    return float(lo + int(np.argmax(window)))


def estimate_pixel_grid(rgb, alpha):
    """Tự ước lượng (số cột, số hàng) của ảnh mẫu đã chia pixel / hạt nhựa sẵn."""
    h, w = alpha.shape
    min_dim = min(h, w)
    lo = max(4, min_dim // 80)
    hi = max(lo + 4, min_dim // 8)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    dx = np.abs(np.diff(gray, axis=1)).mean(axis=0)
    dy = np.abs(np.diff(gray, axis=0)).mean(axis=1)

    px = _estimate_pitch_1d(dx, lo, hi)
    py = _estimate_pitch_1d(dy, lo, hi)
    if px is None and py is not None:
        px = py
    elif py is None and px is not None:
        py = px
    elif px is None and py is None:
        est_c = 29
        est_r = max(5, min(120, round(est_c * h / max(1, w))))
        return est_c, est_r

    est_cols = int(np.clip(round(w / px), 5, 120))
    est_rows = int(np.clip(round(h / py), 5, 120))
    return est_cols, est_rows


def _grid_recon_error(work_rgb_f, fg, cols, rows):
    """Đo sai số tái tạo (MAE, RMSE) ở vùng lõi [22%..78%] mỗi ô hoàn toàn vector hóa."""
    wh, ww = fg.shape
    xs_f = (np.arange(ww, dtype=np.float32) + 0.5) / ww
    ys_f = (np.arange(wh, dtype=np.float32) + 0.5) / wh

    col_pos = xs_f * cols
    row_pos = ys_f * rows
    col_idx = np.clip(col_pos.astype(np.int32), 0, cols - 1)
    row_idx = np.clip(row_pos.astype(np.int32), 0, rows - 1)
    fx = col_pos - col_idx
    fy = row_pos - row_idx

    core_x = (fx >= 0.22) & (fx <= 0.78)
    core_y = (fy >= 0.22) & (fy <= 0.78)
    core_2d = fg & (core_y[:, None] & core_x[None, :])
    if not core_2d.any():
        return 999.0, 999.0

    cell_id = (row_idx[:, None] * cols + col_idx[None, :])[core_2d]
    n_cells = rows * cols
    cnt = np.bincount(cell_id, minlength=n_cells).astype(np.float32)
    denom = np.maximum(cnt, 1.0)

    pix = work_rgb_f[core_2d]
    dr = pix[:, 0] - (np.bincount(cell_id, weights=pix[:, 0], minlength=n_cells) / denom)[cell_id]
    dg = pix[:, 1] - (np.bincount(cell_id, weights=pix[:, 1], minlength=n_cells) / denom)[cell_id]
    db = pix[:, 2] - (np.bincount(cell_id, weights=pix[:, 2], minlength=n_cells) / denom)[cell_id]

    mae = float(np.mean((np.abs(dr) + np.abs(dg) + np.abs(db)) / 3.0))
    rmse = float(np.sqrt(np.mean((dr * dr + dg * dg + db * db) / 3.0)))
    return mae, rmse


def optimize_pixel_grid(rgb, alpha):
    """Tự tìm cặp (số cột, số hàng) có sai số tái tạo lõi thấp nhất so với ảnh gốc."""
    h, w = alpha.shape
    scale = min(1.0, 320.0 / max(1, max(h, w)))
    ww, wh = max(16, round(w * scale)), max(16, round(h * scale))
    work_rgb = cv2.resize(rgb, (ww, wh), interpolation=cv2.INTER_AREA) if scale < 1.0 else rgb
    work_alpha = cv2.resize(alpha, (ww, wh), interpolation=cv2.INTER_NEAREST) if scale < 1.0 else alpha
    work_rgb_f = work_rgb.astype(np.float32)
    fg = work_alpha >= 128

    est_c, est_r = estimate_pixel_grid(rgb, alpha)
    c_lo = max(8, int(round(est_c * 0.72)))
    c_hi = min(95, int(round(est_c * 1.45)))

    best_cols, best_rows = est_c, est_r
    best_mae = 999.0
    best_score = float("inf")

    for c in range(c_lo, c_hi + 1):
        r_center = int(round(c * h / max(1, w)))
        r_lo = max(8, r_center - 2)
        r_hi = min(95, r_center + 2)
        for r in range(r_lo, r_hi + 1):
            mae, rmse = _grid_recon_error(work_rgb_f, fg, c, r)
            score = 0.5 * mae + 0.5 * rmse + 0.03 * (c + r)
            if score < best_score:
                best_score = score
                best_mae = mae
                best_cols, best_rows = c, r

    return best_cols, best_rows, best_mae


def sample_pixel_grid(rgb, alpha, cols, rows):
    """Lấy màu trung vị ở vùng lõi chính giữa [22%..78%] mỗi ô để tránh khe hở giữa các hạt."""
    h, w = alpha.shape
    cols, rows = max(1, int(cols)), max(1, int(rows))
    small = np.zeros((rows, cols, 3), dtype=np.float32)
    mask = np.zeros((rows, cols), dtype=bool)
    fg_all = alpha >= 128

    for r in range(rows):
        y0 = r * h / rows
        y1 = (r + 1) * h / rows
        cy0 = max(0, min(h - 1, int(round(y0 + 0.22 * (y1 - y0)))))
        cy1 = max(cy0 + 1, min(h, int(round(y0 + 0.78 * (y1 - y0)))))
        for c in range(cols):
            x0 = c * w / cols
            x1 = (c + 1) * w / cols
            cx0 = max(0, min(w - 1, int(round(x0 + 0.22 * (x1 - x0)))))
            cx1 = max(cx0 + 1, min(w, int(round(x0 + 0.78 * (x1 - x0)))))
            core_a = alpha[cy0:cy1, cx0:cx1]
            if core_a.size == 0 or float(core_a.mean()) < 128.0:
                continue
            mask[r, c] = True
            core_fg = fg_all[cy0:cy1, cx0:cx1]
            core_rgb = rgb[cy0:cy1, cx0:cx1]
            if core_fg.any():
                small[r, c] = np.median(core_rgb[core_fg], axis=0)
            else:
                small[r, c] = np.median(core_rgb.reshape(-1, 3), axis=0)

    return np.clip(small, 0, 255), mask


def render_grid_alignment_preview(rgb, cols, rows, max_side=600):
    """Vẽ lưới mỏng và chấm đỏ tại tâm mỗi ô để căn khớp đúng từng hạt mẫu gốc."""
    h, w = rgb.shape[:2]
    scale = min(1.0, max_side / max(1, max(h, w)))
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    out = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_AREA) if scale < 1.0 else rgb.copy()
    cols, rows = max(1, int(cols)), max(1, int(rows))

    for c in range(cols + 1):
        x = min(nw - 1, int(round(c * nw / cols)))
        cv2.line(out, (x, 0), (x, nh - 1), (120, 120, 120), 1)
    for r in range(rows + 1):
        y = min(nh - 1, int(round(r * nh / rows)))
        cv2.line(out, (0, y), (nw - 1, y), (120, 120, 120), 1)

    cell_px = min(nw / cols, nh / rows)
    rad = max(2, min(4, int(round(cell_px * 0.14))))
    for r in range(rows):
        cy = min(nh - 1, int(round((r + 0.5) * nh / rows)))
        for c in range(cols):
            cx = min(nw - 1, int(round((c + 0.5) * nw / cols)))
            cv2.circle(out, (cx, cy), rad, (235, 30, 30), -1)
    return out


def build_pixel_1to1_plan(rgba, cols, rows, disabled_codes=None, use_image_colors=True):
    """Lấy thẳng 1:1 bố cục từ ảnh mẫu đã chia pixel sẵn."""
    alpha = rgba[..., 3]
    a_f = alpha.astype(np.float32)[..., None] / 255.0
    rgb = np.clip(rgba[..., :3].astype(np.float32) * a_f + 255.0 * (1.0 - a_f), 0, 255).astype(np.uint8)
    small, mask = sample_pixel_grid(rgb, alpha, cols, rows)
    if use_image_colors:
        idx, palette = quantize_image_colors(small, mask, merge_delta_e=6.5, max_colors=None)
    else:
        idx, palette = map_colors(small, mask, disabled_codes=disabled_codes, use_ciede2000=True)
    return idx, palette, count_pieces(idx)


def estimate_minutes(bead_count, num_colors, bead_mm=2.6):
    """Ước tính khoảng thời gian hoàn thiện (phút), gồm cả tìm màu và ủi."""
    rate = 14.0 if bead_mm <= 3.0 else 17.0
    base = bead_count / rate + num_colors * 0.4 + 4.0
    low = max(5, int(round(base * 0.85)))
    high = max(low + 2, int(round(base * 1.15)))
    return low, high


def build_bead_plan(
    rgba,
    grid_w,
    style,
    strength,
    contrast,
    saturation,
    keep_brightness,
    smooth,
    kmeans_k,
    detail_boost,
    edge_darken,
    dither,
    disabled_codes,
    use_ciede2000,
    use_despeckle,
    protect_details,
    remove_small,
    keep_largest,
    enable_outline,
    outline_thickness,
    outline_code,
    outline_conn,
    max_colors=None,
    min_beads=1,
    mini_mode=False,
    protect_accents=True,
    internal_lines=0.0,
    sketch_mode=SKETCH_FULL,
    sketch_fill_code="19",
):
    """Chạy trọn bộ pipeline tạo 1 bản mẫu hạt nhựa từ ảnh RGBA đã cắt sát."""
    mid, method_label, _ = simplify(
        rgba,
        style,
        strength,
        contrast,
        saturation,
        keep_brightness,
        smooth,
        kmeans_k=kmeans_k,
        detail_boost=detail_boost,
    )
    alpha_in = clean_silhouette(rgba[..., 3], grid_w) if mini_mode else rgba[..., 3]
    if mini_mode:
        k_mini = max(6, int(max_colors or 8))
        small, mask = to_grid_mini(mid, alpha_in, grid_w, k_clusters=k_mini)
    else:
        small, mask = to_grid(mid, alpha_in, grid_w)
    detail_grid = extract_detail_grid(mid, alpha_in, (small.shape[1], small.shape[0]))
    mask, _ = clean_mask(mask, remove_small, keep_largest)

    small_proc = apply_edge_darkening(small, detail_grid, edge_darken)
    small_proc = apply_bayer_dither(small_proc, dither)
    idx, palette = map_colors(
        small_proc, mask, disabled_codes=disabled_codes, use_ciede2000=use_ciede2000
    )
    if use_despeckle:
        protected = (detail_grid > 0.35) if protect_details else None
        idx = despeckle_grid(idx, min_neighbors=2, protected_mask=protected)
    if max_colors is not None:
        idx, palette = limit_palette_colors(
            idx,
            palette,
            max_colors=max_colors,
            min_beads=min_beads,
            protect_accents=protect_accents,
        )
    if mini_mode and internal_lines > 0:
        idx, palette = apply_internal_lines(
            idx, palette, detail_grid, strength=internal_lines, outline_code=outline_code
        )
    orig_fg = idx >= 0
    if mini_mode and sketch_mode != SKETCH_FULL:
        idx, palette, _ = apply_sketch_style(
            idx, palette, detail_grid, sketch_mode=sketch_mode, fill_code=sketch_fill_code
        )
    if enable_outline:
        idx, palette = add_outline(
            idx,
            palette,
            thickness=outline_thickness,
            color_code=outline_code,
            connectivity=outline_conn,
            source_mask=orig_fg,
        )
    pieces = count_pieces(idx)
    return mid, method_label, idx, palette, pieces


def summarize(idx, palette, fixed_24=False):
    """Trả về bảng thống kê số lượng hạt (màu gốc của ảnh hoặc đủ 24 màu cố định)."""
    if fixed_24:
        used = {c["code"]: int((idx == i).sum()) for i, c in enumerate(palette)}
        return [
            {
                "Mã số": c["code"],
                "Mã ô": c["id"],
                "Tên màu": c["name"],
                "Số lượng hạt": used.get(c["code"], 0),
            }
            for c in all_colors()
        ]
    return [
        {
            "Mã số": c["code"],
            "Mã màu": c["id"],
            "Tên màu": c["name"],
            "Số lượng hạt": int((idx == i).sum()),
        }
        for i, c in enumerate(palette)
    ]


def render_preview(idx, palette, cell=20, bead_style=True, show_grid=True):
    bg = (200, 200, 200)  # nền xám để thấy được hạt trắng
    h, w = idx.shape
    img = Image.new("RGB", (w * cell, h * cell), bg)
    d = ImageDraw.Draw(img)
    for y in range(h):
        for x in range(w):
            x0, y0 = x * cell, y * cell
            box = [x0, y0, x0 + cell - 1, y0 + cell - 1]
            if idx[y, x] >= 0:
                color = palette[idx[y, x]]["rgb"]
                if bead_style:
                    d.ellipse(box, fill=color)
                    r = cell // 8
                    cx, cy = x0 + cell // 2, y0 + cell // 2
                    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=bg)
                else:
                    d.rectangle(box, fill=color)
            if show_grid:
                d.rectangle(box, outline=(175, 175, 175))
    return img
