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
  // Crisp pearl-white home icons matching screenshot
  friendsIcon: `<svg viewBox="0 0 48 36" fill="none" style="width:100%;height:100%;">
    <circle cx="15" cy="12" r="6" fill="#edf3fa"/>
    <path d="M4 30c0-6.2 4.9-10 11-10s11 3.8 11 10H4z" fill="#edf3fa"/>
    <circle cx="31" cy="10" r="7" fill="#ffffff"/>
    <path d="M18 32c0-7.2 5.8-12 13-12s13 4.8 13 12H18z" fill="#ffffff"/>
  </svg>`,

  gearIcon: `<svg viewBox="0 0 44 44" fill="none" style="width:100%;height:100%;">
    <path d="M18.6 3h6.8l1 5.4a14 14 0 0 1 3.8 1.6l4.7-3.1 4.8 4.8-3.1 4.7a14 14 0 0 1 1.6 3.8l5.4 1v6.8l-5.4 1a14 14 0 0 1-1.6 3.8l3.1 4.7-4.8 4.8-4.7-3.1a14 14 0 0 1-3.8 1.6l-1 5.4h-6.8l-1-5.4a14 14 0 0 1-3.8-1.6l-4.7 3.1-4.8-4.8 3.1-4.7a14 14 0 0 1-1.6-3.8L.4 25.4v-6.8l5.4-1a14 14 0 0 1 1.6-3.8L4.3 9.1l4.8-4.8 4.7 3.1a14 14 0 0 1 3.8-1.6l1-5.4z" fill="#e8eef6" transform="translate(0,0) scale(0.95) translate(1,1)"/>
    <circle cx="22" cy="22" r="7.2" fill="#0d3559"/>
  </svg>`,
};

// Isometric 3D BUSINESS Hero Illustration matching the exact starting screen (brighter!)
export function makeHomeHeroSVG() {
  return `<svg viewBox="0 0 420 295" fill="none" style="width:100%;height:auto;display:block;overflow:visible;">
    <defs>
      <linearGradient id="titleFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f7f9ff"/>
        <stop offset="100%" stop-color="#cfd8ff"/>
      </linearGradient>
      <linearGradient id="lawnGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#84e822"/>
        <stop offset="100%" stop-color="#48b308"/>
      </linearGradient>
      <linearGradient id="bldgFront" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffa726"/>
        <stop offset="100%" stop-color="#ef6c00"/>
      </linearGradient>
      <linearGradient id="bldgSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f57c00"/>
        <stop offset="100%" stop-color="#c44500"/>
      </linearGradient>
      <linearGradient id="deckRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ff6b2b"/>
        <stop offset="100%" stop-color="#d81f1f"/>
      </linearGradient>
      <linearGradient id="dieGoldTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff176"/>
        <stop offset="100%" stop-color="#ffd54f"/>
      </linearGradient>
      <linearGradient id="dieGoldSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffca28"/>
        <stop offset="100%" stop-color="#f59e00"/>
      </linearGradient>
      <filter id="heroShadow" x="-15%" y="-15%" width="130%" height="145%">
        <feDropShadow dx="0" dy="9" stdDeviation="6.5" flood-color="#050a14" flood-opacity="0.6"/>
      </filter>
    </defs>

    <!-- Arched chunky BUSINESS logo -->
    <g filter="url(#heroShadow)">
      <path id="bizArc" d="M 38 78 Q 210 46 382 78" fill="none"/>
      <text font-family="'Arial Black','Roboto Black',Impact,sans-serif" font-size="68" font-weight="900" letter-spacing="1.5" text-anchor="middle" stroke="#5b18b8" stroke-width="14" stroke-linejoin="round" fill="#5b18b8">
        <textPath href="#bizArc" startOffset="50%">BUSINESS</textPath>
      </text>
      <text font-family="'Arial Black','Roboto Black',Impact,sans-serif" font-size="68" font-weight="900" letter-spacing="1.5" text-anchor="middle" stroke="#7d2be8" stroke-width="6" stroke-linejoin="round" fill="url(#titleFill)" transform="translate(0,-5)">
        <textPath href="#bizArc" startOffset="50%">BUSINESS</textPath>
      </text>
      <text font-family="'Arial Black','Roboto Black',Impact,sans-serif" font-size="68" font-weight="900" letter-spacing="1.5" text-anchor="middle" fill="url(#titleFill)" transform="translate(0,-5)">
        <textPath href="#bizArc" startOffset="50%">BUSINESS</textPath>
      </text>
    </g>

    <!-- Isometric mini-board -->
    <g filter="url(#heroShadow)" transform="translate(0,12)">
      <!-- Thick white base edge -->
      <polygon points="210,276 28,176 210,82 392,176" fill="#cdd9e8"/>
      <polygon points="210,268 28,168 210,76 392,168" fill="#f7f9fc" stroke="#ffffff" stroke-width="2"/>

      <!-- Outer white tile divider lines -->
      <g stroke="#b7c8db" stroke-width="1.5">
        <line x1="73" y1="145" x2="112" y2="124"/>
        <line x1="118" y1="122" x2="158" y2="101"/>
        <line x1="258" y1="100" x2="298" y2="121"/>
        <line x1="305" y1="124" x2="345" y2="145"/>
        <line x1="73" y1="192" x2="112" y2="213"/>
        <line x1="118" y1="216" x2="158" y2="237"/>
        <line x1="262" y1="237" x2="302" y2="216"/>
        <line x1="308" y1="213" x2="347" y2="192"/>
      </g>

      <!-- Subtle property color accent strips near GO -->
      <polygon points="168,236 188,225 198,231 178,242" fill="#e91e63"/>
      <polygon points="252,236 232,225 222,231 242,242" fill="#00b0ff"/>
      <polygon points="266,228 246,217 256,211 276,222" fill="#ff9100"/>
      <polygon points="154,228 174,217 164,211 144,222" fill="#00c853"/>

      <!-- GO Corner -->
      <text x="210" y="246" text-anchor="middle" fill="#17385f" font-family="Arial Black,sans-serif" font-size="16" font-weight="900">GO</text>
      <path d="M222 256 L195 256 M202 250 L193 256 L202 262" stroke="#e52424" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Bright Emerald Center Lawn -->
      <polygon points="210,224 94,164 210,104 326,164" fill="url(#lawnGrad)" stroke="#ffffff" stroke-width="2"/>
      <polygon points="210,210 118,164 210,118 302,164" fill="rgba(255,255,255,0.12)"/>

      <!-- Left: Stack of green cash bills -->
      <g transform="translate(86,168) rotate(-26)">
        <rect x="0" y="8" width="66" height="34" rx="4" fill="#2fa332" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="0" y="3" width="66" height="34" rx="4" fill="#4cd137" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="4" y="6" width="58" height="28" rx="3" fill="#7be843"/>
        <rect x="10" y="11" width="46" height="18" rx="2" fill="#48b824"/>
        <ellipse cx="33" cy="20" rx="8" ry="6.5" fill="#b9f88d"/>
        <text x="33" y="24" text-anchor="middle" fill="#1c7a10" font-size="12" font-weight="900">₹</text>
      </g>

      <!-- Right: Slanted red-orange ? Chance card stack -->
      <g transform="translate(274,142) rotate(28)">
        <rect x="0" y="12" width="64" height="80" rx="6" fill="#dce5f0" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="0" y="7" width="64" height="80" rx="6" fill="#eef3f8" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="2" y="2" width="60" height="76" rx="6" fill="#ffffff"/>
        <rect x="6" y="6" width="52" height="68" rx="4" fill="url(#deckRed)"/>
        <text x="32" y="54" text-anchor="middle" fill="#fff59d" font-family="Arial Black,sans-serif" font-size="40" font-weight="900" transform="rotate(-12 32 42)">?</text>
      </g>

      <!-- Skyscraper 1 (Back-Left tall orange) -->
      <g transform="translate(166,78)">
        <polygon points="0,12 24,0 44,10 20,22" fill="#ffd54f"/>
        <polygon points="0,12 20,22 20,76 0,66" fill="url(#bldgSide)"/>
        <polygon points="20,22 44,10 44,64 20,76" fill="url(#bldgFront)"/>
        <g fill="#7a2600" opacity="0.82">
          <rect x="5" y="20" width="5" height="7"/><rect x="12" y="24" width="5" height="7"/>
          <rect x="5" y="33" width="5" height="7"/><rect x="12" y="37" width="5" height="7"/>
          <rect x="5" y="46" width="5" height="7"/><rect x="12" y="50" width="5" height="7"/>
          <rect x="25" y="25" width="5" height="7"/><rect x="34" y="21" width="5" height="7"/>
          <rect x="25" y="38" width="5" height="7"/><rect x="34" y="34" width="5" height="7"/>
          <rect x="25" y="51" width="5" height="7"/><rect x="34" y="47" width="5" height="7"/>
        </g>
      </g>

      <!-- Skyscraper 2 (Right tall orange) -->
      <g transform="translate(202,94)">
        <polygon points="0,12 24,0 44,10 20,22" fill="#ffe082"/>
        <polygon points="0,12 20,22 20,76 0,66" fill="url(#bldgSide)"/>
        <polygon points="20,22 44,10 44,64 20,76" fill="url(#bldgFront)"/>
        <g fill="#7a2600" opacity="0.82">
          <rect x="5" y="21" width="5" height="7"/><rect x="12" y="25" width="5" height="7"/>
          <rect x="5" y="34" width="5" height="7"/><rect x="12" y="38" width="5" height="7"/>
          <rect x="5" y="47" width="5" height="7"/><rect x="12" y="51" width="5" height="7"/>
          <rect x="25" y="26" width="5" height="7"/><rect x="34" y="21" width="5" height="7"/>
          <rect x="25" y="39" width="5" height="7"/><rect x="34" y="34" width="5" height="7"/>
          <rect x="25" y="52" width="5" height="7"/><rect x="34" y="47" width="5" height="7"/>
        </g>
      </g>

      <!-- Cute Cream House with Blue Roof -->
      <g transform="translate(154,132)">
        <polygon points="0,20 22,29 22,52 0,42" fill="#ffe082"/>
        <polygon points="22,29 44,18 44,41 22,52" fill="#fff5cc"/>
        <polygon points="-4,21 20,4 28,8 22,30" fill="#1e88e5"/>
        <polygon points="20,4 48,17 22,30" fill="#42a5f5"/>
        <rect x="8" y="33" width="6" height="12" fill="#1565c0" transform="skewY(22)"/>
        <rect x="29" y="32" width="7" height="7" fill="#64b5f6" transform="skewY(-24)"/>
      </g>

      <!-- Big Golden-Yellow 3D Die -->
      <g transform="translate(181,168)">
        <polygon points="28,0 56,14 28,28 0,14" fill="url(#dieGoldTop)" stroke="#fff59d" stroke-width="1"/>
        <polygon points="0,14 28,28 28,60 0,46" fill="url(#dieGoldSide)"/>
        <polygon points="28,28 56,14 56,46 28,60" fill="#f9a825"/>
        <!-- Top pips (3) -->
        <circle cx="28" cy="14" r="3.4" fill="#5d3200"/>
        <circle cx="17" cy="14" r="3.1" fill="#5d3200"/>
        <circle cx="39" cy="14" r="3.1" fill="#5d3200"/>
        <!-- Left pips (5) -->
        <circle cx="7" cy="24" r="2.8" fill="#4a2800"/>
        <circle cx="21" cy="31" r="2.8" fill="#4a2800"/>
        <circle cx="14" cy="36" r="2.8" fill="#4a2800"/>
        <circle cx="7" cy="40" r="2.8" fill="#4a2800"/>
        <circle cx="21" cy="47" r="2.8" fill="#4a2800"/>
        <!-- Right pips (4) -->
        <circle cx="36" cy="31" r="2.8" fill="#4a2800"/>
        <circle cx="49" cy="24" r="2.8" fill="#4a2800"/>
        <circle cx="36" cy="47" r="2.8" fill="#4a2800"/>
        <circle cx="49" cy="40" r="2.8" fill="#4a2800"/>
      </g>
    </g>
  </svg>`;
}

// 4 Exact Home Mode Card Illustrations matching screenshot (brighter!)
export const MODE_ART = {
  cpu: `<svg viewBox="0 0 120 76" fill="none" style="width:100%;height:100%;overflow:visible;">
    <!-- 3D magenta cube -->
    <g transform="translate(32,4)">
      <path d="M12 6 Q28 0 46 6 Q54 10 54 24 Q54 44 46 54 Q28 62 12 56 Q4 50 4 32 Q4 12 12 6z" fill="#c218d6" stroke="#f48fb1" stroke-width="2"/>
      <rect x="13" y="18" width="32" height="24" rx="4" fill="#9c14b5" stroke="#ea80fc" stroke-width="2"/>
      <rect x="18" y="23" width="22" height="14" rx="2" fill="#e040fb"/>
      <path d="M22 44h14M26 42v2M32 42v2" stroke="#f3e5f5" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <!-- Left floating purple badge -->
    <circle cx="16" cy="46" r="17" fill="#d52ee8" stroke="#f8bbd0" stroke-width="2"/>
    <rect x="7" y="38" width="18" height="12" rx="2" stroke="#fff" stroke-width="2" fill="none"/>
    <path d="M11 54h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <!-- Right floating purple badge -->
    <circle cx="102" cy="52" r="13" fill="#ba1cd1" stroke="#f8bbd0" stroke-width="2"/>
    <rect x="95" y="46" width="14" height="9" rx="1.5" stroke="#fff" stroke-width="1.8" fill="none"/>
    <path d="M98 58h8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,

  local: `<svg viewBox="0 0 120 76" fill="none" style="width:100%;height:100%;overflow:visible;">
    <!-- 3D lime-green cube -->
    <g transform="translate(32,4)">
      <path d="M12 6 Q28 0 46 6 Q54 10 54 24 Q54 44 46 54 Q28 62 12 56 Q4 50 4 32 Q4 12 12 6z" fill="#63d610" stroke="#b9f6ca" stroke-width="2"/>
      <!-- Passing hands icon -->
      <path d="M15 24c4-6 12-5 14 2l3 9-7 3-4-7-6 1z" fill="#1b7f0a"/>
      <path d="M43 39c-4 6-12 5-14-2l-3-9 7-3 4 7 6-1z" fill="#239612"/>
    </g>
    <!-- Left green circle -->
    <circle cx="16" cy="50" r="16" fill="#27c218" stroke="#b9f6ca" stroke-width="2"/>
    <path d="M11 45c2 8 6 12 12 12" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
    <!-- Right phone badge -->
    <circle cx="102" cy="48" r="16" fill="#23bf12" stroke="#b9f6ca" stroke-width="2"/>
    <rect x="94" y="36" width="16" height="24" rx="3" stroke="#fff" stroke-width="2.2" fill="#138c09"/>
    <path d="M99 48h6M101 45l-3 3 3 3" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  online: `<svg viewBox="0 0 120 76" fill="none" style="width:100%;height:100%;overflow:visible;">
    <!-- Glowing translucent sky-blue 3D cube -->
    <g transform="translate(32,4)">
      <path d="M12 6 Q28 0 46 6 Q54 10 54 24 Q54 44 46 54 Q28 62 12 56 Q4 50 4 32 Q4 12 12 6z" fill="#4fc3f7" stroke="#b3e5fc" stroke-width="2.4" opacity="0.92"/>
      <circle cx="29" cy="31" r="15" stroke="#0277bd" stroke-width="2.2" fill="rgba(255,255,255,0.22)"/>
      <ellipse cx="29" cy="31" rx="7" ry="15" stroke="#0277bd" stroke-width="1.8" fill="none"/>
      <line x1="14" y1="31" x2="44" y2="31" stroke="#0277bd" stroke-width="1.8"/>
    </g>
    <!-- Left blue user bubble -->
    <circle cx="16" cy="50" r="14" fill="#1976d2" stroke="#fff" stroke-width="2"/>
    <rect x="9" y="42" width="14" height="12" rx="2" fill="#fff"/>
    <circle cx="16" cy="46.5" r="2.5" fill="#1976d2"/>
    <path d="M12 52c1-2.5 7-2.5 8 0" fill="#1976d2"/>
    <!-- Right dashed blue double-user badge -->
    <circle cx="101" cy="46" r="19" stroke="#fff" stroke-width="2" stroke-dasharray="5 3" fill="#1e88e5"/>
    <rect x="89" y="38" width="12" height="11" rx="2" fill="#fff"/>
    <rect x="102" y="42" width="11" height="10" rx="2" fill="#fff"/>
    <circle cx="95" cy="42.5" r="2" fill="#1565c0"/>
    <circle cx="107.5" cy="46" r="1.8" fill="#1565c0"/>
  </svg>`,

  friends: `<svg viewBox="0 0 120 76" fill="none" style="width:100%;height:100%;overflow:visible;">
    <!-- Sunny golden-yellow 3D cube -->
    <g transform="translate(32,4)">
      <path d="M12 6 Q28 0 46 6 Q54 10 54 24 Q54 44 46 54 Q28 62 12 56 Q4 50 4 32 Q4 12 12 6z" fill="#ffca28" stroke="#fff59d" stroke-width="2.2"/>
      <circle cx="29" cy="24" r="8" fill="#d99400"/>
      <path d="M15 47c2-9 26-9 28 0" fill="#d99400"/>
    </g>
    <!-- Left red heart-user circle -->
    <circle cx="15" cy="50" r="15" fill="#f0263f" stroke="#ffcdd2" stroke-width="2"/>
    <path d="M15 58l-6.5-6a4.3 4.3 0 0 1 6-6.2l.5.5.5-.5a4.3 4.3 0 0 1 6 6.2L15 58z" fill="#fff"/>
    <circle cx="15" cy="48.5" r="2" fill="#e53935"/>
    <!-- Right red heart-user circle -->
    <circle cx="103" cy="44" r="16" fill="#f0263f" stroke="#ffcdd2" stroke-width="2"/>
    <path d="M103 52l-6.8-6.2a4.5 4.5 0 0 1 6.3-6.5l.5.5.5-.5a4.5 4.5 0 0 1 6.3 6.5L103 52z" fill="#fff"/>
    <circle cx="103" cy="42.5" r="2.2" fill="#e53935"/>
  </svg>`,
};

// Glossy 3D chess-style pawn icon — bright white rim, zero black!
export function makePawnSVG(color = '#e53935', cls = 'pawn-ico') {
  const id = 'pg_' + color.replace('#', '');
  return `<svg viewBox="0 0 28 38" class="${cls}" fill="none">
    <defs>
      <radialGradient id="${id}" cx="36%" cy="28%" r="74%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.88"/>
        <stop offset="35%" stop-color="${color}"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0.92"/>
      </radialGradient>
    </defs>
    <ellipse cx="14" cy="34.5" rx="10.2" ry="2.8" fill="rgba(5,10,20,0.48)"/>
    <path d="M4.5 31.5c0-4.2 3.2-7 6-11.2l-.7-4.3h8.4l-.7 4.3c2.8 4.2 6 7 6 11.2 0 2.5-4.3 3.5-9.5 3.5s-9.5-1-9.5-3.5z" fill="url(#${id})" stroke="#ffffff" stroke-width="1.8"/>
    <ellipse cx="14" cy="16.2" rx="6.2" ry="2.1" fill="${color}" stroke="#ffffff" stroke-width="1.4"/>
    <circle cx="14" cy="9.2" r="6.8" fill="url(#${id})" stroke="#ffffff" stroke-width="1.8"/>
    <ellipse cx="11.2" cy="6.6" rx="2.2" ry="1.3" transform="rotate(-25 11.2 6.6)" fill="rgba(255,255,255,0.88)"/>
  </svg>`;
}

// Crisp bright stacked green cash bundle icon (zero black!)
export function makeCashSVG(cls = 'cash-ico') {
  return `<svg viewBox="0 0 42 26" class="${cls}" fill="none">
    <rect x="2" y="7" width="38" height="17" rx="2.5" fill="#2ea836" stroke="#ffffff" stroke-width="1.3"/>
    <rect x="2" y="4" width="38" height="16" rx="2.5" fill="#46cc40" stroke="#ffffff" stroke-width="1.3"/>
    <rect x="4" y="2" width="34" height="15" rx="2" fill="#82ee4d" stroke="#2e8b22" stroke-width="1.2"/>
    <rect x="7" y="4.5" width="28" height="10" rx="1" fill="#52cf28"/>
    <ellipse cx="21" cy="9.5" rx="4.4" ry="3.8" fill="#d0ff9e"/>
    <text x="21" y="12.2" text-anchor="middle" fill="#177a0e" font-size="7.5" font-weight="900" font-family="Arial">₹</text>
    <rect x="17.5" y="2" width="7" height="22" fill="#ffda36" fill-opacity="0.92" stroke="#d89200" stroke-width="0.9"/>
  </svg>`;
}

// Multi-canopy 3D SVG tree cluster matching center lawn art
export function makeTreeSVG(variant = 0) {
  const palettes = [
    ['#8bd62c', '#47940c', '#205204'],
    ['#7ec826', '#3f860a', '#1c4704'],
    ['#95de34', '#509e0e', '#245c05'],
  ];
  const [hi, mid, lo] = palettes[variant % palettes.length];
  const id = `tr_${variant}`;
  return `<svg viewBox="0 0 64 56" fill="none" style="width:100%;height:100%;overflow:visible;">
    <defs>
      <radialGradient id="${id}_a" cx="32%" cy="28%" r="72%">
        <stop offset="0%" stop-color="${hi}"/><stop offset="52%" stop-color="${mid}"/><stop offset="100%" stop-color="${lo}"/>
      </radialGradient>
    </defs>
    <ellipse cx="38" cy="43" rx="23" ry="13.5" fill="rgba(4,12,4,0.58)"/>
    <circle cx="21" cy="30" r="13.5" fill="url(#${id}_a)"/>
    <circle cx="42" cy="31" r="12.5" fill="url(#${id}_a)"/>
    <circle cx="31" cy="21" r="15" fill="url(#${id}_a)"/>
    <circle cx="26" cy="17" r="4.8" fill="rgba(225,250,165,0.42)"/>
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
  return `<div class="die-slot" id="${id}-slot">
    <div class="die-shadow" id="${id}-shadow"></div>
    <div class="die-stage" id="${id}-stage">
      <div class="die-cube" id="${id}">
        <div class="die-face face-1">${facePipsHTML(1)}</div>
        <div class="die-face face-2">${facePipsHTML(2)}</div>
        <div class="die-face face-3">${facePipsHTML(3)}</div>
        <div class="die-face face-4">${facePipsHTML(4)}</div>
        <div class="die-face face-5">${facePipsHTML(5)}</div>
        <div class="die-face face-6">${facePipsHTML(6)}</div>
      </div>
    </div>
  </div>`;
}

const lastDieAngles = new Map();

export function setDieFace(cubeEl, value, extraX = 0, extraY = 0) {
  if (!cubeEl) return;
  const rot = FACE_ROTATIONS[value] || FACE_ROTATIONS[1];
  const rx = rot.x + extraX;
  const ry = rot.y + extraY;
  cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  lastDieAngles.set(cubeEl.id, { x: rot.x, y: rot.y });
}

/**
 * Upgraded physics-driven 3D tumbling dice animation:
 * - Shadow lives outside preserve-3d (zero z-clipping!)
 * - Starts smoothly from each die's previous resting face (zero snap!)
 * - Separates vertical toss/bounce onto .die-stage from pure rigid-cube 3D rotation on .die-cube
 * - Always lands flat on the exact CSPRNG face value
 */
export function animateDice3D(d1, d2, isDouble = false) {
  return new Promise((resolve) => {
    const c1 = document.getElementById('die1');
    const c2 = document.getElementById('die2');
    const st1 = document.getElementById('die1-stage');
    const st2 = document.getElementById('die2-stage');
    const sh1 = document.getElementById('die1-shadow');
    const sh2 = document.getElementById('die2-shadow');
    const box = document.getElementById('dice-box');
    if (!c1 || !c2 || !st1 || !st2) return resolve();

    box?.classList.remove('ready');
    box?.classList.add('rolling-3d');
    sfx.dice();

    const start1 = lastDieAngles.get('die1') || FACE_ROTATIONS[1];
    const start2 = lastDieAngles.get('die2') || FACE_ROTATIONS[6];
    const end1 = FACE_ROTATIONS[d1] || FACE_ROTATIONS[1];
    const end2 = FACE_ROTATIONS[d2] || FACE_ROTATIONS[6];

    // Always add integer multiples of 360° so final angle equals exact target face
    const extraSpins = (dir, base) => dir * (base + (Math.random() > 0.5 ? 360 : 0));
    const tx1 = end1.x + extraSpins(1, 720);
    const ty1 = end1.y + extraSpins(1, 720);
    const tx2 = end2.x + extraSpins(-1, 720);
    const ty2 = end2.y + extraSpins(1, 1080);

    const dur = 900;

    // Rigid 3D rotation keyframes on .die-cube (never skews cube faces!)
    const rotFrames = (sx, sy, tx, ty, zTilt) => [
      { transform: `rotateX(${sx}deg) rotateY(${sy}deg) rotateZ(0deg)`, offset: 0 },
      { transform: `rotateX(${sx + (tx - sx) * 0.36}deg) rotateY(${sy + (ty - sy) * 0.34}deg) rotateZ(${zTilt}deg)`, offset: 0.24 },
      { transform: `rotateX(${sx + (tx - sx) * 0.58}deg) rotateY(${sy + (ty - sy) * 0.56}deg) rotateZ(${-zTilt * 0.65}deg)`, offset: 0.42 },
      { transform: `rotateX(${sx + (tx - sx) * 0.78}deg) rotateY(${sy + (ty - sy) * 0.76}deg) rotateZ(${zTilt * 0.45}deg)`, offset: 0.64 },
      { transform: `rotateX(${sx + (tx - sx) * 0.92}deg) rotateY(${sy + (ty - sy) * 0.91}deg) rotateZ(${-zTilt * 0.22}deg)`, offset: 0.82 },
      { transform: `rotateX(${sx + (tx - sx) * 0.985}deg) rotateY(${sy + (ty - sy) * 0.98}deg) rotateZ(${zTilt * 0.08}deg)`, offset: 0.93 },
      { transform: `rotateX(${tx}deg) rotateY(${ty}deg) rotateZ(0deg)`, offset: 1 },
    ];

    // Parabolic toss + multi-bounce arc on .die-stage
    const stageFrames = (driftX) => [
      { transform: `translate3d(0px, 0px, 0px) scale(1)`, offset: 0 },
      { transform: `translate3d(${driftX * 1.15}px, -54px, 0px) scale(1.16)`, offset: 0.2 },
      { transform: `translate3d(${driftX * 0.85}px, 2px, 0px) scale(0.98)`, offset: 0.36 },
      { transform: `translate3d(${driftX * 0.65}px, -28px, 0px) scale(1.08)`, offset: 0.5 },
      { transform: `translate3d(${driftX * 0.4}px, 1px, 0px) scale(0.99)`, offset: 0.63 },
      { transform: `translate3d(${driftX * 0.24}px, -13px, 0px) scale(1.04)`, offset: 0.73 },
      { transform: `translate3d(${driftX * 0.1}px, 0px, 0px) scale(1)`, offset: 0.82 },
      { transform: `translate3d(0px, -5px, 0px) scale(1.02)`, offset: 0.89 },
      { transform: `translate3d(0px, 0px, 0px) scale(1)`, offset: 1 },
    ];

    // Dark contact shadow synced tightly to toss height
    const shadowFrames = (driftX) => [
      { transform: `translateX(0px) scale(1)`, opacity: 0.72, offset: 0 },
      { transform: `translateX(${driftX * 1.15}px) scale(0.45)`, opacity: 0.22, offset: 0.2 },
      { transform: `translateX(${driftX * 0.85}px) scale(1.18)`, opacity: 0.85, offset: 0.36 },
      { transform: `translateX(${driftX * 0.65}px) scale(0.65)`, opacity: 0.38, offset: 0.5 },
      { transform: `translateX(${driftX * 0.4}px) scale(1.12)`, opacity: 0.78, offset: 0.63 },
      { transform: `translateX(${driftX * 0.24}px) scale(0.8)`, opacity: 0.52, offset: 0.73 },
      { transform: `translateX(${driftX * 0.1}px) scale(1.06)`, opacity: 0.75, offset: 0.82 },
      { transform: `translateX(0px) scale(0.9)`, opacity: 0.6, offset: 0.89 },
      { transform: `translateX(0px) scale(1)`, opacity: 0.72, offset: 1 },
    ];

    const opts = { duration: dur, easing: 'linear', fill: 'forwards' };
    const opts2 = { duration: dur, delay: 70, easing: 'linear', fill: 'forwards' };

    const a1 = c1.animate(rotFrames(start1.x, start1.y, tx1, ty1, -24), opts);
    const a2 = c2.animate(rotFrames(start2.x, start2.y, tx2, ty2, 26), opts2);
    const sa1 = st1.animate(stageFrames(-13), opts);
    const sa2 = st2.animate(stageFrames(13), opts2);
    sh1?.animate(shadowFrames(-13), opts);
    sh2?.animate(shadowFrames(13), opts2);

    Promise.all([a1.finished, a2.finished, sa1.finished, sa2.finished]).catch(() => {}).then(() => {
      try { a1.cancel(); a2.cancel(); sa1.cancel(); sa2.cancel(); } catch {}
      setDieFace(c1, d1);
      setDieFace(c2, d2);
      st1.style.transform = '';
      st2.style.transform = '';
      box?.classList.remove('rolling-3d');

      // Subtle tactile settle pop
      [st1, st2].forEach((st) => st.animate([
        { transform: 'scale(1.12)' },
        { transform: 'scale(0.97)', offset: 0.55 },
        { transform: 'scale(1)' },
      ], { duration: 240, easing: 'ease-out' }));

      if (box) {
        if (isDouble) {
          sfx.doubles();
          showFloatingBanner(box, `DOUBLES! (${d1} + ${d2} = ${d1 + d2})`, '#ffe047');
          burstParticles(box, ['#ffeb3b', '#69f0ae', '#ffffff', '#ff9800'], 14);
        } else {
          showFloatingBanner(box, `Rolled ${d1} + ${d2} = ${d1 + d2}`, '#ffffff');
        }
      }
      // Pause clearly so players read the dice result before piece starts moving
      setTimeout(resolve, isDouble ? 420 : 300);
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
   * Fluid 60fps parabolic hop engine:
   * - Precomputes all tile coordinates once (ZERO layout thrashing mid-hop!)
   * - True gravity parabola arc (4u(1-u)) with crisp anticipation, lean & landing squash
   * - Fires onPassGo() the EXACT instant the pawn touches GO so cash flies & rolls up immediately!
   */
  hopPath(state, playerId, from, to, { directJail = false, onPassGo = null, stepDir: forcedDir = null, avoidGo = false } = {}) {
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
        const dur = 680;
        const t0 = performance.now();
        const tick = (now) => {
          const u = Math.min(1, (now - t0) / dur);
          const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const x = startPt.x + (endPt.x - startPt.x) * ease;
          const y = startPt.y + (endPt.y - startPt.y) * ease;
          const arc = 4 * u * (1 - u);
          const lift = arc * 82;
          const tilt = Math.sin(u * Math.PI) * 26;
          const sc = 1 + arc * 0.42;
          entry.wrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          entry.body.style.transform = `translate3d(0, ${-lift}px, 0) rotate(${tilt}deg) scale(${sc})`;
          entry.shadow.style.transform = `scale(${1 - arc * 0.48})`;
          entry.shadow.style.opacity = String(0.62 - arc * 0.36);
          if (u < 1) {
            requestAnimationFrame(tick);
          } else {
            sfx.jail();
            this._spawnRipple(endPt.x, endPt.y, '#ff2e3b');
            shakeElement(this.board);
            flashJailCage(this.board);
            entry.body.style.transform = '';
            entry.shadow.style.transform = '';
            entry.shadow.style.opacity = '';
            this.syncInstant(state, player.id);
            setTimeout(resolve, 160);
          }
        };
        requestAnimationFrame(tick);
        return;
      }

      const fwd = (to - from + 40) % 40;
      const bwd = (from - to + 40) % 40;
      let stepDir = 1;
      if (forcedDir === -1 || forcedDir === 1) {
        stepDir = forcedDir;
      } else if (avoidGo) {
        // Always travel the side that never passes GO (tile 0)
        stepDir = to < from ? -1 : 1;
      } else {
        stepDir = bwd < fwd && bwd <= 5 ? -1 : 1;
      }
      const steps = stepDir === 1 ? fwd : bwd;
      if (steps <= 0 || steps > 40) return resolve();

      // Precompute exact path points once (zero layout reflow during animation!)
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const tid = (from + i * stepDir + 40) % 40;
        pts.push({ tid, ...this._tileCenter(tid, { ...player, inJail: false }, [player.id]) });
      }

      const hopDur = steps > 14 ? 95 : steps > 8 ? 125 : 155;
      const hopH = steps > 12 ? 24 : 32;
      let stepIdx = 0;
      let segStart = performance.now();
      let pauseUntil = 0;
      let lastTrail = 0;

      const spawnTrail = (x, y) => {
        const d = document.createElement('div');
        d.className = 'hop-trail';
        d.style.left = `${x}px`;
        d.style.top = `${y}px`;
        d.style.background = player.color;
        this.overlay.appendChild(d);
        setTimeout(() => d.remove(), 260);
      };

      const frame = (now) => {
        if (pauseUntil > 0) {
          if (now < pauseUntil) {
            requestAnimationFrame(frame);
            return;
          }
          pauseUntil = 0;
          segStart = now;
        }

        const p0 = pts[stepIdx];
        const p1 = pts[stepIdx + 1];
        const u = Math.min(1, (now - segStart) / hopDur);

        // Smooth horizontal progress + snappy parabolic vertical bounce
        const easeX = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const x = p0.x + (p1.x - p0.x) * easeX;
        const y = p0.y + (p1.y - p0.y) * easeX;
        const arc = 4 * u * (1 - u); // crisp gravity parabola 0 -> 1 -> 0
        const lift = arc * hopH;

        const dx = p1.x - p0.x;
        const dirSign = Math.abs(dx) < 2 ? (stepIdx % 2 === 0 ? 1 : -1) : (dx > 0 ? 1 : -1);

        // Anticipation squash at start, airy stretch at mid-hop, crisp cushion on touchdown
        let scX = 1;
        let scY = 1;
        if (u < 0.14) {
          const t = u / 0.14;
          scX = 1.12 - t * 0.22;
          scY = 0.88 + t * 0.28;
        } else if (u > 0.84) {
          const t = (u - 0.84) / 0.16;
          scX = 0.94 + t * 0.26;
          scY = 1.08 - t * 0.26;
        } else {
          scX = 0.92 + arc * 0.08;
          scY = 1.12 - arc * 0.04;
        }
        const tilt = Math.sin(u * Math.PI) * 11 * dirSign;

        entry.wrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        entry.body.style.transform = `translate3d(0, ${-lift}px, 0) rotate(${tilt}deg) scale(${scX}, ${scY})`;
        entry.shadow.style.transform = `scale(${1 - arc * 0.45})`;
        entry.shadow.style.opacity = String(0.62 - arc * 0.34);

        if (u > 0.28 && u < 0.76 && stepIdx % 2 === 0 && now - lastTrail > 150) {
          lastTrail = now;
          spawnTrail(x, y - lift * 0.35);
        }

        if (u < 1) {
          requestAnimationFrame(frame);
          return;
        }

        // Touchdown on tile p1!
        stepIdx += 1;
        sfx.step(stepIdx);
        const isLast = stepIdx >= steps;
        if (isLast || stepIdx % 3 === 0) {
          this._spawnRipple(p1.x, p1.y, isLast ? player.color : 'rgba(255,255,255,0.88)');
        }

        // Fire GO money fly & counter roll IMMEDIATELY mid-hop!
        const hitGo = p1.tid === 0 && stepDir === 1 && !avoidGo;
        if (hitGo) {
          const goEl = this.board.querySelector('[data-tid="0"]');
          if (goEl) {
            sfx.cash();
            showFloatingBanner(goEl, '+₹200 GO!', '#69f0ae');
            burstParticles(goEl, ['#ffeb3b', '#69f0ae', '#ffffff'], 16);
          }
          if (typeof onPassGo === 'function') onPassGo();
        }

        if (isLast) {
          // Crisp final landing bounce + settle
          entry.body.style.transform = '';
          entry.shadow.style.transform = '';
          entry.shadow.style.opacity = '';
          entry.body.animate([
            { transform: 'translate3d(0, 0, 0) scale(1.24, 0.78)' },
            { transform: 'translate3d(0, -7px, 0) scale(0.94, 1.08)', offset: 0.45 },
            { transform: 'translate3d(0, 1px, 0) scale(1.04, 0.96)', offset: 0.75 },
            { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
          ], { duration: 190, easing: 'ease-out' });
          pulseTile(this.board, to, player.color);
          setTimeout(() => {
            this.syncInstant(state, player.id);
            resolve();
          }, 210);
        } else {
          // Continuous buttery rhythm (brief celebration pause only when passing GO!)
          segStart = now;
          if (hitGo) pauseUntil = now + 140;
          requestAnimationFrame(frame);
        }
      };

      requestAnimationFrame(frame);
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
    ], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

    const flipAnim = inner.animate([
      { transform: 'rotateY(0deg)' },
      { transform: 'rotateY(90deg)', offset: 0.45 },
      { transform: 'rotateY(180deg)' },
    ], { duration: 560, delay: 130, easing: 'cubic-bezier(0.34, 1.56, 0.3, 1)', fill: 'forwards' });

    Promise.all([moveAnim.finished, flipAnim.finished]).catch(() => {}).then(() => {
      // Hold flipped card clearly on screen so players can read it effortlessly
      setTimeout(() => {
        flyer.remove();
        resolve();
      }, 300);
    });
  });
}

// ===== FLYING CASH BILLS, FLOATING +/- POPUPS, PARTICLES & CONFETTI =====
export function animateCashBills(fromEl, toEl, count = 3) {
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

    const curve = (i - count / 2) * 18;
    const anim = bill.animate([
      { transform: `translate(-50%, -50%) scale(0.5) rotate(${curve}deg)`, opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.45 - 38 + Math.abs(curve)}px)) scale(1.15) rotate(${-curve}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.6) rotate(${curve * 1.5}deg)`, opacity: 0 },
    ], { duration: 620, delay: i * 55, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });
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
    { transform: 'translate(-50%, 10px) scale(0.6)', opacity: 0 },
    { transform: 'translate(-50%, -18px) scale(1.12)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, -44px) scale(1)', opacity: 1, offset: 0.8 },
    { transform: 'translate(-50%, -66px) scale(0.92)', opacity: 0 },
  ], { duration: 1950, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  anim.finished.catch(() => {}).then(() => el.remove());
}

/**
 * Prominent readable center-board pill notice for rent, tax, jail, and card results
 */
export function showCenterNotice(text, tone = 'info', duration = 1750, { blocking = true } = {}) {
  return new Promise((resolve) => {
    document.querySelectorAll('.center-notice').forEach((n) => n.remove());
    const anchor = document.querySelector('.center') || document.body;
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `center-notice ${tone}`;
    el.textContent = text;
    el.style.left = `${r.left + r.width / 2}px`;
    el.style.top = `${r.top + r.height / 2}px`;
    document.body.appendChild(el);

    const anim = el.animate([
      { transform: 'translate(-50%, -40%) scale(0.7)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.06)', opacity: 1, offset: 0.14 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.84 },
      { transform: 'translate(-50%, -62%) scale(0.92)', opacity: 0 },
    ], { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    anim.finished.catch(() => {}).then(() => {
      el.remove();
      if (blocking) resolve();
    });
    if (!blocking) resolve();
  });
}

export function animateCashCounter(el, fromVal, toVal, dur = 520) {
  if (!el || fromVal === toVal) return;
  const diff = toVal - fromVal;
  const t0 = performance.now();
  const step = (now) => {
    const u = Math.min(1, (now - t0) / dur);
    const ease = 1 - Math.pow(1 - u, 3);
    const val = Math.round(fromVal + diff * ease);
    el.textContent = val < 0 ? `-₹ ${Math.abs(val)}` : `₹ ${val}`;
    el.classList.toggle('neg-cash', val < 0);
    if (u < 1) requestAnimationFrame(step);
    else {
      el.textContent = toVal < 0 ? `-₹ ${Math.abs(toVal)}` : `₹ ${toVal}`;
      el.classList.toggle('neg-cash', toVal < 0);
    }
  };
  requestAnimationFrame(step);
}

export function burstParticles(anchorEl, colors = ['#ffeb3b', '#69f0ae', '#42a5f5', '#ff7043'], count = 10) {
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

/**
 * Prominent animated thumbs up / thumbs down stamp directly on the board after a trade
 */
export function showTradeStamp(accepted, subtitle = '') {
  return new Promise((resolve) => {
    document.querySelectorAll('.trade-stamp').forEach((n) => n.remove());
    const anchor = document.querySelector('.center') || document.body;
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `trade-stamp ${accepted ? 'ok' : 'no'}`;
    el.innerHTML = `
      <div class="ts-thumb">${accepted ? '👍' : '👎'}</div>
      <div class="ts-label">${accepted ? 'TRADE ACCEPTED' : 'TRADE DENIED'}</div>
      ${subtitle ? `<div class="ts-sub">${subtitle}</div>` : ''}
    `;
    el.style.left = `${r.left + r.width / 2}px`;
    el.style.top = `${r.top + r.height / 2}px`;
    document.body.appendChild(el);

    if (accepted) {
      sfx.buy();
      burstParticles(anchor, ['#69f0ae', '#ffeb3b', '#ffffff'], 16);
    } else {
      sfx.pay();
    }

    const anim = el.animate([
      { transform: 'translate(-50%, -50%) scale(0.35) rotate(-14deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.12) rotate(3deg)', opacity: 1, offset: 0.16 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1, offset: 0.8 },
      { transform: 'translate(-50%, -62%) scale(0.92)', opacity: 0 },
    ], { duration: 2200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    anim.finished.catch(() => {}).then(() => {
      el.remove();
      resolve();
    });
  });
}

function flashJailCage(board) {
  const jail = board?.querySelector('.jail-box');
  if (!jail) return;
  jail.animate([
    { backgroundColor: '#e4ebf2' },
    { backgroundColor: '#e53935', offset: 0.25 },
    { backgroundColor: '#e4ebf2' },
  ], { duration: 680, easing: 'ease-out' });
}
