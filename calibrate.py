import json
import numpy as np
import streamlit as st
from PIL import Image, ImageDraw, ImageOps
from palette import CALIBRATION_FILE, default_colors


def to_linear(c):
    c = np.asarray(c, dtype=float) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255


def rgb_hex(rgb):
    return "#%02X%02X%02X" % tuple(int(v) for v in rgb)


def swatch_html(code, name, old_rgb, new_rgb):
    old_h = rgb_hex(old_rgb)
    new_h = rgb_hex(new_rgb)
    return f"""
    <div style="border:1px solid #ddd;border-radius:8px;padding:8px;margin-bottom:8px;font-size:13px;">
      <div style="font-weight:600;margin-bottom:6px;">{code} {name}</div>
      <div style="display:flex;gap:6px;">
        <div style="flex:1;text-align:center;">
          <div style="height:30px;border-radius:4px;border:1px solid #aaa;background:{old_h};"></div>
          <div style="font-size:11px;color:#555;margin-top:2px;">Mặc định<br>{old_h}</div>
        </div>
        <div style="flex:1;text-align:center;">
          <div style="height:30px;border-radius:4px;border:1px solid #aaa;background:{new_h};"></div>
          <div style="font-size:11px;color:#555;margin-top:2px;">Vừa đo<br>{new_h}</div>
        </div>
      </div>
    </div>
    """


st.set_page_config(page_title="Đo màu hạt thật", layout="wide")
st.title("🎨 Đo màu hạt thật")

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

if left >= right or top >= bottom:
    st.warning("Mép trái phải nhỏ hơn mép phải, và mép trên phải nhỏ hơn mép dưới.")
    st.stop()

wx0 = max(0, min(W - 1, W * wx // 100))
wy0 = max(0, min(H - 1, H * wy // 100))
wx1 = max(wx0 + 1, min(W, W * (wx + 5) // 100))
wy1 = max(wy0 + 1, min(H, H * (wy + 5) // 100))
white_box = (wx0, wy0, wx1, wy1)

x0, y0 = W * left / 100, H * top / 100
cw, ch = W * (right - left) / 600, H * (bottom - top) / 400
if cw < 10 or ch < 10:
    st.warning("Vùng lưới quá nhỏ. Hãy mở rộng khung lưới mẫu.")
    st.stop()

overlay = img.copy()
d = ImageDraw.Draw(overlay)
line = max(2, W // 400)
d.rectangle(white_box, outline="blue", width=line)

boxes = []
for r in range(4):
    for c in range(6):
        cx, cy = x0 + (c + 0.5) * cw, y0 + (r + 0.5) * ch
        bx0 = max(0, min(W - 1, int(cx - cw * 0.2)))
        by0 = max(0, min(H - 1, int(cy - ch * 0.2)))
        bx1 = max(bx0 + 1, min(W, int(cx + cw * 0.2)))
        by1 = max(by0 + 1, min(H, int(cy + ch * 0.2)))
        box = (bx0, by0, bx1, by1)
        boxes.append(box)
        d.rectangle(box, outline="red", width=line)

st.image(overlay, caption="Ô xanh dương: giấy trắng chuẩn | 24 ô đỏ: vùng lấy mẫu màu hạt", width="stretch")


def median(box):
    a, b, c, e = box
    patch = arr[b:e, a:c]
    if patch.size == 0:
        return np.array([255.0, 255.0, 255.0])
    return np.median(patch.reshape(-1, 3), axis=0)


gain = to_linear(245) / np.maximum(to_linear(median(white_box)), 1e-3)
result = {}

st.subheader("So sánh: Màu mặc định vs Màu vừa đo")
cols = st.columns(6)
for i, (color, box) in enumerate(zip(default_colors(), boxes)):
    if color["is_clear"]:
        cols[i % 6].markdown(
            f"<div style='border:1px dashed #ccc;border-radius:8px;padding:12px;margin-bottom:8px;color:#777;font-size:13px;'>"
            f"<b>{color['code']} {color['name']}</b><br>Bỏ qua khi đo màu</div>",
            unsafe_allow_html=True,
        )
        continue
    rgb = [int(round(v)) for v in to_srgb(to_linear(median(box)) * gain)]
    result[color["id"]] = rgb
    cols[i % 6].markdown(swatch_html(color["code"], color["name"], color["rgb"], rgb), unsafe_allow_html=True)

if st.button("💾 Lưu bảng màu đã đo"):
    CALIBRATION_FILE.write_text(json.dumps(result, indent=2), encoding="utf-8")
    st.success(f"Đã lưu {CALIBRATION_FILE.name}. Mở lại app.py để dùng màu mới.")
