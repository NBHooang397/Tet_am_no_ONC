import React, { useState } from 'react';

const CHAPTERS = [
  { spread: 0, label: 'Bìa Sách · Tết Ấm No' },
  { spread: 1, label: 'Trang 1–2 · Nhà Tết Pop-Up 3D' },
  { spread: 2, label: 'Trang 3–4 · Tải Ảnh & Khung Hạt' },
  { spread: 3, label: 'Trang 5–6 · Khay Màu & Bản Hoàn Chỉnh' },
  { spread: 4, label: 'Trang Cuối · Lời Cảm Ơn 3D' },
];

const CAMERA_VIEWS = [
  { id: 'book', label: '📖 Sách 3D' },
  { id: 'yard', label: '🏡 Toàn cảnh sân Tết' },
  { id: 'kitchen', label: '🔥 Bếp nấu bánh chưng' },
  { id: 'wall', label: '🏮 Tường mành tre & câu đối' },
];

export default function FloatingToolbar({
  currentSpread,
  onGoSpread,
  cameraView,
  onChangeCamera,
  backendInfo,
  onOpenAiScroll,
  soundEnabled,
  onToggleSound,
  coverTheme,
  onCycleCover,
}) {
  const [open, setOpen] = useState(false);
  const label = CHAPTERS[currentSpread]?.label || 'Bìa Sách';

  return (
    <div className="settings-fab-anchor">
      {open && (
        <div className="settings-popover" role="menu">
          <div className="settings-head">
            <span>Thiết lập &amp; Điều hướng</span>
            <span className="settings-ai-tag">
              <span className={`hud-dot ${backendInfo ? 'online' : ''}`} />{' '}
              {backendInfo ? 'Sẵn sàng' : 'Offline'}
            </span>
          </div>

          {/* Lật trang nhanh */}
          <div className="settings-nav-row">
            <button
              type="button"
              className="nav-btn"
              disabled={currentSpread === 0}
              onClick={() => onGoSpread(currentSpread - 1)}
            >
              ← Trước
            </button>
            <button
              type="button"
              className="nav-btn"
              disabled={currentSpread === 4}
              onClick={() => onGoSpread(currentSpread + 1)}
            >
              Sau →
            </button>
          </div>

          <div className="settings-section-label">Chương sách ({label})</div>
          <div className="settings-list">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.spread}
                type="button"
                className={`toc-item ${currentSpread === ch.spread ? 'active' : ''}`}
                onClick={() => {
                  onGoSpread(ch.spread);
                  setOpen(false);
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div className="settings-section-label">Góc nhìn sân Tết</div>
          <div className="settings-cam-grid">
            {CAMERA_VIEWS.map((cv) => (
              <button
                key={cv.id}
                type="button"
                className={`toc-item compact ${cameraView === cv.id ? 'active' : ''}`}
                onClick={() => {
                  onChangeCamera(cv.id);
                  setOpen(false);
                }}
              >
                {cv.label}
              </button>
            ))}
          </div>

          <div className="settings-actions">
            <button
              type="button"
              className="settings-chip"
              onClick={() => {
                onOpenAiScroll();
                setOpen(false);
              }}
            >
              📜 Tải ảnh
            </button>
            <button
              type="button"
              className={`settings-chip ${soundEnabled ? 'active' : ''}`}
              onClick={onToggleSound}
            >
              {soundEnabled ? '🔊 Tắt nhạc' : '🔇 Bật nhạc'}
            </button>
            <button type="button" className="settings-chip" onClick={onCycleCover}>
              🎨 Bìa ({coverTheme})
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`settings-fab ${open ? 'active' : ''}`}
        title="Thiết lập & điều hướng"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="gear-icon">⚙️</span>
        <span className="gear-label">Thiết lập</span>
      </button>
    </div>
  );
}
