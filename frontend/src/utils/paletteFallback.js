// Bảng 24 màu chuẩn đồng bộ 100% với palette.py (mã 01–24, R1C1..R4C6)
export const DEFAULT_PALETTE_24 = [
  { code: '01', id: 'R1C1', name: 'Xanh bạc hà', rgb: [138, 243, 178], hex: '#8AF3B2', is_clear: false },
  { code: '02', id: 'R1C2', name: 'Xanh dương nhạt', rgb: [112, 214, 245], hex: '#70D6F5', is_clear: false },
  { code: '03', id: 'R1C3', name: 'Tím oải hương', rgb: [184, 164, 227], hex: '#B8A4E3', is_clear: false },
  { code: '04', id: 'R1C4', name: 'Hồng phấn', rgb: [249, 198, 222], hex: '#F9C6DE', is_clear: false },
  { code: '05', id: 'R1C5', name: 'Kem / Da sáng', rgb: [252, 229, 205], hex: '#FCE5CD', is_clear: false },
  { code: '06', id: 'R1C6', name: 'Vàng chanh', rgb: [255, 230, 25], hex: '#FFE619', is_clear: false },
  { code: '07', id: 'R2C1', name: 'Xanh lá tươi', rgb: [40, 180, 70], hex: '#28B446', is_clear: false },
  { code: '08', id: 'R2C2', name: 'Xanh dương tươi', rgb: [31, 164, 232], hex: '#1FA4E8', is_clear: false },
  { code: '09', id: 'R2C3', name: 'Tím trung bình', rgb: [124, 82, 201], hex: '#7C52C9', is_clear: false },
  { code: '10', id: 'R2C4', name: 'Hồng sen', rgb: [235, 75, 136], hex: '#EB4B88', is_clear: false },
  { code: '11', id: 'R2C5', name: 'Cam nghệ', rgb: [235, 150, 40], hex: '#EB9628', is_clear: false },
  { code: '12', id: 'R2C6', name: 'Vàng đậm', rgb: [255, 194, 20], hex: '#FFC214', is_clear: false },
  { code: '13', id: 'R3C1', name: 'Xanh lá đậm', rgb: [13, 122, 60], hex: '#0D7A3C', is_clear: false },
  { code: '14', id: 'R3C2', name: 'Xanh dương đậm', rgb: [16, 52, 166], hex: '#1034A6', is_clear: false },
  { code: '15', id: 'R3C3', name: 'Tím than', rgb: [52, 29, 107], hex: '#341D6B', is_clear: false },
  { code: '16', id: 'R3C4', name: 'Đỏ tươi', rgb: [214, 28, 21], hex: '#D61C15', is_clear: false },
  { code: '17', id: 'R3C5', name: 'Nâu đất', rgb: [120, 63, 26], hex: '#783F1A', is_clear: false },
  { code: '18', id: 'R3C6', name: 'Cam đỏ', rgb: [245, 91, 17], hex: '#F55B11', is_clear: false },
  { code: '19', id: 'R4C1', name: 'Trong suốt', rgb: [230, 232, 235], hex: '#E6E8EB', is_clear: true },
  { code: '20', id: 'R4C2', name: 'Trắng tinh', rgb: [255, 255, 255], hex: '#FFFFFF', is_clear: false },
  { code: '21', id: 'R4C3', name: 'Xám sáng', rgb: [158, 163, 168], hex: '#9EA3A8', is_clear: false },
  { code: '22', id: 'R4C4', name: 'Xám đậm', rgb: [94, 98, 102], hex: '#5E6266', is_clear: false },
  { code: '23', id: 'R4C5', name: 'Xám than', rgb: [46, 49, 54], hex: '#2E3136', is_clear: false },
  { code: '24', id: 'R4C6', name: 'Đen tuyền', rgb: [18, 18, 18], hex: '#121212', is_clear: false },
];

export function rgbToLab(r, g, b) {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;
  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175) / 1.0;
  const z = (sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041) / 1.08883;

  const f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function drawPresetToCanvas(type, canvas) {
  const c = canvas || document.createElement('canvas');
  c.width = 240;
  c.height = 240;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 240, 240);

  if (type === 'mai') {
    ctx.fillStyle = '#9E1F1B';
    ctx.fillRect(0, 0, 240, 240);
    ctx.strokeStyle = '#FFC214';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 220, 220);
    ctx.strokeStyle = '#783F1A';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, 210);
    ctx.quadraticCurveTo(100, 145, 195, 70);
    ctx.stroke();
    const cx = 122;
    const cy = 118;
    ctx.fillStyle = '#FFE619';
    for (let i = 0; i < 5; i++) {
      const ang = ((i * 72 - 90) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F55B11';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#28B446';
    ctx.beginPath();
    ctx.ellipse(65, 165, 22, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(180, 72, 18, 9, -0.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'banhchung') {
    ctx.fillStyle = '#FCE5CD';
    ctx.fillRect(0, 0, 240, 240);
    ctx.fillStyle = '#D61C15';
    ctx.beginPath();
    ctx.arc(120, 124, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0D7A3C';
    ctx.fillRect(54, 58, 132, 132);
    ctx.fillStyle = '#28B446';
    ctx.fillRect(62, 66, 116, 116);
    ctx.fillStyle = '#FCE5CD';
    ctx.fillRect(92, 58, 10, 132);
    ctx.fillRect(138, 58, 10, 132);
    ctx.fillRect(54, 96, 132, 10);
    ctx.fillRect(54, 142, 132, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(178, 52, 16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#1034A6';
    ctx.fillRect(0, 0, 240, 240);
    ctx.fillStyle = '#FFC214';
    ctx.fillRect(114, 10, 12, 34);
    ctx.fillRect(82, 40, 76, 16);
    ctx.fillStyle = '#D61C15';
    ctx.beginPath();
    ctx.ellipse(120, 118, 74, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFC214';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(120, 118, 38, 64, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFE619';
    ctx.beginPath();
    ctx.arc(120, 118, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFC214';
    ctx.fillRect(82, 178, 76, 16);
    ctx.fillStyle = '#F55B11';
    ctx.fillRect(108, 194, 24, 34);
  }
  return c;
}

export function processCanvasLocal(sourceCanvas, options) {
  const {
    gridW = 24,
    brightness = 0,
    contrast = 1.05,
    saturation = 1.15,
    dither = false,
    cleanup = true,
    disabledCodes = ['19'],
    basePalette = DEFAULT_PALETTE_24,
    beadMm = 2.6,
  } = options;

  const disabled = new Set(disabledCodes);
  const activePalette = basePalette.filter((c) => !disabled.has(c.code));
  const usePal = activePalette.length > 0 ? activePalette : basePalette;
  const palLab = usePal.map((c) => rgbToLab(c.rgb[0], c.rgb[1], c.rgb[2]));

  const sw = sourceCanvas.width || 240;
  const sh = sourceCanvas.height || 240;
  const w = Math.max(8, Math.min(100, Math.round(gridW)));
  const h = Math.max(8, Math.min(100, Math.round((w * sh) / sw)));

  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
  const tctx = temp.getContext('2d');
  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(sourceCanvas, 0, 0, sw, sh, 0, 0, w, h);

  const imgData = tctx.getImageData(0, 0, w, h).data;
  const buf = new Float32Array(w * h * 3);
  const brightShift = brightness * 1.8;

  for (let i = 0; i < w * h; i++) {
    let r = imgData[i * 4];
    let g = imgData[i * 4 + 1];
    let b = imgData[i * 4 + 2];

    r = contrast * (r + brightShift - 128) + 128;
    g = contrast * (g + brightShift - 128) + 128;
    b = contrast * (b + brightShift - 128) + 128;

    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * saturation;
    g = gray + (g - gray) * saturation;
    b = gray + (b - gray) * saturation;

    buf[i * 3] = Math.max(0, Math.min(255, r));
    buf[i * 3 + 1] = Math.max(0, Math.min(255, g));
    buf[i * 3 + 2] = Math.max(0, Math.min(255, b));
  }

  const findNearest = (r, g, b) => {
    const [L, a, bb] = rgbToLab(r, g, b);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < palLab.length; i++) {
      const [pL, pa, pb] = palLab[i];
      const dL = L - pL;
      const da = a - pa;
      const db = bb - pb;
      const dist = dL * dL + da * da + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  let grid = new Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const r = Math.max(0, Math.min(255, buf[idx * 3]));
      const g = Math.max(0, Math.min(255, buf[idx * 3 + 1]));
      const b = Math.max(0, Math.min(255, buf[idx * 3 + 2]));
      const nearest = findNearest(r, g, b);
      grid[idx] = nearest;
      if (dither) {
        const [pr, pg, pb] = usePal[nearest].rgb;
        const er = r - pr;
        const eg = g - pg;
        const eb = b - pb;
        const spread = (nx, ny, wt) => {
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const ni = (ny * w + nx) * 3;
            buf[ni] += er * wt;
            buf[ni + 1] += eg * wt;
            buf[ni + 2] += eb * wt;
          }
        };
        spread(x + 1, y, 7 / 16);
        spread(x - 1, y + 1, 3 / 16);
        spread(x, y + 1, 5 / 16);
        spread(x + 1, y + 1, 1 / 16);
      }
    }
  }

  if (cleanup) {
    const cleaned = grid.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cur = grid[y * w + x];
        const counts = {};
        let same = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              const nb = grid[ny * w + nx];
              if (nb === cur) same++;
              counts[nb] = (counts[nb] || 0) + 1;
            }
          }
        }
        if (same === 0) {
          let best = cur;
          let bestCnt = 0;
          for (const k in counts) {
            if (counts[k] > bestCnt) {
              bestCnt = counts[k];
              best = Number(k);
            }
          }
          cleaned[y * w + x] = best;
        }
      }
    }
    grid = cleaned;
  }

  const usedSet = new Set(grid);
  const totalBeads = grid.filter((v) => v >= 0).length;
  const colorsUsed = usedSet.size;
  const rate = beadMm <= 3.0 ? 14.0 : 17.0;
  const baseMin = totalBeads / rate + colorsUsed * 0.4 + 4.0;

  return {
    width: w,
    height: h,
    grid,
    palette: usePal,
    totalBeads,
    colorsUsed,
    estMinutes: [Math.max(5, Math.round(baseMin * 0.85)), Math.max(7, Math.round(baseMin * 1.15))],
    pieces: 1,
    methodLabel: 'CIELAB trên trình duyệt (Mẫu Tết)',
    cutoutPreview: null,
  };
}

export function exportClientPNG(width, height, grid, palette) {
  const cell = Math.max(22, Math.min(36, Math.floor(1400 / Math.max(width, height))));
  const margin = 52;
  const gridW = width * cell;
  const gridH = height * cell;

  const counts = {};
  grid.forEach((idx) => {
    if (idx >= 0) counts[idx] = (counts[idx] || 0) + 1;
  });
  const usedColors = Object.keys(counts)
    .map(Number)
    .sort((a, b) => counts[b] - counts[a]);
  const totalBeads = grid.filter((v) => v >= 0).length;
  const legendRows = Math.max(1, Math.ceil(usedColors.length / 3));
  const legendH = 74 + legendRows * 32;

  const out = document.createElement('canvas');
  out.width = Math.max(680, gridW + margin * 2);
  out.height = gridH + margin * 2 + legendH + 40;
  const ctx = out.getContext('2d');

  ctx.fillStyle = '#f6ecda';
  ctx.fillRect(0, 0, out.width, out.height);

  ctx.fillStyle = '#7c1916';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`TẾT XƯA — BẢN MẪU GHÉP HẠT NHỰA (${width}×${height})`, out.width / 2, 36);

  const startX = Math.floor((out.width - gridW) / 2);
  const startY = margin + 18;

  for (let y = 0; y < height; y++) {
    ctx.fillStyle = '#5c4331';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if (height <= 32 || (y + 1) % 2 === 1) {
      ctx.fillText(String(y + 1), startX - 8, startY + y * cell + cell / 2);
    }

    for (let x = 0; x < width; x++) {
      if (y === 0 && (width <= 32 || (x + 1) % 2 === 1)) {
        ctx.textAlign = 'center';
        ctx.fillText(String(x + 1), startX + x * cell + cell / 2, startY - 12);
      }
      const cIdx = grid[y * width + x];
      const px = startX + x * cell;
      const py = startY + y * cell;
      if (cIdx >= 0 && palette[cIdx]) {
        const b = palette[cIdx];
        ctx.fillStyle = b.hex;
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = 'rgba(44,27,16,0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, cell, cell);

        const lum = 0.299 * b.rgb[0] + 0.587 * b.rgb[1] + 0.114 * b.rgb[2];
        ctx.fillStyle = lum > 145 ? '#20150d' : '#fff8e8';
        ctx.font = `bold ${Math.max(8, Math.floor(cell * 0.34))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.code, px + cell / 2, py + cell / 2);
      } else {
        ctx.fillStyle = '#fdfaf2';
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = 'rgba(44,27,16,0.16)';
        ctx.strokeRect(px, py, cell, cell);
      }
    }
  }

  const legY = startY + gridH + 38;
  ctx.fillStyle = '#7c1916';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Bảng Màu Cần Dùng (${usedColors.length} màu · Tổng ${totalBeads} hạt):`, 40, legY);

  const colW = (out.width - 80) / 3;
  usedColors.forEach((cIdx, i) => {
    const b = palette[cIdx];
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 40 + col * colW;
    const y = legY + 30 + row * 32;

    ctx.fillStyle = b.hex;
    ctx.beginPath();
    ctx.arc(x + 10, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2314';
    ctx.stroke();

    ctx.fillStyle = '#2c1b10';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${b.code} ${b.name}: ${counts[cIdx]} hạt`, x + 26, y + 4);
  });

  const link = document.createElement('a');
  link.download = `TetXua_MauGhepHat_${width}x${height}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
}
