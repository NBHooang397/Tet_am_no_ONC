import hashlib
import io
import numpy as np
import pandas as pd
import streamlit as st
from chart import make_figure, make_mask_editor_figure, make_pdf, render_chart
from palette import all_colors
from processor import (
    SKETCH_FULL,
    SKETCH_HOLLOW,
    SKETCH_MODES,
    SKETCH_TWO_STEP,
    apply_mask_ops,
    build_chibi_plan,
    build_pixel_1to1_plan,
    compose_cropped_rgba,
    count_pieces,
    estimate_minutes,
    load_and_segment,
    optimize_pixel_grid,
    render_grid_alignment_preview,
    render_mask_overlay,
    render_preview,
    summarize,
    tight_crop_to_beads,
)

BEAD_MM = 2.6

st.set_page_config(page_title="Móc khóa hạt nhựa Chibi (2.6 mm)", layout="wide")
st.title("🧩 Chuyển ảnh 2D Chibi thành mẫu móc khóa hạt nhựa")

color_list = all_colors()
color_options = [f"{c['code']} – {c['name']}" for c in color_list]
label_to_code = {f"{c['code']} – {c['name']}": c["code"] for c in color_list}


def _extract_mask_op(event, img_w, img_h, mode):
    """Đọc vùng chọn box hoặc lasso từ Plotly selection event, chuẩn hóa về tọa độ [0, 1]."""
    sel = getattr(event, "selection", None)
    if not sel:
        return None
    lasso_list = sel.get("lasso") if isinstance(sel, dict) else getattr(sel, "lasso", None)
    if lasso_list:
        shape = lasso_list[-1]
        xs = shape.get("x") if isinstance(shape, dict) else getattr(shape, "x", None)
        ys = shape.get("y") if isinstance(shape, dict) else getattr(shape, "y", None)
        if xs and ys and len(xs) >= 3 and len(xs) == len(ys):
            coords = [
                (max(0.0, min(1.0, float(x) / max(1, img_w))), max(0.0, min(1.0, float(y) / max(1, img_h))))
                for x, y in zip(xs, ys)
            ]
            return {"type": "lasso", "mode": mode, "coords": coords}
    box_list = sel.get("box") if isinstance(sel, dict) else getattr(sel, "box", None)
    if box_list:
        shape = box_list[-1]
        xs = shape.get("x") if isinstance(shape, dict) else getattr(shape, "x", None)
        ys = shape.get("y") if isinstance(shape, dict) else getattr(shape, "y", None)
        if xs and ys and len(xs) >= 2 and len(ys) >= 2:
            x0, x1 = max(0.0, min(1.0, float(min(xs)) / max(1, img_w))), max(0.0, min(1.0, float(max(xs)) / max(1, img_w)))
            y0, y1 = max(0.0, min(1.0, float(min(ys)) / max(1, img_h))), max(0.0, min(1.0, float(max(ys)) / max(1, img_h)))
            if x1 > x0 and y1 > y0:
                return {"type": "box", "mode": mode, "coords": (x0, y0, x1, y1)}
    return None


def _render_plan_tab(prefix, title, idx, palette, true_scale, file_hash, pieces, use_image_colors=True):
    """Hiển thị sửa tay độc lập, bản vẽ zoom, xuất PNG/PDF và thống kê màu cho từng phiên bản."""
    edit_ctx_key = f"edit_context_{prefix}"
    edits_key = f"manual_edits_{prefix}"
    edit_context = (file_hash, idx.shape, tuple(c["code"] for c in palette))
    if st.session_state.get(edit_ctx_key) != edit_context:
        st.session_state[edit_ctx_key] = edit_context
        st.session_state[edits_key] = {}

    manual_edits = st.session_state[edits_key]
    h, w = idx.shape

    with st.expander(f"✏️ Sửa tay từng ô hạt ({title})"):
        st.caption("Chấm sửa nhanh vài ô như mắt, miệng, nơ trước khi xuất file PDF.")
        pal_labels = ["Ô trống"] + [f"{c['code']} – {c['name']}" for c in palette]
        e1, e2, e3, e4 = st.columns([1, 1, 2, 1])
        edit_col = e1.number_input(
            "Cột (1 → chiều rộng)", min_value=1, max_value=w, value=1, step=1, key=f"ec_{prefix}"
        )
        edit_row = e2.number_input(
            "Hàng (1 → chiều cao)", min_value=1, max_value=h, value=1, step=1, key=f"er_{prefix}"
        )
        edit_choice = e3.selectbox("Màu mới", pal_labels, key=f"em_{prefix}")
        if e4.button("Áp dụng ô này", width="stretch", key=f"ea_{prefix}"):
            new_idx = -1 if edit_choice == "Ô trống" else pal_labels.index(edit_choice) - 1
            manual_edits[(int(edit_row) - 1, int(edit_col) - 1)] = new_idx
        if manual_edits:
            st.caption(f"Đang có {len(manual_edits)} ô sửa tay.")
            if st.button("Xóa toàn bộ chỉnh sửa tay", key=f"edl_{prefix}"):
                manual_edits.clear()
                st.rerun()

    if manual_edits:
        idx = idx.copy()
        for (r, c), val in manual_edits.items():
            if 0 <= r < h and 0 <= c < w:
                idx[r, c] = val
        pieces = count_pieces(idx)

    if pieces > 1:
        st.warning(f"Mẫu có {pieces} mảnh rời nhau. Sau khi ủi chúng sẽ không dính vào nhau.")

    st.caption("Cuộn chuột hoặc chụm hai ngón để zoom, kéo để di chuyển, nhấp đúp để về toàn cảnh.")
    st.plotly_chart(
        make_figure(idx, palette),
        width="stretch",
        key=f"chart_{prefix}",
        config={"scrollZoom": True, "displaylogo": False},
    )

    export_key = (
        hashlib.md5(idx.tobytes()).hexdigest(),
        tuple(c["code"] for c in palette),
        BEAD_MM,
        true_scale,
    )
    cache_key = f"export_cache_{prefix}"
    if st.button(f"📄 Tạo file PNG & PDF ({title})", key=f"gen_{prefix}"):
        with st.spinner("Đang tạo bản vẽ PNG và PDF 300 DPI..."):
            chart_img = render_chart(idx, palette)
            png_buf = io.BytesIO()
            chart_img.save(png_buf, "PNG")
            pdf_bytes = make_pdf(idx, palette, BEAD_MM, true_scale)
            st.session_state[cache_key] = {
                "key": export_key,
                "png": png_buf.getvalue(),
                "pdf": pdf_bytes,
            }

    export_cache = st.session_state.get(cache_key)
    if export_cache and export_cache["key"] == export_key:
        dl1, dl2 = st.columns(2)
        dl1.download_button(
            f"Tải bản vẽ PNG ({title})",
            export_cache["png"],
            f"ban_ve_{prefix}.png",
            "image/png",
            width="stretch",
            key=f"png_{prefix}",
        )
        dl2.download_button(
            f"Tải PDF ({title})",
            export_cache["pdf"],
            f"ban_ve_{prefix}.pdf",
            "application/pdf",
            width="stretch",
            key=f"pdf_{prefix}",
        )
    elif export_cache:
        st.info("Thông số vừa thay đổi. Bấm lại nút tạo file để cập nhật bản xuất.")

    df = pd.DataFrame(summarize(idx, palette, fixed_24=(not use_image_colors)))
    used_colors = int((df["Số lượng hạt"] > 0).sum())
    total_beads = int(df["Số lượng hạt"].sum())
    lo_m, hi_m = estimate_minutes(total_beads, used_colors, BEAD_MM)
    color_label = f"{used_colors} màu" if use_image_colors else f"{used_colors}/24 màu"
    st.markdown(f"**Tổng:** {total_beads} hạt · **{color_label}** · Ước tính **{lo_m}–{hi_m} phút**")
    st.dataframe(df, width="stretch", hide_index=True, height=min(880, 70 + 36 * len(df)), key=f"df_{prefix}")


with st.sidebar:
    st.header("Cài đặt nhanh")
    input_mode = st.radio(
        "Loại ảnh đầu vào",
        ["Ảnh 2D Chibi / đồ vật", "Ảnh đã chia pixel sẵn (Lấy thẳng 1:1)"],
        index=0,
    )
    is_1to1 = input_mode.startswith("Ảnh đã chia pixel")
    if is_1to1:
        st.info(f"**Cỡ hạt:** {BEAD_MM} mm  \n**Chế độ:** Lấy thẳng 1:1 mẫu gốc")
        grid_w = 30
    else:
        st.info(f"**Cỡ hạt:** {BEAD_MM} mm")
        grid_w = st.slider(
            "Chiều rộng mẫu (số hạt)",
            15,
            100,
            30,
            1,
            help="Móc khóa mini: 20–32 hạt · Tranh lớn chi tiết: 45–100 hạt.",
        )
    remove_bg = st.checkbox("Tách nền tự động (AI)", True)

    if not is_1to1:
        border_choice = st.selectbox(
            "Viền bao ngoài",
            [
                "Tự động (chỉ bọc nếu chưa có)",
                "Tắt (giữ nguyên viền gốc)",
                "Bọc màu Nâu đất (17)",
                "Bọc màu Đen tuyền (24)",
                "Bọc màu Xám than (23)",
            ],
            index=0,
        )
        if border_choice.startswith("Tắt"):
            outline_mode, outline_code = "off", "24"
        elif border_choice.startswith("Bọc màu Nâu đất"):
            outline_mode, outline_code = "on", "17"
        elif border_choice.startswith("Bọc màu Đen tuyền"):
            outline_mode, outline_code = "on", "24"
        elif border_choice.startswith("Bọc màu Xám than"):
            outline_mode, outline_code = "on", "23"
        else:
            outline_mode, outline_code = "auto", "24"

        mini_sketch_mode = st.selectbox("Kiểu thể hiện (bản móc khóa)", SKETCH_MODES, index=0)
        if mini_sketch_mode == SKETCH_TWO_STEP:
            mini_fill_label = st.selectbox(
                "Màu lấp ruột (bước 2)",
                options=color_options,
                index=18,  # 19 – Trong suốt
                help="Xếp khung nét & điểm nhấn trước, rồi lấp phần ruột bằng 1 màu này để ủi dính liền.",
            )
            mini_fill_code = label_to_code[mini_fill_label]
        else:
            mini_fill_code = "19"
    else:
        outline_mode, outline_code = "off", "24"
        mini_sketch_mode, mini_fill_code = SKETCH_FULL, "19"

    st.header("Bảng màu")
    palette_mode = st.radio(
        "Chế độ màu",
        ["Màu gốc của ảnh (không giới hạn)", "Khay 24 màu cố định"],
        index=0,
    )
    use_image_colors = palette_mode.startswith("Màu gốc")
    if not use_image_colors:
        disabled_labels = st.multiselect(
            "Bỏ qua các màu (đang hết hạt)",
            options=color_options,
            default=[color_options[18]],  # 19 – Trong suốt
            help="Các màu bị bỏ sẽ được thay thế bằng màu gần nhất trong các màu còn lại.",
        )
        disabled_codes = {label_to_code[lbl] for lbl in disabled_labels}
    else:
        disabled_codes = set()

    st.header("Hiển thị và in")
    bead_style = st.checkbox("Xem dạng hạt tròn", True)
    show_grid = st.checkbox("Đường kẻ lưới", True)
    true_scale = st.checkbox(
        "PDF đúng tỉ lệ 2.6 mm",
        False,
        help="Nên tắt để phóng ô lên 6.5 mm cho dễ đọc mã số màu khi xếp hạt 2.6 mm.",
    )

file = st.file_uploader("Tải ảnh 2D Chibi / đồ vật lên", type=["jpg", "jpeg", "png"])
if not file:
    st.stop()

if not use_image_colors and len(disabled_codes) >= len(color_list):
    st.warning("Bạn đã tắt toàn bộ 24 màu. Hãy giữ lại ít nhất 1 màu trong bảng màu.")
    st.stop()

file_bytes = file.getvalue()
file_hash = hashlib.md5(file_bytes).hexdigest()

with st.spinner("Đang đọc ảnh và tách nền..."):
    orig_rgb, auto_alpha = load_and_segment(file_bytes, remove_bg)

mask_ctx = (file_hash, remove_bg)
if st.session_state.get("mask_ctx") != mask_ctx:
    st.session_state["mask_ctx"] = mask_ctx
    st.session_state["mask_ops"] = []
    st.session_state["mask_rev"] = 0

mask_ops = st.session_state["mask_ops"]
mask_rev = st.session_state["mask_rev"]

# ==============================================================================
# BƯỚC 1: HIỂN THỊ & CHỈNH SỬA XÓA PHÔNG TRỰC QUAN TRƯỚC
# ==============================================================================
st.header("✂️ Bước 1: Kiểm tra & chỉnh sửa vùng xóa phông")
st.caption(
    "Vùng **phủ đỏ tối** là phần sẽ bị xóa. Vùng **sáng (viền xanh lá)** là đối tượng được giữ lại. "
    "Chọn chế độ bên dưới rồi **khoanh tự do** hoặc **kéo khung chữ nhật** trực tiếp trên ảnh bên trái."
)

tb1, tb2, tb3, tb4, tb5 = st.columns([2.2, 2.0, 2.2, 1.0, 1.3])
brush_label = tb1.radio(
    "Chế độ chỉnh sửa",
    ["🟢 Giữ lại (Đối tượng)", "🔴 Xóa đi (Phông nền)"],
    horizontal=True,
)
brush_mode = "keep" if "Giữ lại" in brush_label else "erase"
tool_label = tb2.radio(
    "Công cụ khoanh",
    ["Khoanh tự do (Lasso)", "Kéo khung (Box)"],
    horizontal=True,
)
dragmode = "lasso" if "Lasso" in tool_label else "select"
bg_threshold = tb3.slider("Ngưỡng tách nền", 0.10, 0.90, 0.50, 0.05)
with tb4:
    st.write("")
    if st.button("↩️ Hoàn tác", disabled=(not mask_ops), width="stretch"):
        mask_ops.pop()
        st.session_state["mask_rev"] += 1
        st.rerun()
with tb5:
    st.write("")
    if st.button("🔄 Khôi phục gốc", disabled=(not mask_ops), width="stretch"):
        mask_ops.clear()
        st.session_state["mask_rev"] += 1
        st.rerun()

edited_alpha = apply_mask_ops(auto_alpha, bg_threshold, mask_ops)
overlay_rgb = render_mask_overlay(orig_rgb, edited_alpha, max_side=640)
cropped_rgba = compose_cropped_rgba(orig_rgb, edited_alpha)

ed_col1, ed_col2 = st.columns([1.25, 1.0])
with ed_col1:
    st.markdown(f"**Chỉnh sửa trực tiếp** *(đã thực hiện {len(mask_ops)} thao tác)*")
    mask_event = st.plotly_chart(
        make_mask_editor_figure(overlay_rgb, dragmode=dragmode),
        width="stretch",
        key=f"mask_ed_{mask_rev}",
        on_select="rerun",
        selection_mode=("box", "lasso"),
        config={"displaylogo": False, "scrollZoom": False},
    )
    new_op = _extract_mask_op(mask_event, overlay_rgb.shape[1], overlay_rgb.shape[0], brush_mode)
    if new_op:
        mask_ops.append(new_op)
        st.session_state["mask_rev"] += 1
        st.rerun()

with ed_col2:
    st.markdown("**Kết quả sau khi tách nền & cắt sát**")
    if (edited_alpha > 16).any():
        st.image(cropped_rgba, caption="Đối tượng sẽ được chuyển thành móc khóa hạt nhựa", width="stretch")
    else:
        st.warning("Bạn đã xóa toàn bộ đối tượng. Bấm **Hoàn tác** hoặc **Khôi phục gốc**.")
        st.stop()

st.divider()

# ==============================================================================
# BƯỚC 2 & 3: PHÂN NHÁNH THEO CHẾ ĐỘ (1:1 MẪU CÓ SẴN HOẶC 2D CHIBI)
# ==============================================================================
if is_1to1:
    st.header("🎯 Bước 2: Cắt sát & tự dò lưới 1:1 tối ưu")
    st.caption(
        "App đã **tự động cắt sát và chạy dò sai số tái tạo trên hàng chục lưới ứng viên** để chọn cặp **(Số cột, Số hàng)** khớp ảnh gốc nhất. "
        "Bạn vẫn có thể tinh chỉnh nhẹ nếu cần."
    )
    tight_rgb, tight_alpha = tight_crop_to_beads(cropped_rgba[..., :3], cropped_rgba[..., 3])
    th, tw = tight_alpha.shape
    crop_key = (file_hash, cropped_rgba.shape, len(mask_ops), bg_threshold)
    if st.session_state.get("grid_est_key") != crop_key:
        with st.spinner("Đang dò lưới có sai số thấp nhất..."):
            est_c, est_r, est_mae = optimize_pixel_grid(tight_rgb, tight_alpha)
        st.session_state["grid_est_key"] = crop_key
        st.session_state["est_cols"] = est_c
        st.session_state["est_rows"] = est_r
        st.session_state["est_mae"] = est_mae

    key_sig = hashlib.md5(str(crop_key).encode()).hexdigest()[:8]
    g1, g2, g3, g4 = st.columns([1, 1, 1.5, 1.5])
    cols_1to1 = int(
        g1.number_input(
            "Số cột (ngang)",
            min_value=5,
            max_value=120,
            value=int(st.session_state["est_cols"]),
            step=1,
            key=f"cols_{key_sig}",
        )
    )
    rows_1to1 = int(
        g2.number_input(
            "Số hàng (dọc)",
            min_value=5,
            max_value=120,
            value=int(st.session_state["est_rows"]),
            step=1,
            key=f"rows_{key_sig}",
        )
    )
    cx_pct = g3.slider("Cắt ngang trái–phải (%)", 0, 100, (0, 100), key=f"cx_{key_sig}")
    cy_pct = g4.slider("Cắt dọc trên–dưới (%)", 0, 100, (0, 100), key=f"cy_{key_sig}")
    st.caption(
        f"✅ Lưới tối ưu tự dò: **{st.session_state['est_cols']} × {st.session_state['est_rows']}** "
        f"· Sai số tái tạo lõi: **{st.session_state['est_mae']:.2f} / 255**"
    )

    bx0 = max(0, min(tw - 1, int(round(cx_pct[0] * tw / 100.0))))
    bx1 = max(bx0 + 1, min(tw, int(round(cx_pct[1] * tw / 100.0))))
    by0 = max(0, min(th - 1, int(round(cy_pct[0] * th / 100.0))))
    by1 = max(by0 + 1, min(th, int(round(cy_pct[1] * th / 100.0))))
    snapped_rgba = np.dstack([tight_rgb[by0:by1, bx0:bx1], tight_alpha[by0:by1, bx0:bx1]])

    idx_1to1, pal_1to1, pieces_1to1 = build_pixel_1to1_plan(
        snapped_rgba,
        cols_1to1,
        rows_1to1,
        disabled_codes=disabled_codes,
        use_image_colors=use_image_colors,
    )
    if not (idx_1to1 >= 0).any():
        st.warning("Không đọc được hạt nào từ lưới này. Hãy kiểm tra lại vùng tách nền ở Bước 1.")
        st.stop()

    beads_1to1 = int((idx_1to1 >= 0).sum())
    colors_1to1 = int(sum(1 for i in range(len(pal_1to1)) if (idx_1to1 == i).any()))
    lo_1to1, hi_1to1 = estimate_minutes(beads_1to1, colors_1to1, BEAD_MM)
    color_txt_1 = f"{colors_1to1}" if use_image_colors else f"{colors_1to1}/24"

    c_left, c_right = st.columns(2)
    with c_left:
        st.markdown("**Ảnh mẫu đã cắt sát & căn lưới (chấm đỏ)**")
        st.image(render_grid_alignment_preview(snapped_rgba[..., :3], cols_1to1, rows_1to1), width="stretch")
    with c_right:
        title_p = "màu gốc của ảnh" if use_image_colors else "khay 24 màu"
        st.markdown(f"**Mô phỏng kết quả 1:1 ({title_p})**")
        k1, k2, k3 = st.columns(3)
        k1.metric("Số hạt", f"{beads_1to1}")
        k2.metric("Số màu", color_txt_1)
        k3.metric("Ước tính", f"{lo_1to1}–{hi_1to1} phút")
        st.caption(
            f"Lưới **{cols_1to1} × {rows_1to1}** hạt · Kích thước thật khoảng "
            f"**{cols_1to1 * BEAD_MM / 10:.1f} × {rows_1to1 * BEAD_MM / 10:.1f} cm** (hạt {BEAD_MM} mm)"
        )
        st.image(render_preview(idx_1to1, pal_1to1, 20, bead_style, show_grid), width="stretch")

    st.divider()
    st.header("📐 Bước 3: Bản vẽ đánh số, sửa tay & xuất PNG/PDF (Mẫu 1:1)")
    _render_plan_tab(
        "mau_1_1", "Mẫu 1:1", idx_1to1, pal_1to1, true_scale, file_hash, pieces_1to1, use_image_colors=use_image_colors
    )
    st.stop()

# ==============================================================================
# BƯỚC 2: KẾT QUẢ MẪU HẠT NHỰA
# ==============================================================================
st.header("🧩 Bước 2: Kết quả mẫu hạt nhựa")

with st.spinner("Đang tạo mẫu hạt nhựa..."):
    mini_idx, mini_pal, mini_pieces, mini_outlined = build_chibi_plan(
        cropped_rgba,
        fixed_grid_w=grid_w,
        disabled_codes=disabled_codes,
        sketch_mode=mini_sketch_mode,
        sketch_fill_code=mini_fill_code,
        is_mini=True,
        outline_mode=outline_mode,
        outline_code=outline_code,
        use_image_colors=use_image_colors,
    )

if not (mini_idx >= 0).any():
    st.warning("Không còn hạt nào sau khi xử lý. Hãy kiểm tra lại vùng tách nền ở Bước 1.")
    st.stop()

mini_beads = int((mini_idx >= 0).sum())
mini_colors = int(sum(1 for i in range(len(mini_pal)) if (mini_idx == i).any()))
mini_h, mini_w = mini_idx.shape
mini_lo, mini_hi = estimate_minutes(mini_beads, mini_colors, BEAD_MM)
mini_color_txt = f"{mini_colors}" if use_image_colors else f"{mini_colors}/24"

m1, m2, m3 = st.columns(3)
m1.metric("Số hạt", f"{mini_beads}")
m2.metric("Số màu", mini_color_txt)
m3.metric("Ước tính", f"{mini_lo}–{mini_hi} phút")
if outline_mode == "off":
    border_note = "giữ nguyên viền gốc"
elif outline_mode == "on":
    border_note = f"đã bọc thêm 1 vòng viền mã {outline_code}"
else:
    border_note = "đã có viền đậm sẵn (không bọc thêm)" if mini_outlined else "đã tự bọc 1 vòng viền đen"
st.caption(
    f"Lưới **{mini_w} × {mini_h}** hạt · Kích thước thật khoảng **{mini_w * BEAD_MM / 10:.1f} × {mini_h * BEAD_MM / 10:.1f} cm** "
    f"(hạt {BEAD_MM} mm) · *{border_note}*"
)
if mini_sketch_mode == SKETCH_HOLLOW:
    st.caption("ℹ️ *Phác thảo nét:* để trống ruột mảng màu lớn để tiết kiệm hạt — thích hợp xếp cố định trên bảng/khung.")
elif mini_sketch_mode == SKETCH_TWO_STEP:
    st.caption(f"ℹ️ *Phác thảo 2 bước:* xếp khung nét trước, rồi lấp phần ruột bằng mã **`{mini_fill_code}`** để ủi dính liền 1 khối.")
st.image(render_preview(mini_idx, mini_pal, 20, bead_style, show_grid), width="stretch")

st.divider()

# ==============================================================================
# BƯỚC 3: BẢN VẼ ĐÁNH SỐ, SỬA TAY & XUẤT PNG/PDF
# ==============================================================================
st.header("📐 Bước 3: Bản vẽ đánh số, sửa tay & xuất file")
_render_plan_tab(
    "moc_khoa", "Bản móc khóa", mini_idx, mini_pal, true_scale, file_hash, mini_pieces, use_image_colors=use_image_colors
)
