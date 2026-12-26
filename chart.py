import io
import numpy as np
try:
    import plotly.graph_objects as go
except ImportError:
    go = None
from PIL import Image, ImageDraw, ImageFont
from palette import all_colors

DPI, A4, BOARD = 300, (2480, 3508), 29
MM = DPI / 25.4


def font(size):
    for name in (
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
        "arial.ttf",
        "DejaVuSans.ttf",
    ):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default(size)


def ink(rgb):
    """Chữ đen trên nền sáng, chữ trắng trên nền tối."""
    r, g, b = rgb
    return "black" if 0.299 * r + 0.587 * g + 0.114 * b > 140 else "white"


def draw_cells(d, idx, palette, left, top, cell, col0=0, row0=0):
    """Vẽ lưới, tô màu, ghi mã số màu và số hàng/cột."""
    h, w = idx.shape
    code_font = font(max(6, int(cell * 0.55)))
    axis_font = font(max(14, min(34, int(cell * 0.34))))
    px = lambda i: left + round(i * cell)
    py = lambda i: top + round(i * cell)
    for y in range(h):
        for x in range(w):
            c = palette[idx[y, x]] if idx[y, x] >= 0 else None
            fill = c["rgb"] if c else (255, 255, 255)
            d.rectangle([px(x), py(y), px(x + 1), py(y + 1)], fill=fill, outline=(120, 120, 120))
            if c:
                d.text((px(x + 0.5), py(y + 0.5)), c["code"], fill=ink(fill), font=code_font, anchor="mm")
    step = 1 if cell >= 45 else 5
    for x in range(w):
        if x == 0 or (col0 + x + 1) % step == 0:
            d.text((px(x + 0.5), top - 25), str(col0 + x + 1), fill="black", font=axis_font, anchor="mm")
    for y in range(h):
        if y == 0 or (row0 + y + 1) % step == 0:
            d.text((left - 35, py(y + 0.5)), str(row0 + y + 1), fill="black", font=axis_font, anchor="mm")


def draw_legend(d, idx, palette, top):
    """Chú giải ở mép dưới: tự co khoảng cách dòng để không tràn khỏi khổ A4."""
    used = [(c, int((idx == i).sum())) for i, c in enumerate(palette)]
    used = [(c, n) for c, n in used if n]
    total = sum(n for _, n in used)
    d.text((120, top), f"Cần {len(used)} màu, {total} hạt", fill="black", font=font(42))
    if not used:
        return

    rows = -(-len(used) // 3)
    list_top = top + 68
    avail_h = max(rows * 44, A4[1] - list_top - 110)
    row_h = min(76, max(44, avail_h // max(1, rows)))
    swatch_h = max(32, row_h - 14)
    swatch_w = max(56, round(swatch_h * 1.38))
    code_font = font(max(24, min(38, round(swatch_h * 0.62))))
    text_font = font(max(24, min(36, round(swatch_h * 0.58))))

    for k, (c, n) in enumerate(used):
        x = 120 + (k // rows) * 760
        y = list_top + (k % rows) * row_h
        d.rectangle([x, y, x + swatch_w, y + swatch_h], fill=c["rgb"], outline="black")
        d.text(
            (x + swatch_w // 2, y + swatch_h // 2),
            c["code"],
            fill=ink(c["rgb"]),
            font=code_font,
            anchor="mm",
        )
        d.text(
            (x + swatch_w + 18, y + swatch_h // 2),
            f"{c['name']}: {n} hạt",
            fill="black",
            font=text_font,
            anchor="lm",
        )


def render_chart(idx, palette, cell=36):
    h, w = idx.shape
    img = Image.new("RGB", (w * cell + 90, h * cell + 70), "white")
    draw_cells(ImageDraw.Draw(img), idx, palette, 70, 50, cell)
    return img


def make_mask_editor_figure(overlay_rgb, dragmode="lasso"):
    """Hình Plotly tương tác để khoanh tự do (lasso) hoặc kéo khung (box) chỉnh vùng xóa phông."""
    h, w = overlay_rgb.shape[:2]
    xs = np.linspace(0, max(0, w - 1), 24)
    ys = np.linspace(0, max(0, h - 1), 24)
    gx, gy = np.meshgrid(xs, ys)

    fig = go.Figure()
    fig.add_trace(go.Image(z=overlay_rgb))
    fig.add_trace(
        go.Scatter(
            x=gx.ravel(),
            y=gy.ravel(),
            mode="markers",
            marker=dict(size=6, opacity=0),
            hoverinfo="skip",
            showlegend=False,
        )
    )
    fig.update_xaxes(visible=False, range=[-0.5, w - 0.5], constrain="domain")
    fig.update_yaxes(visible=False, range=[h - 0.5, -0.5], scaleanchor="x")
    fig.update_layout(
        dragmode=dragmode,
        height=480,
        margin=dict(l=0, r=0, t=0, b=0),
        showlegend=False,
    )
    return fig


def make_figure(idx, palette):
    """Bản vẽ tương tác: hỗ trợ cả bảng màu động bất kỳ số lượng màu."""
    h, w = idx.shape
    z = np.where(idx >= 0, np.clip(idx, 0, max(0, len(palette) - 1)) + 1, 0)
    fills = ["rgb(255,255,255)"] + ["rgb(%d,%d,%d)" % tuple(c["rgb"]) for c in palette]
    n = len(fills)
    scale = [[edge / n, color] for i, color in enumerate(fills) for edge in (i, i + 1)]
    text = [[palette[v - 1]["code"] if v > 0 else "" for v in row] for row in z]
    names = [[palette[v - 1]["name"] if v > 0 else "Ô trống" for v in row] for row in z]
    fig = go.Figure(
        go.Heatmap(
            z=z,
            x=list(range(1, w + 1)),
            y=list(range(1, h + 1)),
            zmin=-0.5,
            zmax=n - 0.5,
            colorscale=scale,
            showscale=False,
            text=text,
            texttemplate="%{text}",
            customdata=names,
            xgap=1,
            ygap=1,
            hovertemplate="Cột %{x}, hàng %{y}<br>%{text} %{customdata}<extra></extra>",
        )
    )
    fig.update_xaxes(side="top", constrain="domain")
    fig.update_yaxes(autorange="reversed", scaleanchor="x", constrain="domain")
    fig.update_layout(
        height=750,
        margin=dict(l=40, r=10, t=40, b=10),
        dragmode="pan",
        plot_bgcolor="rgb(150,150,150)",
    )
    return fig


def make_pdf(idx, palette, bead_mm, true_scale=True):
    """Trang 1: toàn cảnh. Các trang sau: từng vùng tối đa 29x29. Mỗi trang có chú giải gọn."""
    h, w = idx.shape
    cell = (bead_mm if true_scale else 6.5) * MM

    page = Image.new("RGB", A4, "white")
    d = ImageDraw.Draw(page)
    d.text((120, 90), f"Toàn cảnh – lưới {w} x {h} hạt", fill="black", font=font(58))
    grid_top = 240
    small = min(2250 / w, 2080 / h)
    left = (A4[0] - round(w * small)) // 2
    draw_cells(d, idx, palette, left, grid_top, small)
    for x in range(0, w + 1, BOARD):
        d.line(
            [(left + round(x * small), grid_top), (left + round(x * small), grid_top + round(h * small))],
            fill="black",
            width=5,
        )
    for y in range(0, h + 1, BOARD):
        d.line(
            [(left, grid_top + round(y * small)), (left + round(w * small), grid_top + round(y * small))],
            fill="black",
            width=5,
        )
    draw_legend(d, idx, palette, grid_top + round(h * small) + 55)
    pages = [page]

    for by in range(0, h, BOARD):
        for bx in range(0, w, BOARD):
            tile = idx[by:by + BOARD, bx:bx + BOARD]
            if (tile < 0).all():
                continue
            page = Image.new("RGB", A4, "white")
            d = ImageDraw.Draw(page)
            d.text(
                (120, 90),
                f"Vùng hàng {by // BOARD + 1}, cột {bx // BOARD + 1}",
                fill="black",
                font=font(58),
            )
            tile_top = 230
            left = (A4[0] - round(BOARD * cell)) // 2
            draw_cells(d, tile, palette, left, tile_top, cell, bx, by)
            bottom = tile_top + round(BOARD * cell)
            if true_scale:
                d.line([(left, bottom + 50), (left + round(50 * MM), bottom + 50)], fill="black", width=5)
                d.text((left, bottom + 68), "Vạch kiểm tra: phải dài đúng 50 mm", fill="black", font=font(32))
                legend_top = bottom + 140
            else:
                legend_top = bottom + 80
            draw_legend(d, tile, palette, legend_top)
            pages.append(page)

    buf = io.BytesIO()
    pages[0].save(buf, "PDF", save_all=True, append_images=pages[1:], resolution=DPI, quality=95)
    return buf.getvalue()
