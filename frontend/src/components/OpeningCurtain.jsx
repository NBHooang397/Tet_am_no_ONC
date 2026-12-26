import React, { useEffect, useRef, useState } from 'react';
import { playCurtainOpenSound } from '../utils/sound.js';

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

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Tạo sẵn tấm rèm nhung có nếp sóng mượt + vân vải dệt chéo + viền vàng trên offscreen canvas
function createVelvetPanelCanvas(isRight) {
  const w = 512;
  const h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  let seed = isRight ? 9001 : 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const folds = 7;
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    // Bóng đổ nhẹ từ yếm rèm trên đỉnh + đậm nhẹ ở chân rèm
    const vertShade = 0.72 + Math.sin(v * Math.PI) * 0.28 - (1 - Math.min(1, v * 5.2)) * 0.24;
    const weaveRow = y % 3 === 0 ? 5 : -2;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      // Sóng nhung cong mịn (cosine + harmonic phụ để giống vải thật, không bị sọc cứng)
      const phase = (isRight ? 1 - u : u) * folds * Math.PI * 2 + 0.35;
      const wave = 0.5 + 0.5 * Math.sin(phase + Math.sin(v * 3.1 + u * 2.2) * 0.14);
      const spec = Math.pow(wave, 3.2); // Ánh nhung bắt sáng mượt trên sống vải
      const depth = 0.38 + wave * 0.62;
      const grain = ((x + y) % 4 === 0 ? 6 : -3) + weaveRow + (rand() - 0.5) * 14;

      // Mép trong dày hơn nhẹ, phần giữa bán trong suốt thấy rõ sân Tết phía sau
      const seamBoost = Math.pow(isRight ? 1 - u : u, 4) * 28;
      const r = Math.min(255, Math.max(0, Math.round((86 + depth * 82 + spec * 36) * vertShade + grain * 0.8)));
      const g = Math.min(255, Math.max(0, Math.round((7 + depth * 18 + spec * 24) * vertShade + grain * 0.25)));
      const b = Math.min(255, Math.max(0, Math.round((10 + depth * 20 + spec * 20) * vertShade + grain * 0.25)));

      // Alpha mượt giữ độ mờ thấy bối cảnh 3D rõ đẹp
      const alpha = Math.min(238, Math.max(150, Math.round(162 + (1 - wave) * 52 + seamBoost)));
      const i = (y * w + x) * 4;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Dải viền chỉ vàng & tua rua tinh xảo dọc chân rèm
  const hemY = h - 20;
  const trimGrad = ctx.createLinearGradient(0, hemY - 6, 0, hemY + 2);
  trimGrad.addColorStop(0, '#a87216');
  trimGrad.addColorStop(0.5, '#ffe082');
  trimGrad.addColorStop(1, '#9c6614');
  ctx.fillStyle = trimGrad;
  ctx.fillRect(0, hemY - 5, w, 6);

  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = (x / 6) % 2 === 0 ? '#f6d470' : '#c68d22';
    ctx.fillRect(x, hemY + 1, 3.5, 19);
  }
  return c;
}

// Tạo sẵn yếm rèm bèo sóng sân khấu trên offscreen canvas
function createValanceCanvas() {
  const w = 1280;
  const h = 112;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const scallops = 8;
  const sw = w / scallops;
  const baseH = 74;

  // Bóng đổ mềm dưới yếm
  ctx.fillStyle = 'rgba(18, 2, 2, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i < scallops; i++) {
    const x0 = i * sw;
    ctx.quadraticCurveTo(x0 + sw * 0.5, baseH + 34, x0 + sw, baseH * 0.62);
  }
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();

  // Thân yếm nhung
  const grad = ctx.createLinearGradient(0, 0, 0, baseH + 18);
  grad.addColorStop(0, '#560808');
  grad.addColorStop(0.52, '#a31515');
  grad.addColorStop(1, '#680a0a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, baseH * 0.56);
  for (let i = scallops - 1; i >= 0; i--) {
    const x0 = i * sw;
    ctx.quadraticCurveTo(x0 + sw * 0.5, baseH + 22, x0, baseH * 0.56);
  }
  ctx.closePath();
  ctx.fill();

  // Nếp nhăn dọc tinh tế trên từng vòm yếm
  ctx.save();
  ctx.clip();
  for (let x = 0; x < w; x += 2) {
    const wave = Math.sin((x / sw) * Math.PI * 6);
    if (wave > 0) {
      ctx.fillStyle = `rgba(255, 195, 145, ${(wave * 0.06).toFixed(3)})`;
    } else {
      ctx.fillStyle = `rgba(20, 2, 2, ${(-wave * 0.14).toFixed(3)})`;
    }
    ctx.fillRect(x, 0, 2, h);
  }
  ctx.restore();

  // Viền chỉ vàng kim
  ctx.strokeStyle = '#f3cd66';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let i = 0; i < scallops; i++) {
    const x0 = i * sw;
    if (i === 0) ctx.moveTo(x0, baseH * 0.56);
    ctx.quadraticCurveTo(x0 + sw * 0.5, baseH + 22, x0 + sw, baseH * 0.56);
  }
  ctx.stroke();

  // Tua rua nhỏ ở mỗi đỉnh vòm
  for (let i = 1; i < scallops; i++) {
    const cx = i * sw;
    const cy = baseH * 0.56;
    ctx.fillStyle = '#f6d776';
    ctx.beginPath();
    ctx.arc(cx, cy + 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e7b949';
    ctx.lineWidth = 2;
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 1.4, cy + 9);
      ctx.lineTo(cx + s * 2.2, cy + 25);
      ctx.stroke();
    }
  }

  // Thanh treo đồng trên đỉnh sân khấu
  const barGrad = ctx.createLinearGradient(0, 0, 0, 11);
  barGrad.addColorStop(0, '#fae08a');
  barGrad.addColorStop(0.5, '#ba8420');
  barGrad.addColorStop(1, '#58380a');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, w, 10);
  return c;
}

export default function OpeningCurtain({
  currentSpread = 1,
  onGoSpread,
  cameraView = 'book',
  onChangeCamera,
  backendInfo,
  onOpenAiScroll,
  soundEnabled = false,
  onToggleSound,
  coverTheme = 'crimson',
  onCycleCover,
}) {
  const canvasRef = useRef(null);
  const bannerRef = useRef(null);
  const islandWrapRef = useRef(null);
  const leftPanelRef = useRef(null);
  const rightPanelRef = useRef(null);
  const valanceRef = useRef(null);
  const rafRef = useRef(0);
  const loopRunningRef = useRef(false);
  const startLoopRef = useRef(null);

  const stateRef = useRef({
    opened: false,
    openProgress: 0,
    cursorX: 0.5,
    cursorY: 0.45,
    targetX: 0.5,
    targetY: 0.45,
    inside: false,
    cursorVelX: 0,
    ropeSwing: 0,
    ropeVel: 0,
    tiltX: 0,
    tiltY: 0,
    time: 0,
  });

  const [opened, setOpened] = useState(false);
  const [islandExpanded, setIslandExpanded] = useState(false);

  const activeChapterLabel = CHAPTERS[currentSpread]?.label || 'Bìa Sách';

  // Đóng bảng Dynamic Island khi nhấn ra ngoài hoặc bấm phím Escape
  useEffect(() => {
    if (!islandExpanded) return;
    const onOutside = (e) => {
      if (islandWrapRef.current && !islandWrapRef.current.contains(e.target)) {
        setIslandExpanded(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setIslandExpanded(false);
    };
    window.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [islandExpanded]);

  const handleMove = (e) => {
    const st = stateRef.current;
    if (st.opened) return;
    const nx = e.clientX / Math.max(1, window.innerWidth);
    const ny = e.clientY / Math.max(1, window.innerHeight);
    st.cursorVelX = (nx - st.targetX) * 24;
    st.targetX = nx;
    st.targetY = ny;
    st.inside = true;
    startLoopRef.current?.();
  };

  const handleLeave = () => {
    stateRef.current.inside = false;
  };

  const handleOpen = () => {
    const st = stateRef.current;
    if (st.opened) return;
    playCurtainOpenSound();
    st.opened = true;
    st.ropeVel += 0.34;
    if (bannerRef.current) {
      bannerRef.current.style.transform = '';
    }
    setIslandExpanded(false);
    setOpened(true);
    startLoopRef.current?.();
  };

  const handleClose = () => {
    const st = stateRef.current;
    st.opened = false;
    st.ropeVel -= 0.24;
    setIslandExpanded(false);
    setOpened(false);
    startLoopRef.current?.();
  };

  const handleBannerClick = () => {
    if (!opened) {
      handleOpen();
    } else {
      setIslandExpanded((v) => !v);
    }
  };

  useEffect(() => {
    leftPanelRef.current = createVelvetPanelCanvas(false);
    rightPanelRef.current = createVelvetPanelCanvas(true);
    valanceRef.current = createValanceCanvas();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let lastTs = performance.now();
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!loopRunningRef.current && stateRef.current.openProgress < 0.999) {
        startLoop();
      }
    };

    const drawTassel = (x, y, angle, scale) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      ctx.strokeStyle = '#f3cc65';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#d9a132';
      ctx.beginPath();
      ctx.ellipse(0, 10 * scale, 7.5 * scale, 6.8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0b2';
      ctx.beginPath();
      ctx.ellipse(-2 * scale, 8 * scale, 2.8 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#a8221e';
      ctx.fillRect(-7 * scale, 15 * scale, 14 * scale, 3.6 * scale);

      ctx.strokeStyle = '#f3cf68';
      ctx.lineWidth = 2.2 * scale;
      for (let s = -4; s <= 4; s++) {
        const sx0 = s * 1.45 * scale;
        const sx1 = s * 2.55 * scale;
        ctx.beginPath();
        ctx.moveTo(sx0, 18.5 * scale);
        ctx.lineTo(sx1, 46 * scale);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawSide = (isRight, W, H, progress, panelImg, st) => {
      const eased = easeInOutCubic(progress);
      const sideSign = isRight ? -1 : 1;
      const halfW = W * 0.506;
      const outerX = isRight ? W + 10 : -10;
      const strips = 24;
      const srcStripH = panelImg.height / strips;
      const waistY = H * 0.55;

      const getEdgeX = (v) => {
        const baseInner = isRight ? W - halfW : halfW;
        const pinch = Math.exp(-Math.pow((v - 0.55) / 0.28, 2));
        const topPull = eased * halfW * 0.56;
        const waistPull = eased * halfW * 0.90;
        const bottomPull = eased * halfW * 0.64;

        let pull;
        if (v < 0.55) {
          pull = topPull + (waistPull - topPull) * Math.sin((v / 0.55) * Math.PI * 0.5);
        } else {
          pull = waistPull + (bottomPull - waistPull) * (1 - Math.cos(((v - 0.55) / 0.45) * Math.PI * 0.5));
        }

        const sway = Math.sin(st.time * 1.4 + v * 3.8 + (isRight ? 1.6 : 0)) * (2.2 + eased * 3.2);
        let push = 0;
        if (st.inside && progress < 0.35) {
          const dy = v - st.cursorY;
          const dx = baseInner / W - st.cursorX;
          const inf = Math.exp(-(dx * dx * 16 + dy * dy * 9));
          push = -sideSign * Math.sign(dx || -sideSign) * inf * 16;
        }
        return baseInner - sideSign * (pull - pinch * W * 0.012 * (1 - eased)) + sway + push;
      };

      // Blit 24 dải ngang từ tấm nhung đã dựng sẵn (GPU-accelerated, cực mượt)
      const destStripH = (H + 2) / strips;
      for (let i = 0; i < strips; i++) {
        const vMid = (i + 0.5) / strips;
        const innerX = getEdgeX(vMid);
        const drawW = Math.max(2, Math.abs(innerX - outerX));
        const drawX = isRight ? innerX : outerX;
        const wave = st.inside && progress < 0.4
          ? Math.sin((vMid - st.cursorY) * 8) * Math.exp(-Math.pow(vMid - st.cursorY, 2) * 8) * 5
          : 0;
        ctx.drawImage(
          panelImg,
          0,
          i * srcStripH,
          panelImg.width,
          srcStripH + 0.6,
          drawX + wave * sideSign,
          i * destStripH,
          drawW,
          destStripH + 1.2
        );
      }

      // Dây rút vàng bện xoắn ôm ngang eo rèm + 2 tua rua lớn đung đưa
      const tieOuterX = isRight ? W + 4 : -4;
      const tieOuterY = waistY - 12;
      const innerWaistX = getEdgeX(0.55);
      const knotX = innerWaistX - sideSign * 18 * (1 - eased * 0.45);
      const knotY = waistY + 8;

      ctx.strokeStyle = 'rgba(132, 86, 16, 0.58)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tieOuterX, tieOuterY - 5);
      ctx.quadraticCurveTo((tieOuterX + knotX) * 0.5, waistY - 24, knotX + sideSign * 10, knotY - 4);
      ctx.stroke();

      const cordGrad = ctx.createLinearGradient(tieOuterX, tieOuterY, knotX, knotY);
      cordGrad.addColorStop(0, '#be871e');
      cordGrad.addColorStop(0.5, '#fae08a');
      cordGrad.addColorStop(1, '#d39729');
      ctx.strokeStyle = cordGrad;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(tieOuterX, tieOuterY);
      ctx.quadraticCurveTo((tieOuterX + knotX) * 0.5, waistY + 30 - eased * 16, knotX, knotY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(122, 74, 12, 0.52)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(tieOuterX, tieOuterY);
      ctx.quadraticCurveTo((tieOuterX + knotX) * 0.5, waistY + 30 - eased * 16, knotX, knotY);
      ctx.stroke();
      ctx.setLineDash([]);

      const swing = st.ropeSwing * (isRight ? -1 : 1) + Math.sin(st.time * 1.9 + (isRight ? 1.2 : 0)) * 0.035;
      drawTassel(knotX, knotY + 4, swing, 1.0);
      drawTassel(knotX - sideSign * 12, knotY + 12, swing * 1.2, 0.82);
    };

    const drawFrame = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      st.time += dt;

      // Nội suy mũ mượt mà độc lập tốc độ khung hình
      const kCursor = 1 - Math.exp(-9 * dt);
      st.cursorX += (st.targetX - st.cursorX) * kCursor;
      st.cursorY += (st.targetY - st.cursorY) * kCursor;

      // Lò xo dây tua rua
      st.ropeVel += (-st.ropeSwing * 14 - st.ropeVel * 4.2 + st.cursorVelX * 0.14) * dt;
      st.ropeSwing += st.ropeVel * dt;
      st.cursorVelX *= Math.exp(-8 * dt);

      // Cập nhật độ nghiêng 3D trực tiếp lên DOM banner (không trigger React re-render)
      if (!st.opened && bannerRef.current) {
        const wantRx = st.inside ? -(st.targetY - 0.5) * 9 : 0;
        const wantRy = st.inside ? (st.targetX - 0.5) * 12 : 0;
        st.tiltX += (wantRx - st.tiltX) * kCursor;
        st.tiltY += (wantRy - st.tiltY) * kCursor;
        bannerRef.current.style.transform =
          `translate3d(-50%, -50%, 0) perspective(1000px) rotateX(${st.tiltX.toFixed(2)}deg) rotateY(${st.tiltY.toFixed(2)}deg)`;
      }

      // Tiến độ vén / đóng rèm
      const targetP = st.opened ? 1 : 0;
      const speed = st.opened ? 1.05 : 1.15;
      if (Math.abs(targetP - st.openProgress) > 0.001) {
        st.openProgress += Math.sign(targetP - st.openProgress) * Math.min(Math.abs(targetP - st.openProgress), dt * speed);
      } else {
        st.openProgress = targetP;
      }

      ctx.clearRect(0, 0, viewW, viewH);

      if (st.openProgress < 0.999) {
        ctx.fillStyle = `rgba(38, 4, 4, ${(0.16 * (1 - st.openProgress)).toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);

        drawSide(false, viewW, viewH, st.openProgress, leftPanelRef.current, st);
        drawSide(true, viewW, viewH, st.openProgress, rightPanelRef.current, st);

        const eased = easeInOutCubic(st.openProgress);
        const valH = Math.max(66, Math.min(104, viewW * 0.078));
        ctx.drawImage(valanceRef.current, 0, -eased * (valH + 18), viewW, valH);

        rafRef.current = requestAnimationFrame(drawFrame);
      } else {
        // Dừng hẳn vòng lặp rAF khi rèm đã mở xong để nhường 100% GPU cho cảnh 3D
        loopRunningRef.current = false;
      }
    };

    const startLoop = () => {
      if (loopRunningRef.current) return;
      loopRunningRef.current = true;
      lastTs = performance.now();
      rafRef.current = requestAnimationFrame(drawFrame);
    };
    startLoopRef.current = startLoop;

    resize();
    startLoop();
    window.addEventListener('resize', resize);

    return () => {
      loopRunningRef.current = false;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      startLoopRef.current = null;
    };
  }, []);

  return (
    <div className={`curtain-stage ${opened ? 'opened' : ''}`}>
      <canvas
        ref={canvasRef}
        className="curtain-canvas"
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={handleOpen}
      />

      <div ref={islandWrapRef} className="dynamic-island-anchor">
        <div
          ref={bannerRef}
          className={`curtain-banner ${opened ? 'docked-top' : 'center-hero'} ${opened && soundEnabled ? 'music-playing' : ''} ${opened && islandExpanded ? 'island-open' : ''}`}
          onMouseMove={handleMove}
          onClick={handleBannerClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleBannerClick();
            }
          }}
        >
          <div className="onc-hanging-strings" aria-hidden="true">
            <span />
            <span />
          </div>

          <div className={`onc-logo-frame ${opened && soundEnabled ? 'logo-pulse' : ''}`}>
            <img src="/logo-onc.jpg" alt="Logo CLB Ong Nghiên Cứu" className="onc-logo-img" />
          </div>

          <div className="onc-text-row">
            <span className="onc-3d-word xtn-full">
              {opened ? 'XTN' : 'Xuân Tình Nguyện'}
            </span>
            {opened && <span className="onc-sep">-</span>}
            <span className="onc-3d-word club-onc">
              {opened ? 'CLB ONC' : 'CLB Ong Nghiên Cứu'}
            </span>
          </div>

          {opened && (
            <div className={`island-extras ${soundEnabled ? 'show-wave' : ''}`}>
              <div className="island-eq-wave" aria-hidden="true">
                <span className="island-eq-bar b1" />
                <span className="island-eq-bar b2" />
                <span className="island-eq-bar b3" />
                <span className="island-eq-bar b4" />
                <span className="island-eq-bar b5" />
                <span className="island-eq-bar b6" />
              </div>
              <span className={`island-chevron ${islandExpanded ? 'open' : ''}`} aria-hidden="true">
                ▾
              </span>
            </div>
          )}

          {!opened && (
            <div className="curtain-cta">
              Di chuyển chuột để chạm rèm · <strong>Nhấn để vén màn khai xuân</strong>
            </div>
          )}
        </div>

        {/* Bảng cài đặt thả xuống theo kiểu Dynamic Island */}
        {opened && islandExpanded && (
          <div className="dynamic-island-panel" role="menu">
            <div className="settings-head">
              <span>Thiết lập &amp; Điều hướng</span>
              <span className="settings-ai-tag">
                <span className={`hud-dot ${backendInfo ? 'online' : ''}`} />{' '}
                {backendInfo ? 'Sẵn sàng' : 'Offline'}
              </span>
            </div>

            <div className="settings-nav-row">
              <button
                type="button"
                className="nav-btn"
                disabled={currentSpread === 0}
                onClick={() => onGoSpread?.(currentSpread - 1)}
              >
                ← Trước
              </button>
              <button
                type="button"
                className="nav-btn"
                disabled={currentSpread === 4}
                onClick={() => onGoSpread?.(currentSpread + 1)}
              >
                Sau →
              </button>
            </div>

            <div className="settings-section-label">Chương sách ({activeChapterLabel})</div>
            <div className="settings-list">
              {CHAPTERS.map((ch) => (
                <button
                  key={ch.spread}
                  type="button"
                  className={`toc-item ${currentSpread === ch.spread ? 'active' : ''}`}
                  onClick={() => {
                    onGoSpread?.(ch.spread);
                    setIslandExpanded(false);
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
                    onChangeCamera?.(cv.id);
                    setIslandExpanded(false);
                  }}
                >
                  {cv.label}
                </button>
              ))}
            </div>

            <div className="settings-actions island-actions-4">
              <button
                type="button"
                className="settings-chip"
                onClick={() => {
                  onOpenAiScroll?.();
                  setIslandExpanded(false);
                }}
              >
                📜 Tải ảnh
              </button>
              <button
                type="button"
                className={`settings-chip ${soundEnabled ? 'active' : ''}`}
                onClick={() => onToggleSound?.()}
              >
                {soundEnabled ? '🔊 Tắt nhạc' : '🔇 Bật nhạc'}
              </button>
              <button
                type="button"
                className="settings-chip"
                onClick={() => onCycleCover?.()}
              >
                🎨 Bìa ({coverTheme})
              </button>
              <button
                type="button"
                className="settings-chip"
                onClick={handleClose}
              >
                🎭 Kéo rèm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
