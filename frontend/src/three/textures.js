import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createBambooTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Nền nan trúc vàng mật ong ấm
  ctx.fillStyle = '#c89b54';
  ctx.fillRect(0, 0, 512, 512);

  const strips = 16;
  const sw = 512 / strips;
  for (let i = 0; i < strips; i++) {
    const x = i * sw;
    const tone = (i % 3 === 0 ? -12 : i % 2 === 0 ? 6 : 0);
    const r = 198 + tone;
    const g = 152 + tone;
    const b = 82 + Math.floor(tone * 0.6);

    const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
    grad.addColorStop(0, `rgb(${r - 22},${g - 20},${b - 18})`);
    grad.addColorStop(0.25, `rgb(${r + 12},${g + 10},${b + 6})`);
    grad.addColorStop(0.75, `rgb(${r},${g},${b})`);
    grad.addColorStop(1, `rgb(${r - 28},${g - 24},${b - 20})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, sw, 512);

    // Sợi dọc nan trúc
    ctx.strokeStyle = 'rgba(110, 72, 28, 0.16)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const lx = x + 4 + ((k * 7 + i * 3) % (sw - 8));
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 512);
      ctx.stroke();
    }

    // Mắt trúc rải rác
    for (let n = 0; n < 3; n++) {
      const ny = ((i * 97 + n * 173) % 480) + 16;
      ctx.fillStyle = 'rgba(92, 58, 22, 0.42)';
      ctx.fillRect(x + 1, ny, sw - 2, 4);
      ctx.fillStyle = 'rgba(240, 210, 145, 0.28)';
      ctx.fillRect(x + 1, ny + 4, sw - 2, 2);
    }

    // Khe nối giữa các nan
    ctx.fillStyle = 'rgba(68, 40, 14, 0.48)';
    ctx.fillRect(x, 0, 1.5, 512);
  }

  return finalizeTexture(c, { repeatX: 2, repeatY: 1 });
}

export function createTerracottaTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a3324';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const s = 512 / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const jitter = ((x * 37 + y * 53) % 18) - 9;
      ctx.fillStyle = `rgb(${132 + jitter}, ${66 + Math.floor(jitter * 0.5)}, ${46 + Math.floor(jitter * 0.4)})`;
      ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);

      // Ánh loang gạch tàu cổ
      const grad = ctx.createRadialGradient(
        x * s + s * 0.4,
        y * s + s * 0.35,
        8,
        x * s + s * 0.5,
        y * s + s * 0.5,
        s * 0.65
      );
      grad.addColorStop(0, 'rgba(210, 130, 92, 0.22)');
      grad.addColorStop(1, 'rgba(48, 18, 10, 0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);

      ctx.strokeStyle = 'rgba(64, 28, 18, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * s + 5, y * s + 5, s - 10, s - 10);
    }
  }
  return finalizeTexture(c, { repeatX: 6, repeatY: 6 });
}

export function createWallPlasterTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#dfc79a');
  grad.addColorStop(0.7, '#d4b886');
  grad.addColorStop(1, '#a98a5f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Vệt vôi cũ loang nhẹ
  for (let i = 0; i < 65; i++) {
    const px = (i * 89) % 512;
    const py = (i * 131) % 512;
    const rad = 18 + (i % 6) * 14;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    const dark = i % 2 === 0;
    g.addColorStop(0, dark ? 'rgba(110, 82, 48, 0.08)' : 'rgba(255, 244, 218, 0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, { repeatX: 2, repeatY: 1 });
}

export function createWoodTexture(base = '#4a2815', accent = '#693b20') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = accent;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.14 + (i % 5) * 0.04;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const y = (i * 6.3) % 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + ((i % 2 ? 1 : -1) * 7), 170, y - ((i % 2 ? 1 : -1) * 6), 256, y + 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c);
}

const COVER_COLORS = {
  crimson: ['#9e1f1b', '#6d1310', '#d8a848'],
  moss: ['#2e5b41', '#1b3828', '#dfbe6a'],
  ochre: ['#a6711d', '#6e450c', '#f2d079'],
};

export function createCoverTexture(theme = 'crimson') {
  const [c1, c2, gold] = COVER_COLORS[theme] || COVER_COLORS.crimson;
  const c = makeCanvas(768, 1024);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 768, 1024);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 1024);

  // Vải bố nhẹ
  ctx.fillStyle = 'rgba(255, 240, 200, 0.04)';
  for (let y = 0; y < 1024; y += 8) {
    ctx.fillRect(0, y, 768, 1);
  }

  // Viền ép kim đôi
  ctx.strokeStyle = gold;
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, 696, 952);
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, 660, 916);

  // 2 dải câu đối đỏ mini đối xứng 2 bên bìa
  const drawMiniCouplet = (x, words) => {
    ctx.save();
    ctx.fillStyle = '#8b1411';
    ctx.fillRect(x, 182, 74, 420);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, 182, 74, 420);
    ctx.fillStyle = gold;
    ctx.fillRect(x - 6, 174, 86, 12);
    ctx.fillRect(x - 6, 598, 86, 12);

    ctx.fillStyle = '#ffe9a4';
    ctx.font = 'bold 28px "Dancing Script", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = 360 / words.length;
    words.forEach((w, i) => {
      ctx.fillText(w, x + 37, 212 + i * step + step * 0.5);
    });
    ctx.restore();
  };
  drawMiniCouplet(82, ['Vạn', 'Sự', 'Như', 'Ý']);
  drawMiniCouplet(612, ['Hạnh', 'Phúc', 'Phát', 'Tài']);

  // Huy hiệu đầu bìa
  ctx.fillStyle = '#f5dc96';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ẤN BẢN THỦ CÔNG MÙA XUÂN', 384, 126);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(156, 146);
  ctx.lineTo(612, 146);
  ctx.stroke();

  // Đĩa tròn vàng nhũ làm nền minh họa bánh chưng
  ctx.fillStyle = 'rgba(232, 194, 104, 0.14)';
  ctx.beginPath();
  ctx.arc(384, 386, 168, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(384, 386, 168, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Hai chiếc lá dong xanh xòe phía sau bánh chưng
  ctx.save();
  ctx.translate(384, 412);
  ctx.rotate(-0.42);
  ctx.fillStyle = '#255c31';
  ctx.beginPath();
  ctx.ellipse(-70, 0, 125, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f8a4c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(384, 412);
  ctx.rotate(0.42);
  ctx.fillStyle = '#2d6d3a';
  ctx.beginPath();
  ctx.ellipse(70, 0, 125, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#489657';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Bánh chưng vuông xanh lá dong buộc lạt vàng ở trung tâm
  ctx.save();
  ctx.translate(384, 390);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#2f783d';
  ctx.strokeStyle = '#1b4a24';
  ctx.lineWidth = 5;
  ctx.fillRect(-98, -98, 196, 196);
  ctx.strokeRect(-98, -98, 196, 196);
  // Nếp lá góc
  ctx.fillStyle = '#3e914d';
  ctx.fillRect(-84, -84, 168, 168);
  // Dây lạt vàng buộc chữ thập
  ctx.fillStyle = '#f2dca0';
  ctx.fillRect(-38, -98, 14, 196);
  ctx.fillRect(24, -98, 14, 196);
  ctx.fillRect(-98, -38, 196, 14);
  ctx.fillRect(-98, 24, 196, 14);
  // Dây lạt đỏ điểm nhấn
  ctx.fillStyle = '#c82620';
  ctx.fillRect(-6, -98, 12, 196);
  ctx.restore();

  // Hai bông hoa mai vàng đính góc bánh chưng
  const drawMai = (mx, my, mr) => {
    ctx.fillStyle = '#ffd53b';
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(mx + Math.cos(a) * mr * 0.65, my + Math.sin(a) * mr * 0.65, mr * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c95610';
    ctx.beginPath();
    ctx.arc(mx, my, mr * 0.25, 0, Math.PI * 2);
    ctx.fill();
  };
  drawMai(286, 306, 26);
  drawMai(488, 468, 22);
  drawMai(474, 294, 16);

  // Tiêu đề chính cách điệu "Tết Ấm No"
  ctx.fillStyle = '#ffe9a0';
  ctx.shadowColor = 'rgba(28, 6, 4, 0.72)';
  ctx.shadowBlur = 12;
  ctx.font = 'bold 114px "Dancing Script", Georgia, serif';
  ctx.fillText('Tết Ấm No', 384, 690);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#fff0c8';
  ctx.font = 'italic bold 38px Georgia, serif';
  ctx.fillText('Sổ Tay Ghép Hạt Nhựa', 384, 766);

  ctx.fillStyle = 'rgba(255, 232, 180, 0.9)';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Bánh chưng xanh · Câu đối đỏ · 24 màu hạt', 384, 836);
  ctx.fillText('Nhấn vào bìa để mở sách', 384, 906);

  return finalizeTexture(c);
}

export function createPageTexture({
  kicker = '',
  title = '',
  bodyLines = [],
  pageNum = '',
  side = 'right',
  groundHint = null,
}) {
  const c = makeCanvas(768, 1024);
  const ctx = c.getContext('2d');

  // Nền giấy dó ngả vàng
  const grad = ctx.createLinearGradient(side === 'right' ? 0 : 768, 0, side === 'right' ? 768 : 0, 0);
  grad.addColorStop(0, '#dfc79f');
  grad.addColorStop(0.1, '#f4e8d1');
  grad.addColorStop(0.92, '#f6ecda');
  grad.addColorStop(1, '#e1c9a0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 1024);

  // Nền sân gạch hoặc cỏ nhẹ ở phần dưới trang cho Pop-Up 3D
  if (groundHint === 'yard') {
    const gy = 390;
    const g = ctx.createLinearGradient(0, gy, 0, 1024);
    g.addColorStop(0, 'rgba(182, 114, 76, 0.25)');
    g.addColorStop(1, 'rgba(154, 76, 48, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(36, gy, 696, 560);
    ctx.strokeStyle = 'rgba(92, 42, 24, 0.24)';
    ctx.lineWidth = 2;
    for (let x = 36; x <= 732; x += 58) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x, 950);
      ctx.stroke();
    }
    for (let y = gy; y <= 950; y += 56) {
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(732, y);
      ctx.stroke();
    }
  } else if (groundHint === 'meadow') {
    const g = ctx.createRadialGradient(384, 580, 40, 384, 580, 380);
    g.addColorStop(0, 'rgba(116, 152, 92, 0.35)');
    g.addColorStop(1, 'rgba(215, 192, 146, 0.1)');
    ctx.fillStyle = g;
    ctx.fillRect(36, 260, 696, 690);
  } else if (groundHint === 'workshop') {
    ctx.strokeStyle = 'rgba(140, 100, 56, 0.2)';
    ctx.lineWidth = 1.5;
    for (let x = 64; x <= 704; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 220);
      ctx.lineTo(x, 930);
      ctx.stroke();
    }
    for (let y = 220; y <= 930; y += 32) {
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(704, y);
      ctx.stroke();
    }
  }

  // Khung viền đỏ son mảnh
  ctx.strokeStyle = 'rgba(168, 36, 32, 0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, 708, 964);
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, 684, 940);

  // Văn bản
  if (kicker) {
    ctx.fillStyle = '#a82420';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(kicker.toUpperCase(), 72, 106);
  }
  if (title) {
    ctx.fillStyle = '#6c1613';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, 72, 162);
    ctx.strokeStyle = 'rgba(168, 36, 32, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 184);
    ctx.lineTo(696, 184);
    ctx.stroke();
  }

  ctx.fillStyle = '#402819';
  ctx.font = '25px Georgia, serif';
  let y = 236;
  bodyLines.forEach((line) => {
    ctx.fillText(line, 72, y);
    y += 40;
  });

  if (pageNum) {
    ctx.fillStyle = '#5c4331';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    ctx.fillText(pageNum, side === 'left' ? 72 : 696, 960);
  }

  return finalizeTexture(c);
}

export function createPlaqueTexture(text = 'ĐỨC LƯU QUANG') {
  const c = makeCanvas(768, 220);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7b1411';
  ctx.fillRect(0, 0, 768, 220);

  ctx.strokeStyle = '#e7c268';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 748, 200);
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 712, 164);

  ctx.fillStyle = '#f8d97c';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 384, 114);
  return finalizeTexture(c);
}

export function createCoupletTexture(words) {
  const c = makeCanvas(160, 768);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 768);
  grad.addColorStop(0, '#961915');
  grad.addColorStop(0.5, '#b2231e');
  grad.addColorStop(1, '#7a120f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 160, 768);

  ctx.strokeStyle = '#e7c268';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 144, 752);

  ctx.fillStyle = '#fae08a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = 620 / Math.max(words.length, 1);
  words.forEach((w, i) => {
    ctx.fillText(w, 80, 96 + i * step + step * 0.4);
  });
  return finalizeTexture(c);
}

export function createLabelBadgeTexture(code, hex) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c180c';
  ctx.lineWidth = 8;
  ctx.stroke();

  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  ctx.fillStyle = lum > 145 ? '#1b1109' : '#fff7df';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 64, 66);
  return finalizeTexture(c);
}

export function createBrickWallTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  // Nền vữa xám vàng cũ
  ctx.fillStyle = '#9a8c7a';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 6;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? bw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const jitter = ((r * 31 + col * 47) % 36) - 18;
      const rr = Math.min(200, Math.max(95, 152 + jitter));
      const gg = Math.min(130, Math.max(52, 82 + Math.floor(jitter * 0.6)));
      const bb = Math.min(100, Math.max(38, 60 + Math.floor(jitter * 0.45)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      const x = col * bw + offset + 3;
      const y = r * bh + 3;
      ctx.fillRect(x, y, bw - 6, bh - 6);

      // Rêu/bụi loang nhẹ trên gạch cổ
      if ((r * 13 + col * 7) % 5 === 0) {
        ctx.fillStyle = 'rgba(72, 48, 34, 0.22)';
        ctx.fillRect(x + 2, y + 2, bw - 10, bh - 10);
      }
      if ((r * 19 + col * 11) % 9 === 0) {
        ctx.fillStyle = 'rgba(214, 178, 128, 0.18)';
        ctx.fillRect(x, y, bw - 6, bh - 6);
      }
    }
  }

  // Mảng vữa vàng trát dở cổ điển ở góc trên
  for (let i = 0; i < 6; i++) {
    const px = 90 + (i * 83) % 380;
    const py = 50 + (i * 59) % 140;
    const rad = 36 + (i % 3) * 20;
    const g = ctx.createRadialGradient(px, py, 8, px, py, rad);
    g.addColorStop(0, 'rgba(202, 174, 126, 0.38)');
    g.addColorStop(1, 'rgba(202, 174, 126, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, { repeatX: 3, repeatY: 1.4 });
}

export function createBambooBlindTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a97d42';
  ctx.fillRect(0, 0, 512, 512);

  const strips = 64;
  const sh = 512 / strips;
  for (let i = 0; i < strips; i++) {
    const jitter = ((i * 19) % 24) - 12;
    ctx.fillStyle = `rgb(${182 + jitter}, ${138 + Math.floor(jitter * 0.8)}, ${78 + Math.floor(jitter * 0.5)})`;
    ctx.fillRect(0, i * sh + 1, 512, sh - 2);
    ctx.fillStyle = 'rgba(72, 42, 16, 0.55)';
    ctx.fillRect(0, i * sh, 512, 1.2);
  }

  // Các sợi dây đan dọc mành tre
  [54, 148, 256, 364, 458].forEach((lx) => {
    ctx.fillStyle = 'rgba(92, 56, 22, 0.7)';
    ctx.fillRect(lx - 2, 0, 4, 512);
    ctx.fillStyle = 'rgba(232, 198, 134, 0.35)';
    ctx.fillRect(lx - 1, 0, 1.5, 512);
  });

  return finalizeTexture(c, { repeatX: 1, repeatY: 1 });
}

export function createSedgeMatTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8aa70';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 6) {
    const t = ((y * 7) % 18) - 9;
    ctx.fillStyle = `rgb(${208 + t}, ${176 + t}, ${118 + Math.floor(t * 0.6)})`;
    ctx.fillRect(0, y, 512, 4.5);
  }
  for (let x = 0; x < 512; x += 28) {
    ctx.fillStyle = 'rgba(130, 96, 46, 0.32)';
    ctx.fillRect(x, 0, 2, 512);
  }

  // Viền đỏ sẫm truyền thống quanh chiếu cói
  ctx.strokeStyle = '#8b2420';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 488, 488);
  ctx.strokeStyle = '#e0b868';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 456);

  return finalizeTexture(c);
}

export function createRoofTileTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7e1d19';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 8;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 1 ? cw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const cx = col * cw + off + cw / 2;
      const cy = r * rh + rh / 2;
      const shade = ((r * 17 + col * 29) % 24) - 12;
      ctx.fillStyle = `rgb(${172 + shade}, ${44 + Math.floor(shade * 0.4)}, ${34 + Math.floor(shade * 0.3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, cw * 0.56, 0, Math.PI, false);
      ctx.lineTo(cx - cw * 0.56, cy - rh * 0.5);
      ctx.lineTo(cx + cw * 0.56, cy - rh * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 12, 10, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  return finalizeTexture(c, { repeatX: 2.2, repeatY: 1.5 });
}

// Vẽ hoa văn triện cổ điển 4 góc câu đối / hoành phi
function drawCornerMeander(ctx, x, y, size, flipX = 1, flipY = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(size, size * 0.68);
  ctx.lineTo(size * 0.32, size * 0.68);
  ctx.lineTo(size * 0.32, size * 0.32);
  ctx.lineTo(size * 0.68, size * 0.32);
  ctx.lineTo(size * 0.68, size * 0.50);
  ctx.stroke();
  ctx.restore();
}

export function createTetScrollTexture(words) {
  const c = makeCanvas(280, 1080);
  const ctx = c.getContext('2d');

  // Nền đỏ son trầm cổ điển
  const grad = ctx.createLinearGradient(0, 0, 280, 0);
  grad.addColorStop(0, '#8d1913');
  grad.addColorStop(0.5, '#A8241C');
  grad.addColorStop(1, '#841610');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 280, 1080);

  // Viền kép nhũ vàng
  ctx.strokeStyle = '#EED078';
  ctx.lineWidth = 7;
  ctx.strokeRect(14, 14, 252, 1052);
  ctx.lineWidth = 3;
  ctx.strokeRect(27, 27, 226, 1026);

  // Hoa văn triện 4 góc
  ctx.strokeStyle = '#EED078';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  const m = 44;
  drawCornerMeander(ctx, 37, 37, m, 1, 1);
  drawCornerMeander(ctx, 243, 37, m, -1, 1);
  drawCornerMeander(ctx, 37, 1043, m, 1, -1);
  drawCornerMeander(ctx, 243, 1043, m, -1, -1);

  // Mỗi hàng một chữ, căn thẳng hàng tuyệt đối giữa 2 vế
  ctx.fillStyle = '#F3CE68';
  ctx.shadowColor = 'rgba(42, 6, 4, 0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.font = '700 66px "Charmonman", "Charm", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const topY = 128;
  const botY = 952;
  const count = Math.max(words.length, 1);
  const step = (botY - topY) / count;
  words.forEach((w, i) => {
    const cy = topY + step * (i + 0.5);
    ctx.fillText(w, 140, cy);
  });

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  return finalizeTexture(c);
}

export function createDiamondBannerTexture(char = 'Tết') {
  const c = makeCanvas(384, 384);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 384, 384);

  // Vẽ hình thoi đỏ viền vàng bên trong canvas, GIỮ CHỮ ĐỨNG THẲNG CÂN ĐỐI 100%
  ctx.save();
  ctx.translate(192, 192);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#A8241C';
  ctx.fillRect(-124, -124, 248, 248);
  ctx.strokeStyle = '#EED078';
  ctx.lineWidth = 14;
  ctx.strokeRect(-120, -120, 240, 240);
  ctx.lineWidth = 4;
  ctx.strokeRect(-102, -102, 204, 204);
  ctx.restore();

  // Chữ thư pháp đứng thẳng cân đối chính giữa
  ctx.fillStyle = '#F3CE68';
  ctx.shadowColor = 'rgba(42, 6, 4, 0.72)';
  ctx.shadowBlur = 8;
  ctx.font = '700 104px "Charmonman", "Charm", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 192, 198);
  ctx.shadowBlur = 0;
  return finalizeTexture(c);
}

export function createBannerWideTexture(text = 'Cung Chúc Tân Xuân') {
  const c = makeCanvas(1280, 280);
  const ctx = c.getContext('2d');

  // Nền đỏ son cổ điển
  const grad = ctx.createLinearGradient(0, 0, 0, 280);
  grad.addColorStop(0, '#8d1913');
  grad.addColorStop(0.5, '#A8241C');
  grad.addColorStop(1, '#7f150f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 280);

  // Viền kép nhũ vàng
  ctx.strokeStyle = '#EED078';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 1248, 248);
  ctx.lineWidth = 3.5;
  ctx.strokeRect(32, 32, 1216, 216);

  // Hoa văn triện 4 góc
  ctx.strokeStyle = '#EED078';
  ctx.lineWidth = 4;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  const m = 58;
  drawCornerMeander(ctx, 44, 44, m, 1, 1);
  drawCornerMeander(ctx, 1236, 44, m, -1, 1);
  drawCornerMeander(ctx, 44, 236, m, 1, -1);
  drawCornerMeander(ctx, 1236, 236, m, -1, -1);

  ctx.fillStyle = '#F3CE68';
  ctx.shadowColor = 'rgba(42, 6, 4, 0.58)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.font = '700 88px "Charmonman", "Charm", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 146);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  return finalizeTexture(c);
}

export function createGreetingLetterTexture() {
  const c = makeCanvas(768, 520);
  const ctx = c.getContext('2d');

  // Nền giấy dó cổ ấm
  const grad = ctx.createLinearGradient(0, 0, 0, 520);
  grad.addColorStop(0, '#fbf2dd');
  grad.addColorStop(1, '#edd8b0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 520);

  ctx.strokeStyle = '#b4241e';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, 724, 476);
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 696, 448);

  ctx.fillStyle = '#9b1c17';
  ctx.font = 'bold 56px "Dancing Script", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Lời Ngỏ Đầu Xuân', 384, 108);

  ctx.fillStyle = '#402617';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('“Thịt mỡ dưa hành câu đối đỏ,', 384, 188);
  ctx.fillText('Cây nêu tràng pháo bánh chưng xanh.”', 384, 232);

  ctx.fillStyle = '#5c3824';
  ctx.font = '25px Georgia, serif';
  ctx.fillText('Chúc bạn và gia đình một năm mới', 384, 306);
  ctx.fillText('An Khang · Thịnh Vượng · Vạn Sự Như Ý', 384, 348);

  ctx.fillStyle = '#a82420';
  ctx.font = 'bold 46px "Dancing Script", Georgia, serif';
  ctx.fillText('Tết Ấm No ♥', 384, 428);

  return finalizeTexture(c);
}

export function createRadioDialTexture() {
  const c = makeCanvas(256, 96);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, '#f9e39c');
  grad.addColorStop(1, '#d8b25a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = '#593314';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);

  ctx.fillStyle = '#3b210e';
  for (let x = 22; x < 236; x += 12) {
    const h = x % 24 === 0 ? 22 : 12;
    ctx.fillRect(x, 22, 2.5, h);
  }
  ctx.font = 'bold 16px monospace';
  ctx.fillText('88   94   100   108  FM', 24, 72);

  // Kim đỏ chỉ kênh nhạc xuân
  ctx.fillStyle = '#c8221b';
  ctx.fillRect(142, 12, 4, 52);
  return finalizeTexture(c);
}

export function createScrollLabelTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#e5cda2');
  grad.addColorStop(0.5, '#f8edd2');
  grad.addColorStop(1, '#e5cda2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#a82420';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 228);

  // Dải lụa đỏ thắt giữa mô phỏng
  ctx.fillStyle = 'rgba(176, 30, 24, 0.12)';
  ctx.fillRect(216, 0, 80, 256);

  ctx.fillStyle = '#8b1713';
  ctx.font = 'bold 46px "Dancing Script", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Tải Ảnh · Tạo Mẫu', 256, 128);
  return finalizeTexture(c);
}

export function createThankYouTextTexture({
  fill = '#ffe894',
  stroke = '#7c1814',
  lineWidth = 10,
} = {}) {
  const c = makeCanvas(1024, 340);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 340);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 104px "Dancing Script", Georgia, serif';
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.strokeText('Cảm ơn các bạn', 512, 118);
    ctx.strokeText('rất nhiều ♥', 512, 232);
  }
  ctx.fillStyle = fill;
  ctx.fillText('Cảm ơn các bạn', 512, 118);
  ctx.fillText('rất nhiều ♥', 512, 232);
  return finalizeTexture(c);
}

export function createPageArrowTexture(symbol = '→') {
  const c = makeCanvas(192, 192);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 192, 192);

  // Vòng tròn đỏ son viền vàng cổ điển
  const grad = ctx.createRadialGradient(96, 86, 12, 96, 96, 82);
  grad.addColorStop(0, '#c82b24');
  grad.addColorStop(1, '#7c1713');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(96, 96, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f2ce6d';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = '#fff5d4';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 96, 100);
  return finalizeTexture(c);
}
