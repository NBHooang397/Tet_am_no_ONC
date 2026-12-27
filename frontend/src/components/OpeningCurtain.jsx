import React, { useEffect, useRef, useState } from 'react';
import { playPageFlipSound } from '../utils/sound.js';

const CHAPTERS = [
  { spread: 0, label: 'Bìa Sách · Tết Ấm No' },
  { spread: 1, label: 'Trang 1–2 · Nhà Tết Pop-Up 3D' },
  { spread: 2, label: 'Trang 3–4 · Tải Ảnh & Khung Hạt' },
  { spread: 3, label: 'Trang 5–6 · Khay Màu & Bản Hoàn Chỉnh' },
  { spread: 4, label: 'Trang Cuối · Lời Cảm Ơn 3D' },
];

const CAMERA_VIEWS = [
  { id: 'book', label: 'Sách 3D' },
  { id: 'yard', label: 'Toàn cảnh sân Tết' },
  { id: 'kitchen', label: 'Bếp nấu bánh chưng' },
  { id: 'wall', label: 'Tường mành tre và câu đối' },
];

const FIREWORKS = [
  { id: 'fw1', left: '17%', top: '12%', size: 92, color: '#E8B44C', delay: '0s' },
  { id: 'fw2', left: '25%', top: '28%', size: 108, color: '#E57335', delay: '0.7s' },
  { id: 'fw3', left: '78%', top: '13%', size: 112, color: '#E57335', delay: '1.4s' },
  { id: 'fw4', left: '84%', top: '31%', size: 90, color: '#E8B44C', delay: '2.1s' },
];

const PETALS = [
  { left: '6%', size: 18, color: '#F497B0', dur: '8.2s', delay: '0s', drift: '90px' },
  { left: '14%', size: 14, color: '#F6CA4D', dur: '9.4s', delay: '1.4s', drift: '70px' },
  { left: '23%', size: 16, color: '#F497B0', dur: '7.6s', delay: '3.1s', drift: '110px' },
  { left: '34%', size: 13, color: '#F6CA4D', dur: '10.2s', delay: '0.6s', drift: '65px' },
  { left: '46%', size: 17, color: '#F497B0', dur: '8.8s', delay: '2.3s', drift: '95px' },
  { left: '58%', size: 15, color: '#F6CA4D', dur: '7.4s', delay: '4.2s', drift: '-80px' },
  { left: '72%', size: 19, color: '#F497B0', dur: '9.8s', delay: '1.0s', drift: '-100px' },
  { left: '88%', size: 15, color: '#F6CA4D', dur: '8.5s', delay: '2.9s', drift: '-75px' },
  // 8 bông phụ — tự ẩn trên điện thoại để còn đúng 8 bông
  { left: '11%', size: 13, color: '#F6CA4D', dur: '10.6s', delay: '5.0s', drift: '85px', mobileHide: true },
  { left: '28%', size: 19, color: '#F497B0', dur: '7.8s', delay: '6.1s', drift: '60px', mobileHide: true },
  { left: '41%', size: 14, color: '#F6CA4D', dur: '9.1s', delay: '4.7s', drift: '105px', mobileHide: true },
  { left: '52%', size: 16, color: '#F497B0', dur: '10.9s', delay: '0.3s', drift: '-70px', mobileHide: true },
  { left: '64%', size: 13, color: '#F6CA4D', dur: '8.0s', delay: '5.6s', drift: '-90px', mobileHide: true },
  { left: '76%', size: 17, color: '#F497B0', dur: '9.6s', delay: '3.7s', drift: '-65px', mobileHide: true },
  { left: '83%', size: 14, color: '#F6CA4D', dur: '7.2s', delay: '1.9s', drift: '-110px', mobileHide: true },
  { left: '93%', size: 16, color: '#F497B0', dur: '10.4s', delay: '6.8s', drift: '-85px', mobileHide: true },
];

function FireworkBurstSvg({ color }) {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      {rays.map((deg) => (
        <g key={deg} transform={`rotate(${deg} 60 60)`}>
          <line x1="60" y1="36" x2="60" y2="18" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="60" y1="12" x2="60" y2="6" stroke={color} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
          <circle cx="60" cy="44" r="2.2" fill="#F6E7C1" />
        </g>
      ))}
    </svg>
  );
}

function FirecrackerStringSvg({ side }) {
  const items = Array.from({ length: 9 }, (_, i) => i);
  return (
    <div className={`tet-cracker ${side}`} aria-hidden="true">
      <svg viewBox="0 0 64 250" width="100%" height="100%">
        <line x1="32" y1="0" x2="32" y2="215" stroke="#E8B44C" strokeWidth="3" />
        {items.map((i) => {
          const y = 16 + i * 21;
          const leftSide = i % 2 === 0;
          return (
            <g
              key={i}
              transform={`translate(32 ${y}) rotate(${leftSide ? -32 : 32})`}
            >
              <rect
                x={leftSide ? -24 : 2}
                y="-6"
                width="22"
                height="12"
                rx="2"
                fill="#C42B22"
                stroke="#3A100C"
                strokeWidth="1.5"
              />
              <rect
                x={leftSide ? -24 : 18}
                y="-6"
                width="5"
                height="12"
                fill="#E8B44C"
              />
            </g>
          );
        })}
      </svg>
      <div className={`tet-cracker-spark ${side}`}>
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 30} 50 50)`}>
              <line
                x1="50"
                y1="50"
                x2="50"
                y2={i % 2 === 0 ? '8' : '22'}
                stroke={i % 2 === 0 ? '#F6E7C1' : '#E8B44C'}
                strokeWidth={i % 2 === 0 ? '4' : '3'}
                strokeLinecap="round"
              />
              <circle cx="50" cy="4" r="3" fill="#B3261E" />
            </g>
          ))}
          <circle cx="50" cy="50" r="10" fill="#E8B44C" />
          <circle cx="50" cy="50" r="5" fill="#F6E7C1" />
        </svg>
      </div>
    </div>
  );
}

function BlossomSvg({ color, size }) {
  const center = color === '#F497B0' ? '#E8B44C' : '#B3261E';
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx="18"
          cy="9"
          r="6.2"
          fill={color}
          transform={`rotate(${deg} 18 18)`}
        />
      ))}
      <circle cx="18" cy="18" r="4" fill={center} />
    </svg>
  );
}

function GoldCoinsSvg() {
  return (
    <g>
      {[0, 26, 52, 78, 104].map((x, idx) => (
        <g key={idx} transform={`translate(${x}, ${idx % 2 === 0 ? 4 : 0})`}>
          <circle cx="16" cy="16" r="14" fill="#E8B44C" stroke="#8C5B12" strokeWidth="2" />
          <circle cx="16" cy="16" r="10.5" fill="#D59A31" />
          <rect x="11" y="11" width="10" height="10" fill="#3A100C" rx="1" />
        </g>
      ))}
    </g>
  );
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
  const islandWrapRef = useRef(null);
  const [entered, setEntered] = useState(false);
  const [torn, setTorn] = useState(false);
  const [islandExpanded, setIslandExpanded] = useState(false);

  const activeChapterLabel = CHAPTERS[currentSpread]?.label || 'Bìa Sách';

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

  const handleTear = () => {
    playPageFlipSound();
    setTorn(true);
  };

  const handleRehang = () => {
    playPageFlipSound();
    setTorn(false);
  };

  const handleEnterBook = () => {
    playPageFlipSound();
    setIslandExpanded(false);
    setEntered(true);
  };

  const handleReopenCalendar = () => {
    setIslandExpanded(false);
    setEntered(false);
  };

  if (entered) {
    return (
      <div className="curtain-stage opened">
        <div ref={islandWrapRef} className="dynamic-island-anchor">
          <div
            className={`curtain-banner docked-top ${soundEnabled ? 'music-playing' : ''} ${islandExpanded ? 'island-open' : ''}`}
            onClick={() => setIslandExpanded((v) => !v)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIslandExpanded((v) => !v);
              }
            }}
          >
            <div className={`onc-logo-frame ${soundEnabled ? 'logo-pulse' : ''}`}>
              <img src="/logo-onc.jpg" alt="Logo CLB Ong Nghiên Cứu" className="onc-logo-img" />
            </div>

            <div className="onc-text-row">
              <span className="onc-3d-word xtn-full">XTN</span>
              <span className="onc-sep">-</span>
              <span className="onc-3d-word club-onc">CLB ONC</span>
            </div>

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
          </div>

          {islandExpanded && (
            <div className="dynamic-island-panel" role="menu">
              <div className="settings-head">
                <span>Thiết lập và Điều hướng</span>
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
                  Tải ảnh
                </button>
                <button
                  type="button"
                  className={`settings-chip ${soundEnabled ? 'active' : ''}`}
                  onClick={() => onToggleSound?.()}
                >
                  {soundEnabled ? 'Tắt nhạc' : 'Bật nhạc'}
                </button>
                <button type="button" className="settings-chip" onClick={() => onCycleCover?.()}>
                  Bìa ({coverTheme})
                </button>
                <button type="button" className="settings-chip" onClick={handleReopenCalendar}>
                  Mở lịch Tết
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="tet-opening-overlay" role="dialog" aria-label="Màn mở đầu Xuân Tình Nguyện">
      <div className="tet-stage">
        {/* LỚP 1: Nền nâu sơn mài & hai dải rèm nhung đỏ có nếp đứng yên */}
        <div className="tet-curtain left" aria-hidden="true" />
        <div className="tet-curtain right" aria-hidden="true" />

        {/* LỚP 2: 4 chùm pháo hoa vàng & cam nửa trên */}
        <div className="tet-layer-fireworks" aria-hidden="true">
          {FIREWORKS.map((fw) => (
            <div
              key={fw.id}
              className="tet-firework"
              style={{
                left: fw.left,
                top: fw.top,
                width: fw.size,
                height: fw.size,
                animationDelay: fw.delay,
              }}
            >
              <FireworkBurstSvg color={fw.color} />
            </div>
          ))}
        </div>

        {/* LỚP 3: Hai câu đối đỏ viền vàng đung đưa ±1.5deg mỗi 5s */}
        <div className="tet-couplet left" aria-hidden="true">
          <div className="tet-couplet-bar" />
          <div className="tet-couplet-words">
            <span>Xuân</span>
            <span>đến</span>
            <span>trao</span>
            <span>tình</span>
          </div>
          <div className="tet-couplet-bar" />
        </div>

        <div className="tet-couplet right" aria-hidden="true">
          <div className="tet-couplet-bar" />
          <div className="tet-couplet-words">
            <span>Ong</span>
            <span>về</span>
            <span>góp</span>
            <span>mật</span>
          </div>
          <div className="tet-couplet-bar" />
        </div>

        {/* LỚP 4: Quyển lịch bloc dày, gáy đỏ, hai móc đồng */}
        <div className="tet-bloc-wrap">
          <div className="tet-bloc-hooks" aria-hidden="true">
            <span className="tet-hook" />
            <span className="tet-hook" />
          </div>

          <div className="tet-bloc-stack">
            <div className="tet-bloc-spine" aria-hidden="true" />
            <div className="tet-bloc-edge edge-1" aria-hidden="true" />
            <div className="tet-bloc-edge edge-2" aria-hidden="true" />

            {/* Tờ lót bên dưới — hiện ra sau khi xé tờ lịch trên */}
            <div className="tet-cal-sheet under-sheet">
              <div className="tet-cal-top-meta">Mùng Một Tết · Đinh Mùi 2027</div>
              <div className="tet-cal-divider" />
              <div className="tet-under-content">
                <div className="tet-under-seal">Xuân 2027</div>
                <h2 className="tet-under-title">Chúc mừng năm mới</h2>
                <p className="tet-under-wish">Vạn sự như ý</p>
                <p className="tet-under-sub">
                  An khang thịnh vượng, bình an sum vầy cùng gia đình và CLB Ong Nghiên Cứu.
                </p>
                <button type="button" className="tet-enter-btn" onClick={handleEnterBook}>
                  Vào sổ tay Tết
                </button>
              </div>
            </div>

            {/* Tờ lịch trên — đứng yên để dễ đọc, xoay 24deg rơi xuống khi xé */}
            <div className={`tet-cal-sheet top-sheet ${torn ? 'is-torn' : ''}`}>
              <div className="tet-cal-top-meta">Tháng Giêng · Đinh Mùi 2027</div>
              <div className="tet-cal-divider" />

              <div className="tet-cal-date-row">
                <div className="tet-cal-day-num">1</div>
                <div className="tet-cal-date-text">
                  <strong>Mùng Một Tết</strong>
                  <span>Thứ Bảy, 6/2/2027</span>
                </div>
                <div className="tet-cal-lucky-box">
                  <span>Giờ đẹp</span>
                  <strong>Khai xuân</strong>
                </div>
              </div>

              <h1 className="tet-cal-main-title">XUÂN TÌNH NGUYỆN</h1>
              <div className="tet-cal-club-title">CLB ONG NGHIÊN CỨU</div>

              {/* Tranh gia đình sum vầy 5 người quanh mâm cơm + mặt trăng sáng mờ */}
              <div className="tet-family-frame" aria-hidden="true">
                <svg viewBox="0 0 420 200" width="100%" height="100%">
                  <rect width="420" height="200" fill="#A8241C" />
                  <circle className="tet-moon" cx="210" cy="54" r="34" fill="#E8B44C" />

                  {/* 5 thành viên quanh mâm cơm */}
                  <g className="tet-member m1">
                    <path d="M48 184 C48 134, 96 134, 96 184 Z" fill="#3A100C" />
                    <circle cx="72" cy="108" r="21" fill="#F2D0B1" />
                    <path d="M64 110 Q72 117 80 110" stroke="#3A100C" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  </g>

                  <g className="tet-member m2">
                    <path d="M114 184 C114 142, 158 142, 158 184 Z" fill="#E57335" />
                    <circle cx="136" cy="118" r="19" fill="#F2D0B1" />
                    <path d="M129 120 Q136 126 143 120" stroke="#3A100C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  </g>

                  <g className="tet-member m3">
                    <path d="M188 184 C188 152, 232 152, 232 184 Z" fill="#E8B44C" />
                    <circle cx="210" cy="134" r="16" fill="#F2D0B1" />
                    <path d="M204 136 Q210 141 216 136" stroke="#3A100C" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  </g>

                  <g className="tet-member m4">
                    <path d="M262 184 C262 142, 306 142, 306 184 Z" fill="#2A6E59" />
                    <circle cx="284" cy="118" r="19" fill="#F2D0B1" />
                    <path d="M277 120 Q284 126 291 120" stroke="#3A100C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  </g>

                  <g className="tet-member m5">
                    <path d="M324 184 C324 134, 372 134, 372 184 Z" fill="#3A100C" />
                    <circle cx="348" cy="108" r="21" fill="#F2D0B1" />
                    <path d="M340 110 Q348 117 356 110" stroke="#3A100C" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  </g>

                  {/* Mâm cơm sum họp */}
                  <ellipse cx="210" cy="176" rx="132" ry="20" fill="#7C5123" stroke="#5A3614" strokeWidth="2" />
                  <circle cx="136" cy="174" r="12" fill="#F6E7C1" />
                  <circle cx="184" cy="174" r="12" fill="#3E7C4B" />
                  <circle cx="236" cy="174" r="12" fill="#E8B44C" />
                  <circle cx="284" cy="174" r="12" fill="#F6E7C1" />
                </svg>
              </div>

              <p className="tet-cal-poem">
                Ngày đầu năm, cả nhà sum họp,
                <br />
                cùng trao nhau lời chúc lành
              </p>
            </div>
          </div>

          {/* Nút hành động dưới chân quyển lịch */}
          <div className="tet-action-bar">
            {!torn ? (
              <button type="button" className="tet-tear-btn" onClick={handleTear}>
                Xé lịch, khai xuân
              </button>
            ) : (
              <div className="tet-after-actions">
                <button type="button" className="tet-tear-btn secondary" onClick={handleRehang}>
                  Treo lại tờ lịch
                </button>
                <button type="button" className="tet-tear-btn" onClick={handleEnterBook}>
                  Vào sổ tay Tết
                </button>
              </div>
            )}
          </div>
        </div>

        {/* LỚP 5: Hai dây pháo đỏ treo sát rèm + Hai cụm góc trái/phải */}
        <FirecrackerStringSvg side="left" />
        <FirecrackerStringSvg side="right" />

        {/* Góc trái: cành đào, bao lì xì, bánh chưng chồng 3, bánh tét, đồng tiền */}
        <div className="tet-corner left" aria-hidden="true">
          <svg viewBox="0 0 360 280" width="100%" height="100%">
            <g className="tet-branch-left">
              <path d="M52 210 Q100 130 164 46" stroke="#4D2618" strokeWidth="8" fill="none" strokeLinecap="round" />
              <path d="M104 146 Q152 126 196 108" stroke="#4D2618" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              <path d="M126 102 Q108 66 84 44" stroke="#4D2618" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              {[
                [158, 52, 16],
                [118, 92, 18],
                [90, 50, 13],
                [188, 108, 16],
                [150, 130, 13],
              ].map(([cx, cy, r], i) => (
                <g key={i} transform={`translate(${cx} ${cy})`}>
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <circle key={deg} cx="0" cy={-r * 0.52} r={r * 0.42} fill="#F497B0" transform={`rotate(${deg})`} />
                  ))}
                  <circle cx="0" cy="0" r={r * 0.28} fill="#E8B44C" />
                </g>
              ))}
            </g>

            {/* Bao lì xì đỏ */}
            <g transform="translate(22 152) rotate(-18)">
              <rect width="48" height="72" rx="4" fill="#B3261E" stroke="#E8B44C" strokeWidth="2.5" />
              <circle cx="24" cy="30" r="10" fill="#E8B44C" />
            </g>

            {/* Bánh chưng chồng ba */}
            <g transform="translate(24 196)">
              <rect x="0" y="0" width="84" height="70" rx="5" fill="#2E6B38" stroke="#1E4B26" strokeWidth="2.5" />
              <line x1="28" y1="0" x2="28" y2="70" stroke="#F6E7C1" strokeWidth="3" />
              <line x1="56" y1="0" x2="56" y2="70" stroke="#F6E7C1" strokeWidth="3" />
              <line x1="0" y1="35" x2="84" y2="35" stroke="#F6E7C1" strokeWidth="3" />
            </g>
            <g transform="translate(106 202) rotate(-12)">
              <rect x="0" y="0" width="80" height="66" rx="5" fill="#397D44" stroke="#1E4B26" strokeWidth="2.5" />
              <line x1="40" y1="0" x2="40" y2="66" stroke="#F6E7C1" strokeWidth="3" />
              <line x1="0" y1="33" x2="80" y2="33" stroke="#F6E7C1" strokeWidth="3" />
            </g>
            <g transform="translate(60 142) rotate(-4)">
              <rect x="0" y="0" width="84" height="72" rx="5" fill="#31703B" stroke="#1E4B26" strokeWidth="2.5" />
              <line x1="28" y1="0" x2="28" y2="72" stroke="#F6E7C1" strokeWidth="3" />
              <line x1="56" y1="0" x2="56" y2="72" stroke="#F6E7C1" strokeWidth="3" />
              <line x1="0" y1="36" x2="84" y2="36" stroke="#F6E7C1" strokeWidth="3" />
            </g>

            {/* Bánh tét nằm ngang */}
            <g transform="translate(162 224) rotate(-8)">
              <rect x="0" y="0" width="150" height="44" rx="22" fill="#33733D" stroke="#1E4B26" strokeWidth="2.5" />
              <line x1="36" y1="0" x2="36" y2="44" stroke="#F6E7C1" strokeWidth="4" />
              <line x1="75" y1="0" x2="75" y2="44" stroke="#F6E7C1" strokeWidth="4" />
              <line x1="114" y1="0" x2="114" y2="44" stroke="#F6E7C1" strokeWidth="4" />
            </g>

            {/* 5 đồng tiền vàng */}
            <g transform="translate(14 244)">
              <GoldCoinsSvg />
            </g>
          </svg>
        </div>

        {/* Góc phải: cành mai, dưa hấu chữ Phúc, mâm ngũ quả, lì xì, đồng tiền */}
        <div className="tet-corner right" aria-hidden="true">
          <svg viewBox="0 0 360 280" width="100%" height="100%">
            <g className="tet-branch-right">
              <path d="M298 206 Q266 130 226 42" stroke="#4D2618" strokeWidth="8" fill="none" strokeLinecap="round" />
              <path d="M262 142 Q212 126 170 112" stroke="#4D2618" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              <path d="M250 98 Q282 74 306 58" stroke="#4D2618" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              {[
                [230, 44, 17],
                [278, 92, 16],
                [176, 114, 18],
                [222, 128, 13],
                [298, 62, 14],
              ].map(([cx, cy, r], i) => (
                <g key={i} transform={`translate(${cx} ${cy})`}>
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <circle key={deg} cx="0" cy={-r * 0.52} r={r * 0.42} fill="#F4C948" transform={`rotate(${deg})`} />
                  ))}
                  <circle cx="0" cy="0" r={r * 0.28} fill="#B3261E" />
                </g>
              ))}
            </g>

            {/* Dưa hấu chữ Phúc */}
            <g transform="translate(262 198)">
              <circle cx="0" cy="0" r="68" fill="#235C2B" stroke="#183F1D" strokeWidth="3" />
              <ellipse cx="0" cy="0" rx="44" ry="66" fill="#2E7537" />
              <ellipse cx="0" cy="0" rx="22" ry="66" fill="#235C2B" />
              <rect x="-32" y="-16" width="64" height="32" rx="4" fill="#B3261E" opacity="0.95" />
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fill="#E8B44C"
                fontFamily="Phudu, sans-serif"
                fontWeight="800"
                fontSize="20"
              >
                PHÚC
              </text>
            </g>

            {/* Mâm ngũ quả */}
            <g transform="translate(110 170)">
              <circle cx="-36" cy="2" r="24" fill="#E88424" stroke="#3A100C" strokeWidth="2" />
              <circle cx="4" cy="-22" r="28" fill="#C4B636" stroke="#3A100C" strokeWidth="2" />
              <circle cx="42" cy="0" r="24" fill="#B3261E" stroke="#3A100C" strokeWidth="2" />
              <circle cx="2" cy="12" r="27" fill="#E8B44C" stroke="#3A100C" strokeWidth="2" />
              <polygon points="-86,28 86,28 66,94 -66,94" fill="#9C6A2E" stroke="#3A100C" strokeWidth="2.5" />
            </g>

            {/* Bao lì xì đỏ */}
            <g transform="translate(154 196) rotate(14)">
              <rect width="48" height="72" rx="4" fill="#B3261E" stroke="#E8B44C" strokeWidth="2.5" />
              <circle cx="24" cy="30" r="10" fill="#E8B44C" />
            </g>

            {/* 5 đồng tiền vàng */}
            <g transform="translate(36 244)">
              <GoldCoinsSvg />
            </g>
          </svg>
        </div>

        {/* LỚP 6: 16 bông đào hồng & mai vàng 5 cánh rơi chéo xoay liên tục */}
        <div className="tet-layer-petals" aria-hidden="true">
          {PETALS.map((p, i) => (
            <div
              key={i}
              className={`tet-petal ${p.mobileHide ? 'petal-mobile-hide' : ''}`}
              style={{
                left: p.left,
                animationDuration: p.dur,
                animationDelay: p.delay,
                '--drift': p.drift,
              }}
            >
              <BlossomSvg color={p.color} size={p.size} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
