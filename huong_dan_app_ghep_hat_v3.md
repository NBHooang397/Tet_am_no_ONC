# Hướng Dẫn Xây Dựng Ứng Dụng Chuyển Ảnh Thành Mẫu Ghép Hạt Nhựa (24 Màu) – Bản 3

Ứng dụng web (**Python + Streamlit**) chuyển ảnh chụp thành **bản vẽ ghép hạt Perler/Hama có mã số màu 01–24**, dùng 24 màu trong Khay Màu Mẫu 1.

> **Trạng thái mã:** bản 3 đã chạy thử trên ảnh tổng hợp, không tách nền và không dùng AI (bảng 24 màu, tạo PDF, khởi chạy `app.py`). **Chưa kiểm thử:** tách nền, mô hình AI trong app, `calibrate.py`, thao tác zoom trên trình duyệt và in ra giấy.

## 1. Thay đổi so với bản 2

| Yêu cầu | Cách xử lý |
|---|---|
| Mã màu cố định | `01`–`24` theo thứ tự khay (R1C1 = `01` … R4C6 = `24`), bỏ một màu cũng không làm đổi số màu khác |
| Số trên bản vẽ | Mỗi ô có hạt hiển thị mã số của màu |
| Thống kê | Bảng luôn đủ 24 dòng, kể cả màu có 0 hạt |
| PDF | Trang toàn cảnh có đánh số, chú giải ở mép dưới chỉ gồm màu cần dùng và số lượng |
| Zoom | Plotly: cuộn để phóng to/thu nhỏ, kéo để di chuyển |
| Độ chi tiết | 300 DPI, mỗi trang chi tiết là một vùng tối đa 29×29 ô |

## 2. Cấu trúc dự án

```text
pixel-bead-app/
├── models/
│   ├── Hayao.onnx
│   ├── Shinkai.onnx
│   ├── Paprika.onnx
│   └── face_paint_512_v2.onnx   # tùy chọn, cho chân dung
├── app.py
├── processor.py
├── palette.py
├── chart.py
├── calibrate.py
└── requirements.txt
```

`requirements.txt` (Python 3.12+):

```text
rembg[cpu]==2.0.98
streamlit>=1.50,<2
opencv-python-headless
scikit-image
pandas
pillow
plotly
```

```bash
pip install -r requirements.txt
```

## 3. Chọn phong cách

Hayao, Shinkai, Paprika là **ba bộ trọng số khác nhau**, không phải ba thông số của một mô hình. Thông số chỉnh được là độ đậm phong cách, tương phản và bão hòa.

| Phong cách | Nên thử với | Cường độ | Tương phản | Bão hòa | Đặc điểm cần lưu ý |
|---|---|---|---|---|---|
| Hayao | Hoa lá, cây cỏ, thú cưng | 1.00 | 1.05 | 1.10 | Mảng màu mềm |
| Shinkai | Phong cảnh, đồ vật | 1.00 | 1.15 | 1.15 | Dễ sáng và nhạt hơn |
| Paprika | Hoa, đồ vật màu đậm | 0.85 | 1.00 | 1.00 | Nét mạnh, màu dễ lệch |
| face_paint_512_v2 | Chân dung | 1.00 | 1.10 | 1.05 | Cần tải mô hình riêng |

Các giá trị trên là **điểm khởi đầu đề xuất**, chưa được tinh chỉnh trên mẫu hạt thật.

## 4. Chuẩn bị mô hình

Nếu đã có file `animegan_models.zip` đi kèm, chỉ cần giải nén vào `models/`.

Nếu muốn tự tạo, dùng môi trường ảo riêng:

```bash
git clone --depth 1 https://github.com/TachibanaYoshino/AnimeGANv2 ag
pip install tensorflow==2.22.1 tf2onnx==1.18.0 onnx
python convert.py models
```

File `convert.py` (đặt cạnh thư mục `ag`):

```python
import os, sys, subprocess, tensorflow as tf
tf1 = tf.compat.v1
tf1.disable_eager_execution()
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for style, ck in [("Hayao","Hayao-99.ckpt"),("Paprika","Paprika-98.ckpt"),("Shinkai","Shinkai-53.ckpt")]:
    path = f"ag/checkpoint/generator_{style}_weight/{ck}"
    tf1.reset_default_graph()
    saver = tf1.train.import_meta_graph(path + ".meta", clear_devices=True)
    g = tf1.get_default_graph()
    ins = [o.outputs[0].name for o in g.get_operations() if o.type.startswith("Placeholder")]
    outs = [o.outputs[0].name for o in g.get_operations() if o.name.endswith("out_layer/Tanh")]
    with tf1.Session() as s:
        saver.restore(s, path)
        gd = tf1.graph_util.convert_variables_to_constants(s, g.as_graph_def(), [outs[0].split(":")[0]])
    pb = f"{out}/{style}.pb"
    open(pb, "wb").write(gd.SerializeToString())
    subprocess.run([sys.executable, "-m", "tf2onnx.convert", "--graphdef", pb, "--output", f"{out}/{style}.onnx",
                    "--inputs", ins[0], "--outputs", outs[0], "--opset", "13"], check=True)
    os.remove(pb)
```

> **Giấy phép:** AnimeGANv2 chỉ cho dùng miễn phí với mục đích phi thương mại. Muốn bán sản phẩm hoặc dịch vụ phải xin phép tác giả.

## 5. Mã nguồn

### 5.1. `palette.py`

```python
import json
from pathlib import Path
import numpy as np
from skimage.color import rgb2lab

CALIBRATION_FILE = Path(__file__).parent / "palette_calibrated.json"

_COLORS = [
    ("R1C1", "Xanh bạc hà", (138, 243, 178)), ("R1C2", "Xanh dương nhạt", (112, 214, 245)),
    ("R1C3", "Tím oải hương", (184, 164, 227)), ("R1C4", "Hồng phấn", (249, 198, 222)),
    ("R1C5", "Kem / Da sáng", (252, 229, 205)), ("R1C6", "Vàng chanh", (255, 230, 25)),
    ("R2C1", "Xanh lá tươi", (40, 180, 70)), ("R2C2", "Xanh dương tươi", (31, 164, 232)),
    ("R2C3", "Tím trung bình", (124, 82, 201)), ("R2C4", "Hồng sen", (235, 75, 136)),
    ("R2C5", "Cam nghệ", (235, 150, 40)), ("R2C6", "Vàng đậm", (255, 194, 20)),
    ("R3C1", "Xanh lá đậm", (13, 122, 60)), ("R3C2", "Xanh dương đậm", (16, 52, 166)),
    ("R3C3", "Tím than", (52, 29, 107)), ("R3C4", "Đỏ tươi", (214, 28, 21)),
    ("R3C5", "Nâu đất", (120, 63, 26)), ("R3C6", "Cam đỏ", (245, 91, 17)),
    ("R4C1", "Trong suốt", (230, 232, 235)), ("R4C2", "Trắng tinh", (255, 255, 255)),
    ("R4C3", "Xám sáng", (158, 163, 168)), ("R4C4", "Xám đậm", (94, 98, 102)),
    ("R4C5", "Xám than", (46, 49, 54)), ("R4C6", "Đen tuyền", (18, 18, 18)),
]
def all_colors():
    """24 màu theo thứ tự khay; mã số 01-24 không đổi."""
    measured = {}
    if CALIBRATION_FILE.exists():
        measured = json.loads(CALIBRATION_FILE.read_text(encoding="utf-8"))
    return [{"code": f"{no:02d}", "id": i, "name": n, "rgb": tuple(measured.get(i, rgb)), "is_clear": i == "R4C1"}
            for no, (i, n, rgb) in enumerate(_COLORS, start=1)]

def get_active_palette(exclude_clear=True):
    active = [c for c in all_colors() if not (exclude_clear and c["is_clear"])]
    rgb = np.array([c["rgb"] for c in active], dtype=np.float64) / 255.0
    return active, rgb2lab(rgb.reshape(1, -1, 3)).reshape(-1, 3)
```

### 5.2. `processor.py`

```python
import io
from pathlib import Path
import cv2
import numpy as np
import onnxruntime as ort
import streamlit as st
from PIL import Image, ImageDraw, ImageEnhance, ImageOps
from rembg import new_session, remove
from skimage.color import rgb2lab
from palette import all_colors, get_active_palette

MODELS = Path(__file__).parent / "models"
SMOOTH = "Làm mịn (không AI)"
STYLES = {
    "Hayao – hoa lá, cây cỏ":   {"file": "Hayao.onnx", "strength": 1.00, "contrast": 1.05, "saturation": 1.10},
    "Shinkai – phong cảnh":     {"file": "Shinkai.onnx", "strength": 1.00, "contrast": 1.15, "saturation": 1.15},
    "Paprika – màu đậm":        {"file": "Paprika.onnx", "strength": 0.85, "contrast": 1.00, "saturation": 1.00},
    "Chân dung (face_paint)":   {"file": "face_paint_512_v2.onnx", "strength": 1.00, "contrast": 1.10, "saturation": 1.05},
    SMOOTH:                     {"file": None, "strength": 1.00, "contrast": 1.00, "saturation": 1.00},
}

@st.cache_resource
def rembg_session():
    return new_session("u2net")

@st.cache_resource
def onnx_session(path):
    return ort.InferenceSession(path, providers=["CPUExecutionProvider"])

@st.cache_data(max_entries=5)
def cut_out(data, remove_bg):
    """Đọc ảnh, xoay theo EXIF, tách nền, cắt sát chủ thể. Trả về mảng RGBA."""
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGBA")
    img.thumbnail((2000, 2000))
    if remove_bg:
        img = remove(img, session=rembg_session())
    bbox = img.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
    return np.array(img.crop(bbox) if bbox else img)

@st.cache_data(max_entries=10)
def run_animegan(rgb, path, max_side=512):
    session = onnx_session(path)
    h, w = rgb.shape[:2]
    scale = min(1.0, max_side / max(w, h))
    nw, nh = (max(256, int(v * scale) // 32 * 32) for v in (w, h))
    x = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_AREA).astype(np.float32) / 127.5 - 1.0
    meta = session.get_inputs()[0]
    nchw = meta.shape[1] == 3
    x = x.transpose(2, 0, 1)[None] if nchw else x[None]
    y = session.run(None, {meta.name: x})[0][0]
    if nchw:
        y = y.transpose(1, 2, 0)
    y = np.clip((y + 1.0) * 127.5, 0, 255).astype(np.uint8)
    return cv2.resize(y, (w, h), interpolation=cv2.INTER_CUBIC)

def simplify(rgba, style, strength, contrast, saturation, keep_brightness, smooth):
    """Trả về (ảnh RGB trung gian, có dùng AI hay không)."""
    a = rgba[..., 3:].astype(np.float32) / 255.0
    rgb = (rgba[..., :3] * a + 255 * (1 - a)).astype(np.uint8)
    file = STYLES[style]["file"]
    used_ai = bool(file) and (MODELS / file).exists()
    if used_ai:
        out = run_animegan(rgb, str(MODELS / file)).astype(np.float32)
        if keep_brightness:
            weight = a[..., 0]
            total = max(weight.sum(), 1.0)
            before = (rgb.mean(axis=2) * weight).sum() / total
            after = (out.mean(axis=2) * weight).sum() / total
            out = out * (before / max(after, 1.0))
        rgb = np.clip(out * strength + rgb * (1 - strength), 0, 255).astype(np.uint8)
    else:
        for _ in range(smooth):
            rgb = cv2.bilateralFilter(rgb, 9, 75, 75)
    img = ImageEnhance.Contrast(Image.fromarray(rgb)).enhance(contrast)
    return np.array(ImageEnhance.Color(img).enhance(saturation)), used_ai

def to_grid(rgb, alpha, grid_w):
    """Thu nhỏ theo trọng số alpha để nền không lem vào viền."""
    h, w = alpha.shape
    size = (grid_w, max(1, round(grid_w * h / w)))
    a = alpha.astype(np.float32) / 255.0
    small_a = cv2.resize(a, size, interpolation=cv2.INTER_AREA)
    small = cv2.resize(rgb.astype(np.float32) * a[..., None], size, interpolation=cv2.INTER_AREA)
    small = small / np.maximum(small_a, 1e-6)[..., None]
    return np.clip(small, 0, 255), small_a >= 0.5

def clean_mask(mask, remove_small, keep_largest):
    """Xóa cụm dưới 3 hạt (nối 4 hướng). Trả về (mặt nạ, số mảnh còn lại)."""
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=4)
    keep = list(range(1, n))
    if remove_small:
        keep = [i for i in keep if stats[i, cv2.CC_STAT_AREA] >= 3]
    if keep_largest and keep:
        keep = [max(keep, key=lambda i: stats[i, cv2.CC_STAT_AREA])]
    return np.isin(labels, keep), len(keep)

def map_colors(small, mask, exclude_clear):
    """Trả về (lưới chỉ số màu, -1 là ô trống; danh sách màu)."""
    palette, pal_lab = get_active_palette(exclude_clear)
    lab = rgb2lab(small / 255.0)
    idx = np.full(mask.shape, -1, dtype=int)
    if mask.any():
        dist = np.linalg.norm(lab[mask][:, None, :] - pal_lab[None], axis=2)
        idx[mask] = dist.argmin(axis=1)
    return idx, palette

def summarize(idx, palette):
    """Luôn trả về đủ 24 màu theo mã số, kể cả màu có 0 hạt."""
    used = {c["code"]: int((idx == i).sum()) for i, c in enumerate(palette)}
    return [{"Mã số": c["code"], "Mã ô": c["id"], "Tên màu": c["name"],
             "Số lượng hạt": used.get(c["code"], 0)} for c in all_colors()]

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
```

### 5.3. `chart.py` (bản vẽ đánh số, zoom và PDF)

```python
import io
import numpy as np
import plotly.graph_objects as go
from PIL import Image, ImageDraw, ImageFont
from palette import all_colors

DPI, A4, BOARD = 300, (2480, 3508), 29
MM = DPI / 25.4

def font(size):
    for name in ("arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default(size)  # có thể thiếu dấu tiếng Việt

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
    """Chú giải ở mép dưới: chỉ các màu có trong vùng idx, xếp 3 cột."""
    used = [(c, int((idx == i).sum())) for i, c in enumerate(palette)]
    used = [(c, n) for c, n in used if n]
    total = sum(n for _, n in used)
    d.text((120, top), f"Cần {len(used)} màu, {total} hạt", fill="black", font=font(44))
    rows = -(-len(used) // 3)
    for k, (c, n) in enumerate(used):
        x = 120 + (k // rows) * 760
        y = top + 75 + (k % rows) * 76
        d.rectangle([x, y, x + 86, y + 62], fill=c["rgb"], outline="black")
        d.text((x + 43, y + 31), c["code"], fill=ink(c["rgb"]), font=font(38), anchor="mm")
        d.text((x + 105, y + 31), f"{c['name']}: {n} hạt", fill="black", font=font(36), anchor="lm")

def render_chart(idx, palette, cell=36):
    h, w = idx.shape
    img = Image.new("RGB", (w * cell + 90, h * cell + 70), "white")
    draw_cells(ImageDraw.Draw(img), idx, palette, 70, 50, cell)
    return img

def make_figure(idx, palette):
    """Bản vẽ tương tác: cuộn để zoom, kéo để di chuyển, rê chuột xem màu."""
    h, w = idx.shape
    colors = all_colors()
    for c in palette:
        colors[int(c["code"]) - 1] = c
    codes = np.array([int(c["code"]) for c in palette])
    z = np.where(idx >= 0, codes[np.clip(idx, 0, None)], 0)  # 0 là ô trống
    fills = ["rgb(255,255,255)"] + ["rgb(%d,%d,%d)" % tuple(c["rgb"]) for c in colors]
    n = len(fills)
    scale = [[edge / n, color] for i, color in enumerate(fills) for edge in (i, i + 1)]
    text = [[f"{v:02d}" if v else "" for v in row] for row in z]
    names = [[colors[v - 1]["name"] if v else "Ô trống" for v in row] for row in z]
    fig = go.Figure(go.Heatmap(
        z=z, x=list(range(1, w + 1)), y=list(range(1, h + 1)),
        zmin=-0.5, zmax=n - 0.5, colorscale=scale, showscale=False,
        text=text, texttemplate="%{text}", customdata=names, xgap=1, ygap=1,
        hovertemplate="Cột %{x}, hàng %{y}<br>%{text} %{customdata}<extra></extra>"))
    fig.update_xaxes(side="top", constrain="domain")
    fig.update_yaxes(autorange="reversed", scaleanchor="x", constrain="domain")
    fig.update_layout(height=750, margin=dict(l=40, r=10, t=40, b=10),
                      dragmode="pan", plot_bgcolor="rgb(150,150,150)")
    return fig

def make_pdf(idx, palette, bead_mm, true_scale=True):
    """Trang 1: toàn cảnh. Các trang sau: từng vùng tối đa 29x29. Mỗi trang có chú giải ở mép dưới."""
    h, w = idx.shape
    cell = (bead_mm if true_scale else 6.5) * MM

    page = Image.new("RGB", A4, "white")
    d = ImageDraw.Draw(page)
    d.text((120, 100), f"Toàn cảnh – lưới {w} x {h} hạt", fill="black", font=font(60))
    small = min(2250 / w, 2350 / h)
    left = (A4[0] - round(w * small)) // 2
    draw_cells(d, idx, palette, left, 260, small)
    for x in range(0, w + 1, BOARD):  # ranh giới các vùng
        d.line([(left + round(x * small), 260), (left + round(x * small), 260 + round(h * small))], fill="black", width=5)
    for y in range(0, h + 1, BOARD):
        d.line([(left, 260 + round(y * small)), (left + round(w * small), 260 + round(y * small))], fill="black", width=5)
    draw_legend(d, idx, palette, 260 + round(h * small) + 60)
    pages = [page]

    for by in range(0, h, BOARD):
        for bx in range(0, w, BOARD):
            tile = idx[by:by + BOARD, bx:bx + BOARD]
            if (tile < 0).all():
                continue
            page = Image.new("RGB", A4, "white")
            d = ImageDraw.Draw(page)
            d.text((120, 100), f"Vùng hàng {by // BOARD + 1}, cột {bx // BOARD + 1}", fill="black", font=font(60))
            left = (A4[0] - round(BOARD * cell)) // 2
            draw_cells(d, tile, palette, left, 280, cell, bx, by)
            bottom = 280 + round(BOARD * cell)
            if true_scale:
                d.line([(left, bottom + 60), (left + round(50 * MM), bottom + 60)], fill="black", width=5)
                d.text((left, bottom + 80), "Vạch kiểm tra: phải dài đúng 50 mm", fill="black", font=font(34))
            draw_legend(d, tile, palette, bottom + 160)
            pages.append(page)

    buf = io.BytesIO()
    pages[0].save(buf, "PDF", save_all=True, append_images=pages[1:], resolution=DPI, quality=95)
    return buf.getvalue()
```

### 5.4. `app.py`

```python
import io
import pandas as pd
import streamlit as st
from chart import make_figure, make_pdf, render_chart
from processor import (MODELS, SMOOTH, STYLES, clean_mask, cut_out, map_colors,
                       render_preview, simplify, summarize, to_grid)

st.set_page_config(page_title="Ảnh sang hạt nhựa", layout="wide")
st.title("🧩 Chuyển ảnh thành mẫu ghép hạt nhựa")

with st.sidebar:
    st.header("Lưới và hạt")
    bead_mm = st.selectbox("Cỡ hạt (mm)", [5.0, 2.6])
    grid_w = st.slider("Chiều rộng (số hạt)", 20, 116, 58)
    remove_bg = st.checkbox("Tách nền", True)

    st.header("Phong cách")
    style = st.selectbox("Phương pháp", list(STYLES))
    preset = STYLES[style]
    if preset["file"] and not (MODELS / preset["file"]).exists():
        st.warning(f"Thiếu models/{preset['file']}. Đang dùng làm mịn cơ bản.")
    strength = st.slider("Cường độ phong cách", 0.0, 1.0, preset["strength"], 0.05, key=f"s_{style}")
    contrast = st.slider("Tương phản", 0.8, 1.5, preset["contrast"], 0.05, key=f"c_{style}")
    saturation = st.slider("Bão hòa", 0.8, 1.5, preset["saturation"], 0.05, key=f"b_{style}")
    keep_brightness = st.checkbox("Giữ độ sáng như ảnh gốc", True)
    smooth = st.slider("Độ làm mịn (khi không dùng AI)", 0, 5, 2)

    st.header("Hạt và hiển thị")
    exclude_clear = st.checkbox("Bỏ hạt trong suốt", True)
    remove_small = st.checkbox("Xóa cụm 1–2 hạt", True)
    keep_largest = st.checkbox("Chỉ giữ mảnh lớn nhất", False)
    bead_style = st.checkbox("Xem dạng hạt tròn", True)
    show_grid = st.checkbox("Đường kẻ lưới", True)
    true_scale = st.checkbox("PDF đúng tỉ lệ hạt", bead_mm == 5.0, key=f"ts_{bead_mm}",
                             help="Tắt để phóng ô lên 6,5 mm cho dễ đọc số.")

file = st.file_uploader("Tải ảnh lên", type=["jpg", "jpeg", "png"])
if not file:
    st.stop()

with st.spinner("Đang xử lý..."):
    rgba = cut_out(file.getvalue(), remove_bg)
    mid, used_ai = simplify(rgba, style, strength, contrast, saturation, keep_brightness, smooth)
    small, mask = to_grid(mid, rgba[..., 3], grid_w)
    mask, pieces = clean_mask(mask, remove_small, keep_largest)
    idx, palette = map_colors(small, mask, exclude_clear)

if not (idx >= 0).any():
    st.warning("Không còn hạt nào. Thử tắt tách nền hoặc tăng chiều rộng lưới.")
    st.stop()
if pieces > 1:
    st.warning(f"Mẫu có {pieces} mảnh rời nhau. Sau khi ủi chúng sẽ không dính vào nhau.")

h, w = idx.shape
st.caption(f"{w} x {h} hạt, khoảng {w * bead_mm / 10:.1f} x {h * bead_mm / 10:.1f} cm")

col1, col2, col3 = st.columns(3)
col1.image(rgba, caption="Sau khi cắt / tách nền", width="stretch")
col2.image(mid, caption=style if used_ai else SMOOTH, width="stretch")
col3.image(render_preview(idx, palette, 16, bead_style, show_grid), caption="Mô phỏng", width="stretch")

st.subheader("Bản vẽ đánh số")
st.caption("Cuộn chuột hoặc chụm hai ngón để zoom, kéo để di chuyển, nhấp đúp để về toàn cảnh.")
st.plotly_chart(make_figure(idx, palette), width="stretch",
                config={"scrollZoom": True, "displaylogo": False})
chart_img = render_chart(idx, palette)
png = io.BytesIO()
chart_img.save(png, "PNG")
st.download_button("Tải bản vẽ PNG", png.getvalue(), "ban_ve.png", "image/png")
st.download_button("Tải PDF", make_pdf(idx, palette, bead_mm, true_scale), "ban_ve.pdf", "application/pdf")

st.subheader("Thống kê 24 màu")
df = pd.DataFrame(summarize(idx, palette))
used = int((df["Số lượng hạt"] > 0).sum())
st.markdown(f"**Tổng:** {df['Số lượng hạt'].sum()} hạt, dùng {used}/24 màu")
st.dataframe(df, width="stretch", hide_index=True, height=880)
```

### 5.5. `calibrate.py` (đo màu hạt thật)

```python
import json
import numpy as np
import streamlit as st
from PIL import Image, ImageDraw, ImageOps
from palette import CALIBRATION_FILE, all_colors

def to_linear(c):
    c = np.asarray(c, dtype=float) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255

st.title("Đo màu hạt thật")
file = st.file_uploader("Ảnh 24 mẫu đã ủi", type=["jpg", "jpeg", "png"])
if not file:
    st.stop()

img = ImageOps.exif_transpose(Image.open(file)).convert("RGB")
arr = np.array(img)
W, H = img.size

left, right = st.slider("Mép trái và phải của lưới mẫu (%)", 0, 100, (10, 90))
top, bottom = st.slider("Mép trên và dưới của lưới mẫu (%)", 0, 100, (15, 85))
wx = st.slider("Ô lấy trắng chuẩn: vị trí ngang (%)", 0, 95, 2)
wy = st.slider("Ô lấy trắng chuẩn: vị trí dọc (%)", 0, 95, 2)

white_box = (W * wx // 100, H * wy // 100, W * (wx + 5) // 100, H * (wy + 5) // 100)
x0, y0 = W * left / 100, H * top / 100
cw, ch = W * (right - left) / 600, H * (bottom - top) / 400
if cw < 10 or ch < 10:
    st.warning("Vùng lưới quá nhỏ.")
    st.stop()

overlay = img.copy()
d = ImageDraw.Draw(overlay)
line = max(2, W // 400)
d.rectangle(white_box, outline="blue", width=line)
boxes = []
for r in range(4):
    for c in range(6):
        cx, cy = x0 + (c + 0.5) * cw, y0 + (r + 0.5) * ch
        box = (int(cx - cw * 0.2), int(cy - ch * 0.2), int(cx + cw * 0.2), int(cy + ch * 0.2))
        boxes.append(box)
        d.rectangle(box, outline="red", width=line)
st.image(overlay, width="stretch")

def median(box):
    a, b, c, e = box
    return np.median(arr[b:e, a:c].reshape(-1, 3), axis=0)

gain = to_linear(245) / np.maximum(to_linear(median(white_box)), 1e-3)
result = {}
cols = st.columns(6)
for i, (color, box) in enumerate(zip(all_colors(), boxes)):
    if color["is_clear"]:
        continue
    rgb = [int(round(v)) for v in to_srgb(to_linear(median(box)) * gain)]
    result[color["id"]] = rgb
    cols[i % 6].color_picker(f"{color['code']} {color['name']}", "#%02X%02X%02X" % tuple(rgb),
                             disabled=True, key=f"{color['id']}_{rgb}")

if st.button("Lưu bảng màu đã đo"):
    CALIBRATION_FILE.write_text(json.dumps(result, indent=2), encoding="utf-8")
    st.success("Đã lưu. Mở lại app.py để dùng màu mới.")
```

## 6. Quy trình đo màu

1. Ủi 24 mẫu nhỏ (ví dụ mỗi màu 3×3 hạt), ủi giống cách bạn làm sản phẩm thật.
2. Xếp **đúng thứ tự khay** (4 hàng × 6 cột) trên giấy trắng, chừa lề giấy.
3. Chụp thẳng góc, dưới ánh sáng ban ngày gián tiếp, không dùng flash, không bộ lọc.
4. Chạy `streamlit run calibrate.py`, chỉnh cho ô đỏ nằm giữa từng mẫu và ô xanh nằm trên giấy trắng.
5. Bấm lưu. File `palette_calibrated.json` sẽ thay màu mặc định.

Ảnh điện thoại không cho màu tuyệt đối chính xác, nên hãy so lại bằng mắt. Nếu có máy quét phẳng thì kết quả thường ổn định hơn.

## 7. Chạy và in

```bash
streamlit run app.py
```

Lần đầu `rembg` sẽ tải mô hình tách nền `u2net` (khoảng 170 MB).

PDF gồm trang toàn cảnh và các trang chi tiết (tối đa 29×29 ô mỗi trang), đều ở 300 DPI. Ảnh lớn thì số trên trang toàn cảnh rất nhỏ, cần phóng to trên màn hình hoặc xem trang chi tiết.

- **Đúng tỉ lệ** (đặt dưới bảng ghim): in ở 100%, đo vạch 50 mm rồi đặt thử bảng ghim lên giấy. Bước hạt mỗi hãng có thể lệch nhẹ so với 5 mm hoặc 2,6 mm.
- **Phóng to** (tắt "PDF đúng tỉ lệ"): ô 6,5 mm, chỉ dùng để nhìn và ghép theo, không đặt dưới bảng ghim. Với hạt 2,6 mm đây là lựa chọn mặc định vì số in đúng tỉ lệ rất khó đọc.
