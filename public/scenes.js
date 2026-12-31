/* Animated cooking scenes, drawn from the ingredients each step really uses. */
const INK = '#1B2447', BLUE = '#2743A6', ENAMEL = '#FFFFFF';
const line = `stroke="${INK}" stroke-opacity=".28" stroke-width="1.4"`;

const SHAPES = {
  round: c => `<circle r="15" fill="${c}" ${line}/><path d="M-8-6a10 10 0 0 1 8-5" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0-15q2-6 8-6" stroke="#4E7F3A" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  bulb: c => `<path d="M0-18c1 6 15 8 15 19 0 9-7 13-15 13s-15-4-15-13C-15-10-1-12 0-18z" fill="${c}" ${line}/><path d="M0-14Q-9-2-3 13M0-14Q9-2 3 13" stroke="${INK}" stroke-opacity=".2" stroke-width="1.6" fill="none"/>`,
  tuber: c => `<path d="M-17 2C-18-9-5-14 4-12 15-11 20-2 16 6 11 14-15 15-17 2z" fill="${c}" ${line}/><path d="M-8-3h3M4 3h3M6-6h3M-4 7h3" stroke="${INK}" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`,
  lemon: c => `<path d="M-19 0q4-2 6-5C-6-14 7-14 13-5q2 3 6 5-4 2-6 5C7 14-6 14-13 5q-2-3-6-5z" fill="${c}" ${line}/><path d="M-7-6q3-3 8-3" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  long: c => `<g transform="rotate(-28)"><path d="M-20-6q14-5 34-2 7 2 7 8t-7 8q-20 3-34-2-5-6 0-12z" fill="${c}" ${line}/><path d="M-10-4v6M0-5v6M10-5v6" stroke="${INK}" stroke-opacity=".18" stroke-width="2"/></g>`,
  leaf: c => `<path d="M-16 10C-18-10 0-20 17-15 18 4 4 18-16 10z" fill="${c}" ${line}/><path d="M-15 10Q0 0 12-11" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none"/>`,
  cube: c => `<path d="M-13-6 1-13 14-7v14L0 14-13 8z" fill="${c}" ${line}/><path d="M-13-6 0 0v14M0 0l14-7" stroke="${INK}" stroke-opacity=".22" stroke-width="1.4" fill="none"/>`,
  grain: c => [[-10, -4], [0, -9], [10, -3], [-5, 6], [7, 7]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" transform="rotate(${i * 37} ${x} ${y})" fill="${c}" ${line}/>`).join(''),
  slab: c => `<path d="M-19-4q3-10 18-10T19-3q1 12-14 13-24 2-24-14z" fill="${c}" ${line}/><path d="M-12-3q10-6 22-2M-9 4q9-4 17-1" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  drum: c => `<path d="M8 6 17 15" stroke="#FFF8EC" stroke-width="7" stroke-linecap="round"/><circle cx="19" cy="14" r="4" fill="#FFF8EC" ${line}/><path d="M-16-10C-6-20 12-10 11 5 4 13-12 10-17 2q-2-7 1-12z" fill="${c}" ${line}/>`,
  egg: c => `<ellipse rx="12" ry="15" fill="${c}" ${line}/><path d="M-6-6q2-5 6-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  blob: c => `<path d="M-16 6C-20-6-8-8-6-12-2-18 8-14 8-7 18-8 20 6 11 9 0 14-13 13-16 6z" fill="${c}" ${line}/>`,
  strand: c => `<g fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"><path d="M-17-7q8-7 16 0t18 0M-17 0q8-7 16 0t18 0M-17 7q8-7 16 0t18 0"/></g>`,
  tube: c => `<g transform="rotate(-32)"><path d="M-15-6h26l5 12h-26z" fill="${c}" ${line}/><path d="M-9-6l4 12M-2-6l4 12M5-6l4 12" stroke="${INK}" stroke-opacity=".2" stroke-width="1.4"/></g>`,
  mushroom: c => `<path d="M-5 0h10l2 13q-7 4-14 0z" fill="#FFF9EF" ${line}/><path d="M-17 1Q-15-15 0-15T17 1q-17 5-34 0z" fill="${c}" ${line}/>`,
  shrimp: c => `<path d="M13-10A14 14 0 1 0 8 12" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M-6-9-10-4M-11 0h6M-8 9l5-5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><path d="M8 12l9 1-4 6z" fill="${c}"/>`,
  olive: c => `<ellipse rx="12" ry="9" fill="${c}" ${line}/><circle cx="6" r="3" fill="#C8372D"/>`,
  can: c => `<path d="M-13-12v24q13 7 26 0v-24" fill="#D9DEE8" ${line}/><path d="M-13-6v13q13 6 26 0V-6q-13 6-26 0z" fill="${c}"/><ellipse cy="-12" rx="13" ry="4.5" fill="#EEF1F6" ${line}/>`,
  liquid: c => `<path d="M0-17C8-5 12 0 12 6a12 12 0 0 1-24 0c0-6 4-11 12-23z" fill="${c}" ${line}/>`,
  powder: c => `<path d="M-18 9Q-8-12 0-12T18 9q-18 5-36 0z" fill="${c}" ${line}/>`,
  flat: c => `<ellipse rx="19" ry="8" fill="${c}" ${line}/><ellipse cy="-4" rx="19" ry="8" fill="${c}" ${line}/>`,
};
export const sprite = ing => (SHAPES[ing.sprite] || SHAPES.round)(ing.color);
export const icon = ing => `<svg class="ico" viewBox="-22 -22 44 44" aria-hidden="true">${sprite(ing)}</svg>`;

const at = (x, y, inner, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${inner}</g>`;
const fill = (list, n) => list.length ? Array.from({ length: n }, (_, i) => list[i % list.length]) : [];
// Each ingredient falls in once, and is then seen cooking.
const drops = (list, y = 60, spread = 30, cx = 200) => list.map((g, i) =>
  at(cx + (i - (list.length - 1) / 2) * spread, y, `<g class="a-drop" style="--i:${i}">${sprite(g)}</g>`)).join('');
const steam = (x, y) => [-26, 0, 26].map((d, i) => `<path class="a-steam" style="--i:${i}" d="M${x + d} ${y}q-9-12 0-24t0-24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`).join('');
const flames = (x, y) => `<rect x="${x - 78}" y="${y + 13}" width="156" height="8" rx="4" fill="${INK}"/>` + [-48, -24, 0, 24, 48].map((d, i) =>
  `<g class="a-flame" style="--i:${i}"><path d="M${x + d} ${y - 10}q10 12 6 20-6 6-12 0-4-8 6-20z" fill="#E4572E"/><path d="M${x + d} ${y}q5 6 3 10-3 3-6 0-2-4 3-10z" fill="#FFC23D"/></g>`).join('');
const counter = `<rect x="-600" y="208" width="1600" height="90" fill="${INK}" fill-opacity=".08"/>`;
const shadow = (y, rx) => `<ellipse cx="200" cy="${y}" rx="${rx}" ry="7" fill="${INK}" fill-opacity=".13"/>`;
const chunk = g => `<path d="M-8-3-1-8 8-4 7 5-1 8-8 4z" fill="${g.color}" ${line}/><path d="M-5-2 0-5" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`;
// Pale food would vanish against the pale background when drawn as crumbs.
const crumb = (g, dark) => !g ? dark : /^#[EF].[DEF].[C-F]/i.test(g.color) ? dark : g.color;
const speck = (pts) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${BLUE}" fill-opacity=".35"/>`).join('');
const pot = `<path d="M108 128H92q-10 0-10 11t10 11h18M292 128h16q10 0 10 11t-10 11h-18" fill="none" stroke="${BLUE}" stroke-width="8"/>
  <path d="M106 112h188l-9 88q-2 14-16 14H131q-14 0-16-14z" fill="${ENAMEL}" ${line}/>
  <path d="M104 112h192" stroke="${BLUE}" stroke-width="9" stroke-linecap="round"/>${speck([[140, 150], [172, 188], [214, 145], [246, 178], [268, 142], [150, 198], [232, 202]])}`;
const pan = `<path d="M286 176 382 160" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M104 168h192l-13 28q-4 8-14 8H131q-10 0-14-8z" fill="#2E3A66"/><path d="M102 168h196" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
const bowl = `<path d="M106 128h188q-3 80-68 88h-52q-65-8-68-88z" fill="${ENAMEL}" ${line}/><path d="M103 128h194" stroke="${BLUE}" stroke-width="9" stroke-linecap="round"/>${speck([[150, 160], [190, 192], [236, 168], [212, 148], [168, 178]])}`;
const bob = (list, y, n = 5) => fill(list, n).map((g, i) => at(134 + i * 33, y, `<g class="a-in" style="--i:${i % (list.length || 1)}"><g class="a-bob" style="--i:${i}">${sprite(g)}</g></g>`, .82)).join('');

const SCENES = {
  chop: l => `${shadow(220, 146)}<rect x="62" y="196" width="276" height="22" rx="8" fill="#C98F54"/><path d="M80 206h210" stroke="#9C6936" stroke-width="2" stroke-opacity=".5"/>
    ${fill(l, 5).map((g, i) => at(100 + i * 31, 181, sprite(g))).join('')}
    ${fill(l, 9).map((g, i) => at([266, 282, 298, 314, 274, 290, 306, 282, 298][i], [190, 190, 190, 190, 178, 178, 178, 166, 166][i], `<g class="a-pile" style="--i:${i}">${chunk(g)}</g>`)).join('')}
    <g class="a-slide"><g class="a-knife"><path d="M160 78h92q-2 44-22 62h-70z" fill="#E4E9F2" ${line}/><path d="M160 134h72" stroke="#fff" stroke-width="4"/><rect x="82" y="80" width="80" height="22" rx="9" fill="${BLUE}"/><circle cx="102" cy="91" r="3" fill="#fff"/><circle cx="140" cy="91" r="3" fill="#fff"/></g></g>`,
  fry: l => `${steam(200, 110)}${fill(l, 6).map((g, i) => at(130 + i * 28, 158, `<g class="a-toss" style="--i:${i}">${sprite(g)}</g>`, .85)).join('')}<g class="a-jolt">${pan}</g>${[0, 1, 2, 3, 4].map(i => `<circle class="a-spit" style="--i:${i}" cx="${136 + i * 32}" cy="164" r="3" fill="#F2A516"/>`).join('')}${flames(200, 218)}`,
  boil: l => `${steam(200, 88)}${drops(l, 70, 36)}<ellipse cx="200" cy="112" rx="92" ry="10" fill="#BFD6EE"/>${bob(l, 108)}${pot}${[0, 1, 2, 3, 4, 5].map(i => `<circle class="a-bubble" style="--i:${i}" cx="${124 + i * 30}" cy="112" r="${4 + i % 3 * 2}" fill="#fff" ${line}/>`).join('')}${flames(200, 224)}`,
  simmer: l => `${steam(200, 78)}${drops(l, 58, 36)}${bob(l, 106)}${pot}<g class="a-stir"><path d="M214 116 262 24" stroke="#B9783F" stroke-width="9" stroke-linecap="round"/></g><path d="M106 112h188v10H107z" fill="${ENAMEL}"/>${[0, 1, 2].map(i => `<circle class="a-bubble slow" style="--i:${i * 3}" cx="${138 + i * 58}" cy="110" r="5" fill="#fff" ${line}/>`).join('')}<path d="M104 112h192" stroke="${BLUE}" stroke-width="9" stroke-linecap="round"/>${flames(200, 224)}`,
  bake: l => `${shadow(235, 134)}<rect x="72" y="22" width="256" height="212" rx="16" fill="${ENAMEL}" ${line}/><path d="M72 62h256" stroke="${BLUE}" stroke-width="6"/>${[108, 146, 254, 292].map((x, i) => `<g class="${i === 2 ? 'a-dial' : ''}"><circle cx="${x}" cy="42" r="10" fill="${INK}"/><path d="M${x} 34v8" stroke="#fff" stroke-width="3"/></g>`).join('')}
    <rect x="94" y="80" width="212" height="132" rx="10" fill="#3A1D18"/><rect class="a-glow" x="94" y="80" width="212" height="132" rx="10" fill="#F08A24"/>
    <path d="M100 176h200" stroke="#D9DEE8" stroke-width="3"/>${fill(l, 5).map((g, i) => at(134 + i * 33, 150, `<g class="a-rise" style="--i:${i}">${sprite(g)}</g>`)).join('')}<path d="M112 162h176l-8 14H120z" fill="#7C8BB5"/>
    ${[0, 1, 2].map(i => `<path class="a-heat" style="--i:${i}" d="M${150 + i * 50} 130q-7-9 0-18t0-18" stroke="#FFE2A8" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}`,
  mix: l => `${shadow(217, 62)}${drops(l, 70, 38)}${bob(l, 124)}${bowl}<g class="a-wx"><g class="a-wy"><path d="M200 36v52" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M200 86c-24 18-20 52 0 60 20-8 24-42 0-60zm0 0c-9 20-9 46 0 60 9-14 9-40 0-60z" fill="none" stroke="#7C8BB5" stroke-width="3.5"/></g></g><path d="M106 128h188q0 10-3 24H109q-3-14-3-24z" fill="${ENAMEL}"/><path d="M103 128h194" stroke="${BLUE}" stroke-width="9" stroke-linecap="round"/>`,
  roll: l => `${shadow(230, 118)}<ellipse class="a-dough" cx="200" cy="202" rx="124" ry="28" fill="#F3DDA9" ${line}/>${fill(l, 5).map((g, i) => at(124 + i * 38, i % 2 ? 210 : 197, `<g class="a-fill" style="--i:${i}">${sprite(g)}</g>`, .66)).join('')}<g class="a-pin"><rect x="122" y="140" width="156" height="34" rx="16" fill="#C98F54" ${line}/><path d="M96 157h26M278 157h26" stroke="#9C6936" stroke-width="13" stroke-linecap="round"/><path d="M142 149h112" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/></g>`,
  grate: l => `${shadow(223, 108)}<path d="M166 62h68l26 148H140z" fill="#DDE3EE" ${line}/><path d="M178 62q0-26 22-26t22 26" fill="none" stroke="${BLUE}" stroke-width="9"/>${[0, 1, 2, 3, 4].map(r => [0, 1, 2, 3].map(c => `<ellipse cx="${172 + c * 19 - r * 1}" cy="${88 + r * 22}" rx="5" ry="3" fill="${INK}" fill-opacity=".4"/>`).join('')).join('')}
    <g class="a-grate">${at(228, 110, l[0] ? sprite(l[0]) : '', 1.7)}</g>${fill(l, 9).map((g, i) => `<path class="a-shred" style="--i:${i * 4 % 9}" d="M${128 + i * 18} 190q6 5 12 0" stroke="${crumb(g, '#D9CFA8')}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}<path d="M96 222q104-34 208 0z" fill="${l[0]?.color === '#FFFFFF' ? '#F1ECDB' : l[0]?.color || '#eee'}" ${line}/>`,
  marinate: l => `${shadow(217, 62)}${fill(l, 5).map((g, i) => at(134 + i * 33, 124, sprite(g), .82)).join('')}${bowl}<g class="a-shake"><g transform="translate(236 46) rotate(200)"><path d="M-16-24h32l4 44h-40z" fill="${ENAMEL}" ${line}/><path d="M-18-24h36v-12q-18-10-36 0z" fill="${BLUE}"/></g></g>${Array.from({ length: 9 }, (_, i) => `<circle class="a-sprinkle" style="--i:${i}" cx="${180 + i * 8}" cy="66" r="2.6" fill="${crumb(l[i % (l.length || 1)], '#8A6B3F')}"/>`).join('')}`,
  blend: l => `${shadow(227, 72)}<path d="M140 40h120l-16 128h-88z" fill="#EAF2FB" ${line}/><g class="a-vortex">${fill(l, 6).map((g, i) => at(200 + Math.cos(i * 1.05) * 28, 116 + Math.sin(i * 1.05) * 22, sprite(g), .6)).join('')}</g><path class="a-slosh" d="M148 104q26-14 52 0t52 0l-8 64h-88z" fill="${l[0]?.color || '#E8A24E'}" fill-opacity=".6"/><path d="M134 40h132" stroke="${BLUE}" stroke-width="11" stroke-linecap="round"/><path d="M148 168h104l14 58H134z" fill="${INK}"/><circle class="a-glow" cx="200" cy="198" r="10" fill="#F2A516"/>`,
  serve: l => `${shadow(228, 118)}${steam(200, 104)}<ellipse cx="200" cy="196" rx="138" ry="34" fill="${ENAMEL}" ${line}/><ellipse cx="200" cy="194" rx="134" ry="31" fill="none" stroke="${BLUE}" stroke-width="5"/><ellipse cx="200" cy="192" rx="96" ry="20" fill="${INK}" fill-opacity=".05"/>
    ${fill(l, 8).map((g, i) => { const row = i < 5 ? 0 : 1; return at(row ? 166 + (i - 5) * 34 : 132 + i * 34, row ? 160 : 184, `<g class="a-land" style="--i:${i}">${sprite(g)}</g>`, 1.12); }).join('')}`,
};

// Nobody cooks the tin: show what is inside it.
export function scene(kind, ingredients, label = '') {
  const body = (SCENES[kind] || SCENES.serve)(ingredients.map(i => i.sprite === 'can' ? { ...i, sprite: i.unit === 'ml' ? 'liquid' : 'blob' } : i));
  return `<svg class="scene scene-${kind}" viewBox="0 0 400 260" role="img" aria-label="${label}">${counter}${body}</svg>`;
}
