import json
from pathlib import Path
import numpy as np
from skimage.color import rgb2lab

CALIBRATION_FILE = Path(__file__).parent / "palette_calibrated.json"

_COLORS = [
    ("R1C1", "Xanh bạc hà", (138, 243, 178)),
    ("R1C2", "Xanh dương nhạt", (112, 214, 245)),
    ("R1C3", "Tím oải hương", (184, 164, 227)),
    ("R1C4", "Hồng phấn", (249, 198, 222)),
    ("R1C5", "Kem / Da sáng", (252, 229, 205)),
    ("R1C6", "Vàng chanh", (255, 230, 25)),
    ("R2C1", "Xanh lá tươi", (40, 180, 70)),
    ("R2C2", "Xanh dương tươi", (31, 164, 232)),
    ("R2C3", "Tím trung bình", (124, 82, 201)),
    ("R2C4", "Hồng sen", (235, 75, 136)),
    ("R2C5", "Cam nghệ", (235, 150, 40)),
    ("R2C6", "Vàng đậm", (255, 194, 20)),
    ("R3C1", "Xanh lá đậm", (13, 122, 60)),
    ("R3C2", "Xanh dương đậm", (16, 52, 166)),
    ("R3C3", "Tím than", (52, 29, 107)),
    ("R3C4", "Đỏ tươi", (214, 28, 21)),
    ("R3C5", "Nâu đất", (120, 63, 26)),
    ("R3C6", "Cam đỏ", (245, 91, 17)),
    ("R4C1", "Trong suốt", (230, 232, 235)),
    ("R4C2", "Trắng tinh", (255, 255, 255)),
    ("R4C3", "Xám sáng", (158, 163, 168)),
    ("R4C4", "Xám đậm", (94, 98, 102)),
    ("R4C5", "Xám than", (46, 49, 54)),
    ("R4C6", "Đen tuyền", (18, 18, 18)),
]


def default_colors():
    """24 màu mặc định theo thứ tự khay (chưa áp dụng hiệu chỉnh)."""
    return [
        {
            "code": f"{no:02d}",
            "id": i,
            "name": n,
            "rgb": rgb,
            "is_clear": i == "R4C1",
        }
        for no, (i, n, rgb) in enumerate(_COLORS, start=1)
    ]


def all_colors():
    """24 màu theo thứ tự khay; mã số 01-24 không đổi."""
    measured = {}
    if CALIBRATION_FILE.exists():
        measured = json.loads(CALIBRATION_FILE.read_text(encoding="utf-8"))
    return [
        {
            "code": f"{no:02d}",
            "id": i,
            "name": n,
            "rgb": tuple(measured.get(i, rgb)),
            "is_clear": i == "R4C1",
        }
        for no, (i, n, rgb) in enumerate(_COLORS, start=1)
    ]


def get_active_palette(disabled_codes=None):
    """Trả về danh sách màu đang bật và mảng CIELAB tương ứng."""
    disabled = set(disabled_codes or ())
    active = [c for c in all_colors() if c["code"] not in disabled]
    if not active:
        return [], np.empty((0, 3), dtype=np.float64)
    rgb = np.array([c["rgb"] for c in active], dtype=np.float64) / 255.0
    return active, rgb2lab(rgb.reshape(1, -1, 3)).reshape(-1, 3)
