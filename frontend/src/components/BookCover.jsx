import React from 'react';

const COVERS = [
  { id: 'crimson', label: 'Đỏ son', color: '#9b1d19' },
  { id: 'moss', label: 'Xanh rêu cổ', color: '#2f5841' },
  { id: 'ochre', label: 'Vàng nghệ', color: '#a4701d' },
];

export default function BookCover({ isActive, coverTheme, onChangeCover, onOpen }) {
  return (
    <div className={`page-face page-front cover-face ${isActive ? 'active-face' : ''}`}>
      <div className="cover-border-inner" />
      <div className="cover-badge">Ấn Bản Thủ Công Mùa Xuân</div>

      <div>
        <svg width="114" height="114" viewBox="0 0 120 120" fill="none" style={{ marginBottom: 8 }}>
          <circle cx="60" cy="60" r="52" stroke="#e7c268" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="60" cy="60" r="44" stroke="#e7c268" strokeWidth="1.2" />
          <line x1="60" y1="18" x2="60" y2="30" stroke="#e7c268" strokeWidth="2.5" />
          <rect x="48" y="29" width="24" height="6" rx="2" fill="#e7c268" />
          <ellipse cx="60" cy="57" rx="25" ry="23" fill="#b8241e" stroke="#e7c268" strokeWidth="2.5" />
          <ellipse cx="60" cy="57" rx="12" ry="23" stroke="#e7c268" strokeWidth="1.3" />
          <rect x="48" y="79" width="24" height="6" rx="2" fill="#e7c268" />
          <line x1="60" y1="85" x2="60" y2="102" stroke="#e7c268" strokeWidth="2.5" />
        </svg>
        <h1 className="cover-title">Tết Xưa</h1>
        <div className="cover-subtitle">Sổ Tay Ghép Hạt Nhựa</div>
        <p style={{ fontSize: 12.5, color: '#f2d8a2', maxWidth: 300, margin: '10px auto 0', lineHeight: 1.55 }}>
          Lưu giữ hương vị Tết quê Việt Nam qua từng viên hạt nhựa thủ công — tích hợp lõi AI tách nền &amp; CIEDE2000.
        </p>

        <div className="cover-theme-row" style={{ justifyContent: 'center' }}>
          <span style={{ fontSize: 11, color: '#f3d78a' }}>Màu vải bìa:</span>
          {COVERS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`cover-swatch ${coverTheme === c.id ? 'active' : ''}`}
              style={{ background: c.color }}
              title={c.label}
              onClick={() => onChangeCover(c.id)}
            />
          ))}
        </div>
      </div>

      <button type="button" className="btn-vintage gold" style={{ padding: '12px 28px', fontSize: 15 }} onClick={onOpen}>
        📖 Mở Sách
      </button>
    </div>
  );
}
