import React, { useState } from 'react';

export function IntroPageLeft({ isActive, onGoStudio, onFlipPrev }) {
  return (
    <div className={`page-face page-back ${isActive ? 'active-face' : ''}`}>
      <div className="page-frame" />
      <div className="page-inner">
        <div className="section-kicker">Lời Ngỏ Đầu Xuân</div>
        <h2 className="page-heading">Gói Trọn Hương Tết Xưa Vào Từng Hạt Nhựa</h2>

        <div className="script-quote">
          “Thịt mỡ dưa hành câu đối đỏ,
          <br />
          Cây nêu tràng pháo bánh chưng xanh.”
        </div>

        <p style={{ fontSize: 12.2, color: 'var(--ink-soft)', lineHeight: 1.55, marginBottom: 6 }}>
          Chào mừng bạn ghé thăm góc bàn gỗ ngày xuân. Cuốn sổ tay này kết nối giao diện sách nổi Pop-Up 3D với{' '}
          <strong>lõi xử lý Python AI</strong> (tách nền U2Net, SLIC Chibi, 4 phong cách AnimeGAN ONNX và xuất PDF 300 DPI).
        </p>

        <div className="steps-list">
          <div className="step-card">
            <div className="step-num">1</div>
            <div>
              <h4>Chọn Mẫu Tết hoặc Tải Ảnh Cá Nhân</h4>
              <p>Hỗ trợ chế độ 2D Chibi, ảnh thật / Anime AI và tự dò lưới Pixel 1:1.</p>
            </div>
          </div>
          <div className="step-card">
            <div className="step-num">2</div>
            <div>
              <h4>Tinh Chỉnh &amp; Chấm Sửa Trực Tiếp</h4>
              <p>Ánh xạ chuẩn CIELAB (CIEDE2000), khử hạt lẻ và tô sửa từng viên hạt trên trang.</p>
            </div>
          </div>
          <div className="step-card">
            <div className="step-num">3</div>
            <div>
              <h4>Kiểm Kê Khay 24 Màu &amp; Xuất Bản Vẽ</h4>
              <p>Theo dõi tiến độ trên khay gỗ 01–24 và tải bản vẽ PNG / PDF chia bảng 29×29.</p>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 'auto' }}>
          <button type="button" className="btn-vintage" style={{ width: '100%' }} onClick={onGoStudio}>
            🎨 Vào Xưởng Ghép Hạt Ngay →
          </button>
        </div>
      </div>
      <span className="page-num left">Trang 1</span>
      <div className="corner-flip left" title="Đóng về Bìa Sách" onClick={onFlipPrev} />
    </div>
  );
}

export function PopUpPageRight({ isActive, isOpen, onFlipNext }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e) => {
    if (!isOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 8, ry: nx * 14 });
  };

  return (
    <div className={`page-face page-front ${isActive ? 'active-face' : ''}`}>
      <div className="page-frame" />
      <div className="page-inner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
          <div>
            <div className="section-kicker">Mô Hình Giấy Nổi 3D</div>
            <h2 className="page-heading" style={{ marginBottom: 0, fontSize: 21 }}>
              Sân Nhà Quê Ngày Tết
            </h2>
          </div>
          <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontStyle: 'italic' }}>Di chuột để ngắm chiều sâu</span>
        </div>

        <div
          className={`popup-stage ${isOpen ? 'diorama-open' : ''}`}
          onMouseMove={handleMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        >
          <div className="yard-grid" />
          <div
            className="diorama-world"
            style={{ transform: `rotateY(${tilt.ry}deg) rotateX(${tilt.rx}deg)` }}
          >
            {/* Lớp 1: Mây & đèn lồng */}
            <div className="pop-layer layer-sky">
              <svg viewBox="0 0 420 190" width="100%" fill="none">
                <circle cx="335" cy="48" r="28" fill="#f7b74a" opacity="0.9" />
                <path d="M40 62 Q65 44 95 56 Q115 40 142 56 Q158 58 152 72 L38 72 Z" fill="#fff3d6" opacity="0.85" />
                <path d="M235 42 Q258 28 282 40 Q300 28 318 42 L232 46 Z" fill="#fff3d6" opacity="0.75" />
                <path d="M25 18 Q210 56 395 18" stroke="#7c1916" strokeWidth="2" fill="none" />
                <g transform="translate(105,36)">
                  <ellipse cx="0" cy="14" rx="12" ry="15" fill="#c92822" stroke="#e7c268" strokeWidth="1.5" />
                  <line x1="0" y1="29" x2="0" y2="40" stroke="#e7c268" strokeWidth="2" />
                </g>
                <g transform="translate(310,36)">
                  <ellipse cx="0" cy="14" rx="12" ry="15" fill="#c92822" stroke="#e7c268" strokeWidth="1.5" />
                  <line x1="0" y1="29" x2="0" y2="40" stroke="#e7c268" strokeWidth="2" />
                </g>
              </svg>
            </div>

            {/* Lớp 2: Nhà ngói 3 gian */}
            <div className="pop-layer layer-house">
              <svg viewBox="0 0 380 220" width="100%" fill="none">
                <polygon points="35,96 190,26 345,96" fill="#a82420" stroke="#5e110e" strokeWidth="3" />
                <polygon points="18,104 362,104 345,92 35,92" fill="#851916" />
                <path d="M70 82 L310 82 M95 68 L285 68 M125 54 L255 54" stroke="#cf453b" strokeWidth="2" opacity="0.65" />
                <path d="M180 24 Q190 12 200 24" stroke="#e7c268" strokeWidth="4" fill="none" />
                <rect x="48" y="104" width="284" height="104" fill="#f1dfb9" stroke="#7c5636" strokeWidth="2.5" />
                <rect x="54" y="104" width="12" height="104" fill="#4f2c18" />
                <rect x="136" y="104" width="10" height="104" fill="#4f2c18" />
                <rect x="234" y="104" width="10" height="104" fill="#4f2c18" />
                <rect x="314" y="104" width="12" height="104" fill="#4f2c18" />
                <rect x="154" y="122" width="72" height="86" fill="#6b381d" stroke="#3b1d0d" strokeWidth="2" />
                <rect x="160" y="128" width="60" height="74" fill="#f7c96e" opacity="0.45" />
                <rect x="137" y="122" width="8" height="62" fill="#b7241e" stroke="#e7c268" strokeWidth="0.8" />
                <rect x="235" y="122" width="8" height="62" fill="#b7241e" stroke="#e7c268" strokeWidth="0.8" />
                <rect x="78" y="132" width="44" height="38" fill="#5e3219" stroke="#3b1d0d" strokeWidth="2" />
                <line x1="92" y1="132" x2="92" y2="170" stroke="#e8cfa3" strokeWidth="2" />
                <line x1="108" y1="132" x2="108" y2="170" stroke="#e8cfa3" strokeWidth="2" />
                <rect x="258" y="132" width="44" height="38" fill="#5e3219" stroke="#3b1d0d" strokeWidth="2" />
                <line x1="272" y1="132" x2="272" y2="170" stroke="#e8cfa3" strokeWidth="2" />
                <line x1="288" y1="132" x2="288" y2="170" stroke="#e8cfa3" strokeWidth="2" />
                <rect x="38" y="206" width="304" height="12" fill="#a67c52" stroke="#614228" strokeWidth="1.5" />
              </svg>
            </div>

            {/* Lớp 3: Cây mai vàng */}
            <div className="pop-layer layer-tree">
              <svg viewBox="0 0 180 200" width="100%" fill="none">
                <polygon points="62,165 118,165 110,196 70,196" fill="#3d5e41" stroke="#243826" strokeWidth="2" />
                <rect x="57" y="158" width="66" height="9" rx="3" fill="#4f7854" stroke="#243826" strokeWidth="1.5" />
                <path d="M90 158 Q82 125 94 96 T84 42" stroke="#4f2c18" strokeWidth="9" strokeLinecap="round" />
                <path d="M91 112 Q55 96 36 74" stroke="#4f2c18" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M93 96 Q128 84 148 64" stroke="#4f2c18" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M88 68 Q60 54 52 34" stroke="#4f2c18" strokeWidth="4" strokeLinecap="round" />
                <g fill="#ffd447" stroke="#d17b12" strokeWidth="1">
                  <circle cx="84" cy="40" r="11" />
                  <circle cx="52" cy="34" r="9" />
                  <circle cx="36" cy="74" r="10" />
                  <circle cx="64" cy="84" r="9" />
                  <circle cx="116" cy="54" r="10" />
                  <circle cx="148" cy="64" r="10" />
                  <circle cx="126" cy="86" r="8" />
                  <circle cx="96" cy="70" r="9" />
                  <circle cx="72" cy="58" r="8" />
                </g>
                <rect x="44" y="84" width="10" height="15" rx="1.5" fill="#c9241e" stroke="#f7d36f" strokeWidth="1" />
                <rect x="130" y="74" width="10" height="15" rx="1.5" fill="#c9241e" stroke="#f7d36f" strokeWidth="1" />
              </svg>
            </div>

            {/* Lớp 4: Nồi bánh chưng */}
            <div className="pop-layer layer-pot">
              <svg viewBox="0 0 150 150" width="100%" fill="none">
                <path className="steam-path" d="M58 58 Q50 42 60 28" stroke="#fff7e2" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
                <path className="steam-path" d="M76 54 Q86 38 74 22" stroke="#fff7e2" strokeWidth="4.5" strokeLinecap="round" opacity="0.7" />
                <path className="steam-path" d="M94 58 Q102 44 92 30" stroke="#fff7e2" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
                <rect x="40" y="68" width="70" height="48" rx="8" fill="#4f4a45" stroke="#26221f" strokeWidth="2.5" />
                <ellipse cx="75" cy="68" rx="37" ry="8" fill="#6b645e" stroke="#26221f" strokeWidth="2" />
                <rect x="108" y="102" width="26" height="22" rx="3" fill="#3d5e41" stroke="#213624" strokeWidth="1.5" />
                <line x1="121" y1="102" x2="121" y2="124" stroke="#e8d5b5" strokeWidth="1.5" />
                <line x1="108" y1="113" x2="134" y2="113" stroke="#e8d5b5" strokeWidth="1.5" />
                <path d="M54 128 Q64 108 75 124 Q86 106 96 128 Z" fill="#f78b26" />
                <path d="M62 128 Q75 114 88 128 Z" fill="#ffe169" />
                <rect x="38" y="126" width="74" height="8" rx="4" fill="#4f2c18" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      <span className="page-num right">Trang 2</span>
      <div className="corner-flip right" title="Lật sang Trang 3-4" onClick={onFlipNext} />
    </div>
  );
}
