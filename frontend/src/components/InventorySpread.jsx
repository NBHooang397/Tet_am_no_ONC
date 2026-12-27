import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PALETTE_24 } from '../utils/paletteFallback.js';

export function InventoryPageLeft({
  isActive,
  pattern,
  beadMm,
  highlightIdx,
  onToggleHighlight,
  completedCodes,
  onToggleDone,
  onOpenAddColor,
  onFlipPrev,
}) {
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

  const dimCm = `${((width * beadMm) / 10).toFixed(1)}×${((height * beadMm) / 10).toFixed(1)} cm`;
  const estLabel = estMinutes ? `${estMinutes[0]}–${estMinutes[1]}p` : '—';

  return (
    <div className={`page-face page-back ${isActive ? 'active-face' : ''}`}>
      <div className="page-frame" />
      <div className="page-inner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <div>
            <div className="section-kicker" style={{ marginBottom: 1 }}>Kiểm Kê Vật Liệu · {dimCm}</div>
            <h2 className="page-heading" style={{ fontSize: 20, marginBottom: 0 }}>
              Thống Kê Hạt Nhựa
            </h2>
          </div>
          {onOpenAddColor && (
            <button
              type="button"
              className="btn-vintage secondary add-color-header-btn"
              onClick={onOpenAddColor}
            >
              + Thêm hạt
            </button>
          )}
        </div>

        <div className="stats-summary">
          <div className="stat-box">
            <div className="val">{totalBeads.toLocaleString('vi-VN')}</div>
            <div className="lbl">Tổng số hạt</div>
          </div>
          <div className="stat-box">
            <div className="val">
              {usedIndices.length}/{palette.length}
            </div>
            <div className="lbl">Số màu dùng</div>
          </div>
          <div className="stat-box">
            <div className="val">{estLabel}</div>
            <div className="lbl">Ước tính ghép</div>
          </div>
        </div>

        <div className="inventory-list">
          {usedIndices.map((cIdx) => {
            const b = palette[cIdx];
            if (!b) return null;
            const cnt = countsByIdx[cIdx];
            const pct = totalBeads > 0 ? (cnt / totalBeads) * 100 : 0;
            const isDone = completedCodes.has(b.code);
            const isSelected = highlightIdx === cIdx;

            return (
              <div
                key={`${b.code}_${cIdx}`}
                className={`inv-row ${isSelected ? 'active' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => onToggleHighlight(cIdx)}
              >
                <span
                  style={{
                    width: 17,
                    height: 17,
                    borderRadius: '50%',
                    background: b.hex,
                    border: '1.5px solid rgba(0,0,0,0.28)',
                    display: 'inline-block',
                  }}
                />
                <strong>{b.code}</strong>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{b.name}</div>
                  <div className="inv-bar-wrap">
                    <div className="inv-bar-fill" style={{ width: `${Math.min(100, pct * 2.2)}%` }} />
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontWeight: 700, color: 'var(--vermilion-dark)' }}>{cnt}</div>
                <input
                  type="checkbox"
                  checked={isDone}
                  title="Đánh dấu đã xếp xong"
                  style={{ accentColor: 'var(--leaf-green)', cursor: 'pointer' }}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => onToggleDone(b.code)}
                />
              </div>
            );
          })}
        </div>
      </div>
      <span className="page-num left">Trang 5</span>
      <div className="corner-flip left" title="Quay lại Trang 3-4" onClick={onFlipPrev} />
    </div>
  );
}

export function TrayPageRight({
  isActive,
  pattern,
  basePalette24,
  highlightIdx,
  onToggleHighlight,
  onClearHighlight,
  completedCodes,
  onToggleDone,
  onToast,
}) {
  const miniRef = useRef(null);
  const [expanded, setExpanded] = useState(false);

  const { width, height, grid, palette } = pattern;

  const trayCells = useMemo(() => {
    const countsByCode = {};
    const idxByCode = {};
    palette.forEach((p, idx) => {
      idxByCode[p.code] = idx;
    });
    grid.forEach((cIdx) => {
      if (cIdx >= 0 && palette[cIdx]) {
        const code = palette[cIdx].code;
        countsByCode[code] = (countsByCode[code] || 0) + 1;
      }
    });
    const list = basePalette24?.length === 24 ? basePalette24 : DEFAULT_PALETTE_24;
    return list.map((b) => ({
      ...b,
      count: countsByCode[b.code] || 0,
      patternIdx: idxByCode[b.code] ?? -1,
    }));
  }, [grid, palette, basePalette24]);

  useEffect(() => {
    const canvas = miniRef.current;
    if (!canvas || !grid.length) return;
    const ctx = canvas.getContext('2d');
    const maxW = 240;
    const cell = Math.max(3, Math.floor(maxW / Math.max(width, height, 1)));
    canvas.width = width * cell;
    canvas.height = height * cell;

    ctx.fillStyle = '#1b0f08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cIdx = grid[y * width + x];
        if (cIdx < 0 || !palette[cIdx]) continue;
        const b = palette[cIdx];
        if (highlightIdx === null || cIdx === highlightIdx) {
          ctx.fillStyle = b.hex;
          ctx.beginPath();
          ctx.arc(x * cell + cell / 2, y * cell + cell / 2, Math.max(1.2, cell * 0.42), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.beginPath();
          ctx.arc(x * cell + cell / 2, y * cell + cell / 2, Math.max(0.8, cell * 0.24), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, [width, height, grid, palette, highlightIdx]);

  const highlightedBead = highlightIdx !== null ? palette[highlightIdx] : null;
  const highlightedCount = highlightedBead ? grid.filter((v) => v === highlightIdx).length : 0;

  return (
    <div className={`page-face ${isActive ? 'active-face' : ''}`}>
      <div className="page-frame" />
      <div className="page-inner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
          <div>
            <div className="section-kicker">Khay Hạt Thủ Công (R1C1 → R4C6)</div>
            <h2 className="page-heading" style={{ marginBottom: 0, fontSize: 19 }}>
              Khay Đựng 24 Màu Hạt
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <button
              type="button"
              className="btn-vintage secondary"
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? 'Thu gọn' : 'Phóng to'}
            </button>
            <button
              type="button"
              className="btn-vintage secondary"
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              onClick={onClearHighlight}
            >
              Toàn bộ
            </button>
          </div>
        </div>

        <p style={{ fontSize: 11, color: 'var(--ink-soft)', marginBottom: 6 }}>
          Nhấn từng ô màu (01–24) để soi vị trí hạt trên bản đồ bên dưới.
        </p>

        <div className={`wooden-tray ${expanded ? 'expanded' : ''}`}>
          {trayCells.map((cell) => {
            const isDone = completedCodes.has(cell.code);
            const isSelected = cell.patternIdx >= 0 && highlightIdx === cell.patternIdx;
            return (
              <div
                key={cell.code}
                className={`tray-cell ${cell.count === 0 ? 'unused' : ''} ${isSelected ? 'active' : ''} ${
                  isDone ? 'done' : ''
                }`}
                title={`${cell.code} (${cell.id}) - ${cell.name}: ${cell.count} hạt`}
                onClick={() => {
                  if (cell.count === 0 || cell.patternIdx < 0) {
                    onToast(`Mẫu hiện tại không dùng màu ${cell.code} (${cell.name})`);
                    return;
                  }
                  onToggleHighlight(cell.patternIdx);
                }}
              >
                <div className="tray-bead" style={{ background: cell.hex }} />
                <span className="tray-code">{cell.code}</span>
              </div>
            );
          })}
        </div>

        <div className="minimap-box">
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: '#f7e2b2', fontWeight: 600 }}>
              {highlightedBead
                ? `Đang soi: ${highlightedBead.code} ${highlightedBead.name} (${highlightedCount} hạt)`
                : 'Đang xem toàn bộ mẫu'}
            </span>
            {highlightedBead && (
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '2px 9px', fontSize: 10.5 }}
                onClick={() => onToggleDone(highlightedBead.code)}
              >
                {completedCodes.has(highlightedBead.code) ? '✓ Đã xếp xong' : 'Đánh dấu đã xếp'}
              </button>
            )}
          </div>
          <canvas ref={miniRef} className="minimap-canvas" />
        </div>
      </div>
      <span className="page-num right">Trang 6</span>
    </div>
  );
}
