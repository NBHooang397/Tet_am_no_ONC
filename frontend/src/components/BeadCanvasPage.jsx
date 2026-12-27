import React, { useEffect, useRef, useState } from 'react';

export default function BeadCanvasPage({
  isActive,
  pattern,
  roundBeads,
  showGridCode,
  highContrast,
  selectedBrushIdx,
  onSelectBrush,
  onOpenAddColor,
  onPaintCell,
  onUndo,
  canUndo,
  isProcessing,
  isExporting,
  onExportPng,
  onExportPdf,
  onFlipNext,
}) {
  const canvasRef = useRef(null);
  const shellRef = useRef(null);
  const paintingRef = useRef(false);
  const [tooltip, setTooltip] = useState(null);

  const { width, height, grid, palette, pieces, methodLabel } = pattern;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid || grid.length === 0) return;

    const maxDim = Math.max(width, height, 1);
    const cellPx = Math.max(8, Math.floor(460 / maxDim));
    const pad = showGridCode ? 20 : 6;
    const totalW = width * cellPx + pad * 2;
    const totalH = height * cellPx + pad * 2;

    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = highContrast ? '#0b0b0e' : '#24140b';
    ctx.fillRect(0, 0, totalW, totalH);

    if (showGridCode) {
      ctx.fillStyle = highContrast ? '#ffea94' : '#e7c268';
      ctx.font = `bold ${Math.max(8, Math.min(11, cellPx * 0.45))}px Lora, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let x = 0; x < width; x++) {
        if (width <= 24 || (x + 1) % 2 === 1) {
          ctx.fillText(String(x + 1), pad + x * cellPx + cellPx / 2, pad / 2);
        }
      }
      for (let y = 0; y < height; y++) {
        if (height <= 24 || (y + 1) % 2 === 1) {
          ctx.fillText(String(y + 1), pad / 2, pad + y * cellPx + cellPx / 2);
        }
      }
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cIdx = grid[y * width + x];
        const px = pad + x * cellPx;
        const py = pad + y * cellPx;

        if (cIdx < 0 || !palette[cIdx]) {
          ctx.fillStyle = highContrast ? '#1f1f24' : 'rgba(255,255,255,0.06)';
          ctx.fillRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
          continue;
        }

        const bead = palette[cIdx];
        if (roundBeads) {
          const cx = px + cellPx / 2;
          const cy = py + cellPx / 2;
          const r = cellPx * 0.46;

          ctx.fillStyle = bead.hex;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();

          const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
          grad.addColorStop(0, 'rgba(255,255,255,0.42)');
          grad.addColorStop(0.6, 'rgba(255,255,255,0)');
          grad.addColorStop(1, 'rgba(0,0,0,0.28)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = highContrast ? '#0b0b0e' : '#24140b';
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = bead.hex;
          ctx.fillRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
          if (highContrast) {
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.lineWidth = 0.6;
            ctx.strokeRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
          }
        }

        if (showGridCode && cellPx >= 13) {
          const lum = 0.299 * bead.rgb[0] + 0.587 * bead.rgb[1] + 0.114 * bead.rgb[2];
          ctx.fillStyle = lum > 145 ? '#1a110a' : '#fff8e6';
          ctx.font = `bold ${Math.max(6, Math.floor(cellPx * 0.34))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bead.code, px + cellPx / 2, py + cellPx / 2);
        }
      }
    }
  }, [width, height, grid, palette, roundBeads, showGridCode, highContrast]);

  useEffect(() => {
    const stopPaint = () => {
      paintingRef.current = false;
    };
    window.addEventListener('mouseup', stopPaint);
    return () => window.removeEventListener('mouseup', stopPaint);
  }, []);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const pad = showGridCode ? 20 : 6;
    const cellW = (canvas.width - pad * 2) / width;
    const cellH = (canvas.height - pad * 2) / height;
    const col = Math.floor((mx - pad) / cellW);
    const row = Math.floor((my - pad) / cellH);
    if (col >= 0 && col < width && row >= 0 && row < height) {
      return { row, col };
    }
    return null;
  };

  const handleMouseDown = (e) => {
    paintingRef.current = true;
    const pos = getCoords(e);
    if (pos) onPaintCell(pos.row, pos.col, true);
  };

  const handleMouseMove = (e) => {
    const pos = getCoords(e);
    if (paintingRef.current && pos) {
      onPaintCell(pos.row, pos.col, false);
    }
    if (!pos) {
      setTooltip(null);
      return;
    }
    const cIdx = grid[pos.row * width + pos.col];
    const bead = cIdx >= 0 ? palette[cIdx] : null;
    const shellRect = shellRef.current?.getBoundingClientRect();
    if (!shellRect) return;
    setTooltip({
      left: Math.min(shellRect.width - 165, Math.max(8, e.clientX - shellRect.left + 12)),
      top: Math.max(8, e.clientY - shellRect.top - 48),
      bead,
      row: pos.row + 1,
      col: pos.col + 1,
    });
  };

  const activeBrush = selectedBrushIdx === -1 ? { code: 'Tẩy', name: 'Ô trống' } : palette[selectedBrushIdx];

  return (
    <div className={`page-face page-front ${isActive ? 'active-face' : ''}`}>
      <div className="page-frame" />
      <div className="page-inner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 5 }}>
          <div>
            <div className="section-kicker">
              {methodLabel || 'Bảng Ghép Tương Tác'} · {width}×{height}
            </div>
            <h2 className="page-heading" style={{ marginBottom: 0, fontSize: 19 }}>
              Khung Hạt Nhựa
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <button
              type="button"
              className="btn-vintage secondary"
              style={{ padding: '6px 10px', fontSize: 11 }}
              disabled={isExporting}
              onClick={onExportPng}
            >
              ⬇ PNG
            </button>
            <button
              type="button"
              className="btn-vintage gold"
              style={{ padding: '6px 11px', fontSize: 11 }}
              disabled={isExporting}
              onClick={onExportPdf}
              title="Xuất PDF 300 DPI chia bảng 29×29 ô"
            >
              {isExporting ? '⏳ Đang xuất...' : '📄 PDF 300 DPI'}
            </button>
          </div>
        </div>

        {pieces > 1 && (
          <div className="warn-banner">
            ⚠️ Mẫu hiện có <strong>{pieces} mảnh rời</strong> nhau — sau khi ủi sẽ không dính liền.
          </div>
        )}

        <div className="canvas-shell" ref={shellRef}>
          <canvas
            ref={canvasRef}
            className="bead-canvas-el"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTooltip(null)}
          />
          {isProcessing && (
            <div className="loading-overlay">
              <div className="spinner" />
              <span>Đang xử lý ảnh...</span>
            </div>
          )}
          {tooltip && (
            <div className="bead-tooltip" style={{ left: tooltip.left, top: tooltip.top }}>
              {tooltip.bead ? (
                <>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: tooltip.bead.hex,
                      border: '1px solid #fff',
                      marginRight: 5,
                    }}
                  />
                  <strong>{tooltip.bead.code}</strong> · {tooltip.bead.name}
                </>
              ) : (
                <strong>Ô trống</strong>
              )}
              <br />
              <span style={{ color: '#e7c268' }}>
                Hàng {tooltip.row}, Cột {tooltip.col}
              </span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--vermilion-dark)' }}>
            ✏ Cọ: <span style={{ color: 'var(--ink)' }}>{activeBrush ? `${activeBrush.code} - ${activeBrush.name}` : 'Chưa chọn'}</span>
          </span>
          <button
            type="button"
            className="btn-vintage secondary"
            style={{ padding: '2px 9px', fontSize: 10.5 }}
            disabled={!canUndo}
            onClick={onUndo}
          >
            ↩ Hoàn tác
          </button>
        </div>

        <div className="quick-palette">
          <button
            type="button"
            className={`swatch-dot eraser ${selectedBrushIdx === -1 ? 'selected' : ''}`}
            title="Tẩy (biến thành ô trống)"
            onClick={() => onSelectBrush(-1)}
          >
            ✕
          </button>
          {palette.map((b, idx) => (
            <button
              key={`${b.code}_${idx}`}
              type="button"
              className={`swatch-dot ${selectedBrushIdx === idx ? 'selected' : ''}`}
              style={{ backgroundColor: b.hex }}
              title={`${b.code} - ${b.name}`}
              onClick={() => onSelectBrush(idx)}
            />
          ))}
          {onOpenAddColor && (
            <button
              type="button"
              className="swatch-dot add-bead-btn"
              title="Thêm màu hạt mới để chỉnh sửa"
              onClick={onOpenAddColor}
            >
              +
            </button>
          )}
        </div>
      </div>
      <span className="page-num right">Trang 4</span>
      <div className="corner-flip right" title="Lật sang Trang 5-6" onClick={onFlipNext} />
    </div>
  );
}
