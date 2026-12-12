// Original SVG silhouettes for LARAS, drawn as bold shadow-puppet shapes.
// Each foe family gets its own outline; colour comes from the foe table.

const INK = '#14102b';

function eyes(x1, y, x2, r = 5) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#ffe9a8"/>`;
}

const SHAPES = {
  moth: (c) => `<ellipse cx="52" cy="78" rx="46" ry="30" fill="${c}" transform="rotate(-28 52 78)"/>
    <ellipse cx="148" cy="78" rx="46" ry="30" fill="${c}" transform="rotate(28 148 78)"/>
    <ellipse cx="100" cy="112" rx="20" ry="48" fill="${INK}"/>
    <path d="M92 66 Q70 30 48 22 M108 66 Q130 30 152 22" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${eyes(92, 84, 108, 4)}`,
  rat: (c) => `<path d="M30 150 Q20 96 74 78 Q140 58 168 96 L186 118 L158 128 Q160 158 120 164 L52 164 Q34 162 30 150Z" fill="${c}"/>
    <circle cx="70" cy="72" r="20" fill="${c}"/><circle cx="70" cy="72" r="10" fill="${INK}"/>
    <path d="M34 156 Q2 150 6 118" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>
    ${eyes(150, 104, 168, 5)}<path d="M172 124 l10 14 l-14 2Z" fill="#fff6e0"/>`,
  dog: (c) => `<path d="M44 168 L52 104 Q40 60 84 44 L128 44 Q166 58 156 102 L164 168 L128 168 L122 126 L82 126 L76 168Z" fill="${c}"/>
    <path d="M58 52 L40 12 L84 34Z M142 52 L162 12 L118 34Z" fill="${c}"/>
    <ellipse cx="100" cy="96" rx="26" ry="18" fill="${INK}"/>${eyes(80, 70, 120, 6)}`,
  imp: (c) => `<path d="M100 14 Q138 58 130 104 Q124 142 100 150 Q76 142 70 104 Q62 58 100 14Z" fill="${c}"/>
    <path d="M100 52 Q122 82 116 112 Q110 134 100 138 Q90 134 84 112 Q78 82 100 52Z" fill="#fff3c4"/>
    <path d="M62 168 L138 168 L128 148 L72 148Z" fill="${INK}"/>${eyes(88, 100, 112, 5)}
    <path d="M86 122 Q100 132 114 122" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  serpent: (c) => `<path d="M36 168 Q120 168 128 128 Q134 96 84 92 Q44 88 56 58 Q66 32 104 30 L150 30 L138 52 L104 54 Q82 56 82 72 Q82 88 112 92 Q164 98 158 140 Q152 182 76 184 L36 184Z" fill="${c}"/>
    <path d="M150 30 L178 18 L172 44 L196 44 L164 62Z" fill="${c}"/>${eyes(140, 40, 158, 5)}`,
  boar: (c) => `<path d="M26 138 Q22 84 84 68 Q156 52 178 96 L190 132 L160 142 Q158 170 118 172 L58 172 Q30 168 26 138Z" fill="${c}"/>
    <path d="M52 74 L34 34 L76 52Z" fill="${c}"/>
    <path d="M164 132 Q190 126 186 104 Q176 124 158 120Z" fill="#fff6e0"/>
    <circle cx="100" cy="108" r="17" fill="${INK}" opacity=".35"/>${eyes(146, 96, 166, 5)}`,
  monkey: (c) => `<circle cx="100" cy="76" r="42" fill="${c}"/>
    <circle cx="56" cy="70" r="17" fill="${c}"/><circle cx="144" cy="70" r="17" fill="${c}"/>
    <path d="M66 168 Q70 118 100 114 Q130 118 134 168Z" fill="${c}"/>
    <path d="M134 160 Q178 156 172 112" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="92" rx="24" ry="17" fill="#f4e3c8"/>${eyes(84, 70, 116, 6)}`,
  spider: (c) => `<g stroke="${c}" stroke-width="11" stroke-linecap="round">
    <path d="M70 96 L22 58 M66 118 L14 112 M70 140 L26 168 M130 96 L178 58 M134 118 L186 112 M130 140 L174 168"/></g>
    <ellipse cx="100" cy="126" rx="42" ry="44" fill="${c}"/><circle cx="100" cy="78" r="27" fill="${c}"/>
    ${eyes(88, 74, 112, 6)}<circle cx="100" cy="126" r="13" fill="#ffe9a8"/>`,
  crane: (c) => `<path d="M58 168 Q52 104 96 92 Q140 82 150 44 L186 30 L158 62 Q168 104 138 132 L150 168 L126 168 L112 140 L84 140 L76 168Z" fill="${c}"/>
    <path d="M60 120 Q20 96 14 52 Q58 70 78 104Z" fill="${c}"/>
    <circle cx="152" cy="44" r="8" fill="#e05d4f"/>${eyes(146, 52, 146, 4)}`,
  drummer: (c) => `<circle cx="100" cy="52" r="30" fill="${c}"/>
    <path d="M62 168 L70 92 Q100 76 130 92 L138 168Z" fill="${c}"/>
    <ellipse cx="100" cy="138" rx="44" ry="30" fill="#a33f2e"/>
    <ellipse cx="100" cy="126" rx="44" ry="13" fill="#f4e3c8"/>
    <path d="M58 84 L26 58 M142 84 L174 58" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    ${eyes(88, 48, 112, 5)}`,
  fox: (c) => `<path d="M100 178 L58 108 Q50 62 78 40 L62 8 L98 30 L138 8 L124 40 Q152 64 142 108Z" fill="${c}"/>
    <path d="M100 178 L76 118 Q100 104 124 118Z" fill="#fff3e0"/>
    ${eyes(82, 82, 118, 6)}<circle cx="100" cy="112" r="7" fill="${INK}"/>`,
  ogre: (c) => `<path d="M48 176 L56 96 Q50 44 100 38 Q150 44 144 96 L152 176Z" fill="${c}"/>
    <path d="M64 44 L48 8 L88 30 M136 44 L152 8 L112 30" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/>
    ${[58, 82, 106, 130].map((x) => `<circle cx="${x}" cy="140" r="11" fill="#f0c94f"/><circle cx="${x}" cy="144" r="4" fill="${INK}"/>`).join('')}
    ${eyes(82, 74, 118, 7)}<path d="M78 104 Q100 92 122 104 L114 120 L86 120Z" fill="#fff6e0"/>`,
  puppet: (c) => `<g stroke="#ffe9a8" stroke-width="3" opacity=".8">
    <path d="M100 0 L100 44 M100 0 L40 84 M100 0 L160 84 M100 0 L64 168 M100 0 L136 168"/></g>
    <circle cx="100" cy="62" r="24" fill="${c}"/>
    <path d="M78 168 L86 92 L114 92 L122 168 L106 168 L100 124 L94 168Z" fill="${c}"/>
    <path d="M86 100 L40 84 M114 100 L160 84" stroke="${c}" stroke-width="11" stroke-linecap="round"/>
    ${eyes(91, 58, 109, 4)}`,
  roc: (c) => `<path d="M100 178 Q76 140 82 100 L30 40 Q84 44 100 76 Q116 44 170 40 L118 100 Q124 140 100 178Z" fill="${c}"/>
    <path d="M100 44 L124 66 L100 80 L78 64Z" fill="#f0c94f"/>${eyes(90, 58, 110, 5)}`,
  buffalo: (c) => `<path d="M34 150 Q30 92 92 80 L150 80 Q180 92 176 132 L172 168 L140 168 L134 138 L76 138 L70 168 L40 168Z" fill="${c}"/>
    <path d="M140 84 Q196 74 190 28 Q168 62 132 58Z M70 84 Q16 74 22 28 Q44 62 80 58Z" fill="#e8e2d2"/>
    <ellipse cx="156" cy="118" rx="22" ry="17" fill="${INK}" opacity=".4"/>${eyes(128, 102, 152, 5)}`,
  widow: (c) => `<path d="M100 10 Q140 40 138 96 L156 176 L44 176 L62 96 Q60 40 100 10Z" fill="${c}"/>
    <ellipse cx="100" cy="70" rx="25" ry="32" fill="#f4e3c8"/>
    <path d="M62 110 Q24 126 16 160 M138 110 Q176 126 184 160" stroke="${c}" stroke-width="11" fill="none" stroke-linecap="round"/>
    ${eyes(89, 66, 111, 5)}<path d="M90 92 Q100 86 110 92" stroke="${INK}" stroke-width="4" fill="none"/>`,
  giant: (c) => `<rect x="34" y="34" width="132" height="140" rx="10" fill="none" stroke="${c}" stroke-width="13"/>
    ${[58, 100, 142].map((x) => `<circle cx="${x}" cy="76" r="17" fill="#c9973f"/><circle cx="${x}" cy="76" r="6" fill="${INK}"/>`).join('')}
    ${[58, 100, 142].map((x) => `<circle cx="${x}" cy="128" r="17" fill="#c9973f"/><circle cx="${x}" cy="128" r="6" fill="${INK}"/>`).join('')}
    <path d="M52 174 L44 196 M148 174 L156 196" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`,
  ratu: (c) => `<path d="M100 4 L122 44 L164 22 L146 64 Q168 92 152 128 L168 184 L32 184 L48 128 Q32 92 54 64 L36 22 L78 44Z" fill="${INK}"/>
    <ellipse cx="100" cy="84" rx="30" ry="38" fill="#f7e7c3"/>
    <circle cx="100" cy="146" r="27" fill="${c}"/><circle cx="100" cy="146" r="11" fill="${INK}"/>
    <path d="M54 118 Q18 130 12 164 M146 118 Q182 130 188 164" stroke="${INK}" stroke-width="13" fill="none" stroke-linecap="round"/>
    ${eyes(88, 78, 112, 5)}<path d="M88 104 Q100 112 112 104" stroke="#a33f2e" stroke-width="5" fill="none" stroke-linecap="round"/>`,
};

export function foeSvg(foe, def) {
  const shape = SHAPES[def.family] || SHAPES.puppet;
  return `<svg viewBox="0 0 200 200" class="foe-art" aria-label="${def.name}">${shape(def.hue)}</svg>`;
}

export function tunerSvg() {
  return `<svg viewBox="0 0 200 200" class="foe-art" aria-label="The tuner">
    <path d="M100 178 L70 104 Q64 62 92 44 L84 14 L112 34 Q140 52 132 104 L146 178Z" fill="#1d2a5e"/>
    <path d="M70 104 Q30 96 16 66 M132 104 Q166 92 178 60" stroke="#1d2a5e" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="18" cy="62" r="11" fill="#f0c94f"/><circle cx="180" cy="56" r="11" fill="#f0c94f"/>
    <ellipse cx="101" cy="66" rx="21" ry="26" fill="#f7e7c3"/>
    <path d="M78 48 Q101 30 124 48 L118 34 Q101 24 84 34Z" fill="#c9973f"/>
    <circle cx="93" cy="62" r="4" fill="#14102b"/><circle cx="109" cy="62" r="4" fill="#14102b"/>
    <path d="M72 128 L134 128 L140 150 L66 150Z" fill="#c9973f"/>
    <circle cx="88" cy="139" r="8" fill="${INK}"/><circle cx="116" cy="139" r="8" fill="${INK}"/>
  </svg>`;
}

// Small card / item glyphs, stroke-drawn so they read at card size.
const GLYPHS = {
  mallet: '<circle cx="25" cy="21" r="13" fill="#3a2c14"/><path d="M33 31 L52 54"/><path d="M7 36 Q2 20 11 7"/>',
  shield: '<path d="M32 6 L54 14 V34 Q54 52 32 60 Q10 52 10 34 V14Z"/>',
  gong: '<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="9"/>',
  fork: '<path d="M22 6 V30 Q22 42 32 42 Q42 42 42 30 V6 M32 42 V60"/>',
  stone: '<path d="M12 48 L22 18 L44 12 L56 34 L48 54 L20 56Z"/>',
  screen: '<rect x="10" y="10" width="44" height="44"/><path d="M10 32 H54 M32 10 V54"/>',
  bell: '<path d="M32 8 Q50 20 50 40 L56 50 H8 L14 40 Q14 20 32 8Z"/><circle cx="32" cy="58" r="4"/>',
  drum: '<ellipse cx="32" cy="18" rx="22" ry="8"/><path d="M10 18 V44 Q32 56 54 44 V18"/>',
  nail: '<path d="M20 8 L44 44 M14 20 L26 8 M38 56 L48 46"/>',
  wave: '<path d="M6 24 Q18 12 30 24 T54 24 M6 42 Q18 30 30 42 T54 42"/>',
  sticks: '<path d="M16 6 L44 54 M48 6 L20 54"/>',
  hand: '<path d="M22 58 V26 M32 58 V14 M42 58 V22 M22 34 Q12 30 14 20 M42 36 Q54 32 50 20"/>',
  rain: '<path d="M18 10 L12 28 M34 8 L28 30 M50 10 L44 28 M22 38 L16 54 M42 38 L36 54"/>',
  bird: '<path d="M10 42 Q30 14 54 18 L44 30 Q52 44 34 50 L16 54Z"/><circle cx="42" cy="26" r="3"/>',
  scale: '<path d="M10 52 L24 38 L34 44 L54 16"/><path d="M42 14 H56 V28"/>',
  coin: '<circle cx="32" cy="32" r="22"/><path d="M32 18 V46 M24 26 Q32 20 40 26 Q32 34 24 40 Q32 46 40 40"/>',
  echo: '<circle cx="20" cy="32" r="6"/><path d="M32 18 Q44 32 32 46 M42 10 Q60 32 42 54"/>',
  mask: '<path d="M14 10 Q32 2 50 10 Q54 40 32 58 Q10 40 14 10Z"/><circle cx="24" cy="28" r="4"/><circle cx="40" cy="28" r="4"/>',
  kettle: '<path d="M16 26 H48 L44 54 H20Z"/><path d="M48 30 L60 22 M24 26 Q32 12 40 26"/>',
  string: '<path d="M14 6 Q32 32 50 58 M50 6 Q32 32 14 58"/><circle cx="32" cy="32" r="5"/>',
  sleeve: '<path d="M18 8 L46 8 L56 40 L38 34 L34 58 L22 34 L8 40Z"/>',
  ring: '<circle cx="32" cy="40" r="17"/><path d="M24 14 L40 14 L32 26Z"/>',
  fox: '<path d="M32 58 L14 26 L18 8 L30 18 L44 8 L50 26Z"/><circle cx="25" cy="32" r="3"/><circle cx="39" cy="32" r="3"/>',
  flame: '<path d="M32 4 Q48 24 44 40 Q40 56 32 58 Q20 54 20 38 Q20 24 32 4Z"/>',
};
export function glyphSvg(name, color = '#3a2c14') {
  const g = GLYPHS[name] || GLYPHS.gong;
  return `<svg viewBox="0 0 64 64" class="glyph" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${g}</svg>`;
}
