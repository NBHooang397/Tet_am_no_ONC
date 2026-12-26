import React, { useCallback, useEffect, useRef, useState } from 'react';
import { segmentImageAPI } from '../utils/apiClient.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không tải được ảnh'));
    img.src = src;
  });
}

export default function MaskEditorModal({
  file,
  initialThreshold = 0.5,
  backendInfo,
  onApply,
  onCancel,
}) {
  const canvasRef = useRef(null);
  const origCanvasRef = useRef(null);
  const maskRef = useRef(null);
  const autoMaskRef = useRef(null);
  const undoRef = useRef([]);
  const sizeRef = useRef({ w: 0, h: 0 });
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);

  const [brushMode, setBrushMode] = useState('erase'); // 'keep' | 'erase'
  const [brushSize, setBrushSize] = useState(28);
  const [threshold, setThreshold] = useState(initialThreshold);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState(null);
  const [error, setError] = useState(null);
  const [canUndo, setCanUndo] = useState(false);
  const [cursorInfo, setCursorInfo] = useState(null); // { x, y, r } in display px
  const [dims, setDims] = useState({ w: 0, h: 0 });

  const renderComposite = useCallback(() => {
    const canvas = canvasRef.current;
    const origCanvas = origCanvasRef.current;
    const mask = maskRef.current;
    const { w, h } = sizeRef.current;
    if (!canvas || !origCanvas || !mask || !w || !h) return;

    const ctx = canvas.getContext('2d');
    const origData = origCanvas.getContext('2d').getImageData(0, 0, w, h);
    const out = ctx.createImageData(w, h);
    const src = origData.data;
    const dst = out.data;

    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const i = rowOff + x;
        const p = i * 4;
        const fg = mask[i] >= 128;
        if (fg) {
          // Kiểm tra biên đối tượng để vẽ viền xanh lá mảnh
          const isEdge =
            (x > 0 && mask[i - 1] < 128) ||
            (x < w - 1 && mask[i + 1] < 128) ||
            (y > 0 && mask[i - w] < 128) ||
            (y < h - 1 && mask[i + w] < 128);
          if (isEdge) {
            dst[p] = 52;
            dst[p + 1] = 232;
            dst[p + 2] = 104;
            dst[p + 3] = 255;
          } else {
            dst[p] = src[p];
            dst[p + 1] = src[p + 1];
            dst[p + 2] = src[p + 2];
            dst[p + 3] = 255;
          }
        } else {
          // Vùng phông nền phủ đỏ mờ để dễ nhìn cả vật thể bên dưới
          dst[p] = Math.round(src[p] * 0.34 + 178 * 0.66);
          dst[p + 1] = Math.round(src[p + 1] * 0.34 + 34 * 0.66);
          dst[p + 2] = Math.round(src[p + 2] * 0.34 + 34 * 0.66);
          dst[p + 3] = 255;
        }
      }
    }
    ctx.putImageData(out, 0, 0);
  }, []);

  const loadSegmentation = useCallback(
    async (thr) => {
      if (!file) return;
      setLoading(true);
      setError(null);
      setWarning(null);
      try {
        let origImg;
        let maskArr;

        if (backendInfo) {
          const data = await segmentImageAPI(file, thr);
          origImg = await loadImage(data.origImage);
          const maskImg = await loadImage(data.maskImage);

          const w = origImg.width;
          const h = origImg.height;
          const mCanvas = document.createElement('canvas');
          mCanvas.width = w;
          mCanvas.height = h;
          const mCtx = mCanvas.getContext('2d');
          mCtx.drawImage(maskImg, 0, 0, w, h);
          const mPx = mCtx.getImageData(0, 0, w, h).data;
          maskArr = new Uint8Array(w * h);
          for (let i = 0; i < w * h; i++) {
            maskArr[i] = mPx[i * 4] >= 128 ? 255 : 0;
          }
          if (data.warning) setWarning(data.warning);
        } else {
          const url = URL.createObjectURL(file);
          try {
            origImg = await loadImage(url);
          } finally {
            URL.revokeObjectURL(url);
          }
          const maxSide = 720;
          const scale = Math.min(1, maxSide / Math.max(origImg.width, origImg.height));
          const w = Math.max(1, Math.round(origImg.width * scale));
          const h = Math.max(1, Math.round(origImg.height * scale));
          maskArr = new Uint8Array(w * h);
          maskArr.fill(255);
          setWarning('Đang chạy ở chế độ trình duyệt — hãy dùng cọ đỏ để tô xóa phông nền.');
          sizeRef.current = { w, h };
        }

        const w = backendInfo ? origImg.width : sizeRef.current.w;
        const h = backendInfo ? origImg.height : sizeRef.current.h;
        sizeRef.current = { w, h };
        setDims({ w, h });

        const origCanvas = document.createElement('canvas');
        origCanvas.width = w;
        origCanvas.height = h;
        origCanvas.getContext('2d').drawImage(origImg, 0, 0, w, h);
        origCanvasRef.current = origCanvas;

        maskRef.current = maskArr;
        autoMaskRef.current = maskArr.slice();
        undoRef.current = [];
        setCanUndo(false);

        if (canvasRef.current) {
          canvasRef.current.width = w;
          canvasRef.current.height = h;
        }
        renderComposite();
      } catch (err) {
        setError(err.message || 'Không thể tải ảnh để chỉnh tách nền.');
      } finally {
        setLoading(false);
      }
    },
    [file, backendInfo, renderComposite]
  );

  useEffect(() => {
    loadSegmentation(initialThreshold);
  }, [loadSegmentation, initialThreshold]);

  // Đảm bảo vẽ lại khi canvas mount/dims cập nhật xong
  useEffect(() => {
    if (!loading && dims.w > 0 && canvasRef.current) {
      if (canvasRef.current.width !== dims.w || canvasRef.current.height !== dims.h) {
        canvasRef.current.width = dims.w;
        canvasRef.current.height = dims.h;
      }
      renderComposite();
    }
  }, [loading, dims, renderComposite]);

  const paintCircle = (cx, cy, radius, val) => {
    const mask = maskRef.current;
    const { w, h } = sizeRef.current;
    if (!mask || !w || !h) return;
    const r = Math.max(1, radius);
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const rowOff = y * w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) {
          mask[rowOff + x] = val;
        }
      }
    }
  };

  const getCanvasPoint = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      displayX: e.clientX - rect.left,
      displayY: e.clientY - rect.top,
      displayR: brushSize / scaleX,
    };
  };

  const handlePointerDown = (e) => {
    if (loading || !maskRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    if (!pt) return;
    undoRef.current = [...undoRef.current.slice(-14), maskRef.current.slice()];
    setCanUndo(true);
    drawingRef.current = true;
    lastPtRef.current = pt;
    paintCircle(pt.x, pt.y, brushSize, brushMode === 'keep' ? 255 : 0);
    renderComposite();
  };

  const handlePointerMove = (e) => {
    const pt = getCanvasPoint(e);
    if (!pt) return;
    setCursorInfo({ x: pt.displayX, y: pt.displayY, r: pt.displayR });
    if (!drawingRef.current || !lastPtRef.current) return;

    const val = brushMode === 'keep' ? 255 : 0;
    const dx = pt.x - lastPtRef.current.x;
    const dy = pt.y - lastPtRef.current.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(2, brushSize * 0.25);
    const steps = Math.max(1, Math.ceil(dist / step));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      paintCircle(lastPtRef.current.x + dx * t, lastPtRef.current.y + dy * t, brushSize, val);
    }
    lastPtRef.current = pt;
    renderComposite();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleUndo = () => {
    if (!undoRef.current.length) return;
    maskRef.current = undoRef.current.pop();
    setCanUndo(undoRef.current.length > 0);
    renderComposite();
  };

  const handleReset = () => {
    if (!autoMaskRef.current) return;
    if (maskRef.current) {
      undoRef.current = [...undoRef.current.slice(-14), maskRef.current.slice()];
      setCanUndo(true);
    }
    maskRef.current = autoMaskRef.current.slice();
    renderComposite();
  };

  const handleApply = () => {
    const mask = maskRef.current;
    const { w, h } = sizeRef.current;
    if (!mask || !w || !h) return;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const ctx = outCanvas.getContext('2d');
    const imgData = ctx.createImageData(w, h);
    const d = imgData.data;
    for (let i = 0; i < w * h; i++) {
      const v = mask[i] >= 128 ? 255 : 0;
      const p = i * 4;
      d[p] = v;
      d[p + 1] = v;
      d[p + 2] = v;
      d[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    outCanvas.toBlob((blob) => {
      if (blob) {
        onApply(blob, threshold);
      }
    }, 'image/png');
  };

  return (
    <div className="modal-backdrop mask-editor-backdrop" onClick={onCancel}>
      <div className="modal-card mask-editor-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="section-kicker" style={{ color: '#f4d98d', marginBottom: 1 }}>
              Chỉnh Sửa Vùng Tách Nền
            </div>
            <h3 className="modal-title">Tô Giữ Đối Tượng / Xóa Phông Nền</h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onCancel}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="mask-editor-body">
          <div className="mask-toolbar">
            <div className="mask-tool-group">
              <button
                type="button"
                className={`mask-mode-btn keep ${brushMode === 'keep' ? 'active' : ''}`}
                onClick={() => setBrushMode('keep')}
              >
                🟢 Giữ lại
              </button>
              <button
                type="button"
                className={`mask-mode-btn erase ${brushMode === 'erase' ? 'active' : ''}`}
                onClick={() => setBrushMode('erase')}
              >
                🔴 Xóa nền
              </button>
            </div>

            <div className="mask-slider-group">
              <label>
                Cỡ cọ: <strong>{brushSize}px</strong>
              </label>
              <input
                type="range"
                min="6"
                max="80"
                step="2"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
              />
            </div>

            {backendInfo && (
              <div className="mask-slider-group">
                <label>
                  Ngưỡng: <strong>{threshold.toFixed(2)}</strong>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min="0.1"
                    max="0.9"
                    step="0.05"
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                  />
                  <button
                    type="button"
                    className="btn-vintage secondary mask-mini-btn"
                    onClick={() => loadSegmentation(threshold)}
                    disabled={loading}
                  >
                    Tách lại
                  </button>
                </div>
              </div>
            )}

            <div className="mask-tool-group">
              <button
                type="button"
                className="btn-vintage secondary mask-mini-btn"
                onClick={handleUndo}
                disabled={!canUndo || loading}
              >
                ↩ Hoàn tác
              </button>
              <button
                type="button"
                className="btn-vintage secondary mask-mini-btn"
                onClick={handleReset}
                disabled={loading}
              >
                🔄 Khôi phục gốc
              </button>
            </div>
          </div>

          {warning && <div className="mask-banner warning">⚠ {warning}</div>}
          {error && <div className="mask-banner error">✕ {error}</div>}

          <div className="mask-canvas-stage">
            {loading && (
              <div className="mask-loading">
                <span>⏳ Đang phân tích vùng đối tượng &amp; phông nền...</span>
              </div>
            )}
            <div className="mask-canvas-wrap">
              <canvas
                ref={canvasRef}
                className={`mask-canvas ${loading ? 'is-loading' : ''}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={() => {
                  handlePointerUp();
                  setCursorInfo(null);
                }}
              />
              {cursorInfo && !loading && (
                <div
                  className={`mask-brush-ring ${brushMode}`}
                  style={{
                    left: cursorInfo.x,
                    top: cursorInfo.y,
                    width: cursorInfo.r * 2,
                    height: cursorInfo.r * 2,
                  }}
                />
              )}
            </div>
          </div>

          <div className="mask-hint">
            Vùng <strong>sáng rõ (viền xanh lá)</strong> sẽ được giữ lại để ghép hạt; vùng{' '}
            <strong>phủ đỏ mờ</strong> sẽ bị loại bỏ. Kéo chuột trực tiếp lên ảnh để tô chỉnh.
          </div>
        </div>

        <div className="scroll-footer mask-editor-footer">
          <button type="button" className="btn-vintage secondary" onClick={onCancel}>
            ✕ Hủy
          </button>
          <button
            type="button"
            className="btn-vintage gold"
            onClick={handleApply}
            disabled={loading || Boolean(error)}
          >
            ✓ Áp dụng tách nền
          </button>
        </div>
      </div>
    </div>
  );
}
