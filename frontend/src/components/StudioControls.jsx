import React, { useRef, useState } from 'react';

const GRID_PRESETS = [20, 29, 40, 58];

export default function StudioControls({
  isActive,
  activePreset,
  hasUploadedFile,
  uploadedFileName,
  hasCustomMask,
  cutoutPreview,
  params,
  onChangeParams,
  onToggleRemoveBg,
  onOpenMaskEditor,
  onSelectPreset,
  onUploadFile,
  onFlipPrev,
  isProcessing,
}) {
  const inputRef = useRef(null);
  const [dragover, setDragover] = useState(false);

  const handleFiles = (file) => {
    if (file && file.type.startsWith('image/')) {
      onUploadFile(file);
    }
  };

  return (
    <div className={`page-face page-back ${isActive ? 'active-face' : ''}`}>
      <div className="page-frame" />
      <div className="page-inner">
        <div className="section-kicker" style={{ marginBottom: 2 }}>
          Xưởng Chế Tác Hạt Nhựa
        </div>

        <h2 className="page-heading" style={{ fontSize: 19, marginBottom: 8 }}>
          Chuyển Ảnh Thành Mẫu Hạt
        </h2>

        {/* Kéo thả / tải ảnh */}
        <div
          className={`drop-zone ${dragover ? 'dragover' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragover(true);
          }}
          onDragLeave={() => setDragover(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragover(false);
            handleFiles(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => handleFiles(e.target.files?.[0])}
          />
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--vermilion-dark)' }}>
            {hasUploadedFile ? `📷 ${uploadedFileName}` : '📷 Kéo thả ảnh hoặc nhấn để tải ảnh'}
          </div>
          <div style={{ fontSize: 10, color: 'var(--ink-soft)', marginTop: 1 }}>
            PNG, JPG, WebP — Tự động tách nền &amp; ánh xạ màu hạt
          </div>
        </div>

        {/* 3 mẫu Tết có sẵn */}
        <div className="preset-row">
          {[
            { id: 'mai', label: '🌼 Hoa Mai' },
            { id: 'banhchung', label: '🟩 Bánh Chưng' },
            { id: 'denlong', label: '🏮 Đèn Lồng' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              className={`preset-btn ${activePreset === p.id && !hasUploadedFile ? 'active' : ''}`}
              onClick={() => onSelectPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Xem trước ảnh tách nền */}
        {cutoutPreview && (
          <div className="cutout-strip">
            <img src={cutoutPreview} alt="Ảnh sau tách nền" className="cutout-thumb" />
            <div style={{ flex: 1 }}>
              <strong>Ảnh đã tách nền &amp; cắt sát</strong>
              <div>
                {hasCustomMask
                  ? 'Đang dùng vùng tách nền bạn đã tự chỉnh.'
                  : 'Nhấn "Tự chỉnh vùng tách nền" nếu muốn tô lại.'}
              </div>
            </div>
          </div>
        )}

        {/* Chế độ xử lý & cỡ hạt */}
        <div className="control-group">
          <div className="control-label">
            <span>Chế độ chuyển đổi</span>
            <select
              className="vintage-select"
              style={{ width: 'auto', fontWeight: 700 }}
              value={params.beadMm}
              onChange={(e) => onChangeParams({ beadMm: Number(e.target.value) })}
            >
              <option value={2.6}>Hạt 2.6 mm</option>
              <option value={5.0}>Hạt 5.0 mm</option>
            </select>
          </div>
          <div className="mode-pills">
            {[
              { id: 'chibi', label: '2D Chibi' },
              { id: 'photo', label: 'Ảnh thật sắc nét' },
              { id: '1to1', label: 'Pixel 1:1' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                className={`size-pill ${params.mode === m.id ? 'active' : ''}`}
                onClick={() => onChangeParams({ mode: m.id })}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Kích thước lưới */}
        {params.mode !== '1to1' && (
          <div className="control-group">
            <div className="control-label">
              <span>Chiều rộng lưới hạt</span>
              <span style={{ color: 'var(--vermilion)' }}>{params.gridW} hạt ngang</span>
            </div>
            <div className="size-pills">
              {GRID_PRESETS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`size-pill ${params.gridW === sz ? 'active' : ''}`}
                  onClick={() => onChangeParams({ gridW: sz })}
                >
                  {sz} ô
                </button>
              ))}
            </div>
            <input
              type="range"
              min="15"
              max="100"
              step="1"
              value={params.gridW}
              onChange={(e) => onChangeParams({ gridW: Number(e.target.value) })}
            />
          </div>
        )}

        {/* Sáng / Tương phản / Bão hòa */}
        <div className="control-group">
          <div className="control-label">
            <span>Độ sáng</span>
            <span>{params.brightness}</span>
          </div>
          <input
            type="range"
            min="-40"
            max="40"
            value={params.brightness}
            onChange={(e) => onChangeParams({ brightness: Number(e.target.value) })}
          />

          <div className="control-label" style={{ marginTop: 4 }}>
            <span>Tương phản / Bão hòa</span>
            <span>
              {params.contrast.toFixed(2)}× / {params.saturation.toFixed(2)}×
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.05"
              value={params.contrast}
              onChange={(e) => onChangeParams({ contrast: Number(e.target.value) })}
            />
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.05"
              value={params.saturation}
              onChange={(e) => onChangeParams({ saturation: Number(e.target.value) })}
            />
          </div>
        </div>

        {/* Tách nền & Viền ngoài */}
        <div className="control-group" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <label className="check-item" style={{ fontSize: 12, fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={params.removeBg}
                onChange={(e) => onToggleRemoveBg(e.target.checked)}
              />
              Tách nền
            </label>
            {params.removeBg && hasUploadedFile && (
              <button
                type="button"
                className="btn-vintage secondary"
                style={{ padding: '4px 11px', fontSize: 11.2 }}
                onClick={onOpenMaskEditor}
              >
                ✂️ Tự chỉnh vùng tách nền
              </button>
            )}
          </div>
          {params.mode !== '1to1' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, whiteSpace: 'nowrap' }}>Viền ngoài:</span>
              <select
                className="vintage-select"
                value={params.outlineMode}
                onChange={(e) => onChangeParams({ outlineMode: e.target.value })}
              >
                <option value="auto">Tự động (nếu chưa có)</option>
                <option value="on">Luôn bọc viền</option>
                <option value="off">Tắt (giữ nguyên)</option>
              </select>
            </div>
          )}
        </div>
        {isProcessing && (
          <div style={{ fontSize: 10.5, color: 'var(--vermilion)', marginTop: 6, fontWeight: 700 }}>
            ⏳ Đang chuyển đổi ảnh thành mẫu hạt...
          </div>
        )}
      </div>
      <span className="page-num left">Trang 3</span>
      <div className="corner-flip left" title="Quay lại Trang 1-2" onClick={onFlipPrev} />
    </div>
  );
}
