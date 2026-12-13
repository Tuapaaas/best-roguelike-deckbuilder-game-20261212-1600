// Rendering helpers: original inline-SVG art for cards, foes and the hero,
// plus HTML builders for cards, status chips and relic icons.
// Everything is generated locally — no images, no fonts, no network.

import { RARITY_COLORS, resolveCard } from './cards.js';
import { RELIC_BY_ID } from './relics.js';

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

const ICON_PATHS = {
  flame: 'M50 8 C62 30 78 40 78 62 a28 28 0 1 1 -56 0 C22 44 36 34 40 20 C44 30 48 34 52 36 C50 26 50 16 50 8 Z',
  inferno: 'M50 4 C66 28 84 38 84 64 a34 34 0 1 1 -68 0 C16 42 34 30 38 14 C44 26 48 30 54 32 C50 20 50 10 50 4 Z',
  wildfire: 'M30 90 C14 66 26 44 20 24 C34 36 38 44 40 54 C44 34 58 22 56 6 C72 24 90 38 86 62 a30 30 0 1 1 -56 28 Z',
  undying: 'M50 6 C60 26 76 36 76 58 a26 26 0 1 1 -52 0 C24 40 38 30 42 18 C46 28 50 32 54 34 C52 24 50 14 50 6 Z M50 46 l6 14 -6 8 -6 -8 Z',
  phoenix: 'M50 88 C30 70 18 52 20 30 C30 42 36 46 42 48 C38 32 44 16 56 8 C54 22 58 30 66 36 C72 28 76 20 78 12 C88 34 80 62 62 78 C58 82 54 86 50 88 Z',
  heart: 'M50 86 C20 62 12 44 20 28 C28 14 46 16 50 30 C54 16 72 14 80 28 C88 44 80 62 50 86 Z',
  shield: 'M50 8 L82 20 V48 C82 70 68 84 50 92 C32 84 18 70 18 48 V20 Z',
  ward: 'M50 6 L84 18 V50 C84 72 68 86 50 94 C32 86 16 72 16 50 V18 Z M50 26 L68 34 V52 C68 64 60 72 50 78 C40 72 32 64 32 52 V34 Z',
  bulwark: 'M14 88 V34 L30 34 V22 L44 22 V34 L56 34 V22 L70 22 V34 L86 34 V88 Z M42 88 V62 a8 8 0 0 1 16 0 V88 Z',
  dome: 'M10 78 a40 40 0 0 1 80 0 Z M6 86 h88 v6 H6 Z M50 22 v-10 M38 28 l-6 -8 M62 28 l6 -8',
  mirror: 'M50 8 a34 34 0 1 1 0 68 a34 34 0 1 1 0 -68 M38 78 L62 30 M30 62 L48 30',
  stance: 'M50 8 L78 30 L66 88 H34 L22 30 Z M50 30 L64 44 L58 74 H42 L36 44 Z',
  sword: 'M70 8 L84 22 L44 68 L34 58 Z M28 64 L40 76 L30 88 L18 76 Z M44 54 L58 68 L50 76 L36 62 Z',
  axe: 'M56 10 C76 16 86 34 82 54 L58 44 L58 90 H46 V40 C34 34 30 20 36 10 C42 16 48 18 56 10 Z',
  dart: 'M86 14 L40 60 L26 46 Z M40 60 L20 86 L14 70 L30 54 Z M58 30 L74 46 L62 58 L46 42 Z',
  lunge: 'M14 82 C34 60 56 38 84 16 L88 34 L70 38 L76 54 C54 62 34 74 14 82 Z',
  arc: 'M12 76 a52 52 0 0 1 76 -44 L82 16 L88 40 L64 38 a40 40 0 0 0 -40 34 Z',
  rampage: 'M18 84 L42 30 L54 52 L70 16 L84 84 L64 64 L50 82 L36 62 Z',
  colossus: 'M34 90 V40 L22 28 L34 12 H66 L78 28 L66 40 V90 H54 V58 H46 V90 Z M40 26 h6 v6 h-6 Z M54 26 h6 v6 h-6 Z',
  burst: 'M50 6 L58 34 L86 20 L66 44 L94 50 L66 58 L86 82 L58 68 L50 94 L42 68 L14 82 L34 58 L6 50 L34 44 L14 20 L42 34 Z',
  star: 'M50 6 L60 38 L94 38 L66 58 L76 92 L50 72 L24 92 L34 58 L6 38 L40 38 Z',
  sparks: 'M30 10 L38 34 L62 26 L44 44 L66 56 L40 58 L48 84 L32 62 L14 78 L24 52 L6 42 L28 36 Z M72 14 l4 12 12 2 -10 8 4 12 -10 -7 -10 7 4 -12 -10 -8 12 -2 Z',
  brand: 'M50 8 a42 42 0 1 1 0 84 a42 42 0 1 1 0 -84 M50 26 C58 40 66 46 66 58 a16 16 0 1 1 -32 0 C34 48 44 40 50 26 Z',
  coals: 'M18 74 a16 14 0 1 1 30 -6 a18 16 0 1 1 34 2 a14 12 0 1 1 -24 10 H34 a14 12 0 1 1 -16 -6 Z M40 44 C36 34 44 28 42 18 M60 46 C56 36 64 30 62 20',
  kindling: 'M16 78 L70 30 L80 42 L28 88 Z M24 62 L62 18 L72 28 L36 72 Z M60 66 L86 44 L92 56 L68 78 Z',
  fan: 'M50 88 L14 44 a50 50 0 0 1 72 0 Z M50 88 L28 34 M50 88 L50 26 M50 88 L72 34',
  veil: 'M50 8 C74 22 84 44 78 74 L64 62 L50 78 L36 62 L22 74 C16 44 26 22 50 8 Z M38 42 a5 5 0 1 1 10 0 a5 5 0 1 1 -10 0 M54 42 a5 5 0 1 1 10 0 a5 5 0 1 1 -10 0',
  crack: 'M30 8 L46 34 L36 48 L54 66 L44 92 L66 60 L54 44 L70 26 L58 8 L50 24 L40 12 Z',
  wind: 'M10 36 h52 a14 14 0 1 0 -14 -14 M6 56 h64 a14 14 0 1 1 -14 14 M14 76 h36',
  recycle: 'M50 12 a38 38 0 1 1 -34 22 M14 12 v24 h24 M50 88 a38 38 0 0 1 34 -22 M86 88 V64 H62',
  surge: 'M56 6 L22 56 H44 L38 94 L78 40 H54 Z',
  mantle: 'M50 8 L84 30 C80 58 68 80 50 92 C32 80 20 58 16 30 Z M50 30 C58 44 64 50 64 60 a14 14 0 1 1 -28 0 C36 50 44 42 50 30 Z',
  thorns: 'M50 92 C44 62 44 34 50 8 C56 34 56 62 50 92 Z M50 60 L26 44 L44 44 M50 44 L74 28 L56 28 M50 74 L30 66 L46 62',
  regen: 'M50 90 C30 70 26 44 38 18 C44 34 50 40 58 44 C56 30 62 16 76 8 C78 38 68 68 50 90 Z M50 90 V48',
};

export function iconSvg(icon, hue, size = 54) {
  const path = ICON_PATHS[icon] || ICON_PATHS.flame;
  return `<svg class="card-art-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <defs><radialGradient id="g${icon}${hue}" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="hsl(${hue} 90% 62%)"/>
      <stop offset="55%" stop-color="hsl(${hue} 75% 42%)"/>
      <stop offset="100%" stop-color="hsl(${(hue + 40) % 360} 70% 20%)"/>
    </radialGradient></defs>
    <rect x="2" y="2" width="96" height="96" rx="12" fill="hsl(${hue} 45% 14%)"/>
    <circle cx="50" cy="50" r="40" fill="hsl(${hue} 80% 50% / .18)"/>
    <path d="${path}" fill="url(#g${icon}${hue})" stroke="hsl(${hue} 95% 78%)" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`;
}

export function cardHtml(instance, opts = {}) {
  const card = resolveCard(instance);
  const rarity = RARITY_COLORS[card.rarity];
  const playable = opts.playable !== false;
  const selected = opts.selected ? ' selected' : '';
  const small = opts.small ? ' small' : '';
  const key = opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : '';
  return `<div class="card type-${card.type}${playable ? ' playable' : ' unplayable'}${selected}${small}"
      data-card-uid="${instance.uid || ''}" data-card-id="${card.id}" title="${esc(card.name)}">
    <div class="card-frame" style="--rarity:${rarity}">
      <div class="card-cost">${card.cost}</div>
      <div class="card-name">${esc(card.name)}${card.up ? '<span class="up-mark">+</span>' : ''}</div>
      <div class="card-art">${iconSvg(card.icon, card.hue, opts.small ? 44 : 56)}</div>
      <div class="card-type">${card.type} · ${card.rarity}</div>
      <div class="card-text">${esc(card.text)}</div>
      ${key}
    </div>
  </div>`;
}

export function statusChips(fighter) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="chip block-chip" title="Block">⛨ ${fighter.block}</span>`);
  if (fighter.burn > 0) chips.push(`<span class="chip burn-chip" title="Burn: takes this much damage each turn">♨ ${fighter.burn}</span>`);
  if (fighter.str > 0) chips.push(`<span class="chip str-chip" title="Strength">▲ ${fighter.str}</span>`);
  if (fighter.weak > 0) chips.push(`<span class="chip weak-chip" title="Weak: attacks deal 25% less">▼ ${fighter.weak}</span>`);
  if (fighter.vuln > 0) chips.push(`<span class="chip vuln-chip" title="Vulnerable: takes 50% more attack damage">✖ ${fighter.vuln}</span>`);
  if (fighter.regen > 0) chips.push(`<span class="chip regen-chip" title="Regen">✿ ${fighter.regen}</span>`);
  if (fighter.thorns > 0) chips.push(`<span class="chip thorn-chip" title="Thorns">✦ ${fighter.thorns}</span>`);
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

export function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const tone = pct > 50 ? 'hp-good' : pct > 25 ? 'hp-mid' : 'hp-low';
  return `<div class="hpbar ${cls}"><div class="hpfill ${tone}" style="width:${pct}%"></div>
    <span class="hptext">${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

export function relicRow(relicIds, big = false) {
  if (!relicIds.length) return '<span class="no-relics">no relics yet</span>';
  return relicIds.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic${big ? ' big' : ''}" style="--rh:${r.hue}" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
}

// ---- original foe silhouettes (layered SVG shapes, tinted by hue) ----
function foeBody(art, c, d, glow) {
  const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow}"/>`;
  switch (art) {
    case 'imp':
      return `<path d="M60 118 C40 96 38 66 52 48 L34 22 L58 38 C64 30 76 30 82 38 L106 22 L88 48 C102 66 100 96 80 118 Z" fill="${c}"/>
        <path d="M44 118 l-8 14 M96 118 l8 14" stroke="${d}" stroke-width="7" stroke-linecap="round"/>
        ${eye(60, 66)}${eye(80, 66)}<path d="M58 86 q12 8 24 0 l-5 8 h-14 Z" fill="#fff2d8"/>`;
    case 'hound':
      return `<path d="M18 92 C30 62 62 50 92 58 L118 40 L124 62 L104 78 C110 96 100 112 84 118 L80 134 H66 L64 118 H44 L40 134 H26 L30 108 C20 104 15 100 18 92 Z" fill="${c}"/>
        <path d="M20 84 C6 76 4 58 14 46 C18 62 24 70 32 76 Z" fill="${d}"/>${eye(106, 62, 4)}
        <path d="M104 76 l14 4 -12 6 Z" fill="#fff2d8"/>`;
    case 'beetle':
      return `<ellipse cx="70" cy="88" rx="48" ry="42" fill="${c}"/>
        <path d="M70 48 V130 M34 70 q36 16 72 0 M30 104 q40 14 80 0" stroke="${d}" stroke-width="5" fill="none"/>
        <path d="M52 44 C44 26 30 18 18 20 M88 44 C96 26 110 18 122 20" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>
        ${eye(56, 62, 5)}${eye(84, 62, 5)}`;
    case 'serpent':
      return `<path d="M30 132 C20 104 52 100 58 80 C64 60 40 52 48 34 C54 18 76 12 92 22 L112 12 L106 34 C116 52 104 72 86 74 C66 76 70 94 88 100 C104 106 104 126 92 132 Z" fill="${c}"/>
        <path d="M48 34 l-16 -8 M92 22 l20 -14" stroke="${d}" stroke-width="5" stroke-linecap="round"/>
        ${eye(78, 34, 5)}<path d="M104 44 l16 6 -14 6" stroke="${glow}" stroke-width="4" fill="none"/>`;
    case 'golem':
      return `<path d="M38 132 V66 L24 52 L36 24 H104 L116 52 L102 66 V132 H84 V96 H56 V132 Z" fill="${c}"/>
        <path d="M24 66 L6 96 L22 104 L36 82 M116 66 L134 96 L118 104 L104 82" fill="${d}"/>
        ${eye(56, 44, 5)}${eye(84, 44, 5)}<path d="M54 62 h32" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="70" cy="82" r="9" fill="${glow}"/>`;
    case 'witch':
      return `<path d="M70 6 L96 52 L44 52 Z" fill="${d}"/><ellipse cx="70" cy="54" rx="44" ry="9" fill="${d}"/>
        <path d="M48 60 C40 92 34 112 26 134 H114 C106 112 100 92 92 60 C80 52 60 52 48 60 Z" fill="${c}"/>
        ${eye(60, 74)}${eye(80, 74)}<path d="M118 134 L104 58" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
        <circle cx="103" cy="50" r="9" fill="${glow}"/>`;
    case 'knight':
      return `<path d="M46 134 V64 L34 44 L46 16 H94 L106 44 L94 64 V134 H80 V100 H60 V134 Z" fill="${c}"/>
        <path d="M70 16 C62 2 48 0 38 6 C50 10 56 16 58 26 Z" fill="${glow}"/>
        <path d="M50 44 h40 M70 34 v22" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
        <path d="M108 134 L122 40 L132 46 L122 134 Z" fill="${d}"/><circle cx="70" cy="78" r="10" fill="${glow}"/>`;
    case 'wraith':
      return `<path d="M70 12 C98 12 112 40 108 74 L116 128 L94 108 L82 132 L68 110 L54 132 L42 108 L24 128 L32 74 C28 40 42 12 70 12 Z" fill="${c}" opacity=".92"/>
        ${eye(56, 56, 6)}${eye(84, 56, 6)}<ellipse cx="70" cy="82" rx="9" ry="14" fill="#10131c"/>`;
    case 'brute':
      return `<path d="M30 134 C22 92 34 52 58 40 L50 16 L72 32 L94 16 L86 40 C110 52 120 92 112 134 H88 V104 H54 V134 Z" fill="${c}"/>
        <path d="M34 84 q36 14 72 0 M44 112 q26 10 52 0" stroke="${glow}" stroke-width="5" fill="none"/>
        ${eye(58, 58, 5)}${eye(84, 58, 5)}<path d="M54 76 l8 10 8 -10 8 10 8 -10" stroke="#fff2d8" stroke-width="4" fill="none"/>`;
    case 'kiln':
      return `<path d="M34 134 C26 92 36 56 54 42 V22 h32 v20 C104 56 114 92 106 134 Z" fill="${c}"/>
        <path d="M48 134 v-34 a22 22 0 0 1 44 0 v34 Z" fill="#1a0f0a"/>
        <path d="M70 78 C78 92 84 98 84 110 a14 14 0 1 1 -28 0 C56 98 64 90 70 78 Z" fill="${glow}"/>
        ${eye(52, 52)}${eye(88, 52)}<path d="M30 84 L8 104 M110 84 L132 104" stroke="${d}" stroke-width="9" stroke-linecap="round"/>`;
    case 'duelist':
      return `<path d="M52 134 L58 70 L44 44 L60 14 H84 L96 44 L84 70 L90 134 H76 L70 96 L64 134 Z" fill="${c}"/>
        <path d="M96 58 L134 22 L140 30 L104 70 Z" fill="${d}"/><path d="M44 58 L12 84 L18 94 L50 70 Z" fill="${d}"/>
        ${eye(63, 40)}${eye(79, 40)}<path d="M58 56 q12 6 24 0" stroke="${glow}" stroke-width="4" fill="none"/>`;
    case 'colossus':
      return `<path d="M26 140 V70 L10 50 L30 18 L52 34 L70 10 L88 34 L110 18 L130 50 L114 70 V140 H92 V104 H48 V140 Z" fill="${c}"/>
        <path d="M10 78 L-6 116 L14 124 L30 96 M130 78 L146 116 L126 124 L110 96" fill="${d}"/>
        ${eye(54, 52, 6)}${eye(86, 52, 6)}<path d="M48 72 q22 12 44 0 l-8 12 H56 Z" fill="#fff2d8"/>
        <circle cx="70" cy="96" r="13" fill="${glow}"/><circle cx="70" cy="96" r="6" fill="#fff3c4"/>`;
    default:
      return `<circle cx="70" cy="76" r="52" fill="${c}"/>${eye(54, 68, 6)}${eye(86, 68, 6)}`;
  }
}

export function enemyArt(enemy, size = 128) {
  const h = enemy.hue;
  const c = `hsl(${h} 52% 34%)`;
  const d = `hsl(${h} 58% 22%)`;
  const glow = `hsl(${Math.min(55, h + 22)} 100% 64%)`;
  return `<svg class="foe-svg" viewBox="0 0 140 142" width="${size}" height="${Math.round(size * 1.01)}" aria-hidden="true">
    <ellipse cx="70" cy="136" rx="46" ry="7" fill="#000" opacity=".45"/>
    <circle cx="70" cy="74" r="60" fill="hsl(${h} 85% 55% / .14)"/>
    ${foeBody(enemy.art, c, d, glow)}
  </svg>`;
}

export function heroArt(size = 150) {
  return `<svg class="hero-svg" viewBox="0 0 140 160" width="${size}" height="${Math.round(size * 1.14)}" aria-hidden="true">
    <ellipse cx="70" cy="152" rx="42" ry="7" fill="#000" opacity=".5"/>
    <path d="M70 8 C92 8 102 30 98 52 L108 146 L84 132 L70 150 L56 132 L32 146 L42 52 C38 30 48 8 70 8 Z" fill="#173f3d"/>
    <path d="M70 8 C92 8 102 30 98 52 L108 146 L84 132 L70 150 L56 132 L32 146 L42 52 C38 30 48 8 70 8 Z" fill="none" stroke="#3fd0c9" stroke-width="2.5" opacity=".65"/>
    <circle cx="70" cy="42" r="19" fill="#f2c49b"/>
    <path d="M50 40 C48 20 60 10 70 10 C82 10 92 22 90 40 C82 28 58 28 50 40 Z" fill="#2b1c14"/>
    <circle cx="63" cy="43" r="2.6" fill="#1c1410"/><circle cx="77" cy="43" r="2.6" fill="#1c1410"/>
    <path d="M44 78 L96 78 L88 118 L52 118 Z" fill="#7a2d16"/>
    <path d="M70 84 C78 96 84 102 84 112 a14 14 0 1 1 -28 0 C56 102 64 94 70 84 Z" fill="#ffb02e"/>
    <path d="M96 84 L126 44 L134 52 L106 96 Z" fill="#c8cfd6"/>
    <path d="M44 86 L18 108 L26 118 L48 98 Z" fill="#173f3d"/>
    <circle cx="20" cy="112" r="8" fill="#3fd0c9" opacity=".9"/>
  </svg>`;
}

export function emberField(count = 26) {
  let spans = '';
  for (let i = 0; i < count; i++) {
    const left = (i * 37.7) % 100;
    const size = 2 + (i % 4);
    const delay = (i % 9) * 0.9;
    const dur = 6 + (i % 5) * 1.7;
    spans += `<span class="ember" style="left:${left}%;width:${size}px;height:${size}px;animation-delay:-${delay}s;animation-duration:${dur}s"></span>`;
  }
  return `<div class="embers" aria-hidden="true">${spans}</div>`;
}
