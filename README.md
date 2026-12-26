# Tết Ấm No — Sổ Tay Ghép Hạt Nhựa 3D (XTN · CLB ONC)

Trải nghiệm sách nổi **Vintage Pop-Up Book 3D** kết hợp công cụ chuyển ảnh sang bản mẫu ghép hạt nhựa (tách nền tự động U2Net-lite, ánh xạ màu CIEDE2000, chỉnh vùng tách nền trực tiếp, chấm sửa 2D và xuất bản vẽ PNG/PDF 300 DPI).

---

## Triển khai miễn phí 100% — Vercel (Frontend CDN) + Render Free (Backend Python)

Cấu hình này **giữ nguyên 100% hiệu năng 3D & 100% tính năng** mà không cần thẻ tín dụng:
- **Vercel** phục vụ toàn bộ giao diện 3D WebGL (`frontend/dist` ~1 MB) qua CDN toàn cầu → tải siêu nhanh, không bao giờ ngủ.
- **Render Free** chạy `api.py` bằng Docker với mô hình **`u2netp.onnx` (4.7 MB)** → tách nền nhanh, chạy gọn trong 512 MB RAM, xuất đầy đủ PDF 300 DPI.

### Bước 1 — Đẩy mã nguồn lên GitHub
Mở Terminal tại thư mục dự án (đã có sẵn `.gitignore` loại bỏ file nặng):
```bash
git init
git branch -M main
git add .
git commit -m "Deploy Tet Am No 3D (Vercel + Render)"
git remote add origin https://github.com/<TEN_USER>/<TEN_REPO>.git
git push -u origin main
```

### Bước 2 — Deploy Backend Python lên Render (Miễn phí)
1. Đăng ký / đăng nhập [Render](https://render.com/) bằng GitHub (không cần thẻ tín dụng).
2. Chọn **New → Blueprint** *(hoặc **New → Web Service**)* → chọn repo GitHub vừa đẩy.
   - Render sẽ tự đọc file `render.yaml` và `Dockerfile` (`plan: free`, `USE_U2NETP=1`, `healthCheckPath: /api/health`).
3. Nhấn **Apply / Create Web Service** và đợi **~2–3 phút** cho đến khi trạng thái báo **Live**.
4. Copy địa chỉ backend, ví dụ:
   `https://tet-am-no-api.onrender.com`
   *(Kiểm tra nhanh bằng cách mở `https://tet-am-no-api.onrender.com/api/health` thấy `"status": "ok"`.)*

### Bước 3 — Deploy Frontend 3D lên Vercel (Miễn phí)
1. Đăng ký / đăng nhập [Vercel](https://vercel.com/) bằng GitHub.
2. Chọn **Add New… → Project** → **Import** đúng repo GitHub đó.
3. Ở màn hình cấu hình:
   - **Root Directory:** bấm **Edit** → chọn **`frontend`** *(quan trọng!)*.
   - **Framework Preset:** `Vite` (Vercel tự nhận).
   - **Environment Variables:** thêm 1 biến duy nhất:
     - **Key:** `VITE_API_BASE`
     - **Value:** `https://tet-am-no-api.onrender.com` *(đổi theo link Render của bạn, không cần dấu `/` cuối)*.
4. Nhấn **Deploy** → đợi ~30 giây là bạn có ngay link web chính thức `https://<ten-du-an>.vercel.app` để gửi mọi người!

### Bước 4 — *(Tùy chọn)* Giữ backend Render thức 24/7
Gói Free của Render tự ngủ sau 15 phút không có ai gọi API. Đăng ký [UptimeRobot](https://uptimerobot.com/) bản Free, tạo 1 monitor **HTTP(s)** ping mỗi **10 phút** tới:
`https://tet-am-no-api.onrender.com/api/health`
là backend luôn sẵn sàng, người dùng tải ảnh lên được xử lý tức thì.
