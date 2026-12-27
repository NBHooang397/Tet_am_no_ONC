import React, { useEffect, useRef } from 'react';

export default function ScrollBeadPreview({
  pattern,
  roundBeads,
  onChangeFormat,
  isProcessing,
}) {
  const canvasRef = useRef(null);
  const { width = 0, height = 0, grid = [], palette = [], totalBeads = 0, colorsUsed = 0 } = pattern || {};

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width || !height || !grid.length) return;

    const maxDim = Math.max(width, height, 1);
    const cellPx = Math.max(6, Math.floor(420 / maxDim));
    const pad = 10;
    const totalW = width * cellPx + pad * 2;
    const totalH = height * cellPx + pad * 2;

    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');

    // Nền bảng sẫm dịu mắt để nổi bật hạt nhựa / pixel
    ctx.fillStyle = '#24140b';
    ctx.fillRect(0, 0, totalW, totalH);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cIdx = grid[y * width + x];
        const px = pad + x * cellPx;
        const py = pad + y * cellPx;

        if (cIdx < 0 || !palette[cIdx]) {
          ctx.fillStyle = 'rgba(255, 240, 210, 0.055)';
          ctx.fillRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
          continue;
        }

        const bead = palette[cIdx];
        if (roundBeads) {
          const cx = px + cellPx / 2;
          const cy = py + cellPx / 2;
          const r = cellPx * 0.45;

          ctx.fillStyle = bead.hex;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();

          const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
          grad.addColorStop(0, 'rgba(255,255,255,0.44)');
          grad.addColorStop(0.58, 'rgba(255,255,255,0)');
          grad.addColorStop(1, 'rgba(0,0,0,0.28)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#24140b';
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.29, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = bead.hex;
          ctx.fillRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 0.6;
          ctx.strokeRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
        }
      }
    }
  }, [width, height, grid, palette, roundBeads]);

  const actualColors = colorsUsed || new Set(grid.filter((i) => i >= 0)).size;
  const actualBeads = totalBeads || grid.filter((i) => i >= 0).length;

  return (
    <div className="scroll-preview-pane">
      <div className="scroll-preview-header">
        <div>
          <div className="section-kicker" style={{ marginBottom: 1 }}>
            Xem Trước Trực Tiếp
          </div>
          <div className="scroll-preview-title">
            {roundBeads ? 'Bản Xem Trước Hạt Tròn' : 'Bản Xem Trước Pixel'}
          </div>
        </div>
        <div className="format-toggle-group" role="group" aria-label="Định dạng xem trước">
          <button
            type="button"
            className={`format-toggle-btn ${roundBeads ? 'active' : ''}`}
            onClick={() => onChangeFormat(true)}
          >
            ● Hạt tròn
          </button>
          <button
            type="button"
            className={`format-toggle-btn ${!roundBeads ? 'active' : ''}`}
            onClick={() => onChangeFormat(false)}
          >
            ■ Pixel
          </button>
        </div>
      </div>

      <div className="scroll-preview-stage">
        {grid.length > 0 ? (
          <canvas ref={canvasRef} className="scroll-preview-canvas" />
        ) : (
          <div className="scroll-preview-empty">Chưa có mẫu để xem trước</div>
        )}
        {isProcessing && (
          <div className="loading-overlay">
            <div className="spinner" />
            <span>Đang cập nhật mẫu...</span>
          </div>
        )}
      </div>

      <div className="scroll-preview-stats">
        <span><strong>{width}×{height}</strong> ô</span>
        <span>•</span>
        <span><strong>{actualBeads.toLocaleString('vi-VN')}</strong> hạt</span>
        <span>•</span>
        <span><strong>{actualColors}</strong> màu</span>
      </div>
    </div>
  );
}
