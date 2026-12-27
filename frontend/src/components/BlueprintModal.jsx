import React, { useEffect, useMemo, useRef, useState } from 'react';

export default function BlueprintModal({
  pattern,
  beadMm,
  highlightIdx,
  onToggleHighlight,
  completedCodes,
  onToggleDone,
  isExporting,
  onExportPng,
  onExportPdf,
  onClose,
  onGoThankYou,
}) {
  const canvasRef = useRef(null);
  const viewportRef = useRef(null);
  const [fitZoom, setFitZoom] = useState(1.0);
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, sx: 0, sy: 0, ox: 0, oy: 0 });

  const { width, height, grid, palette, estMinutes } = pattern;

  const { countsByIdx, usedIndices, totalBeads } = useMemo(() => {
    const counts = {};
    let total = 0;
    grid.forEach((cIdx) => {
      if (cIdx >= 0) {
        counts[cIdx] = (counts[cIdx] || 0) + 1;
        total++;
      }
    });
    const used = Object.keys(counts)
      .map(Number)
      .sort((a, b) => counts[b] - counts[a]);
    return { countsByIdx: counts, usedIndices: used, totalBeads: total };
  }, [grid]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid.length) return;
    const cell = 28;
    const pad = 34;
    const totalW = width * cell + pad * 2;
    const totalH = height * cell + pad * 2;
    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fbf4e4';
    ctx.fillRect(0, 0, totalW, totalH);

    // Tọa độ hàng/cột
    ctx.fillStyle = '#5a3a24';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let x = 0; x < width; x++) {
      ctx.fillText(String(x + 1), pad + x * cell + cell / 2, pad / 2);
    }
    for (let y = 0; y < height; y++) {
      ctx.fillText(String(y + 1), pad / 2, pad + y * cell + cell / 2);
    }

    // Các ô màu đánh số
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cIdx = grid[y * width + x];
        const px = pad + x * cell;
        const py = pad + y * cell;

        if (cIdx < 0 || !palette[cIdx]) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, py, cell, cell);
          ctx.strokeStyle = 'rgba(120, 96, 72, 0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, cell, cell);
          continue;
        }

        const b = palette[cIdx];
        const dimmed = highlightIdx !== null && cIdx !== highlightIdx;
        ctx.fillStyle = dimmed ? 'rgba(220, 210, 195, 0.55)' : b.hex;
        ctx.fillRect(px, py, cell, cell);

        ctx.strokeStyle = dimmed ? 'rgba(140, 120, 95, 0.25)' : 'rgba(40, 24, 14, 0.4)';
        ctx.lineWidth = highlightIdx === cIdx ? 2 : 1;
        ctx.strokeRect(px, py, cell, cell);

        const lum = 0.299 * b.rgb[0] + 0.587 * b.rgb[1] + 0.114 * b.rgb[2];
        ctx.fillStyle = dimmed ? 'rgba(90, 75, 60, 0.35)' : lum > 145 ? '#1c120a' : '#fff8e6';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(b.code, px + cell / 2, py + cell / 2);
      }
    }

    // Đường phân vùng bảng 29×29
    ctx.strokeStyle = '#7c1916';
    ctx.lineWidth = 2.5;
    for (let x = 0; x <= width; x += 29) {
      ctx.beginPath();
      ctx.moveTo(pad + x * cell, pad);
      ctx.lineTo(pad + x * cell, pad + height * cell);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 29) {
      ctx.beginPath();
      ctx.moveTo(pad, pad + y * cell);
      ctx.lineTo(pad + width * cell, pad + y * cell);
      ctx.stroke();
    }
  }, [width, height, grid, palette, highlightIdx]);

  // Tự động vừa khung khi mở modal hoặc đổi kích thước lưới (không reset zoom khi bấm soi màu)
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !width || !height) return;
    const cell = 28;
    const pad = 34;
    const totalW = width * cell + pad * 2;
    const totalH = height * cell + pad * 2;
    const availW = Math.max(120, vp.clientWidth - 28);
    const availH = Math.max(120, vp.clientHeight - 76);
    const computed = Math.min(1.65, availW / totalW, availH / totalH);
    const safe = Math.max(0.35, Number(computed.toFixed(2)));
    setFitZoom(safe);
    setZoom(safe);
    setPan({ x: 0, y: -12 });
  }, [width, height]);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.18 : -0.18;
    setZoom((z) => Math.max(0.45, Math.min(4.0, Number((z + delta).toFixed(2)))));
  };

  const handlePointerDown = (e) => {
    dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
  };
  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.ox + (e.clientX - dragRef.current.sx),
      y: dragRef.current.oy + (e.clientY - dragRef.current.sy),
    });
  };
  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const dimCm = `${((width * beadMm) / 10).toFixed(1)} × ${((height * beadMm) / 10).toFixed(1)} cm`;
  const estLabel = estMinutes ? `${estMinutes[0]}–${estMinutes[1]} phút` : '—';

  return (
    <div className="modal-backdrop blueprint-backdrop" onClick={onClose}>
      <div className="modal-card blueprint-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="section-kicker" style={{ color: '#f4d98d', marginBottom: 1 }}>
              Bản Vẽ 2D Đánh Số · {width}×{height} hạt · {dimCm}
            </div>
            <h3 className="modal-title">Khung Ghép Hạt Hoàn Chỉnh</h3>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="btn-vintage secondary"
              style={{ padding: '6px 12px', fontSize: 12 }}
              disabled={isExporting}
              onClick={onExportPng}
            >
              ⬇ Tải PNG
            </button>
            <button
              type="button"
              className="btn-vintage gold"
              style={{ padding: '6px 13px', fontSize: 12 }}
              disabled={isExporting}
              onClick={onExportPdf}
            >
              {isExporting ? '⏳ Đang xuất...' : '📄 Tải PDF 300 DPI'}
            </button>
            <button type="button" className="modal-close-btn" onClick={onClose} title="Đóng">
              ✕
            </button>
          </div>
        </div>

        <div className="blueprint-grid-layout">
          {/* Vùng bản vẽ zoom/pan full màn hình */}
          <div
            ref={viewportRef}
            className="blueprint-viewport"
            onWheel={handleWheel}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
          >
            <div
              className="blueprint-stage"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            >
              <canvas ref={canvasRef} className="blueprint-canvas" />
            </div>

            <div className="zoom-bar">
              <button type="button" className="zoom-btn" onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.2).toFixed(2))))}>
                −
              </button>
              <span className="zoom-val">{Math.round(zoom * 100)}%</span>
              <button type="button" className="zoom-btn" onClick={() => setZoom((z) => Math.min(4.0, Number((z + 0.2).toFixed(2))))}>
                +
              </button>
              <button
                type="button"
                className="zoom-btn"
                style={{ width: 'auto', padding: '0 9px' }}
                onClick={() => {
                  setZoom(fitZoom);
                  setPan({ x: 0, y: -12 });
                }}
              >
                Vừa khung
              </button>
            </div>
          </div>

          {/* Cột thông tin màu & soi vị trí */}
          <aside className="blueprint-sidebar">
            <div className="stats-summary" style={{ marginBottom: 6 }}>
              <div className="stat-box">
                <div className="val">{totalBeads}</div>
                <div className="lbl">Tổng hạt</div>
              </div>
              <div className="stat-box">
                <div className="val">{usedIndices.length}</div>
                <div className="lbl">Số màu</div>
              </div>
              <div className="stat-box">
                <div className="val" style={{ fontSize: 13 }}>{estLabel}</div>
                <div className="lbl">Ước tính</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <strong style={{ fontSize: 12, color: 'var(--vermilion-dark)' }}>Nhấn màu để soi vị trí</strong>
              {highlightIdx !== null && (
                <button
                  type="button"
                  className="btn-vintage secondary"
                  style={{ padding: '2px 8px', fontSize: 10.5 }}
                  onClick={() => onToggleHighlight(highlightIdx)}
                >
                  Xem hết
                </button>
              )}
            </div>

            <div className="inventory-list blueprint-inv-list">
              {usedIndices.map((cIdx) => {
                const b = palette[cIdx];
                if (!b) return null;
                const cnt = countsByIdx[cIdx];
                const isDone = completedCodes.has(b.code);
                const isSel = highlightIdx === cIdx;
                return (
                  <div
                    key={`${b.code}_${cIdx}`}
                    className={`inv-row ${isSel ? 'active' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => onToggleHighlight(cIdx)}
                  >
                    <span
                      style={{
                        width: 17,
                        height: 17,
                        borderRadius: '50%',
                        background: b.hex,
                        border: '1.5px solid rgba(0,0,0,0.3)',
                        display: 'inline-block',
                      }}
                    />
                    <strong>{b.code}</strong>
                    <div style={{ fontWeight: 600 }}>{b.name}</div>
                    <div style={{ textAlign: 'right', fontWeight: 700, color: 'var(--vermilion-dark)' }}>{cnt}</div>
                    <input
                      type="checkbox"
                      checked={isDone}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => onToggleDone(b.code)}
                      style={{ accentColor: 'var(--leaf-green)', cursor: 'pointer' }}
                    />
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="btn-vintage"
              style={{ width: '100%', marginTop: 10 }}
              onClick={onGoThankYou}
            >
              Lật sang trang cuối →
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}
