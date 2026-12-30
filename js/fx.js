// Custom crisp vector SVGs + 60fps 3D Animation Engine (dice cubes, parabolic pawn hops,
// flying cash bills, 3D card flip draw, floating +/- popups, particles & confetti)
import { sfx } from './sound.js';

// ===== CRISP VECTOR SVG ICONS (matches original Indian Business board art) =====
export const SVG_ICONS = {
  train: `<svg viewBox="0 0 36 36" fill="none">
    <rect x="6" y="5" width="24" height="22" rx="5" fill="#9c27b0" stroke="#4a148c" stroke-width="2"/>
    <rect x="10" y="9" width="16" height="9" rx="2" fill="#e1bee7"/>
    <circle cx="12.5" cy="22.5" r="2.2" fill="#fff"/>
    <circle cx="23.5" cy="22.5" r="2.2" fill="#fff"/>
    <path d="M12 27l-3 5M24 27l3 5M10 31h16" stroke="#4a148c" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="14" y="2.5" width="8" height="3" rx="1.5" fill="#6a1b9a"/>
  </svg>`,

  chance: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M6 15h5l14-7v20l-14-7H6a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z" fill="#e53935" stroke="#8e0000" stroke-width="2" stroke-linejoin="round"/>
    <path d="M10 21l2.5 8.5a1.6 1.6 0 0 1-1.5 2h-1a1.6 1.6 0 0 1-1.6-1.3L6.5 21" fill="#c62828" stroke="#8e0000" stroke-width="1.6"/>
    <path d="M28 13c2.5 1.8 2.5 8.2 0 10M31 9.5c4 3.8 4 13.2 0 17" stroke="#d32f2f" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  chest: `<svg viewBox="0 0 36 36" fill="none">
    <rect x="4" y="14" width="28" height="16" rx="2.5" fill="#1e88e5" stroke="#0d47a1" stroke-width="2"/>
    <path d="M4 15c0-5 5-8 14-8s14 3 14 8" fill="#42a5f5" stroke="#0d47a1" stroke-width="2"/>
    <line x1="4" y1="18" x2="32" y2="18" stroke="#0d47a1" stroke-width="2"/>
    <rect x="14.5" y="15.5" width="7" height="7" rx="1.5" fill="#ffca28" stroke="#8d6e00" stroke-width="1.5"/>
    <circle cx="18" cy="18.8" r="1.2" fill="#5d4037"/>
    <path d="M10 10v4M26 10v4" stroke="#ffca28" stroke-width="2"/>
  </svg>`,

  chestWhite: `<svg viewBox="0 0 48 34" fill="none" style="width:9.2cqw;height:6.5cqw;">
    <rect x="6" y="13" width="36" height="17" rx="2.5" stroke="#f0f5ff" stroke-width="2.4" fill="rgba(255,255,255,0.12)"/>
    <path d="M6 14c0-6 7-10 18-10s18 4 18 10" stroke="#f0f5ff" stroke-width="2.4" fill="rgba(255,255,255,0.16)"/>
    <line x1="6" y1="17.5" x2="42" y2="17.5" stroke="#f0f5ff" stroke-width="2"/>
    <rect x="20" y="14.5" width="8" height="7" rx="1.5" fill="#f0f5ff"/>
    <path d="M14 7v10M34 7v10" stroke="#f0f5ff" stroke-width="2"/>
  </svg>`,

  chanceWhite: `<svg viewBox="0 0 48 34" fill="none" style="width:9.5cqw;height:6.7cqw;">
    <path d="M9 14h6l17-8v22l-17-8H9a2.5 2.5 0 0 1-2.5-2.5v-1A2.5 2.5 0 0 1 9 14z" stroke="#fff" stroke-width="2.4" fill="rgba(255,255,255,0.18)" stroke-linejoin="round"/>
    <path d="M14 20l2.5 9h-4l-2-9" stroke="#fff" stroke-width="2.2" fill="rgba(255,255,255,0.2)" stroke-linejoin="round"/>
    <path d="M36 12c3 2.5 3 7.5 0 10M40.5 8.5c5 4.5 5 12.5 0 17" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/>
  </svg>`,

  bulb: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 3C11.9 3 7 7.8 7 13.8c0 3.7 1.9 7 4.8 9 .8.6 1.2 1.5 1.2 2.4V26h10v-.8c0-.9.4-1.8 1.2-2.4 2.9-2 4.8-5.3 4.8-9C29 7.8 24.1 3 18 3z" fill="#ffe047" stroke="#c77800" stroke-width="2"/>
    <rect x="13" y="26" width="10" height="4" rx="1" fill="#b0bec5" stroke="#455a64" stroke-width="1.5"/>
    <path d="M14.5 30h7l-1.5 3h-4l-1.5-3z" fill="#78909c"/>
    <path d="M14.5 15.5l2.2 2.5 2.6-4 2.2 2" stroke="#d84315" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  water: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M4 13h14c4.5 0 7 2.5 7 6.5V21h-5v-1.5c0-1.2-.8-1.8-2.2-1.8H4V13z" fill="#29b6f6" stroke="#01579b" stroke-width="2"/>
    <path d="M13 8v5M9 8h8" stroke="#01579b" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M22.5 23.5c0 0 5 5.2 5 8a5 5 0 0 1-10 0c0-2.8 5-8 5-8z" fill="#4fc3f7" stroke="#01579b" stroke-width="1.6"/>
  </svg>`,

  taxBag: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M13 9l-2-4h14l-2 4" fill="#43a047" stroke="#1b5e20" stroke-width="2" stroke-linejoin="round"/>
    <path d="M12.5 9.5C7 14 6 20 7.5 26.5 8.5 30.5 12.5 32 18 32s9.5-1.5 10.5-5.5C30 20 29 14 23.5 9.5h-11z" fill="#2e7d32" stroke="#1b5e20" stroke-width="2"/>
    <text x="18" y="25" text-anchor="middle" fill="#c8f7c5" font-size="12" font-weight="900" font-family="Arial">%</text>
  </svg>`,

  parkingCar: `<svg viewBox="0 0 46 46" fill="none" style="width:9.2cqw;height:9.2cqw;">
    <rect x="3" y="3" width="40" height="40" rx="6" fill="url(#fpGrad)" stroke="#0c3a80" stroke-width="2.2"/>
    <defs><linearGradient id="fpGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2196f3"/><stop offset="1" stop-color="#0d52b8"/></linearGradient></defs>
    <path d="M12 24l3-7a2 2 0 0 1 1.9-1.3h12.2A2 2 0 0 1 31 17l3 7v7h-3.5v-2.2h-15V31H12v-7z" fill="#fff"/>
    <path d="M16 17.8l-1.8 4.4h17.6L30 17.8H16z" fill="#1565c0"/>
    <circle cx="16.5" cy="25.5" r="1.8" fill="#1565c0"/>
    <circle cx="29.5" cy="25.5" r="1.8" fill="#1565c0"/>
  </svg>`,

  handcuffs: `<svg viewBox="0 0 46 46" fill="none" style="width:9.2cqw;height:9.2cqw;">
    <rect x="3" y="3" width="40" height="40" rx="6" fill="url(#gtjGrad)" stroke="#4a0f78" stroke-width="2.2"/>
    <defs><linearGradient id="gtjGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a530eb"/><stop offset="1" stop-color="#6411ab"/></linearGradient></defs>
    <circle cx="15" cy="27" r="6.5" stroke="#fff" stroke-width="3.2"/>
    <circle cx="31" cy="27" r="6.5" stroke="#fff" stroke-width="3.2"/>
    <path d="M17.5 20.8L20 15h6l2.5 5.8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="20.5" y1="15" x2="25.5" y2="15" stroke="#fff" stroke-width="2.8"/>
  </svg>`,

  jailBars: `<svg viewBox="0 0 42 42" fill="none" style="width:7.2cqw;height:7.2cqw;">
    <rect x="2" y="2" width="38" height="38" rx="4" fill="#d32f2f" stroke="#7a0d0d" stroke-width="2.4"/>
    <rect x="6" y="6" width="30" height="30" rx="2" fill="#8b1010"/>
    <g stroke="#f5f5f5" stroke-width="2.6" stroke-linecap="round">
      <line x1="11" y1="6" x2="11" y2="36"/>
      <line x1="18" y1="6" x2="18" y2="36"/>
      <line x1="25" y1="6" x2="25" y2="36"/>
      <line x1="31" y1="6" x2="31" y2="36"/>
    </g>
    <line x1="6" y1="16" x2="36" y2="16" stroke="#ffcdd2" stroke-width="2"/>
    <line x1="6" y1="26" x2="36" y2="26" stroke="#ffcdd2" stroke-width="2"/>
  </svg>`,

  goArrow: `<svg viewBox="0 0 60 32" fill="none" class="go-arrow">
    <path d="M56 16H14M26 5L11 16l15 11" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  notepad: `<svg viewBox="0 0 36 36" fill="none" style="width:5.4cqw;height:5.4cqw;">
    <rect x="6" y="4" width="20" height="28" rx="3" fill="#eaf2fb" stroke="#90caf9" stroke-width="1.6"/>
    <line x1="10" y1="11" x2="22" y2="11" stroke="#1565c0" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="10" y1="17" x2="22" y2="17" stroke="#1565c0" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="10" y1="23" x2="18" y2="23" stroke="#1565c0" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M22 25l8.5-8.5 3 3L25 28l-4 1 1-4z" fill="#ffca28" stroke="#8d6e00" stroke-width="1.2" stroke-linejoin="round"/>
  </svg>`,

  house: `<svg viewBox="0 0 24 20" fill="none" style="width:16px;height:13px;vertical-align:middle;">
    <path d="M2 10L12 2l10 8v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-8z" fill="#0bb634" stroke="#06611b" stroke-width="1.6" stroke-linejoin="round"/>
    <rect x="9.5" y="12" width="5" height="7" fill="#06611b" rx="0.6"/>
  </svg>`,

  hotel: `<svg viewBox="0 0 24 24" fill="none" style="width:16px;height:16px;vertical-align:middle;">
    <rect x="4" y="6" width="16" height="16" rx="1.5" fill="#e52626" stroke="#7f0a0a" stroke-width="1.6"/>
    <path d="M8 6V3h8v3" fill="#ff5252" stroke="#7f0a0a" stroke-width="1.5"/>
    <g fill="#fff59d">
      <rect x="7" y="9" width="3" height="3" rx="0.5"/>
      <rect x="14" y="9" width="3" height="3" rx="0.5"/>
      <rect x="7" y="14.5" width="3" height="3" rx="0.5"/>
      <rect x="14" y="14.5" width="3" height="3" rx="0.5"/>
    </g>
  </svg>`,

  mortgageStamp: `<svg viewBox="0 0 40 40" fill="none" style="width:100%;height:100%;">
    <circle cx="20" cy="20" r="16" fill="#d32f2f" stroke="#7f0a0a" stroke-width="2.5"/>
    <circle cx="20" cy="20" r="10.5" fill="#fff59d" stroke="#7f0a0a" stroke-width="1.6"/>
    <line x1="9" y1="9" x2="31" y2="31" stroke="#c62828" stroke-width="4.5" stroke-linecap="round"/>
    <text x="20" y="23.5" text-anchor="middle" fill="#8e0000" font-size="11" font-weight="900" font-family="Arial">M</text>
  </svg>`,
};

// Glossy 3D chess-style pawn icon in any player color
export function makePawnSVG(color = '#e53935', cls = 'pawn-ico') {
  const id = 'pg_' + color.replace('#', '');
  return `<svg viewBox="0 0 28 38" class="${cls}" fill="none">
    <defs>
      <radialGradient id="${id}" cx="36%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.78"/>
        <stop offset="28%" stop-color="${color}"/>
        <stop offset="100%" stop-color="#111111" stop-opacity="0.62"/>
      </radialGradient>
    </defs>
    <ellipse cx="14" cy="34.5" rx="10.5" ry="2.8" fill="rgba(0,0,0,0.38)"/>
    <path d="M4.5 31.5c0-4.2 3.2-7 6-11.2l-.7-4.3h8.4l-.7 4.3c2.8 4.2 6 7 6 11.2 0 2.5-4.3 3.5-9.5 3.5s-9.5-1-9.5-3.5z" fill="${color}" stroke="#1a1f24" stroke-width="1.6"/>
    <path d="M4.5 31.5c0-4.2 3.2-7 6-11.2l-.7-4.3h8.4l-.7 4.3c2.8 4.2 6 7 6 11.2 0 2.5-4.3 3.5-9.5 3.5s-9.5-1-9.5-3.5z" fill="url(#${id})"/>
    <ellipse cx="14" cy="16.2" rx="6.2" ry="2.1" fill="${color}" stroke="#1a1f24" stroke-width="1.3"/>
    <circle cx="14" cy="9.2" r="6.8" fill="${color}" stroke="#1a1f24" stroke-width="1.6"/>
    <circle cx="14" cy="9.2" r="6.8" fill="url(#${id})"/>
    <ellipse cx="11.2" cy="6.6" rx="2.1" ry="1.3" transform="rotate(-25 11.2 6.6)" fill="rgba(255,255,255,0.75)"/>
  </svg>`;
}

// Crisp stacked green cash bundle icon
export function makeCashSVG(cls = 'cash-ico') {
  return `<svg viewBox="0 0 42 26" class="${cls}" fill="none">
    <rect x="2" y="7" width="38" height="17" rx="2" fill="#2e7d32" stroke="#123d15" stroke-width="1.6"/>
    <rect x="2" y="4" width="38" height="16" rx="2" fill="#43a047" stroke="#123d15" stroke-width="1.6"/>
    <rect x="4" y="2" width="34" height="15" rx="1.8" fill="#7be34b" stroke="#1b5e20" stroke-width="1.4"/>
    <rect x="7" y="4.5" width="28" height="10" rx="1" fill="#52c428" stroke="#2e7d32" stroke-width="1"/>
    <ellipse cx="21" cy="9.5" rx="4.2" ry="3.8" fill="#b9f687" stroke="#2e7d32" stroke-width="1"/>
    <text x="21" y="12.2" text-anchor="middle" fill="#1b5e20" font-size="7.5" font-weight="900" font-family="Arial">₹</text>
    <rect x="17.5" y="2" width="7" height="22" fill="#ffca28" fill-opacity="0.88" stroke="#8d6e00" stroke-width="0.9"/>
  </svg>`;
}

// Multi-canopy 3D SVG tree cluster matching center lawn art
export function makeTreeSVG(variant = 0) {
  const palettes = [
    ['#a6f235', '#58b80a', '#266905'],
    ['#98ea2c', '#4ea808', '#215d04'],
    ['#b4f742', '#62bf0d', '#2b7007'],
  ];
  const [hi, mid, lo] = palettes[variant % palettes.length];
  const id = `tr_${variant}`;
  return `<svg viewBox="0 0 64 56" fill="none" style="width:100%;height:100%;overflow:visible;">
    <defs>
      <radialGradient id="${id}_a" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="${hi}"/><stop offset="55%" stop-color="${mid}"/><stop offset="100%" stop-color="${lo}"/>
      </radialGradient>
    </defs>
    <ellipse cx="35" cy="40" rx="22" ry="13" fill="rgba(16,46,0,0.42)"/>
    <circle cx="21" cy="30" r="13.5" fill="url(#${id}_a)"/>
    <circle cx="42" cy="31" r="12.5" fill="url(#${id}_a)"/>
    <circle cx="31" cy="21" r="15" fill="url(#${id}_a)"/>
    <circle cx="26" cy="17" r="4.8" fill="rgba(225,255,155,0.45)"/>
  </svg>`;
}

// Colorful vector illustrated avatars (geometric polygon backdrop like original screenshots!)
const AVATAR_CONFIGS = [
  { bg1: '#f8bbd0', bg2: '#c2185b', skin: '#8d5524', hair: '#231510', shirt: '#f48fb1', style: 'pony' },
  { bg1: '#c5e1a5', bg2: '#558b2f', skin: '#c68642', hair: '#2c1810', shirt: '#c62828', style: 'short' },
  { bg1: '#b3e5fc', bg2: '#0277bd', skin: '#f1c27d', hair: '#4a2c18', shirt: '#2e7d32', style: 'bob' },
  { bg1: '#ffe082', bg2: '#ef6c00', skin: '#a96b38', hair: '#1d1410', shirt: '#1565c0', style: 'short' },
  { bg1: '#e1bee7', bg2: '#7b1fa2', skin: '#754120', hair: '#1c120e', shirt: '#ffd54f', style: 'pony' },
  { bg1: '#b2dfdb', bg2: '#00695c', skin: '#e0ac69', hair: '#312014', shirt: '#e53935', style: 'short' },
  { bg1: '#fff59d', bg2: '#f9a825', skin: '#c68642', hair: '#21150e', shirt: '#6a1b9a', style: 'bob' },
];

export function makeAvatarSVG(idx = 0) {
  const c = AVATAR_CONFIGS[Math.abs(idx) % AVATAR_CONFIGS.length];
  const hairBack = c.style === 'pony'
    ? `<circle cx="34" cy="24" r="6" fill="${c.hair}"/><path d="M10 22c0-11 22-11 22 0v6H10z" fill="${c.hair}"/>`
    : c.style === 'bob'
      ? `<path d="M9 22c0-11 24-11 24 0v10c-2 2-22 2-24 0V22z" fill="${c.hair}"/>`
      : `<path d="M11 20c0-10 20-10 20 0v3H11z" fill="${c.hair}"/>`;
  return `<svg viewBox="0 0 42 42" style="width:100%;height:100%;display:block;">
    <rect width="42" height="42" fill="${c.bg1}"/>
    <polygon points="0,0 24,0 12,26 0,18" fill="${c.bg2}" opacity="0.28"/>
    <polygon points="42,42 18,42 28,18 42,24" fill="${c.bg2}" opacity="0.25"/>
    <path d="M7 42c1-8 7-12 14-12s13 4 14 12z" fill="${c.shirt}"/>
    <rect x="17.5" y="25" width="7" height="7" rx="3" fill="${c.skin}"/>
    ${hairBack}
    <ellipse cx="21" cy="20" rx="9" ry="10.2" fill="${c.skin}"/>
    <path d="M12.5 16c2-5 15-5 17 0-3-2-6-3-8.5-2-2.5-1-5.5 0-8.5 2z" fill="${c.hair}"/>
    <circle cx="17.5" cy="20.5" r="1.4" fill="#1e1512"/>
    <circle cx="24.5" cy="20.5" r="1.4" fill="#1e1512"/>
    <circle cx="17.9" cy="20.1" r="0.45" fill="#fff"/>
    <circle cx="24.9" cy="20.1" r="0.45" fill="#fff"/>
    <path d="M17.5 25c2 2.2 5 2.2 7 0" stroke="#5d2e1e" stroke-width="1.3" stroke-linecap="round" fill="none"/>
  </svg>`;
}

// ===== 3D CSS DICE CUBES =====
const DIE_FACE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Rotations that bring face N forward toward the viewer
const FACE_ROTATIONS = {
  1: { x: 0,   y: 0 },
  2: { x: 0,   y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90,  y: 0 },
  5: { x: 0,   y: 90 },
  6: { x: 0,   y: 180 },
};

function facePipsHTML(val) {
  const act = DIE_FACE_PIPS[val] || [4];
  const isRed = val === 1 || val === 6;
  let s = '';
  for (let i = 0; i < 9; i++) {
    s += act.includes(i) ? `<span class="pip${isRed ? ' red' : ''}"></span>` : '<span></span>';
  }
  return s;
}

export function buildDiceCubeHTML(id) {
  return `<div class="die-stage" id="${id}-stage">
    <div class="die-shadow" id="${id}-shadow"></div>
    <div class="die-cube" id="${id}">
      <div class="die-face face-1">${facePipsHTML(1)}</div>
      <div class="die-face face-2">${facePipsHTML(2)}</div>
      <div class="die-face face-3">${facePipsHTML(3)}</div>
      <div class="die-face face-4">${facePipsHTML(4)}</div>
      <div class="die-face face-5">${facePipsHTML(5)}</div>
      <div class="die-face face-6">${facePipsHTML(6)}</div>
    </div>
  </div>`;
}

export function setDieFace(cubeEl, value, extraX = 0, extraY = 0) {
  if (!cubeEl) return;
  const rot = FACE_ROTATIONS[value] || FACE_ROTATIONS[1];
  cubeEl.style.transform = `rotateX(${rot.x + extraX}deg) rotateY(${rot.y + extraY}deg)`;
}

/**
 * Physics-driven 3D tumbling dice animation with parabolic lift, two realistic bounces,
 * dynamic shadow contraction, and crisp landing on the exact CSPRNG face value.
 */
export function animateDice3D(d1, d2, isDouble = false) {
  return new Promise((resolve) => {
    const c1 = document.getElementById('die1');
    const c2 = document.getElementById('die2');
    const s1 = document.getElementById('die1-shadow');
    const s2 = document.getElementById('die2-shadow');
    const box = document.getElementById('dice-box');
    if (!c1 || !c2) return resolve();

    box?.classList.remove('ready');
    box?.classList.add('rolling-3d');
    sfx.dice();

    const r1 = FACE_ROTATIONS[d1] || FACE_ROTATIONS[1];
    const r2 = FACE_ROTATIONS[d2] || FACE_ROTATIONS[6];

    // Add full multi-axis spins (always multiples of 360 so target face lands flat!)
    const spin1X = r1.x + 720 + (Math.random() > 0.5 ? 360 : 0);
    const spin1Y = r1.y + 720 + (Math.random() > 0.5 ? 360 : 0);
    const spin2X = r2.x - 720 - (Math.random() > 0.5 ? 360 : 0);
    const spin2Y = r2.y + 1080;

    const dur = 860;

    const makeCubeKeyframes = (tx, ty, sx, sy, driftX) => [
      { transform: `translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)`, offset: 0 },
      { transform: `translate3d(${driftX * 1.1}px, -44px, 34px) rotateX(${sx * 0.34}deg) rotateY(${sy * 0.32}deg) rotateZ(${driftX * 14}deg) scale(1.16)`, offset: 0.24 },
      { transform: `translate3d(${driftX * 0.7}px, 2px, 0px) rotateX(${sx * 0.56}deg) rotateY(${sy * 0.54}deg) rotateZ(${driftX * 6}deg) scale(1.06, 0.90)`, offset: 0.44 },
      { transform: `translate3d(${driftX * 0.45}px, -22px, 16px) rotateX(${sx * 0.76}deg) rotateY(${sy * 0.74}deg) rotateZ(${-driftX * 6}deg) scale(1.08)`, offset: 0.62 },
      { transform: `translate3d(${driftX * 0.2}px, 1px, 0px) rotateX(${sx * 0.91}deg) rotateY(${sy * 0.90}deg) rotateZ(${driftX * 2}deg) scale(1.04, 0.94)`, offset: 0.78 },
      { transform: `translate3d(0, -6px, 5px) rotateX(${sx * 0.97}deg) rotateY(${sy * 0.97}deg) rotateZ(0deg) scale(1.02)`, offset: 0.89 },
      { transform: `translate3d(0, 0, 0) rotateX(${sx}deg) rotateY(${sy}deg) rotateZ(0deg) scale(1)`, offset: 1 },
    ];

    const shadowFrames = (driftX) => [
      { transform: `translateX(0) scale(1)`, opacity: 0.42, offset: 0 },
      { transform: `translateX(${driftX * 1.1}px) scale(0.52)`, opacity: 0.14, offset: 0.24 },
      { transform: `translateX(${driftX * 0.7}px) scale(1.12)`, opacity: 0.52, offset: 0.44 },
      { transform: `translateX(${driftX * 0.45}px) scale(0.72)`, opacity: 0.24, offset: 0.62 },
      { transform: `translateX(${driftX * 0.2}px) scale(1.06)`, opacity: 0.48, offset: 0.78 },
      { transform: `translateX(0) scale(0.88)`, opacity: 0.34, offset: 0.89 },
      { transform: `translateX(0) scale(1)`, opacity: 0.42, offset: 1 },
    ];

    const opts = { duration: dur, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' };

    const a1 = c1.animate(makeCubeKeyframes(r1.x, r1.y, spin1X, spin1Y, -10), opts);
    const a2 = c2.animate(makeCubeKeyframes(r2.x, r2.y, spin2X, spin2Y, 10), { ...opts, delay: 45 });
    s1?.animate(shadowFrames(-10), opts);
    s2?.animate(shadowFrames(10), { ...opts, delay: 45 });

    Promise.all([a1.finished, a2.finished]).catch(() => {}).then(() => {
      // Cancel WAAPI fills and write clean final inline transform
      try { a1.cancel(); a2.cancel(); } catch {}
      setDieFace(c1, d1);
      setDieFace(c2, d2);
      box?.classList.remove('rolling-3d');

      if (isDouble && box) {
        sfx.doubles();
        showFloatingBanner(box, 'DOUBLES! +1 ROLL', '#ffd54f');
        burstParticles(box, ['#ffeb3b', '#69f0ae', '#ffffff', '#ff9800'], 16);
      }
      resolve();
    });
  });
}

// ===== FLOATING 3D PAWN OVERLAY (Parabolic tile-by-tile hops!) =====
export class PawnLayer {
  constructor(boardEl, overlayEl) {
    this.board = boardEl;
    this.overlay = overlayEl;
    this.nodes = new Map(); // playerId -> { wrap, body, shadow, color }
    this.stateRef = null;

    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => {
        if (this.stateRef) this.syncInstant(this.stateRef);
      });
      this.ro.observe(this.board);
    }
  }

  _ensureNode(player) {
    let entry = this.nodes.get(player.id);
    if (entry && entry.color === player.color) return entry;
    if (entry) entry.wrap.remove();

    const wrap = document.createElement('div');
    wrap.className = 'fpawn-wrap';
    wrap.dataset.pid = player.id;
    wrap.innerHTML = `<div class="fpawn-shadow"></div><div class="fpawn-body">${makePawnSVG(player.color, 'fpawn-svg')}</div>`;
    this.overlay.appendChild(wrap);
    entry = {
      wrap,
      shadow: wrap.querySelector('.fpawn-shadow'),
      body: wrap.querySelector('.fpawn-body'),
      color: player.color,
    };
    this.nodes.set(player.id, entry);
    return entry;
  }

  _tileCenter(tileId, player, occupants) {
    const bRect = this.board.getBoundingClientRect();
    const tileEl = this.board.querySelector(`[data-tid="${tileId}"]`);
    if (!tileEl || bRect.width === 0) return { x: bRect.width * 0.85, y: bRect.height * 0.85 };
    const tRect = tileEl.getBoundingClientRect();

    let cx = tRect.left - bRect.left + tRect.width / 2;
    let cy = tRect.top - bRect.top + tRect.height / 2;

    // Smart placement for Jail corner: jailed pawns inside red cage; visitors in outer L-lane
    if (tileId === 10) {
      if (player.inJail) {
        cx = tRect.left - bRect.left + tRect.width * 0.62;
        cy = tRect.top - bRect.top + tRect.height * 0.36;
      } else {
        cx = tRect.left - bRect.left + tRect.width * 0.25;
        cy = tRect.top - bRect.top + tRect.height * 0.80;
      }
    }

    // Fan out smoothly when multiple pawns share a tile
    if (occupants && occupants.length > 1) {
      const idx = Math.max(0, occupants.indexOf(player.id));
      const n = occupants.length;
      const spread = Math.min(tRect.width, tRect.height) * (tileId % 10 === 0 ? 0.24 : 0.26);
      const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
      cx += Math.cos(angle) * spread;
      cy += Math.sin(angle) * spread * 0.72;
    }

    return { x: cx, y: cy };
  }

  syncInstant(state, activeId = null, skipPlayerId = null) {
    this.stateRef = state;
    if (!state) {
      this.overlay.innerHTML = '';
      this.nodes.clear();
      return;
    }

    // Remove bankrupt or stale nodes
    const aliveIds = new Set(state.players.filter((p) => !p.bankrupt).map((p) => p.id));
    for (const [id, entry] of this.nodes.entries()) {
      if (!aliveIds.has(id)) {
        entry.wrap.remove();
        this.nodes.delete(id);
      }
    }

    // Group occupants per tile
    const byTile = new Map();
    for (const p of state.players) {
      if (p.bankrupt) continue;
      const key = p.pos === 10 ? (p.inJail ? '10j' : '10v') : String(p.pos);
      if (!byTile.has(key)) byTile.set(key, []);
      byTile.get(key).push(p.id);
    }

    for (const p of state.players) {
      if (p.bankrupt) continue;
      const entry = this._ensureNode(p);
      entry.wrap.classList.toggle('is-active', p.id === activeId);
      if (p.id === skipPlayerId) continue;

      const key = p.pos === 10 ? (p.inJail ? '10j' : '10v') : String(p.pos);
      const pt = this._tileCenter(p.pos, p, byTile.get(key));
      entry.wrap.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
      entry.body.style.transform = '';
      entry.shadow.style.transform = '';
      entry.wrap.style.zIndex = String(10 + Math.round(pt.y));
    }
  }

  // Ripple ring directly on tile when pawn lands
  _spawnRipple(x, y, color) {
    const r = document.createElement('div');
    r.className = 'tile-ripple';
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    r.style.borderColor = color;
    this.overlay.appendChild(r);
    setTimeout(() => r.remove(), 480);
  }

  /**
   * Drop all pawns onto GO with staggered bounce when a game starts
   */
  introDrop(state) {
    this.syncInstant(state, state.players[0]?.id);
    state.players.forEach((p, idx) => {
      const entry = this.nodes.get(p.id);
      if (!entry) return;
      entry.body.animate([
        { transform: 'translateY(-70px) scale(0.6)', opacity: 0 },
        { transform: 'translateY(3px) scale(1.12, 0.86)', opacity: 1, offset: 0.72 },
        { transform: 'translateY(-8px) scale(0.96, 1.06)', opacity: 1, offset: 0.86 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ], { duration: 480, delay: idx * 75, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    });
  }

  /**
   * Smooth 60fps parabolic hop animation from tile `from` to tile `to`
   */
  hopPath(state, playerId, from, to, { directJail = false } = {}) {
    return new Promise((resolve) => {
      this.stateRef = state;
      const player = state.players.find((p) => p.id === playerId);
      if (!player || from === to) return resolve();

      const entry = this._ensureNode(player);
      entry.wrap.classList.add('is-active');
      entry.wrap.style.zIndex = '999';

      if (directJail) {
        const startPt = this._tileCenter(from, { ...player, inJail: false }, [player.id]);
        const endPt = this._tileCenter(10, { ...player, inJail: true }, [player.id]);
        const dur = 640;
        const t0 = performance.now();
        const tick = (now) => {
          const u = Math.min(1, (now - t0) / dur);
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const x = startPt.x + (endPt.x - startPt.x) * ease;
          const y = startPt.y + (endPt.y - startPt.y) * ease;
          const lift = Math.sin(u * Math.PI) * 68;
          const tilt = Math.sin(u * Math.PI) * 26;
          const sc = 1 + Math.sin(u * Math.PI) * 0.42;
          entry.wrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          entry.body.style.transform = `translateY(${-lift}px) rotate(${tilt}deg) scale(${sc})`;
          entry.shadow.style.transform = `scale(${1 - Math.sin(u * Math.PI) * 0.45})`;
          entry.shadow.style.opacity = String(0.5 - Math.sin(u * Math.PI) * 0.32);
          if (u < 1) {
            requestAnimationFrame(tick);
          } else {
            sfx.jail();
            this._spawnRipple(endPt.x, endPt.y, '#ff1744');
            shakeElement(this.board);
            flashJailCage(this.board);
            entry.body.style.transform = '';
            entry.shadow.style.transform = '';
            entry.shadow.style.opacity = '';
            this.syncInstant(state, player.id);
            resolve();
          }
        };
        requestAnimationFrame(tick);
        return;
      }

      const fwd = (to - from + 40) % 40;
      const bwd = (from - to + 40) % 40;
      const stepDir = bwd < fwd && bwd <= 5 ? -1 : 1;
      const steps = stepDir === 1 ? fwd : bwd;
      if (steps <= 0 || steps > 40) return resolve();

      const stepMs = steps > 10 ? 95 : steps > 6 ? 128 : 155;
      let curr = from;
      let stepIdx = 0;

      const doHop = () => {
        const next = (curr + stepDir + 40) % 40;
        const p0 = this._tileCenter(curr, { ...player, inJail: false }, [player.id]);
        const p1 = this._tileCenter(next, { ...player, inJail: false }, [player.id]);
        const dirSign = p1.x >= p0.x ? 1 : -1;
        const hopH = steps > 10 ? 18 : 25;
        const t0 = performance.now();

        const anim = (now) => {
          const u = Math.min(1, (now - t0) / stepMs);
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const x = p0.x + (p1.x - p0.x) * ease;
          const y = p0.y + (p1.y - p0.y) * ease;
          const arc = Math.sin(u * Math.PI);
          const lift = arc * hopH;
          const scX = u > 0.88 ? 1 + (u - 0.88) * 1.4 : 1 + arc * 0.16;
          const scY = u > 0.88 ? 1 - (u - 0.88) * 1.2 : 1 + arc * 0.24;
          const rot = Math.sin(u * Math.PI) * 10 * dirSign;

          entry.wrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          entry.body.style.transform = `translateY(${-lift}px) rotate(${rot}deg) scale(${scX}, ${scY})`;
          entry.shadow.style.transform = `scale(${1 - arc * 0.42})`;
          entry.shadow.style.opacity = String(0.48 - arc * 0.28);

          if (u < 1) {
            requestAnimationFrame(anim);
          } else {
            curr = next;
            stepIdx++;
            sfx.step(stepIdx);
            this._spawnRipple(p1.x, p1.y, stepIdx === steps ? player.color : 'rgba(255,255,255,0.85)');

            // Celebrate passing GO mid-hop!
            if (next === 0 && stepDir === 1) {
              const goEl = this.board.querySelector('[data-tid="0"]');
              if (goEl) {
                showFloatingBanner(goEl, '+₹200', '#69f0ae');
                burstParticles(goEl, ['#ffeb3b', '#69f0ae', '#ffffff'], 12);
              }
            }

            if (stepIdx >= steps) {
              // Final squash-and-settle landing bounce
              entry.body.animate([
                { transform: 'translateY(0) scale(1.2, 0.82)' },
                { transform: 'translateY(-5px) scale(0.95, 1.07)' },
                { transform: 'translateY(0) scale(1, 1)' },
              ], { duration: 220, easing: 'ease-out' });
              entry.body.style.transform = '';
              entry.shadow.style.transform = '';
              entry.shadow.style.opacity = '';
              pulseTile(this.board, to, player.color);
              setTimeout(() => {
                this.syncInstant(state, player.id);
                resolve();
              }, 110);
            } else {
              doHop();
            }
          }
        };
        requestAnimationFrame(anim);
      };

      doHop();
    });
  }
}

// ===== 3D CARD FLIP DRAW ANIMATION (flies out of Chance / Community Chest stack) =====
export function animateCardDraw(deckType, text) {
  return new Promise((resolve) => {
    const isChance = deckType === 'chance';
    const deckEl = document.querySelector(isChance ? '.deck-chance' : '.deck-chest');
    const sr = deckEl?.getBoundingClientRect() || {
      left: window.innerWidth * 0.5,
      top: window.innerHeight * 0.28,
      width: 80,
      height: 50,
    };

    sfx.card();

    const flyer = document.createElement('div');
    flyer.className = 'card-flyer';
    flyer.innerHTML = `
      <div class="card-flyer-inner">
        <div class="cf-face cf-back ${isChance ? 'chance' : 'chest'}">
          ${isChance ? SVG_ICONS.chanceWhite : SVG_ICONS.chestWhite}
          <span>${isChance ? 'CHANCE' : 'COMMUNITY<br/>CHEST'}</span>
        </div>
        <div class="cf-face cf-front ${isChance ? 'chance' : 'chest'}">
          <div class="cf-title">${isChance ? 'CHANCE' : 'COMMUNITY CHEST'}</div>
          <div class="cf-text">${text}</div>
        </div>
      </div>`;
    document.body.appendChild(flyer);

    const startX = sr.left + sr.width / 2 - window.innerWidth / 2;
    const startY = sr.top + sr.height / 2 - window.innerHeight / 2;
    const inner = flyer.querySelector('.card-flyer-inner');

    const moveAnim = flyer.animate([
      { transform: `translate(${startX}px, ${startY}px) rotate(-45deg) scale(0.32)`, opacity: 0.9 },
      { transform: `translate(0px, -24px) rotate(0deg) scale(1.06)`, opacity: 1, offset: 0.65 },
      { transform: `translate(0px, 0px) rotate(0deg) scale(1)`, opacity: 1 },
    ], { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

    const flipAnim = inner.animate([
      { transform: 'rotateY(0deg)' },
      { transform: 'rotateY(90deg)', offset: 0.45 },
      { transform: 'rotateY(180deg)' },
    ], { duration: 500, delay: 120, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', fill: 'forwards' });

    Promise.all([moveAnim.finished, flipAnim.finished]).catch(() => {}).then(() => {
      setTimeout(() => {
        flyer.remove();
        resolve();
      }, 90);
    });
  });
}

// ===== FLYING CASH BILLS, FLOATING +/- POPUPS, PARTICLES & CONFETTI =====
export function animateCashBills(fromEl, toEl, count = 5) {
  if (!fromEl || !toEl) return;
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const sx = a.left + a.width / 2;
  const sy = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - sx;
  const dy = b.top + b.height / 2 - sy;

  for (let i = 0; i < count; i++) {
    const bill = document.createElement('div');
    bill.className = 'flying-bill';
    bill.innerHTML = makeCashSVG('bill-svg');
    bill.style.left = `${sx}px`;
    bill.style.top = `${sy}px`;
    document.body.appendChild(bill);

    const curve = (i - count / 2) * 16;
    const anim = bill.animate([
      { transform: `translate(-50%, -50%) scale(0.5) rotate(${curve}deg)`, opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.45 - 32 + Math.abs(curve)}px)) scale(1.1) rotate(${-curve}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.55) rotate(${curve * 1.5}deg)`, opacity: 0 },
    ], { duration: 540, delay: i * 55, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });
    anim.finished.catch(() => {}).then(() => bill.remove());
  }
}

export function showFloatingBanner(anchorEl, text, color = '#69f0ae') {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-banner';
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height * 0.2}px`;
  el.style.color = color;
  document.body.appendChild(el);
  const anim = el.animate([
    { transform: 'translate(-50%, 8px) scale(0.6)', opacity: 0 },
    { transform: 'translate(-50%, -18px) scale(1.12)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -44px) scale(1)', opacity: 1, offset: 0.72 },
    { transform: 'translate(-50%, -62px) scale(0.9)', opacity: 0 },
  ], { duration: 1050, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  anim.finished.catch(() => {}).then(() => el.remove());
}

export function animateCashCounter(el, fromVal, toVal, dur = 480) {
  if (!el || fromVal === toVal) return;
  const diff = toVal - fromVal;
  const t0 = performance.now();
  const step = (now) => {
    const u = Math.min(1, (now - t0) / dur);
    const ease = 1 - Math.pow(1 - u, 3);
    el.textContent = `₹ ${Math.round(fromVal + diff * ease)}`;
    if (u < 1) requestAnimationFrame(step);
    else el.textContent = `₹ ${toVal}`;
  };
  requestAnimationFrame(step);
}

export function burstParticles(anchorEl, colors = ['#ffeb3b', '#69f0ae', '#42a5f5', '#ff7043'], count = 14) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;

  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'spark-particle';
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    p.style.background = colors[i % colors.length];
    document.body.appendChild(p);
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 28 + Math.random() * 44;
    const anim = p.animate([
      { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(0.2)`, opacity: 0 },
    ], { duration: 540 + Math.random() * 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    anim.finished.catch(() => {}).then(() => p.remove());
  }
}

export function launchVictoryConfetti() {
  const colors = ['#ffeb3b', '#ff5252', '#69f0ae', '#40c4ff', '#ea80fc', '#ffab40'];
  for (let i = 0; i < 65; i++) {
    const c = document.createElement('div');
    c.className = 'confetti-piece';
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = `${2.2 + Math.random() * 2.2}s`;
    c.style.animationDelay = `${Math.random() * 0.9}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5200);
  }
}

export function shakeElement(el) {
  if (!el) return;
  el.animate([
    { transform: 'translateX(0)' },
    { transform: 'translateX(-6px) rotate(-0.6deg)' },
    { transform: 'translateX(6px) rotate(0.6deg)' },
    { transform: 'translateX(-4px)' },
    { transform: 'translateX(4px)' },
    { transform: 'translateX(0)' },
  ], { duration: 340, easing: 'ease-out' });
}

export function pulseTile(board, tileId, color = '#ffeb3b') {
  const el = board?.querySelector(`[data-tid="${tileId}"]`);
  if (!el) return;
  el.animate([
    { boxShadow: `inset 0 0 0 0px ${color}` },
    { boxShadow: `inset 0 0 0 4px ${color}`, offset: 0.35 },
    { boxShadow: `inset 0 0 0 0px ${color}` },
  ], { duration: 520, easing: 'ease-out' });
}

function flashJailCage(board) {
  const jail = board?.querySelector('.jail-box');
  if (!jail) return;
  jail.animate([
    { backgroundColor: '#a8acb8' },
    { backgroundColor: '#ef5350', offset: 0.25 },
    { backgroundColor: '#a8acb8' },
  ], { duration: 520, easing: 'ease-out' });
}
