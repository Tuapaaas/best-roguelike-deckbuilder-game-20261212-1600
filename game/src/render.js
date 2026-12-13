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
  offering: 'M22 62 h56 l-8 26 H30 Z M50 12 C58 26 66 32 66 44 a16 16 0 1 1 -32 0 C34 32 44 24 50 12 Z M14 62 q36 -12 72 0 l-4 8 q-32 -10 -64 0 Z',
  tithe: 'M50 6 L86 30 L74 88 H26 L14 30 Z M50 26 C58 40 64 46 64 56 a14 14 0 1 1 -28 0 C36 46 44 38 50 26 Z',
  ashfall: 'M50 6 L84 20 V48 C84 70 68 86 50 94 C32 86 16 70 16 48 V20 Z M30 34 l6 6 M48 26 l6 6 M64 38 l6 6 M38 54 l6 6 M58 58 l6 6',
  ledger: 'M24 10 h44 l10 12 v68 H24 Z M34 30 h34 M34 46 h34 M34 62 h22 M58 66 C64 74 68 78 68 84 a8 8 0 1 1 -16 0 C52 78 56 72 58 66 Z',
  grave: 'M34 92 V40 a16 16 0 0 1 32 0 V92 Z M44 30 h12 M50 20 v20 M20 92 h60 v6 H20 Z M50 56 C56 66 60 70 60 78 a10 10 0 1 1 -20 0 C40 70 46 64 50 56 Z',
  pact: 'M50 88 C24 70 16 44 30 22 C36 34 42 38 48 40 C46 26 52 12 64 6 C62 22 68 32 78 38 C86 60 74 80 50 88 Z M38 58 a6 6 0 1 1 12 0 a6 6 0 1 1 -12 0 M56 58 a6 6 0 1 1 12 0 a6 6 0 1 1 -12 0',
  rekindle: 'M50 94 a34 34 0 1 1 30 -48 M82 24 v22 H60 M50 34 C58 48 66 54 66 66 a16 16 0 1 1 -32 0 C34 54 44 46 50 34 Z',
  cascade: 'M14 20 q18 10 36 0 t36 0 M14 44 q18 10 36 0 t36 0 M14 68 q18 10 36 0 t36 0 M50 84 l6 12 -6 6 -6 -6 Z',
  storm: 'M30 78 a20 16 0 1 1 8 -38 a24 20 0 1 1 34 10 a18 15 0 1 1 -6 28 Z M46 66 L34 90 h12 L40 98 L62 74 H50 L56 66 Z',
  ashheart: 'M50 88 C18 62 12 42 22 26 C30 14 46 16 50 30 C54 16 70 14 78 26 C88 42 82 62 50 88 Z M50 40 C56 50 60 54 60 62 a10 10 0 1 1 -20 0 C40 54 46 48 50 40 Z',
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
    <path d="M50 50 L6 6 L26 2 Z M50 50 L74 2 L94 8 Z M50 50 L98 40 L98 62 Z M50 50 L4 62 L2 40 Z" fill="hsl(${hue} 85% 60% / .13)"/>
    <circle cx="50" cy="50" r="40" fill="hsl(${hue} 80% 50% / .18)"/>
    <circle cx="50" cy="50" r="33" fill="none" stroke="hsl(${hue} 90% 70% / .35)" stroke-width="1.6" stroke-dasharray="4 5"/>
    <ellipse cx="50" cy="88" rx="26" ry="5" fill="#000" opacity=".45"/>
    <path d="${path}" fill="url(#g${icon}${hue})" stroke="hsl(${hue} 95% 78%)" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 22 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z M80 66 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" fill="hsl(${hue} 100% 82% / .9)"/>
    <rect x="2" y="2" width="96" height="96" rx="12" fill="none" stroke="hsl(${hue} 80% 65% / .5)" stroke-width="2"/>
  </svg>`;
}

function cardTags(card) {
  const fx = card.fx;
  const tags = [];
  if (fx.exhaust) tags.push('Exhaust');
  if (fx.exhaustHand || fx.dmgFromExhaust || fx.blockFromExhaust || fx.rekindle) tags.push('Ash');
  if (fx.chainBonus || fx.chainHits) tags.push('Chain');
  if (fx.burn || fx.doubleBurn || fx.dmgFromBurn) tags.push('Burn');
  return tags.slice(0, 2).map((t) => `<span class="card-tag tag-${t.toLowerCase()}">${t}</span>`).join('');
}

export function cardHtml(instance, opts = {}) {
  const card = resolveCard(instance);
  const rarity = RARITY_COLORS[card.rarity];
  const playable = opts.playable !== false;
  const selected = opts.selected ? ' selected' : '';
  const small = opts.small ? ' small' : '';
  const key = opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : '';
  const gems = { starter: '◆', common: '◆', uncommon: '◆◆', rare: '◆◆◆' }[card.rarity];
  const tags = cardTags(card);
  return `<div class="card type-${card.type} rarity-${card.rarity}${playable ? ' playable' : ' unplayable'}${selected}${small}"
      data-card-uid="${instance.uid || ''}" data-card-id="${card.id}" title="${esc(card.name)}">
    <div class="card-frame" style="--rarity:${rarity}">
      <div class="card-cost">${card.cost}</div>
      <div class="card-gems">${gems}</div>
      <div class="card-name">${esc(card.name)}${card.up ? '<span class="up-mark">+</span>' : ''}</div>
      <div class="card-art">${iconSvg(card.icon, card.hue, opts.small ? 44 : 56)}</div>
      <div class="card-type">${card.type} · ${card.rarity}</div>
      <div class="card-text">${esc(card.text)}</div>
      ${tags ? `<div class="card-tags">${tags}</div>` : ''}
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

// Relics with their names spelled out (map sidebar, combat strip).
export function relicNameList(relicIds) {
  if (!relicIds.length) return '<span class="no-relics">no relics yet</span>';
  return relicIds.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-name" style="--rh:${r.hue}" title="${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`;
  }).join('');
}

// ---- original foe silhouettes (layered SVG shapes, tinted by hue) ----
function foeBody(art, c, d, glow) {
  const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow}"/>`;
  switch (art) {
    case 'imp':
      return `<path d="M44 84 C26 78 14 62 16 44 C28 54 38 58 46 58 Z M96 84 C114 78 126 62 124 44 C112 54 102 58 94 58 Z" fill="${d}" opacity=".85"/>
        <path d="M60 118 C40 96 38 66 52 48 L34 22 L58 38 C64 30 76 30 82 38 L106 22 L88 48 C102 66 100 96 80 118 Z" fill="${c}"/>
        <path d="M52 48 L34 22 L58 38 M88 48 L106 22 L82 38" fill="none" stroke="${glow}" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="70" cy="102" rx="17" ry="15" fill="${glow}" opacity=".35"/>
        <path d="M56 96 q14 8 28 0 M58 108 q12 7 24 0" stroke="${d}" stroke-width="3" fill="none"/>
        <path d="M44 118 l-8 14 M96 118 l8 14" stroke="${d}" stroke-width="7" stroke-linecap="round"/>
        <path d="M96 116 q22 6 18 20 l-10 -6" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M50 58 l14 6 M90 58 l-14 6" stroke="${d}" stroke-width="4" stroke-linecap="round"/>
        ${eye(60, 70)}${eye(80, 70)}<circle cx="61" cy="68" r="1.4" fill="#fff"/><circle cx="81" cy="68" r="1.4" fill="#fff"/>
        <path d="M56 86 q14 10 28 0 l-6 10 h-16 Z" fill="#fff2d8"/><path d="M64 90 l3 7 4 -7 M76 90 l3 7 4 -7" fill="${d}"/>`;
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
      return `<path d="M24 66 L4 98 L22 108 L38 84 M116 66 L136 98 L118 108 L102 84" fill="${d}"/>
        <circle cx="14" cy="104" r="11" fill="${d}"/><circle cx="126" cy="104" r="11" fill="${d}"/>
        <path d="M38 132 V66 L24 52 L36 24 H104 L116 52 L102 66 V132 H84 V96 H56 V132 Z" fill="${c}"/>
        <path d="M36 24 H104 L116 52 L102 66 H38 L24 52 Z" fill="${d}" opacity=".55"/>
        <path d="M44 70 l12 14 -8 12 M96 72 l-10 12 8 14 M60 118 l8 -10" stroke="${glow}" stroke-width="3" fill="none" opacity=".85"/>
        <path d="M38 84 h64 M56 96 v36 M84 96 v36" stroke="${d}" stroke-width="4"/>
        <circle cx="70" cy="82" r="15" fill="none" stroke="${glow}" stroke-width="3" opacity=".7"/>
        <circle cx="70" cy="82" r="9" fill="${glow}"/><circle cx="70" cy="82" r="4" fill="#fff3c4"/>
        ${eye(56, 44, 5)}${eye(84, 44, 5)}
        <path d="M46 34 h48" stroke="${d}" stroke-width="6" stroke-linecap="round"/>
        <path d="M54 62 h32 M60 62 v6 M70 62 v6 M80 62 v6" stroke="${glow}" stroke-width="4" stroke-linecap="round"/>`;
    case 'witch':
      return `<path d="M70 2 L100 52 L40 52 Z" fill="${d}"/>
        <path d="M52 34 h36 l4 10 H48 Z" fill="${glow}" opacity=".85"/>
        <ellipse cx="70" cy="54" rx="46" ry="9" fill="${d}"/><ellipse cx="70" cy="52" rx="46" ry="8" fill="${c}"/>
        <path d="M50 58 C44 76 46 92 40 106 L52 100 C50 84 52 70 56 60 Z M90 58 C96 76 94 92 100 106 L88 100 C90 84 88 70 84 60 Z" fill="#241423"/>
        <circle cx="70" cy="72" r="17" fill="#e8b48c"/>
        <path d="M48 84 C40 104 34 118 26 134 H114 C106 118 100 104 92 84 C82 76 58 76 48 84 Z" fill="${c}"/>
        <path d="M58 92 L70 112 L82 92 L76 88 L70 100 L64 88 Z" fill="${glow}" opacity=".8"/>
        <path d="M34 128 q36 -10 72 0" stroke="${d}" stroke-width="5" fill="none"/>
        ${eye(63, 71, 3.2)}${eye(77, 71, 3.2)}
        <path d="M56 64 l10 3 M84 64 l-10 3" stroke="#241423" stroke-width="3" stroke-linecap="round"/>
        <path d="M63 82 q7 5 14 0" stroke="#7a2d16" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M118 134 L104 58" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
        <circle cx="103" cy="48" r="13" fill="${glow}" opacity=".3"/><circle cx="103" cy="48" r="8" fill="${glow}"/>
        <path d="M103 34 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1 Z" fill="#fff3c4"/>`;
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
      return `<path d="M14 74 L-8 118 L14 128 L30 96 M126 74 L148 118 L126 128 L110 96" fill="${d}"/>
        <circle cx="4" cy="124" r="13" fill="${d}"/><circle cx="136" cy="124" r="13" fill="${d}"/>
        <path d="M26 140 V70 L10 50 L30 18 L52 34 L70 8 L88 34 L110 18 L130 50 L114 70 V140 H92 V104 H48 V140 Z" fill="${c}"/>
        <path d="M30 18 L52 34 L70 8 L88 34 L110 18 L118 40 L70 26 L22 40 Z" fill="${glow}" opacity=".55"/>
        <path d="M26 70 L10 50 L30 18 M114 70 L130 50 L110 18" fill="none" stroke="${glow}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M36 84 l14 12 -9 14 M104 84 l-14 12 9 14 M48 124 l10 -12 M92 124 l-10 -12" stroke="${glow}" stroke-width="3.5" fill="none"/>
        <path d="M30 96 q40 14 80 0" stroke="${d}" stroke-width="6" fill="none"/>
        <circle cx="38" cy="102" r="4" fill="${glow}"/><circle cx="70" cy="108" r="4" fill="${glow}"/><circle cx="102" cy="102" r="4" fill="${glow}"/>
        <path d="M42 44 l18 7 M98 44 l-18 7" stroke="${d}" stroke-width="6" stroke-linecap="round"/>
        ${eye(54, 56, 6)}${eye(86, 56, 6)}<circle cx="56" cy="54" r="2" fill="#fff"/><circle cx="88" cy="54" r="2" fill="#fff"/>
        <path d="M44 74 q26 14 52 0 l-9 14 H53 Z" fill="#fff2d8"/>
        <path d="M56 79 l4 9 5 -8 M74 80 l4 9 5 -8" fill="${d}"/>
        <circle cx="70" cy="98" r="18" fill="${glow}" opacity=".28"/>
        <circle cx="70" cy="98" r="12" fill="${glow}"/><circle cx="70" cy="98" r="5.5" fill="#fff3c4"/>`;
    case 'sprite':
      return `<path d="M46 66 C28 58 16 42 20 24 C32 36 42 42 50 44 Z M94 66 C112 58 124 42 120 24 C108 36 98 42 90 44 Z" fill="${glow}" opacity=".5"/>
        <path d="M70 26 C94 26 106 48 102 76 L112 122 L92 104 L80 128 L68 106 L54 128 L44 104 L28 122 L38 76 C34 48 46 26 70 26 Z" fill="${c}"/>
        <path d="M52 34 q18 -10 36 0" stroke="${glow}" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${eye(58, 62, 5)}${eye(82, 62, 5)}<circle cx="59" cy="60" r="1.6" fill="#fff"/><circle cx="83" cy="60" r="1.6" fill="#fff"/>
        <ellipse cx="70" cy="84" rx="8" ry="11" fill="#10131c"/>
        <circle cx="46" cy="78" r="6" fill="${glow}" opacity=".45"/><circle cx="94" cy="78" r="6" fill="${glow}" opacity=".45"/>
        <path d="M40 96 q-14 8 -20 2 M100 96 q14 8 20 2" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    case 'warden':
      return `<path d="M40 134 V62 L30 40 L44 14 H96 L110 40 L100 62 V134 H84 V100 H56 V134 Z" fill="${c}"/>
        <path d="M44 14 H96 L110 40 L100 62 H40 L30 40 Z" fill="${d}" opacity=".6"/>
        <path d="M52 44 h36 M70 32 v24" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
        ${eye(58, 50, 4)}${eye(82, 50, 4)}
        <path d="M34 78 q36 18 72 0 M34 96 q36 18 72 0" stroke="${glow}" stroke-width="4" fill="none" stroke-dasharray="7 5"/>
        <rect x="60" y="82" width="20" height="24" rx="4" fill="${d}" stroke="${glow}" stroke-width="2.5"/>
        <circle cx="70" cy="92" r="4.5" fill="${glow}"/><path d="M70 95 v6" stroke="${glow}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M108 134 L120 52 M120 52 l10 -14 M120 52 l-12 -10" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="32" cy="66" r="10" fill="${d}"/><circle cx="108" cy="66" r="10" fill="${d}"/>`;
    case 'acolyte':
      return `<path d="M70 8 C92 8 102 28 98 48 L110 134 H30 L42 48 C38 28 48 8 70 8 Z" fill="${c}"/>
        <path d="M70 8 C92 8 102 28 98 48 L110 134 H30 L42 48 C38 28 48 8 70 8 Z" fill="none" stroke="${glow}" stroke-width="2.5" opacity=".6"/>
        <circle cx="70" cy="44" r="18" fill="#1c1020"/>
        ${eye(63, 44, 3.4)}${eye(77, 44, 3.4)}
        <path d="M54 62 q16 10 32 0 l-6 16 q-10 6 -20 0 Z" fill="${d}"/>
        <path d="M70 84 C78 96 84 102 84 112 a14 14 0 1 1 -28 0 C56 102 64 94 70 84 Z" fill="${glow}"/>
        <path d="M40 92 L16 112 M100 92 L124 72" stroke="${d}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="126" cy="68" r="11" fill="${glow}" opacity=".35"/><circle cx="126" cy="68" r="6.5" fill="${glow}"/>
        <path d="M38 126 q32 -9 64 0" stroke="${glow}" stroke-width="4" fill="none" opacity=".8"/>`;
    default:
      return `<circle cx="70" cy="76" r="52" fill="${c}"/>${eye(54, 68, 6)}${eye(86, 68, 6)}`;
  }
}

export function enemyArt(enemy, size = 128) {
  const h = enemy.hue;
  const c = `hsl(${h} 52% 34%)`;
  const d = `hsl(${h} 58% 22%)`;
  const glow = `hsl(${Math.min(55, h + 22)} 100% 64%)`;
  const gid = `foe-${enemy.art}-${h}`;
  return `<svg class="foe-svg" viewBox="0 0 140 142" width="${size}" height="${Math.round(size * 1.01)}" aria-hidden="true">
    <defs><radialGradient id="${gid}" cx="50%" cy="34%" r="78%">
      <stop offset="0%" stop-color="hsl(${h} 70% 52%)"/>
      <stop offset="58%" stop-color="hsl(${h} 55% 34%)"/>
      <stop offset="100%" stop-color="hsl(${h} 60% 18%)"/>
    </radialGradient></defs>
    <ellipse cx="70" cy="136" rx="48" ry="7" fill="#000" opacity=".55"/>
    <circle cx="70" cy="74" r="62" fill="hsl(${h} 85% 55% / .16)"/>
    <circle cx="70" cy="74" r="62" fill="none" stroke="hsl(${h} 90% 65% / .28)" stroke-width="2" stroke-dasharray="3 7"/>
    ${foeBody(enemy.art, `url(#${gid})`, d, glow)}
    <ellipse cx="52" cy="40" rx="26" ry="15" fill="#fff" opacity=".10"/>
  </svg>`;
}

export function heroArt(size = 150) {
  return `<svg class="hero-svg" viewBox="0 0 140 160" width="${size}" height="${Math.round(size * 1.14)}" aria-hidden="true">
    <defs><linearGradient id="hero-cloak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1f5a55"/><stop offset="55%" stop-color="#173f3d"/>
      <stop offset="100%" stop-color="#0d2624"/>
    </linearGradient></defs>
    <ellipse cx="70" cy="152" rx="44" ry="7" fill="#000" opacity=".55"/>
    <circle cx="70" cy="80" r="62" fill="#3fd0c9" opacity=".10"/>
    <path d="M70 8 C92 8 102 30 98 52 L108 146 L84 132 L70 150 L56 132 L32 146 L42 52 C38 30 48 8 70 8 Z" fill="url(#hero-cloak)"/>
    <path d="M70 8 C92 8 102 30 98 52 L108 146 L84 132 L70 150 L56 132 L32 146 L42 52 C38 30 48 8 70 8 Z" fill="none" stroke="#3fd0c9" stroke-width="2.5" opacity=".7"/>
    <path d="M46 62 C42 92 40 118 34 140 M94 62 C98 92 100 118 106 140" stroke="#0d2624" stroke-width="4" fill="none" opacity=".7"/>
    <circle cx="70" cy="42" r="19" fill="#f2c49b"/>
    <path d="M50 42 C47 20 60 9 70 9 C82 9 93 22 90 42 C86 30 80 25 70 25 C60 25 54 30 50 42 Z" fill="#2b1c14"/>
    <path d="M52 30 q18 -9 36 0" stroke="#ffb02e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="63" cy="44" r="2.8" fill="#1c1410"/><circle cx="77" cy="44" r="2.8" fill="#1c1410"/>
    <circle cx="64" cy="43" r=".9" fill="#fff"/><circle cx="78" cy="43" r=".9" fill="#fff"/>
    <path d="M57 38 l9 2 M83 38 l-9 2" stroke="#2b1c14" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M64 54 q6 4 12 0" stroke="#a85a34" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="55" cy="51" r="4" fill="#ff9a7a" opacity=".55"/><circle cx="85" cy="51" r="4" fill="#ff9a7a" opacity=".55"/>
    <path d="M48 64 q22 12 44 0 l-4 14 q-18 8 -36 0 Z" fill="#c2410c"/>
    <path d="M48 64 q22 12 44 0" stroke="#ffb02e" stroke-width="3" fill="none"/>
    <path d="M44 80 L96 80 L88 120 L52 120 Z" fill="#7a2d16"/>
    <path d="M44 80 L96 80 L93 92 L47 92 Z" fill="#93380f"/>
    <circle cx="70" cy="104" r="17" fill="#ffb02e" opacity=".25"/>
    <path d="M70 86 C78 98 84 104 84 113 a14 14 0 1 1 -28 0 C56 104 64 96 70 86 Z" fill="#ffb02e"/>
    <path d="M70 98 C74 104 77 107 77 112 a7 7 0 1 1 -14 0 C63 107 67 103 70 98 Z" fill="#fff3c4"/>
    <path d="M50 122 h40 l-2 9 H52 Z" fill="#3a2415"/><rect x="63" y="122" width="14" height="9" rx="2" fill="#ffb02e"/>
    <rect x="86" y="118" width="17" height="20" rx="4" fill="#5c3a1c" stroke="#ffb02e" stroke-width="1.6"/>
    <path d="M96 84 L128 40 L137 49 L107 97 Z" fill="#dfe6ec"/>
    <path d="M101 88 L130 48" stroke="#8fa3b0" stroke-width="2.5"/>
    <path d="M94 92 L108 104" stroke="#ffb02e" stroke-width="5" stroke-linecap="round"/>
    <path d="M44 86 L18 108 L26 118 L48 98 Z" fill="#173f3d"/>
    <circle cx="20" cy="112" r="13" fill="#3fd0c9" opacity=".3"/>
    <circle cx="20" cy="112" r="8" fill="#3fd0c9"/>
    <path d="M20 104 C24 110 27 112 27 117 a7 7 0 1 1 -14 0 C13 112 17 109 20 104 Z" fill="#e6fffc"/>
  </svg>`;
}

// Layered burning-tower interior: arched fire-lit windows, brick columns,
// hanging banners, braziers and a stone floor — pure inline SVG.
export function towerBackdrop() {
  const arch = (x, w, h, glow) => `
    <path d="M${x} 442 V${442 - h} a${w / 2} ${w / 2} 0 0 1 ${w} 0 V442 Z" fill="#160d12"/>
    <path d="M${x + 9} 442 V${442 - h + 4} a${w / 2 - 9} ${w / 2 - 9} 0 0 1 ${w - 18} 0 V442 Z" fill="${glow}"/>
    <path d="M${x + w / 2} ${442 - h - w / 2 + 12} V442 M${x + 9} ${442 - h + 70} h${w - 18}" stroke="#160d12" stroke-width="7"/>`;
  const bricks = (x) => Array.from({ length: 9 }, (_, i) =>
    `<rect x="${x}" y="${52 + i * 44}" width="54" height="34" rx="4" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3"/>`).join('');
  const banner = (x, color, glyph) => `
    <path d="M${x} 38 h64 v118 l-32 -24 l-32 24 Z" fill="${color}" opacity=".82"/>
    <path d="M${x} 38 h64 v14 h-64 Z" fill="#000" opacity=".3"/>
    <text x="${x + 32}" y="104" text-anchor="middle" font-size="34" fill="#ffe9c4" opacity=".9">${glyph}</text>`;
  const brazier = (x) => `
    <path d="M${x - 30} 402 h60 l-12 22 h-36 Z" fill="#2a1a12"/>
    <path d="M${x - 6} 424 h12 l6 18 h-24 Z" fill="#1c110a"/>
    <path d="M${x} 356 C${x + 14} 378 ${x + 22} 386 ${x + 22} 398 a22 15 0 1 1 -44 0 C${x - 22} 386 ${x - 12} 374 ${x} 356 Z" fill="#ff7a3c" opacity=".9"/>
    <path d="M${x} 376 C${x + 8} 388 ${x + 11} 392 ${x + 11} 398 a11 9 0 1 1 -22 0 C${x - 11} 392 ${x - 6} 386 ${x} 376 Z" fill="#ffd166"/>`;
  return `<svg class="tower-bg" viewBox="0 0 1280 480" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="win-fire" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#7a2410"/><stop offset="55%" stop-color="#c2410c"/>
        <stop offset="100%" stop-color="#ffb02e"/>
      </linearGradient>
      <linearGradient id="win-teal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0d2b33"/><stop offset="100%" stop-color="#1f6a66"/>
      </linearGradient>
      <linearGradient id="floor-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3a2418"/><stop offset="100%" stop-color="#120b08"/>
      </linearGradient>
    </defs>
    ${arch(120, 150, 300, 'url(#win-teal)')}
    ${arch(565, 150, 330, 'url(#win-fire)')}
    ${arch(1010, 150, 300, 'url(#win-fire)')}
    <circle cx="640" cy="96" r="30" fill="#ffd166" opacity=".85"/>
    <circle cx="640" cy="96" r="46" fill="#ffb02e" opacity=".22"/>
    ${bricks(18)}${bricks(1208)}${bricks(404)}${bricks(822)}
    ${banner(300, '#7a1f2b', '♨')}${banner(916, '#14524e', '✦')}
    <path d="M0 442 h1280 v38 H0 Z" fill="url(#floor-g)"/>
    <path d="M0 442 h1280 M120 461 h1040 M300 442 l-70 38 M520 442 l-30 38 M760 442 l30 38 M980 442 l70 38" stroke="#000" stroke-opacity=".45" stroke-width="3"/>
    <ellipse cx="640" cy="446" rx="520" ry="16" fill="#ff7a3c" opacity=".10"/>
    ${brazier(30)}${brazier(1250)}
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
