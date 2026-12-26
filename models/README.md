# Thư mục mô hình AI (`.onnx`)

Đặt các file mô hình **AnimeGANv2** định dạng `.onnx` vào thư mục này với đúng tên sau:

| Tên file cần đặt trong `models/` | Công dụng gợi ý | Nguồn tải (Hugging Face) |
|---|---|---|
| `Hayao.onnx` | Hoa lá, cây cỏ, thú cưng (mảng màu mềm) | https://huggingface.co/vumichien/AnimeGANv2_Hayao/tree/main |
| `Shinkai.onnx` | Phong cảnh, đồ vật (màu sáng, rõ khối) | https://huggingface.co/vumichien/AnimeGANv2_Shinkai/tree/main |
| `Paprika.onnx` | Hoa, đồ vật màu đậm (nét mạnh) | https://huggingface.co/vumichien/AnimeGANv2_Paprika/tree/main |
| `face_paint_512_v2.onnx` | Chân dung | https://huggingface.co/akhaliq/AnimeGANv2-ONNX/resolve/main/face_paint_512_v2_0.onnx *(tải về đổi tên thành `face_paint_512_v2.onnx`)* |

> **Lưu ý:**
> - Nếu không tải các file trên, ứng dụng vẫn chạy đầy đủ bằng 2 chế độ không cần AI: **Phẳng màu K-Means** (thương mại được) và **Làm mịn (không AI)**.
> - Mô hình tách nền `u2net.onnx` (~176 MB) sẽ được ứng dụng tự tải về `~/.u2net/u2net.onnx` ở lần đầu chạy có bật tách nền (không cần cài `rembg`). Nếu muốn tải thủ công, tải từ https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net.onnx và đặt vào `models/u2net.onnx`.
> - **Bản quyền:** Các trọng số **AnimeGANv2** chỉ miễn phí cho mục đích **phi thương mại**. Nếu bán sản phẩm/dịch vụ, hãy dùng chế độ **Phẳng màu K-Means** hoặc **Làm mịn (không AI)** hoặc xin phép tác giả.
