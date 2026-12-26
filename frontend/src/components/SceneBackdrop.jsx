import React, { useMemo } from 'react';

export default function SceneBackdrop() {
  const sparks = useMemo(() => {
    return Array.from({ length: 20 }, (_, i) => {
      const sz = 4 + ((i * 7) % 8);
      return {
        id: i,
        size: sz,
        left: `${(i * 19 + 5) % 98}%`,
        top: `${26 + ((i * 13) % 70)}%`,
        dur: `${9 + (i % 7) * 1.4}s`,
        dx: `${((i % 5) - 2) * 14}px`,
        delay: `${-(i * 0.9)}s`,
      };
    });
  }, []);

  return (
    <>
      <div className="scene-bg" />
      <div className="desk-mat" />
      <div className="sunlight-overlay" />

      <div className="fireflies" aria-hidden="true">
        {sparks.map((s) => (
          <div
            key={s.id}
            className="spark"
            style={{
              width: `${s.size}px`,
              height: `${s.size}px`,
              left: s.left,
              top: s.top,
              '--dur': s.dur,
              '--dx': s.dx,
              animationDelay: s.delay,
            }}
          />
        ))}
      </div>

      <div className="couplet left" aria-label="Câu đối trái">
        <div className="couplet-text">TÂN NIÊN HẠNH PHÚC</div>
        <div className="couplet-tassel" />
      </div>
      <div className="couplet right" aria-label="Câu đối phải">
        <div className="couplet-text">XUÂN Ý AN KHANG</div>
        <div className="couplet-tassel" />
      </div>

      {/* Cành hoa mai vàng góc trên trái */}
      <svg className="corner-branch branch-tl" viewBox="0 0 260 190" fill="none" aria-hidden="true">
        <path d="M-10 15 Q75 35 128 85 T225 112" stroke="#4a2b18" strokeWidth="7" strokeLinecap="round" />
        <path d="M68 48 Q115 20 170 28" stroke="#4a2b18" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M122 82 Q98 125 65 152" stroke="#4a2b18" strokeWidth="4" strokeLinecap="round" />
        {[
          { x: 128, y: 85, s: 1, c: '#f7c948' },
          { x: 172, y: 30, s: 0.85, c: '#ffd863' },
          { x: 215, y: 108, s: 0.75, c: '#f7c948' },
          { x: 72, y: 146, s: 0.7, c: '#ffd863' },
        ].map((f, idx) => (
          <g key={idx} transform={`translate(${f.x},${f.y}) scale(${f.s})`}>
            <circle cx="0" cy="-10" r="8" fill={f.c} />
            <circle cx="10" cy="-3" r="8" fill={f.c} />
            <circle cx="6" cy="9" r="8" fill={f.c} />
            <circle cx="-6" cy="9" r="8" fill={f.c} />
            <circle cx="-10" cy="-3" r="8" fill={f.c} />
            <circle cx="0" cy="0" r="4" fill="#c95b12" />
          </g>
        ))}
      </svg>

      {/* Cành hoa đào hồng góc trên phải */}
      <svg className="corner-branch branch-tr" viewBox="0 0 260 190" fill="none" aria-hidden="true">
        <path d="M270 15 Q185 38 132 88 T36 116" stroke="#4a2b18" strokeWidth="7" strokeLinecap="round" />
        <path d="M192 50 Q145 20 88 30" stroke="#4a2b18" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M138 84 Q162 128 196 154" stroke="#4a2b18" strokeWidth="4" strokeLinecap="round" />
        {[
          { x: 132, y: 88, s: 1, c: '#f497a9' },
          { x: 88, y: 32, s: 0.85, c: '#fab3c1' },
          { x: 46, y: 112, s: 0.75, c: '#f497a9' },
          { x: 188, y: 148, s: 0.72, c: '#fab3c1' },
        ].map((f, idx) => (
          <g key={idx} transform={`translate(${f.x},${f.y}) scale(${f.s})`}>
            <circle cx="0" cy="-10" r="8" fill={f.c} />
            <circle cx="10" cy="-3" r="8" fill={f.c} />
            <circle cx="6" cy="9" r="8" fill={f.c} />
            <circle cx="-6" cy="9" r="8" fill={f.c} />
            <circle cx="-10" cy="-3" r="8" fill={f.c} />
            <circle cx="0" cy="0" r="4" fill="#a82420" />
          </g>
        ))}
      </svg>
    </>
  );
}
