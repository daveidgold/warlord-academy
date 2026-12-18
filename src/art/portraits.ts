/**
 * Storybook portraits: big, detailed head-and-shoulders pictures for story dialogue, the Team
 * menu and the question card. Same outlined cartoon style as the battle sprites, with more
 * detail: shaded skin, irises, brows, freckles or wrinkles, beards, embroidered wizard hats.
 * Everything is original and drawn in code so the game stays one file.
 */
import { heroSpec } from './sprites';

const INK = '#2a1c14';

type Hair = 'short' | 'bun' | 'updo' | 'sides' | 'long' | 'none';
type Hat = 'wizard' | 'laurel' | 'captain' | 'beret' | 'leaves' | 'none';
type Robe = 'plain' | 'wizard' | 'toga' | 'kimono' | 'shawl' | 'coat' | 'vest';

export interface Person {
  skin: string;
  hair: string;
  hairStyle: Hair;
  brow?: string;
  age: 'kid' | 'adult' | 'elder';
  eyes?: string; // iris colour
  beard?: 'long' | 'short';
  glasses?: boolean; // half-moon spectacles
  mask?: boolean;
  robe: string;
  robeStyle: Robe;
  trim: string;
  hat?: Hat;
  hatColor?: string;
  hatShade?: string;
  charm?: 'moon' | 'bolt' | 'eye' | 'stars';
  staff?: boolean;
  lips?: string;
  hairpin?: boolean;
}

const star = (x: number, y: number, r: number, fill: string) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="none"/>`;
};

/** Darken (k < 1) or lighten (k > 1) a #rrggbb colour. */
const tint = (hex: string, k: number) => '#' + [1, 3, 5].map((i) =>
  Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

function robeArt(p: Person, id: string): string {
  const base = `<path d="M22 222 Q26 170 70 158 L100 170 L130 158 Q174 170 178 222 Z" fill="url(#${id}r)"/>`;
  switch (p.robeStyle) {
    case 'wizard':
      return base + `<path d="M70 158 L100 204 L130 158 L120 152 L100 182 L80 152 Z" fill="${p.trim}"/>` + star(100, 192, 5, '#fff6c0');
    case 'toga':
      return base + `<path d="M60 162 Q96 182 120 222 L146 222 Q120 176 76 156 Z" fill="${tint(p.robe, 0.88)}"/><path d="M64 160 Q100 180 128 222" fill="none" stroke="${p.trim}" stroke-width="4"/>`;
    case 'kimono':
      return base + `<path d="M76 156 L104 210 L112 204 L88 156 Z" fill="#fff8ee"/><path d="M124 156 L100 196 L106 206 L134 160 Z" fill="${p.trim}"/><path d="M40 208 H160" stroke="${tint(p.robe, 0.6)}" stroke-width="10"/>`;
    case 'shawl':
      return base + `<path d="M36 186 Q60 160 100 168 Q140 160 164 186 L100 214 Z" fill="${p.trim}"/><path d="M60 182 l8 10 M80 186 l6 12 M120 186 l-6 12 M140 182 l-8 10" stroke="${tint(p.trim, 0.7)}" stroke-width="2.5"/>`;
    case 'coat':
      return base + `<path d="M74 156 L100 176 L126 156" fill="none" stroke="#fff" stroke-width="6"/><circle cx="92" cy="196" r="4" fill="${p.trim}"/><circle cx="108" cy="196" r="4" fill="${p.trim}"/><path d="M32 196 Q40 188 52 190 M168 196 Q160 188 148 190" stroke="${p.trim}" stroke-width="4" fill="none"/>`;
    case 'vest':
      return base + `<path d="M78 158 L100 178 L122 158 L118 222 H82 Z" fill="#f2e4c8"/><path d="M60 162 L150 222" stroke="#6a4424" stroke-width="7"/>`;
    default:
      return base + `<path d="M74 158 Q100 176 126 158" fill="none" stroke="${tint(p.robe, 0.5)}" stroke-width="4"/>`;
  }
}

function hairBack(p: Person): string {
  if (p.hairStyle === 'long' || (p.hat === 'wizard' && p.age === 'elder')) {
    return `<path d="M62 92 Q52 130 62 166 L76 160 Q66 126 72 98 Z M138 92 Q148 130 138 166 L124 160 Q134 126 128 98 Z" fill="${p.hair}"/>`;
  }
  return '';
}

function hairFront(p: Person): string {
  const c = p.hair;
  if (p.hat === 'wizard') return `<path d="M62 98 Q64 80 80 82 Q88 94 100 86 Q112 96 124 88 Q132 96 139 96 L138 82 Q100 64 62 84 Z" fill="${c}"/>`;
  switch (p.hairStyle) {
    case 'short': return `<path d="M60 104 Q56 62 100 58 Q146 60 140 104 Q134 84 122 82 Q112 92 98 84 Q84 94 72 86 Q64 92 60 104 Z" fill="${c}"/>`;
    case 'long': return `<path d="M60 108 Q54 60 100 58 Q146 60 140 108 Q132 82 112 80 Q100 86 88 80 Q68 82 60 108 Z" fill="${c}"/>`;
    case 'bun': return `<circle cx="100" cy="56" r="17" fill="${c}"/><path d="M62 102 Q58 64 100 62 Q142 64 138 102 Q130 80 100 78 Q70 80 62 102 Z" fill="${c}"/><path d="M88 58 Q100 50 112 58" fill="none" stroke="${tint(c, 0.75)}" stroke-width="2"/>`;
    case 'updo': return `<ellipse cx="100" cy="54" rx="24" ry="14" fill="${c}"/><path d="M62 104 Q58 62 100 60 Q142 62 138 104 Q132 78 100 76 Q68 78 62 104 Z" fill="${c}"/><path d="M80 70 Q100 62 120 70" fill="none" stroke="${tint(c, 1.4)}" stroke-width="2"/>`;
    case 'sides': return `<path d="M62 112 Q56 92 70 82 Q74 98 72 112 Z M138 112 Q144 92 130 82 Q126 98 128 112 Z" fill="${c}"/>`;
    default: return '';
  }
}

function hatArt(p: Person, id: string): string {
  const c = p.hatColor ?? '#5a2ea6';
  switch (p.hat) {
    case 'wizard': {
      const charm = p.charm === 'moon' ? `<path d="M150 13 a7 7 0 1 0 9 8 a5.5 5.5 0 1 1 -9 -8z" fill="#ffe066" stroke-width="2"/>`
        : p.charm === 'bolt' ? `<path d="M104 30 l-6 11 h8 l-6 12" fill="none" stroke="${p.trim}" stroke-width="3.5"/>`
          : p.charm === 'eye' ? `<ellipse cx="146" cy="12" rx="8" ry="5" fill="#fff" stroke-width="2"/><circle cx="146" cy="12" r="2.6" fill="${INK}" stroke="none"/>`
            : star(150, 14, 7, '#fff6c0');
      return `<path d="M62 80 Q76 46 90 24 Q104 4 132 4 Q148 4 156 16 Q138 10 126 20 Q116 32 120 52 Q126 70 138 80 Z" fill="url(#${id}h)"/>` +
        `<path d="M84 74 Q92 46 104 26" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5"/>` +
        `<ellipse cx="100" cy="80" rx="64" ry="13" fill="url(#${id}h)"/>` +
        `<path d="M66 74 Q100 86 134 74 L131 62 Q100 72 69 62 Z" fill="${p.trim}"/>` +
        `<rect x="94" y="66" width="13" height="12" rx="2" fill="#fff3b0" stroke-width="2.5"/>` +
        star(98, 44, 5, '#ffe066') + star(113, 26, 3.5, '#ffe066') + star(84, 58, 3, '#fff6c0') + charm;
    }
    case 'laurel':
      return Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (1.08 + i * 0.105), x = 100 + Math.cos(a) * 40, y = 102 + Math.sin(a) * 38;
        return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="3.6" transform="rotate(${((a * 180) / Math.PI + 60).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${c}" stroke-width="2"/>`;
      }).join('');
    case 'captain':
      return `<path d="M60 84 Q60 52 100 50 Q140 52 140 84 Z" fill="${c}"/><path d="M56 86 Q100 98 144 86 L142 78 Q100 90 58 78 Z" fill="#1a1a24"/>` +
        `<path d="M64 76 Q100 86 136 76" fill="none" stroke="${p.trim}" stroke-width="3"/><circle cx="100" cy="66" r="7" fill="${p.trim}" stroke-width="2"/><path d="M100 61 v10 M96 68 q4 4 8 0" stroke-width="1.6" fill="none"/>`;
    case 'beret':
      return `<path d="M58 86 Q56 58 104 56 Q150 58 146 82 Q140 92 100 88 Q66 90 58 86 Z" fill="${c}"/><path d="M60 84 Q100 96 144 82" fill="none" stroke="${p.trim}" stroke-width="4"/><path d="M132 62 q10 -14 22 -10 q-8 4 -14 14" fill="#e8384a" stroke-width="2"/>`;
    case 'leaves':
      return [-1, -0.5, 0, 0.5, 1].map((k) => {
        const x = 100 + k * 34, y = 76 + Math.abs(k) * 8;
        return `<path d="M${x} ${y} q ${-9 + k * 4} -14 ${k * 5} -22 q ${10 + k * 4} 9 ${-k * 5} 22 z" fill="#5fae3a" stroke-width="2.5"/>`;
      }).join('') + `<circle cx="108" cy="72" r="5" fill="#ff7aa8" stroke-width="2"/>`;
    default:
      return '';
  }
}

function faceArt(p: Person, chin: number): string {
  const elder = p.age === 'elder';
  const iris = p.eyes ?? '#3b82c4';
  const brow = p.brow ?? tint(p.hair, 0.8);
  let s = '';
  // eyes
  const ery = elder ? 7.5 : 9.5;
  s += `<ellipse cx="86" cy="111" rx="8.5" ry="${ery}" fill="#fff" stroke-width="2.5"/><ellipse cx="114" cy="111" rx="8.5" ry="${ery}" fill="#fff" stroke-width="2.5"/>`;
  s += `<g stroke="none"><circle cx="88" cy="112" r="${elder ? 5 : 6}" fill="${iris}"/><circle cx="116" cy="112" r="${elder ? 5 : 6}" fill="${iris}"/>` +
    `<circle cx="88" cy="112" r="${elder ? 2.6 : 3}" fill="#14142a"/><circle cx="116" cy="112" r="${elder ? 2.6 : 3}" fill="#14142a"/>` +
    `<circle cx="90.5" cy="109.5" r="1.9" fill="#fff"/><circle cx="118.5" cy="109.5" r="1.9" fill="#fff"/>` +
    `<circle cx="78" cy="127" r="7" fill="#ff7a7a" opacity="${elder ? 0.22 : 0.3}"/><circle cx="122" cy="127" r="7" fill="#ff7a7a" opacity="${elder ? 0.22 : 0.3}"/>`;
  if (p.age === 'kid') s += `<circle cx="80" cy="122" r="1.1" fill="#b07050"/><circle cx="84" cy="125" r="1.1" fill="#b07050"/><circle cx="76" cy="125" r="1.1" fill="#b07050"/><circle cx="120" cy="122" r="1.1" fill="#b07050"/><circle cx="116" cy="125" r="1.1" fill="#b07050"/><circle cx="124" cy="125" r="1.1" fill="#b07050"/>`;
  s += '</g>';
  if (elder) {
    // heavy lids, laugh lines and crow's feet
    s += `<path d="M77 108 Q86 101 95 108" fill="none" stroke-width="2.5"/><path d="M105 108 Q114 101 123 108" fill="none" stroke-width="2.5"/>` +
      `<path d="M73 108 l-5 -2 M73 112 l-5 1 M127 108 l5 -2 M127 112 l5 1 M82 88 Q100 84 118 88" fill="none" stroke="${tint(p.skin, 0.7)}" stroke-width="1.8"/>`;
  }
  // brows: bushy for elders
  s += elder
    ? `<path d="M74 98 Q80 90 88 94 Q92 90 97 96" fill="none" stroke="${brow}" stroke-width="6"/><path d="M103 96 Q108 90 112 94 Q120 90 126 98" fill="none" stroke="${brow}" stroke-width="6"/>`
    : `<path d="M76 96 Q86 90 96 95" fill="none" stroke="${brow}" stroke-width="4.5"/><path d="M104 95 Q114 90 124 96" fill="none" stroke="${brow}" stroke-width="4.5"/>`;
  // nose
  s += elder ? `<path d="M100 114 Q95 126 102 128 Q106 128 106 125" fill="none" stroke-width="2.5"/>` : `<path d="M100 115 Q96 124 101 126" fill="none" stroke-width="2.5"/>`;
  // beard / mouth
  if (p.beard === 'long') {
    s += `<path d="M68 120 Q64 172 86 204 Q100 222 114 204 Q136 172 132 120 Q120 ${chin - 8} 100 ${chin - 6} Q80 ${chin - 8} 68 120 Z" fill="${p.hair}"/>` +
      `<path d="M86 156 Q88 180 96 198 M114 156 Q112 180 104 198 M100 150 V200" fill="none" stroke="${tint(p.hair, 0.82)}" stroke-width="2"/>` +
      `<path d="M80 134 Q90 124 100 131 Q110 124 120 134 Q110 142 100 137 Q90 142 80 134 Z" fill="${p.hair}"/>`;
  } else if (p.beard === 'short') {
    s += `<path d="M66 116 Q66 152 100 ${chin + 4} Q134 152 134 116 Q124 136 100 138 Q76 136 66 116 Z" fill="${p.hair}"/>` +
      `<path d="M84 134 Q92 128 100 132 Q108 128 116 134 Q108 140 100 137 Q92 140 84 134 Z" fill="${p.hair}"/>`;
  } else if (p.mask) {
    s += `<path d="M64 118 L136 118 L134 136 Q100 ${chin + 4} 66 136 Z" fill="#2e2e3e"/><path d="M60 92 L140 92" stroke="#c0302a" stroke-width="7"/>`;
  } else {
    s += `<path d="M88 133 Q101 143 113 131 Q101 138 88 133 Z" fill="${p.lips ?? '#a63a3a'}" stroke-width="2.5"/>`;
  }
  if (p.glasses) {
    s += `<path d="M75 112 Q86 126 97 112 M103 112 Q114 126 125 112 M97 112 Q100 109 103 112" fill="#ffffff22" stroke="#d4b25a" stroke-width="2.5"/>`;
  }
  return s;
}

const cache = new Map<string, string>();

/** Head-and-shoulders picture of a person. `id` must be unique per look (used for gradients). */
export function personPortrait(id: string, p: Person): string {
  const hit = cache.get(id);
  if (hit) return hit;
  const chin = p.age === 'kid' ? 150 : 154;
  const hc = p.hatColor ?? '#5a2ea6';
  const out = `<svg class="person-portrait" viewBox="0 0 200 220" aria-hidden="true"><defs>
<radialGradient id="${id}s" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${tint(p.skin, 1.08)}"/><stop offset=".65" stop-color="${p.skin}"/><stop offset="1" stop-color="${tint(p.skin, 0.86)}"/></radialGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.robe}"/><stop offset="1" stop-color="${tint(p.robe, 0.62)}"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hc}"/><stop offset="1" stop-color="${p.hatShade ?? tint(hc, 0.5)}"/></linearGradient>
<radialGradient id="${id}o"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#aeeeff"/><stop offset="1" stop-color="#3aa8ff" stop-opacity="0"/></radialGradient>
</defs>
${p.staff ? `<circle cx="158" cy="104" r="30" fill="url(#${id}o)"/>` : ''}
<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
${p.staff ? `<path d="M171 222 L160 112" stroke-width="10"/><path d="M171 222 L160 112" stroke="#9a6638" stroke-width="5"/>` : ''}
${robeArt(p, id)}
<path d="M88 140 L88 162 Q100 170 112 162 L112 140 Z" fill="${tint(p.skin, 0.9)}"/>
${hairBack(p)}
<ellipse cx="63" cy="113" rx="8" ry="11" fill="${p.skin}"/><ellipse cx="137" cy="113" rx="8" ry="11" fill="${p.skin}"/>
<path d="M64 102 Q64 68 100 68 Q136 68 136 102 Q136 ${chin - 4} 100 ${chin} Q64 ${chin - 4} 64 102 Z" fill="url(#${id}s)"/>
${hairFront(p)}
${faceArt(p, chin)}
${hatArt(p, id)}
${p.hairpin ? `<path d="M118 50 L138 36" stroke-width="3"/><circle cx="138" cy="36" r="6" fill="#ff9ec7" stroke-width="2"/><circle cx="138" cy="36" r="2" fill="#ffe066" stroke="none"/>` : ''}
${p.staff ? `<circle cx="160" cy="104" r="8" fill="#e8fbff" stroke-width="2.5"/><path d="M150 116 Q148 100 156 94 M170 116 Q172 100 164 94" fill="none" stroke="#9a6638" stroke-width="3.5"/><ellipse cx="164" cy="172" rx="10" ry="9" fill="${p.skin}"/>` : ''}
</g></svg>`;
  cache.set(id, out);
  return out;
}

const WIZ: Record<string, { hat: string; shade: string; trim: string; charm: Person['charm'] }> = {
  mage: { hat: '#7448cc', shade: '#341a78', trim: '#f2c230', charm: 'moon' },
  sage: { hat: '#4aa6e8', shade: '#1d5c9c', trim: '#ffe24a', charm: 'bolt' },
  mystic: { hat: '#3f50b8', shade: '#1a2260', trim: '#f2c230', charm: 'eye' },
};

/** Head-and-shoulders picture of the hero for the given job (or role). */
export function heroPortrait(job: string, grown = false): string {
  const p = heroSpec(job, grown);
  const w = WIZ[job];
  return personPortrait(`pt-hero-${job || 'x'}${grown ? 'g' : ''}`, {
    skin: '#f2bd92', hair: p.hair ?? '#5a3a22', hairStyle: 'short', age: grown ? 'adult' : 'kid',
    robe: w ? w.hat : p.outfit, robeStyle: w ? 'wizard' : 'plain', trim: w?.trim ?? '#f2c230',
    hat: w ? 'wizard' : job === 'druid' ? 'leaves' : 'none', hatColor: w?.hat, hatShade: w?.shade, charm: w?.charm,
    staff: p.weapon === 'staff', mask: p.mask,
  });
}

/** Story characters who get a drawn portrait instead of an emoji. */
export const CAST: Record<string, Person> = {
  'Headmaster Oriel': {
    skin: '#f0c4a0', hair: '#f4f1ea', hairStyle: 'long', brow: '#ffffff', age: 'elder', eyes: '#5a8ad8', beard: 'long', glasses: true,
    robe: '#3a2a8a', robeStyle: 'wizard', trim: '#d8dcf0', hat: 'wizard', hatColor: '#4a32a8', hatShade: '#1e1450', charm: 'stars', staff: true,
  },
  'Elder Maren': { skin: '#f2c8a6', hair: '#d8d4d0', hairStyle: 'bun', brow: '#c8c4c0', age: 'elder', eyes: '#5f8f5a', robe: '#5f9a5a', robeStyle: 'shawl', trim: '#b8754a', lips: '#b85a5a' },
  'Elder Theon': { skin: '#e0ad84', hair: '#eeeeee', hairStyle: 'sides', brow: '#f4f4f4', age: 'elder', eyes: '#6a4a2a', beard: 'short', robe: '#f4f0e6', robeStyle: 'toga', trim: '#3f7fd0', hat: 'laurel', hatColor: '#7aa84a' },
  'Headwoman Aiko': { skin: '#f0c9a4', hair: '#cfcac8', hairStyle: 'bun', brow: '#b8b4b0', age: 'elder', eyes: '#3a2a20', robe: '#d8608a', robeStyle: 'kimono', trim: '#6a2a8a', hairpin: true, lips: '#b04a5a' },
  'Senator Livia': { skin: '#e8b48c', hair: '#3a2418', hairStyle: 'updo', age: 'adult', eyes: '#5a3a20', robe: '#f6f0e2', robeStyle: 'toga', trim: '#a8262a', hat: 'laurel', hatColor: '#e0b030', lips: '#b04040' },
  'Tobin the Trader': { skin: '#e8b48c', hair: '#7a4a26', hairStyle: 'short', age: 'adult', eyes: '#3a6a3a', beard: 'short', robe: '#9a6a3a', robeStyle: 'vest', trim: '#e8c36a', hat: 'beret', hatColor: '#8a2a3a' },
  'Captain Suzu': { skin: '#f0c9a4', hair: '#1e1a22', hairStyle: 'long', age: 'adult', eyes: '#3a2a20', robe: '#24406e', robeStyle: 'coat', trim: '#f2c230', hat: 'captain', hatColor: '#1e3260', lips: '#b04a4a' },
};

/** Story characters who are animals or foes: shown with their battle sprite. */
export const CAST_SPRITE: Record<string, string> = {
  'Raider Wolf': 'wolf', 'Captain Iron Fang': 'fang', 'Brown Bear': 'bear', 'Tanuki Trickster': 'tanuki',
  'General Kurokiba': 'kurokiba', Momo: 'macaque', Hana: 'deer', 'Legion Rat': 'legionrat', 'Legate Taurox': 'taurox',
  Pepper: 'porcupine', Rocco: 'ibex', 'Viper Hoplite': 'viper', 'General Leonix': 'leonix',
  'Warlord Vexmar': 'vexmar', 'Vexmar Unleashed': 'vexmar2', Glaux: 'owl', Pebble: 'tortoise',
};
