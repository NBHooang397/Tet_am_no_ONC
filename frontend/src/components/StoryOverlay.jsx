import React from 'react';
import { TET_STORIES } from '../data/tetStories.js';

function StoryIllustration({ type }) {
  return (
    <div className="story-illus-box">
      <svg viewBox="0 0 180 120" className="story-svg" aria-hidden="true">
        {type === 'banhchung' && (
          <g>
            <rect x="0" y="96" width="180" height="24" fill="#d9c094" />
            <ellipse cx="90" cy="95" rx="48" ry="10" fill="#5e311a" />
            <path className="svg-flicker" d="M68 94 Q78 66 90 82 Q102 62 112 94 Z" fill="#ff7824" />
            <path className="svg-flicker-fast" d="M78 94 Q90 72 102 94 Z" fill="#ffe066" />
            <rect x="58" y="48" width="64" height="36" rx="6" fill="#46423d" />
            <rect x="54" y="44" width="72" height="8" rx="4" fill="#635d56" />
            <path className="svg-steam" d="M72 40 Q66 26 76 14" stroke="#fff4d8" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path className="svg-steam delay1" d="M90 38 Q98 24 88 12" stroke="#fff4d8" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path className="svg-steam delay2" d="M108 40 Q114 26 104 14" stroke="#fff4d8" strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="130" y="72" width="28" height="22" rx="3" fill="#2f7039" />
            <line x1="144" y1="72" x2="144" y2="94" stroke="#f2dca0" strokeWidth="2.5" />
            <line x1="130" y1="83" x2="158" y2="83" stroke="#f2dca0" strokeWidth="2.5" />
          </g>
        )}
        {type === 'cayneu' && (
          <g className="svg-sway" style={{ transformOrigin: '90px 115px' }}>
            <line x1="90" y1="115" x2="90" y2="14" stroke="#c89e52" strokeWidth="5" strokeLinecap="round" />
            <line x1="90" y1="24" x2="132" y2="28" stroke="#5c3318" strokeWidth="3" />
            <circle cx="128" cy="40" r="10" fill="#c9241e" stroke="#f3cf72" strokeWidth="2" />
            <path d="M90 32 L114 48 L92 64 Z" fill="#d12620" />
            <line x1="128" y1="50" x2="128" y2="62" stroke="#f3cf72" strokeWidth="2" />
          </g>
        )}
        {(type === 'peach' || type === 'kumquat' || type === 'haystack') && (
          <g>
            <path d="M40 106 Q86 70 132 32" stroke="#5a341f" strokeWidth="5" fill="none" strokeLinecap="round" />
            {type === 'haystack' ? (
              <g>
                <polygon points="40,104 90,26 140,104" fill="#d9b252" />
                <polygon points="50,104 90,42 130,104" fill="#e6c46a" />
                <line x1="90" y1="16" x2="90" y2="30" stroke="#6c4020" strokeWidth="4" />
              </g>
            ) : type === 'kumquat' ? (
              <g className="svg-bob">
                <circle cx="90" cy="60" r="32" fill="#2f6b35" />
                <circle cx="76" cy="52" r="7" fill="#f28c1e" />
                <circle cx="102" cy="46" r="7" fill="#f28c1e" />
                <circle cx="96" cy="70" r="7" fill="#f28c1e" />
                <circle cx="74" cy="72" r="6" fill="#f28c1e" />
                <rect x="70" y="90" width="40" height="22" rx="4" fill="#9c4e32" />
              </g>
            ) : (
              <g>
                <circle cx="88" cy="56" r="14" fill="#f79bb2" />
                <circle cx="118" cy="36" r="12" fill="#fcb8ca" />
                <circle cx="64" cy="74" r="11" fill="#f48aa4" />
                <circle className="svg-fall" cx="76" cy="24" r="5" fill="#f7a0b6" />
                <circle className="svg-fall delay1" cx="128" cy="18" r="4" fill="#fcb8ca" />
                <circle className="svg-fall delay2" cx="102" cy="14" r="5" fill="#f48aa4" />
              </g>
            )}
          </g>
        )}
        {(type === 'dog' || type === 'cat' || type === 'chicken') && (
          <g className="svg-bob">
            {type === 'dog' && (
              <g>
                <ellipse cx="90" cy="76" rx="42" ry="22" fill="#d9a04b" />
                <circle cx="62" cy="62" r="18" fill="#e2ab57" />
                <ellipse cx="50" cy="56" rx="6" ry="12" fill="#a86d28" />
                <circle cx="56" cy="58" r="3" fill="#2c1b10" />
                <circle cx="48" cy="66" r="3.5" fill="#2c1b10" />
                <path className="svg-wag" style={{ transformOrigin: '128px 72px' }} d="M128 72 Q148 56 142 42" stroke="#d9a04b" strokeWidth="7" strokeLinecap="round" fill="none" />
              </g>
            )}
            {type === 'cat' && (
              <g>
                <ellipse cx="90" cy="78" rx="30" ry="22" fill="#e29f54" />
                <circle cx="90" cy="52" r="18" fill="#e8ad66" />
                <polygon points="75,44 79,26 88,40" fill="#e8ad66" />
                <polygon points="105,44 101,26 92,40" fill="#e8ad66" />
                <circle cx="83" cy="50" r="2.8" fill="#2c1b10" />
                <circle cx="97" cy="50" r="2.8" fill="#2c1b10" />
                <path className="svg-wag" style={{ transformOrigin: '116px 84px' }} d="M116 84 Q142 74 136 52" stroke="#e29f54" strokeWidth="6" strokeLinecap="round" fill="none" />
              </g>
            )}
            {type === 'chicken' && (
              <g>
                <ellipse cx="90" cy="76" rx="28" ry="20" fill="#f6efe2" />
                <circle cx="72" cy="54" r="14" fill="#f6efe2" />
                <circle cx="72" cy="39" r="5" fill="#cf2620" />
                <polygon points="59,54 48,58 59,62" fill="#f0a824" />
                <circle cx="68" cy="52" r="2.5" fill="#2c1b10" />
                <path d="M116 70 Q138 56 132 42" stroke="#2f6b3a" strokeWidth="6" fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>
        )}
        {(type === 'platter' || type === 'candy' || type === 'tea' || type === 'decor') && (
          <g className="svg-bob">
            {type === 'decor' ? (
              <g>
                <path d="M40 82 A32 32 0 0 1 104 82 Z" fill="#c9241e" stroke="#f0cc6c" strokeWidth="3" />
                <rect x="118" y="28" width="18" height="58" rx="4" fill="#cf241c" />
                <rect x="114" y="42" width="26" height="6" fill="#f3cf72" />
                <circle className="svg-flicker" cx="127" cy="22" r="8" fill="#ffe169" />
              </g>
            ) : type === 'tea' ? (
              <g>
                <ellipse cx="86" cy="74" rx="28" ry="20" fill="#efe4cf" stroke="#3f5b70" strokeWidth="3" />
                <path d="M62 66 A24 24 0 0 1 110 66" fill="none" stroke="#9b6d34" strokeWidth="4" />
                <rect x="122" y="76" width="18" height="16" rx="3" fill="#efe4cf" />
                <path className="svg-steam" d="M84 48 Q78 34 88 22" stroke="#fff4d8" strokeWidth="3.5" fill="none" />
              </g>
            ) : type === 'candy' ? (
              <g>
                <polygon points="56,74 74,48 106,48 124,74 106,100 74,100" fill="#b8201a" stroke="#f0cc6c" strokeWidth="3" />
                <circle cx="90" cy="74" r="10" fill="#ffe054" />
                <circle cx="75" cy="64" r="8" fill="#f8f3e6" />
                <circle cx="105" cy="64" r="8" fill="#8cc654" />
                <circle cx="75" cy="84" r="8" fill="#ed7b2b" />
                <circle cx="105" cy="84" r="8" fill="#d8a85e" />
              </g>
            ) : (
              <g>
                <ellipse cx="90" cy="84" rx="46" ry="12" fill="#f4e6ca" stroke="#d1a244" strokeWidth="3" />
                <circle cx="90" cy="60" r="18" fill="#d7c438" />
                <circle cx="68" cy="70" r="11" fill="#c92a58" />
                <circle cx="112" cy="70" r="10" fill="#f07b1e" />
                <circle cx="100" cy="74" r="9" fill="#c82620" />
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

export default function StoryOverlay({ storyId, onBack }) {
  const story = TET_STORIES[storyId];
  if (!story) return null;

  return (
    <>
      <aside className="story-card" role="dialog" aria-label={story.title}>
        <div className="story-kicker">{story.kicker}</div>
        <h3 className="story-title">{story.title}</h3>
        <StoryIllustration type={story.animType} />
        <p className="story-body">{story.story}</p>
        <div className="story-wish">{story.wish}</div>
      </aside>

      <button type="button" className="story-back-btn" onClick={onBack}>
        ↩ Về lại góc nhìn ban đầu
      </button>
    </>
  );
}
