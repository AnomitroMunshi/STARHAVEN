// Landscape top-down battle maps (one per formation). Run: node tools/battlemap.js "unit formation/formations"
// Numbers come from the unit wiki cards; regiment splits that the wiki doesn't give are a chart convention (see each map's foot).
const fs = require('fs'), path = require('path');
const { G: G0 } = require('./formations.js');
const G = { ...G0, shield: '<path d="M8 1.5 L14 4 V8 Q14 13 8 15 Q2 13 2 8 V4 Z" stroke-width="1.5"/>', tank: '<path d="M1 10 h14 v3 q0 2 -2 2 h-10 q-2 0 -2 -2 Z" fill="C"/><path d="M3 10 V7 h8 V10" fill="C"/><path d="M11 8 H16" stroke-width="1.6"/>', sling: '<path d="M2 14 Q8 1 14 14" stroke-width="1.5"/><circle cx="8" cy="6.5" r="2.4" fill="C"/>', wheel: '<circle cx="8" cy="8" r="6.5" stroke-width="1.5"/><circle cx="8" cy="8" r="1.6" fill="C"/><path d="M8 1.5 V14.5 M1.5 8 H14.5 M3.4 3.4 L12.6 12.6 M12.6 3.4 L3.4 12.6" stroke-width="1"/>' };
const C = { // fill, stroke, text
  own: ['#F6DADA', '#A32D2D', '#6E1A1A'], spec: ['#DDF0E8', '#0F6E56', '#085041'],
  ally: ['#F8E2D8', '#993C1D', '#712B13'], mage: ['#EEE2F7', '#7A3E9D', '#55246F'],
  heal: ['#DDF0F3', '#2B7F8E', '#1D5963'], sup: ['#E8E8E8', '#5E5E5E', '#3A3A3A'],
  cmd: ['#FFF1CC', '#B08A1E', '#6B5208'], wall: ['#D9D4C7', '#6B6252', '#4A4335'],
  merc: ['#EFE3CF', '#7A5A2A', '#5A3F14'], solo: ['#FFE9A8', '#8A5A00', '#5A3A00'],
  known: ['#E8EAEE', '#5A6270', '#3A404A'], // Known Name from the unit wiki (not a Solo Legend)
  // one colour per ally on the grand line (dashed like every ally)
  a_vanari: ['#E5EBCF', '#5D7A1E', '#40541A'], a_elder: ['#E2E6F5', '#4E5DA8', '#353F78'], a_highland: ['#EADBD0', '#7A4B33', '#553322'],
  a_frost: ['#DCEEF7', '#2F7FA8', '#1E5875'], a_stone: ['#F5E2CC', '#B0621A', '#7A4210'], a_iron: ['#DFE4EC', '#4A5F80', '#334258'],
  a_karath: ['#F7E9C6', '#B07A0E', '#7A5408'], a_sable: ['#E6DCE3', '#6E2A55', '#4C1C3A'], a_silver: ['#DDF0E0', '#2E8B46', '#1F6030'],
  a_sangui: ['#EED3D9', '#7A1730', '#540F20'], a_vara: ['#DDE8E6', '#3D6B66', '#2A4A46'], a_bear: ['#E9DFD3', '#5C4030', '#3F2B20'],
};
const F = 'font-family="Helvetica, Arial, sans-serif"';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const glyph = (g, cx, cy, col, s = 1.3) => `<g transform="translate(${cx - 8 * s} ${cy - 8 * s}) scale(${s})" stroke="${col}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">${G[g].replace(/fill="C"/g, `fill="${col}" stroke="none"`)}</g>`;
const text = (x, y, t, o = {}) => `<text ${F} x="${x}" y="${y}" font-size="${o.size || 11}" fill="${o.fill || '#333'}"${o.bold ? ' font-weight="bold"' : ''} text-anchor="${o.anchor || 'middle'}">${esc(t)}</text>`;

// Captain: dot + pennant on the block's front-left corner.
// `who` becomes a hover tooltip (works when the SVG is opened directly or embedded with <object>, not <img>).
const tip = (who, body) => who ? `<g style="cursor:help"><title>${esc(who)}</title>${body}</g>` : body;
const captain = (x, y, col, tag, who) => tip(who, `<circle cx="${x}" cy="${y - 6}" r="12" fill="transparent"/><circle cx="${x}" cy="${y}" r="4.5" fill="#E2B33C" stroke="${col}" stroke-width="1.3"/><path d="M${x} ${y - 4} V${y - 18} l9 3.5 l-9 3.5" fill="#E2B33C" stroke="${col}" stroke-width="1.1"/>` + (tag ? text(x - 7, y - 8, tag, { size: 9, fill: col, anchor: 'end', bold: true }) : ''));

// Undying Colors standard bearer (3rd rank of every Starhaven formation): unit standard over the Starfield, signal lantern on the pole.
const standard = (cx, cy) => tip('Undying Colors standard bearer, 3rd rank: the unit standard over Starhaven\'s Starfield, with a shuttered signal lantern (green over white: hold; red over red: ignore the Link) · corps: Sael Okoye', `<path d="M${cx} ${cy + 9} V${cy - 11}" stroke="#2A3550" stroke-width="1.6"/><rect x="${cx}" y="${cy - 11}" width="11" height="7" fill="#24365E" stroke="#C6A03C" stroke-width="0.8"/><circle cx="${cx + 5.5}" cy="${cy - 7.5}" r="1.4" fill="#E2B33C"/><circle cx="${cx}" cy="${cy - 13}" r="1.8" fill="#9BD38A" stroke="#2A3550" stroke-width="0.6"/>`);
// A block of `n` companies (ovals) in `rows` rows, icon above, label below.
function block(b) {
  const [fill, stroke, ink] = C[b.k], { x, y, w, h, n, rows = 2 } = b, per = Math.ceil(n / rows), out = [];
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"${b.dash || b.k.startsWith('a_') ? ' stroke-dasharray="5 3"' : ''}/>`);
  const cw = (w - 8) / per, ch = (h - 8) / rows;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), c = i % per;
    out.push(`<ellipse cx="${x + 4 + cw * (c + 0.5)}" cy="${y + 4 + ch * (r + 0.5)}" rx="${Math.max(2, cw / 2 - 2)}" ry="${Math.max(2, ch / 2 - 2.5)}" fill="none" stroke="${stroke}" stroke-width="1"/>`);
  }
  out.push(glyph(b.icon, x + w / 2, y - 14, stroke));
  if ((['own', 'wall'].includes(b.k) || (b.k === 'spec' && n >= 6)) && n >= 4) out.push(standard(x + w / 2, y + h / 2));
  if (b.cap !== false || b.who) out.push(captain(x + 6, y - 2, stroke, b.cap || '', b.who));
  if (b.nm) out.push(piece(x + w - 44, y - 20, 'mage', 'star', 'Ninth Sky battlemage section embedded with this regiment: shields first, then counter-casting · Commander Dael Ashe'));
  if (b.sc) out.push(piece(x + w - 22, y - 20, 'sup', 'xbow', 'Scorpio Field Battery, embedded with this regiment · Field Artillery Division'));
  out.push(text(x + w / 2, y + h + 13, b.name, { fill: ink, bold: true }));
  if (b.sub) out.push(text(x + w / 2, y + h + 26, b.sub, { size: 10, fill: '#555' }));
  return out.join('');
}

// Cavalry wedge pointing at the enemy (up); commander with lance at the tip.
function wedge(b) {
  const [fill, stroke, ink] = C[b.k], { cx, y, w, h } = b, out = [];
  out.push(`<path d="M${cx} ${y} L${cx + w / 2} ${y + h} L${cx - w / 2} ${y + h} Z" fill="${fill}" stroke="${stroke}" stroke-width="1.6"${b.k.startsWith('a_') ? ' stroke-dasharray="5 3"' : ''}/>`);
  for (let r = 1; r < 6; r++) {
    const yy = y + 10 + r * (h - 14) / 5.5, half = (yy - y) / h * w / 2 - 7;
    for (let xx = cx - half; xx <= cx + half + 0.1; xx += 12) out.push(`<ellipse cx="${xx}" cy="${yy}" rx="4" ry="2.6" fill="none" stroke="${stroke}" stroke-width="0.9"/>`);
  }
  out.push(tip(b.who, `<circle cx="${cx}" cy="${y - 10}" r="13" fill="transparent"/><circle cx="${cx}" cy="${y - 6}" r="5" fill="#E2B33C" stroke="${stroke}" stroke-width="1.3"/><path d="M${cx + 3} ${y - 2} L${cx + 14} ${y - 30}" stroke="${stroke}" stroke-width="1.6"/><path d="M${cx + 14} ${y - 30} l-1 6 l4 -2 Z" fill="${stroke}"/>`));
  out.push(glyph('horse', cx - 22, y - 18, stroke));
  if (b.k !== 'ally' && !b.k.startsWith('a_')) out.push(standard(cx, y + h * 0.62));
  out.push(text(cx, y + h + 13, b.name, { fill: ink, bold: true }));
  if (b.sub) out.push(text(cx, y + h + 26, b.sub, { size: 10, fill: '#555' }));
  return out.join('');
}

// Small bolt-thrower marker (Scorpio, Polybolus, Carroballista) with a tooltip.
const piece = (x, y, k, g, who) => tip(who, `<rect x="${x}" y="${y}" width="18" height="14" rx="2" fill="${C[k][0]}" stroke="${C[k][1]}" stroke-width="1.2"/>${glyph(g, x + 9, y + 7, C[k][1], 0.7)}`);
// Battery: a small square with a gun glyph, no companies.
const battery = (x, y, k, label) => `<rect x="${x}" y="${y}" width="22" height="16" rx="2" fill="${C[k][0]}" stroke="${C[k][1]}" stroke-width="1.3"/>${glyph('gun', x + 11, y + 8, C[k][1], 0.8)}` + (label ? text(x + 11, y + 28, label, { size: 9, fill: '#555' }) : '');

const draw = b => b.wedge ? wedge(b) : b.battery ? battery(b.x, b.y, b.k, b.name) : b.raw || block(b);
// Battle steps player (arc maps): Back/Next buttons and a caption; each step lights its tagged items and dims the rest.
function player(steps, y) {
  const btn = (x, id, label) => `<g id="${id}" style="cursor:pointer" role="button" aria-label="${label}"><rect x="${x}" y="${y}" width="90" height="34" rx="6" fill="#3F5A73"/>${text(x + 45, y + 22, label, { size: 14, bold: true, fill: '#fff' })}</g>`;
  const ui = btn(30, 'stBack', '◀ Back') + btn(130, 'stNext', 'Next ▶')
    + `<text id="stN" x="236" y="${y + 14}" font-family="Arial" font-size="11" fill="#555"></text>`
    + `<text id="stT" x="236" y="${y + 31}" font-family="Arial" font-size="16" font-weight="bold" fill="#222"></text>`
    + [0, 1, 2, 3, 4].map(n => `<text id="stC${n}" x="236" y="${y + 52 + n * 17}" font-family="Arial" font-size="13" fill="#333"></text>`).join('');
  const js = `(function(){var S=${JSON.stringify(steps)},i=0,els=[].slice.call(document.querySelectorAll('.st'));
function $(id){return document.getElementById(id)}
function show(){var s=S[i];$('stN').textContent='Step '+i+' of '+(S.length-1)+(i?'':' (the whole day at once)');$('stT').textContent=s.t;for(var n=0;n<5;n++){var l=s.c[n]||'',e=$('stC'+n);e.textContent=l;e.setAttribute('font-weight',/^Look at/.test(l)?'bold':'normal');e.setAttribute('fill',/^Look at/.test(l)?'#3F5A73':'#333')}
els.forEach(function(e){e.style.opacity=(!s.id||e.getAttribute('data-s').indexOf(' '+s.id+' ')>=0)?1:0.1});
$('stBack').style.opacity=i?1:0.4;$('stNext').style.opacity=i<S.length-1?1:0.4}
function go(d){i=Math.max(0,Math.min(S.length-1,i+d));show()}
$('stBack').addEventListener('click',function(){go(-1)});$('stNext').addEventListener('click',function(){go(1)});
document.addEventListener('keydown',function(e){if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});var h=/step=(\\d+)/.exec(location.hash);if(h)i=Math.min(S.length-1,+h[1]);show()})();`;
  return `<style>.st{transition:opacity .35s}</style>${ui}<script><![CDATA[${js}]]></script>`;
}
// Tag a map's items (and pre strings) with step ids: every key found in an item's text adds its steps.
function tagSteps(m, keys) {
  const stepsOf = t => [...new Set(keys.filter(([k]) => t.includes(k)).flatMap(([, s]) => s.split(' ')))].join(' ');
  for (const it of m.items) { const s = stepsOf(it.raw || JSON.stringify(it)); if (s) it.s = s; }
  m.pre = m.pre.map(p => { const s = stepsOf(p); return s ? { raw: p, s } : p; });
}
function map(m) {
  const W = m.W || 1600, H = m.H || 1060;
  const out = [`<rect width="${W}" height="${H}" fill="${m.bg || '#F4F0E4'}"/>`];
  // faint ground texture: contour lines
  for (let i = 0; i < 7; i++) out.push(`<path d="M0 ${140 + i * 130} Q400 ${110 + i * 130} 800 ${150 + i * 130} T${W} ${130 + i * 130}" fill="none" stroke="#E6DFCB" stroke-width="1"/>`);
  out.push(text(24, 34, m.title, { size: 20, bold: true, anchor: 'start', fill: '#222' }));
  out.push(text(24, 54, m.sub, { size: 12, anchor: 'start', fill: '#555' }));
  out.push(`<line x1="20" y1="78" x2="${W - 20}" y2="78" stroke="#8C2F2F" stroke-width="1.4" stroke-dasharray="10 6"/>`);
  out.push(text(W / 2, 72, m.enemy, { size: 12, bold: true, fill: '#8C2F2F' }));
  for (const [y, t] of m.lines || []) out.push(text(W - 24, y, t, { size: 10, fill: '#999', anchor: 'end', bold: true }));
  const tag = (it, html) => it.s ? `<g class="st" data-s=" ${it.s} ">${html}</g>` : html;
  out.push(...(m.pre || []).map(p => typeof p === 'string' ? p : tag(p, p.raw)));
  out.push(`<g transform="translate(${m.dx || 0} 0)">`, ...m.items.map(it => tag(it, draw(it))), '</g>');
  out.push(...(m.wing || []).map(draw));
  out.push(...(m.post || []));
  // legend + foot
  const ly = H - 70;
  out.push(`<line x1="20" y1="${ly - 16}" x2="${W - 20}" y2="${ly - 16}" stroke="#CFC6AE"/>`);
  let lx = 24;
  for (const [k, t] of m.legend) { out.push(`<rect x="${lx}" y="${ly - 9}" width="14" height="11" fill="${C[k][0]}" stroke="${C[k][1]}"/>` + text(lx + 20, ly, t, { size: 11, anchor: 'start' })); lx += 30 + t.length * 6.2; }
  out.push(captain(lx + 10, ly + 2, '#6B5208') + text(lx + 22, ly, 'captain / colonel', { size: 11, anchor: 'start' }));
  out.push(`<ellipse cx="${lx + 150}" cy="${ly - 3}" rx="7" ry="4" fill="none" stroke="#555"/>` + text(lx + 162, ly, m.oval, { size: 11, anchor: 'start' }));
  m.foot.forEach((t, i) => out.push(text(24, ly + 22 + i * 15, t, { size: 10.5, anchor: 'start', fill: '#555' })));
  if (m.steps) out.push(player(m.steps, m.stepsY));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join('')}</svg>`;
}

// ---- Formation 1: the First Field Army in open ground (Hammer Doctrine) ----
const HI = (i, x, y, nm) => ({ k: 'own', icon: 'sword', x, y, w: 170, h: 54, n: 12, sc: 1, nm, cap: 'Col.', who: `Heavy Infantry ${i}: regimental colonel not named in the wiki\nHeavy Infantry commander: Colonel Ifor Bevan`, name: `Heavy Infantry ${i}`, sub: '3,900' });
const SP = (i, x, y) => ({ k: 'own', icon: 'spear', x, y, w: 130, h: 54, n: 8, sc: 1, cap: 'Col.', who: `Heavy Spearmen ${i}: regimental colonel not named in the wiki\nHeavy Spearmen commander: Colonel Thandiwe Ngcobo`, name: `Heavy Spearmen ${i}`, sub: '2,600' });
const AR = (i, x) => ({ k: 'own', icon: 'bow', x, y: 372, w: 120, h: 26, n: 4, rows: 1, cap: 'Capt.', who: `Heavy Archers ${i}: company captain not named in the wiki\nHeavy Archers commander: Captain Henrik Sjöberg`, name: `Heavy Archers ${i}`, sub: '1,300' });
const WB = (i, x, y) => ({ k: 'spec', icon: 'hammer', x, y, w: 150, h: 54, n: 12, cap: 'Col.', who: `Warbreakers ${i} Regiment: regimental colonel not named in the wiki\nWarbreakers: Sever Aldric`, name: `Warbreakers, ${i} Regt`, sub: '3,600' });
const IW = (i, x, y) => ({ k: 'wall', icon: 'sword', x, y, w: 118, h: 54, n: 10, cap: 'Capt.', who: `Ironwall phalanx ${i}: captain not named in the wiki · Ironwall: Kael Varric`, name: `Ironwall ${i}`, sub: '≈3,570' });
// Kael in the middle of his wing, inside a hollow square of Ironwall.
function guardSquare(cx, cy) {
  const [fill, stroke, ink] = C.wall, w = 130, h = 66, x = cx - w / 2, y = cy - h / 2, out = [];
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" fill-opacity="0.5" stroke="${stroke}" stroke-width="1.6"/>`);
  const ov = (ox, oy) => out.push(`<ellipse cx="${ox}" cy="${oy}" rx="9" ry="5" fill="none" stroke="${stroke}" stroke-width="1"/>`);
  for (let i = 0; i < 5; i++) { ov(x + 15 + i * 25, y + 9); ov(x + 15 + i * 25, y + h - 9); }
  for (const oy of [y + 26, y + h - 26]) { ov(x + 15, oy); ov(x + w - 15, oy); }
  out.push(glyph('crown', cx, cy - 2, C.cmd[1], 1.1));
  out.push(tip('Kael Varric, Pillar of the Wall: he stands in the middle of his own line. He has asked for no bodyguard since Varn Ashclaw died in 1059, so the Ironwall put a company round him anyway', `<circle cx="${cx}" cy="${cy}" r="14" fill="transparent"/><circle cx="${cx}" cy="${cy + 10}" r="5" fill="#E2B33C" stroke="${C.cmd[1]}" stroke-width="1.3"/>`));
  out.push(captain(x + 6, y - 2, stroke, 'Capt.', 'Ylva Granholm · Ironwall guard company round Kael'));
  out.push(text(cx, y + h + 13, 'Kael Varric + Ironwall guard', { fill: ink, bold: true }));
  out.push(text(cx, y + h + 26, 'a company (≈300) he did not ask for', { size: 10, fill: '#555' }));
  return out.join('');
}
// Solo Legend: one person, a gold disc with a star.
const pillar = (cx, cy, name, who) => tip(who, `<circle cx="${cx}" cy="${cy}" r="13" fill="${C.cmd[0]}" stroke="${C.cmd[1]}" stroke-width="2.2"/>${glyph('crown', cx, cy, C.cmd[1], 0.8)}`) + text(cx, cy + 25, name, { size: 11, bold: true, fill: C.cmd[2] }) + text(cx, cy + 37, 'Pillar of the Eleven', { size: 9.5, fill: '#8A6D1E' });
const solo = (cx, cy, name, who, kn) => { const c = kn ? C.known : C.solo; return tip(who, `<circle cx="${cx}" cy="${cy}" r="10" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.6"/>${glyph(kn ? 'sword' : 'star', cx, cy, c[1], 0.75)}`) + text(cx, cy + 22, name, { size: 10.5, bold: true, fill: c[2] }); };
// Fortified camp: ditch and palisade, tents, a gate facing the field.
function camp(x, y, w, h, label = 'FORTIFIED CAMP · ditch and palisade dug by the Shield Wall Engineers · aid posts, wagons, siege park, remounts') {
  const st = C.wall[1], out = [`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#EDE6D2" stroke="${st}" stroke-width="2.2" stroke-dasharray="3 3"/>`, `<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="8" fill="none" stroke="#B9AE92" stroke-width="1"/>`];
  out.push(`<rect x="${x + w / 2 - 22}" y="${y - 7}" width="44" height="10" fill="#EDE6D2" stroke="none"/>`); // the gate
  for (let tx = x + 30; tx < x + w - 20; tx += 46) out.push(`<path d="M${tx} ${y + h - 24} l7 -11 l7 11 Z" fill="#D8CCAE" stroke="${st}" stroke-width="0.8"/>`);
  out.push(text(x + 10, y + h - 8, label, { size: 10.5, bold: true, anchor: 'start', fill: '#4A4335' }));
  return out.join('');
}
// Tanks drawn one by one (1 mark = 1 tank), absolute coords.
function tanks(x, y, cols, rows, who, label, sub, below, count = cols * rows) {
  const [fill, stroke, ink] = C.spec, out = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols), c = i % cols, tx = x + c * 14 + (r % 2) * 7, ty = y + r * 10;
    out.push(`<rect x="${tx}" y="${ty}" width="11" height="7" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="1"/><path d="M${tx + 5.5} ${ty + 3.5} V${ty - 2.5}" stroke="${stroke}" stroke-width="1.2"/>`);
  }
  out.push(captain(x - 8, y + 4, stroke, '', who));
  const lx = below ? x + cols * 7 : x + cols * 14 + 12, ly = below ? y + rows * 10 + 14 : y + 12, a = below ? 'middle' : 'start';
  out.push(text(lx, ly, label, { anchor: a, bold: true, fill: ink }));
  out.push(text(lx, ly + 13, sub, { size: 10, anchor: a, fill: '#555' }));
  return out.join('');
}
// Terrain: a low hill (contours), a stream, a wood.
const hill = (cx, cy, rx, ry, label) => [0, 1, 2].map(i => `<ellipse cx="${cx}" cy="${cy}" rx="${rx - i * rx / 3.2}" ry="${ry - i * ry / 3.2}" fill="#E2D5AE" fill-opacity="${0.35 + i * 0.15}" stroke="#B8A57A" stroke-width="1"/>`).join('') + text(cx, cy + ry + 14, label, { size: 10, fill: '#8A7650', bold: true });
const stream = (x, y1, y2, col = '#7FA7C2') => `<path d="M${x} ${y1} ${Array.from({ length: Math.ceil((y2 - y1) / 40) }, (_, i) => `q ${i % 2 ? 8 : -8} 20 0 40`).join(' ')}" fill="none" stroke="${col}" stroke-width="5" stroke-opacity="0.7"/>`;
const wood = (x, y, w, h, label) => { const out = []; for (let ty = y; ty < y + h; ty += 16) for (let tx = x + ((ty / 16) % 2) * 8; tx < x + w; tx += 16) out.push(`<circle cx="${tx}" cy="${ty}" r="7" fill="#B9CFA0" stroke="#6F8F55" stroke-width="0.8"/>`); return out.join('') + text(x + w / 2, y + h + 14, label, { size: 10, fill: '#55703F', bold: true }); };
const zone = (x, w, fill, title, task, top = 84, bot = 880) => `<rect x="${x}" y="${top}" width="${w}" height="${bot - top}" fill="${fill}" opacity="0.45"/>` + text(x + 10, bot - 18, title, { size: 12, bold: true, anchor: 'start', fill: '#444' }) + text(x + 10, bot - 5, task, { size: 10.5, anchor: 'start', fill: '#666' });
const arrow = (d, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="5" stroke-opacity="0.35" stroke-dasharray="14 8" marker-end="url(#ah)"/>`;
const f1 = {
  file: 'starhaven-battlemap-1-first-army.svg',
  title: 'Formation 1 — Ironpass Front: the Ironwall holds, the First Army breaks (open ground)',
  W: 2420, H: 1260, dx: 540,
  sub: 'Doran Ashe\'s 1st Army (~43,400) with Warbreakers, Black Bastions, 60 tanks, Ashstride, chariots · Kael and the Ironwall (25,000) as the anvil · mercenaries Void Hounds, Iron Reavers · Solo Legends Garek Tyrant, Barek Kade, Torak (Vanari legends Shrinkhal, Aranyak, Sarang) · Vanari if Rudra answers',
  enemy: '▲  ENEMY  ▲',
  post: [
    solo(2150, 668, 'Aranyak', 'Aranyak, Solo Legend, Titan Keeper (Vanari): has sat at the Kneeling Titan\'s knee since 1054; walks with Shrinkhal when a Titan has to be held · comes only if Rudra answers'),
    solo(2250, 740, 'Sarang', 'Sarang, Solo Legend, Vanari TreeRunner: scouts the crossings and builds routes a whole column can follow · comes only if Rudra answers'),
  ],
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 560, '#E9E1C9', 'THE ANVIL · Kael Varric and the Ironwall', 'Hold here and never give ground. The enemy is pinned against this wall.'),
    zone(580, 1110, '#F1DCD6', 'THE HAMMER · First Field Army', 'Break the enemy line in the centre: tanks and Warbreakers through the breach.'),
    zone(1690, 440, '#DCEBE4', 'RIGHT FLANK · spears, Ashstride, right cavalry', 'Guard the open flank, then ride through the breach.'),
    zone(2130, 270, '#F6E3D6', 'VANARI · if Rudra answers', 'Shrinkhal holds a Titan for the crews.'),
    camp(740, 975, 1240, 160),
    hill(855, 468, 135, 48, ''),
    hill(1755, 468, 175, 48, ''),
    stream(12, 90, 870),
    text(30, 892, 'stream: the anvil\'s left flank rests on it', { size: 10, anchor: 'start', fill: '#4F7A96', bold: true }),
    wood(2318, 440, 80, 250, 'wood'),
    arrow('M1315 640 L1315 125', '#0F6E56'),
    arrow('M1915 665 L1855 600', '#A32D2D'),
    arrow('M640 700 L572 640 L572 300 L470 165', '#A32D2D'),
  ],
  oval: '1 oval ≈ 300–325 men (a company)',
  lines: [[150, 'SCREEN'], [215, 'FIRST LINE'], [365, 'ARCHERS'], [440, 'MAGES'], [520, 'SECOND LINE'], [640, 'THE HAMMER'], [1000, 'CAMP']],
  unnamed: [ // slots drawn as small markers, with no captain marker of their own
    '**Scorpio battery chiefs** (one per infantry and spear regiment, 10 on this map) — Field Artillery Division; Orvin Slate is the corps\' named gunner',
    '**Polybolus battery chiefs** (2) — Field Artillery Division',
    '**Carroballista battery chiefs** (2, one per cavalry wing) — Field Artillery Division',
    '**Iron Talon battery chiefs** (6) — corps head Bogdan Ashvane',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
    '**Captain of the Ironwall guard company round Kael** — Ironwall',
    '**Vanari Shock Infantry, Kodandin and Thunder Rider leaders** — under Rudra Vanar (ally)',
    '**Iron Tide tank captains** (spearhead 30, second wave 15, reserve 15) — Iron Legion, Cain Drakhar / Bane Crux',
    '**Grey Rite Vigil Cell leader** — under Elysia Nocturne and Seraphine Mire',
    '**Ninth Sky battlemage section leaders** (4, in the front regiments) — Commander Dael Ashe',
  ],
  wing: [
    IW(1, 40, 232), IW(2, 172, 232), IW(3, 304, 232), IW(4, 436, 232),
    IW(5, 172, 540), IW(6, 304, 540),
    { ...IW(7, 590, 1020), sub: '≈3,570 · camp guard', who: 'Ironwall phalanx 7, detached to guard the camp and the aid posts: captain not named in the wiki · Ironwall: Kael Varric' },
    { raw: guardSquare(297, 420) },
    { raw: tanks(1250, 165, 10, 3, 'Iron Tide spearhead: 30 tanks lent from Ironpass · Detachment Captain Matej Velek · Iron Legion: Cain Drakhar, Iron-Marshal Bane Crux', 'Iron Tide spearhead, 30 tanks', 'goes first: the line opens, the tanks go through') },
    { raw: tanks(1265, 552, 8, 2, 'Iron Tide second wave: 15 tanks · Detachment Captain Matej Velek · Iron Legion', 'second wave, 15 tanks', 'with the Warbreakers', 1, 15) },
    { raw: tanks(812, 738, 8, 2, 'Iron Tide reserve: 15 tanks, held with the Black Bastions · Doran\'s call · Detachment Captain Matej Velek', 'tank reserve, 15', 'with the general reserve', 1, 15) },
    { raw: solo(297, 180, 'Garek Tyrant', 'Garek Tyrant, Solo Legend: frontline immovable, attrition specialist · stands in the Ironwall\'s front line') },
    { raw: solo(1165, 655, 'Barek Kade', 'Barek Kade, Solo Legend: elemental fighter for open ground, contracted to the shock infantry · goes in at the breach') },
    { raw: solo(1180, 133, 'Torak', 'Torak, Solo Legend: Void-adjacent monster killer, contracted to Zareth Kull\'s Void Breakers') },
    { k: 'merc', icon: 'sword', x: 1960, y: 805, w: 150, h: 30, n: 4, rows: 1, cap: 'Cmdr.', who: 'Commander Grena Vashk, Iron Reavers (mercenary, Rhegar\'s HQ reserve): a shock and pursuit company, never a garrison', name: 'Iron Reavers (mercenary)', sub: '1,000' },
    { k: 'ally', icon: 'sword', x: 2150, y: 232, w: 150, h: 54, n: 4, rows: 1, dash: 1, cap: 'Capt.', who: 'Vanari Shock Infantry (gorilla-blooded, iron gada): captain not named · High Chieftain Rudra Vanar', name: 'Vanari Shock Infantry', sub: '1,000 · ally' },
    { k: 'ally', icon: 'bow', x: 2150, y: 372, w: 150, h: 26, n: 5, rows: 1, dash: 1, cap: 'Capt.', who: 'The Kodandin, Vanari archers: captain not named · High Chieftain Rudra Vanar', name: 'The Kodandin', sub: '1,500 · ally' },
    { wedge: 1, k: 'ally', cx: 2225, y: 520, w: 140, h: 75, who: 'Vanari Thunder Riders on Thunderfang great cats: leader not named · High Chieftain Rudra Vanar', name: 'Vanari Thunder Riders', sub: '600 · sabretooth cats' },
    { raw: solo(2225, 182, 'Shrinkhal', 'Shrinkhal, the Chained Warrior (Vanari): holds a Titan with hands and chains so the Titanbreaker crews can work · answers to Rudra Vanar') },
  ],
  items: [
    // screen
    { k: 'spec', icon: 'paw', x: 330, y: 122, w: 110, h: 22, n: 5, rows: 1, who: 'Ironpack handlers: leader not named · Ironpack founder Kaida Ironbone', cap: false, name: 'Ironpack, 100 pairs', sub: '' },
    { k: 'spec', icon: 'dagger', x: 880, y: 122, w: 110, h: 22, n: 4, rows: 1, who: 'Dusk Corps company: captain not named · Dusk Corps: Nerys Ashborne', cap: 'Capt.', name: 'Dusk Corps company', sub: '' },
    { k: 'spec', icon: 'paw', x: 1160, y: 122, w: 110, h: 22, n: 5, rows: 1, who: 'Ironpack handlers: leader not named · Ironpack founder Kaida Ironbone', cap: false, name: 'Ironpack, 100 pairs', sub: '' },
    { k: 'merc', icon: 'paw', x: 480, y: 122, w: 110, h: 22, n: 2, rows: 1, cap: 'Cmdr.', who: 'Commander Cren Voss, the Void Hounds (mercenary monster hunters, standing Ironpass contract: no Titans, the Hounds choose the fight)', name: 'Void Hounds (mercenary)', sub: '69 · silver edges' },
    // first line: spears anchor the flanks, heavy infantry the centre
    { ...SP(1, 255, 232) }, HI(1, 405, 232, 1), HI(2, 595, 232, 1), HI(3, 785, 232, 1), HI(4, 975, 232, 1), { ...SP(2, 1165, 232) },
    // chariots on the open left wing, in front of the second line
    { k: 'spec', icon: 'wheel', x: 50, y: 395, w: 170, h: 24, n: 6, rows: 1, cap: 'Capt.', who: 'Chariot Runners contingent: captain not named · pool allocated by Rhegar Thorne (250 chariots across the field armies)', name: 'Chariot Runners contingent', sub: 'open-ground strike · javelins' },
    // the Ashstride centaurs guard the right flank
    { wedge: 1, k: 'spec', cx: 1440, y: 500, w: 150, h: 70, who: 'Chief Veth Sunreach, the Ashstride Warband', name: 'Ashstride Warband (centaurs)', sub: '500 · Veth Sunreach · lent by Rhegar' },
    // Iron Talon batteries in the gaps between first-line blocks
    ...[383, 573, 763, 953, 1143, 1300].map(x => ({ battery: 1, k: 'sup', x, y: 322, name: '' })),
    { raw: tip('Iron Talon Batteries ×6 (anti-air): Bogdan Ashvane', text(1311, 352, 'Iron Talon ×6', { size: 9, fill: '#555' })) },
    // archers right behind the infantry they shoot over
    AR(1, 410), AR(2, 560), AR(3, 710), AR(4, 860), AR(5, 1010),
    // Jade Crossbow contingent beside the archers (deadly inside 60 yards)
    { k: 'spec', icon: 'xbow', x: 1160, y: 372, w: 120, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Jade Crossbow contingent: captain not named · pool allocated by Rhegar Thorne', name: 'Jade Crossbow contingent', sub: 'fast reload · short range' },
    // the guns: borrowed batteries on the flanks of the mage line
    // guns spread in sections (one strike can't take them all) but every section fires on the breach point
    { k: 'sup', icon: 'gun', x: 205, y: 450, w: 100, h: 24, n: 6, rows: 1, cap: 'Col.', who: 'Forgepact Battery, cannon section A (6 cannon, lent from Rhegar\'s reserve): Colonel Dessa Marrow commands the whole battery from here · with Brokk Graniteborn of Stonemark', name: '', sub: '' },
    { k: 'mage', icon: 'gun', x: 315, y: 450, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section A, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: '', sub: '' },
    { raw: text(295, 492, 'Forgepact 6 cannon · Arcane ×2', { size: 10, fill: '#3A3A3A', bold: true }) },
    { k: 'sup', icon: 'gun', x: 395, y: 598, w: 80, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Forgepact mortar section 1 (4 mortars): section chief not named · Forgepact Battery: Colonel Dessa Marrow', name: 'Mortars ×4', sub: '' },
    { k: 'sup', icon: 'gun', x: 1065, y: 598, w: 80, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Forgepact mortar section 2 (4 mortars): section chief not named · Forgepact Battery: Colonel Dessa Marrow', name: 'Mortars ×4', sub: '' },
    { k: 'heal', icon: 'cross', x: 430, y: 450, w: 110, h: 24, n: 3, rows: 1, cap: false, who: 'Ashen Battle Wardens: healers who advance with the line · Commander Lena Crest', name: 'Ashen Battle Wardens', sub: 'heal on the move' },
    { k: 'mage', icon: 'gun', x: 1050, y: 450, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section B, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: '', sub: '' },
    { k: 'sup', icon: 'gun', x: 1130, y: 450, w: 100, h: 24, n: 6, rows: 1, cap: 'Capt.', who: 'Forgepact Battery, cannon section B (6 cannon): section chief not named · Forgepact Battery: Colonel Dessa Marrow', name: '', sub: '' },
    { k: 'sup', icon: 'gun', x: 1240, y: 450, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Stonethrow battery (Voidbane payload): captain not named · Stonethrow Corps: Vera Holt', name: '', sub: '' },
    { raw: text(1185, 492, 'Arcane ×2 · Forgepact 6 cannon · Stonethrow', { size: 10, fill: '#3A3A3A', bold: true }) },
    // mages and countermagic behind the archers
    { k: 'mage', icon: 'star', x: 575, y: 450, w: 120, h: 24, n: 4, rows: 1, who: 'The 1st Army\'s own battlemage company (every field army has one since the Winter Council of 1059): captain not named · passed Commander Dael Ashe\'s exams', cap: 'Capt.', name: 'Battlemage company', sub: 'the 1st\'s own, since 1060' },
    { k: 'mage', icon: 'star', x: 740, y: 450, w: 120, h: 24, n: 3, rows: 1, who: 'Runebreakers 450: captain not named · Runebreakers: Cassia Vayne · Rune-Shield Guard: Shield-Captain Wiebke Brandl', cap: 'Capt.', name: 'Runebreakers 450', sub: '+ Rune-Shield Guard, Null-Hunters' },
    { k: 'spec', icon: 'spear', x: 920, y: 450, w: 120, h: 24, n: 3, rows: 1, who: 'Fang Order detachment: captain not named · Order Master Cray, under Zareth Kull', cap: 'Capt.', name: 'Fang Order detachment', sub: 'Void Breakers (Zareth Kull)' },
    // second line covers the gaps of the first (checkerboard)
    SP(3, 255, 540), HI(5, 500, 540), HI(6, 880, 540), SP(4, 1165, 540),
    { k: 'own', icon: 'spear', x: 50, y: 540, w: 150, h: 40, n: 6, who: 'Ironveil battalion: captain not named · Ironveil Spear Corps: Drel Voss', cap: 'Capt.', name: 'Ironveil Spear battalion', sub: '+ Halberdiers' },
    // the Ironpass tank detachment opens the breach for the Warbreakers behind it
    { raw: piece(425, 556, 'sup', 'xbow', 'Polybolus repeater battery (defensive line) · Field Artillery Division') + piece(1100, 556, 'sup', 'xbow', 'Polybolus repeater battery (defensive line) · Field Artillery Division') },
    { raw: piece(235, 720, 'sup', 'xbow', 'Carroballista battery, rides with the cavalry · Field Artillery Division') + piece(1305, 720, 'sup', 'xbow', 'Carroballista battery, rides with the cavalry · Field Artillery Division') },
    // embedded cells near the centre: priests and the Grey Rite
    { k: 'spec', icon: 'star', x: 300, y: 805, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests: courage, Void resistance) · founded by Sister-Commander Edda Rensh', name: 'Dawnplate cells', sub: 'priests' },
    { k: 'mage', icon: 'eye', x: 450, y: 805, w: 110, h: 20, n: 2, rows: 1, cap: false, who: 'Grey Rite Vigil Cell (watches our own side for the Void) · Elysia Nocturne and Seraphine Mire', name: 'Grey Rite Vigil Cell', sub: '' },
    // Black Bastions: Rhegar's heaviest field infantry, held at the hinge between anvil and hammer, where the line is most likely to break
    { k: 'spec', icon: 'sword', x: 255, y: 640, w: 150, h: 54, n: 12, cap: 'Capt.', who: 'Bastion-Captain Magnus Ödegaard, Black Bastions (under Rhegar; primary with the 1st and 3rd) · Doran\'s general reserve: sent to the hinge if it bends, or into the breach', name: 'Black Bastions', sub: '3,600 · general reserve' },
    // the hammer, held back behind the centre
    { k: 'spec', icon: 'hammer', x: 430, y: 664, w: 150, h: 28, n: 3, rows: 1, cap: 'Capt.', who: 'Forge-Captain Hrefna Anvilsong, Grundhammer Forge Team (200) with Guard-Captain Urzog Blackmaul\'s Ironhold Guard (500) round each hammer · Ironbreaker Mace Corps, Torvan Grund · go in with the Warbreakers to break Void plate and Minotaurs', name: 'Grundhammer + Ironhold Guard', sub: '200 + 500 · plate-breakers' },
    WB('1st', 640, 650), WB('2nd', 810, 650), WB('3rd', 640, 775), WB('4th', 810, 775),
    { raw: captain(612, 725, '#0F6E56', '', 'Sever Aldric, the Warbreakers') + text(600, 745, 'Sever Aldric', { size: 10, fill: '#085041', bold: true, anchor: 'end' }) },
    // assault cavalry on both wings, held back to exploit the breach
    { wedge: 1, k: 'own', cx: 140, y: 660, w: 170, h: 90, who: 'Left wing leader not named · Assault Cavalry: Colonel Bayram Aksoy', name: 'Assault Cavalry, left wing', sub: '1,500 · Dreadmaw mounts' },
    { wedge: 1, k: 'own', cx: 1420, y: 660, w: 170, h: 90, who: 'Right wing leader not named · Assault Cavalry: Colonel Bayram Aksoy', name: 'Assault Cavalry, right wing', sub: '1,500 · Dreadmaw mounts' },
    // command on the rise behind the hammer
    { k: 'cmd', icon: 'banner', x: 1040, y: 700, w: 160, h: 30, n: 6, rows: 1, who: 'Field Marshal Doran Ashe · guard captain and deputy: Dagny Strand', cap: 'Capt.', name: 'Doran Ashe + Elite Cavalry Guard 96', sub: 'guard: Capt. Dagny Strand · Undying Colors' },
    { k: 'spec', icon: 'wing', x: 1075, y: 790, w: 90, h: 20, n: 3, rows: 1, who: 'Aerie-Captain Sola Dren · Dawnwatch Aerie, Skywarden Corps', cap: false, name: 'Skywarden aerie', sub: 'eyes overhead' },
    // aid posts and engineers at the back
    { k: 'sup', icon: 'eye', x: 1210, y: 790, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Thread-Runners and Projection Crystal relay (Resonance Corps) · Bob Vale', name: 'Thread-Runners + relay', sub: 'messages' },
    { k: 'sup', icon: 'hammer', x: 880, y: 1010, w: 120, h: 26, n: 4, rows: 1, cap: false, who: 'Siege train park: trebuchets, onagers, towers, rams and sappers wait here for the next siege', name: 'Siege train park', sub: 'not used in the field' },
    { k: 'heal', icon: 'cross', x: 230, y: 1010, w: 150, h: 26, n: 4, rows: 1, who: 'Ashen Guard detachment (Seraphine Mire) · Healer-Captain Fatou Diallo', cap: false, name: 'Combat Healers (Ashen Guard)', sub: '' },
    { k: 'heal', icon: 'cross', x: 420, y: 1010, w: 150, h: 26, n: 4, rows: 1, who: 'Apothecary Corps: Isolde Cren', cap: false, name: 'Apothecary Corps', sub: '' },
    { k: 'sup', icon: 'hammer', x: 690, y: 1010, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'Iron Road Corps supply column: Senn Aldric', name: 'Iron Road supply column', sub: 'wagons + supply guard' },
    { k: 'heal', icon: 'horse', x: 1030, y: 1010, w: 150, h: 26, n: 4, rows: 1, who: 'Mercy Riders: captain not named · Ashen Guard, Seraphine Mire', cap: false, name: 'Mercy Riders', sub: 'carry wounded back' },
    { k: 'sup', icon: 'hammer', x: 1220, y: 1010, w: 150, h: 26, n: 4, rows: 1, who: 'Shield Wall Engineers: Commander Calla Brennick', cap: 'Capt.', name: 'Shield Wall Engineers', sub: 'detachment' },
  ],
  legend: [['own', '1st Field Army'], ['wall', 'Ironwall (Kael)'], ['spec', 'special units'], ['ally', 'ally (dashed: if they come)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Heavy Infantry 23,400 · Heavy Spearmen 10,400 · Heavy Archers 6,500 · Assault Cavalry 3,000 · Warbreakers 4 Regiments × 3,600. Regiment sizes of approximately 2,600–3,900 are estimates for this map.',
    'Navy flags inside the blocks: Undying Colors standard bearers in the 3rd rank (hover). Terrain: the guns are spread in sections on two low hills (shaded ovals), with the mortars in the centre gap, so one strike can\'t take them all, and every section fires on the breach point; a stream covers the anvil\'s left, a wood the Vanari\'s right. Tank marks: 1 mark = 1 tank. Small squares: Ninth Sky battlemage sections (star) in the front regiments, Scorpio bolt-throwers with every regiment, Polybolus repeaters in the second line, Carroballistas with the cavalry. The siege train waits in the camp\'s park for the next siege.',
    'Ironpass itself is held by its garrison and guns under Warden Brek Stonefall (Kael\'s deputy), with the Stoneward Guardian. Kael has asked for no bodyguard since Varn Ashclaw died in winter 1059; the Ironwall put a company round him anyway. Ironmere is left off: its road west runs through the Void Front.',
  ],
};

// ---- Formation 2: the Second Field Army in open field, any front (Speed Doctrine) ----
const MI = (i, x, y, nm) => ({ k: 'own', icon: 'sword', x, y, w: 180, h: 54, n: 8, sc: 1, nm, cap: 'Col.', who: `Medium Infantry ${i}: regimental colonel not named in the wiki\nMedium Infantry commander: Colonel Malia Kahale`, name: `Medium Infantry ${i}`, sub: '2,600' });
const LI = (i, x) => ({ k: 'own', icon: 'spear', x, y: 238, w: 200, h: 30, n: 8, rows: 1, cap: 'Col.', who: `Light Infantry ${i}: regimental colonel not named in the wiki\nLight Infantry commander: Colonel Tiago Carvalho`, name: `Light Infantry ${i}`, sub: '2,600 · javelins, then back through the lanes' });
const AR2 = (i, x) => ({ k: 'own', icon: 'bow', x, y: 482, w: 130, h: 26, n: 4, rows: 1, cap: 'Capt.', who: `Archers ${i}: company captain not named in the wiki\nArchers commander: Captain Meenakshi Raghunathan`, name: `Archers ${i}`, sub: '1,300' });
const GA = (i, x, y) => ({ k: 'spec', icon: 'paw', x, y, w: 220, h: 60, n: 10, cap: 'Elder', who: `Gauntlet Army war-band ${i}: war-band elder not named in the wiki · War-Elder Vrakas Stonehide`, name: `Gauntlet war-band ${i}`, sub: '3,120 · unarmed' });

// griffins in a V: 1 mark = 12 Stormriders
const flight = (cx, cy) => tip('Stormriders, 96 Storm Elves on War Griffins (8 flights of 12) · Senior Flight Leader Nyota Kilonzo · Pillar Aurelia Vex', Array.from({ length: 8 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2) + (i ? 0 : 0); return glyph('wing', cx + s * k * 22, cy + k * 7, '#2E6A9A', 0.8); }).join('')) + text(cx, cy + 46, 'Stormriders, 96', { bold: true, fill: '#1F4E73' }) + text(cx, cy + 59, 'strike from altitude before the lines meet', { size: 10, fill: '#555' });
const SLED = (x, y, l) => ({ k: 'ally', icon: 'gun', x, y, w: 90, h: 24, n: 5, rows: 1, dash: 1, cap: 'Capt.', who: `Rime-Mortar War-Sleds, section ${l} (10 sleds, snow-elk teams, frost shells): sled-captain not named · Frostspire Dominion, Sovereign Eirathra Veyl Frostborne`, name: `Rime-Mortars ×10`, sub: 'frost shells' });
// griffins in a V: 1 mark = 12 Stormriders
const f2n = {
  file: 'starhaven-battlemap-2a-second-army-north.svg',
  title: 'Formation 2a — Northern Front: the Second Army\'s Speed Doctrine (snow plain north of Frosthold)',
  W: 2420, H: 1300,
  sub: 'Clea Halvorsen\'s 2nd Army (~45,000 with Windlance) · Aurelia Vex and the Stormriders in the sky · the Gauntlet Army on its own front · Frostspire guns and Ice-Mages · Silver Swan North · mercenaries Red Bone Cavalry, Silverchain Mages · Solo Legends Iskar Valanthe, Vorn Ashcaller, Lyss Anven, Osveth Edravane (Frostspire)',
  enemy: '▲  ENEMY: whatever comes down from the north (Vel\'Nathar)  ▲',
  post: [
    solo(930, 150, 'Osveth Edravane', 'Osveth Edravane, Solo Legend, snow archer and trapper of Frostspire: comes with the Frostspire contingent and hunts the enemy\'s scouts in the snow'),
  ],
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 580, '#EFE2D0', 'THE GAUNTLET · Vrakas Stonehide\'s own front', 'Grapple and break whatever comes down the west side. No blades.', 160, 920),
    zone(600, 1040, '#E6EBD3', 'THE SPEED LINE · Second Field Army', 'Slings and javelins first, then the line; the Ironline and the Ashrunners go through the gap.', 160, 920),
    zone(1640, 760, '#DCE6F0', 'THE DAWN WEDGE · cavalry country', 'Windlance baits, Silver Swan pins, the Dawnlancers break, the Depth and Red Bone pursue.', 160, 920),
    `<rect x="20" y="84" width="2380" height="74" fill="#D6E6F3" opacity="0.7"/>`,
    text(30, 102, 'THE SKY · Aurelia Vex\'s wing (Pillar of the Sky)', { size: 12, bold: true, anchor: 'start', fill: '#1F4E73' }),
    text(30, 116, 'Zephyros turns the weather over the field; the Stormriders hit the enemy\'s rear and guns first.', { size: 10.5, anchor: 'start', fill: '#3B5F7A' }),
    camp(760, 1010, 1220, 160, 'FORTIFIED CAMP on the Frosthold road · ditch and palisade dug by the Shield Wall Engineers · aid posts, sleds and wagons, remounts'),
    hill(1150, 576, 230, 46, ''),
    hill(2210, 690, 150, 40, ''),
    stream(12, 170, 910),
    text(30, 932, 'frozen stream: the Gauntlet\'s left rests on it', { size: 10, anchor: 'start', fill: '#4F7A96', bold: true }),
    wood(2318, 420, 40, 170, 'pines'),
    arrow('M1250 160 L1250 92', '#2E6A9A'), arrow('M1560 160 L1640 92', '#2E6A9A'),
    arrow('M1900 380 L1900 168', '#A32D2D'),
    arrow('M1080 760 L1080 640 L1180 340 L1180 172', '#0F6E56'),
    arrow('M1760 210 L1700 300', '#993C1D'),
  ],
  oval: '1 oval ≈ 300–325 men (a company)',
  lines: [[178, 'SCREEN'], [258, 'LIGHT INFANTRY'], [372, 'FIRST LINE'], [495, 'ARCHERS'], [572, 'GUNS · MAGES'], [672, 'SECOND LINE'], [790, 'RESERVE'], [1040, 'CAMP']],
  unnamed: [
    '**Scorpio battery chiefs** (4, one per Medium Infantry regiment in the first line) — Field Artillery Division; Orvin Slate is the corps\' named gunner',
    '**Polybolus battery chiefs** (2) — Field Artillery Division',
    '**Carroballista battery chiefs** (2, with the cavalry) — Field Artillery Division',
    '**Iron Talon battery chiefs** (6) — corps head Bogdan Ashvane',
    '**Ninth Sky battlemage section leaders** (4, in the first-line regiments) — Commander Dael Ashe',
    '**Stormrider flight leaders** (8 flights of 12) — Pillar Aurelia Vex',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
    '**Grey Rite Vigil Cell leader** — under Elysia Nocturne and Seraphine Mire',
  ],
  items: [
    // the sky
    { raw: solo(1250, 112, 'Aurelia Vex on Zephyros', 'Aurelia Vex, Pillar of the Sky, on Zephyros (Elder Storm Dragon): fights beside the 2nd as her own wing; the weather over the field is hers') },
    { raw: flight(1560, 100) },
    { raw: solo(1100, 112, 'Iskar Valanthe', 'Iskar Valanthe, Solo Legend, glaive-dancer and griffon rider of Skyperch: flies with Aurelia (they are engaged)') },
    { k: 'spec', icon: 'wing', x: 700, y: 108, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Veilwatch Aerie (Western Ashwing scouts), Skywarden Corps: Aerie-Captain Ryn Vael', name: 'Veilwatch Aerie', sub: '' },
    // Gauntlet front (west)
    { k: 'spec', icon: 'paw', x: 40, y: 182, w: 120, h: 24, n: 3, rows: 1, cap: false, who: 'Beastmen Berserkers of the East with their Ironboars, lent by Rhegar: hunt-leader not named in the wiki', name: 'Beastmen Berserkers', sub: '720 + Ironboars · lent by Rhegar' },
    { k: 'spec', icon: 'paw', x: 230, y: 182, w: 200, h: 26, n: 6, rows: 1, cap: 'Chief', who: 'War-Chief Brex Ashpaw, Ashpaw Volunteers: the Gauntlet\'s fast forward shock', name: 'Ashpaw Volunteers', sub: '1,875 · fast shock' },
    { ...GA(1, 50, 305), cap: 'Elder', who: 'War-Elder Vrakas Stonehide (67): still fights in the front rank of war-band 1' }, GA(2, 320, 305), GA(3, 50, 440), GA(4, 320, 440),
    SLED(250, 560, 'A'),
    { battery: 1, k: 'sup', x: 560, y: 420, name: '' },
    { wedge: 1, k: 'own', cx: 150, y: 640, w: 150, h: 80, who: 'Light Cavalry, west wing: wing leader not named · Light Cavalry: Captain Aziz Rahimov', name: 'Light Cavalry, west', sub: '1,250 · outer eyes, flank screen' },
    { k: 'spec', icon: 'paw', x: 330, y: 680, w: 200, h: 40, n: 10, rows: 2, cap: false, who: 'Gauntlet Army fifth war-band, held back: the elders send it where a war-band is held', name: 'Gauntlet reserve', sub: '3,120' },
    // screen
    { k: 'own', icon: 'sling', x: 700, y: 182, w: 140, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Captain Ezra Ben-Ami, Northern Slingers: stone, then metal, then the small bombs', name: 'Northern Slingers', sub: '1,250 · open the battle' },
    { k: 'own', icon: 'sling', x: 1380, y: 182, w: 140, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Northern Slingers, second half: half-company captain not named · Captain Ezra Ben-Ami', name: 'Northern Slingers', sub: '1,250' },
    { k: 'ally', icon: 'paw', x: 1040, y: 182, w: 110, h: 22, n: 2, rows: 1, dash: 1, cap: false, who: 'Whitecoat Stalkers (Frostspire hunters with snow-cats): leader not named · they hunt the enemy\'s scouts', name: 'Whitecoat Stalkers', sub: '400 · ally' },
    { raw: solo(1230, 192, 'Lyss Anven', 'Lyss Anven, Solo Legend: precision archery, long-range elimination · works the screen for enemy officers') },
    LI(1, 640), LI(2, 900), LI(3, 1160), LI(4, 1420),
    // first line: Frostlock guns on both ends (gun line and pike line at once)
    { k: 'ally', icon: 'gun', x: 612, y: 352, w: 84, h: 54, n: 3, rows: 1, dash: 1, cap: 'Cmdr.', who: 'Frostlock Gunners: field commander Drazmera Mavroth · rune-spark long guns with halberd blades (powder will not light in this cold)', name: 'Frostlock', sub: '750 · ally' },
    MI(1, 720, 352, 1), MI(2, 935, 352, 1), MI(3, 1150, 352, 1), MI(4, 1365, 352, 1),
    { k: 'ally', icon: 'gun', x: 1568, y: 352, w: 68, h: 54, n: 3, rows: 1, dash: 1, cap: 'Capt.', who: 'Frostlock Gunners, second company: company captain not named · Drazmera Mavroth', name: 'Frostlock', sub: '750 · ally' },
    ...[905, 1120, 1335, 1545, 690].map(x => ({ battery: 1, k: 'sup', x, y: 436, name: '' })),
    { raw: tip('Iron Talon Batteries ×6 (anti-air): Bogdan Ashvane', text(1611, 466, 'Iron Talon ×6', { size: 9, fill: '#555' })) },
    // archers, and Clea forward in the middle of them
    AR2(1, 700), AR2(2, 880), AR2(3, 1260), AR2(4, 1440),
    { k: 'cmd', icon: 'banner', x: 1040, y: 478, w: 170, h: 30, n: 6, rows: 1, cap: 'FM', who: 'Field Marshal Clea Halvorsen with her Elite Cavalry Guard (80 + 16 in reserve): she reads the battle from closer than most Field Marshals like', name: 'Clea Halvorsen + Guard 96', sub: 'forward, by doctrine' },
    // guns and mages on the low rise
    { k: 'mage', icon: 'star', x: 640, y: 560, w: 110, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'The 2nd Army\'s own battlemage company: captain not named · passed Commander Dael Ashe\'s exams', name: 'Battlemage company', sub: 'the 2nd\'s own' },
    { k: 'ally', icon: 'star', x: 790, y: 560, w: 110, h: 24, n: 3, rows: 1, dash: 1, cap: 'Head', who: 'Frostspire Ice-Mages (300): Saga Rimvald, head of the Ice-Mages · they lock the ground under the enemy and freeze the stream to cross it', name: 'Ice-Mages', sub: '300 · Saga Rimvald' },
    SLED(960, 560, 'B'),
    { k: 'sup', icon: 'gun', x: 1080, y: 560, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Stonethrow battery (Voidbane payload): captain not named · Stonethrow Corps: Vera Holt', name: 'Stonethrow', sub: 'Voidbane' },
    { k: 'merc', icon: 'star', x: 1190, y: 560, w: 100, h: 24, n: 2, rows: 1, cap: 'Gen.', who: 'Silverchain Mages (mercenary, 92): Arcanist-General Mael Sorn · contract by Arch-Contractor Thessaly Arkwright · ward-breaking and counter-magic', name: 'Silverchain', sub: '92 · mercenary' },
    { raw: solo(1335, 572, 'Vorn Ashcaller', 'Vorn Ashcaller, S-rank adventurer and Void Breaker contractor: goes where the Void shows itself') },
    { k: 'mage', icon: 'gun', x: 1528, y: 560, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section A, lent from Vaelmark (mana-fired, so the cold does not stop it): section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: 'lent' },
    { k: 'heal', icon: 'cross', x: 1400, y: 560, w: 110, h: 24, n: 3, rows: 1, cap: false, who: 'Ashen Guard detachment (combat healers, Seraphine Mire): healer-captain not named', name: 'Combat Healers', sub: 'forward aid' },
    // second line: the Ironline widens the breach, then the Ashrunners
    { k: 'own', icon: 'sword', x: 935, y: 652, w: 165, h: 54, n: 7, cap: 'Col.', who: 'Colonel Ulrik Lund, Coldmarch Ironline: sword and shield, the wave that follows the light infantry and widens the breach', name: 'Coldmarch Ironline', sub: '≈2,190' },
    { k: 'own', icon: 'sword', x: 1150, y: 652, w: 165, h: 54, n: 7, cap: 'Capt.', who: 'Coldmarch Ironline, second half: officer not named · Colonel Ulrik Lund', name: 'Coldmarch Ironline', sub: '≈2,190' },
    { raw: tip('Maren Coldhand, Cold-March veteran in the Ironline\'s front rank', `<circle cx="1130" cy="679" r="5" fill="#E2B33C" stroke="#A32D2D" stroke-width="1.2"/>`) },
    { raw: piece(700, 668, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') + piece(1360, 668, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') },
    { k: 'spec', icon: 'dagger', x: 980, y: 775, w: 240, h: 40, n: 12, rows: 2, cap: 'Capt.', who: 'Rush-Captain Iven Dusken, the Ashrunners: 72 rush squads into the ten seconds between a line cracking and collapsing', name: 'The Ashrunners', sub: '3,600 · gap exploitation' },
    // general reserve
    { ...MI(5, 700, 762), sc: 0, sub: '2,600 · general reserve' },
    { k: 'spec', icon: 'spear', x: 1290, y: 775, w: 120, h: 40, n: 3, rows: 1, cap: 'Capt.', who: 'Knight-Captain Constance Whitlock, Exorcist Knights (Holy Knights, Brynhild Voss): flame lances against what the Void sends · lent from Frosthold', name: 'Exorcist Knights', sub: '720 · reserve' },
    { k: 'spec', icon: 'star', x: 1440, y: 760, w: 100, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests: courage, Void resistance) · founded by Sister-Commander Edda Rensh', name: 'Dawnplate cells', sub: '' },
    { k: 'mage', icon: 'eye', x: 1440, y: 820, w: 100, h: 20, n: 2, rows: 1, cap: false, who: 'Grey Rite Vigil Cell (watches our own side for the Void) · Elysia Nocturne and Seraphine Mire', name: 'Grey Rite Vigil Cell', sub: '' },
    // cavalry country (east)
    { wedge: 1, k: 'own', cx: 1780, y: 196, w: 120, h: 56, who: 'Irae Duskwind, Windlance Cavalry (mounted archers, attached): Bait Doctrine, draw the enemy onto the Silver Swan', name: 'Windlance Cavalry', sub: '1,125 · bait' },
    { wedge: 1, k: 'spec', cx: 2240, y: 210, w: 130, h: 64, who: 'Rider-Captain Hekla Torfadóttir, Silver Swan North Lance Corps (Coldblood Cross horses) · Silver Swan Corps: Reva Stallforth', name: 'Silver Swan North lances', sub: 'flank guard · lent' },
    { k: 'spec', icon: 'xbow', x: 2050, y: 232, w: 120, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Silver Swan Mounted Crossbowmen, North: captain not named · Rider-Captain Hekla Torfadóttir', name: 'Swan crossbows', sub: 'pin, then the lances close' },
    { k: 'spec', icon: 'horse', x: 2180, y: 330, w: 120, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Silver Swan Pursuit Riders, North: captain not named · Rider-Captain Hekla Torfadóttir', name: 'Swan pursuit riders', sub: '' },
    // the Dawn Wedge: Point, Wings, Depth
    { wedge: 1, k: 'own', cx: 1900, y: 405, w: 180, h: 95, who: 'Lance-Commander Aera Coldwind at the tip of the Point (First Lance): breaks the line and holds the breach for the Wings', name: 'The Point, First Lance', sub: '1,440 · Dawnlancers' },
    { wedge: 1, k: 'own', cx: 1730, y: 470, w: 110, h: 60, who: 'Lance-Captain Nilufar Saidova, the Wings (Second Lance): one squad peels left through the breach', name: 'Wings, left', sub: '720' },
    { wedge: 1, k: 'own', cx: 2070, y: 470, w: 110, h: 60, who: 'The Wings (Second Lance), right squad: squad leader not named · Lance-Captain Nilufar Saidova', name: 'Wings, right', sub: '720' },
    { wedge: 1, k: 'own', cx: 1900, y: 625, w: 170, h: 85, who: 'Lance-Captain Rasmus Kask, the Depth (Third Lance): reserve, then the Long Dawn Pursuit', name: 'The Depth, Third Lance', sub: '1,440 · reserve and pursuit' },
    SLED(2165, 672, 'C'),
    { k: 'mage', icon: 'gun', x: 2268, y: 672, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section B, lent from Vaelmark (mana-fired, so the cold does not stop it): section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: '' },
    { raw: piece(1700, 600, 'sup', 'xbow', 'Carroballista battery, rides with the cavalry · Field Artillery Division') + piece(2085, 600, 'sup', 'xbow', 'Carroballista battery, rides with the cavalry · Field Artillery Division') },
    { wedge: 1, k: 'merc', cx: 2090, y: 772, w: 140, h: 66, who: 'Ride-Captain Dusk Ferren, Red Bone Cavalry (mercenary, Rhegar\'s HQ reserve; home: the Coldmarch)', name: 'Red Bone Cavalry', sub: '1,500 · mercenary · pursuit' },
    { wedge: 1, k: 'own', cx: 2290, y: 772, w: 120, h: 66, who: 'Light Cavalry, east wing: wing leader not named · Light Cavalry: Captain Aziz Rahimov', name: 'Light Cavalry, east', sub: '1,250' },
    { k: 'sup', icon: 'eye', x: 1700, y: 800, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Thread-Runners and Projection Crystal relay (Resonance Corps) · Bob Vale', name: 'Thread-Runners + relay', sub: 'messages' },
    // camp
    { ...MI(6, 560, 1040), sc: 0, w: 170, sub: '2,600 · camp guard' },
    { k: 'heal', icon: 'cross', x: 800, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Apothecary Corps: Isolde Cren', name: 'Apothecary Corps', sub: '' },
    { k: 'heal', icon: 'horse', x: 980, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Highfold Mercy, the Mercy Riders of the north on 60 Snowtusk war elk: Ela Voss · crew chief Takko Frostwick · lent from Frosthold', name: 'Highfold Mercy (elk)', sub: 'carry wounded back' },
    { k: 'sup', icon: 'hammer', x: 1160, y: 1045, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'Iron Road Corps supply column: Senn Aldric', name: 'Iron Road supply column', sub: 'sleds and wagons' },
    { k: 'spec', icon: 'horse', x: 1360, y: 1045, w: 150, h: 26, n: 3, rows: 1, cap: false, who: 'The Dawnrunner Stable (120 Stable Riders and the remounts bred by Marcus Ironmane) · Aera Coldwind calls it the Dawnlancers\' most irreplaceable part', name: 'Dawnrunner Stable', sub: 'remounts' },
    { k: 'sup', icon: 'hammer', x: 1540, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Shield Wall Engineers detachment: Commander Calla Brennick', name: 'Shield Wall Engineers', sub: 'detachment' },
    { k: 'sup', icon: 'hammer', x: 1720, y: 1045, w: 120, h: 26, n: 3, rows: 1, cap: false, who: 'Light siege train: the 2nd travels light, so only onagers and sappers come with it', name: 'Light siege park', sub: 'onagers, sappers' },
  ],
  legend: [['own', '2nd Field Army'], ['spec', 'special units'], ['ally', 'ally (Frostspire)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Medium Infantry 15,600 · Light Infantry 10,400 · Coldmarch Ironline 4,375 · Archers 5,200 · Slingers 2,500 · Light Cavalry 2,500 · Dawnlancers 3 Lances × 1,440 · Windlance 1,125 · Gauntlet Army 15,600. Splits into regiments are a chart convention.',
    'Guns are spread: Frostlock companies on both ends of the line, Rime-Mortar sleds in three sections (west, centre, east), Stonethrow on the rise, two Arcane Cannon sections (centre, east); powder does not light in this cold, so the Forgepact stays south. Small squares: Ninth Sky sections (star) and Scorpios with the first-line regiments, Polybolus in the second line, Carroballistas with the cavalry. Navy flags: Undying Colors.',
    'Frosthold keeps its own garrison (Wyld Frostmere, the Snowtusk Highfolds, the Frosthold Void Company, the Frostcleave Guardian) and does not march. The Gauntlet Army needs its own front (its card), so it holds the west beside the 2nd and not inside its line.',
  ],
};

const f2 = {
  bg: '#F6EEDC',
  file: 'starhaven-battlemap-2b-second-army-warm.svg',
  title: 'Formation 2b — the Second Army in warm open country: Speed Doctrine (east, south, the dunes\' edge)',
  W: 2420, H: 1300,
  sub: 'Clea Halvorsen\'s 2nd Army (~45,000 with Windlance) · Aurelia Vex and the Stormriders in the sky · the Gauntlet Army on its own front · Silver Swan · Arcane Cannon and Stonethrow lent · mercenaries Red Bone Cavalry, Silverchain Mages · Solo Legends Iskar Valanthe, Vorn Ashcaller, Lyss Anven',
  enemy: '▲  ENEMY  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 580, '#EFE2D0', 'THE GAUNTLET · Vrakas Stonehide\'s own front', 'Grapple and break whatever comes down the west side. No blades.', 160, 920),
    zone(600, 1040, '#E6EBD3', 'THE SPEED LINE · Second Field Army', 'Slings and javelins first, then the line; the Ironline and the Ashrunners go through the gap.', 160, 920),
    zone(1640, 760, '#DCE6F0', 'THE DAWN WEDGE · cavalry country', 'Windlance baits, Silver Swan pins, the Dawnlancers break, the Depth and Red Bone pursue.', 160, 920),
    `<rect x="20" y="84" width="2380" height="74" fill="#D6E6F3" opacity="0.7"/>`,
    text(30, 102, 'THE SKY · Aurelia Vex\'s wing (Pillar of the Sky)', { size: 12, bold: true, anchor: 'start', fill: '#1F4E73' }),
    text(30, 116, 'Zephyros turns the weather over the field; the Stormriders hit the enemy\'s rear and guns first.', { size: 10.5, anchor: 'start', fill: '#3B5F7A' }),
    camp(760, 1010, 1220, 160, 'FORTIFIED CAMP · ditch and palisade dug by the Shield Wall Engineers · aid posts, water carts and wagons, shade for the remounts'),
    hill(1150, 576, 230, 46, ''),
    hill(2210, 690, 150, 40, ''),
    stream(12, 170, 910, "#C9B48A"),
    text(30, 932, 'dry riverbed: the Gauntlet\'s left rests on its bank', { size: 10, anchor: 'start', fill: '#4F7A96', bold: true }),
    wood(2318, 420, 40, 170, 'olive grove'),
    arrow('M1250 160 L1250 92', '#2E6A9A'), arrow('M1560 160 L1640 92', '#2E6A9A'),
    arrow('M1900 380 L1900 168', '#A32D2D'),
    arrow('M1080 760 L1080 640 L1180 340 L1180 172', '#0F6E56'),
    arrow('M1760 210 L1700 300', '#993C1D'),
  ],
  oval: '1 oval ≈ 300–325 men (a company)',
  lines: [[178, 'SCREEN'], [258, 'LIGHT INFANTRY'], [372, 'FIRST LINE'], [495, 'ARCHERS'], [572, 'GUNS · MAGES'], [672, 'SECOND LINE'], [790, 'RESERVE'], [1040, 'CAMP']],
  unnamed: [
    '**Scorpio battery chiefs** (4, one per Medium Infantry regiment in the first line) — Field Artillery Division; Orvin Slate is the corps\' named gunner',
    '**Polybolus battery chiefs** (2) — Field Artillery Division',
    '**Carroballista battery chiefs** (2, with the cavalry) — Field Artillery Division',
    '**Iron Talon battery chiefs** (6) — corps head Bogdan Ashvane',
    '**Ninth Sky battlemage section leaders** (4, in the first-line regiments) — Commander Dael Ashe',
    '**Stormrider flight leaders** (8 flights of 12) — Pillar Aurelia Vex',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
    '**Grey Rite Vigil Cell leader** — under Elysia Nocturne and Seraphine Mire',
  ],
  items: [
    // the sky
    { raw: solo(1250, 112, 'Aurelia Vex on Zephyros', 'Aurelia Vex, Pillar of the Sky, on Zephyros (Elder Storm Dragon): fights beside the 2nd as her own wing; the weather over the field is hers') },
    { raw: flight(1560, 100) },
    { raw: solo(1100, 112, 'Iskar Valanthe', 'Iskar Valanthe, Solo Legend, glaive-dancer and griffon rider of Skyperch: flies with Aurelia (they are engaged)') },
    { k: 'spec', icon: 'wing', x: 700, y: 108, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Veilwatch Aerie (Western Ashwing scouts), Skywarden Corps: Aerie-Captain Ryn Vael', name: 'Veilwatch Aerie', sub: '' },
    // Gauntlet front (west)
    { k: 'spec', icon: 'paw', x: 40, y: 182, w: 120, h: 24, n: 3, rows: 1, cap: false, who: 'Beastmen Berserkers of the East with their Ironboars, lent by Rhegar: hunt-leader not named in the wiki', name: 'Beastmen Berserkers', sub: '720 + Ironboars · lent by Rhegar' },
    { k: 'spec', icon: 'paw', x: 230, y: 182, w: 200, h: 26, n: 6, rows: 1, cap: 'Chief', who: 'War-Chief Brex Ashpaw, Ashpaw Volunteers: the Gauntlet\'s fast forward shock', name: 'Ashpaw Volunteers', sub: '1,875 · fast shock' },
    { ...GA(1, 50, 305), cap: 'Elder', who: 'War-Elder Vrakas Stonehide (67): still fights in the front rank of war-band 1' }, GA(2, 320, 305), GA(3, 50, 440), GA(4, 320, 440),
    { k: 'sup', icon: 'gun', x: 250, y: 560, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Stonethrow battery west (Voidbane payload): captain not named · Stonethrow Corps: Vera Holt', name: 'Stonethrow', sub: 'Voidbane' },
    { battery: 1, k: 'sup', x: 560, y: 420, name: '' },
    { wedge: 1, k: 'own', cx: 150, y: 640, w: 150, h: 80, who: 'Light Cavalry, west wing: wing leader not named · Light Cavalry: Captain Aziz Rahimov', name: 'Light Cavalry, west', sub: '1,250 · outer eyes, flank screen' },
    { k: 'spec', icon: 'paw', x: 330, y: 680, w: 200, h: 40, n: 10, rows: 2, cap: false, who: 'Gauntlet Army fifth war-band, held back: the elders send it where a war-band is held', name: 'Gauntlet reserve', sub: '3,120' },
    // screen
    { k: 'own', icon: 'sling', x: 700, y: 182, w: 140, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Captain Ezra Ben-Ami, Northern Slingers: stone, then metal, then the small bombs', name: 'Northern Slingers', sub: '1,250 · open the battle' },
    { k: 'own', icon: 'sling', x: 1380, y: 182, w: 140, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Northern Slingers, second half: half-company captain not named · Captain Ezra Ben-Ami', name: 'Northern Slingers', sub: '1,250' },

    { raw: solo(1230, 192, 'Lyss Anven', 'Lyss Anven, Solo Legend: precision archery, long-range elimination · works the screen for enemy officers') },
    LI(1, 640), LI(2, 900), LI(3, 1160), LI(4, 1420),
    // first line: Jade crossbows hold both ends
    { k: 'spec', icon: 'xbow', x: 612, y: 352, w: 84, h: 54, n: 3, rows: 1, cap: 'Capt.', who: 'Jade Crossbow contingent, left half: captain not named · pool allocated by Rhegar Thorne', name: 'Jade Xbows', sub: 'line end' },
    MI(1, 720, 352, 1), MI(2, 935, 352, 1), MI(3, 1150, 352, 1), MI(4, 1365, 352, 1),
    { k: 'spec', icon: 'xbow', x: 1568, y: 352, w: 68, h: 54, n: 3, rows: 1, cap: 'Capt.', who: 'Jade Crossbow contingent, right half: captain not named · pool allocated by Rhegar Thorne', name: 'Jade Xbows', sub: 'line end' },
    ...[905, 1120, 1335, 1545, 690].map(x => ({ battery: 1, k: 'sup', x, y: 436, name: '' })),
    { raw: tip('Iron Talon Batteries ×6 (anti-air): Bogdan Ashvane', text(1611, 466, 'Iron Talon ×6', { size: 9, fill: '#555' })) },
    // archers, and Clea forward in the middle of them
    AR2(1, 700), AR2(2, 880), AR2(3, 1260), AR2(4, 1440),
    { k: 'cmd', icon: 'banner', x: 1040, y: 478, w: 170, h: 30, n: 6, rows: 1, cap: 'FM', who: 'Field Marshal Clea Halvorsen with her Elite Cavalry Guard (80 + 16 in reserve): she reads the battle from closer than most Field Marshals like', name: 'Clea Halvorsen + Guard 96', sub: 'forward, by doctrine' },
    // guns and mages on the low rise
    { k: 'mage', icon: 'star', x: 640, y: 560, w: 110, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'The 2nd Army\'s own battlemage company: captain not named · passed Commander Dael Ashe\'s exams', name: 'Battlemage company', sub: 'the 2nd\'s own' },

    { k: 'mage', icon: 'gun', x: 960, y: 560, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section A, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: 'lent' },
    { k: 'sup', icon: 'gun', x: 1080, y: 560, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Stonethrow battery (Voidbane payload): captain not named · Stonethrow Corps: Vera Holt', name: 'Stonethrow', sub: 'Voidbane' },
    { k: 'merc', icon: 'star', x: 1190, y: 560, w: 100, h: 24, n: 2, rows: 1, cap: 'Gen.', who: 'Silverchain Mages (mercenary, 92): Arcanist-General Mael Sorn · contract by Arch-Contractor Thessaly Arkwright · ward-breaking and counter-magic', name: 'Silverchain', sub: '92 · mercenary' },
    { raw: solo(1335, 572, 'Vorn Ashcaller', 'Vorn Ashcaller, S-rank adventurer and Void Breaker contractor: goes where the Void shows itself') },
    { k: 'mage', icon: 'gun', x: 1528, y: 560, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section B, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: 'lent' },
    { k: 'heal', icon: 'cross', x: 1400, y: 560, w: 110, h: 24, n: 3, rows: 1, cap: false, who: 'Ashen Guard detachment (combat healers, Seraphine Mire): healer-captain not named', name: 'Combat Healers', sub: 'forward aid' },
    // second line: the Ironline widens the breach, then the Ashrunners
    { k: 'own', icon: 'sword', x: 935, y: 652, w: 165, h: 54, n: 7, cap: 'Col.', who: 'Colonel Ulrik Lund, Coldmarch Ironline: sword and shield, the wave that follows the light infantry and widens the breach', name: 'Coldmarch Ironline', sub: '≈2,190' },
    { k: 'own', icon: 'sword', x: 1150, y: 652, w: 165, h: 54, n: 7, cap: 'Capt.', who: 'Coldmarch Ironline, second half: officer not named · Colonel Ulrik Lund', name: 'Coldmarch Ironline', sub: '≈2,190' },
    { raw: tip('Maren Coldhand, Cold-March veteran in the Ironline\'s front rank', `<circle cx="1130" cy="679" r="5" fill="#E2B33C" stroke="#A32D2D" stroke-width="1.2"/>`) },
    { raw: piece(700, 668, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') + piece(1360, 668, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') },
    { k: 'spec', icon: 'dagger', x: 980, y: 775, w: 240, h: 40, n: 12, rows: 2, cap: 'Capt.', who: 'Rush-Captain Iven Dusken, the Ashrunners: 72 rush squads into the ten seconds between a line cracking and collapsing', name: 'The Ashrunners', sub: '3,600 · gap exploitation' },
    // general reserve
    { ...MI(5, 700, 762), sc: 0, sub: '2,600 · general reserve' },
    { k: 'spec', icon: 'spear', x: 1290, y: 775, w: 120, h: 40, n: 3, rows: 1, cap: 'Capt.', who: 'Knight-Captain Constance Whitlock, Exorcist Knights (Holy Knights, Brynhild Voss): flame lances against what the Void sends · lent by the Holy Knights', name: 'Exorcist Knights', sub: '720 · reserve' },
    { k: 'spec', icon: 'star', x: 1440, y: 760, w: 100, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests: courage, Void resistance) · founded by Sister-Commander Edda Rensh', name: 'Dawnplate cells', sub: '' },
    { k: 'mage', icon: 'eye', x: 1440, y: 820, w: 100, h: 20, n: 2, rows: 1, cap: false, who: 'Grey Rite Vigil Cell (watches our own side for the Void) · Elysia Nocturne and Seraphine Mire', name: 'Grey Rite Vigil Cell', sub: '' },
    // cavalry country (east)
    { wedge: 1, k: 'own', cx: 1780, y: 196, w: 120, h: 56, who: 'Irae Duskwind, Windlance Cavalry (mounted archers, attached): Bait Doctrine, draw the enemy onto the Silver Swan', name: 'Windlance Cavalry', sub: '1,125 · bait' },
    { wedge: 1, k: 'spec', cx: 2240, y: 210, w: 130, h: 64, who: 'Silver Swan Lance Corps of the front it fights on (East or South detachment): rider-captain not named on this map · Silver Swan Corps: Reva Stallforth', name: 'Silver Swan lances', sub: 'flank guard · lent' },
    { k: 'spec', icon: 'xbow', x: 2050, y: 232, w: 120, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Silver Swan Mounted Crossbowmen, North: captain not named · Silver Swan Corps: Reva Stallforth', name: 'Swan crossbows', sub: 'pin, then the lances close' },
    { k: 'spec', icon: 'horse', x: 2180, y: 330, w: 120, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Silver Swan Pursuit Riders, North: captain not named · Silver Swan Corps: Reva Stallforth', name: 'Swan pursuit riders', sub: '' },
    // the Dawn Wedge: Point, Wings, Depth
    { wedge: 1, k: 'own', cx: 1900, y: 405, w: 180, h: 95, who: 'Lance-Commander Aera Coldwind at the tip of the Point (First Lance): breaks the line and holds the breach for the Wings', name: 'The Point, First Lance', sub: '1,440 · Dawnlancers' },
    { wedge: 1, k: 'own', cx: 1730, y: 470, w: 110, h: 60, who: 'Lance-Captain Nilufar Saidova, the Wings (Second Lance): one squad peels left through the breach', name: 'Wings, left', sub: '720' },
    { wedge: 1, k: 'own', cx: 2070, y: 470, w: 110, h: 60, who: 'The Wings (Second Lance), right squad: squad leader not named · Lance-Captain Nilufar Saidova', name: 'Wings, right', sub: '720' },
    { wedge: 1, k: 'own', cx: 1900, y: 625, w: 170, h: 85, who: 'Lance-Captain Rasmus Kask, the Depth (Third Lance): reserve, then the Long Dawn Pursuit', name: 'The Depth, Third Lance', sub: '1,440 · reserve and pursuit' },
    { k: 'sup', icon: 'gun', x: 2165, y: 672, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Stonethrow battery east (Voidbane payload): captain not named · Stonethrow Corps: Vera Holt', name: 'Stonethrow', sub: 'Voidbane' },
    { k: 'mage', icon: 'gun', x: 2268, y: 672, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section C, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: '' },
    { raw: piece(1700, 600, 'sup', 'xbow', 'Carroballista battery, rides with the cavalry · Field Artillery Division') + piece(2085, 600, 'sup', 'xbow', 'Carroballista battery, rides with the cavalry · Field Artillery Division') },
    { wedge: 1, k: 'merc', cx: 2090, y: 772, w: 140, h: 66, who: 'Ride-Captain Dusk Ferren, Red Bone Cavalry (mercenary, Rhegar\'s HQ reserve; home: the Coldmarch)', name: 'Red Bone Cavalry', sub: '1,500 · mercenary · pursuit' },
    { wedge: 1, k: 'own', cx: 2290, y: 772, w: 120, h: 66, who: 'Light Cavalry, east wing: wing leader not named · Light Cavalry: Captain Aziz Rahimov', name: 'Light Cavalry, east', sub: '1,250' },
    { k: 'sup', icon: 'eye', x: 1700, y: 800, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Thread-Runners and Projection Crystal relay (Resonance Corps) · Bob Vale', name: 'Thread-Runners + relay', sub: 'messages' },
    // camp
    { ...MI(6, 560, 1040), sc: 0, w: 170, sub: '2,600 · camp guard' },
    { k: 'heal', icon: 'cross', x: 800, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Apothecary Corps: Isolde Cren', name: 'Apothecary Corps', sub: '' },
    { k: 'heal', icon: 'horse', x: 980, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Mercy Riders detachment (Ashen Guard): captain not named · Seraphine Mire', name: 'Mercy Riders', sub: 'carry wounded back' },
    { k: 'sup', icon: 'hammer', x: 1160, y: 1045, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'Iron Road Corps supply column: Senn Aldric', name: 'Iron Road supply column', sub: 'wagons + supply guard' },
    { k: 'spec', icon: 'horse', x: 1360, y: 1045, w: 150, h: 26, n: 3, rows: 1, cap: false, who: 'The Dawnrunner Stable (120 Stable Riders and the remounts bred by Marcus Ironmane) · Aera Coldwind calls it the Dawnlancers\' most irreplaceable part', name: 'Dawnrunner Stable', sub: 'remounts' },
    { k: 'sup', icon: 'hammer', x: 1540, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Shield Wall Engineers detachment: Commander Calla Brennick', name: 'Shield Wall Engineers', sub: 'detachment' },
    { k: 'sup', icon: 'hammer', x: 1720, y: 1045, w: 120, h: 26, n: 3, rows: 1, cap: false, who: 'Light siege train: the 2nd travels light, so only onagers and sappers come with it', name: 'Light siege park', sub: 'onagers, sappers' },
  ],
  legend: [['own', '2nd Field Army'], ['spec', 'special units'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Medium Infantry 15,600 · Light Infantry 10,400 · Coldmarch Ironline 4,375 · Archers 5,200 · Slingers 2,500 · Light Cavalry 2,500 · Dawnlancers 3 Lances × 1,440 · Windlance 1,125 · Gauntlet Army 15,600. Splits into regiments are a chart convention.',
    'Guns are spread: three Arcane Cannon sections and three Stonethrow batteries (west, centre, east), all firing on the breach point; the Forgepact is with the 1st. Small squares: Ninth Sky sections (star) and Scorpios with the first-line regiments, Polybolus in the second line, Carroballistas with the cavalry. Navy flags: Undying Colors.',
    'Heat: water carts go with every regiment (Iron Road), the Speed Doctrine marches at dawn and dusk. Allies join from the front it fights on (only the units that front needs); in the north it is Frostspire, see Formation 2a. The Gauntlet Army needs its own front (its card), so it holds the west beside the 2nd and not inside its line.',
  ],
};

// ---- Formation 3: the Third Field Army holds the mouth of the Singing Dunes (the wall is in the soldiers) ----
const T_HI = (i, x, y, nm, w = 160) => ({ k: 'own', icon: 'sword', x, y, w, h: 54, n: 10, sc: 1, nm, cap: 'Col.', who: `Heavy Infantry ${i}: regimental colonel not named in the wiki\nHeavy Infantry commander: Colonel Kwabena Owusu`, name: `Heavy Infantry ${i}`, sub: '3,250' });
const T_SP = (i, x, y, w = 115) => ({ k: 'own', icon: 'spear', x, y, w, h: 54, n: 8, sc: 1, cap: 'Col.', who: `Heavy Spearmen ${i}: regimental colonel not named in the wiki\nHeavy Spearmen commander: Colonel Ruairí Ó Dálaigh · ground-spikes planted in the seams`, name: `Spearmen ${i}`, sub: '2,600' });
const T_PK = (i, x, y, w = 130) => ({ k: 'own', icon: 'spear', x, y, w, h: 54, n: 8, cap: 'Col.', who: `Pikemen ${i}: regimental colonel not named in the wiki\nPikemen commander: Colonel Dariusz Kowalczyk · 18-foot pikes, they open the door for the Lances`, name: `Pikemen ${i}`, sub: '2,600' });
const T_XB = (i, x) => ({ k: 'own', icon: 'xbow', x, y: 350, w: 104, h: 26, n: 4, rows: 1, cap: 'Capt.', who: `Crossbowmen ${i}: company captain not named in the wiki\nCrossbowmen commander: Colonel Stojan Radović · the teeth: armour-piercing, slow`, name: `Crossbows ${i}`, sub: '1,300' });
const T_AB = (i, x) => ({ k: 'own', icon: 'bow', x, y: 350, w: 104, h: 26, n: 4, rows: 1, cap: 'Capt.', who: `Ashbow Archers ${i}: company captain not named in the wiki\nAshbow Archers commander: Captain Samira Haddad · ten arrows a minute`, name: `Ashbow ${i}`, sub: '1,300' });
const T_DT = (i, x, y) => ({ k: 'spec', icon: 'cross', x, y, w: 150, h: 54, n: 10, cap: 'Capt.', who: `Dawn Templars ${i}: knight-captain not named in the wiki (Edda Rensh led the order until she took the 5th in 1061) · Holy Knights: Brynhild Voss`, name: `Dawn Templars ${i}`, sub: '≈3,330' });
const AC3 = (x, y, l) => ({ k: 'mage', icon: 'gun', x, y, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: `Arcane Cannon section ${l}, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)`, name: 'Arcane ×2', sub: 'lent' });
const ST3 = (x, y, l) => ({ k: 'sup', icon: 'gun', x, y, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: `Stonethrow battery ${l}: captain not named · Stonethrow Corps: Vera Holt`, name: 'Stonethrow', sub: '' });
// sand ripples for the dunes the enemy comes out of
const dunes = (y, W) => Array.from({ length: 4 }, (_, i) => `<path d="M20 ${y + i * 14} ${Array.from({ length: Math.ceil(W / 80) }, () => 'q 20 -7 40 0 t 40 0').join(' ')}" fill="none" stroke="#D9C08A" stroke-width="1.4"/>`).join('');
// the Mountain Engineers' stake line in front of the wall
const stakes = (x1, x2, y) => tip('Stake line and shallow ditch dug in the night by the Mountain Engineers (Captain Ista Oreheart) · horses will not take it', Array.from({ length: Math.floor((x2 - x1) / 14) }, (_, i) => `<path d="M${x1 + i * 14} ${y + 6} l5 -10 l5 10" fill="none" stroke="#7A5A2A" stroke-width="1.2"/>`).join(''));
const f3 = {
  file: 'starhaven-battlemap-3-third-army.svg',
  bg: '#F6EEDC',
  title: 'Formation 3 — East and the Dunes: the Third Army holds the Caravan Road at Dunewatch (warm open sand)',
  W: 2420, H: 1300,
  sub: 'Haldor Rock\'s 3rd Army (56,000 on the rolls) with the Eastward Lances and the Mammoth Corps · Seraphine Mire\'s wing: the Holy Knights and the Ashen Guard · a Karath contingent under Samir al-Dusk · Skyspear Valkyries (mercenary) · Solo Legends Talon & Hex, Dante, Zafir',
  enemy: '▲  ENEMY: out of the Singing Dunes, up the Caravan Road  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 680, '#E9E1EF', 'THE HEART · Seraphine Mire\'s wing: the Holy Knights and the Ashen Guard', 'Hold the left; the Radiant Cavaliers charge whatever breaks on it.', 160, 920),
    zone(700, 1000, '#E3E8F0', 'THE WALL · Third Field Army', 'The wall is in the soldiers: pikes and spears plant, crossbows bite, the Lances go through the door.', 160, 920),
    zone(1700, 700, '#F3E2CC', 'KARATH · Samir al-Dusk', 'Camels and mammoth towers on the open sand: turn the enemy\'s horse.', 160, 920),
    `<rect x="20" y="84" width="2380" height="74" fill="#EAD9AE" opacity="0.6"/>`, dunes(100, 2380),
    text(30, 102, 'THE SINGING DUNES', { size: 12, bold: true, anchor: 'start', fill: '#7A5A2A' }),
    `<path d="M1180 84 L1180 1010" stroke="#D8C49A" stroke-width="34" opacity="0.55"/>`,
    text(1180, 1000, 'the Caravan Road', { size: 10, fill: '#7A5A2A', bold: true }),
    camp(760, 1010, 1220, 160, 'DUNEWATCH (the dunes fort) and the FORTIFIED CAMP · ditch and palisade · aid posts, water carts, wagons, remounts'),
    hill(800, 462, 120, 40, ''), hill(1580, 462, 120, 40, ''),
    stream(12, 170, 910, '#C9B48A'),
    text(30, 932, 'dry riverbed: the Holy Knights\' left rests on its bank', { size: 10, anchor: 'start', fill: '#8A7650', bold: true }),
    wood(2330, 560, 60, 220, 'palm grove'),
    stakes(705, 1695, 232),
    arrow('M1210 640 L1210 330 L1210 172', '#0F6E56'),
    arrow('M560 580 L600 420 L640 175', '#0F6E56'),
    arrow('M2150 470 L2230 300 L2240 175', '#993C1D'),
  ],
  oval: '1 oval ≈ 300–335 men (a company)',
  lines: [[178, 'SCREEN'], [262, 'THE WALL'], [362, 'CROSSBOWS · BOWS'], [452, 'GUNS · COMMAND'], [545, 'SECOND LINE'], [660, 'THE DOOR · RESERVE'], [1040, 'CAMP']],
  unnamed: [
    '**Scorpio battery chiefs** (5, with the front heavy infantry and spear regiments) — Field Artillery Division; Orvin Slate is the corps\' named gunner',
    '**Polybolus battery chiefs** (2) — Field Artillery Division',
    '**Carroballista battery chiefs** (2, with the Lances and the Cavaliers) — Field Artillery Division',
    '**Iron Talon battery chiefs** (6) — corps head Bogdan Ashvane',
    '**Ninth Sky battlemage section leaders** (3, in the front heavy infantry) — Commander Dael Ashe',
    '**Mammoth Corps herd-leaders and mahouts** — Tusk-Master Deven Ashkari (Starhaven Mammoth & War Elephant Corps)',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
    '**Grey Rite Vigil Cell leader** — under Elysia Nocturne and Seraphine Mire',
  ],
  items: [
    // ---- the Heart (left): Holy Knights + Ashen Guard
    T_DT(1, 40, 250), { k: 'spec', icon: 'cross', x: 205, y: 250, w: 200, h: 54, n: 12, cap: 'Capt.', who: 'Knight-Captain Odran Vell, the Saintguard (heaviest plate in the order): holds what cannot be allowed to fall · Brynhild Voss\'s shield', name: 'Saintguard', sub: '3,600' }, T_DT(2, 420, 250),
    { raw: solo(305, 190, 'Brynhild Voss', 'Brynhild Voss, the Saint of the Final Bastion: fights in front of her Saintguard; plants the Aegis for Sanctuary of Valor') },
    { k: 'spec', icon: 'xbow', x: 60, y: 350, w: 120, h: 26, n: 2, rows: 1, cap: 'Capt.', who: 'Pyrelight Archers (consecrated crossbows): captain not named · Holy Knights: Brynhild Voss', name: 'Pyrelight Archers', sub: '600' },
    { k: 'merc', icon: 'spear', x: 230, y: 350, w: 150, h: 26, n: 3, rows: 1, cap: 'Queen', who: 'Warqueen Lola Skyward, the Skyspear Valkyries (all-female free company, one campaign at a time), with Warqueen Ingrid Skyward in field command and their champion Marika Goldspear: they have never lost a formation fight they were paid in full to hold · plug the seam to the Third', name: 'Skyspear Valkyries', sub: '900 · mercenary' },
    { k: 'heal', icon: 'cross', x: 430, y: 350, w: 130, h: 26, n: 3, rows: 1, cap: 'Cmdr.', who: 'Battle-Warden Lena Crest, Ashen Battle Wardens: healers who advance with the line', name: 'Battle Wardens', sub: 'heal on the move' },
    T_DT(3, 205, 440),
    { raw: solo(500, 470, 'Seraphine Mire', 'Seraphine Mire, Pillar of the Heart: commands the left wing. The Holy Knights fight under Brynhild; the Ashen Guard keeps the three-minute promise for the whole field') },
    { wedge: 1, k: 'spec', cx: 600, y: 580, w: 150, h: 80, who: 'Knight-Captain Gaspard Levesque, Radiant Cavaliers (Sunfire Chargers): the Sacred Charge', name: 'Radiant Cavaliers', sub: '1,440 · the Sacred Charge' },
    { wedge: 1, k: 'spec', cx: 120, y: 560, w: 130, h: 66, who: 'Silver Swan Lance Corps, East detachment: rider-captain not named · Silver Swan Corps: Reva Stallforth', name: 'Silver Swan East lances', sub: 'outer flank · lent' },
    { k: 'spec', icon: 'xbow', x: 50, y: 680, w: 120, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Silver Swan Mounted Crossbowmen, East: captain not named · Silver Swan Corps: Reva Stallforth', name: 'Swan crossbows', sub: '' },
    { k: 'spec', icon: 'horse', x: 50, y: 750, w: 120, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Silver Swan Pursuit Riders, East: captain not named · Silver Swan Corps: Reva Stallforth', name: 'Swan pursuit riders', sub: '' },
    { k: 'heal', icon: 'horse', x: 230, y: 700, w: 200, h: 40, n: 12, rows: 2, cap: false, who: 'Mercy Riders (Ashen Guard): reach any fallen soldier on a held field within three minutes · Seraphine Mire', name: 'Mercy Riders', sub: '3,750 · the three-minute promise' },
    { k: 'heal', icon: 'eye', x: 470, y: 720, w: 110, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Exorcist-Captain Tomás Rael, Ashen Exorcists: called when it is past what the healers can clear', name: 'Ashen Exorcists', sub: '' },
    // ---- the Wall (centre): screen
    { k: 'spec', icon: 'horse', x: 1460, y: 182, w: 150, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Sand-Captain Jurgis Valaitis, the Sandwake Riders (Dunewatch garrison, 450 horse + 150 camel) · camel company: Camel-Master Nizar al-Jabri (on loan from Karath)', name: 'Sandwake Riders', sub: '600 · they know the sand' },
    { k: 'own', icon: 'bow', x: 760, y: 182, w: 120, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Captain Oyunchimeg, Recurve Company of the Third (Velhold grassland horse archers)', name: 'Recurve Company', sub: '500 · horse archers' },
    { raw: solo(1000, 192, 'Dante', 'Dante, Solo Legend: debilitator javelineer · lames the front of the enemy column before it reaches the stakes') },
    { k: 'spec', icon: 'wing', x: 1300, y: 182, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Aerie-Captain Tobin Cress · Stormwatch Aerie, Skywarden Corps', name: 'Stormwatch Aerie', sub: '' },
    // the wall: spears in the seams, pikes in front, heavy infantry between
    T_SP(1, 705, 250, 110), T_PK(1, 830, 250), { ...T_HI(1, 975, 250, 1) }, T_PK(2, 1150, 250, 120), { ...T_HI(2, 1285, 250, 1) }, T_PK(3, 1460, 250, 110), T_SP(2, 1585, 250, 110),
    { raw: tip('Field Marshal Haldor Rock (dwarf, of Ashveil): fights in the front rank of the centre when the line is hit, with Rock\'s Five round him (Ha-eun Seo, Folarin Adeyemi, Csilla Baranyi, Kavin Selvaraj; Prof. Sonku stays in the camp)', `<circle cx="1210" cy="205" r="13" fill="transparent"/><circle cx="1210" cy="205" r="7" fill="#E2B33C" stroke="#6B5208" stroke-width="1.6"/>${glyph('crown', 1210, 205, '#6B5208', 0.55)}`) + text(1210, 192, 'Haldor Rock + Rock\'s Five', { size: 10, bold: true, fill: '#6B5208' }) },
    // crossbows and bows behind the wall, alternating
    T_XB(1, 710), T_AB(1, 822), T_XB(2, 934), T_AB(2, 1046), T_XB(3, 1270), T_AB(3, 1382), T_XB(4, 1494), T_AB(4, 1606 - 12),
    { k: 'own', icon: 'xbow', x: 1158, y: 350, w: 104, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Crossbowmen 5: company captain not named in the wiki\nCrossbowmen commander: Colonel Stojan Radović', name: 'Crossbows 5', sub: '1,300' },
    // guns on the two low rises, command between
    AC3(712, 440, 'A'), ST3(790, 440, 'west'), { k: 'mage', icon: 'star', x: 880, y: 440, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Battle-Captain Mahsa Karimi, the Third\'s own Battlemage Company (being raised since 1060 under Dael Ashe\'s exams)', name: 'Battlemage company', sub: 'the 3rd\'s own' },
    { k: 'cmd', icon: 'banner', x: 1110, y: 436, w: 170, h: 30, n: 6, rows: 1, cap: 'Capt.', who: 'Command post: Senior Colonel Gerd (deputy) runs the army while Haldor is in the line · Brek Tane Elite Infantry Guard, Captain Wairimu Kagwe', name: 'Gerd + Brek Tane Guard 96', sub: 'command post · Undying Colors' },
    { k: 'merc', icon: 'sword', x: 1320, y: 440, w: 80, h: 24, n: 2, rows: 1, cap: false, who: 'Talon & Hex, mercenary duo: Talon (melee juggernaut) goes where the wall bends; Hex (long-range precision) shoots officers from the rise', name: 'Talon & Hex', sub: 'Solo Legends' },
    ST3(1500, 440, 'east'), AC3(1590, 440, 'B'),
    ...[1003, 1040, 1077, 1284, 1420, 1460].map(x => ({ battery: 1, k: 'sup', x, y: 444, name: '' })),
    { raw: tip('Iron Talon Batteries ×6 (anti-air): Bogdan Ashvane', text(1440, 476, 'Iron Talon ×6', { size: 9, fill: '#555' })) },
    // second line covers the seams
    T_SP(3, 705, 535, 110), T_HI(3, 830, 535), T_HI(4, 1005, 535), T_HI(5, 1260, 535), T_HI(6, 1435, 535), T_SP(4, 1610, 535, 85),
    { raw: piece(990, 520, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') + piece(1420, 520, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') },
    // the door: the Eastward Lances wait behind the centre; the pikes step aside and they go through
    { wedge: 1, k: 'own', cx: 1110, y: 650, w: 150, h: 80, who: 'First Lance Inti Choque, the Eastward Lances (Ironmane Chargers): the door charge', name: 'Eastward Lances, First', sub: '1,440' },
    { wedge: 1, k: 'own', cx: 1300, y: 650, w: 150, h: 80, who: 'Second Lance Phan Quoc Thanh, the Eastward Lances (raised 1062; ex-Lamprider)', name: 'Eastward Lances, Second', sub: '1,440 · from 1062' },
    { raw: captain(1205, 700, '#A32D2D', '', 'Colonel Daniyar Zhakupov, the Eastward Lances (the Third gets horse, 1061)') + text(1205, 720, 'Zhakupov', { size: 10, bold: true, fill: '#6E1A1A' }) },
    { raw: piece(1020, 745, 'sup', 'xbow', 'Carroballista battery, rides with the Lances · Field Artillery Division') + piece(560, 680, 'sup', 'xbow', 'Carroballista battery, rides with the Cavaliers · Field Artillery Division') },
    { k: 'spec', icon: 'paw', x: 1440, y: 660, w: 200, h: 50, n: 8, rows: 2, cap: 'Master', who: 'Starhaven Mammoth Corps, lent to the Third (Rashid\'s own gift, 1048): Tusk-Master Deven Ashkari · herd-leaders not named', name: 'Mammoth Corps', sub: '88 · lent' },
    { ...T_HI(7, 730, 660), sc: 0, sub: '3,250 · general reserve' },
    { k: 'spec', icon: 'wheel', x: 760, y: 790, w: 160, h: 22, n: 5, rows: 1, cap: 'Capt.', who: 'Chariot Runners contingent: captain not named · pool allocated by Rhegar Thorne', name: 'Chariot Runners', sub: '' },
    { k: 'spec', icon: 'star', x: 1000, y: 795, w: 100, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests: courage, Void resistance) · founded by Edda Rensh', name: 'Dawnplate cells', sub: '' },
    { k: 'mage', icon: 'eye', x: 1130, y: 795, w: 100, h: 20, n: 2, rows: 1, cap: false, who: 'Grey Rite Vigil Cell (watches our own side for the Void) · Elysia Nocturne and Seraphine Mire', name: 'Grey Rite Vigil Cell', sub: '' },
    { k: 'sup', icon: 'eye', x: 1260, y: 795, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Thread-Runners and Projection Crystal relay (Resonance Corps) · Bob Vale', name: 'Thread-Runners + relay', sub: '' },
    // ---- Karath (right), dashed: an ally contingent, only what this front needs
    { k: 'ally', icon: 'tower', x: 1960, y: 250, w: 190, h: 54, n: 10, dash: 1, cap: 'Capt.', who: 'Karath Mammoths with six-archer towers: herd captain not named · Sultan Rashid al-Kavar', name: 'Karath Mammoths', sub: '50 · archer towers' },
    { k: 'ally', icon: 'bow', x: 1735, y: 340, w: 220, h: 40, n: 16, dash: 1, cap: 'Capt.', who: 'Desert Archers contingent (composite bows, fire from horseback): captain not named · Sultan Rashid al-Kavar', name: 'Desert Archers', sub: '5,200 of 15,600 · ally' },
    { wedge: 1, k: 'ally', cx: 2120, y: 450, w: 150, h: 80, who: 'Fighting Camelknights (war camels unsettle untrained horses): leader not named · Sultan Rashid al-Kavar', name: 'Camelknights', sub: '1,250 · ally' },
    { wedge: 1, k: 'ally', cx: 2300, y: 380, w: 140, h: 76, who: 'Desert Cavalry (Sandrunner horses): leader not named · Sultan Rashid al-Kavar', name: 'Desert Cavalry', sub: '2,500 · ally' },
    { k: 'ally', icon: 'banner', x: 1890, y: 620, w: 130, h: 26, n: 2, rows: 1, dash: 1, cap: 'Cmdr.', who: 'Commander Samir al-Dusk (Karath forces in the alliance) with his Command Guard of 48', name: 'Samir al-Dusk + Guard 48', sub: 'Karath command' },
    { raw: solo(2120, 640, 'Zafir', 'Zafir, Crown Prince of Karath, Sand Golem Conduit (Solo Legend): raises the sand itself against the column') },
    // ---- camp
    { ...T_HI(8, 560, 1040), sc: 0, sub: '3,250 · camp guard' },
    { k: 'heal', icon: 'cross', x: 800, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Combat Healers (Ashen Guard): Healer-Captain Fatou Diallo', name: 'Combat Healers', sub: '' },
    { k: 'heal', icon: 'cross', x: 980, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Apothecary Corps: Isolde Cren · Prof. Sonku (Rock\'s Five alchemist) works here', name: 'Apothecary Corps', sub: '+ Prof. Sonku' },
    { k: 'sup', icon: 'hammer', x: 1160, y: 1045, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'Iron Road Corps supply column: Senn Aldric', name: 'Iron Road supply column', sub: 'water carts and wagons' },
    { k: 'sup', icon: 'hammer', x: 1360, y: 1045, w: 150, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Mountain Engineers (Stonemark, on request): Captain Ista Oreheart · Brokk Graniteborn · they dug the stake line and the camp', name: 'Mountain Engineers', sub: '460 · Stonemark' },
    { k: 'sup', icon: 'hammer', x: 1540, y: 1045, w: 120, h: 26, n: 3, rows: 1, cap: false, who: 'Siege train park: onagers and sappers wait here', name: 'Siege park', sub: 'not used in the field' },
  ],
  legend: [['own', '3rd Field Army'], ['spec', 'special units (Holy Knights, loans)'], ['ally', 'ally (Karath)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers (Ashen Guard)'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Heavy Infantry 26,000 · Heavy Spearmen 10,400 · Pikemen 7,800 · Crossbowmen 6,500 · Ashbow Archers 5,200 · Recurve Company 500 · Eastward Lances 2 × 1,440 · Dawn Templars 10,000 · Saintguard 3,600 · Mercy Riders 3,750. Splits into regiments are a chart convention.',
    'Brek Tane\'s doctrine: no fortress, the wall is in the soldiers. Pikes stand in front of a stake line the Mountain Engineers dug in the night, spears plant their ground-spikes in the seams, the crossbows are the teeth. When the enemy is stuck on the pikes, Pikemen 2 steps aside and the Eastward Lances charge through the door. Guns spread on two low rises. Small squares: Ninth Sky (star), Scorpio, Polybolus, Carroballista. Navy flags: Undying Colors.',
    'Karath sends only what the open sand needs (dashed). The Lampriders stay on the Velmora road; Dawncliff, Forgehaven and the Mirelock trial guns stay home. The Holy Knights\' Relic Wardens and Exorcist Knights stay out: no undead or demons on this front.',
  ],
};

// ---- Formation 4: the Fourth Field Army at the Greywood's edge (give ground, close the wings) ----
const F_MI = (i, x, y, nm) => ({ k: 'own', icon: 'sword', x, y, w: 160, h: 54, n: 8, sc: 1, nm, cap: 'Col.', who: `Medium Infantry ${i}: regimental colonel not named in the wiki\nMedium Infantry commander: Colonel Chiara Benedetti`, name: `Medium Infantry ${i}`, sub: '2,600' });
const F_HB = (i, x, y) => ({ k: 'own', icon: 'spear', x, y, w: 150, h: 54, n: 8, sc: 1, cap: 'Col.', who: `Halberdiers ${i}: regimental colonel not named in the wiki\nHalberdiers commander: Colonel Joon-ho Park · axe, spear, hammer and hook in one`, name: `Halberdiers ${i}`, sub: '2,500' });
const F_LI = (i, x) => ({ k: 'own', icon: 'spear', x, y: 184, w: 200, h: 24, n: 8, rows: 1, cap: 'Capt.', who: `Light Infantry ${i}: company captain not named in the wiki\nLight Infantry commander: Captain Wahid Noorzai`, name: `Light Infantry ${i}`, sub: '2,600 · screen' });
const F_HX = (i, x) => ({ k: 'own', icon: 'xbow', x, y: 360, w: 150, h: 26, n: 5, rows: 1, cap: 'Capt.', who: `Heavy Crossbowmen ${i}: company captain not named in the wiki\nHeavy Crossbowmen commander: Colonel Ludmila Horáková · they break the formation, the halberds finish it`, name: `Heavy Crossbows ${i}`, sub: '≈1,520' });
const F_AC = (x, l) => ({ k: 'mage', icon: 'gun', x, y: 452, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: `Arcane Cannon section ${l}, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)`, name: 'Arcane ×2', sub: 'lent' });
const F_ST = (x, l) => ({ k: 'sup', icon: 'gun', x, y: 452, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: `Stonethrow battery ${l} (Voidbane payload): captain not named · Stonethrow Corps: Vera Holt`, name: 'Stonethrow', sub: 'Voidbane' });
const griffins = (cx, cy) => tip('Stormwing Brotherhood (mercenary): 800 fighters, 120 griffins, 60 wind-mage fliers · Wing-Commander Tessa Skarne · air cover and strikes on the enemy\'s rear', Array.from({ length: 7 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); return glyph('wing', cx + s * k * 20, cy + k * 6, '#7A5A2A', 0.75); }).join('')) + text(cx, cy + 40, 'Stormwing Brotherhood', { bold: true, fill: '#5A3F14' }) + text(cx, cy + 53, '120 griffins · mercenary · Tessa Skarne', { size: 10, fill: '#555' });
const f4 = {
  file: 'starhaven-battlemap-4-fourth-army.svg',
  bg: '#EFF1E4',
  title: 'Formation 4 — Central Reserve: the Fourth gives ground, the wings close (the Greywood\'s edge, Greenveil)',
  W: 2420, H: 1300,
  sub: 'Veyra Tal\'s 4th Army (~30,400) with the Closing Wings, Mosshorn Rhinos, War Bears and Silver Swan West · Thorin Blackroot\'s forest wing · Lyria Valen\'s scouts and bows · Greenveil Defense Force · mercenaries Broken Crown Company, Stormwing Brotherhood, Greywood Wardens · Solo Legends Aruksha, Yami Holloway, Vael Noss',
  enemy: '▲  ENEMY: out of the Greywood  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 620, '#E3EDD6', 'THE FOREST WING · Thorin Blackroot', 'Root in at the treeline; the beasts go in when the enemy is stuck on the Guardians.', 160, 920),
    zone(640, 1060, '#ECE6DA', 'THE GIVING CENTRE · Fourth Field Army', 'Give ground slowly and on purpose; crossbows and halberds make every step cost.', 160, 920),
    zone(1700, 700, '#E1E8EE', 'THE EYE · Lyria Valen\'s scouts and bows, and the Closing Wings', 'Watch and shoot from the wood; then the Closing Wings ride wide and shut the door.', 160, 920),
    wood(24, 88, 2376, 60, ''),
    text(30, 104, 'THE GREYWOOD', { size: 12, bold: true, anchor: 'start', fill: '#2F4A22' }),
    camp(760, 1010, 1220, 160, 'FORTIFIED CAMP · ditch and palisade dug by the Spire Pioneers · aid posts, wagons, remounts, beast pens'),
    hill(765, 462, 120, 36, ''), hill(1575, 462, 120, 36, ''), hill(1270, 462, 110, 34, ''),
    stream(12, 170, 910),
    text(30, 932, 'stream: the forest wing\'s left rests on it', { size: 10, anchor: 'start', fill: '#4F7A96', bold: true }),
    wood(2318, 200, 70, 330, 'copse'),
    arrow('M1180 250 L1180 420', '#A32D2D'),
    arrow('M150 625 L70 420 L150 170 L560 120', '#0F6E56'),
    arrow('M2200 585 L2290 400 L2240 170 L1850 120', '#0F6E56'),
  ],
  oval: '1 oval ≈ 300–325 men (a company); beasts: 1 oval ≈ a handler group',
  lines: [[184, 'SCREEN'], [268, 'FIRST LINE'], [372, 'CROSSBOWS'], [462, 'GUNS · COMMAND'], [568, 'SECOND LINE'], [690, 'RESERVE'], [1040, 'CAMP']],
  unnamed: [
    '**Scorpio battery chiefs** (5, with the first-line regiments) — Field Artillery Division; Orvin Slate is the corps\' named gunner',
    '**Polybolus battery chiefs** (2) — Field Artillery Division',
    '**Carroballista battery chiefs** (2, with the Closing Wings) — Field Artillery Division',
    '**Iron Talon battery chiefs** (6) — corps head Bogdan Ashvane',
    '**Ninth Sky battlemage section leaders** (3, in the first-line Medium Infantry) — Commander Dael Ashe',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
    '**Grey Rite Vigil Cell leader** — under Elysia Nocturne and Seraphine Mire',
  ],
  items: [
    // ---- the sky: hired griffins (no Pillar of the Sky or Mind on this front)
    { raw: griffins(1330, 98) },
    // ---- Thorin's forest wing
    { k: 'spec', icon: 'paw', x: 60, y: 184, w: 110, h: 22, n: 3, rows: 1, cap: false, who: 'Feral Hunters (Primal Vanguard skirmishers): leader not named · Thorin Blackroot', name: 'Feral Hunters', sub: '345' },
    { k: 'merc', icon: 'eye', x: 300, y: 184, w: 150, h: 22, n: 3, rows: 1, cap: 'Prime', who: 'Warden-Prime Sela Ashbark, the Greywood Wardens (mercenary, 620): forest warfare, monster suppression, Void-touched containment · they know this wood', name: 'Greywood Wardens', sub: '620 · mercenary' },
    { k: 'spec', icon: 'tower', x: 60, y: 262, w: 160, h: 54, n: 4, cap: 'Watch.', who: 'Root-Watcher Sylen, Woodborn Guardians: Stonebark shields planted, they do not move', name: 'Woodborn Guardians', sub: '1,000 · the root wall' },
    { k: 'spec', icon: 'hammer', x: 240, y: 262, w: 220, h: 54, n: 8, cap: 'Capt.', who: 'Stoneclaw Brutes (Stoneborn of the Greywood Sanctuary): leader not named · Thorin Blackroot · they break what the Guardians hold', name: 'Stoneclaw Brutes', sub: '2,500' },
    { k: 'spec', icon: 'sword', x: 480, y: 262, w: 140, h: 54, n: 8, cap: 'Cmdr.', who: 'Commander Dena Veil, Greenveil Defense Force: Warden Infantry (Wood Elves who strike from cover)', name: 'Warden Infantry', sub: '2,600 · Greenveil' },
    { k: 'mage', icon: 'star', x: 60, y: 365, w: 110, h: 22, n: 3, rows: 1, cap: false, who: 'Rootcaller Shamans: raise root barriers, collapse ground, regrow the Stonebark shields · Primal Vanguard', name: 'Rootcaller Shamans', sub: '138' },
    { k: 'spec', icon: 'tower', x: 470, y: 365, w: 120, h: 30, n: 3, rows: 1, cap: false, who: 'Forest Golems (28–29 known): older than the settlements; they come when Thorin asks', name: 'Forest Golems', sub: '28' },
    { raw: solo(330, 400, 'Thorin on Grond', 'Thorin Blackroot, Pillar of the Land, Lord of Greenveil, on Grond: commands the forest wing · his bodyguard Sylvaine Duskroot (Solo Legend) at his side') },
    { raw: solo(235, 400, 'Sylvaine', 'Sylvaine Duskroot, Solo Legend: Thorin Blackroot\'s personal bodyguard, Primal Vanguard') },
    { wedge: 1, k: 'spec', cx: 170, y: 470, w: 140, h: 70, who: 'The RootFang: Thorin Blackroot\'s personal elite, Wildblood Dwarf beast riders (boars, bears, wolves, tigers, lions); Thorin leads them himself', name: 'The RootFang', sub: '180 · beast riders' },
    { k: 'spec', icon: 'paw', x: 330, y: 500, w: 130, h: 24, n: 4, rows: 1, cap: false, who: 'Thornfang Cat Corps (fastest beasts in the Primal Vanguard): lead handler not named · Thorin Blackroot', name: 'Thornfang Cats', sub: '188 + 188 cats' },
    { k: 'spec', icon: 'paw', x: 480, y: 500, w: 120, h: 24, n: 3, rows: 1, cap: false, who: 'Dire Wolf Handler Corps (Greenveil Defense Forces): lead handler not named', name: 'Dire Wolves', sub: '230 handlers' },
    { wedge: 1, k: 'spec', cx: 150, y: 630, w: 150, h: 76, who: 'The Closing Wings, left wing (960): wing leader not named · Commander Ravza Dorn (Rhegar\'s reserve, lent to the 4th)', name: 'Closing Wings, left', sub: '960 · ride wide, then close' },
    { raw: piece(240, 720, 'sup', 'xbow', 'Carroballista battery, rides with the Closing Wings · Field Artillery Division') },
    // ---- the giving centre: the 4th
    F_LI(1, 680), F_LI(2, 1060), F_LI(3, 1440),
    { k: 'spec', icon: 'wing', x: 900, y: 186, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Aerie-Captain Wenna Voss · Ironwatch Aerie, Skywarden Corps (4th Field Army)', name: 'Ironwatch Aerie', sub: '' },
    F_HB(1, 680, 262), F_MI(1, 845, 262, 1), F_MI(2, 1020, 262, 1), F_MI(3, 1195, 262, 1), F_HB(2, 1370, 262),
    { k: 'spec', icon: 'spear', x: 1535, y: 262, w: 140, h: 54, n: 3, rows: 1, cap: 'Capt.', who: 'Glaive-Captain Haruto Ishikawa, Glaive Formation Corps · Dawnsteel Order: Blade-Marshal Koren Ashveil', name: 'Dawnsteel Glaives', sub: '720' },
    F_HX(1, 700), F_HX(2, 1020), F_HX(3, 1340),
    { k: 'spec', icon: 'bow', x: 1540, y: 360, w: 110, h: 26, n: 2, rows: 1, cap: 'Capt.', who: 'Bow-Captain Mihaela Popescu, Dawnbow Archers · Dawnsteel Order', name: 'Dawnbow Archers', sub: '375' },
    ...[870, 905, 940, 1190, 1225, 1300].map(x => ({ battery: 1, k: 'sup', x, y: 365, name: '' })),
    { raw: tip('Iron Talon Batteries ×6 (anti-air): Bogdan Ashvane', text(1260, 400, 'Iron Talon ×6', { size: 9, fill: '#555' })) },
    F_AC(688, 'A'), F_ST(764, 'west'),
    { k: 'mage', icon: 'star', x: 872, y: 452, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'The 4th Army\'s own battlemage company: captain not named · passed Commander Dael Ashe\'s exams', name: 'Battlemage company', sub: 'the 4th\'s own' },
    { k: 'cmd', icon: 'banner', x: 995, y: 448, w: 180, h: 30, n: 6, rows: 1, cap: 'FM', who: 'Field Marshal Veyra Tal (also Minister of Diplomacy) with her Elite Cavalry Guard (80 + 16 in reserve)', name: 'Veyra Tal + Guard 96', sub: 'Undying Colors' },
    F_ST(1230, 'centre'),
    { k: 'spec', icon: 'bow', x: 1365, y: 452, w: 110, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Stalker-Captain Nimeriel Ashbough, the Fang-Stalkers (Silverleaf Corps, Archbow Sylara Evenmere): heavy arrows for war beasts and Void creatures', name: 'Fang-Stalkers', sub: '120 · beast-killers' },
    F_AC(1510, 'B'), F_ST(1590, 'east'),
    { k: 'own', icon: 'sword', x: 760, y: 550, w: 160, h: 54, n: 8, cap: 'Col.', who: 'Medium Infantry 4: regimental colonel not named in the wiki\nMedium Infantry commander: Colonel Chiara Benedetti', name: 'Medium Infantry 4', sub: '2,600' },
    { k: 'spec', icon: 'sword', x: 940, y: 550, w: 130, h: 54, n: 2, rows: 1, cap: 'Capt.', who: 'Blade-Captain Chiyo Takeda, Longblade Strike Corps · Dawnsteel Order, with Koren\'s Command Guard (36)', name: 'Dawnsteel Longblades', sub: '600 + guard 36' },
    { raw: tip('Blade-Marshal Koren Ashveil, Dawnsteel Order', `<circle cx="1005" cy="540" r="5" fill="#E2B33C" stroke="#0F6E56" stroke-width="1.2"/>`) },
    { raw: solo(1090, 640, 'Yami Holloway', 'Yami Holloway, Twice-Dead, Solo Legend: death-threshold operative, goes in with the Dawnsteel Order on contracts nobody expects to survive') },
    { k: 'own', icon: 'sword', x: 1130, y: 550, w: 160, h: 54, n: 8, cap: 'Col.', who: 'Medium Infantry 5: regimental colonel not named in the wiki\nMedium Infantry commander: Colonel Chiara Benedetti', name: 'Medium Infantry 5', sub: '2,600' },
    { k: 'spec', icon: 'paw', x: 1320, y: 556, w: 120, h: 40, n: 3, rows: 1, cap: false, who: 'Mosshorn Rhino Corps, lent from the Primal Vanguard: lead handler not named · they break formations', name: 'Mosshorn Rhinos', sub: '75 · lent' },
    { k: 'spec', icon: 'paw', x: 1460, y: 556, w: 160, h: 40, n: 5, rows: 1, cap: false, who: 'War Bear Corps detachment (50 handlers, 250 bears), lent from the Primal Vanguard: lead handler not named', name: 'War Bears', sub: '50 handlers · 250 bears' },
    { raw: piece(925, 536, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') + piece(1296, 536, 'sup', 'xbow', 'Polybolus repeater battery (second line) · Field Artillery Division') },
    { wedge: 1, k: 'spec', cx: 760, y: 670, w: 130, h: 66, who: 'Marshal-Rider Caelen Voss, Silver Swan detachment with the 4th (rotational, 2,000): West Lance Corps on mountain horses', name: 'Silver Swan West lances', sub: 'reserve · Caelen Voss' },
    { k: 'spec', icon: 'xbow', x: 860, y: 690, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Silver Swan Mounted Crossbowmen, West: captain not named · Marshal-Rider Caelen Voss', name: 'Swan crossbows', sub: '' },
    { k: 'spec', icon: 'horse', x: 1180, y: 690, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Silver Swan Pursuit Riders, West: captain not named · Marshal-Rider Caelen Voss', name: 'Swan pursuit', sub: '' },
    { k: 'merc', icon: 'sword', x: 1440, y: 672, w: 200, h: 44, n: 8, rows: 2, cap: 'Gen.', who: 'Captain-General Aldric Morne, the Broken Crown Company (mercenary, permanent Starhaven retainer, 12,000): a contingent for the counter-punch once the wings have closed', name: 'Broken Crown Company', sub: '2,400 of 12,000 · mercenary' },
    { raw: solo(560, 590, 'Aruksha', 'Aruksha, Solo Legend: Spear Sage and primordial-monster hunter, with Kaalahi, the Horned Night Serpent · hunts whatever big thing comes out of the Greywood') },
    { k: 'spec', icon: 'star', x: 1330, y: 800, w: 100, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests: courage, Void resistance) · founded by Edda Rensh', name: 'Dawnplate cells', sub: '' },
    { k: 'mage', icon: 'eye', x: 1450, y: 800, w: 100, h: 20, n: 2, rows: 1, cap: false, who: 'Grey Rite Vigil Cell (watches our own side for the Void) · Elysia Nocturne and Seraphine Mire', name: 'Grey Rite Vigil Cell', sub: '' },
    { k: 'sup', icon: 'eye', x: 1570, y: 800, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Thread-Runners and Projection Crystal relay (Resonance Corps) · Bob Vale', name: 'Thread-Runners', sub: '' },
    // ---- Lyria's wing
    { k: 'spec', icon: 'eye', x: 1740, y: 184, w: 200, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Moonveil Wardens watch detachment (≈1,000 of the 5,000; the rest watch the other fronts): captain not named · Silent Wardens, Lyria Valen', name: 'Moonveil Wardens (watch)', sub: '≈1,000 · out before anyone' },
    { raw: solo(2120, 196, 'Vael Noss', 'Vael "Nightwind" Noss, Solo Legend: Tier 3 Starshot, Dawnscope Corps legend, solo sniper') },
    { k: 'spec', icon: 'bow', x: 1740, y: 290, w: 220, h: 40, n: 6, rows: 2, cap: 'Capt.', who: 'Moonveil Wardens bow detachment (≈2,000 of the 5,000): captain not named · Silent Wardens, Lyria Valen', name: 'Moonveil Wardens (bows)', sub: '≈2,000' },
    { k: 'spec', icon: 'bow', x: 2030, y: 290, w: 160, h: 40, n: 6, rows: 2, cap: false, who: 'Warden Archers (Greenveil, Lyria\'s forest ranged arm, silent ashwood bows)', name: 'Warden Archers', sub: '1,950' },
    { k: 'spec', icon: 'star', x: 2200, y: 296, w: 90, h: 22, n: 2, rows: 1, cap: false, who: 'Starshot Rangers (Silent Wardens\' best archers, each works alone beyond the line) · Lyria Valen', name: 'Starshot Rangers', sub: '30' },
    { raw: solo(1960, 420, 'Lyria + Nymeris', 'Lyria Valen, Pillar of the Eye, with Nymeris: Greenveil is her home too, so she leads the scouts and bows herself · her bodyguard Kiyu Otari beside her') },
    { raw: solo(2048, 420, 'Kiyu', 'Kiyu Otari, Solo Legend: Lyria Valen\'s personal bodyguard, Silent Wardens') },
    { k: 'spec', icon: 'horse', x: 2110, y: 410, w: 130, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Elk-Captain Ithrien Moonvale, Silver Moon Elk Riders (silent at speed under the trees)', name: 'Silver Moon Elk Riders', sub: '188' },
    { wedge: 1, k: 'spec', cx: 2200, y: 590, w: 150, h: 76, who: 'Commander Ravza Dorn, the Closing Wings, right wing (960): the encirclement from Velkan\'s old battle record', name: 'Closing Wings, right', sub: '960 · Ravza Dorn' },
    { raw: piece(2290, 680, 'sup', 'xbow', 'Carroballista battery, rides with the Closing Wings · Field Artillery Division') },
    // ---- camp
    { k: 'spec', icon: 'tower', x: 560, y: 1040, w: 170, h: 54, n: 5, cap: 'Capt.', who: 'Sentinel Guards (Greenveil\'s treeline wall), holding the camp on home ground: captain not named', name: 'Sentinel Guards', sub: '1,440 · camp guard' },
    { k: 'heal', icon: 'cross', x: 800, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: false, who: 'Apothecary Corps: Isolde Cren', name: 'Apothecary Corps', sub: '' },
    { k: 'heal', icon: 'cross', x: 980, y: 1045, w: 150, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Healer-Captain Losana Tuilagi, Hearthveil Field Healers (Vaelmark, with the batteries)', name: 'Hearthveil Healers', sub: '240' },
    { k: 'sup', icon: 'hammer', x: 1160, y: 1045, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'Iron Road Corps supply column: Senn Aldric', name: 'Iron Road supply column', sub: 'wagons + supply guard' },
    { k: 'sup', icon: 'hammer', x: 1360, y: 1045, w: 150, h: 26, n: 4, rows: 1, cap: 'Master', who: 'Pioneer-Master Isamu Sakamoto, Spire Pioneers (Vaelmark): cut the roads and dug the camp', name: 'Spire Pioneers', sub: '600' },
    { k: 'sup', icon: 'paw', x: 1540, y: 1045, w: 150, h: 26, n: 3, rows: 1, cap: false, who: 'Beast pens and remounts: the Primal Vanguard\'s spare beasts and the Swan remounts', name: 'Beast pens', sub: 'remounts' },
  ],
  legend: [['own', '4th Field Army'], ['spec', 'special units, Pillars\' corps, loans'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Medium Infantry 13,000 · Light Infantry 7,800 · Heavy Crossbowmen 4,550 · Halberdiers 5,000 · Closing Wings 1,920 · Moonveil Wardens 5,000 (3,000 here) · Stoneclaw Brutes 2,500 · Broken Crown Company 12,000 (2,400 here). Splits into regiments are a chart convention.',
    'The plan is the Closing Wings\' own: the centre gives ground slowly while both wings ride wide and close behind the enemy; then the Broken Crown contingent and the beasts go in. Guns are spread on three rises: two Arcane Cannon sections and three Stonethrow batteries. Small squares: Ninth Sky (star), Scorpio, Polybolus, Carroballista. Navy flags: Undying Colors.',
    'One Pillar wing per army: Thorin fights here because it is his forest; Lyria leads only her scouts and bows. Velkan\'s strike (Pyrewing, Drake Riders, Arcane Artillery) is saved for the Grand Reserve and the Grand Battle Line. No allies needed: Greenveil is home ground. The Silverleaf Corps lends only its Fang-Stalkers.',
  ],
};

// ---- Formation 5: the Fifth Field Army in front of the harvest (Harvest Doctrine) ----
const V_SP = (i, x, w = 110) => ({ k: 'own', icon: 'spear', x, y: 262, w, h: 54, n: 3, rows: 1, cap: 'Capt.', who: `Spearmen ${i}: company captain not named in the wiki · 5th Field Army spearmen (Field Marshal Edda Rensh) · the hedge horses will not close on`, name: `Spearmen ${i}`, sub: '1,000 · the hedge' });
const V_MI = (i, x, w = 150, nm) => ({ k: 'own', icon: 'sword', x, y: 262, w, h: 54, n: 6, nm, cap: 'Capt.', who: `Medium Infantry ${i}: officer not named in the wiki · 5th Field Army (Field Marshal Edda Rensh)`, name: `Medium Infantry ${i}`, sub: '2,000' });
const V_XB = (i, x) => ({ k: 'own', icon: 'xbow', x, y: 360, w: 130, h: 26, n: 3, rows: 1, cap: 'Capt.', who: `Pavise Crossbowmen ${i}: company captain not named in the wiki · they shoot the horses, not the riders`, name: `Pavise Xbows ${i}`, sub: '1,000' });
const V_AR = (i, x) => ({ k: 'own', icon: 'bow', x, y: 360, w: 120, h: 26, n: 3, rows: 1, cap: 'Capt.', who: `Longbow Archers ${i}: company captain not named in the wiki · hill-farm longbows that shoot back at horse archers`, name: `Longbows ${i}`, sub: '1,000' });
const V_BC = (x, l) => ({ k: 'sup', icon: 'xbow', x, y: 452, w: 90, h: 24, n: 3, rows: 1, cap: 'Capt.', who: `Bolt Carts, section ${l} (12 carts): section chief not named · 5th Field Army`, name: 'Bolt Carts ×12', sub: '' });
const V_SN = (x, l, who) => ({ k: 'own', icon: 'wheel', x, y: 452, w: 90, h: 24, n: 3, rows: 1, cap: 'Capt.', who: who || `Snare Battery, section ${l} (12 bolas and net throwers): section chief not named · Battery-Master Eero Lahti`, name: 'Snare ×12', sub: 'bolas, nets' });
const V_BB = (x, l, who) => ({ k: 'sup', icon: 'gun', x, y: 452, w: 80, h: 24, n: 3, rows: 1, cap: 'Capt.', who: who || `Bombard Battery, section ${l} (6 bombards): section chief not named · Engineer-Artillerist Tessara Flint`, name: 'Bombards ×6', sub: '' });
// the Long Grass the raiders come out of, and the ripe harvest behind our line
const grass = (y, W) => `<rect x="20" y="${y}" width="${W - 40}" height="74" fill="#E9DFA6" opacity="0.55"/>` + Array.from({ length: Math.floor((W - 60) / 18) }, (_, i) => `<path d="M${30 + i * 18} ${y + 60} l3 -14 M${36 + i * 18} ${y + 62} l-2 -16 M${42 + i * 18} ${y + 60} l4 -12" stroke="#B8A35A" stroke-width="1"/>`).join('');
const harvest = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#F0D98A" opacity="0.55" stroke="#C9A83F" stroke-dasharray="4 3"/>` + Array.from({ length: Math.floor(w / 26) * Math.floor(h / 22) }, (_, i) => { const c = i % Math.floor(w / 26), r = Math.floor(i / Math.floor(w / 26)); return `<path d="M${x + 12 + c * 26} ${y + 18 + r * 22} v-10 M${x + 12 + c * 26} ${y + 10 + r * 22} l-3 -3 M${x + 12 + c * 26} ${y + 10 + r * 22} l3 -3" stroke="#B08A2A" stroke-width="1"/>`; }).join('') + text(x + 10, y + h - 6, 'THE HARVEST: ripe wheat, the reason the line stands here · fire forbidden', { size: 10.5, bold: true, anchor: 'start', fill: '#7A5A10' });
const beacon = (x, y) => tip('Harvest Beacon tower: lit only to warn, never in the grass', `${glyph('tower', x, y, '#8A5A00', 0.9)}`);
// Saddlestone Keep: outer ring finished, second ring still scaffolding
const keep = (x, y, w, h) => { const st = '#5A4A2A', out = [`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#E4DCC6" stroke="${st}" stroke-width="3"/>`, `<rect x="${x + 40}" y="${y + 40}" width="${w - 80}" height="${h - 80}" rx="6" fill="none" stroke="${st}" stroke-width="1.6" stroke-dasharray="6 4"/>`];
  for (const [tx, ty] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y]]) out.push(`<circle cx="${tx}" cy="${ty}" r="11" fill="#D6CCB0" stroke="${st}" stroke-width="2"/>`);
  out.push(`<rect x="${x - 6}" y="${y + h / 2 - 18}" width="10" height="36" fill="#EFE6CC" stroke="none"/>`);
  out.push(text(x + w / 2, y + h - 12, 'SADDLESTONE KEEP · outer ring finished 1059 · second ring still scaffolding (dashed)', { size: 10.5, bold: true, fill: '#4A3A1A' }));
  return out.join(''); };
const f5 = {
  file: 'starhaven-battlemap-5a-fifth-army-saddlestone.svg',
  bg: '#F5F0DA',
  title: 'Formation 5a — Khulan\'s Raid (arc map): the Fifth in front of Saddlestone Keep, harvest 1061',
  W: 2420, H: 1300,
  sub: 'Edda Rensh\'s 5th Army (~24,000 of the line, ~28,000 with attached units) with the Grasswatch, the War Elephant Corps, Silver Swan South and the Ironmane Lancers (posted south before harvest) · Varathos giants in the Long Grass · the Last Fare (mercenary) · Solo Legends Signe Krogh, Tessara Flint',
  enemy: '▲  ENEMY: Kessrin horse archers out of the Long Grass  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 580, '#E2ECD8', 'THE GRASS STANDS UP · Varathos giants (ally)', 'Hidden in the Long Grass; when the horses come, twelve-foot giants stand up.', 160, 920),
    zone(600, 1120, '#F1E6CF', 'THE HEDGE · Fifth Field Army', 'The line forms in front of the farms: spears stop the horses, pavises shoot them, the Lancers finish.', 160, 920),
    zone(1720, 680, '#E1E4E8', 'THE KEEP · Saddlestone and the heavy horse', 'The keep anchors the right; the families go inside; the Lancers hit what is pinned on the walls.', 160, 920),
    keep(1890, 560, 420, 300),
    grass(84, 2420), text(30, 102, 'THE LONG GRASS (the Kessrin Marches, kept empty on purpose)', { size: 12, bold: true, anchor: 'start', fill: '#6B5A1A' }),
    harvest(600, 760, 1120, 110),
    camp(760, 1010, 1220, 160, 'THE FIFTH\'S CAMP under Saddlestone\'s walls · aid posts, wagons, oxen for the bombards, remounts'),
    hill(885, 462, 110, 34, ''), hill(1300, 462, 110, 34, ''),
    stream(12, 170, 910),
    text(30, 932, 'the Marchwater: the giants\' left rests on it', { size: 10, anchor: 'start', fill: '#4F7A96', bold: true }),
    ...[640, 980, 1320, 1660].map(x => beacon(x, 740)),
    arrow('M1100 520 L1100 340 L1100 172', '#A32D2D'),
    arrow('M1850 300 L1850 175', '#A32D2D'),
    arrow('M190 210 L190 150', '#993C1D'),
    arrow('M680 545 L620 330 L700 175', '#A32D2D'),
    arrow('M1650 545 L1700 330 L1650 175', '#A32D2D'),
  ],
  oval: '1 oval ≈ 300–335 men (a company)',
  lines: [[184, 'SCREEN'], [270, 'THE HEDGE'], [372, 'PAVISES · BOWS'], [462, 'CARTS · GUNS'], [575, 'HORSE'], [690, 'RESERVE'], [810, 'HARVEST'], [1040, 'CAMP']],
  unnamed: [
    '**Bolt Cart section chiefs** (3) — 5th Field Army',
    '**Varathos giant warband leaders** — Kira (representative to Starhaven), Elder Dravan',
    '**Ninth Sky battlemage section leaders** (3, in the Heavy and Medium Infantry) — Commander Dael Ashe',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
  ],
  items: [
    // ---- the giants (left), dashed: lying flat in the Long Grass until the horses come
    { k: 'ally', icon: 'hammer', x: 100, y: 210, w: 200, h: 46, n: 3, rows: 1, dash: 1, cap: false, who: 'Senior Warband Leader Dagr Carrstone · Varathos Giant Warriors (60, half the warband of 120; every one about twelve feet tall and fights like a squad), through Kira\'s Door: they lie flat in the Long Grass and stand up when the horses come; steppe horses refuse to close', name: 'Varathos Giant Warriors', sub: '60 · hidden in the grass · ally' },
    { raw: solo(360, 230, 'Kira', 'Kira, giant warrior, second-in-command of Varathos and its permanent representative at Starhold: leads the warband') },
    { k: 'ally', icon: 'hammer', x: 120, y: 330, w: 140, h: 26, n: 2, rows: 1, dash: 1, cap: false, who: 'Varathos Stone-Throwers (12 of 30): carved stones thrown like javelins to three hundred yards, no engine to set up', name: 'Varathos Stone-Throwers', sub: '12 · ally' },
    { wedge: 1, k: 'own', cx: 420, y: 440, w: 120, h: 62, who: 'Light Cavalry (Outriders), west wing: wing leader not named · 5th Field Army (Bridlewick horses)', name: 'Light Cavalry, west', sub: '750 · outriders' },
    // ---- the screen in the grass
    { k: 'own', icon: 'spear', x: 640, y: 184, w: 150, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Grass Skirmishers 1 (Light Infantry): company captain not named · they hide in the crops and ambush at fords and gates', name: 'Grass Skirmishers 1', sub: '1,000' },
    { k: 'own', icon: 'sling', x: 830, y: 184, w: 110, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Southern Slingers (Saddlestone, round the Harvest Beacons): captain not named', name: 'Southern Slingers', sub: '' },
    { k: 'own', icon: 'spear', x: 1060, y: 184, w: 150, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Grass Skirmishers 2 (Light Infantry): company captain not named', name: 'Grass Skirmishers 2', sub: '1,000' },
    { raw: solo(1300, 194, 'Signe Krogh', 'Signe Krogh, Solo Legend of the Fifth Field Army: former Breaker of Ardenhal\'s Ash Ledger, adventurer') },
    { k: 'own', icon: 'spear', x: 1460, y: 184, w: 150, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Grass Skirmishers 3 (Light Infantry): company captain not named', name: 'Grass Skirmishers 3', sub: '1,000' },
    { k: 'spec', icon: 'horse', x: 1480, y: 108, w: 100, h: 20, n: 2, rows: 1, cap: 'Capt.', who: 'Captain Enkhjin Batsaikhan, the Cairn Riders (ten teams of six, dressed as Kessrin herders): they saw the raid coming', name: 'Cairn Riders', sub: '' },
    // ---- the hedge
    V_SP(1, 620), V_MI(1, 745, 150, 1), V_SP(2, 910),
    { k: 'own', icon: 'sword', x: 1035, y: 262, w: 160, h: 54, n: 8, nm: 1, cap: 'Capt.', who: 'Heavy Infantry: officer not named in the wiki · 5th Field Army (Field Marshal Edda Rensh)', name: 'Heavy Infantry', sub: '2,500' },
    V_SP(3, 1210), V_MI(2, 1335, 150, 1), V_SP(4, 1500), V_MI(3, 1625, 90),
    // pavises and bows
    V_XB(1, 640), V_AR(1, 785), V_XB(2, 920),
    { k: 'own', icon: 'gun', x: 1065, y: 360, w: 140, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Captain Wojtek Kral, Thunderlock Gunners: Starhaven\'s first handgunners of its own, Forgehaven guns, drilled by the Stonemark Thunderers · they stand on the cut stubble, not the grass', name: 'Thunderlock Gunners', sub: '800' },
    V_XB(3, 1220), V_AR(2, 1365),
    // carts and guns spread across the front, command in the middle
    V_BC(625, 'A'), V_SN(725, 'A', 'Battery-Master Eero Lahti, the Snare Battery, section A (12 throwers): chain-bolas and rope nets across the front of a charge, where fire is forbidden'),
    V_BB(840, 'A', 'Engineer-Artillerist Tessara Flint (Solo Legend), Bombard Battery, section A (6 bombards)'),
    { k: 'mage', icon: 'star', x: 935, y: 452, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Captain Ugo Ferrante, 5th Field Army Mage Company (240): wind-wall, rain-call (wets the grass against fire arrows), earth-shape', name: 'Mage Company', sub: '240 · rain-call' },
    { k: 'cmd', icon: 'banner', x: 1060, y: 448, w: 170, h: 30, n: 6, rows: 1, cap: 'FM', who: 'Field Marshal Edda Rensh (from 1061) with her Dawnplate Guard (96) · Deputy Fyodor Lazarev', name: 'Edda Rensh + Dawnplate Guard 96', sub: 'wheat-and-sword banner' },
    V_BB(1255, 'B'), V_SN(1345, 'B'), V_BC(1445, 'B'), V_BC(1545, 'C'),
    // horse waits behind the hedge
    { wedge: 1, k: 'own', cx: 880, y: 560, w: 120, h: 62, who: 'Grass-Captain Akosua Boateng, the Grasswatch (Saddlestone\'s own cavalry, attached): they pin what is left', name: 'The Grasswatch', sub: '720 · pins' },
    { wedge: 1, k: 'own', cx: 1100, y: 550, w: 140, h: 72, who: 'Lance-Captain Hyun-woo Baek, Heavy Lancers: wait behind the hedge, charge only to finish a pinned party, never chase', name: 'Heavy Lancers', sub: '600 · finish, never chase' },
    { k: 'spec', icon: 'paw', x: 1290, y: 566, w: 150, h: 40, n: 4, rows: 1, cap: 'Capt.', who: 'Mahout-Captain Sanjeev Pillai, Starhaven War Elephant Corps (lent): horses that have never met elephants will not face them', name: 'War Elephants', sub: '56 · lent' },
    { wedge: 1, k: 'own', cx: 1560, y: 560, w: 120, h: 62, who: 'Light Cavalry (Outriders), east wing: wing leader not named · 5th Field Army', name: 'Light Cavalry, east', sub: '750 · outriders' },
    { k: 'spec', icon: 'star', x: 660, y: 680, w: 100, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests) · founded by Edda Rensh herself', name: 'Dawnplate cells', sub: '' },
    { k: 'merc', icon: 'sword', x: 1735, y: 700, w: 120, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Fare Captain Catalina Valcobre, the Last Fare (mercenary escort company, standing Crown contract at Saddlestone): they bring the Marches farms and the Bridlewick families inside the keep, every passenger by name', name: 'The Last Fare', sub: '≈60 · families to the gate' },
    { k: 'spec', icon: 'wing', x: 980, y: 680, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Aerie-Captain Wulan Santoso · Sunwatch Aerie (12 Ashwing riders), Skywarden Corps', name: 'Sunwatch Aerie', sub: '' },
    // ---- the keep and the heavy horse (right)
    { wedge: 1, k: 'spec', cx: 1800, y: 290, w: 120, h: 66, who: 'Dresh Ironmane, the Ironmane Lancers, first squadron (300 of the 600 active; 360 more stay in reserve at Ironmane Fields; posted south before harvest, ~400 mi from Ironmane Fields): heavy lances against horse archers pinned on the walls', name: 'Ironmane Lancers I', sub: '300 · Dresh' },
    { wedge: 1, k: 'spec', cx: 1800, y: 420, w: 120, h: 66, who: 'Ironmane Lancers, second squadron: squadron captain not named · covers the keep gate while the families go in', name: 'Ironmane Lancers II', sub: '300 · the gate' },
    { k: 'spec', icon: 'eye', x: 1960, y: 640, w: 120, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Captain Iva Renn, Picket Scouts (Rhegar\'s reserve), acting warden of Saddlestone until Edda took command', name: 'Picket Scouts', sub: 'Iva Renn' },
    { k: 'sup', icon: 'banner', x: 2110, y: 640, w: 150, h: 22, n: 3, rows: 1, cap: false, who: 'The Marches farm families and the Bridlewick families, brought inside the keep under Khulan\'s Rule', name: 'Families inside', sub: 'Khulan\'s Rule' },
    { wedge: 1, k: 'spec', cx: 2100, y: 270, w: 140, h: 70, who: 'Silver Swan Lance Corps, South detachment (Saddlestone depot, rotational): rider-captain not named · Silver Swan Corps: Reva Stallforth', name: 'Silver Swan South lances', sub: 'lent' },
    { k: 'spec', icon: 'xbow', x: 2030, y: 400, w: 120, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Silver Swan Mounted Crossbowmen, South: captain not named · Reva Stallforth', name: 'Swan crossbows', sub: '' },
    { k: 'spec', icon: 'horse', x: 2180, y: 400, w: 120, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Silver Swan Pursuit Riders, South: captain not named · Reva Stallforth', name: 'Swan pursuit', sub: '' },
    // ---- camp
    { k: 'own', icon: 'spear', x: 560, y: 1040, w: 170, h: 54, n: 6, cap: 'Capt.', who: 'Captain Virel Ashmark, the Southern Frontier Guard (Veilhold Keep, attached): holds the camp', name: 'Southern Frontier Guard', sub: '2,000 · camp guard' },
    { k: 'heal', icon: 'cross', x: 800, y: 1045, w: 160, h: 26, n: 4, rows: 1, cap: false, who: 'Chief Healer Xochitl Ibarra, 5th Field Army Field Healers (40 mage-healers, 280 medics)', name: 'Field Healers', sub: '320' },
    { k: 'sup', icon: 'hammer', x: 990, y: 1045, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'The 5th\'s own wagons and the oxen that move the bombards where the Southern Line does not run', name: 'Wagons and oxen', sub: '' },
    { k: 'sup', icon: 'horse', x: 1190, y: 1045, w: 140, h: 26, n: 3, rows: 1, cap: false, who: 'Remounts: Bridlewick horses', name: 'Remounts', sub: 'Bridlewick' },
  ],
  legend: [['own', '5th Field Army'], ['spec', 'special units and loans'], ['ally', 'ally (Varathos giants)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Heavy Infantry 2,500 · Medium Infantry 6,000 · Light Infantry 3,000 · Spearmen 4,000 · Pavise Crossbowmen 3,000 · Longbows 2,000 · Heavy Lancers 600 · Light Cavalry 1,500 · Thunderlock Gunners 800 · Bolt Carts 36 · Bombards 12 · Snare Battery 24. Splits are a chart convention.',
    'Harvest Doctrine: the line forms in front of the farms, not behind the walls. Fire is forbidden in front of a ripe harvest, so the Snare Battery throws bolas and nets, the Mage Company calls rain, and the Lancers only finish what the Grasswatch pins. Carts and guns are spread across the front. Navy flags: Undying Colors.',
    'No Pillar wing: at harvest 1061 the armies are overseas at the Silver Isle War and the Saddlestone rail spur is not finished, so the 5th fights with what is already south. The 5th brings its own bolt carts instead of Scorpios; no Iron Talons or Grey Rite cells are listed for it. The Low Tide Company and the Saltreach Garrison hold the Strait, the Pale Dust Company the Veilmarsh border.',
  ],
};

const f5b = {
  file: 'starhaven-battlemap-5b-fifth-army-general.svg',
  bg: '#F5F0DA',
  title: 'Formation 5b — Southern Front (general): the Fifth holds the line in front of the farms, with Silverhorn and Cain\'s tanks',
  W: 2420, H: 1300,
  sub: 'Edda Rensh\'s 5th Army (~24,000 of the line, ~28,000 with attached units) with the Grasswatch, the War Elephant Corps and Silver Swan South · Cain Drakhar\'s tank wing and half the Ironframe Corps (once the Southern Line reaches Saddlestone) · House Silverhorn (ally) · the Last Fare (mercenary) · Solo Legends Signe Krogh, Tessara Flint, Ser Corwin Leonhart',
  enemy: '▲  ENEMY: Kessrin horse archers out of the Long Grass  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 580, '#E2ECD8', 'SILVERHORN · Lord-Marshal Cassian Silverhorn (ally)', 'Hold the west of the farms with the shield wall; the Willowmere bows shoot the horses.', 160, 920),
    zone(600, 1120, '#F1E6CF', 'THE HEDGE · Fifth Field Army', 'The line forms in front of the farms: spears stop the horses, pavises shoot them, the Lancers finish.', 160, 920),
    zone(1720, 680, '#E1E4E8', 'THE IRON WALL · Cain Drakhar\'s tanks', 'On the flat grass: a moving wall the horse archers cannot shoot through.', 160, 920),
    grass(84, 2420), text(30, 102, 'THE LONG GRASS (the Kessrin Marches, kept empty on purpose)', { size: 12, bold: true, anchor: 'start', fill: '#6B5A1A' }),
    harvest(600, 760, 1120, 110),
    camp(760, 1010, 1220, 160, 'FORTIFIED CAMP · aid posts, wagons, oxen for the bombards, remounts, the tank workshop'),
    hill(885, 462, 110, 34, ''), hill(1300, 462, 110, 34, ''),
    stream(12, 170, 910),
    text(30, 932, 'the Marchwater: Silverhorn\'s left rests on it', { size: 10, anchor: 'start', fill: '#4F7A96', bold: true }),
    ...[640, 980, 1320, 1660].map(x => beacon(x, 740)),
    arrow('M1100 520 L1100 340 L1100 172', '#A32D2D'),
    arrow('M1738 400 L1738 175', '#0F6E56'),
    arrow('M680 545 L620 330 L700 175', '#A32D2D'),
    arrow('M1650 545 L1700 330 L1650 175', '#A32D2D'),
  ],
  oval: '1 oval ≈ 300–335 men (a company)',
  lines: [[184, 'SCREEN'], [270, 'THE HEDGE'], [372, 'PAVISES · BOWS'], [462, 'CARTS · GUNS'], [575, 'HORSE'], [690, 'RESERVE'], [810, 'HARVEST'], [1040, 'CAMP']],
  unnamed: [
    '**Bolt Cart section chiefs** (3) — 5th Field Army',
    '**Iron Tide tank captains** (front 24, second 16) — Iron Legion, Cain Drakhar',
    '**Ninth Sky battlemage section leaders** (3, in the Heavy and Medium Infantry) — Commander Dael Ashe',
    '**Dawnplate cell priest-leaders** — Warband of the Dawnplate',
  ],
  items: [
    // ---- Silverhorn (left), dashed: only the units this fight needs
    { k: 'ally', icon: 'spear', x: 60, y: 262, w: 240, h: 54, n: 12, dash: 1, cap: 'Shield', who: 'Shieldmaiden Rosalind Thornfield, Verdant Spearguard (overlapping shield wall, braced spear hedge) · House Silverhorn', name: 'Verdant Spearguard', sub: '4,000 · ally' },
    { raw: solo(380, 270, 'Ser Corwin Leonhart', 'Ser Corwin Leonhart, champion of the Lionguard Order (House Silverhorn): stands where the shield wall meets the 5th') },
    { k: 'ally', icon: 'bow', x: 60, y: 360, w: 220, h: 40, n: 8, rows: 2, dash: 1, cap: 'Capt.', who: 'Ranger-Captain Wrenna Willowmere, Willowmere Rangers · House Silverhorn', name: 'Willowmere Rangers', sub: '2,500 · ally' },
    { k: 'ally', icon: 'star', x: 60, y: 470, w: 140, h: 24, n: 2, rows: 1, dash: 1, cap: 'Mage', who: 'Court Mage Elowen Sunspire with half the Sunspire Battlemages (500 of 1,000) · House Silverhorn', name: 'Sunspire Battlemages', sub: '500 · ally' },
    { k: 'ally', icon: 'banner', x: 240, y: 466, w: 150, h: 30, n: 4, rows: 1, dash: 1, cap: 'L-M', who: 'Lord-Marshal Cassian Silverhorn, who signed the alliance with his own hand (1053)', name: 'Cassian Silverhorn', sub: 'Silverhorn command' },
    { wedge: 1, k: 'own', cx: 470, y: 560, w: 120, h: 62, who: 'Light Cavalry (Outriders), west wing: wing leader not named · 5th Field Army (Bridlewick horses)', name: 'Light Cavalry, west', sub: '750 · outriders' },
    // ---- the screen in the grass
    { k: 'own', icon: 'spear', x: 640, y: 184, w: 150, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Grass Skirmishers 1 (Light Infantry): company captain not named · they hide in the crops and ambush at fords and gates', name: 'Grass Skirmishers 1', sub: '1,000' },
    { k: 'own', icon: 'sling', x: 830, y: 184, w: 110, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Southern Slingers (Saddlestone, round the Harvest Beacons): captain not named', name: 'Southern Slingers', sub: '' },
    { k: 'own', icon: 'spear', x: 1060, y: 184, w: 150, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Grass Skirmishers 2 (Light Infantry): company captain not named', name: 'Grass Skirmishers 2', sub: '1,000' },
    { raw: solo(1300, 194, 'Signe Krogh', 'Signe Krogh, Solo Legend of the Fifth Field Army: former Breaker of Ardenhal\'s Ash Ledger, adventurer') },
    { k: 'own', icon: 'spear', x: 1460, y: 184, w: 150, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Grass Skirmishers 3 (Light Infantry): company captain not named', name: 'Grass Skirmishers 3', sub: '1,000' },
    { k: 'spec', icon: 'horse', x: 1480, y: 108, w: 100, h: 20, n: 2, rows: 1, cap: 'Capt.', who: 'Captain Enkhjin Batsaikhan, the Cairn Riders (ten teams of six, dressed as Kessrin herders): they saw the raid coming', name: 'Cairn Riders', sub: '' },
    // ---- the hedge
    V_SP(1, 620), V_MI(1, 745, 150, 1), V_SP(2, 910),
    { k: 'own', icon: 'sword', x: 1035, y: 262, w: 160, h: 54, n: 8, nm: 1, cap: 'Capt.', who: 'Heavy Infantry: officer not named in the wiki · 5th Field Army (Field Marshal Edda Rensh)', name: 'Heavy Infantry', sub: '2,500' },
    V_SP(3, 1210), V_MI(2, 1335, 150, 1), V_SP(4, 1500), V_MI(3, 1625, 90),
    // pavises and bows
    V_XB(1, 640), V_AR(1, 785), V_XB(2, 920),
    { k: 'own', icon: 'gun', x: 1065, y: 360, w: 140, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Captain Wojtek Kral, Thunderlock Gunners: Starhaven\'s first handgunners of its own, Forgehaven guns, drilled by the Stonemark Thunderers · they stand on the cut stubble, not the grass', name: 'Thunderlock Gunners', sub: '800' },
    V_XB(3, 1220), V_AR(2, 1365),
    // carts and guns spread across the front, command in the middle
    V_BC(625, 'A'), V_SN(725, 'A', 'Battery-Master Eero Lahti, the Snare Battery, section A (12 throwers): chain-bolas and rope nets across the front of a charge, where fire is forbidden'),
    V_BB(840, 'A', 'Engineer-Artillerist Tessara Flint (Solo Legend), Bombard Battery, section A (6 bombards)'),
    { k: 'mage', icon: 'star', x: 935, y: 452, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Captain Ugo Ferrante, 5th Field Army Mage Company (240): wind-wall, rain-call (wets the grass against fire arrows), earth-shape', name: 'Mage Company', sub: '240 · rain-call' },
    { k: 'cmd', icon: 'banner', x: 1060, y: 448, w: 170, h: 30, n: 6, rows: 1, cap: 'FM', who: 'Field Marshal Edda Rensh (from 1061) with her Dawnplate Guard (96) · Deputy Fyodor Lazarev', name: 'Edda Rensh + Dawnplate Guard 96', sub: 'wheat-and-sword banner' },
    V_BB(1255, 'B'), V_SN(1345, 'B'), V_BC(1445, 'B'), V_BC(1545, 'C'),
    // horse waits behind the hedge
    { wedge: 1, k: 'own', cx: 880, y: 560, w: 120, h: 62, who: 'Grass-Captain Akosua Boateng, the Grasswatch (Saddlestone\'s own cavalry, attached): they pin what is left', name: 'The Grasswatch', sub: '720 · pins' },
    { wedge: 1, k: 'own', cx: 1100, y: 550, w: 140, h: 72, who: 'Lance-Captain Hyun-woo Baek, Heavy Lancers: wait behind the hedge, charge only to finish a pinned party, never chase', name: 'Heavy Lancers', sub: '600 · finish, never chase' },
    { k: 'spec', icon: 'paw', x: 1290, y: 566, w: 150, h: 40, n: 4, rows: 1, cap: 'Capt.', who: 'Mahout-Captain Sanjeev Pillai, Starhaven War Elephant Corps (lent): horses that have never met elephants will not face them', name: 'War Elephants', sub: '56 · lent' },
    { wedge: 1, k: 'own', cx: 1560, y: 560, w: 120, h: 62, who: 'Light Cavalry (Outriders), east wing: wing leader not named · 5th Field Army', name: 'Light Cavalry, east', sub: '750 · outriders' },
    { k: 'spec', icon: 'star', x: 660, y: 680, w: 100, h: 20, n: 3, rows: 1, cap: false, who: 'Warband of the Dawnplate cells (priests) · founded by Edda Rensh herself', name: 'Dawnplate cells', sub: '' },
    { k: 'merc', icon: 'sword', x: 800, y: 680, w: 130, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Fare Captain Catalina Valcobre, the Last Fare (mercenary escort company, standing Crown contract at Saddlestone): they bring the farm families in, every passenger by name', name: 'The Last Fare', sub: '≈60 · mercenary escort' },
    { k: 'spec', icon: 'wing', x: 980, y: 680, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Aerie-Captain Wulan Santoso · Sunwatch Aerie (12 Ashwing riders), Skywarden Corps', name: 'Sunwatch Aerie', sub: '' },
    // ---- the Iron Wall (right)
    { raw: tanks(1760, 262, 8, 3, 'Iron Tide detachment, front: 24 tanks · Detachment Captain Magda Kalusz · Iron Legion, Cain Drakhar · by the Southern Line once it reaches Saddlestone', 'Iron Tide, 24 tanks', 'the moving wall', 1) },
    { raw: tanks(1770, 420, 8, 2, 'Iron Tide detachment, second group: 16 tanks · Detachment Captain Magda Kalusz · Iron Legion', 'second group, 16', 'turns the flank', 1) },
    { raw: tip('Cain Drakhar, Pillar of Iron, in Ironspine (the first tank ever built): commands the tank wing himself', `<circle cx="1790" cy="236" r="13" fill="transparent"/><circle cx="1790" cy="236" r="7" fill="#E2B33C" stroke="#0F6E56" stroke-width="1.6"/>${glyph('crown', 1790, 236, '#0F6E56', 0.55)}`) + text(1790, 224, 'Cain in Ironspine', { size: 10, bold: true, fill: '#085041' }) },
    { k: 'spec', icon: 'hammer', x: 1760, y: 500, w: 200, h: 40, n: 2, rows: 1, cap: 'I-M', who: 'Iron-Marshal Bane Crux (Cain\'s first full augmentation; commands the Iron Legion under Cain, but not the Wrought) with the Ironframe Corps, half the corps (300 of 600): steel fused into their frames, every one augmented by Cain himself · Iron Legion Augmentation Corps · they walk behind the tanks and clear what the tanks stop', name: 'Ironframe Corps', sub: '300 of 600 · with the tanks' },
    { wedge: 1, k: 'spec', cx: 2010, y: 600, w: 120, h: 66, who: 'Dresh Ironmane, the Ironmane Lancers, first squadron (300 of the 600 active; 360 more stay in reserve at Ironmane Fields; lent; posted south for the harvest): charges beside the tanks', name: 'Ironmane Lancers I', sub: '300 · Dresh' },
    { wedge: 1, k: 'spec', cx: 2200, y: 600, w: 120, h: 66, who: 'Ironmane Lancers, second squadron: squadron captain not named · held back to catch what the first flushes out', name: 'Ironmane Lancers II', sub: '300 · held back' },
    { wedge: 1, k: 'spec', cx: 2100, y: 270, w: 140, h: 70, who: 'Silver Swan Lance Corps, South detachment (Saddlestone depot, rotational): rider-captain not named · Silver Swan Corps: Reva Stallforth', name: 'Silver Swan South lances', sub: 'lent' },
    { k: 'spec', icon: 'xbow', x: 2030, y: 400, w: 120, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Silver Swan Mounted Crossbowmen, South: captain not named · Reva Stallforth', name: 'Swan crossbows', sub: '' },
    { k: 'spec', icon: 'horse', x: 2180, y: 400, w: 120, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Silver Swan Pursuit Riders, South: captain not named · Reva Stallforth', name: 'Swan pursuit', sub: '' },
    // ---- camp
    { k: 'own', icon: 'spear', x: 560, y: 1040, w: 170, h: 54, n: 6, cap: 'Capt.', who: 'Captain Virel Ashmark, the Southern Frontier Guard (Veilhold Keep, attached): holds the camp', name: 'Southern Frontier Guard', sub: '2,000 · camp guard' },
    { k: 'heal', icon: 'cross', x: 800, y: 1045, w: 160, h: 26, n: 4, rows: 1, cap: false, who: 'Chief Healer Xochitl Ibarra, 5th Field Army Field Healers (40 mage-healers, 280 medics)', name: 'Field Healers', sub: '320' },
    { k: 'sup', icon: 'hammer', x: 990, y: 1045, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'The 5th\'s own wagons and the oxen that move the bombards where the Southern Line does not run', name: 'Wagons and oxen', sub: '' },
    { k: 'sup', icon: 'horse', x: 1190, y: 1045, w: 140, h: 26, n: 3, rows: 1, cap: false, who: 'Remounts: Bridlewick horses', name: 'Remounts', sub: 'Bridlewick' },
    { k: 'spec', icon: 'hammer', x: 1360, y: 1045, w: 160, h: 26, n: 3, rows: 1, cap: false, who: 'Iron Legion field workshop with the engineer tanks from the second workshop (winter 1060–61)', name: 'Tank workshop', sub: 'engineer tanks' },
  ],
  legend: [['own', '5th Field Army'], ['spec', 'special units, Pillar\'s wing, loans'], ['ally', 'ally (House Silverhorn)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Heavy Infantry 2,500 · Medium Infantry 6,000 · Light Infantry 3,000 · Spearmen 4,000 · Pavise Crossbowmen 3,000 · Longbows 2,000 · Heavy Lancers 600 · Light Cavalry 1,500 · Thunderlock Gunners 800 · Bolt Carts 36 · Bombards 12 · Snare Battery 24. Splits are a chart convention.',
    'Harvest Doctrine: the line forms in front of the farms, not behind the walls. Fire is forbidden in front of a ripe harvest, so the Snare Battery throws bolas and nets, the Mage Company calls rain, and the Lancers only finish what the Grasswatch pins. Carts and guns are spread across the front. Navy flags: Undying Colors.',
    'The general southern line: Cain\'s tanks come down the Southern Line once it reaches Saddlestone (after Khulan\'s Raid); House Silverhorn sends only what a horse-archer fight needs; Eldridge stays out. For Khulan\'s Raid itself (no Pillar, Varathos giants, the keep) see Formation 5a. The 5th brings its own bolt carts instead of Scorpios; no Iron Talons or Grey Rite cells. The Low Tide Company and the Saltreach Garrison hold the Strait, the Pale Dust Company the Veilmarsh border.',
  ],
};


// ---- Formation 6: Sea Command, a general fleet action off a friendly coast (Valtor Crane's doctrine) ----
// Ships drawn one by one (1 hull = 1 ship), absolute coords; hulls point at the enemy (up).
function ships(x, y, cols, rows, k, who, label, sub, o = {}) {
  const [fill, stroke, ink] = C[k], out = [], count = o.count || cols * rows, sx = o.sx || 13, sy = o.sy || 19;
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols), c = i % cols, cx = x + c * sx + (r % 2) * sx / 2, cy = y + r * sy;
    out.push(`<path d="M${cx} ${cy - 7} Q${cx + 4.5} ${cy - 3} ${cx + 3.6} ${cy + 6} L${cx - 3.6} ${cy + 6} Q${cx - 4.5} ${cy - 3} ${cx} ${cy - 7} Z" fill="${o.fire ? '#F3C9A0' : fill}" stroke="${stroke}" stroke-width="1"${o.dash ? ' stroke-dasharray="2 1.5"' : ''}/>`);
  }
  out.push(captain(x - 10, y, stroke, '', who));
  const w = (cols - 1) * sx + (rows > 1 ? sx / 2 : 0), lx = x + w / 2, ly = y + (rows - 1) * sy + 22;
  out.push(text(lx, ly, label, { bold: true, fill: ink }));
  if (sub) out.push(text(lx, ly + 13, sub, { size: 10, fill: '#555' }));
  return out.join('');
}
const island = (cx, cy, rx, ry, label) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 10}" ry="${ry + 8}" fill="#CFE3EA" stroke="#9CC0CF" stroke-dasharray="3 3"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#E8DDBA" stroke="#B8A57A" stroke-width="1.2"/><ellipse cx="${cx - rx * 0.15}" cy="${cy - ry * 0.1}" rx="${rx * 0.6}" ry="${ry * 0.55}" fill="#BFD3A2" stroke="none"/>` + (label ? text(cx, cy + ry + 22, label, { size: 10, bold: true, fill: '#6B5A1A' }) : '');
const shoal = (cx, cy, rx, ry, label) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#D6ECE6" stroke="#6FA99A" stroke-width="1.2" stroke-dasharray="2 4"/>` + Array.from({ length: 14 }, (_, i) => `<circle cx="${cx - rx * 0.7 + (i % 7) * rx * 0.23}" cy="${cy - ry * 0.3 + Math.floor(i / 7) * ry * 0.6}" r="2.2" fill="#8FC2B3"/>`).join('') + text(cx, cy + ry + 14, label, { size: 10, bold: true, fill: '#2F6E60' });
const S6 = (i, x) => ({ raw: ships(x, 572, 5, 2, 'own', `Stormcaller Bombards, section ${i} (10 hulls): Senior Section Captain Hrodin Kettlewake · a seconded Arcanum Tidewatch sea mage rides every Stormcaller and steadies the deck · Dawnfleet, Admiral Valtor Crane`, `Stormcallers ${i}`, '10 · sea mage on each') });
const f6 = {
  file: 'starhaven-battlemap-6-sea-command.svg',
  bg: '#E6EFF2',
  title: 'Formation 6 — Sea Command (general): the Dawnfleet fights off a friendly coast, Valtor Crane\'s doctrine',
  sub: 'The Dawnfleet (240 hulls) under Admiral Valtor Crane · the Thalassian League (ally) · Aurelia Vex in the sky · Admiral Syra Mael holds the coast with the Tideguard and the cliff batteries · the Blackshore Corsairs (mercenary) · Solo Legends Aruksha and Kaalahi, Tharos Avarakai',
  W: 2420, H: 1300,
  enemy: '▲  ENEMY FLEET  ▲',
  oval: '1 hull mark = 1 ship',
  lines: [[118, 'SCREEN'], [262, 'BATTLE LINE'], [400, 'FOLLOW-THROUGH'], [582, 'GUN LINE'], [740, 'FLAGSHIP · RESERVE'], [1000, 'COAST']],
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 560, '#DCE8EE', 'WINDWARD · fire and the corsairs', 'Upwind and out of sight: the fireships go in only against a packed enemy; the corsairs take what runs.', 84, 880),
    zone(600, 1100, '#E9EEF2', 'THE BREAK · the Dawnfleet', 'Scouts see first; the main line feints; fire, then the rams on one place; the guns all fire on that place.', 84, 880),
    zone(1720, 680, '#DCE8EE', 'THE SCREEN · Thalassian League (ally)', 'The Second Fleet closes the way out; the reef shallows are a trap for anything too big to turn.', 84, 880),
    text(1150, 98, '✕ breach point', { size: 11, bold: true, fill: '#8C2F2F' }),
    // wind from the west: the fireships' drift line
    `<path d="M40 170 h120" stroke="#4F7A96" stroke-width="2.5" marker-end="url(#ah)"/>` + text(40, 160, 'WIND (west)', { size: 10, bold: true, anchor: 'start', fill: '#4F7A96' }),
    island(250, 470, 150, 70, 'the headland: the fireships wait in its lee'),
    shoal(2120, 600, 190, 70, 'reef shallows: too shallow for a big hull to turn'),
    // the friendly coast: cliffs, a harbour mouth, the anchorage
    `<path d="M20 905 H2400 V1185 H20 Z" fill="#E8DDBA"/><path d="M20 905 ${Array.from({ length: 60 }, (_, i) => `L${20 + (i + 0.5) * 39.7} ${i % 2 ? 905 : 915} L${20 + (i + 1) * 39.7} 905`).join(' ')}" fill="none" stroke="#8A7A55" stroke-width="2"/>`,
    `<path d="M620 905 Q620 1050 760 1070 L1240 1070 Q1380 1050 1380 905 Z" fill="#CFE3EA" stroke="#7FA7C2" stroke-width="1.5"/>`,
    `<path d="M620 905 H1380" stroke="#555" stroke-width="2.5" stroke-dasharray="4 6"/>` + text(1000, 898, 'the harbour chain (drawn up only at night or if the line breaks)', { size: 10, fill: '#555' }),
    text(30, 1175, 'THE HOME ANCHORAGE · cliff batteries, the harbour chain, the transports, ship surgeons ashore', { size: 11, bold: true, anchor: 'start', fill: '#4A4335' }),
    // plan arrows
    arrow('M830 238 L830 112', '#A32D2D'), arrow('M1310 238 L1310 112', '#A32D2D'),
    arrow('M330 420 Q520 230 980 104', '#B5651D'),
    arrow('M2150 128 Q2260 330 2150 530', '#0F6E56'),
    // the guns: every section fires on the breach point
    ...[700, 900, 1100, 1300, 1500].map(x => `<line x1="${x + 30}" y1="565" x2="1110" y2="96" stroke="#A32D2D" stroke-width="1" stroke-opacity="0.35" stroke-dasharray="3 5"/>`),
  ],
  unnamed: [
    '**Swiftwake Scout group leaders** (4) — Dawnfleet Auxiliary, Valtor Crane',
    '**Ramship squadron captains** (3) — Dawnfleet, Valtor Crane',
    '**Stormcaller Bombard section captains** (5) — Dawnfleet, paired with the Arcanum Tidewatch',
    '**Cinderwake Fireship captain** — Dawnfleet Auxiliary',
    '**Tideborn Transport convoy master** — Dawnfleet Auxiliary',
    '**Arcanum Tidewatch senior sea mage** — Arcanum secondment, Saltmere',
    '**Marine Boarding Corps captain** — Thalassian League, Admiral-King Crest Vane',
    '**Tideguard harbour squadron captain** — Admiral Syra Mael',
    '**Dawncliff Shore Watch captain** — Dawncliff Garrison',
  ],
  items: [
    // ---- the screen: see-and-report, never fight
    ...[[300, 'west'], [640, 'centre-left'], [1460, 'centre-right'], [2040, 'east']].map(([x, w], i) => ({ raw: ships(x, 118, 5, 2, 'own', `Swiftwake Scouts, ${w} group (10 hulls): Senior Group Leader Levan Ashkeel · see and report by lantern and flag, a Scout that fights has failed · Dawnfleet Auxiliary`, `Swiftwake Scouts ${i + 1}`, '10 · see, report, run') })),
    // ---- the break: rams on one place, the Tidebreakers go through the hole
    { raw: ships(770, 250, 10, 2, 'own', 'Dawncliff Ramships, 1st squadron (20 hulls): Senior Squadron Captain Karina Zorich · a Tidebreaker detachment is embarked on every Ramship: the sailors break the hull, the marines go through · Odessa Kalina', 'Ramships 1', '20 · Tidebreakers aboard') },
    { raw: ships(1250, 250, 10, 2, 'own', 'Dawncliff Ramships, 2nd squadron (20 hulls): Senior Squadron Captain Karina Zorich · Tidebreakers embarked · Odessa Kalina', 'Ramships 2', '20 · Tidebreakers aboard') },
    { raw: solo(1100, 200, 'Aurelia Vex on Zephyros', 'Aurelia Vex, Pillar of the Sky, on Zephyros (Elder Storm Dragon), with two Stormrider flights (24 War Griffins): her own wing over the fleet; the wind the fleet fights in is hers') },
    { raw: tip('Two Stormrider flights (24 Storm Elves on War Griffins) · Senior Flight Leader Nyota Kilonzo · Pillar Aurelia Vex', [1040, 1160].map(x => [0, 1, 2, 3].map(j => glyph('wing', x + (j % 2) * 16 - 8, 150 + Math.floor(j / 2) * 14, '#1F4E73', 0.55)).join('')).join('')) },
    { raw: tip('Odessa Kalina, Commander of the Tidebreaker Corps: goes in on the lead Ramship', `<circle cx="760" cy="226" r="7" fill="#E2B33C" stroke="#A32D2D" stroke-width="1.4"/>`) + text(752, 214, 'Odessa Kalina', { size: 10, bold: true, fill: '#6E1A1A', anchor: 'end' }) },
    // follow-through: the Thalassian First Fleet comes in behind the rams
    { raw: ships(960, 390, 12, 2, 'ally', 'Thalassian First Fleet (ships not counted on the card): Admiral-King Crest Vane · the League\'s offensive fleet, shallow-draft, comes in behind the Ramships', 'Thalassian First Fleet', 'ally · comes in behind the rams', { dash: 1 }) },
    { k: 'ally', icon: 'sword', x: 1170, y: 452, w: 150, h: 24, n: 4, rows: 1, dash: 1, cap: 'Capt.', who: 'Marine Boarding Corps: captain not named · Thalassian League: over the rails with boarding axes and grapple hooks', name: 'Marine Boarding Corps', sub: 'ally · axe and hook' },
    { raw: solo(1460, 410, 'Tharos Avarakai', 'Tharos Avarakai, Solo Legend: maritime infiltrator, aerial boarder, mage-hunter; goes for the enemy flagship\'s sea mages') },
    // the gun line: sections spread across the rear, all firing on the breach point
    S6(1, 700), S6(2, 900), S6(3, 1100), S6(4, 1300), S6(5, 1500),
    // flagship and reserve
    { raw: ships(1100, 720, 3, 1, 'cmd', 'Dawnfleet flagship group with Vaelmark arcane navigation · Admiral Valtor Crane, Admiral of the Dawnfleet · Undying Colors on the flagship', 'Valtor Crane · flagships', 'Vaelmark navigation', { sx: 18 }) + standard(1118, 700) },
    { k: 'mage', icon: 'star', x: 1225, y: 706, w: 110, h: 22, n: 2, rows: 1, cap: false, who: 'Arcanum Tidewatch (Saltmere): Senior Sea Mage Elyra Stormfen · weather and hull warding from the flagship; the rest ride the Stormcallers', name: 'Arcanum Tidewatch', sub: 'wind and hull wards' },
    { raw: ships(830, 740, 10, 2, 'own', 'Dawncliff Ramships, 3rd squadron (20 hulls), held back: Senior Squadron Captain Karina Zorich · Valtor\'s reserve, sent where the break opens or to save the rams\' boats', 'Ramships 3 (reserve)', '20 · held back') },
    // ---- windward: fire and the corsairs
    { raw: ships(150, 612, 10, 3, 'own', 'Cinderwake Fireships (30 hulls): Captain Yara Mastwick · oil and pitch, skeleton crews who set the drift and take to the boats; only against a packed enemy, never a spread line · Dawnfleet Auxiliary', 'Cinderwake Fireships', '30 · in the headland\'s lee', { fire: 1 }) },
    { raw: ships(120, 270, 9, 2, 'merc', 'Admiral-for-Hire Sova Blacktide, the Blackshore Corsairs (18 vessels, 1,400): letters of marque, licensed at Tidegate Harbour; they chase what runs', 'Blackshore Corsairs', '18 · mercenary · chase what runs') },
    // ---- the screen (right)
    { raw: ships(1800, 250, 14, 2, 'ally', 'Thalassian Second Fleet (ships not counted on the card): Admiral-Consort Seren Vane · draws a screen across the way out; has never lost a defensive fleet', 'Thalassian Second Fleet', 'ally · closes the way out', { dash: 1 }) },
    { raw: solo(2120, 585, 'Aruksha + Kaalahi', 'Aruksha, Solo Legend, Sarpathi spear-sage, with Kaalahi the serpent: waits on the reef for whatever the Scouts lead into the shallows') },
    // ---- the coast (camp and guard)
    { raw: ships(700, 960, 12, 5, 'sup', 'Tideborn Transports (60 hulls), unarmed, beach ramps at the bow · Convoy Master Danu Saltford · the Tidebreaker landing force is aboard · Dawnfleet Auxiliary', 'Tideborn Transports', '60 · never sail without escort', { sx: 14, sy: 16 }) },
    { k: 'spec', icon: 'spear', x: 900, y: 1112, w: 150, h: 26, n: 6, rows: 1, cap: 'Cmdr', who: 'Commander Odessa Kalina\'s Tidebreaker Corps (5,000: 3,500 Dawncliff, 1,500 Saltmere): about 1,500 ride the Ramships, about 2,500 are the landing force on the Tideborn, the rest hold the harbours', name: 'Tidebreaker landing force', sub: '≈2,500 on the transports' },
    { raw: ships(1060, 960, 10, 2, 'spec', 'The Tideguard, this harbour\'s squadron (20 of its 100 patrol cutters and sloops): Squadron Captain Marek Breakshoal · Admiral Syra Mael · guards the harbour mouth and the transports', 'Tideguard squadron', '20 of 100 · harbour guard') },
    { raw: tip('Admiral Syra Mael, Tideguard Admiral, commands the cliff batteries and the harbour from the fortress: the sea and the cliff are one system', `<circle cx="1660" cy="930" r="8" fill="#E2B33C" stroke="#0F6E56" stroke-width="1.6"/>${glyph('crown', 1660, 930, '#0F6E56', 0.5)}`) + text(1660, 954, 'Syra Mael (the cliff fortress)', { size: 10, bold: true, fill: '#085041' }) },
    { k: 'wall', icon: 'gun', x: 1440, y: 990, w: 150, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Gun-Captain Ruben Dijkstra, the Sea Cannon Crew (cliff batteries): fire into the same stretch of water as the Stormcallers', name: 'Sea Cannon Crew', sub: 'cliff batteries' },
    { k: 'wall', icon: 'tower', x: 1620, y: 990, w: 150, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Chain-Captain Kerensa Mallory, the Harbour Chain Guard', name: 'Harbour Chain Guard', sub: 'the chain and the mole' },
    { k: 'wall', icon: 'eye', x: 1800, y: 990, w: 130, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Dawncliff Shore Watch: captain not named · Dawncliff Garrison', name: 'Shore Watch', sub: 'beaches and signal towers' },
    { k: 'heal', icon: 'cross', x: 300, y: 1000, w: 170, h: 26, n: 4, rows: 1, cap: 'Capt.', who: 'Battle Warden Lena Crest (Field Ops) · Apothecary Corps detachment ashore; ship surgeons sail on every hull · Seraphine Mire', name: 'Apothecary Corps detachment', sub: 'ashore + ship surgeons' },
  ],
  legend: [['own', 'Dawnfleet'], ['spec', 'Tideguard, Tidebreakers'], ['ally', 'ally (Thalassian League)'], ['merc', 'mercenary'], ['solo', 'Solo Legend / Pillar'], ['mage', 'sea mages'], ['heal', 'healers'], ['sup', 'transports'], ['wall', 'cliff batteries'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Dawnfleet 240 hulls = 40 Swiftwake Scouts + 60 Ramships + 50 Stormcaller Bombards + 30 Cinderwake Fireships + 60 Tideborn Transports · Tideguard 100 patrol vessels (one squadron per harbour) · Tidebreaker Corps 5,000 · Blackshore Corsairs 18 vessels / 1,400.',
    'Doctrine (Valtor Crane, used at Forty Sails 1053): the Scouts see first; the main line feints; fire goes in only against a packed enemy; then the Ramships hit one place and the Tidebreakers go through; every gun, at sea and on the cliff, fires on that place. The Tidebreaker split (rams / transports / harbours) is a chart convention.',
    'Not on this map: the Lanthorn Squadron (8 frigates) stays on the Sable gold convoys; the Golden Current, the Mirren Cutters, the Coral Archipelago and the Skyward Isles sail only when their own seas are hit; Eldridge is not asked. Stormriders: two of Aurelia\'s eight flights; the rest stay with the 2nd.',
  ],
};


// ---- Formation 7: the Grand Reserve sent to a broken front (general; Rhegar commands, Rayden leads the charge) ----
const broken = (x, w) => `<rect x="${x}" y="100" width="${w}" height="30" rx="3" fill="#E8E8E8" fill-opacity="0.7" stroke="#8A8A8A" stroke-width="1.2" stroke-dasharray="5 3"/>`;
const wrought = (x, y) => tip('The Wrought: twelve iron constructs, each built by Cain and each with a name · Iron Legion, Cain Drakhar\'s direct command · they march only on Rayden\'s authorization, and answer only to Cain or to the Grand Marshal\'s key', Array.from({ length: 12 }, (_, i) => `<rect x="${x + (i % 6) * 22}" y="${y + Math.floor(i / 6) * 24}" width="16" height="18" rx="2" fill="#C9D6D2" stroke="#0F6E56" stroke-width="1.4"/><circle cx="${x + (i % 6) * 22 + 8}" cy="${y + Math.floor(i / 6) * 24 + 6}" r="2.5" fill="#0F6E56"/>`).join('')) + text(x + 60, y + 62, 'The Wrought', { bold: true, fill: '#085041' }) + text(x + 60, y + 75, '12 · only on Rayden\'s word', { size: 10, fill: '#555' });
const LM = (i, x, y) => ({ k: 'spec', icon: 'gun', x, y, w: 80, h: 18, n: 3, rows: 1, cap: 'Capt.', who: `The Longmark, section ${i} (25 Ironlock Longrifles): section leader not named · Rhegar Thorne's direct reserve; 25 more rifles held back as replacements`, name: `Longmark ${i}`, sub: '25 rifles · on the rise' });
const f7 = {
  file: 'starhaven-battlemap-7-grand-reserve.svg',
  bg: '#F3F0E6',
  title: 'Formation 7 — Grand Reserve (general): the Crown\'s reserve goes where a front breaks',
  sub: 'Grand Marshal Rhegar Thorne commands · Rayden Cale leads the Dawnguard and the Black Charge into the break · Bob Vale holds the Link · Cain Drakhar\'s Iron Legion is the Pillar wing · House Sanguinar (ally) · the Shields of Lumenfield, Petra\'s Ashen Vanguard and the Unbroken Line (mercenaries) · Solo Legends Lyss Anven, Bramm Calder, Mirova',
  W: 2420, H: 1300,
  enemy: '▲  ENEMY: pouring through the break  ▲',
  oval: '1 oval ≈ a company (100–300)',
  lines: [[120, 'BROKEN FRONT'], [250, 'THE LINE'], [420, 'SECOND LINE'], [600, 'COMMAND'], [730, 'RESERVE'], [1000, 'CAMP']],
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 760, '#ECE6D6', 'THE PLUG · Rhegar\'s infantry', 'Hold the shoulders of the break so it gets no wider; the Shieldline holds alone if it must.', 84, 880),
    zone(780, 880, '#F3E3D6', 'THE BREAK · the Crown', 'Rayden, the Dawnguard and the Black Charge go into the gap itself; House Sanguinar follows them in.', 84, 880),
    zone(1660, 740, '#E0ECE6', 'THE IRON WING · Cain Drakhar (Pillar)', 'Tanks, the Ironframe and the Colossi roll up the enemy who came through.', 84, 880),
    broken(40, 820), broken(1560, 820),
    text(450, 119, 'the front army\'s line, falling back to re-form behind the plug', { size: 10, fill: '#555' }),
    text(1970, 119, 'the front army\'s line, falling back to re-form', { size: 10, fill: '#555' }),
    text(1210, 122, '⟵  THE BREAK  ⟶', { size: 13, bold: true, fill: '#8C2F2F' }),
    hill(330, 180, 90, 22, ''), hill(2240, 180, 90, 22, ''), hill(330, 420, 80, 22, ''),
    wood(450, 600, 150, 100, ''),
    stream(2405, 160, 880),
    camp(500, 920, 1420, 230, 'FORTIFIED CAMP · the Grand Reserve\'s camp: aid posts, the parked siege train, the Iron Legion workshop, the rail head'),
    arrow('M960 200 L960 150 L1120 112', '#A32D2D'), arrow('M1450 200 L1450 150 L1300 112', '#A32D2D'),
    arrow('M1780 200 Q1700 140 1560 128', '#0F6E56'),
  ],
  unnamed: [
    '**Longmark section leaders** (3) — Rhegar Thorne\'s direct reserve',
    '**Black Charge, second wedge leader** — Vespera Drakewynn',
    '**Hammerguard Shieldline and Cinderhand captains** — Rhegar Thorne\'s direct reserve',
    '**Requiem Wardens commander** — Rhegar Thorne\'s direct reserve',
    '**Iron Tide group captains** (3) — Iron Legion, Cain Drakhar',
    '**Skyhammer flight leader** — Aurelia Vex\'s authorization',
    '**Runebreaker reserve captain** — Cassia Vayne',
    '**House Sanguinar captains** (Ebon Shieldwall, Nightlance Cohort, Duskbow Corps, Moonfang Pack) — Princess Ilyana Sanguinar',
  ],
  items: [
    // ---- the rises: snipers, a legend, the scouts
    LM(1, 290, 172), LM(2, 2200, 172), LM(3, 290, 412),
    { raw: solo(470, 182, 'Lyss Anven', 'Lyss Anven, Solo Legend: precision archer, long-range single-target contracts; she takes the enemy officers coming through the break') },
    { k: 'spec', icon: 'eye', x: 560, y: 170, w: 120, h: 20, n: 3, rows: 1, cap: 'Capt.', who: 'Captain Iva Renn, Picket Scouts (150 in fifty three-scout cells): watch the shoulders so the break cannot widen unseen', name: 'Picket Scouts', sub: '150 · on the shoulders' },
    // ---- the plug (left)
    { k: 'spec', icon: 'sword', x: 60, y: 240, w: 200, h: 54, n: 4, cap: 'Capt.', who: 'Oath-Captain Arkady Volkov, the Oath-Axes (600, sworn to the throne): they hold anything that needs holding', name: 'Oath-Axes', sub: '600 · the left shoulder' },
    { k: 'merc', icon: 'tower', x: 280, y: 240, w: 150, h: 54, n: 6, cap: 'Capt.', who: 'Cova Drell (day-to-day command; founder and supreme commander Petra Allus), the Shields of Lumenfield (1,100, mercenary, Seraphine Mire\'s standing retainer)', name: 'Shields of Lumenfield', sub: '1,100 · mercenary' },
    { k: 'spec', icon: 'tower', x: 450, y: 240, w: 140, h: 54, n: 6, cap: 'Capt.', who: 'Hammerguard Shieldline (800): captain not named · built to hold ground alone, longer than any rotation · Rhegar Thorne\'s direct reserve', name: 'Shieldline', sub: '800 · holds alone' },
    { k: 'spec', icon: 'sword', x: 610, y: 240, w: 150, h: 54, n: 6, cap: 'Cmdr', who: 'Commander Fosho Tanachi, the Doomcleavers (1,200 in 3 companies of 400): greatsword formation-breakers at the edge of the break', name: 'Doomcleavers', sub: '1,200 · 3 companies' },
    { k: 'spec', icon: 'bow', x: 60, y: 400, w: 200, h: 40, n: 6, cap: 'Capt.', who: 'Captain Harlan Stane, Bowmen of the Last Hollow (1,800): every archer carries a sidearm and holds his own line', name: 'Bowmen of the Last Hollow', sub: '1,800' },
    { k: 'mage', icon: 'star', x: 450, y: 408, w: 120, h: 24, n: 3, rows: 1, cap: 'Flame', who: 'Flamewarden Riasa Tem, Drakekin Pyromancers (240) · patron Velkan Drake: fire on the shoulders of the break', name: 'Drakekin Pyromancers', sub: '240 · fire' },
    { k: 'mage', icon: 'star', x: 600, y: 408, w: 120, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'Runebreakers, reserve company (450): captain not named · Runebreakers, Cassia Vayne: break enemy wards and spells', name: 'Runebreakers', sub: '450 · counter-magic' },
    { k: 'merc', icon: 'sword', x: 280, y: 520, w: 140, h: 30, n: 2, rows: 1, cap: 'Cmdr', who: 'Petra Allus (founder and supreme commander of the Shields of Lumenfield) with Petra\'s Ashen Vanguard (150, her personal command)', name: 'Petra\'s Ashen Vanguard', sub: '150 · with the Shields' },
    { raw: solo(850, 160, 'Mirova', 'Mirova, Solo Legend (Goldgate contract): infiltration and erasure; goes through the break the other way, after the enemy\'s commanders') },
    // ---- the break (centre): the Crown
    { wedge: 1, k: 'spec', cx: 960, y: 210, w: 170, h: 90, who: 'Vespera Drakewynn, Captain of the Black Charge: first wedge (720 cataphracts), with Bartek, her second-in-command, riding behind her · Pillar Rayden Cale', name: 'Black Charge I', sub: '720 · Vespera' },
    { k: 'spec', icon: 'banner', x: 1120, y: 236, w: 160, h: 54, n: 6, cap: 'Capt.', who: 'Captain Daven Holt, the Dawnguard (480): Rayden Cale\'s own guard, every one certified against Kael Varric\'s standard', name: 'Rayden Cale + Dawnguard', sub: '480 · into the gap' },
    { raw: tip('Rayden Cale, the King, Pillar of the Dawn: leads the charge into the break himself', `<circle cx="1200" cy="263" r="12" fill="transparent"/><circle cx="1200" cy="263" r="9" fill="#E2B33C" stroke="#B08A1E" stroke-width="1.6"/>${glyph('crown', 1200, 263, '#6B5208', 0.6)}`) },
    { wedge: 1, k: 'spec', cx: 1450, y: 210, w: 170, h: 90, who: 'Black Charge, second wedge (720 cataphracts): wedge leader not named · Vespera Drakewynn', name: 'Black Charge II', sub: '720' },
    { raw: solo(1335, 222, 'Caedran Morveil', 'Caedran Morveil, Royal Bodyguard, greatsword knight, champion-killer: at Rayden\'s side') + solo(1335, 290, 'Elyndra Valeheart', 'Elyndra Valeheart, S+ Archmage, Royal Bodyguard directly attached to Rayden Cale') },
    { k: 'spec', icon: 'dagger', x: 1130, y: 330, w: 140, h: 18, n: 3, rows: 1, cap: 'Cmdr', who: 'Commander Kira Voss, the Crown Shadows (80, Null Blades sub-unit): defensive only, never far from the King', name: 'Crown Shadows', sub: '80 · with the King' },
    { k: 'spec', icon: 'hammer', x: 850, y: 400, w: 130, h: 40, n: 4, cap: 'Capt.', who: 'Hammerguard Cinderhand (400): captain not named · built to leave the line and go in with the charge · cindered war hammers from Cain\'s forge', name: 'Cinderhand', sub: '400 · follows the charge' },
    { raw: solo(1010, 470, 'Bramm Calder', 'Bramm Calder, Solo Legend, Royal Overwatch Marksman: watches over the King from the rise') },
    // House Sanguinar follows the Crown in
    { wedge: 1, k: 'ally', cx: 1220, y: 400, w: 120, h: 66, who: 'Princess Ilyana Sanguinar, Rayden\'s partner, at the head of her Sanguine Lancers (300, vampire heavy cavalry)', name: 'Sanguine Lancers', sub: '300 · Ilyana · ally' },
    { k: 'ally', icon: 'spear', x: 1320, y: 410, w: 120, h: 40, n: 3, dash: 1, cap: 'Capt.', who: 'The Nightlance Cohort (450, vampire polearm infantry, anti-cavalry): captain not named · House Sanguinar', name: 'Nightlance Cohort', sub: '450 · ally' },
    { k: 'ally', icon: 'sword', x: 1460, y: 410, w: 150, h: 40, n: 5, dash: 1, cap: 'Capt.', who: 'The Ebon Shieldwall (800, vampire heavy infantry): captain not named · House Sanguinar', name: 'Ebon Shieldwall', sub: '800 · ally' },
    { k: 'ally', icon: 'bow', x: 1320, y: 500, w: 120, h: 22, n: 2, rows: 1, dash: 1, cap: 'Capt.', who: 'Duskbow Corps (300, vampire archers and crossbows): captain not named · House Sanguinar', name: 'Duskbow Corps', sub: '300 · ally' },
    { k: 'ally', icon: 'paw', x: 1460, y: 500, w: 110, h: 22, n: 1, rows: 1, dash: 1, cap: 'Capt.', who: 'Moonfang Pack (150, werewolves, the Princess\'s honour guard): captain not named · House Sanguinar', name: 'Moonfang Pack', sub: '150 · ally' },
    { raw: tip('Skyhammer (60: 16 escort griffins, 40 heavy drakes, 4 reserve): Flight Leader Tazira Windmere · bombs the enemy columns behind the break · on Aurelia Vex\'s authorization', [1040, 1080, 1340, 1380].map(x => glyph('wing', x, 168, '#7A3E9D', 0.6)).join('')) + text(1210, 172, 'Skyhammer (60) over the break', { size: 10, bold: true, fill: '#55246F' }) },
    // command
    { k: 'spec', icon: 'tower', x: 1030, y: 566, w: 280, h: 98, n: 10, cap: 'S-Capt', who: 'Shield-Captain Urgran Ashmaw, the Silver Shields (300 Black Orc veterans, Rhegar\'s guard): the Silver Line, every shield offset to the right and locked edge to edge round the Grand Marshal', name: '', sub: '' },
    { k: 'cmd', icon: 'banner', x: 1060, y: 590, w: 220, h: 30, n: 6, rows: 1, cap: 'G-M', who: 'Grand Marshal Rhegar Thorne commands the field · Bob Vale, Pillar of the Bond, holds the Soul Link with Vale\'s Voice (10) and the Projection Crystal Relay (10) · Rhoswen Halloway guards Bob Vale', name: 'Rhegar Thorne · Bob Vale + Vale\'s Voice', sub: 'inside the Silver Shields (300, Urgran Ashmaw)' },
    // general reserve
    { wedge: 1, k: 'spec', cx: 900, y: 680, w: 150, h: 80, who: 'The Requiem Wardens (600, heavy shock cavalry, Mercy Doctrine): commander not named · Rhegar sends them only to close a fight that is already lost, or to cover a withdrawal', name: 'Requiem Wardens', sub: '600 · close a lost fight' },
    { k: 'sup', icon: 'xbow', x: 1110, y: 700, w: 130, h: 22, n: 3, rows: 1, cap: false, who: 'Skyhunter Lance Battery (6 launchers) with the Skymark Corps (12–18 marking mages): only against a threat in the sky nothing else can answer · triple authorization', name: 'Skyhunter Lances', sub: '6 · triple authorization' },
    { raw: tip('The Stormreach Guardian, the one Guardian kept free to be sent anywhere (Winter Council, 1059): sleeps in the Grand Marshal\'s Reserve vault at Starhold; wakes only on Rayden\'s authorization', `<rect x="1300" y="696" width="34" height="34" rx="4" fill="#E8E8E8" stroke="#5E5E5E" stroke-width="1.6" stroke-dasharray="4 3"/>${glyph('tower', 1317, 713, '#5E5E5E', 0.9)}`) + text(1317, 746, 'Stormreach Guardian', { size: 10, bold: true, fill: '#3A3A3A' }) + text(1317, 759, 'only if Rayden wakes it', { size: 9.5, fill: '#555' }) },
    // ---- the iron wing (right)
    { raw: tanks(1700, 205, 10, 4, 'Iron Tide, first group: 40 tanks · Senior Group Captain Petr Ashforge · Iron Legion, Cain Drakhar', 'Iron Tide, 40', 'into the flank of the break', 1) },
    { raw: tanks(1890, 205, 10, 4, 'Iron Tide, second group: 40 tanks · Senior Group Captain Petr Ashforge · Iron Legion', 'Iron Tide, 40', 'the moving wall', 1) },
    { raw: wrought(2090, 212) },
    { k: 'spec', icon: 'hammer', x: 1700, y: 400, w: 160, h: 40, n: 2, cap: 'I-M', who: 'Iron-Marshal Bane Crux with the other half of the Ironframe Corps (300 of 600): Cain\'s augmented heavy infantry, they go in where the tanks stop', name: 'Ironframe Corps', sub: '300 of 600 · Bane Crux' },
    { raw: tip('Cain Drakhar, Pillar of Iron, on Mournfang (the war beast he has rebuilt over eleven years): rides with the Ironframe, as at Ironpass', `<circle cx="1900" cy="420" r="13" fill="transparent"/><circle cx="1900" cy="420" r="8" fill="#E2B33C" stroke="#0F6E56" stroke-width="1.6"/>${glyph('crown', 1900, 420, '#0F6E56', 0.55)}`) + text(1900, 446, 'Cain on Mournfang', { size: 10, bold: true, fill: '#085041' }) },
    { raw: tanks(1960, 400, 10, 2, 'Iron Tide, third group: 20 tanks · Senior Group Captain Petr Ashforge · Iron Legion', 'Iron Tide, 20', 'held for the second push', 1) },
    { k: 'spec', icon: 'paw', x: 2150, y: 400, w: 150, h: 40, n: 3, cap: 'Cmdr', who: 'Commander Riva Trid, the Aethran Colossi (27 riders on 27 Aethran Fangwalkers, the last of the Dominion\'s war titan corps) · under Rhegar Thorne', name: 'Aethran Colossi', sub: '27 Fangwalkers' },
    // ---- camp
    { k: 'spec', icon: 'sword', x: 300, y: 960, w: 150, h: 40, n: 4, cap: 'Capt.', who: 'Ember-Captain Sadia Siddiqui, the Ember Company (600, medium infantry, Rhegar\'s own): guard the camp and the King\'s road', name: 'Ember Company', sub: '600 · camp guard' },
    { k: 'heal', icon: 'cross', x: 560, y: 965, w: 170, h: 26, n: 4, rows: 1, cap: false, who: 'Apothecary Corps reserve (Corps HQ) · Seraphine Mire', name: 'Apothecary reserve', sub: 'Corps HQ' },
    { k: 'heal', icon: 'cross', x: 770, y: 965, w: 150, h: 26, n: 3, rows: 1, cap: false, who: 'Ashen Guard reserve from Sancthaven · Seraphine Mire', name: 'Ashen Guard reserve', sub: 'Sancthaven' },
    { k: 'mage', icon: 'eye', x: 960, y: 965, w: 130, h: 26, n: 2, rows: 1, cap: false, who: 'Projection Crystal Relay Operators (10) · Pillar Bob Vale, Resonance Corps: link the camp to every command post', name: 'Crystal Relay', sub: '10 operators' },
    { k: 'sup', icon: 'tower', x: 1130, y: 965, w: 220, h: 26, n: 6, rows: 1, cap: false, who: 'The siege train, parked: Trebuchet and Onager batteries, Stonethrow crews, siege towers, battering rams, the tunnel corps; it goes on only to a siege', name: 'Siege train (parked)', sub: 'only for a siege' },
    { k: 'sup', icon: 'hammer', x: 1390, y: 965, w: 170, h: 26, n: 3, rows: 1, cap: false, who: 'Iron Legion field workshop and the rail head: fuel, shells, spare tracks', name: 'Iron Legion workshop', sub: 'rail head' },
    { k: 'sup', icon: 'banner', x: 1600, y: 965, w: 150, h: 26, n: 3, rows: 1, cap: false, who: 'Wagons, remounts, the reserve\'s stores', name: 'Wagons and remounts', sub: '' },
    { k: 'merc', icon: 'tower', x: 1775, y: 965, w: 120, h: 26, n: 1, rows: 1, cap: 'Cmdr', who: 'Commander Elina, the Unbroken Line (140, petitioning company from Goldgate, still under the Grand Marshal\'s review): set to guard the rail head while Rhegar watches them', name: 'The Unbroken Line', sub: '140 · on trial' },
  ],
  legend: [['spec', 'Crown and Grand Reserve'], ['ally', 'ally (House Sanguinar)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name. Card numbers: Black Charge 1,440 · Dawnguard 480 · Crown Shadows 80 · Silver Shields 300 · Oath-Axes 600 · Shields of Lumenfield 1,100 · Doomcleavers 1,200 · Shieldline 800 · Cinderhand 400 · Requiem Wardens 600 · Longmark 75 (+25 spare) · Iron Tide 280 tanks (100 here; 60 at Ironpass, the rest in workshops or posted) · Ironframe 600 (300 here).',
    'The reserve is never sent whole: Rhegar sends what the break needs. Already lent, so not here: the Black Bastions, the Ashstride, the Iron Reavers and the Forgepact Battery (with the 1st), the Red Bone Cavalry (with the 2nd), the Closing Wings (with the 4th). Stays put: the Reedwalkers (wetlands only), the Mammoth and Elephant Corps (with the 3rd and the 5th), the hire pool not named here.',
    'Pillar wing: Cain Drakhar\'s Iron Legion. Rayden and Bob Vale command and hold the Link; they are not a wing. The Wrought and the Stormreach Guardian march only on Rayden\'s authorization. Navy flags in the blocks: Undying Colors.',
  ],
};


// ---- Formation 8: open-ground battle, two field armies together (general; the 1st and the 4th, Kael commands) ----
// Starhaven blocks reuse the F1/F4 helpers and `who` strings, so their named officers carry over (formation-officers.json "8").
const f8 = {
  file: 'starhaven-battlemap-8-open-ground-battle.svg',
  bg: '#F4F0E2',
  title: 'Formation 8 — Open-ground battle (general): two field armies fight as one, with Stonemark and the Vanari',
  sub: 'Kael Varric, the Pillar present, commands both · Veyra Tal\'s 4th on the left gives ground and closes the wings · the Ironwall is the anvil in the centre · Doran Ashe\'s 1st breaks the enemy on the right · Stonemark (left) and the Vanari (right) take the wings by their own borders · mercenaries Broken Crown Company, Iron Reavers · Solo Legends Garek Tyrant, Barek Kade, Yami Holloway, Torak',
  W: 3300, H: 1330,
  enemy: '▲  ENEMY LINE  ▲',
  oval: '1 oval ≈ 300–325 men (a company)',
  lines: [[196, 'SCREEN'], [262, 'FIRST LINE'], [380, 'ARCHERS'], [462, 'GUNS'], [546, 'SECOND LINE'], [690, 'WINGS · HAMMER'], [820, 'COMMAND · RESERVE'], [1040, 'CAMP']],
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    zone(20, 290, '#E6E4DA', 'STONEMARK (ally)', 'Dwarf shields and the Kuku Gunriders hold the far left.', 84, 900),
    zone(320, 870, '#EFE6D2', 'THE LEFT · Veyra Tal\'s 4th', 'Give ground on purpose; the Closing Wings ride wide and shut the door.', 84, 900),
    zone(1200, 690, '#E7E3D6', 'THE ANVIL · Kael Varric (Pillar)', 'The Ironwall holds the centre and never gives ground.', 84, 900),
    zone(1900, 1030, '#F2E2DA', 'THE HAMMER · Doran Ashe\'s 1st', 'Tanks and Warbreakers break the enemy on the right.', 84, 900),
    zone(2940, 340, '#F4E4D8', 'VANARI (ally)', 'Turn the enemy\'s left; the Thunder Riders hunt the flank.', 84, 900),
    text(2420, 98, '✕ breach point', { size: 11, bold: true, fill: '#8C2F2F' }),
    hill(1980, 470, 160, 30, ''), hill(2700, 470, 160, 30, ''), hill(700, 488, 200, 30, ''),
    wood(3180, 640, 90, 160, ''), stream(10, 120, 900),
    camp(700, 940, 2100, 230, 'FORTIFIED CAMP · both armies\' aid posts side by side, wagons, the Iron Road columns, remounts; each army keeps its own healers'),
    arrow('M400 640 Q200 330 400 112', '#A32D2D'), arrow('M2416 650 L2416 112', '#0F6E56'), arrow('M3080 640 Q3230 360 3060 112', '#993C1D'),
    // every gun section fires on the breach point
    ...[455, 660, 870, 1990, 2090, 2560, 2660, 2780].map(x => `<line x1="${x + 30}" y1="${x < 1000 ? 468 : 450}" x2="2420" y2="96" stroke="#A32D2D" stroke-width="1" stroke-opacity="0.3" stroke-dasharray="3 5"/>`),
  ],
  post: [],
  unnamed: [
    '**Vanari Shock Infantry, Kodandin and Thunder Rider leaders** — under Rudra Vanar (ally)',
  ],
  items: [
    // ---- Stonemark (far left)
    { k: 'ally', icon: 'tower', x: 60, y: 238, w: 200, h: 54, n: 6, dash: 1, cap: 'Lord', who: 'Lord Brondrith Thrennox, the Highcairn Oathguard (1,500) · Stonemark Holds', name: 'Highcairn Oathguard', sub: '1,500 · ally' },
    { wedge: 1, k: 'ally', cx: 160, y: 380, w: 170, h: 90, who: 'Captain Bjarni Redcrest, the Kuku Gunriders (3,000, beast cavalry with guns) · Stonemark Holds, Brokk Graniteborn', name: 'Kuku Gunriders', sub: '3,000 · ally' },
    { raw: solo(90, 560, 'Korrun Ashvein', 'Korrun Ashvein, Solo Legend, Highcairn\'s champion (Stonemark): melee spellcaster; fights beside the Oathguard') + solo(230, 560, 'Edrithal Ulnovar', 'Edrithal Ulnovar, Solo Legend, Stonemark siege-crossbow marksman: put a rune-iron bolt into a Void Titan\'s neck at Greypeak (1059)') },
    // ---- the 4th (left)
    F_LI(1, 360), F_LI(2, 600), F_LI(3, 840),
    { k: 'spec', icon: 'wing', x: 1075, y: 186, w: 90, h: 20, n: 3, rows: 1, cap: false, who: 'Aerie-Captain Wenna Voss · Ironwatch Aerie, Skywarden Corps (4th Field Army)', name: 'Ironwatch Aerie', sub: '' },
    F_HB(1, 340, 262), F_MI(1, 502, 262, 1), F_MI(2, 674, 262, 1), F_MI(3, 846, 262, 1), F_HB(2, 1018, 262),
    { ...F_HX(1, 400), y: 382 }, { ...F_HX(2, 620), y: 382 }, { ...F_HX(3, 840), y: 382 },
    { k: 'mage', icon: 'star', x: 1020, y: 384, w: 110, h: 24, n: 3, rows: 1, cap: 'Capt.', who: 'The 4th Army\'s own battlemage company: captain not named · passed Commander Dael Ashe\'s exams', name: 'Battlemage company', sub: 'the 4th\'s own' },
    { ...F_ST(455, 'west'), y: 470 }, { ...F_ST(870, 'east'), y: 470 }, { ...F_ST(660, 'centre'), y: 470 },
    F_MI(4, 590, 560), F_MI(5, 930, 560),
    { wedge: 1, k: 'spec', cx: 400, y: 640, w: 150, h: 76, who: 'The Closing Wings, left wing (960): wing leader not named · Commander Ravza Dorn (Rhegar\'s reserve, lent to the 4th)', name: 'Closing Wings, left', sub: '960 · ride wide, then close' },
    { wedge: 1, k: 'spec', cx: 1100, y: 640, w: 150, h: 76, who: 'Commander Ravza Dorn, the Closing Wings, right wing (960): the encirclement from Velkan\'s old battle record', name: 'Closing Wings, right', sub: '960 · Ravza Dorn' },
    { k: 'cmd', icon: 'banner', x: 600, y: 780, w: 180, h: 30, n: 6, rows: 1, cap: 'FM', who: 'Field Marshal Veyra Tal (also Minister of Diplomacy) with her Elite Cavalry Guard (80 + 16 in reserve)', name: 'Veyra Tal + Guard 96', sub: 'Undying Colors' },
    { k: 'merc', icon: 'sword', x: 830, y: 772, w: 200, h: 44, n: 8, rows: 2, cap: 'Gen.', who: 'Captain-General Aldric Morne, the Broken Crown Company (mercenary, permanent Starhaven retainer, 12,000): a contingent for the counter-punch once the wings have closed', name: 'Broken Crown Company', sub: '2,400 of 12,000 · mercenary' },
    { raw: solo(380, 800, 'Yami Holloway', 'Yami Holloway, Twice-Dead, Solo Legend: death-threshold operative, goes in with the Dawnsteel Order on contracts nobody expects to survive') },
    // ---- the anvil (centre)
    IW(1, 1215, 262), IW(2, 1345, 262), { raw: guardSquare(1540, 289) }, IW(3, 1620, 262), IW(4, 1750, 262),
    { raw: solo(1540, 196, 'Garek Tyrant', 'Garek Tyrant, Solo Legend: frontline immovable, attrition specialist · stands in the Ironwall\'s front line') },
    { k: 'mage', icon: 'star', x: 1230, y: 372, w: 120, h: 24, n: 3, rows: 1, who: 'Runebreakers 450: captain not named · Runebreakers: Cassia Vayne · Rune-Shield Guard: Shield-Captain Wiebke Brandl', cap: 'Capt.', name: 'Runebreakers 450', sub: '+ Rune-Shield Guard, Null-Hunters' },
    IW(5, 1290, 520), IW(6, 1680, 520),
    { k: 'mage', icon: 'gun', x: 1480, y: 452, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section A, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: 'lent' },
    { k: 'mage', icon: 'gun', x: 1580, y: 452, w: 70, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Arcane Cannon section B, lent from Vaelmark: section captain not named · Arcane Cannon Corps (Vaelmark Athenaeum)', name: 'Arcane ×2', sub: 'lent' },
    { raw: solo(1700, 160, 'Torak', 'Torak, Solo Legend: Void-adjacent monster killer, contracted to Zareth Kull\'s Void Breakers') },
    // ---- the hammer (right): the 1st
    { raw: tanks(2250, 140, 10, 3, 'Iron Tide spearhead: 30 tanks lent from Ironpass · Detachment Captain Matej Velek · Iron Legion: Cain Drakhar, Iron-Marshal Bane Crux', 'Iron Tide spearhead, 30 tanks', 'goes first: the line opens, the tanks go through') },
    { k: 'spec', icon: 'wing', x: 1960, y: 186, w: 90, h: 20, n: 3, rows: 1, who: 'Aerie-Captain Sola Dren · Dawnwatch Aerie, Skywarden Corps', cap: false, name: 'Skywarden aerie', sub: 'eyes overhead' },
    SP(1, 1915, 262), HI(1, 2057, 262), HI(2, 2239, 262), HI(3, 2421, 262), HI(4, 2603, 262), SP(2, 2785, 262),
    AR(1, 1930), AR(2, 2110), AR(3, 2290), AR(4, 2470), AR(5, 2650),
    { k: 'mage', icon: 'star', x: 2800, y: 372, w: 120, h: 24, n: 4, rows: 1, who: 'The 1st Army\'s own battlemage company (every field army has one since the Winter Council of 1059): captain not named · passed Commander Dael Ashe\'s exams', cap: 'Capt.', name: 'Battlemage company', sub: 'the 1st\'s own, since 1060' },
    { k: 'sup', icon: 'gun', x: 1990, y: 452, w: 100, h: 24, n: 6, rows: 1, cap: 'Col.', who: 'Forgepact Battery, cannon section A (6 cannon, lent from Rhegar\'s reserve): Colonel Dessa Marrow commands the whole battery from here · with Brokk Graniteborn of Stonemark', name: 'Forgepact 6 cannon', sub: '' },
    { k: 'sup', icon: 'gun', x: 2100, y: 452, w: 80, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Forgepact mortar section 1 (4 mortars): section chief not named · Forgepact Battery: Colonel Dessa Marrow', name: 'Mortars ×4', sub: '' },
    { k: 'sup', icon: 'gun', x: 2560, y: 452, w: 100, h: 24, n: 6, rows: 1, cap: 'Capt.', who: 'Forgepact Battery, cannon section B (6 cannon): section chief not named · Forgepact Battery: Colonel Dessa Marrow', name: 'Forgepact 6 cannon', sub: '' },
    { k: 'sup', icon: 'gun', x: 2680, y: 452, w: 80, h: 24, n: 4, rows: 1, cap: 'Capt.', who: 'Forgepact mortar section 2 (4 mortars): section chief not named · Forgepact Battery: Colonel Dessa Marrow', name: 'Mortars ×4', sub: '' },
    SP(3, 2000, 540), HI(5, 2180, 540), HI(6, 2520, 540), SP(4, 2740, 540),
    { wedge: 1, k: 'own', cx: 1990, y: 650, w: 170, h: 90, who: 'Left wing leader not named · Assault Cavalry: Colonel Bayram Aksoy', name: 'Assault Cavalry, left wing', sub: '1,500 · Dreadmaw mounts' },
    WB('1st', 2110, 680), WB('2nd', 2275, 680), WB('3rd', 2440, 680), WB('4th', 2605, 680),
    { raw: captain(2105, 760, '#0F6E56', '', 'Sever Aldric, the Warbreakers') + text(2100, 780, 'Sever Aldric', { size: 10, fill: '#085041', bold: true, anchor: 'end' }) },
    { wedge: 1, k: 'own', cx: 2860, y: 650, w: 170, h: 90, who: 'Right wing leader not named · Assault Cavalry: Colonel Bayram Aksoy', name: 'Assault Cavalry, right wing', sub: '1,500 · Dreadmaw mounts' },
    { raw: solo(2380, 612, 'Barek Kade', 'Barek Kade, Solo Legend: elemental fighter for open ground, contracted to the shock infantry · goes in at the breach') },
    { k: 'cmd', icon: 'banner', x: 2250, y: 800, w: 160, h: 30, n: 6, rows: 1, who: 'Field Marshal Doran Ashe · guard captain and deputy: Dagny Strand', cap: 'Capt.', name: 'Doran Ashe + Elite Cavalry Guard 96', sub: 'guard: Capt. Dagny Strand · Undying Colors' },
    { k: 'merc', icon: 'sword', x: 2480, y: 805, w: 150, h: 30, n: 4, rows: 1, cap: 'Cmdr.', who: 'Commander Grena Vashk, Iron Reavers (mercenary, Rhegar\'s HQ reserve): a shock and pursuit company, never a garrison', name: 'Iron Reavers (mercenary)', sub: '1,000' },
    { k: 'sup', icon: 'eye', x: 2680, y: 805, w: 110, h: 20, n: 3, rows: 1, cap: false, who: 'Thread-Runners and Projection Crystal relay (Resonance Corps) · Bob Vale', name: 'Thread-Runners + relay', sub: 'messages' },
    // ---- Vanari (far right)
    { k: 'ally', icon: 'sword', x: 2965, y: 238, w: 200, h: 54, n: 12, dash: 1, cap: 'Capt.', who: 'Vanari Warriors (4,000): war captain not named · High Chieftain Rudra Vanar', name: 'Vanari Warriors', sub: '4,000 · ally' },
    { raw: solo(3190, 150, 'Shrinkhal', 'Shrinkhal, the Chained Warrior (Vanari): holds a Titan with hands and chains so the Titanbreaker crews can work · answers to Rudra Vanar') },
    { k: 'ally', icon: 'bow', x: 2990, y: 372, w: 150, h: 26, n: 5, rows: 1, dash: 1, cap: 'Capt.', who: 'The Kodandin, Vanari archers: captain not named · High Chieftain Rudra Vanar', name: 'The Kodandin', sub: '1,500 · ally' },
    { k: 'ally', icon: 'sword', x: 2990, y: 500, w: 150, h: 40, n: 4, rows: 1, dash: 1, cap: 'Capt.', who: 'Vanari Shock Infantry (gorilla-blooded, iron gada): captain not named · High Chieftain Rudra Vanar', name: 'Vanari Shock Infantry', sub: '1,000 · ally' },
    { wedge: 1, k: 'ally', cx: 3080, y: 640, w: 140, h: 75, who: 'Vanari Thunder Riders on Thunderfang great cats: leader not named · High Chieftain Rudra Vanar', name: 'Vanari Thunder Riders', sub: '600 · sabretooth cats' },
    { raw: solo(2990, 790, 'Aranyak', 'Aranyak, Solo Legend, Titan Keeper (Vanari): walks with Shrinkhal when a Titan has to be held') + solo(3120, 790, 'Sarang', 'Sarang, Solo Legend, Vanari TreeRunner: scouts the crossings and builds routes a whole column can follow') },
    // ---- camp
    { ...IW(7, 470, 1000), sub: '≈3,570 · camp guard', who: 'Ironwall phalanx 7, detached to guard the camp and the aid posts: captain not named in the wiki · Ironwall: Kael Varric' },
    { k: 'heal', icon: 'cross', x: 760, y: 1000, w: 150, h: 26, n: 4, rows: 1, who: 'Ashen Guard detachment (Seraphine Mire) · Healer-Captain Fatou Diallo', cap: false, name: 'Combat Healers (Ashen Guard)', sub: '' },
    { k: 'heal', icon: 'cross', x: 950, y: 1000, w: 150, h: 26, n: 4, rows: 1, who: 'Apothecary Corps: Isolde Cren', cap: false, name: 'Apothecary Corps', sub: 'both armies' },
    { k: 'heal', icon: 'cross', x: 1140, y: 1000, w: 150, h: 26, n: 3, rows: 1, cap: 'Capt.', who: 'Healer-Captain Losana Tuilagi, Hearthveil Field Healers (Vaelmark, with the batteries)', name: 'Hearthveil Healers', sub: '240 · the 4th' },
    { k: 'heal', icon: 'horse', x: 1330, y: 1000, w: 150, h: 26, n: 4, rows: 1, who: 'Mercy Riders: captain not named · Ashen Guard, Seraphine Mire', cap: false, name: 'Mercy Riders', sub: 'carry wounded back' },
    { k: 'sup', icon: 'hammer', x: 1520, y: 1000, w: 170, h: 26, n: 5, rows: 1, cap: false, who: 'Iron Road Corps supply column: Senn Aldric', name: 'Iron Road supply columns', sub: 'one per army' },
    { k: 'sup', icon: 'hammer', x: 1730, y: 1000, w: 150, h: 26, n: 4, rows: 1, who: 'Shield Wall Engineers: Commander Calla Brennick', cap: 'Capt.', name: 'Shield Wall Engineers', sub: 'dug the camp' },
    { k: 'ally', icon: 'banner', x: 1920, y: 1000, w: 150, h: 26, n: 3, rows: 1, dash: 1, cap: false, who: 'Stonemark and Vanari wagons and their own healers, beside ours', name: 'Allied wagons', sub: 'Stonemark · Vanari' },
  ],
  legend: [['own', '1st and 4th Field Armies'], ['wall', 'Ironwall (Kael)'], ['spec', 'special units'], ['ally', 'ally (dashed)'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['mage', 'mages, arcane guns'], ['heal', 'healers'], ['sup', 'support, guns'], ['cmd', 'command']],
  foot: [
    'Hover a gold marker for the officer\'s name; Starhaven officers are the same as on Formations 1 and 4. Card numbers: the 1st ~43,400 · the 4th ~30,400 · Ironwall 25,000 · Highcairn Oathguard 1,500 · Kuku Gunriders 3,000 · Vanari Warriors 4,000 · Kodandin 1,500 · Shock Infantry 1,000 · Thunder Riders 600.',
    'Rule: the Pillar present (here Kael) or else the senior marshal commands; each army keeps its own wing and its own healers; allies take the wing next to their own border, and mixed units never share one block. Every gun section fires on the breach point in front of the 1st.',
    'This shows the 1st and the 4th; any two neighbouring armies fight the same way. Not here: the Black Charge (only if Rayden releases it, see Formation 7), Lyria\'s Moonveil wing and Thorin\'s forest wing (with the 4th on its own ground, Formation 4).',
  ],
};

// ---- Formation 9: the Grand Battle Line (general, no arc): every field army, the corps and every ally that can reach the field ----
// Scale changes here: 1 oval ≈ 500 men. Blocks are packed left to right inside each army's zone (no hand coordinates).
// mixed = false: each ally holds its own stretch by its border (9). mixed = true: the same troops dealt along the line by role (9b).
function grandLine(mixed) {
  const Y = { air: 100, screen: 178, front: 252, ranged: 356, guns: 436, second: 516, wing: 620, cmd: 770, res: 870, res2: 972 };
  const nOf = men => Math.max(1, Math.round(men / 500));
  const tw = (s, px) => (s || '').length * px;
  // block, wedge, solo, tanks, fixed-size raw
  const B = (k, icon, men, name, sub, who, o = {}) => {
    const n = o.n || nOf(men), rows = o.rows || (n <= 6 ? 1 : n <= 18 ? 2 : 3), per = Math.ceil(n / rows);
    return { t: 'b', k, icon, men: o.men === undefined ? men : o.men, n, rows, w: o.w || Math.max(54, per * 11 + 8), h: rows === 1 ? 24 : rows * 12 + 8, name, sub, who, cap: o.cap === undefined ? '' : o.cap, dash: k === 'ally' ? 1 : 0 };
  };
  const V = (k, men, name, sub, who, o = {}) => { const w = o.w || Math.round(Math.min(170, 64 + Math.sqrt(men) * 1.7)); return { t: 'v', k, men: o.men === undefined ? men : o.men, w, h: Math.round(w * 0.5), name, sub, who }; };
  const S = (name, who) => ({ t: 's', w: 24, name, who, men: 0 });
  const K = (name, who) => ({ t: 's', kn: 1, w: 24, name, who: who + ' · Known Name (unit wiki)', men: 0 });
  const P = (name, who) => ({ t: 'p', w: 28, name, sub: 'Pillar of the Eleven', who, men: 0 });
  const T = (count, cols, name, sub, who) => ({ t: 'k', count, cols, w: cols * 14 + 7, name, sub, who, men: 0 });
  const slot = it => Math.max(it.w, tw(it.name, 6.4), tw(it.sub, 5.4)) + 18;

  const NE = 'High Chieftain Rudra Vanar', HC = 'Highland Coalition (no single commander)', FD = 'Frostspire Dominion, Sovereign Eirathra Veyl Frostborne', SM = 'Stonemark Holds, Commander Brokk Graniteborn';
  const IM = 'Kingdom of Ironmere', KS = 'Karath Sultanate, Commander Samir al-Dusk', EW = 'Elderwood Sovereignty, Military Commander Vessari Veydrith', SC = 'Sable Conclave, Arch-Necromancer Sorvane Nullis', HS = 'House Silverhorn, Lord-Marshal Cassian Silverhorn';

  let sectors = [
    { title: 'VANARI (ally)', task: 'Far left, by the hills: turn the enemy\'s right.', fill: '#E3EBD9', rows: {
      screen: [B('ally', 'sling', 2000, 'Vanari TreeRunners', '2,000', `Tarun Vasavi, Vanari TreeRunners (langur-blooded skirmishers: spears, blowpipes, slings) · ${NE}`)],
      front: [B('ally', 'sword', 4000, 'Vanari Warriors', '4,000', `Ojas Vatsal, Vanari Warriors · ${NE}`), B('ally', 'hammer', 1000, 'Shock Infantry', '1,000 · iron gada', `Mahit Kesar, Vanari Shock Infantry (gorilla-blooded) · ${NE}`)],
      ranged: [B('ally', 'bow', 1500, 'The Kodandin', '1,500', `Devyani Palash, the Kodandin (Vanari archers) · ${NE}`)],
      second: [B('ally', 'dagger', 500, 'Baboon Vanari', '500 · duellists', `Rukmini Achal, Baboon Vanari (light shock raiders, they seek single combat) · ${NE}`)],
      wing: [V('ally', 600, 'Thunder Riders', '600 · great cats', `Kavish Udayan, Vanari Thunder Riders on Thunderfang great cats · ${NE}`)],
      cmd: [B('ally', 'crown', 100, 'Rudra + Elites', '100', `High Chieftain Rudra Vanar with the Vanari Elites (100, Titan-forged gadas, no two alike)`, { n: 2 }), S('Shrinkhal', 'Shrinkhal, the Chained Warrior (Vanari): holds a Titan with hands and chains so the Titanbreaker crews can work'), S('Aranyak', 'Aranyak, Solo Legend, Titan Keeper (Vanari): walks with Shrinkhal'), S('Sarang', 'Sarang, Solo Legend, Vanari TreeRunner: scouts the crossings')],
    } },
    // shortcut: the 8 Highbough units have no strength on their cards; 6,000 (STORY_TLDR, "Highbough empties") split by role, replace when the cards give numbers
    { title: 'ELDERWOOD (ally)', task: 'One decisive fight, then off the field.', fill: '#DDEBDA', rows: {
      air: [B('ally', 'wing', 200, 'Highbough Watch', '200 · great eagles', `Highbough Watch (great-eagle reconnaissance) · ${EW}`, { n: 2 }), B('ally', 'wing', 500, 'Glasswing Blades', '500 · flying greatswords', `Glasswing Blades of Cloudroot (flying greatsword infantry): they silenced the Doom Drummers · ${EW}`)],
      screen: [B('ally', 'eye', 1400, 'Elderwood Leafwalkers', '1,400 · scouts', `Vessari Veydrith's Leafwalkers (Wood Elf scouts) · ${EW}`)],
      front: [B('ally', 'spear', 1500, 'Silverbough Pikes', '1,500', `Silverbough Pikes (defensive pike infantry) · ${EW}`), B('ally', 'sword', 5000, 'Moonblade Guard', '5,000', `Vessari Veydrith, Moonblade Guard (Moon Elf swordsmen) · ${EW}`), B('ally', 'spear', 1500, 'Coppice Shields', '1,500', `Coppice Shields (woodland spear-and-shield infantry) · ${EW}`)],
      ranged: [B('ally', 'bow', 6000, 'Elderwood Longbows', '6,000', `Vessari Veydrith, Elderwood Longbows (Moon Elf sentinels) · ${EW}`, { rows: 2 })],
      guns: [B('ally', 'star', 5, 'Whitebough Circle', '5 archmages', 'The Whitebough Circle (five High Elf archmages): one can hold a ward at a failing gate · sent by Elder-Queen Vaela Brightleaf', { n: 1 }), B('ally', 'star', 200, 'Starreaders', '200', 'The Starreaders (High Elf star-lore mages): weather for the march, wards on the camp at night · Vaela Brightleaf', { n: 1 }), B('ally', 'xbow', 500, 'Branchline Engines', '500 · bolt-engines', `Branchline Engines (portable bolt-engine crews) · ${EW}`)],
      second: [B('ally', 'sword', 1200, 'Thornblade Dancers', '1,200', `Othlira Thalovar, Thornblade Dancers (Wild Elf blade-dancers): in where the line has opened · ${EW}`), B('ally', 'tower', 3, 'Grove-Titans', '3 treefolk', `Grove-Titans (treefolk monstrous infantry): three walked out of Highbough and rooted on the grey · ${EW}`, { n: 3, men: 3 })],
      wing: [V('ally', 1600, 'Moonhorn Riders', '1,600 · elk, bowriders', `Vessari Veydrith, Moonhorn Riders on Silver Moon Elks, with the Moonhorn Bowriders · ${EW}`), V('ally', 800, 'Moon Saber Riders', '800 · moon sabers', `Moon Saber Riders (moon saber cavalry) · ${EW}`)],
      cmd: [B('ally', 'crown', 0, 'Vessari Veydrith', 'Elderwood command', 'Military Commander Vessari Veydrith leads the Elderwood host; Elder-Queen Vaela Brightleaf stays in the Elderwood', { n: 1 })],
      res2: [B('ally', 'hammer', 1000, 'Greybough Bearers', '1,000 · engineers, evacuation', `Greybough Bearers (forest engineers and evacuation crews): they carry the wounded out · ${EW}`)],
    } },
    { title: 'HIGHLAND COALITION (ally)', task: 'Every clan under its own chief; nobody commands them all.', fill: '#EDE1D4', rows: {
      screen: [B('ally', 'sling', 1000, 'Goblin Skirmishers', '1,000 of 2,600', `Grik, Goblin Skirmishers & Archers · ${HC}`)],
      front: [B('ally', 'paw', 500, 'Red-Skinned Trolls', '500 · take the first volley', `Kaszrek, Red-Skinned Troll Tribe: the reckless vanguard that absorbs the first fire · ${HC}`), B('ally', 'sword', 1600, 'Blue Orc Clans', '1,600 · waves', `Kragh Skullsplitter, Blue Skinned Orc berserker clans: no formation, wave pressure · ${HC}`), B('ally', 'tower', 1500, 'Blackfang Shieldguards', '1,500 · the anchor', `Kethra Blackfang, Blackfang Shieldguards (spear, shield, polearm): the Coalition's defensive anchor · ${HC}`), B('ally', 'sword', 1250, 'Redspire Clan', '1,250', `Karsh Redspire, Redspire Clan (peak veterans) · ${HC}`)],
      ranged: [B('ally', 'bow', 1000, 'Hobgoblin Warbows', '1,000', `Grik, Hobgoblin Warbow Corps · ${HC}`)],
      second: [B('ally', 'hammer', 600, 'Half-Orc Barbarians', '600', `Threska, Half-Orc Barbarians · ${HC}`), B('ally', 'sword', 600, 'Mountain Berserkers', '600', `Korga, Mountain Berserkers (they train every day) · ${HC}`), B('ally', 'hammer', 250, 'Ogre Brutes', '250', `Drokha Bloodtusk, Ogre Brutes · ${HC}`)],
      wing: [V('ally', 500, 'Hyena Riders', '500', `Drokha Bloodtusk, Hyena Riders: fast harassment · ${HC}`), V('ally', 250, 'Bull War Riders', '250', `Drokha Bloodtusk, Bull War Riders: heavy beast charge · ${HC}`)],
      cmd: [B('ally', 'crown', 960, 'Drogar + Ancestor Guard', '960 · first among equals', `Drogar Stonefang (Stonefang Clan), first among equals, with his Ancestor Guard (960)`), B('ally', 'star', 92, 'Stonefang Shamans', '92', `Grik and Drogar Stonefang, Stonefang Shamans (ritual support) · ${HC}`), S('Vurd Shatterknee', 'Vurd Shatterknee (Half-Orc Barbarians): bad knee, still front line'), S('Kraag Half-Ear', 'Kraag Half-Ear (Redspire Clan)')],
    } },
    { title: 'FROSTSPIRE (ally)', task: 'Marshal Talvela holds; the Ice-Mages lock the ground.', fill: '#E1EAF0', rows: {
      air: [B('ally', 'wing', 60, 'Snowwing Riders', '60 · great owls', `Field commander Tavrika Huurveld, Snowwing Riders · ${FD}`, { n: 3 })],
      front: [B('ally', 'sword', 6000, 'Winter Guard', '6,000 of 12,000', `Marshal Oskari Talvela, the Frostspire Winter Guard (half the standing army) · ${FD}`), B('ally', 'tower', 1000, 'Icecrown Guard', '1,000', `Captain Ilmari Routasalo, the Icecrown Guard (Frostborn veterans in the heaviest rime-plate) · ${FD}`)],
      ranged: [B('ally', 'bow', 4000, 'Rimeguard Axe-Bows', '4,000', `Drazmera Mavroth, Rimeguard Axe-Bows · ${FD}`), B('ally', 'gun', 1500, 'Frostlock Gunners', '1,500', `Drazmera Mavroth, Frostlock Gunners (rune-spark long guns) · ${FD}`)],
      guns: [B('ally', 'star', 300, 'Ice-Mages', '300', `Archmage Saga Rimvald, Frostspire Ice-Mages · ${FD}`, { n: 3 })],
      second: [B('ally', 'tower', 24, 'Glacierwalkers', '24 ice giants', `The Glacierwalkers (24 giants of living ice, walked out by Eirathra's binding) · ${FD}`, { n: 3 })],
      wing: [V('ally', 800, 'Aurora Lancers', '800', `Field commander Sivren Huurveld, Aurora Lancers · ${FD}`)],
      cmd: [B('ally', 'crown', 200, 'Eirathra + Wardens', '200', 'Sovereign Eirathra Veyl Frostborne with the Frostborn Wardens (200): "If Starhaven calls, winter itself will answer."', { n: 2 }), S('Osveth Edravane', 'Osveth Edravane, Solo Legend (Frostspire): snow archer and trapper'), S('Vesna Kallio', 'Vesna Kallio, the Frostcaller (Frostspire): snow creatures that live a few hours')],
    } },
    { title: 'STONEMARK (ally)', task: 'Brokk\'s host: the dwarf shield wall does not move.', fill: '#E6E2D8', rows: {
      air: [B('ally', 'wing', 20, 'Ironwhirl Squadron', '20 gyrocopters', `Chief Engineer Torka Ironwhirl, the Ironwhirl Squadron · ${SM}`, { n: 3 })],
      screen: [B('ally', 'spear', 1000, 'Hammerers', '1,000', `Captain Yorna Cinderhelm, Hammerers (axes and spears) · ${SM}`)],
      front: [B('ally', 'tower', 3750, 'Stonemark Bulwark', '3,750', `Captain Brak Graymaw, Stonemark Bulwark (very heavy) · ${SM}`), B('ally', 'hammer', 6250, 'Ironbreakers', '6,250', `Captain Ulfrid Hammergrip, Ironbreakers (hammer and shield) · ${SM}`), B('ally', 'tower', 1500, 'Highcairn Oathguard', '1,500', `Lord Brondrith Thrennox, Highcairn Oathguard · ${SM}`)],
      ranged: [B('ally', 'xbow', 1875, 'Quarrelers', '1,875', `Captain Renna Copperfist, Quarrelers · ${SM}`), B('ally', 'gun', 750, 'Thunderers', '750', `Captain Borg Brassvein, Thunderers (blunderbusses) · ${SM}`)],
      guns: [B('ally', 'gun', 50, 'War Wagons', '50 wagons', `Captain Thrak Flintjaw, Ironfort War Wagons · ${SM}`, { n: 5 })],
      second: [B('ally', 'hammer', 2500, 'Longbeards', '2,500', `Captain Molgrim Coalbeard, Longbeards (great hammers) · ${SM}`)],
      wing: [V('ally', 3000, 'Kuku Gunriders', '3,000', `Captain Bjarni Redcrest, Kuku Gunriders · ${SM}`)],
      cmd: [B('ally', 'crown', 36, 'Brokk + Guard 36', 'Stonemark command', `Commander Brokk Graniteborn with his Command Guard (Captain Fenna Stoutkeg)`, { n: 1 }), S('Korrun Ashvein', 'Korrun Ashvein, Solo Legend, Highcairn\'s champion'), S('Edrithal Ulnovar', 'Edrithal Ulnovar, Solo Legend, siege-crossbow marksman'), S('Gram Stons', 'Gram Stons (Longbeards), 213 years old and still in the front line')],
    } },
    { title: 'IRONMERE (ally)', task: 'Landed at Dawncliff under Oswin Thale; the King stays home.', fill: '#E2E5EA', rows: {
      front: [B('ally', 'sword', 5200, 'Ironmere Veterans', '5,200 of 15,600', `Lord-General Oswin Thale, who commands the Ironmere contingent, at the head of the Ironmere Veterans (the tradition Rhegar built from) · ${IM}, sent by King Aldric Vorn`), B('ally', 'hammer', 5200, 'Shock Heavy Infantry', '5,200', `Wendeline Brandvold, Ironmere Shock Heavy Infantry · ${IM}`)],
      ranged: [B('ally', 'bow', 2600, 'Royal Archers', '2,600', `Edwyn Harrowgate, Royal Archers · ${IM}`)],
      guns: [B('ally', 'star', 300, 'Academy Battlemages', '300', `Ironmere Academy Battlemages (ward the infantry, lay smoke, signal with light) · Lord-General Oswin Thale`, { n: 3 })],
      wing: [V('ally', 1875, 'Royal Heavy Cavalry', '1,875', `Brannoc Varst, Royal Heavy Cavalry · ${IM}`)],
      cmd: [B('ally', 'crown', 0, 'Oswin Thale', 'Ironmere command', 'Lord-General Oswin Thale commands the Ironmere contingent; King Aldric Vorn stays home', { n: 1 }), S('Roland Ashguard', 'Roland Ashguard, Royal Champion of Ironmere: his shield has never been pierced')],
    } },
    { title: 'THE SECOND · Clea Halvorsen', task: 'Speed: the screen first, then the Dawnlancers.', fill: '#EFE6D2', rows: {
      air: [B('spec', 'wing', 12, 'Veilwatch Aerie', '12', 'Aerie-Captain Ryn Vael, Veilwatch Aerie, Skywarden Corps', { n: 2 })],
      screen: [B('own', 'spear', 10400, 'Light Infantry', '10,400', 'Colonel Tiago Carvalho, 2nd Army Light Infantry: javelins, then back through the lanes', { rows: 2 }), B('own', 'sling', 2500, 'Northern Slingers', '2,500', 'Captain Ezra Ben-Ami, Northern Slingers')],
      front: [B('own', 'sword', 15600, 'Medium Infantry', '15,600', 'Colonel Malia Kahale, 2nd Army Medium Infantry'), B('own', 'sword', 4375, 'Coldmarch Ironline', '4,375', 'Colonel Ulrik Lund, Coldmarch Ironline: the wave that widens the breach')],
      ranged: [B('own', 'bow', 5200, 'Archers', '5,200', 'Captain Meenakshi Raghunathan, 2nd Army Archers', { rows: 1 })],
      guns: [B('mage', 'star', 120, 'Battlemages', 'the 2nd\'s own', 'Lucília Branco, the 2nd Army\'s own battlemage company', { n: 3 }), B('sup', 'gun', 0, 'Stonethrow', 'Voidbane', 'Marjeta Zupan, Stonethrow battery · Stonethrow Corps: Vera Holt', { n: 3 }), B('merc', 'star', 92, 'Silverchain', '92 · merc', 'Arcanist-General Mael Sorn, Silverchain Mages (mercenary) · contract: Thessaly Arkwright', { n: 2 })],
      second: [B('spec', 'sword', 3600, 'Ashrunners', '3,600', 'Rush-Captain Iven Dusken, the Ashrunners: into the gap'), B('spec', 'cross', 720, 'Exorcist Knights', '720', 'Knight-Captain Constance Whitlock, Exorcist Knights (Holy Knights)'), B('spec', 'paw', 720, 'Beastmen Berserkers', '720 + Ironboars', 'Kharun Bristleback, Beastmen Berserkers of the East')],
      wing: [V('own', 2500, 'Light Cavalry', '2,500', 'Captain Aziz Rahimov, 2nd Army Light Cavalry'), V('own', 1440, 'Point · 1st Lance', '1,440', 'Lance-Commander Aera Coldwind at the tip of the Point, the Dawnlancers'), V('own', 1440, 'Wings · 2nd Lance', '1,440', 'Lance-Captain Nilufar Saidova, the Wings'), V('own', 1440, 'Depth · 3rd Lance', '1,440', 'Lance-Captain Rasmus Kask, the Depth: reserve, then the pursuit'), V('own', 1125, 'Windlance', '1,125', 'Irae Duskwind, Windlance Cavalry (mounted archers)'), V('spec', 1875, 'Silver Swan North', '1,875', 'Rider-Captain Hekla Torfadóttir, Silver Swan North (lances, crossbows, pursuit) · Reva Stallforth'), V('merc', 1500, 'Red Bone Cavalry', '1,500 · merc', 'Ride-Captain Dusk Ferren, Red Bone Cavalry (mercenary)')],
      cmd: [P('Thorin Blackroot', 'Thorin Blackroot, Pillar, Lord of Greenveil: the Primal Vanguard waits in the reserve behind this stretch; Sylvaine Duskroot guards him'), B('cmd', 'banner', 96, 'Clea Halvorsen + 96', 'forward, by doctrine', 'Field Marshal Clea Halvorsen with her Elite Cavalry Guard (80 + 16)', { n: 3 }), S('Lyss Anven', 'Lyss Anven, Solo Legend: precision archery, long-range elimination'), S('Iskar Valanthe', 'Iskar Valanthe, Solo Legend, glaive-dancer and griffon rider')],
      res: [B('spec', 'paw', 15600, 'Gauntlet Army', '15,600 · five war-bands', 'War-Elder Vrakas Stonehide, the Gauntlet Army (five war-bands of 3,120, unarmed beastmen)'), B('spec', 'paw', 1875, 'Ashpaw Volunteers', '1,875', 'War-Chief Brex Ashpaw, Ashpaw Volunteers')],
      res2: [B('spec', 'tower', 1000, 'Woodborn Guardians', '1,000', 'Root-Watcher Sylen, Woodborn Guardians · Primal Vanguard, Thorin Blackroot'), B('spec', 'hammer', 2500, 'Stoneclaw Brutes', '2,500', 'Branna Flintgrove, Stoneclaw Brutes · Thorin Blackroot'), B('spec', 'paw', 1250, 'War Bears', '250 handlers · 1,250 bears', 'Vera Stennel, War Bear Corps · Thorin Blackroot', { men: 250 }), B('spec', 'paw', 563, 'Beasts', 'cats, rhinos, hunters', 'Vaska Flintwhisker (Thornfang Cats), Ordrik Mosswhistle (Mosshorn Rhinos), Mavri Reedscar (Feral Hunters) · Thorin Blackroot'), B('spec', 'crown', 180, 'Thorin + RootFang', '180', 'Thorin Blackroot leads the RootFang (180) himself, with the Rootcaller Shamans (138) · Primal Vanguard reserve', { n: 2 })],
    } },
    { title: 'THE CENTRE · Kael Varric holds the line', task: 'The Ironwall and the 1st: the anvil never gives ground.', fill: '#E7E3D6', rows: {
      air: [B('spec', 'wing', 12, 'Dawnwatch Aerie', '12', 'Aerie-Captain Sola Dren, Dawnwatch Aerie, Skywarden Corps', { n: 2 }), B('spec', 'wing', 96, 'Stormriders', '96 griffins', 'Pillar Aurelia Vex, Stormriders (8 flights of 12) · Senior Flight Leader Nyota Kilonzo', { n: 4 }), B('spec', 'wing', 60, 'Skyhammer', '60', 'Tazira Windmere, Skyhammer flight (16 griffins, 40 heavy drakes) · Aurelia Vex\'s authorization', { n: 3 }), B('mage', 'wing', 216, 'Drake Riders', '216', 'Captain Sorin Vael, Ninth Sky Corps Drake Riders · Velkan Drake', { n: 3 })],
      screen: [B('spec', 'eye', 5000, 'Moonveil Wardens', '5,000 · Lyria Valen', 'Lethira Fenwillow and Evaren Neralune, Moonveil Wardens · Pillar Lyria Valen, Silent Wardens', { rows: 1 })],
      front: [B('own', 'spear', 10400, 'Heavy Spearmen', '10,400', 'Colonel Thandiwe Ngcobo, 1st Army Heavy Spearmen'), B('wall', 'sword', 25000, 'The Ironwall', '25,000 · Kael Varric', 'Pillar Kael Varric, the Ironwall: seven phalanxes, very heavy infantry'), B('own', 'sword', 23400, 'Heavy Infantry', '23,400', 'Colonel Ifor Bevan, 1st Army Heavy Infantry')],
      ranged: [B('own', 'bow', 6500, 'Heavy Archers', '6,500', 'Captain Henrik Sjöberg, 1st Army Heavy Archers', { rows: 1 }), B('mage', 'star', 1800, 'Runebreakers', '1,800 · 450 per army', 'Cassia Vayne, the Runebreakers (450 with each army) · Rune-Shield Guard: Wiebke Brandl')],
      guns: [B('sup', 'gun', 0, 'Forgepact Battery', '12 cannon · 8 mortars', 'Colonel Dessa Marrow, Forgepact Battery · with Brokk Graniteborn', { n: 5 }), B('mage', 'gun', 1875, 'Arcane Artillery', '1,875 · + Arcane Cannon', 'Arch-Battlemage Kai, Arcane Artillery Corps · Velkan Drake', { rows: 1 })],
      second: [B('spec', 'hammer', 14400, 'Warbreakers', '14,400 · four regiments', 'Sever Aldric, the Warbreakers (4 regiments of 3,600)'), B('spec', 'hammer', 700, 'Grundhammer + Ironhold', '200 + 500', 'Forge-Captain Hrefna Anvilsong, Grundhammer Forge Team, with Guard-Captain Urzog Blackmaul\'s Ironhold Guard')],
      wing: [V('own', 3000, 'Assault Cavalry', '3,000', 'Colonel Bayram Aksoy, 1st Army Assault Cavalry (Dreadmaw mounts)'), V('merc', 500, 'Ashstride Warband', '500 · centaurs', 'Chief Veth Sunreach, the Ashstride Warband (lent by Rhegar)')],
      cmd: [P('Kael Varric', 'Kael Varric, Pillar of the Wall, Minister of Defense: holds the line from inside the Ironwall'), P('Lyria Valen', 'Lyria Valen, Pillar, spymaster: her Moonveil Wardens are out in front; Kiyu Otari guards her'), P('Velkan Drake', 'Velkan Drake, Pillar, Grand Arcanist: the Ninth Sky Corps, the Arcane Artillery and every army\'s battlemages'), P('Aurelia Vex', 'Aurelia Vex, Pillar, Sky Commander: the Stormriders and the Skyhammer fly on her word'), B('cmd', 'banner', 96, 'Doran Ashe + 96', 'guard: Dagny Strand', 'Field Marshal Doran Ashe · guard captain and deputy: Dagny Strand', { n: 3 }), B('wall', 'crown', 300, 'Kael\'s guard company', 'he did not ask for it', 'Captain Ylva Granholm, the Ironwall company round Kael Varric', { n: 1 }), S('Garek Tyrant', 'Garek Tyrant, Solo Legend: stands in the Ironwall\'s front line'), S('Barek Kade', 'Barek Kade, Solo Legend: elemental fighter for open ground'), S('Torak', 'Torak, Solo Legend, contracted to Zareth Kull\'s Void Breakers')],
      res: [B('own', 'sword', 13000, '4th · Medium Infantry', '13,000', 'Colonel Chiara Benedetti, 4th Army Medium Infantry'), B('own', 'spear', 5000, '4th · Halberdiers', '5,000', 'Colonel Joon-ho Park, 4th Army Halberdiers'), B('own', 'xbow', 4550, '4th · Heavy Crossbows', '4,550', 'Colonel Ludmila Horáková, 4th Army Heavy Crossbowmen'), B('own', 'spear', 7800, '4th · Light Infantry', '7,800', 'Captain Wahid Noorzai, 4th Army Light Infantry'), B('cmd', 'banner', 96, 'Veyra Tal + 96', 'the 4th goes where the line bends', 'Field Marshal Veyra Tal with her Elite Cavalry Guard: the 4th is the line\'s reserve', { n: 3 })],
      res2: [B('spec', 'sword', 960, 'Closing Wings', '1,920', 'Commander Ravza Dorn, the Closing Wings (two wings of 960)', { men: 1920, n: 4 }), B('merc', 'paw', 69, 'Void Hounds', '69 · merc', 'Commander Cren Voss, the Void Hounds (mercenary)', { n: 1 }), B('merc', 'sword', 1000, 'Iron Reavers', '1,000 · merc', 'Commander Grena Vashk, Iron Reavers (mercenary): shock and pursuit'), B('spec', 'sword', 3600, 'Black Bastions', '3,600', 'Bastion-Captain Magnus Ödegaard, Black Bastions')],
    } },
    { title: 'THE HAMMER · Rayden Cale', task: 'Held back; it goes only through the breach.', fill: '#F2E2DA', rows: {
      front: [B('ally', 'tower', 120, 'Varathos Giants', '120 · twelve feet tall', 'Kira, with the Varathos Giant Warriors (120, each fights like a squad) · Alliance of Varathos, Elder Dravan', { n: 4, men: 120 }), { t: 'k', count: 40, cols: 10, w: 147, name: 'Iron Tide, first wave', sub: '40 tanks · first through', who: 'Petr Ashforge, Iron Tide first wave (40 tanks) · Iron Legion: Cain Drakhar, Iron-Marshal Bane Crux', men: 0 }, B('ally', 'sling', 30, 'Stone-Throwers', '30', 'Varathos Stone-Throwers (30): carved stones to three hundred yards · Kira', { n: 2 })],
      second: [{ t: 'k', count: 60, cols: 15, w: 217, name: 'Iron Tide, main body', sub: '60 tanks + Cain on Mournfang', who: 'Iron Tide main body (60 tanks, Cain Drakhar on Mournfang); 180 more hold Ironpass and the other fronts', men: 0 }, P('Cain Drakhar', 'Cain Drakhar, Pillar, Minister of Industry and the Arsenal, on Mournfang with the Iron Tide'), B('spec', 'hammer', 600, 'Ironframe Corps', '600 · Bane Crux', 'Iron-Marshal Bane Crux, the Ironframe Corps (Cain\'s augmented heavy infantry)'), B('spec', 'tower', 12, 'The Wrought', '12 · Rayden\'s word', 'The Wrought (12), Cain Drakhar\'s direct command: Rayden must authorise them', { n: 2 }), B('ally', 'hammer', 60, 'Bearkin of Frosthold', '≈60 · Bjorr\'s people', 'Bjorr Runebane with the Bearkin he gathered from across the continents, now settled at Frosthold: independent allies who answer Rayden in battle · Rayden points them at the gate, monster or champion that must stop existing', { n: 2 }), S('Bjorr Runebane', 'Bjorr Runebane, the Runebear (Bearkin legend, Worldsplitter): leads his own Bearkin, never wasted holding a line')],
      wing: [V('spec', 720, 'Black Charge I', '720 · Vespera', 'Vespera Drakewynn, Captain of the Black Charge, first wedge, with Bartek, her second-in-command'), V('spec', 720, 'Black Charge II', '720', 'Zoraida Velasco, Black Charge, second wedge · Vespera Drakewynn'), V('spec', 600, 'Ironmane Lancers', '600 · Dresh', 'Dresh Ironmane, the Ironmane Lancers (600 active; 360 stay at Ironmane Fields)'), V('ally', 300, 'Sanguine Lancers', '300 · Ilyana', 'Princess Ilyana Sanguinar at the head of her Sanguine Lancers · House Sanguinar')],
      screen: [B('spec', 'dagger', 575, 'Null Blades', '575 · kill officers early', 'Nyx Ravel, the Null Blades: out ahead of the hammer to kill enemy officers before the lines meet'), P('Nyx Ravel', 'Nyx Ravel, Pillar, Intelligence Chief, with his Null Blades')],
      cmd: [P('Rayden Cale', 'Rayden Cale, King and Pillar: he leads the hammer through the breach himself'), B('spec', 'banner', 480, 'Rayden + Dawnguard', '480 · into the gap', 'Captain Daven Holt, the Dawnguard (480): Rayden Cale\'s own guard'), B('spec', 'dagger', 80, 'Crown Shadows', '80', 'Commander Kira Voss, the Crown Shadows: never far from the King', { n: 1 }), S('Caedran Morveil', 'Caedran Morveil, royal bodyguard and champion-killer'), S('Elyndra Valeheart', 'Elyndra Valeheart, S+ archmage attached to Rayden'), S('Mirova', 'Mirova, Solo Legend: infiltration and erasure')],
      res: [P('Bob Vale', 'Bob Vale, Pillar of the Bond: holds the Soul Link beside Rhegar, with Rhoswen Halloway, his bodyguard'), B('cmd', 'banner', 300, 'Rhegar Thorne', 'inside the Silver Shields', 'Grand Marshal Rhegar Thorne commands the field from inside the Silver Shields (300, Shield-Captain Urgran Ashmaw) · Bob Vale holds the Soul Link', { n: 4 }), B('spec', 'sword', 600, 'Oath-Axes', '600', 'Oath-Captain Arkady Volkov, the Oath-Axes'), B('spec', 'tower', 800, 'Shieldline', '800', 'Samira Kaarim, Hammerguard Shieldline'), B('spec', 'hammer', 400, 'Cinderhand', '400', 'Haldren Coalmere, Hammerguard Cinderhand'), B('spec', 'sword', 1200, 'Doomcleavers', '1,200', 'Commander Fosho Tanachi, the Doomcleavers'), B('spec', 'bow', 1800, 'Last Hollow', '1,800 · bowmen', 'Captain Harlan Stane, Bowmen of the Last Hollow'), B('mage', 'star', 240, 'Drakekin', '240 · fire', 'Flamewarden Riasa Tem, Drakekin Pyromancers', { n: 1 })],
      res2: [P('Elysia Nocturne', 'Elysia Nocturne, Pillar, Minister of the Void Watch: she watches this field, and our own side, for the Void'), B('mage', 'eye', 0, 'Grey Rite Vigil Cell', 'watches our own side', 'Eliska Hrubá, the Grey Rite Vigil Cell · Elysia Nocturne and Seraphine Mire', { n: 1 }), V('spec', 600, 'Requiem Wardens', '600', 'Nahla Veyd, the Requiem Wardens (heavy shock cavalry, Mercy Doctrine)', { w: 90 }), B('spec', 'gun', 75, 'Longmark', '75 rifles', 'Taran Kestervale, Milena Orzhek and Esko Ironstep, the Longmark (Ironlock Longrifles)', { n: 3 }), B('sup', 'xbow', 6, 'Skyhunter Lances', '6 launchers', 'Skyhunter Lance Battery with the Skymark Corps: only against a threat in the sky · triple authorization', { n: 2 }), B('spec', 'paw', 27, 'Aethran Colossi', '27 Fangwalkers', 'Commander Riva Trid, the Aethran Colossi', { n: 2 }), B('ally', 'sword', 1700, 'House Sanguinar', '1,700', 'Iskra Radovan (Ebon Shieldwall 800), Veselin Crnjak (Nightlance 450), Sorin Velisar (Duskbow 300), Mara Vukosava (Moonfang 150) · Princess Ilyana Sanguinar')],
    } },
    { title: 'THE THIRD + HOLY KNIGHTS · Haldor Rock', task: 'The wall that holds: nothing comes through.', fill: '#EDE5D5', rows: {
      air: [B('spec', 'wing', 12, 'Stormwatch Aerie', '12', 'Aerie-Captain Tobin Cress, Stormwatch Aerie, Skywarden Corps', { n: 2 })],
      front: [B('own', 'spear', 10400, 'Heavy Spearmen', '10,400', 'Colonel Ruairí Ó Dálaigh, 3rd Army Heavy Spearmen'), B('own', 'sword', 20000, 'Heavy Infantry', '20,000 (6,000 hold Eastlamp)', 'Colonel Kwabena Owusu, 3rd Army Heavy Infantry · Haldor Rock fights in this line'), B('own', 'spear', 7800, 'Pikemen', '7,800', 'Colonel Dariusz Kowalczyk, 3rd Army Pikemen'), B('spec', 'cross', 10000, 'Dawn Templars', '10,000', 'Ildikó Sárközi, Maksim Orlovets and Baraka Wekesa, Dawn Templars · Holy Knights: Brynhild Voss')],
      ranged: [B('own', 'xbow', 6500, 'Crossbowmen', '6,500', 'Colonel Stojan Radović, 3rd Army Crossbowmen', { rows: 1 }), B('own', 'bow', 5200, 'Ashbow Archers', '5,200', 'Captain Samira Haddad, Ashbow Archers', { rows: 1 }), B('spec', 'xbow', 600, 'Pyrelight', '600', 'Clara Vinter, Pyrelight Archers · Holy Knights')],
      guns: [B('mage', 'star', 120, 'Battlemages', 'the 3rd\'s own', 'Battle-Captain Mahsa Karimi, the Third\'s own Battlemage Company', { n: 3 }), B('sup', 'gun', 0, 'Stonethrow', 'Voidbane', 'Mouna Chafik and Ilona Szabados, Stonethrow batteries · Vera Holt', { n: 3 })],
      second: [B('spec', 'tower', 3600, 'Saintguard', '3,600', 'Knight-Captain Odran Vell, the Saintguard (heaviest plate in the order)'), B('spec', 'cross', 720, 'Relic Wardens', '720', 'Holy Knights, Relic Wardens · Brynhild Voss'), B('merc', 'spear', 900, 'Skyspear Valkyries', '900 · merc', 'Warqueen Lola Skyward, the Skyspear Valkyries, with Ingrid Skyward in field command and their champion Marika Goldspear')],
      wing: [V('own', 2880, 'Eastward Lances', '2,880', 'First Lance Inti Choque and Second Lance Phan Quoc Thanh, the Eastward Lances'), V('spec', 1440, 'Radiant Cavaliers', '1,440 · Sacred Charge', 'Knight-Captain Gaspard Levesque, Radiant Cavaliers'), V('own', 500, 'Recurve Company', '500', 'Captain Oyunchimeg, Recurve Company of the Third (horse archers)'), B('spec', 'paw', 88, 'Mammoth Corps', '88', 'Tusk-Master Deven Ashkari, Starhaven Mammoth Corps (Rashid\'s gift, 1048) · herd-leader Renu Khatri', { n: 4, men: 88 })],
      cmd: [B('cmd', 'banner', 96, 'Gerd + Guard 96', 'runs the army', 'Senior Colonel Gerd runs the army while Haldor is in the line · Brek Tane Elite Infantry Guard, Captain Wairimu Kagwe', { n: 3 }), B('cmd', 'cross', 0, 'Brynhild Voss', 'Holy Knights', 'Brynhild Voss, commander of the Holy Knights', { n: 1, men: 0 }), S('Ha-eun Seo', 'Ha-eun Seo, Rock\'s Five'), S('Csilla Baranyi', 'Csilla Baranyi, Rock\'s Five (tracker)'), S('Kavin Selvaraj', 'Kavin Selvaraj, Rock\'s Five (grenadier)'), S('Talon & Hex', 'Talon & Hex, mercenary duo'), S('Dante', 'Dante, Solo Legend: lames the front of the enemy')],
      res: [B('merc', 'sword', 12000, 'Broken Crown Company', '12,000 · merc', 'Captain-General Aldric Morne, the Broken Crown Company (mercenary, permanent retainer)'), B('merc', 'tower', 1250, 'Shields of Lumenfield', '1,100 + 150', 'Cova Drell, the Shields of Lumenfield (1,100), with Petra Allus and Petra\'s Ashen Vanguard (150)', { men: 1250 })],
      res2: [B('spec', 'hammer', 3000, 'Ironbreaker Mace Corps', '3,000', 'Ironbreaker Mace Corps'), B('spec', 'spear', 1100, 'Dawnsteel Order', '1,100', 'Blade-Marshal Koren Ashveil, the Dawnsteel Order (Glaives, Longblades, Dawnbows)'), B('spec', 'dagger', 960, 'Dusk Corps', '960', 'Nerys Ashborne, the Dusk Corps'), B('spec', 'paw', 750, 'Ironpack', '750 + 3,750 hounds', 'Kaida Ironbone, the Ironpack')],
    } },
    { title: 'THE FIFTH + SILVERHORN · Edda Rensh', task: 'The hedge and the guns: no horse closes on it.', fill: '#EFE8D0', rows: {
      air: [B('spec', 'wing', 12, 'Sunwatch Aerie', '12', 'Aerie-Captain Wulan Santoso, Sunwatch Aerie, Skywarden Corps', { n: 2 })],
      screen: [B('own', 'spear', 3000, 'Light Infantry', '3,000', 'Ysolde Stubblefield, Hessa Rookgrain and Wren Alderbar, 5th Army Light Infantry (Grass Skirmishers)'), B('ally', 'bow', 2500, 'Willowmere Rangers', '2,500', `Ranger-Captain Wrenna Willowmere, Willowmere Rangers · ${HS}`)],
      front: [B('own', 'spear', 4000, 'Spearmen', '4,000 · the hedge', 'Rosamund Gristmere, Dara Oatbridge, Adina Mielcu and Branik Beltstone, 5th Army Spearmen'), B('own', 'sword', 6000, 'Medium Infantry', '6,000', 'Kosei Aramaki, Jelka Furrowmere and Ngozi Nwankpa, 5th Army Medium Infantry'), B('own', 'sword', 2500, 'Heavy Infantry', '2,500', 'Hamid Rahmani, 5th Army Heavy Infantry'), B('ally', 'spear', 4000, 'Verdant Spearguard', '4,000', `Shieldmaiden Rosalind Thornfield, Verdant Spearguard · ${HS}`), B('ally', 'sword', 2500, 'Silverhorn Blades', '2,500', `Silverhorn Blades, with Gurn Bramblefist's Thornridge hammer-warband · ${HS}`)],
      ranged: [B('own', 'xbow', 3000, 'Pavise Crossbows', '3,000', 'Milosh Bregan, Bryn Shearvale and Emese Váradi, 5th Army Pavise Crossbowmen'), B('own', 'bow', 2000, 'Longbows', '2,000', 'Cerys Harveston and Tavren Larkswill, 5th Army Longbow Archers'), B('own', 'gun', 800, 'Thunderlock Gunners', '800', 'Captain Wojtek Kral, Thunderlock Gunners')],
      guns: [B('sup', 'gun', 0, 'Bombards ×12', 'Tessara Flint', 'Engineer-Artillerist Tessara Flint (Solo Legend), Bombard Battery (12), with Ilya Rakitin', { n: 4 }), B('sup', 'xbow', 0, 'Bolt Carts ×36', '', 'Skara Flintstrap, Javed Ansari and Zofia Mirecka, Bolt Carts', { n: 4 }), B('own', 'wheel', 0, 'Snare ×24', 'bolas, nets', 'Battery-Master Eero Lahti, the Snare Battery, with Saara Kivistö', { n: 3 }), B('mage', 'star', 240, 'Mages', '240 · the 5th\'s own', 'Captain Ugo Ferrante, 5th Army Mage Company (240)', { n: 1 }), B('ally', 'star', 1000, 'Sunspire Battlemages', '1,000 · Elowen Sunspire', `Court Mage Elowen Sunspire's Sunspire Battlemages · ${HS}`, { n: 2 })],
      wing: [V('own', 1500, 'Light Cavalry', '1,500', 'Narin Besim and Burak Demirci, 5th Army Light Cavalry (Outriders)'), V('own', 600, 'Heavy Lancers', '600 · finish, never chase', 'Lance-Captain Hyun-woo Baek, Heavy Lancers'), V('spec', 1875, 'Silver Swan South', '1,875', 'Liv Fjalstad, Nikolai Stenmark and Eirik Svalheim, Silver Swan South · Reva Stallforth'), B('spec', 'paw', 56, 'War Elephants', '56', 'Mahout-Captain Sanjeev Pillai, Starhaven War Elephant Corps', { n: 3, men: 56 })],
      cmd: [B('cmd', 'banner', 96, 'Edda + Dawnplate 96', 'deputy Fyodor Lazarev', 'Field Marshal Edda Rensh with her Dawnplate Guard (96) · Deputy Fyodor Lazarev', { n: 3 }), B('ally', 'crown', 0, 'Cassian Silverhorn', 'Silverhorn command', 'Lord-Marshal Cassian Silverhorn, who signed the alliance with his own hand', { n: 1 }), S('Signe Krogh', 'Signe Krogh, Solo Legend of the Fifth: curse detonator'), S('Ser Corwin', 'Ser Corwin Leonhart, Champion of the Verdant Crown'), S('Gurn Bramblefist', 'Gurn Bramblefist, War-Chief of the Thornridge hill-tribes')],
      res: [B('spec', 'spear', 15000, 'Ironveil Spear Corps', '15,000', 'Drel Voss, the Ironveil Spear Corps (Halberdiers with it) · Sovan Rathana\'s battalion among them')],
      res2: [B('merc', 'sword', 800, 'Stormwing Brotherhood', '800 + 120 griffins', 'Wing-Commander Tessa Skarne, the Stormwing Brotherhood (mercenary)')],
    } },
    { title: 'KARATH (ally)', task: 'Samir al-Dusk: the desert horse swings wide.', fill: '#F3E6CF', rows: {
      front: [B('ally', 'sword', 5200, 'Desert Sword & Shield', '5,200', `Ihsan al-Qadiri, Desert Sword & Shield Infantry · ${KS}`)],
      ranged: [B('ally', 'bow', 5200, 'Desert Archers', '5,200', `Nadim al-Barqi, Desert Archers · ${KS}`)],
      second: [B('ally', 'tower', 50, 'Karath Mammoths', '50 · archer towers', `Salma al-Mazri, Karath Mammoths · ${KS}`, { n: 4, men: 50 })],
      wing: [V('ally', 2500, 'Desert Cavalry', '2,500', `Zaki al-Mutairi, Desert Cavalry · ${KS}`), V('ally', 1250, 'Camelknights', '1,250', `Hind al-Zahiri, Fighting Camelknights · ${KS}`)],
      cmd: [B('ally', 'crown', 48, 'Samir + Guard 48', 'Karath command', 'Commander Samir al-Dusk with his Command Guard (48)', { n: 1 }), S('Zafir', 'Zafir, Crown Prince of Karath, Sand Golem Conduit')],
    } },
    { title: 'SABLE CONCLAVE (ally)', task: 'The dead hold the outer flank; they cannot rout.', fill: '#E6E0EA', rows: {
      front: [B('ally', 'sword', 10000, 'Skeleton Infantry', '10,000', `Corvane, Skeleton Infantry: the absorbing wave · ${SC}`)],
      second: [B('ally', 'wheel', 460, 'Bone Chariots', '460', `Sable Bone Chariots: Sorvane's hammer, through the gaps · ${SC}`)],
      wing: [V('ally', 2300, 'Revenant Knights', '2,300', `Sir Obinna Greyne, field voice of the Revenant Knights · ${SC}`)],
      cmd: [B('ally', 'skull', 230, 'Sorvane + Undead Guard', '230', 'Arch-Necromancer Sorvane Nullis with his Undead Guard (230)', { n: 1 })],
    } },
  ];

  // Pillars and Solo Legends stand where they fight, beside their own unit, not in one command row
  const MOVE = {
    'Shrinkhal': ['front', 'Vanari Warriors'], 'Aranyak': ['front', 'Shrinkhal'], 'Sarang': ['screen', 'Vanari TreeRunners'],
    'Vurd Shatterknee': ['second', 'Half-Orc Barbarians'], 'Kraag Half-Ear': ['front', 'Redspire Clan'],
    'Osveth Edravane': ['ranged', 'Rimeguard Axe-Bows'], 'Vesna Kallio': ['guns', 'Ice-Mages'],
    'Korrun Ashvein': ['front', 'Highcairn Oathguard'], 'Edrithal Ulnovar': ['ranged', 'Quarrelers'], 'Gram Stons': ['second', 'Longbeards'],
    'Roland Ashguard': ['front', 'Ironmere Veterans'],
    'Thorin Blackroot': ['res2', 'Thorin + RootFang'], 'Lyss Anven': ['ranged', 'Archers'], 'Iskar Valanthe': ['air', 'Veilwatch Aerie'],
    'Kael Varric': ['front', 'The Ironwall'], 'Garek Tyrant': ['front', 'The Ironwall'], 'Lyria Valen': ['screen', 'Moonveil Wardens'], 'Velkan Drake': ['guns', 'Arcane Artillery'],
    'Aurelia Vex': ['air', 'Stormriders'], 'Barek Kade': ['second', 'Warbreakers'], 'Torak': ['second', 'Grundhammer + Ironhold'],
    'Mirova': ['screen', 'Null Blades'],
    'Ha-eun Seo': ['second', 'Relic Wardens'], 'Csilla Baranyi': ['second', 'Ha-eun Seo'], 'Kavin Selvaraj': ['second', 'Csilla Baranyi'],
    'Talon & Hex': ['second', 'Skyspear Valkyries'], 'Dante': ['ranged', 'Pyrelight'],
    'Signe Krogh': ['ranged', 'Thunderlock Gunners'], 'Ser Corwin': ['front', 'Verdant Spearguard'], 'Gurn Bramblefist': ['front', 'Silverhorn Blades'],
    'Zafir': ['second', 'Karath Mammoths'],
  };
  for (const s of sectors) for (const it of [...(s.rows.cmd || [])]) {
    const m = MOVE[it.name]; if (!m) continue;
    const row = (s.rows[m[0]] ||= []), at = row.findIndex(x => x.name === m[1]);
    s.rows.cmd.splice(s.rows.cmd.indexOf(it), 1); row.splice(at < 0 ? row.length : at + 1, 0, it);
  }
  // Solo Legends, bodyguards and mercenaries that only lived in tooltips or were missing: each beside its own unit
  const EXTRA = [
    ['THE CENTRE', 'screen', 'Lyria Valen', S('Kiyu Otari', 'Kiyu Otari, Solo Legend, Lyria Valen\'s bodyguard')],
    ['THE CENTRE', 'screen', 'Kiyu Otari', S('Vael Noss', 'Vael "Nightwind" Noss, Tier 3 Starshot (Dawnscope Corps): shoots officers from beyond the line')],
    ['THE CENTRE', 'air', 'Aurelia Vex', S('Tharos Avarakai', 'Tharos Avarakai, the Black Tempest: aerial boarder and mage-hunter, rides with the Stormriders')],
    ['THE CENTRE', 'second', 'Torak', S('Vorn Ashcaller', 'Vorn Ashcaller, S-Rank adventurer, Void Breaker contractor: goes where Torak goes')],
    ['THE SECOND', 'res2', 'Thorin Blackroot', S('Sylvaine Duskroot', 'Sylvaine Duskroot, Solo Legend, Thorin Blackroot\'s bodyguard')],
    ['THE SECOND', 'res2', 'Sylvaine Duskroot', B('merc', 'eye', 620, 'Greywood Wardens', '620 · merc', 'Warden-Prime Sela Ashbark, the Greywood Wardens (mercenary): monster suppression, Void-touched containment · with the Primal Vanguard')],
    ['THE HAMMER', 'cmd', 'Elyndra Valeheart', S('Bramm Calder', 'Bramm Calder, Solo Legend, Royal Overwatch Marksman: watches over the King')],
    ['THE HAMMER', 'res', 'Bob Vale', S('Rhoswen Halloway', 'Rhoswen Halloway, Solo Legend, Bob Vale\'s bodyguard')],
    ['THE HAMMER', 'second', 'Bjorr Runebane', S('Aruksha', 'Aruksha, the First Fang: spear sage and primordial-monster hunter, sent at whatever the enemy brings that is too big for a line')],
    ['THE THIRD', 'second', 'Skyspear Valkyries', S('Marika Goldspear', 'Marika Goldspear, champion of the Skyspear Valkyries: answers every single-combat challenge')],
    ['THE THIRD', 'res2', 'Dawnsteel Order', S('Yami Holloway', 'Yami Holloway, Twice-Dead, Solo Legend: death-threshold operative, goes in with the Dawnsteel Order')],
    ['THE SECOND', 'second', 'Ashrunners', K('"Twice-Burned" Gareth', '"Twice-Burned" Gareth, the Ashrunners: survived two collapses in one week, first through the wall on the third')],
    ['THE SECOND', 'front', 'Coldmarch Ironline', K('Maren Coldhand', 'Maren Coldhand, Coldmarch Ironline: cold-march veteran, four exposures the medics called fatal')],
    ['THE SECOND', 'res2', 'Thorin + RootFang', K('Fenrik', 'Fenrik, dire wolf of the RootFang: lost his handler Garruk and follows Thorin Blackroot, unasked')],
    ['THE CENTRE', 'guns', 'Forgepact Battery', K('Orvin Slate', 'Orvin Slate, Scorpio Field Batteries: works out bolt trajectories in his head, no instruments; the Scorpios ride with the first-line regiments')],
    ['THE FIFTH', 'res', 'Ironveil Spear Corps', K('Tenn "Wallpost" Ferryn', 'Tenn "Wallpost" Ferryn, Ironveil Spear Corps: eleven years in the same place in the third rank')],
    ['THE HAMMER', 'res', 'Rhegar Thorne', B('spec', 'eye', 1500, 'Reedwalkers', '1,500 · off the roster', 'Reed-Captain Laleh Sadeghi, the Reedwalkers: Rhegar Thorne\'s own wetland reserve, never on the published order of battle; sent where the ground is wet')],
    ['THE HAMMER', 'res', 'Reedwalkers', K('Koa Ashcord', 'Koa Ashcord, the Reedwalkers: half-elf wetland navigator, not promoted; finds the way by smell and the water underfoot')],
    ['THE FIFTH', 'guns', 'Bombards ×12', S('Tessara Flint', 'Tessara Flint, Solo Legend, Engineer-Artillerist of the Fifth: lays the bombards herself')],
  ];
  // Known Names who command their unit: print the name under it rather than a second marker
  const UNDER = { 'Stonemark Bulwark': 'Brak Graymaw', 'Revenant Knights': 'Sir Obinna Greyne', 'Woodborn Guardians': 'Root-Watcher Sylen', 'Willowmere Rangers': 'Wrenna Willowmere', 'Verdant Spearguard': 'Rosalind Thornfield' };
  for (const it of sectors.flatMap(x => Object.values(x.rows).flat())) { if (UNDER[it.name]) it.sub = `${it.sub} · ${UNDER[it.name]}`; }
  for (const [sec, row, after, it] of EXTRA) { const s = sectors.find(x => x.title.startsWith(sec)), list = (s.rows[row] ||= []), at = list.findIndex(x => x.name === after); list.splice(at < 0 ? list.length : at + 1, 0, it); }
  // each ally its own colour
  const KEY = { 'VANARI': 'a_vanari', 'ELDERWOOD': 'a_elder', 'HIGHLAND': 'a_highland', 'FROSTSPIRE': 'a_frost', 'STONEMARK': 'a_stone', 'IRONMERE': 'a_iron', 'KARATH': 'a_karath', 'SABLE': 'a_sable' };
  for (const s of sectors) { const k = Object.entries(KEY).find(([t]) => s.title.startsWith(t)); for (const it of Object.values(s.rows).flat()) if (it.k === 'ally') it.k = k ? k[1] : /Silverhorn/.test(it.who) ? 'a_silver' : /Sanguinar/.test(it.who) ? 'a_sangui' : /Varathos/.test(it.who) ? 'a_vara' : /Bearkin/.test(it.who) ? 'a_bear' : 'ally'; }
  if (mixed) sectors = remix(sectors);
  // ---- pack: each row of each sector left to right, sectors side by side
  const X0 = 20, items = [], pre = [], guns = [], posts = [];
  let x = X0;
  const bounds = [];
  for (const s of sectors) {
    const widths = Object.fromEntries(Object.entries(s.rows).map(([r, its]) => [r, its.reduce((a, it) => a + slot(it), 0)]));
    const sw = Math.max(...Object.values(widths)) + 16;
    bounds.push([x, sw, s]);
    for (const [r, its] of Object.entries(s.rows)) {
      let cx = x + (sw - widths[r]) / 2;
      for (const it of its) {
        const sl = slot(it), mid = cx + sl / 2, y = Y[r] + (r === 'cmd' && its.indexOf(it) % 2 ? 20 : 0);
        if (it.t === 'b') { items.push({ raw: block({ ...it, x: Math.round(mid - it.w / 2), y }) }); if (r === 'guns') guns.push(mid); }
        else if (it.t === 'v') items.push({ raw: wedge({ ...it, cx: Math.round(mid), y }) });
        else if (it.t === 's') items.push({ raw: solo(Math.round(mid), y + 12, it.name, it.who, it.kn) });
        else if (it.t === 'p') items.push({ raw: pillar(Math.round(mid), y + 12, it.name, it.who) });
        else if (it.t === 'k') { const rows = Math.ceil(it.count / it.cols); items.push({ raw: tanks(Math.round(mid - it.w / 2), y, it.cols, rows, it.who, it.name, it.sub, true, it.count) }); }
        if (r === 'cmd' && it.t === 'b' && ['cmd', 'ally', 'wall'].includes(it.k) || it.name === 'Rhegar Thorne') posts.push([it.name, Math.round(mid), y]);
        it.x = mid; cx += sl;
      }
    }
    x += sw + 10;
  }
  const W = Math.round(x + 140);
  const men = sectors.flatMap(s => Object.values(s.rows).flat()).reduce((a, it) => a + (it.men || 0), 0);
  const hammer = bounds.find(b => b[2].title.startsWith('THE HAMMER')), bx = Math.round(hammer[0] + hammer[1] / 2);
  pre.push('<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>');
  for (const [bx0, sw, s] of bounds) pre.push(zone(bx0, sw, s.fill, s.title, s.task, 84, 1080));
  if (mixed) { const [, rx, ry] = posts.find(p => p[0] === 'Rhegar Thorne'); pre.push(text(rx, ry + 64, 'SINGLE COMMAND', { size: 10, bold: true, fill: '#6B5208' })); }
  pre.push(text(bx, 98, '✕ breach point', { size: 11, bold: true, fill: '#8C2F2F' }));
  // guns in range of the breach fire on it; guns out on the wings fire on what faces them
  for (const gx of guns) if (Math.abs(gx - bx) < 1700) pre.push(`<line x1="${Math.round(gx)}" y1="${Y.guns}" x2="${bx}" y2="96" stroke="#A32D2D" stroke-width="1" stroke-opacity="0.3" stroke-dasharray="3 5"/>`);
  const left = bounds[0], right = bounds[bounds.length - 1];
  pre.push(arrow(`M${bx} 590 L${bx} 340`, '#0F6E56')); // the hammer follows the first tank wave into the breach
  pre.push(arrow(`M${left[0] + 40} 700 Q${left[0] - 10} 400 ${left[0] + 60} 112`, '#993C1D'));
  pre.push(arrow(`M${right[0] + right[1] + 20} 700 Q${right[0] + right[1] + 80} 400 ${right[0] + right[1] + 20} 112`, '#993C1D'));
  const CAMP = ('FORTIFIED CAMP · every army\'s aid posts side by side, the Iron Road railhead, wagons, remounts, the parked siege train; each army and each ally keeps its own healers');
  // camp contents, packed in one row
  const campRow = [
    P('Seraphine Mire', 'Seraphine Mire, Pillar of the Eleven, Minister of Healing and Purification: she runs the Ashen Guard from the aid posts'),
    S('Orsik', 'Orsik, the wall behind the Saintess: Seraphine Mire\'s personal guard'),
    B('heal', 'cross', 0, 'Ashen Guard', '5,000 healers · Seraphine Mire', 'Pillar Seraphine Mire, the Ashen Guard (5,000 combat healers), with Orsik, her guard · Healer-Captain Fatou Diallo · Battle Wardens: Lena Crest', { n: 6 }),
    B('heal', 'horse', 0, 'Mercy Riders', 'the three-minute promise', 'Mercy Riders (Ashen Guard): reach any fallen soldier on a held field within three minutes', { n: 4 }),
    B('heal', 'cross', 0, 'Apothecary Corps', '+ Prof. Sonku, Folarin Adeyemi', 'Apothecary Corps: Isolde Cren · Prof. Sonku and Folarin Adeyemi (Rock\'s Five) work here', { n: 4 }),
    B('heal', 'cross', 0, 'Hearthveil Healers', '240', 'Healer-Captain Losana Tuilagi, Hearthveil Field Healers (Vaelmark)', { n: 2 }),
    B('ally', 'banner', 0, 'Allied aid posts', 'every ally\'s own', 'The allies\' own healers and wagons, beside ours: Stonemark, Frostspire, Ironmere, Karath, the Elderwood, Silverhorn, the Coalition and the Vanari (the Sable Conclave needs none)', { n: 4 }),
    B('sup', 'eye', 0, 'Crystal Relay', 'Bob Vale + Rhoswen', 'Projection Crystal Relay and Thread-Runners (Resonance Corps) · Pillar Bob Vale with Rhoswen Halloway, his bodyguard', { n: 3 }),
    B('sup', 'hammer', 0, 'Iron Road railhead', 'Senn Aldric', 'Iron Road Corps: one supply column per army · Senn Aldric', { n: 5 }),
    B('sup', 'hammer', 0, 'Engineers', 'Brennick · Oreheart', 'Shield Wall Engineers (Commander Calla Brennick) and Stonemark\'s Mountain Engineers (Captain Ista Oreheart): they dug the camp', { n: 4 }),
    B('sup', 'tower', 0, 'Siege train (parked)', 'only for a siege', 'The siege train, parked: trebuchets, onagers, towers, rams', { n: 4 }),
    B('sup', 'hammer', 1000, 'Groundbreaker', '1,000 · sappers', 'Tunnel-Captain Veld Ashe, Groundbreaker (800 combat sappers, 200 siege engineers): with the siege train, for the next wall'),
    K('Tunnel-Voice Rusk', 'Tunnel-Voice Rusk, Groundbreaker: taps the tunnel wall twice and tells you what is on the other side'),
    B('own', 'sword', 600, 'Ember Company', '600 · camp guard', 'Ember-Captain Sadia Siddiqui, the Ember Company (Rhegar\'s own): guard the camp and the King\'s road'),
    B('merc', 'tower', 140, 'The Unbroken Line', '140 · on trial', 'Commander Elina, the Unbroken Line (on the Grand Marshal\'s review): guard the railhead', { n: 1 }),
  ];
  const cw = campRow.reduce((a, it) => a + slot(it), 0) + 80, cx0 = Math.round(bx - cw / 2);
  let cx = cx0 + 40;
  for (const it of campRow) { const sl = slot(it); if (it.t === 'p' || it.t === 's') { items.push({ raw: (it.t === 'p' ? pillar : solo)(Math.round(cx + sl / 2), 1168, it.name, it.who, it.kn) }); cx += sl; continue; } items.push({ raw: block({ ...it, x: Math.round(cx + (sl - it.w) / 2), y: 1150 }) }); cx += sl; }
  pre.push(camp(cx0, 1110, cw, 200, CAMP));
  const campMen = campRow.reduce((a, it) => a + (it.men || 0), 0);
  return {
    file: mixed ? 'starhaven-battlemap-9b-grand-battle-line-mixed.svg' : 'starhaven-battlemap-9-grand-battle-line.svg',
    bg: '#F4F0E2',
    title: mixed ? 'Formation 9b — The Grand Battle Line, mixed (general): the same armies dealt along the line by role' : 'Formation 9 — The Grand Battle Line (general): every field army, the corps and the allies on one field',
    sub: `Grand Marshal Rhegar Thorne commands from the reserve · Kael Varric holds the centre · Rayden Cale keeps the hammer for the breach · ${mixed ? 'one command: Rhegar commands the whole line, and every marshal and allied commander passes his orders to their own blocks · Starhaven and allied blocks alternate along the line; all the horse rides on the two wings' : 'northern allies on the left, southern and desert allies on the right, each by its own border'} · about ${Math.round((men + campMen) / 1000)},000 on the field, a third of them held back in the reserve rows`,
    W, H: 1420,
    enemy: '▲  ENEMY LINE  ▲',
    oval: '1 oval ≈ 500 men (two companies)',
    lines: [[110, 'AIR'], [190, 'SCREEN'], [272, 'FIRST LINE'], [370, 'RANGED'], [448, 'GUNS'], [538, 'SECOND LINE'], [655, 'WINGS · HAMMER'], [790, 'COMMAND · LEGENDS'], [895, 'RESERVE'], [995, 'DEEP RESERVE'], [1200, 'CAMP']],
    pre, post: [], items,
    legend: [['own', 'field armies'], ['wall', 'Ironwall (Kael)'], ['spec', 'corps and special units'], ['merc', 'mercenary'], ['solo', 'Solo Legend'], ['known', 'Known Name'], ['mage', 'mages'], ['heal', 'healers'], ['sup', 'support, guns'], ['cmd', 'command, Pillars'], ['a_vanari', 'Vanari'], ['a_elder', 'Elderwood'], ['a_highland', 'Highland Coalition'], ['a_frost', 'Frostspire'], ['a_stone', 'Stonemark'], ['a_iron', 'Ironmere'], ['a_karath', 'Karath'], ['a_silver', 'Silverhorn'], ['a_sangui', 'House Sanguinar'], ['a_vara', 'Varathos'], ['a_bear', 'Bearkin'], ['a_sable', 'Sable Conclave'], ['ally', 'allies (dashed)']],
    foot: mixed ? [
      'Hover a gold marker for the officer; the units, numbers and officers are the same as on Formation 9. Here the blocks are dealt along the line by role, one nation after another, so Starhaven and allied blocks alternate: no ally holds a stretch alone, and if one breaks, its neighbours on both sides are someone else.',
      'Every block is still one unit of one nation with its own officer. Infantry fill the two mixed centres beside the Ironwall, every army\'s horse rides on the two wings (the Dawnlancers together on the left with Clea Halvorsen), the guns and engines are spread along the whole line, wings included, and each army\'s commander stands in the stretch that holds most of its troops. Rhegar commands the whole field; nobody else commands a stretch. The cost: more messengers, more signals, more languages, so the Undying Colors lanterns and the Crystal Relay carry his orders.',
      'The Iron Tide\'s main body splits in three: 20 tanks stay with Cain in the hammer and 20 stand behind each mixed centre. The 4th stays together behind the centre as the line\'s reserve, and the Primal Vanguard waits as one body with Thorin. The rest of the hammer, the camp and everything left off the field are as on Formation 9.',
    ] : [
      'Hover a gold marker for the officer; Starhaven officers are the same as on Formations 1–8. Every unit stands where its own army map put it. Two reserve rows: each army keeps its own, and Rhegar\'s direct reserve, the 4th, the Gauntlet Army, the Primal Vanguard, the Broken Crown and the Ironveil corps wait behind the hammer.',
      'Allies send what can reach the field: Stonemark and the Vanari and the Coalition all they brought; Ironmere landed part of its army by sea; the Elderwood sent Vessari Veydrith\'s field host (the Grove Wardens stay in the trees, where their magic works); Karath its alliance contingent. Not here: Eldridge (across the southern sea), the Golden Coast, the sea allies (Thalassian League, Coral Archipelago, Mirren, Kethravai) and Sea Command, which hold the coasts.',
      'All eleven Pillars are on this field (gold crowns), and every Starhaven Solo Legend and mercenary company except the Blackshore Corsairs (at sea) and the Last Fare (Saddlestone\'s families). Every fort keeps its garrison, the Void watch at Lumenfield is held by its own wardens while Elysia watches this field, and 180 of the Iron Tide\'s 280 tanks stay on the other fronts. Guns near the centre fire on the breach point; guns out on the wings fire on what faces them.',
    ],
  };
}

// 9b: deal every row's blocks along the line by role, taking one nation's block after another's.
function remix(S) {
  const H = S.find(s => s.title.startsWith('THE HAMMER')), others = S.filter(s => s !== H);
  const Z = {
    LW: { title: 'LEFT WING · horse of every army', task: 'All the cavalry, nation beside nation; they ride wide together.', fill: '#ECE6D6', rows: {} },
    LC: { title: 'LEFT CENTRE · mixed line', task: 'Starhaven blocks between allied blocks: no ally holds a stretch alone.', fill: '#EFE6D2', rows: {} },
    C: { title: 'THE CENTRE · Kael Varric', task: 'The Ironwall, more mixed blocks and the guns: the anvil never gives ground.', fill: '#E7E3D6', rows: {} },
    RC: { title: 'RIGHT CENTRE · mixed line', task: 'Starhaven blocks between allied blocks: no ally holds a stretch alone.', fill: '#EFE6D2', rows: {} },
    RW: { title: 'RIGHT WING · horse of every army', task: 'All the cavalry, nation beside nation; they ride wide together.', fill: '#ECE6D6', rows: {} },
  };
  const byRow = {};
  for (const s of others) for (const [r, its] of Object.entries(s.rows)) for (const it of its) (byRow[r] ||= []).push([s.title, it]);
  // one block from each nation in turn
  const mix = list => { const g = new Map(); for (const e of list) (g.get(e[0]) || g.set(e[0], []).get(e[0])).push(e); const out = []; while (out.length < list.length) for (const a of g.values()) if (a.length) out.push(a.shift()); return out; };
  const home = new Map(); // nation -> zone -> men, to seat each commander
  const add = (z, r, [n, it]) => { (Z[z].rows[r] ||= []).push(it, ...(it.fol || [])); const m = home.get(n) || new Map(); m.set(z, (m.get(z) || 0) + (it.men || 0)); home.set(n, m); };
  // a Pillar, legend or Known Name placed beside a unit moves with that unit
  const tag = it => it.t === 's' || it.t === 'p';
  for (const r in byRow) if (r !== 'cmd') byRow[r] = byRow[r].filter((e, i, a) => { if (!tag(e[1])) return true; let j = i - 1; while (j >= 0 && tag(a[j][1]) && a[j][0] === e[0]) j--; if (j < 0 || a[j][0] !== e[0]) return true; (a[j][1].fol ||= []).push(e[1]); return false; });
  const pillars = [];
  for (const r in byRow) if (r !== 'cmd') { pillars.push(...byRow[r].filter(([, it]) => it.t === 'p').map(e => [r, e])); byRow[r] = byRow[r].filter(([, it]) => it.t !== 'p'); }
  const deal = (r, zones, list = byRow[r] || []) => mix(list).forEach((e, i) => add(zones[i % zones.length], r, e));
  const front = byRow.front || [], wall = front.filter(([, it]) => it.name === 'The Ironwall');
  wall.forEach(e => add('C', 'front', e));
  deal('front', ['LC', 'C', 'RC'], front.filter(e => !wall.includes(e)));
  // kept together by doctrine: the Dawnlancers ride as one (Point and Wings first, Depth behind), each Silver Swan on its own side,
  // the 4th is the line's reserve behind the centre with Veyra Tal, the Primal Vanguard waits as one body with Thorin
  const PIN = [[it => /^(Point|Wings) · /.test(it.name) || it.name === 'Silver Swan North', 'LW', 'wing'], [it => it.name.startsWith('Depth · '), 'LW', 'res'], [it => it.name === 'Silver Swan South', 'RW', 'wing'],
    [it => /^(4th · |Veyra Tal)/.test(it.name), 'C', 'res'], [it => /Thorin Blackroot|Primal Vanguard/.test(it.who || ''), 'C', 'res2']];
  for (const r in byRow) if (r !== 'cmd') byRow[r] = byRow[r].filter(e => { const p = PIN.find(([f]) => f(e[1])); if (!p) return true; add(p[1], p[2], e); return false; });
  for (const r of ['screen', 'ranged', 'res', 'res2']) deal(r, ['LC', 'C', 'RC']);
  // guns, engines and batteries spread along the whole line, wings included; mages stay with the infantry
  const isGun = ([, it]) => ['gun', 'xbow', 'wheel'].includes(it.icon);
  deal('guns', ['LW', 'LC', 'C', 'RC', 'RW'], (byRow.guns || []).filter(isGun));
  deal('guns', ['LC', 'C', 'RC'], (byRow.guns || []).filter(e => !isGun(e)));
  deal('second', ['LC', 'RC']);
  // first echelon: each rider block goes to the lighter wing, so the pinned Dawnlancers don't tip the balance
  const horse = z => [...(Z[z].rows.wing || []), ...(Z[z].rows.res || [])].reduce((a, it) => a + (it.men || 0), 0);
  for (const e of mix(byRow.wing || [])) add(horse('LW') <= horse('RW') ? 'LW' : 'RW', 'wing', e);
  for (const z of ['LW', 'RW']) { const w = Z[z].rows.wing; Z[z].rows.res = [...(Z[z].rows.res || []), ...w.splice(Math.ceil(w.length / 2))]; } // second echelon rides behind
  deal('air', ['LW', 'LC', 'C', 'RC', 'RW']);
  // the Iron Tide main body splits in three: one third stays with Cain in the hammer, one behind each mixed centre
  const mb = H.rows.second.find(it => it.name === 'Iron Tide, main body');
  Object.assign(mb, { count: 20, cols: 10, w: 147, sub: '20 of 60 tanks + Cain on Mournfang', who: 'Iron Tide main body, the hammer\'s third (20 tanks, Cain Drakhar on Mournfang); 20 more behind each mixed centre, and 180 hold Ironpass and the other fronts' });
  for (const [z, side] of [['LC', 'left'], ['RC', 'right']]) { const row = Z[z].rows.second; row.splice(Math.floor(row.length / 2), 0, { t: 'k', count: 20, cols: 10, w: 147, name: 'Iron Tide, main body', sub: `20 of 60 tanks · ${side} third`, who: `Iron Tide main body, ${side} third (20 tanks): breaks whatever holds in front of the ${side} centre · Iron Legion: Cain Drakhar, Iron-Marshal Bane Crux`, men: 0 }); }
  for (const [r, [n, it]] of pillars) { const m = home.get(n); const z = m ? [...m].sort((a, b) => b[1] - a[1])[0][0] : 'C'; (Z[z].rows[r] ||= []).unshift(it); }
  deal('cmd', ['LW', 'LC', 'C', 'RC', 'RW'], (byRow.cmd || []).filter(([, it]) => it.t === 's')); // Solo Legends go where the fighting is
  for (const [n, it] of (byRow.cmd || []).filter(([, it]) => it.t !== 's')) { if (it.t === 'b') it.who += ' · under Rhegar Thorne\'s single command: takes his orders and passes them to this army\'s blocks along the line'; const m = home.get(n); const z = it.name.startsWith('Clea Halvorsen') ? 'LW' /* forward with the Dawnlancers, by doctrine */ : m ? [...m].sort((a, b) => b[1] - a[1])[0][0] : 'C'; (Z[z].rows.cmd ||= []).push(it); }
  return [Z.LW, Z.LC, Z.C, H, Z.RC, Z.RW];
}
const f9 = grandLine(false), f9b = grandLine(true);

// ---- Formation 10: Take Back the Outer Ring (arc map), Ironpass, early spring 1061, about noon ----
// Top-down plan of the outer ring: the first wall at the top (Void Front beyond), the second-ring wall and gate at the bottom.
G.shield = '<path d="M8 1.5 L14 4 V8 Q14 13 8 15 Q2 13 2 8 V4 Z" stroke-width="1.5"/>';
C.foe = ['#C7C7CB', '#17171B', '#0E0E10']; // Nullborn: charcoal, so it can't be mistaken for the mages' violet
C.gar = ['#E3E9EF', '#3F5A73', '#2A3F52']; // Ironpass garrison (dashed)
const R = (x, y, w, h, fill, stroke, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" ${extra}/>`;
// A stone wall band with round towers and a gate gap.
function ringWall(y, label, gateX, towers) {
  const out = [R(20, y, 2380, 22, '#C9C0AA', '#6B6252', 'stroke-width="2"'), R(gateX - 22, y - 2, 44, 26, '#EFE8D6', 'none')];
  for (const tx of towers) out.push(`<circle cx="${tx}" cy="${y + 11}" r="15" fill="#D6CCB0" stroke="#6B6252" stroke-width="2"/>`);
  out.push(text(30, y - 6, label, { size: 11, bold: true, anchor: 'start', fill: '#4A4335' }));
  return out.join('');
}
// One person: a disc with a label. k = colour key, g = glyph, up = label above.
const mark = (cx, cy, name, who, k, g, up) => tip(who, `<circle cx="${cx}" cy="${cy}" r="10" fill="${C[k][0]}" stroke="${C[k][1]}" stroke-width="1.6"/>${glyph(g, cx, cy, C[k][1], 0.75)}`) + text(cx, up ? cy - 15 : cy + 22, name, { size: 10.5, bold: true, fill: C[k][2] });
const foe = (b) => ({ k: 'foe', cap: false, rows: 1, ...b });
const titan = (cx, cy) => tip('The third Void Titan: forty feet of black bone and Void-flesh with a grown collar of black bone round its neck. It held the first wall all winter and came off it into the drill yard at noon. Seydou\'s first bolt cracked the collar on the left; Cain put two Oblivion shots through the crack; Gulnaz cut the cord on Cain\'s count; Kael\'s Gravetide Counter and Thabo Molefe\'s shot took the head.',
  `<circle cx="${cx}" cy="${cy}" r="44" fill="${C.foe[0]}" stroke="${C.foe[1]}" stroke-width="3"/><circle cx="${cx}" cy="${cy - 30}" r="15" fill="#A4A4AA" stroke="${C.foe[1]}" stroke-width="2"/><path d="M${cx - 14} ${cy - 22} h28" stroke="#2E1A3A" stroke-width="4"/>`)
  + text(cx, cy + 60, 'THE THIRD VOID TITAN', { size: 11, bold: true, fill: C.foe[2] }) + text(cx, cy + 73, 'off the first wall at noon · killed', { size: 10, fill: '#555' });
// The Titanbreaker crews: one Wrought each (square), drawn round the Titan.
const crew = (x, y, n) => piece(x, y, 'spec', 'shield', `Titanbreaker crew ${n} round its Wrought (6–10 soldiers: lances, anchors, line, cut, guns) · the Wrought move on Cain Drakhar's word or Rhegar Thorne's through the proxy anchor · Rosa Huaman, the crews' medic, dragged a crewman out from under a Wrought's feet`);

// The Wall Guard on the whole second-ring wall: dashed sections between the towers, one oval ≈ a section of guards.
const wallGuard = (segs, y = 795, who = 'Ironpass Wall Guard under Brunna Coldiron, on every section of the second-ring wall and its towers all day (Ruslan Brightmoor is one of their sergeants)') => tip(who, segs.map(([a, b]) => `<rect x="${a}" y="${y}" width="${b - a}" height="12" rx="2" fill="${C.gar[0]}" stroke="${C.gar[1]}" stroke-width="1.2" stroke-dasharray="4 2"/>` + Array.from({ length: Math.floor((b - a - 6) / 22) }, (_, k) => `<ellipse cx="${a + 14 + k * 22}" cy="${y + 6}" rx="7" ry="3" fill="none" stroke="${C.gar[1]}" stroke-width="0.9"/>`).join('')).join(''));
// Nullborn on the first wall: the same dashed sections, in Nullborn colours.
const foeWall = (segs, y, who) => tip(who, segs.map(([a, b]) => `<rect x="${a}" y="${y}" width="${b - a}" height="12" rx="2" fill="${C.foe[0]}" stroke="${C.foe[1]}" stroke-width="1.2" stroke-dasharray="4 2"/>` + Array.from({ length: Math.floor((b - a - 6) / 22) }, (_, k) => `<ellipse cx="${a + 14 + k * 22}" cy="${y + 6}" rx="7" ry="3" fill="none" stroke="${C.foe[1]}" stroke-width="0.9"/>`).join('')).join(''));
// A Titan that came later in the day: dashed outline where it died.
const lateTitan = (cx, cy, r, who, l1, l2, lx, anchor = 'middle') => tip(who, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.foe[0]}" fill-opacity="0.6" stroke="${C.foe[1]}" stroke-width="2.4" stroke-dasharray="7 4"/><path d="M${cx - r * 0.5} ${cy - r * 0.5} L${cx + r * 0.5} ${cy + r * 0.5} M${cx + r * 0.5} ${cy - r * 0.5} L${cx - r * 0.5} ${cy + r * 0.5}" stroke="${C.foe[1]}" stroke-width="2"/>`) + text(lx[0], lx[1], l1, { size: 10.5, bold: true, fill: C.foe[2], anchor }) + text(lx[0], lx[1] + 13, l2, { size: 9.5, fill: '#555', anchor });
// Turn a block or wedge to face its enemy (deg clockwise; a block's front is its top edge, a wedge points up), keeping the name upright under it.
function face(b, deg, lab) {
  const r = deg * Math.PI / 180, wedgeish = !!b.wedge;
  const cx = wedgeish ? b.cx : b.x + b.w / 2, cy = b.y + b.h / 2;
  // a block's icon sits over its front edge; when the front turns down, push the name below it
  const iconDown = b.icon ? -Math.cos(r) * (b.h / 2 + 18) + 10 : 0;
  const ext = Math.max(Math.abs(b.w / 2 * Math.sin(r)) + Math.abs(b.h / 2 * Math.cos(r)) + 8, iconDown);
  const [lx, ly] = lab || [cx, cy + ext + 14];
  const ink = C[b.k][2];
  return { raw: `<g transform="rotate(${deg} ${cx} ${cy})">${draw({ ...b, name: '', sub: '' })}</g>` + (b.name ? text(lx, ly, b.name, { fill: ink, bold: true }) : '') + (b.sub ? text(lx, ly + 13, b.sub, { size: 10, fill: '#555' }) : '') };
}
const f10 = {
  file: 'starhaven-battlemap-10-take-back-the-outer-ring.svg',
  bg: '#F2EDE0',
  title: 'Formation 10 — Take Back the Outer Ring (arc map): Ironpass, early spring 1061, about noon',
  W: 2420, H: 1610,
  sub: 'Grand Marshal Rhegar Thorne commands from the gate tower · the Third Field Army (Haldor Rock, Gerd) through the breach · the First (Doran Ashe) up the barracks road · Kael, Cain and six Titanbreaker crews against the third Titan · the Ironpass garrison on the walls · Shrinkhal (Vanari) · the King watches and does not fight',
  enemy: '▲  THE VOID FRONT road: the Forward Post (still Nullborn, gate core broken two nights before) and Ashveil Hold beyond  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker></defs>',
    R(20, 84, 2380, 66, '#DDDCE0', 'none', 'opacity="0.8"'),
    text(30, 102, 'THE VOID FRONT', { size: 12, bold: true, anchor: 'start', fill: '#17171B' }),
    hill(2210, 118, 120, 26, ''),
    // the outer ring
    R(20, 182, 2380, 608, '#EFE8D6', 'none'),
    ringWall(160, 'FIRST WALL (the outer wall)', 1210, [220, 620, 1020, 1400, 1800, 2200]),
    // the drill yard
    R(1290, 200, 850, 440, '#E7DDC2', '#B8A57A', 'stroke-dasharray="6 4" rx="6"'),
    text(2130, 628, 'THE DRILL YARD · the only open ground in the ring', { size: 11, bold: true, anchor: 'end', fill: '#7A6A40' }),
    // the barracks road and the long barracks round it
    '<path d="M1185 790 L1010 650 L520 385 L240 225" fill="none" stroke="#DCCFB0" stroke-width="44" stroke-linecap="round"/>',
    text(515, 258, 'THE BARRACKS ROAD', { size: 11, bold: true, anchor: 'start', fill: '#7A6A40' }),
    ...[[460, 290, 120, 30], [610, 360, 120, 30], [380, 400, 110, 30]].map(([x, y, w, h]) => R(x, y, w, h, '#D9D1BE', '#8C8270', 'rx="2" transform="rotate(28 ' + (x + w / 2) + ' ' + (y + h / 2) + ')"')),
    text(416, 246, 'by the old stables', { size: 10, anchor: 'start', fill: '#7A6A40', bold: true }),
    // the flooded hole where the south barracks fell on the Night
    '<ellipse cx="660" cy="610" rx="150" ry="58" fill="#9DB4C4" stroke="#5F7F96" stroke-width="2"/>',
    text(575, 545, 'THE FLOODED HOLE: the south barracks fell here on the Night · waist-deep', { size: 10, bold: true, fill: '#3F6178' }),
    // the black wall the Nullborn grew across the gate-road, with Grigor's breach
    '<path d="M1040 750 L1175 750 M1250 750 L1400 750" stroke="#0E0E10" stroke-width="9" stroke-linecap="round"/>',
    ...[1080, 1320, 1370].map(x => tip('Void Siege Battery hit: the black wall folded in on itself here (three shots from the third ring)', `<path d="M${x - 8} 742 l16 16 M${x + 8} 742 l-16 16" stroke="#7A3E9D" stroke-width="2.4"/>`)),
    text(1420, 746, 'THE BLACK WALL (grown, not built), 100 yards out · Grigor\'s breach', { size: 10, bold: true, anchor: 'start', fill: '#17171B' }),
    // the second ring
    ringWall(790, 'SECOND-RING WALL', 1210, [220, 620, 1210, 1420, 1800, 2200]),
    R(20, 812, 2380, 366, '#EAE4D4', 'none'),
    R(1180, 812, 60, 200, '#DCCFB0', 'none'),
    text(1250, 975, 'the gate-road', { size: 10, bold: true, anchor: 'start', fill: '#7A6A40' }),
    text(30, 1148, 'THE SECOND RING · the courtyard where the speeches were given', { size: 11, bold: true, anchor: 'start', fill: '#4A4335' }),
    ringWall(1180, 'THIRD-RING WALL', 1210, [620, 1210, 1800]),
    R(20, 1202, 2380, 140, '#E4DDCB', 'none'),
    text(30, 1334, 'THE THIRD RING', { size: 11, bold: true, anchor: 'start', fill: '#4A4335' }),
    // the Fort Titan Battery: one long barrel laid along the second-ring wall
    tip('Siege-Captain Seydou Touré, the Fort Titan Battery (first battery, Cain Drakhar\'s design, finished from Cyrus Vexley\'s notes): a barrel the length of a barge on an iron cradle, pointed at the first wall where the third Titan stood. First shot ever: cracked the collar on the left, not through.', '<rect x="1650" y="820" width="190" height="14" rx="7" fill="#C9C0AA" stroke="#3F5A73" stroke-width="2"/><circle cx="1650" cy="827" r="11" fill="#E3E9EF" stroke="#3F5A73" stroke-width="2"/>') + text(1745, 852, 'Fort Titan Battery, right barrel (Seydou)', { size: 10.5, bold: true, fill: '#2A3F52' }),
    tip('The Fort Titan Battery\'s left barrel, at the other end of the second-ring wall, aimed at the barracks-road half of the first wall: waited all morning (the third Titan stood on the right), then cracked the fourth Titan\'s collar when it came over the wall by the old stables · Siege Crew, Seydou Touré', '<rect x="250" y="820" width="190" height="14" rx="7" fill="#C9C0AA" stroke="#3F5A73" stroke-width="2"/><circle cx="440" cy="827" r="11" fill="#E3E9EF" stroke="#3F5A73" stroke-width="2"/>') + text(330, 852, 'Fort Titan, left barrel (4th Titan)', { size: 10.5, bold: true, fill: '#2A3F52' }),
    // plan arrows: morning moves and the day's shots
    arrow('M1210 1000 L1210 760 L1260 650', '#A32D2D'),
    arrow('M1150 770 L950 610 L560 400', '#A32D2D'),
    arrow('M1700 822 L1650 330', '#3F5A73'),
    arrow('M1340 640 L1990 190', '#A32D2D'),
    '<path d="M1520 452 L1640 312 L1760 172" stroke="#7A3E9D" stroke-width="5" stroke-opacity="0.75"/>',
    tip('Gravetide Counter: one beam of violet light as wide as a man, out of Gravetide\'s lens, through the hole Cain shot in the collar, through the neck, and into the first wall, where it cut a notch a yard deep that is still there', `<path d="M1750 162 h20 v18 h-20 Z" fill="#7A3E9D" fill-opacity="0.5"/>`),
    text(1780, 196, 'the notch', { size: 9.5, anchor: 'start', fill: '#55246F', bold: true }),
    '<path d="M1900 840 Q1800 520 1660 300" fill="none" stroke="#B08A1E" stroke-width="1.6" stroke-dasharray="3 4"/>',
    '<ellipse cx="2060" cy="500" rx="120" ry="70" fill="none" stroke="#A32D2D" stroke-width="2" stroke-dasharray="8 6" stroke-opacity="0.5"/>',
  ],
  oval: '1 oval ≈ 300–1,000 men (a company or more; arc map, not to scale)',
  unnamed: [
    '**Wall Sweeper first gun, gun-captain** — Ironpass (Anouk Verbeek has the second gun)',
    '**Titanbreaker crew leads** (6) — Cain Drakhar\'s drill book; Brynja Hollowmere and Selim Aydın lead the anchor and line teams',
  ],
  items: [
    // ---- the enemy
    face(foe({ icon: 'banner', x: 2080, y: 94, w: 150, h: 22, n: 4, name: '', who: 'The Branded Host under Nodar Kordathi, the Unchained: grey banners with the red eagle brand of the Golden Coast pits, on a ridge two miles east of the first wall (not to scale). When the third Titan fell, Nodar sent the two Titans that had knelt behind the ridge all day; when the second of them fell, the Host walked away.' }), 180),
    { raw: mark(2290, 104, 'Nodar Kordathi', 'Nodar Kordathi, the Unchained, commander of the Branded Host: stood alone at the front all day, a slab greatsword on his back, his pit chains on his belt; raised one hand when the third Titan fell, and two more came', 'foe', 'sword') },
    { raw: mark(2010, 172, 'Hrafnkel the Bolted', 'Hrafnkel the Bolted, castellan of the outer ring: bolted to the first wall by both boots, calling his count all day ("Answer when I call!"). Gerd went up the stair to him alone in the afternoon and killed him (Longer Than a Wedding; Four to the Left); he fell off the wall into the Void Front.', 'foe', 'banner', true) },
    face(foe({ icon: 'spear', x: 120, y: 250, w: 190, h: 52, n: 12, rows: 3, name: 'Tuskhorn Banner-Hosts', sub: 'hundreds · clan groups of four · burnt banners', who: 'Tuskhorn Banner-Hosts: a boar-kin highland clan the Void took whole, only half corrupted. They charge on their chief\'s horn. Bramm Calder shot the horn out of the chief\'s hands at over a thousand yards, so the charge came ragged, late and in pieces.' }), 120),
    { raw: mark(110, 222, 'Tuskhorn chief', 'The Tuskhorn chief: a great grey boar-kin on a broken wall with a horn of black bone at his lips · Bramm Calder\'s shot from the King\'s tower', 'foe', 'banner', true) },
    face(foe({ icon: 'sword', x: 330, y: 610, w: 110, h: 20, n: 3, name: 'Void Infantry', sub: 'in the rubble round the water', who: 'Void Infantry posted round the flooded hole, where heavy soldiers would sink · cleared by the Reedwalkers in an hour' }), 90),
    face(foe({ icon: 'shield', x: 1182, y: 728, w: 66, h: 18, n: 2, name: '', who: 'Graveplate Orcs in the breach: violet seams pin them to their shadows; a Coordinator should call their releases by rank, but the Coordinator died in the pit under the First\'s hall two nights before, so the ranks released at the wrong times' }), 180),
    { raw: text(1172, 742, 'Graveplate', { size: 9.5, bold: true, fill: '#0E0E10', anchor: 'end' }) },
    face(foe({ icon: 'bow', x: 1980, y: 458, w: 130, h: 20, n: 3, name: 'Nullborn archers on the rubble', sub: '', who: 'Nullborn archers on the rubble at the edge of the drill yard, circled and shot from every side by the Recurve Company' }), 180, [2045, 448]),
    face(foe({ icon: 'spear', x: 1550, y: 600, w: 80, h: 18, n: 1, name: '', who: 'A Tuskhorn clan group of four that came round the end of the drill yard and hit Haldor\'s door: thrown back by Doorstone\'s Unseen, with ghostly Ashveil shields in the air for one breath' }), -90),
    { raw: foeWall([[40, 200], [240, 600], [640, 1000], [1040, 1185], [1235, 1380], [1420, 1780], [1820, 2180], [2220, 2380]], 165, 'Nullborn on the first wall all day: husks, Void Infantry and Graveplate answering Hrafnkel\'s count; each time the Third took a street, fewer answered. The day assault cut them off the wall section by section.') },
    face(foe({ icon: 'sword', x: 2150, y: 290, w: 230, h: 70, n: 15, rows: 3, name: 'Nullborn in the streets', sub: 'half the ring is still theirs at noon', who: 'Nullborn holding the streets and barracks of the half of the outer ring not yet taken at noon: Void Infantry, husks and archers on the rooftops' }), 180),
    face(foe({ icon: 'sword', x: 40, y: 510, w: 190, h: 60, n: 12, rows: 3, name: 'Nullborn in the far barracks', sub: 'behind the Tuskhorn', who: 'Nullborn holding the far barracks and the old stables behind the Tuskhorn host, until the Ashstride and Bayram\'s waves broke the road' }), 120),
    face(foe({ icon: 'bow', x: 230, y: 360, w: 110, h: 20, n: 3, name: '', who: 'Nullborn archers on the barracks roofs over the road · shot down by Henrik Sjöberg\'s Black Sky and the Bolt Corps' }), 120),
    face(foe({ icon: 'skull', x: 930, y: 270, w: 110, h: 20, n: 3, name: 'Husks', sub: 'the Night\'s dead, raised', who: 'Husks: the dead of the Night that the Nullborn raised and left standing in doorways · the Relic Wardens broke them after the fighting' }), 150),
    face(foe({ icon: 'skull', x: 1300, y: 600, w: 100, h: 18, n: 3, name: '', who: 'Husks in the drill-yard doorways' }), 180),
    face(foe({ icon: 'shield', x: 1660, y: 470, w: 80, h: 18, n: 2, name: '', who: 'Graveplate and the last of the Tuskhorn, coming at Ylva\'s company from the sides to reach Kael\'s back' }), -90),
    face(foe({ icon: 'sword', x: 2190, y: 410, w: 190, h: 40, n: 8, rows: 2, name: 'Void Infantry', sub: 'east barracks', who: 'Void Infantry holding the east barracks round the drill yard at noon; cut off street by street in the afternoon' }), 180),
    face(foe({ icon: 'sword', x: 650, y: 200, w: 210, h: 26, n: 6, rows: 1, name: 'Nullborn at the west stair', sub: '', who: 'Nullborn holding the west stair and towers of the first wall over the barracks road, answering Hrafnkel\'s count' }), 150),
    face(foe({ icon: 'shield', x: 1080, y: 296, w: 160, h: 24, n: 4, rows: 1, name: 'Graveplate reserve', sub: '', who: 'Graveplate ranks held back in the inner barracks for a second breach line; with no Coordinator to call their releases, they were never sent' }), 180),
    face(foe({ icon: 'skull', x: 1800, y: 560, w: 110, h: 20, n: 3, name: '', who: 'Husks standing in the doorways of the east barracks' }), 180),
    { raw: titan(1640, 342) },
    { raw: lateTitan(380, 210, 26, 'The fourth Titan (no rider), sent by Nodar off the ridge about 1:30 pm: came over the first wall by the old stables. The left Fort Titan barrel cracked its collar; three Titanbreaker crews anchored it on the barracks road; Gulnaz cut its cord; Lyria marked it; Bramm Calder\'s penetrator on Cain\'s three went through the crack. It fell across the road onto the old stables.', '4th Titan · ~1:30 pm', 'killed by the crews + Bramm', [416, 214], 'start') },
    { raw: lateTitan(1480, 800, 20, 'The fifth Titan (no rider), sent by Nodar: walked through the Iron Tide screen and past the Third straight for the King\'s tower. The Void Siege Battery folded its legs; it dragged itself to the wall and put its hand on the tower parapet. Daven Holt stepped in front of the King, who never drew. Elyndra Valeheart bound its hand to the tower with roots from the thaw-wet ditch and drove thorns into its collar joins; Lyria Valen marked it and put her second Voidbane arrow into the gap; Lastgate dragged Caedran Morveil up its arm and he took the head. It fell into the ditch under the tower.', '5th Titan · at the King\'s tower', 'Elyndra, Lyria, Caedran', [1532, 768], 'start') },
    { raw: '<path d="M2080 128 L700 136 L410 196" fill="none" stroke="#17171B" stroke-width="2" stroke-dasharray="6 6" stroke-opacity="0.5" marker-end="url(#ah)"/><path d="M2200 140 L1900 190 L1700 470 L1500 780" fill="none" stroke="#17171B" stroke-width="2" stroke-dasharray="6 6" stroke-opacity="0.45" marker-end="url(#ah)"/>' },
    { raw: mark(1640, 296, 'Ankush the Goad', 'Ankush the Goad (Vanari renegade, Titan rider) on the Titan\'s neck with his hooked staff sunk in it · fought Shrinkhal on the neck; Lyria\'s marked Voidbane arrow took him low on the left; taken alive, home to Rudra in Shrinkhal\'s chains', 'foe', 'sword', true) },

    // ---- the Titan fight
    ...[1440, 1760, 1940].map((x, n) => ({ raw: tanks(x, 212, 8, 2, `Iron Tide troop ${n + 1} of 4 (15 tanks), guns on the first wall: came through the breach in Cain Drakhar's wedge, then spread across the drill yard on his signal flares as a screen between the Titan and the first wall, so nothing else came down off the wall into the fight · the 60 tanks kept at Ironpass for good · the fifth Titan walked through the screen and lost them two tanks`, '', '', 1, 15) })),
    // troop 4 turned east at the yard's edge: open rubble in front, guns on the street mouths (tanks stay out of streets, where infantry can climb onto them)
    { raw: `<g transform="rotate(90 2105 330)">${tanks(2049, 320, 8, 2, 'Iron Tide troop 4 of 4 (15 tanks): at the east edge of the drill yard, turned to face the mouths of the streets the Nullborn still held, with open rubble in front of it · Cain kept every tank on the open yard: in a narrow street a tank cannot turn its gun and men on foot can climb onto it', '', '', 1, 15)}</g>` },
    { raw: text(2070, 248, 'Iron Tide: 60 tanks in four troops of 15', { size: 11, bold: true, fill: '#085041' }) + text(2070, 261, 'the garrison\'s own, in the open yard only', { size: 10, fill: '#555' }) },
    { raw: pillar(1380, 230, 'Cain Drakhar', 'Cain Drakhar, Pillar of the Forge: rode the lead tank in; two shots from the Oblivion Cannon on his right arm through the crack in the collar, then counted the cut out loud ("One. Two. Three.")') },
    { raw: pillar(1520, 470, 'Kael Varric', 'Kael Varric, Pillar of the Wall: stepped out in front of the Third\'s shield wall and held the Titan\'s blows on Gravetide Bulwark for fifty-one minutes, then fired the first live Gravetide Counter through the hole in the collar. His left arm went grey to the elbow.') },
    { k: 'wall', icon: 'shield', x: 1440, y: 520, w: 150, h: 22, n: 4, rows: 1, cap: 'Capt.', who: 'Captain Ylva Granholm, the Ironwall guard company round Kael: kept everything that was not the Titan off his back for the hour; lost eleven doing it', name: 'Ironwall guard company', sub: 'Ylva Granholm · lost 11' },
    { raw: crew(1545, 372, 1) + crew(1718, 372, 2) + crew(1560, 248, 3) + crew(1700, 248, 4) + crew(1525, 328, 5) + crew(1740, 328, 6) },
    { raw: text(1880, 300, 'Titanbreaker Crews ×6', { size: 11, bold: true, fill: '#085041', anchor: 'start' }) + text(1880, 313, 'one Wrought each · the Stoneward stays asleep', { size: 10, fill: '#555', anchor: 'start' }) },
    { raw: mark(1610, 432, 'Brynja', 'Brynja Hollowmere, anchor-team dwarf: drove the Stonemark rune-anchors round the Titan\'s left leg', 'known', 'hammer') },
    { raw: mark(1780, 410, 'Selim Aydın', 'Selim Aydın, bridge-war engineer: threw a line across the Titan\'s path and held the near end; Gulnaz went up it', 'known', 'sword') },
    { raw: mark(1760, 300, 'Gulnaz', 'Gulnaz Tursunova, Void Breaker of the Fang Order: went up Selim\'s line and cut the cord between Titan and rider on "One"', 'known', 'dagger') },
    { raw: mark(1500, 300, 'Thabo Molefe', 'Thabo Molefe, Arcane Cannon battlemage: the killing shot into the wound on "Three", in the same breath as Gravetide Counter', 'known', 'star', true) },
    { raw: solo(1800, 360, 'Shrinkhal', 'Shrinkhal, the Chained Warrior (Vanari, Rudra Vanar\'s answer to the King\'s letter): walked down out of the mountains alone that morning, chained the Titan\'s free right leg and held it, then climbed it and fought Ankush on its neck') },

    // ---- the Third Field Army: the ring with doors, through the breach
    { k: 'own', icon: 'shield', x: 1110, y: 450, w: 330, h: 40, n: 11, rows: 1, cap: 'Col.', who: 'Colonel Kwabena Owusu, the Third\'s heavy infantry: the ring, spears over locked shields, never forward, never back while it holds (Brek Tane\'s rule) · about half of the 26,000 were in the ring that morning', name: '', sub: '' },
    { k: 'own', icon: 'shield', x: 1070, y: 490, w: 40, h: 140, n: 4, rows: 4, cap: false, name: '', sub: '' },
    { k: 'own', icon: 'shield', x: 1440, y: 560, w: 40, h: 70, n: 2, rows: 2, cap: false, name: '', sub: '' },
    { raw: text(1260, 392, 'Heavy Infantry ring (Owusu) · ≈13,000 of 26,000 · a wall with doors in it', { size: 11, bold: true, fill: '#6E1A1A' }) },
    { k: 'own', icon: 'spear', x: 1120, y: 500, w: 300, h: 22, n: 8, rows: 1, cap: 'Col.', who: 'Colonel Ruairí Ó Dálaigh, the Third\'s heavy spearmen: strike through the gaps from the second rank, singing', name: '', sub: '' },
    { raw: text(1270, 535, 'Heavy Spearmen (Ó Dálaigh) · second rank', { size: 10, bold: true, fill: '#6E1A1A' }) },
    { k: 'own', icon: 'spear', x: 1120, y: 545, w: 300, h: 22, n: 8, rows: 1, cap: 'Col.', who: 'Colonel Dariusz Kowalczyk, the Third\'s pikemen: eighteen-foot pikes behind the spears, and an old barrel at the back nobody stands on', name: '', sub: '' },
    { raw: text(1270, 580, 'Pikemen (Kowalczyk) · 18-ft pikes', { size: 10, bold: true, fill: '#6E1A1A' }) },
    { k: 'mage', icon: 'star', x: 1140, y: 590, w: 120, h: 20, n: 3, rows: 1, cap: 'Capt.', who: 'Battle-Captain Mahsa Karimi, the Third\'s battlemage company: Wardlight raised a dome of force over the whole ring for a few long minutes · Zainab Okafor beside her, holding a thread of fire in front of the ring', name: 'Battlemages (Mahsa)', sub: 'dome over the ring' },
    { raw: '<ellipse cx="1275" cy="540" rx="230" ry="118" fill="none" stroke="#7A3E9D" stroke-width="1.6" stroke-dasharray="4 5" stroke-opacity="0.6"/>' },
    { raw: mark(1220, 430, 'Gerd', 'Senior Colonel Gerd, deputy of the Third: runs the day in the line beside Haldor and calls "Open!" and "Wall!"; in the afternoon went up the first-wall stair alone and killed Hrafnkel', 'cmd', 'banner', true) },
    { raw: mark(1300, 430, 'Haldor Rock', 'Field Marshal Haldor Rock, the Third: in the line beside Gerd with Doorstone; his Unseen threw a Tuskhorn clan group out of the door and showed old Ashveil shields for one breath', 'cmd', 'shield', true) },
    { raw: tip('The first door: Sergeant Iker Etxeberria (tower shield, six times Ironpass drill champion), pikewoman Gwenllian Pryce and the recruit Mirela Doroftei · "Open!": a door two shields wide opens, the enemy comes in and finds it shut behind it', `<rect x="1360" y="446" width="18" height="48" fill="#FFF1CC" stroke="#B08A1E" stroke-width="1.6"/>`) + text(1369, 441, 'the door', { size: 9.5, bold: true, fill: '#6B5208' }) },
    { k: 'own', icon: 'xbow', x: 1080, y: 650, w: 150, h: 20, n: 4, rows: 1, cap: 'Col.', who: 'Colonel Stojan Radović, the Third\'s crossbowmen: the teeth, two bolts a minute through plate, from behind standing pavises', name: '', sub: '' },
    { k: 'own', icon: 'bow', x: 1240, y: 650, w: 190, h: 20, n: 5, rows: 1, cap: 'Capt.', who: 'Captain Samira Haddad, the Ashbow Archers: the breath of the Third, ten arrows a minute from five thousand bows', name: '', sub: '' },
    { raw: text(1255, 684, 'Crossbows (Radović) · Ashbows (Haddad), 5,000 bows', { size: 10, bold: true, fill: '#6E1A1A' }) },
    { k: 'cmd', icon: 'banner', x: 1490, y: 650, w: 110, h: 20, n: 3, rows: 1, cap: 'Capt.', who: 'The Brek Tane Elite Infantry Guard (fifty-two) under Captain Wairimu Kagwe, with Emeka Fenhallow and Brek\'s key in the middle and Levan Beridze beside him: wherever the key goes, the guard goes', name: 'Brek Tane Guard 52', sub: 'Emeka and the key' },
    { k: 'own', icon: 'bow', x: 1990, y: 535, w: 140, h: 22, n: 2, rows: 1, cap: 'Capt.', who: 'Captain Oyunchimeg, the Recurve Company of the Third: five hundred Velhold horse archers circling the Nullborn archers on the open ground and shooting as they pass', name: 'Recurve Company', sub: '500 · circling' },
    { raw: solo(1300, 716, 'Ha-eun Seo', 'Ha-eun Seo of Rock\'s Five: cut the shadows of the anchored Graveplate on the right with Tidehunger, so the Third could push them') },
    { raw: solo(1640, 660, 'Csilla', 'Csilla Baranyi of Rock\'s Five: ran the rooftops on the Third\'s right flank with two short swords, cutting down Nullborn archers from the side') },
    { raw: solo(1480, 708, 'Kavin', 'Kavin Selvaraj of Rock\'s Five: walked behind the ring with his grenade gun, singing, choosing shells') },
    { k: 'spec', icon: 'hammer', x: 920, y: 700, w: 110, h: 22, n: 3, rows: 1, cap: 'Capt.', who: 'Forge-Captain Hrefna Anvilsong\'s Grundhammer Forge Team, with Guard-Captain Urzog Blackmaul\'s Ironhold Guard round the swing · Ironbreaker Mace Corps: into the left of the breach, where two Graveplate ranks released at once', name: 'Mace Corps (left)', sub: '' },
    { k: 'spec', icon: 'hammer', x: 1060, y: 762, w: 90, h: 18, n: 2, rows: 1, cap: 'Capt.', who: 'Engineer-Captain Grigor Sargsyan, Breach Engineers (the Warbreakers): iron mantlets to twenty yards, powder in the closing gaps; the black wall came down where he said', name: '', sub: '' },
    { raw: text(1052, 776, 'Breach Engineers (Grigor)', { size: 9.5, bold: true, fill: '#085041', anchor: 'end' }) },
    { k: 'spec', icon: 'tank', x: 1330, y: 762, w: 60, h: 18, n: 1, rows: 1, cap: 'Capt.', who: 'Crew-chief Duarte Seabra, the armoured carrier from Forgehaven\'s second workshop: took Adwoa Mensah\'s surge teams\' wounded back through the gate eleven times (stalled once; he kicked it)', name: '', sub: '' },
    { raw: text(1398, 776, 'carrier (Duarte) ×11', { size: 9.5, bold: true, fill: '#085041', anchor: 'start' }) },

    // ---- the First Field Army: up the barracks road
    face({ wedge: 1, k: 'spec', cx: 470, y: 300, w: 130, h: 64, who: 'Chief Veth Sunreach, the Ashstride Warband: swore the axe-oath in the old Steppe tongue and went down the barracks road at a full gallop into the Tuskhorn; lowered his axe by the old stables with a boar-spear through his foreleg', name: 'Ashstride Warband', sub: '500 centaurs · axe-oath' }, -60),
    face({ wedge: 1, k: 'own', cx: 640, y: 390, w: 120, h: 60, who: 'Colonel Bayram Aksoy, the First\'s Assault Cavalry: three waves behind the Ashstride without stopping', name: 'Assault Cavalry', sub: 'three waves (Bayram)' }, -60),
    face({ k: 'cmd', icon: 'banner', x: 770, y: 400, w: 120, h: 20, n: 3, rows: 1, cap: 'FM', who: 'Field Marshal Doran Ashe in the front rank with Lionbreach in his bandaged hands · his guard on foot under Captain Dagny Strand', name: 'Doran Ashe + guard', sub: 'Dagny Strand' }, -60, [940, 378]),
    face({ k: 'own', icon: 'sword', x: 760, y: 470, w: 170, h: 44, n: 10, cap: 'Col.', who: 'Colonel Ifor Bevan, the First\'s heavy infantry: the hammer line, all step in and strike once together, humming hymns up the road', name: 'Heavy Infantry (Ifor)', sub: 'the hammer line' }, -60),
    face({ k: 'own', icon: 'spear', x: 950, y: 520, w: 120, h: 44, n: 8, cap: 'Col.', who: 'Colonel Thandiwe Ngcobo, the First\'s heavy spearmen: moving to a clapped rhythm as one body', name: 'Heavy Spearmen', sub: 'Thandiwe Ngcobo' }, -60),
    face({ k: 'spec', icon: 'spear', x: 600, y: 590, w: 110, h: 22, n: 3, rows: 1, cap: 'Capt.', who: 'Reed-Captain Laleh Sadeghi, the Reedwalkers (Rhegar brought them for the water): light spears and hide shields, waist-deep; cleared the lake round its rim in an hour · something under the water that was not Nullborn', name: 'Reedwalkers', sub: 'Laleh Sadeghi · in the water' }, -90),
    { k: 'spec', icon: 'tank', x: 860, y: 630, w: 60, h: 18, n: 1, rows: 1, cap: false, who: 'The engineer tank from Forgehaven\'s second workshop: pushed the rubble of the barracks road flat with a blade the width of a street', name: '', sub: '' },
    { raw: text(855, 662, 'engineer tank', { size: 9.5, bold: true, fill: '#085041', anchor: 'end' }) },
    { raw: tip('Aerie-Captain Sola Dren on her griffon Brightfeather (Skywarden Corps): aloft dawn to dusk, flashing sunlight codes to the First\'s command post', glyph('wing', 860, 300, '#0F6E56', 1.4)) + text(860, 330, 'Sola Dren (aloft)', { size: 10, bold: true, fill: '#085041' }) },

    // ---- the second-ring wall: garrison and guns
    { battery: 1, k: 'gar', x: 160, y: 822, name: 'Ironbolt (Rania)' },
    { raw: wallGuard([[40, 200], [240, 600], [640, 1185], [1235, 1400], [1440, 1780], [1820, 2180], [2220, 2380]]) + captain(250, 794, C.gar[1], '', 'Brunna Coldiron, Ironpass Wall Guard') + text(262, 786, 'WALL GUARD on the whole wall (Brunna Coldiron)', { size: 10, bold: true, anchor: 'start', fill: C.gar[2] }) },
    { raw: wallGuard([[40, 600], [640, 1185], [1235, 1780], [1820, 2380]], 1185, 'Ironpass Wall Guard on the third-ring wall: the last line, held all day while the second ring emptied into the outer ring (the third-ring garrison sent some, like Tamsin Fenn, down to the second ring)') + text(262, 1176, 'WALL GUARD on the third-ring wall', { size: 10, bold: true, anchor: 'start', fill: C.gar[2] }) },
    { k: 'gar', icon: 'xbow', x: 450, y: 860, w: 110, h: 20, n: 3, rows: 1, dash: 1, cap: 'Capt.', who: 'Bolt-Captain Vytautas Kazlauskas, Ironpass Bolt Corps: loosed down into the rooftops of the outer ring from the towers', name: 'Bolt Corps', sub: 'Vytautas' },
    { k: 'own', icon: 'bow', x: 590, y: 860, w: 160, h: 20, n: 4, rows: 1, cap: 'Capt.', who: 'Captain Henrik Sjöberg, the First\'s heavy archers on the second-ring wall: the Black Sky, three volleys in the air at once', name: 'Heavy Archers (First)', sub: 'the Black Sky' },
    { k: 'spec', icon: 'cross', x: 780, y: 860, w: 100, h: 20, n: 2, rows: 1, cap: 'Capt.', who: 'Knight-Captain Rado Andriamanana, Relic Wardens of the Holy Knights (posted to the second ring since winter 1059), with Warden Kanya Srisuk: after the fight they walked the outer ring breaking husks', name: 'Relic Wardens', sub: 'Rado · after' },
    { battery: 1, k: 'gar', x: 900, y: 822, name: '' },
    { raw: tip('Wall Sweeper Battery, first gun: scatter shot over the near streets · gun-captain not named', text(911, 852, 'Sweeper 1', { size: 9, fill: '#555' })) },
    { raw: mark(965, 880, 'Kunal Mehta', 'Reader-Captain Kunal Mehta, Reading Corps (the Ashrunners): read the Graveplate ranks from the wall ("Left two ranks just released")', 'known', 'eye') },
    { raw: solo(1060, 880, 'Folarin', 'Folarin Adeyemi of Rock\'s Five: by a fire on the second-ring wall with a bowl of soup, healing anyone he could see a long bowshot away') },
    { battery: 1, k: 'gar', x: 1120, y: 822, name: '' },
    { raw: tip('Gun-captain Anouk Verbeek at the Wall Sweeper Battery\'s second gun: one shoulder hooked through in the autumn, she lifted the rammer at waist height all morning', text(1131, 852, 'Sweeper 2', { size: 9, fill: '#555' })) },
    { raw: mark(1010, 935, 'Anouk', 'Anouk Verbeek, Wall Sweeper gun-captain (second gun)', 'known', 'gun') },
    { raw: mark(1210, 836, 'Ruslan', 'Sergeant Ruslan Brightmoor: opened the second-ring gate with the key he had locked it with on the Night · in the afternoon stood alone outside the gate counting the wounded in by name, and died there', 'known', 'spear') },
    { raw: mark(1210, 925, 'Brek Stonefall', 'Brek Stonefall, the Immovable, Warden of Ironpass: held the gate-road just inside with Ironvow planted on the cobbles while the army went past him · at the end, walked out and planted Ironvow beside Ruslan Brightmoor in front of the gate, and the Black Bastions formed on it', 'cmd', 'shield') },
    { k: 'gar', icon: 'shield', x: 1110, y: 960, w: 60, h: 20, n: 2, rows: 1, dash: 1, cap: 'Capt.', who: 'Gate-Captain Branna Holloway, the Ironpass Gate Guard: opened the gate and kept it open under fire; dropped the portcullis when the Tuskhorn came at the gate in the afternoon', name: 'Gate Guard', sub: 'Branna' },
    { k: 'cmd', icon: 'banner', x: 1260, y: 830, w: 130, h: 22, n: 4, rows: 1, cap: 'GM', who: 'Grand Marshal Rhegar Thorne on the gate tower with a map, a watch and a reserve he gave to nobody · the Oath-Axes round him under Oath-Captain Arkady Volkov (he keeps no bodyguard; they act as one anyway)', name: 'Rhegar + Oath-Axes', sub: '300 · Arkady Volkov' },
    { raw: pillar(1440, 850, 'Rayden Cale', 'The King on the next tower along: old coat, Kingsbane and the Dawnpiercer shield across his back, the Dawnpiercer saber at his hip, nothing drawn. He watched and did not fight. When the Titan fell he lifted one hand to the Titanbreakers.') },
    { raw: mark(1510, 860, 'Daven', 'Daven Holt, captain of the Dawnguard: six paces from the King, a new dent in Kingsward', 'known', 'shield') },
    { raw: solo(1560, 880, 'Caedran', 'Caedran Morveil: on the tower steps, face stitched, shoulder strapped, Lastgate pulling at him all day toward the outer ring · when the fifth Titan put its hand on this tower, Lastgate dragged him up its arm along Elyndra\'s roots and None Shall Pass took the head, into the place Lyria had marked') },
    { raw: solo(1605, 860, 'Elyndra', 'Elyndra Valeheart: against the parapet with her eyes closed, still grey from the night · when the fifth Titan reached the tower she drew roots out of the thaw-wet ditch, bound its hand to the parapet and drove thorns into its collar joins; the Heartseed lit again') },
    { raw: solo(1440, 808, 'Bramm', 'Bramm Calder on the tower roof with Farline: shot the horn out of the Tuskhorn chief\'s hands at over a thousand yards, then killed the fourth Titan at the old stables with Beyond the Horizon, through the cracked collar on Cain\'s three') },
    { raw: pillar(1440, 945, 'Bob Vale', 'Bob Vale in a room under the King\'s tower, holding the Soul Link: the Pillars on the field and, through them, the officers of every army · Rhoswen Halloway standing over him with tower shield and longsword') },
    { raw: pillar(1900, 862, 'Lyria Valen', 'Lyria Valen on the second-ring wall with one of Prof. Sonku\'s twelve Voidbane arrows: marked Ankush only for the shot, low on the left, and loosed across the whole outer ring · later marked the fourth Titan for Bramm, and marked the fifth at the King\'s tower and put her second Voidbane arrow into its neck (ten left)') },
    { raw: solo(1960, 862, 'Kiyu', 'Kiyu Otari, Lyria\'s bodyguard: a pace back and to the left, facing the other way') },

    // ---- the second ring: reserve, the Ironwall, the wounded
    { k: 'spec', icon: 'shield', x: 1000, y: 1010, w: 160, h: 40, n: 12, cap: 'Capt.', who: 'Bastion-Captain Magnus Ödegaard, the Black Bastions: Rhegar\'s anchor and last reserve, kept on the gate-road all day · sent in the afternoon to lock tower shields across the gate-road behind Ruslan', name: 'Black Bastions', sub: '3,600 · Rhegar\'s last reserve' },
    { k: 'spec', icon: 'sword', x: 1260, y: 1010, w: 100, h: 24, n: 2, rows: 1, cap: 'Capt.', who: 'Ember-Captain Sadia Siddiqui, the Ember Company: three hundred veterans, sent after the Black Bastions to the gate', name: 'Ember Company', sub: '300' },
    IW(1, 60, 1040), IW(2, 215, 1040), IW(3, 370, 1040), IW(4, 525, 1040), IW(5, 680, 1040), IW(6, 2060, 1040), IW(7, 2215, 1040),
    { raw: text(60, 1000, 'THE IRONWALL, ≈25,000 in seven phalanxes: waits in the second ring all day, walks in last and takes the walls and towers of the outer ring', { size: 11, bold: true, anchor: 'start', fill: '#4A4335' }) },
    { k: 'heal', icon: 'cross', x: 1420, y: 1010, w: 120, h: 22, n: 3, rows: 1, cap: 'Capt.', who: 'Captain Adwoa Mensah, Medical Surge Teams (the Warbreakers): emptied the breach of wounded into the carrier, counting in seconds', name: 'Surge Teams', sub: 'Adwoa Mensah' },
    { k: 'heal', icon: 'cross', x: 1560, y: 1010, w: 120, h: 22, n: 3, rows: 1, cap: 'Capt.', who: 'Lucía Paredes, Medical Dash Teams (the Ashrunners): bandage at a run, splint at a walk; ran the last stretchers past Ruslan', name: 'Dash Teams', sub: 'Lucía Paredes' },
    { raw: pillar(1760, 1030, 'Seraphine Mire', 'Seraphine Mire, Pillar of the Heart: with the wounded; afterwards in the cellars of the outer ring, singing and sending her Purgation Wave through the stone (she coughed grey)') },
    { k: 'mage', icon: 'eye', x: 1860, y: 1010, w: 110, h: 20, n: 2, rows: 1, cap: false, who: 'A Grey Rite Vigil Cell: that night tested the Third and the First company by company; nineteen carried a Void trace and went to Sancthaven on the morning train', name: 'Grey Rite Vigil Cell', sub: 'that night: 19 found' },

    // ---- the third ring
    { k: 'mage', icon: 'gun', x: 300, y: 1230, w: 110, h: 24, n: 3, rows: 1, cap: false, who: 'The Void Siege Battery, Ironpass\'s three platforms in the third ring: fired three times at the black wall, on the written order of both Zareth Kull (by rail from Lumenfield) and Elysia Nocturne; then three more on Elysia\'s second order, folding the fifth Titan\'s legs before it reached the King\'s tower', name: 'Void Siege Battery', sub: '3 platforms · 6 shots' },
    { raw: pillar(480, 1242, 'Elysia Nocturne', 'Elysia Nocturne, Pillar of the Veil: signed the Void Siege Battery\'s firing order that morning with a hand that still shook from the hall') },
    { k: 'sup', icon: 'shield', x: 640, y: 1230, w: 150, h: 24, n: 1, rows: 1, cap: false, who: 'The Stoneward Guardian, asleep in its vault: it wakes once, against a single target, and Rhegar kept it for the worst day Ironpass ever has. Not this one.', name: 'Stoneward Guardian', sub: 'asleep in its vault' },
    { k: 'sup', icon: 'banner', x: 880, y: 1230, w: 150, h: 24, n: 2, rows: 1, cap: false, who: 'The Last Ring tavern (Ruka Stonebrew went up on the wall when the Ashstride hit) and the Havenfire Stone · Oksana Ashanvil\'s forge, where she made a lamp bracket for the gate', name: 'Last Ring · Havenfire Stone', sub: '' },
  ],
  legend: [['own', 'Field armies (3rd, 1st)'], ['wall', 'Ironwall (Kael)'], ['spec', 'special units and loans'], ['gar', 'Ironpass garrison'], ['solo', 'Solo Legend'], ['known', 'Known Name'], ['mage', 'mages'], ['heal', 'healers'], ['cmd', 'command'], ['foe', 'Nullborn']],
  foot: [
    'Use Back / Next below the third ring (or the arrow keys) to step through the day. Hover any marker for the name. Snapshot at about noon, when the third Titan came off the first wall; red arrows are the morning\'s moves (the Third through the breach, the First up the barracks road) and Gerd\'s climb to Hrafnkel in the afternoon. The violet line is Gravetide Counter; the dotted gold line is Lyria\'s arrow.',
    'Card numbers: Third heavy infantry 26,000 (about half in the ring) · Ashbows 5,200 · Recurve Company 500 · Ashstride 500 · Black Bastions 3,600 · Ember Company 600 (300 here) · Oath-Axes 600 (300 here) · Ironwall ≈25,000 (7 × ≈3,570) · Iron Tide 60 at Ironpass · Void Siege Battery 3 platforms at Ironpass. Losses at the count: Third 296, First 243, garrison 41, Iron Tide 2 tanks and 7 crew.',
    'Dashed Titans with a cross came after noon: Nodar sent two more off the ridge (thin dark paths); the Stoneward stayed asleep. Nullborn numbers are not in the record: at noon they still held half the ring and the first wall; the Branded Host watched from the ridge two miles east (not to scale) and never came down.',
    'Not on the field: Vespera and the Black Charge (the barracks road was the only road wide enough to ride, and it went to the Ashstride and Bayram; with Ilyana at Starhold), Velkan and the Ninth Sky Corps, Thorin (nothing living in the stone for his roots), Nyx and Aurelia. The Forward Post is not retaken: its rift-gate core was broken two nights before (part one).',
  ],
};
f10.stepsY = 1352;
f10.steps = [
  { t: 'Take Back the Outer Ring: the whole day', c: [
    'Ironpass has three rings of walls. On the Night the Nullborn took the outer ring (the top half of this map). This is the day Starhaven took it back.',
    'The Third Field Army went straight through the middle, the First Field Army went up the barracks road on the left, and the guns and the King stayed on the second-ring wall.',
    'Press Next (or the right arrow key) to go through the day in order. Each step lights the units in it and dims the rest.',
    'Grey and black blocks are the Nullborn (the enemy); red blocks are our field armies. Hover any marker to see who it is.'] },
  { id: 'gate', t: 'Morning: opening the gate', c: [
    'To attack, the army first had to get out. Gate-Captain Branna Holloway\'s Gate Guard opened the second-ring gate, with the key Sergeant Ruslan Brightmoor had locked it with on the Night.',
    'Brek Stonefall, the Warden of Ironpass, held the gate-road just inside. The Wall Guard stood along the whole wall.',
    'Grand Marshal Rhegar Thorne gave the orders from the gate tower. King Rayden watched from the next tower and did not fight, with Daven, his bodyguard, six paces away.',
    'Bob Vale, in a room under the King\'s tower, held the Soul Link that joined the Pillars and the officers mind to mind.',
    'Look at: the middle of the second-ring wall, where the gate-road goes down through it.'] },
  { id: 'guns', t: 'The guns', c: [
    'The Nullborn had grown a black wall across the gate-road, 100 yards out (the thick black line). Before anyone could attack, the guns had to open it.',
    'Elysia Nocturne signed the order to fire the Void Siege Battery (bottom left, in the third ring), and it folded the black wall in on itself in three places.',
    'The Fort Titan Battery, a giant gun built to kill Titans, fired for the first time from the right of the second-ring wall and cracked the third Titan\'s collar.',
    'The Ironbolt cannons, the two Wall Sweeper guns and the Bolt Corps fired over the near streets and rooftops.',
    'Look at: our guns along the second-ring wall, and the black wall just above it.'] },
  { id: 'breach', t: 'The breach', c: [
    'The black wall is alive: it began to grow back into the holes. Grigor Sargsyan\'s Breach Engineers ran up behind iron shields, packed powder into the gaps and blew it open.',
    'In the gap stood the Graveplate Orcs: Void-armoured gate guards pinned to their own shadows, so they stand like posts and cannot be pushed back.',
    'From the wall, Kunal Mehta read which of their ranks were about to move, and Ha-eun Seo (one of Haldor Rock\'s five champions) cut the shadows that held them.',
    'Look at: the gap in the black wall in the middle, just above the second-ring gate.'] },
  { id: 'open', t: 'Open! The Third goes in', c: [
    'The Third Field Army went through the breach in a moving ring of shields it had drilled for a year: "a wall with doors in it". When Gerd called "Open!", a gap opened, the enemy came in,',
    'and it shut behind them. When she called "Wall!", the ring closed tight. Spears and 18-foot pikes struck from behind the shields, crossbows and Ashbow archers shot from inside,',
    'and battlemages worked from inside the ring. Haldor Rock, the Third\'s Field Marshal, fought in the front line beside Gerd.',
    'On the open drill yard to the right, the Recurve Company (horse archers) rode circles round the Nullborn archers, and Csilla ran along the rooftops cutting down their bowmen.',
    'Look at: the big red ring in the middle, and the dashed red circle on the right.'] },
  { id: 'road', t: 'The barracks road', c: [
    'On the left, the First Field Army went up the barracks road, home to the barracks it had lived in for years and lost on the Night.',
    'Field Marshal Doran Ashe walked in the front rank. Ifor Bevan\'s heavy infantry went in a "hammer line" (the whole front rank steps and strikes at once), with Thandiwe\'s spearmen behind.',
    'The Reedwalkers, who fight in water, waded into the flooded hole and cleared the Void Infantry hiding round it.',
    'Archers and bolt-throwers on the second-ring wall shot the Nullborn archers off the roofs over the road. Sola Dren, on her griffon, flashed signals from above.',
    'Look at: the wide pale road running from the gate up to the top left, and the blue flooded hole.'] },
  { id: 'horn', t: 'The horn and the axe', c: [
    'At the far end of the road the Tuskhorn appeared: hundreds of boar-kin clansmen taken by the Void. They only charge when their chief blows his horn.',
    'Bramm Calder, a young dwarf sharpshooter on the King\'s tower, shot the horn out of the chief\'s hands from over a thousand yards. The charge came late and in pieces.',
    'Veth Sunreach swore the axe-oath (fight and never retreat), and his 500 centaurs, the Ashstride, galloped down the road into them, with Bayram\'s cavalry behind in three waves.',
    'A few Tuskhorn got round to the Third\'s ring on the right. Haldor Rock opened a door for them, and his shield, Doorstone, threw them back out.',
    'Look at: the top left, where the green and red wedges point up the road at the grey Tuskhorn.'] },
  { id: 'titan', t: 'Noon: the third Titan', c: [
    'A Void Titan, forty feet of black bone, came off the first wall into the drill yard. On its neck rode Ankush the Goad, a Vanari who had gone over to the Void.',
    'Cain Drakhar\'s 60 tanks made a screen across the yard. Kael Varric stood in front of the Third and took the Titan\'s blows on his shield for fifty-one minutes.',
    'Six Titanbreaker crews pinned one leg with rune-anchors, and Shrinkhal, a Vanari warrior who had walked down from the mountains alone, held the other with his chains.',
    'Cain shot through the cracked collar, Gulnaz cut the cord between Titan and rider, and Lyria\'s arrow took Ankush. Kael\'s shield fired a violet beam through the neck, and with Thabo\'s shot the head came off.',
    'Look at: the big grey circle in the drill yard (top right), the violet beam, and Lyria\'s dotted gold arrow line.'] },
  { id: 'two', t: 'Two more Titans', c: [
    'On the ridge two miles east, Nodar Kordathi, leader of the Branded Host, raised his hand, and two more Titans with no riders came down toward the walls.',
    'The 4th came over the wall at the far left, by the old stables. The left Fort Titan barrel cracked its collar, three crews anchored it, Gulnaz cut it, Lyria marked the spot, and Bramm shot it dead.',
    'The 5th walked through the tank screen (two tanks lost) straight for the King\'s tower. The Void Siege Battery folded its legs, and Elyndra grew roots out of the ditch to bind its hand to the wall.',
    'Lyria shot it where she had marked it, and Caedran climbed its arm and cut off its head. Daven stood in front of the King, who never drew his sword. On the ridge, Nodar lowered his hand.',
    'Look at: the two circles with a cross (top left, and at the second-ring wall) and the thin dashed paths from the ridge.'] },
  { id: 'bolted', t: 'The Bolted Man', c: [
    'Hrafnkel, once a hobgoblin drillmaster, had his boots bolted to the stone where Brek Tane died, so he could never step back. Every night for fifteen months he called a count he had copied from Brek\'s funeral: "Answer when I call!"',
    'The Third took the wall section by section until only his was left. In the afternoon Senior Colonel Gerd climbed up and fought him, shield against halberd.',
    'When he tore his bolts loose and charged, she stepped aside, and he went over the edge, hanging from his own hook. He called his count one last time, and nothing answered. Gerd said "One missing" and pushed him off.',
    'Look at: the top right of the first wall, and the red arrow from the drill yard up to him.'] },
  { id: 'wounded', t: 'The last of the wounded', c: [
    'When the 5th Titan fell and everyone was looking at it, the last 200 Tuskhorn came out of the ruins and ran for the gate-road, where the wounded were being carried in.',
    'Adwoa Mensah\'s surge teams, Lucía Paredes\'s running medics and the armoured carrier were still bringing stretchers through.',
    'Brek Stonefall walked out and planted his great shield, Ironvow, beside Sergeant Ruslan. Rhegar\'s last reserve, the Black Bastions, formed on it; Ruslan held the open end of the line until the last stretcher was in.',
    'Then Branna dropped the gate, and the Tuskhorn broke on the shields. Ruslan died at the gate; his name went on the Havenfire Stone.',
    'Look at: the gate-road in the middle, and the reserve below it.'] },
  { id: 'evening', t: 'Evening: the ring is ours', c: [
    'The Ironwall, Kael\'s 25,000 heavy infantry who had waited in the second ring all day, walked in last and took every wall and tower of the outer ring.',
    'Every Nullborn left was dead or had fled over the first wall. The Relic Wardens went through the streets breaking the husks, the dead of the Night that the Void had raised.',
    'At dusk the Third called its count in the drill yard, round the dead Titan. The King came down from the wall and stood in its ranks.',
    'Losses: the Third 296, the First 243, the garrison 41, the Iron Tide 2 tanks and 7 crew.',
    'Look at: the seven grey Ironwall blocks in the second ring, now lit.'] },
];
tagSteps(f10, [
  // pre: guns, arrows, lines
  ['Siege-Captain Seydou', 'guns titan'], ['left barrel', 'two'], ['Void Siege Battery hit', 'guns'],
  ['M1210 1000', 'gate breach open'], ['M1150 770', 'road'], ['M1700 822', 'guns'], ['M1340 640', 'bolted'],
  ['M1520 452', 'titan'], ['Gravetide Counter: one beam', 'titan'], ["'the notch'", 'titan'], ['>the notch<', 'titan'], ['M1900 840', 'titan'], ['<ellipse cx="2060"', 'open'],
  // the enemy
  ['Branded Host under Nodar', 'two'], ['Nodar Kordathi, the Unchained', 'two'], ['Hrafnkel the Bolted, castellan', 'bolted'],
  ['Tuskhorn Banner-Hosts: a boar-kin', 'horn'], ['The Tuskhorn chief', 'horn'], ['Void Infantry posted round the flood', 'road'],
  ['Graveplate Orcs in the breach', 'breach open'], ['>Graveplate<', 'breach open'], ['Nullborn archers on the rubble at the edge', 'open'],
  ['clan group of four that came round', 'horn'], ['Nullborn on the first wall all day', 'guns bolted'], ['Nullborn holding the streets', 'open evening'],
  ['Nullborn holding the far barracks', 'horn'], ['barracks roofs over the road', 'road'], ['Husks', 'evening'],
  ['coming at Ylva', 'titan'], ['Void Infantry holding the east barracks', 'open evening'], ['Nullborn holding the west stair', 'bolted'], ['Graveplate ranks held back', 'breach'],
  ['THE THIRD VOID TITAN', 'titan'], ['The fourth Titan (no rider)', 'two'], ['The fifth Titan (no rider)', 'two'], ['M2080 128', 'two'], ['Ankush the Goad (Vanari', 'titan'],
  // the Titan fight
  ['Iron Tide troop', 'titan two'], ['Iron Tide: 60 tanks', 'titan two'], ['Cain Drakhar, Pillar of the Forge', 'titan'], ['Kael Varric, Pillar of the Wall', 'titan'],
  ['Captain Ylva Granholm', 'titan'], ['Titanbreaker', 'titan two'], ['Brynja Hollowmere', 'titan two'], ['Selim Aydın', 'titan two'], ['Gulnaz Tursunova', 'titan two'],
  ['Thabo Molefe', 'titan'], ['Shrinkhal, the Chained', 'titan'],
  // the Third
  ['Colonel Kwabena Owusu', 'open titan'], ['"x":1070,"y":490', 'open titan'], ['"x":1440,"y":560', 'open titan'], ['Heavy Infantry ring (Owusu)', 'open titan'],
  ['Colonel Ruairí', 'open'], ['Heavy Spearmen (Ó Dálaigh)', 'open'], ['Colonel Dariusz Kowalczyk', 'open'], ['Pikemen (Kowalczyk)', 'open'], ['Battle-Captain Mahsa', 'open'], ['<ellipse cx="1275"', 'open'],
  ['Senior Colonel Gerd', 'breach open bolted evening'], ['Field Marshal Haldor Rock', 'open horn evening'], ['The first door: Sergeant Iker', 'open'],
  ['Colonel Stojan Radović', 'open'], ['Captain Samira Haddad', 'open'], ['Crossbows (Radović)', 'open'], ['Brek Tane Elite Infantry Guard', 'open'], ['Captain Oyunchimeg', 'open'],
  ['Ha-eun Seo of', 'breach'], ['Csilla Baranyi', 'open'], ['Kavin Selvaraj', 'open'], ['Grundhammer Forge Team', 'breach'], ['Engineer-Captain Grigor', 'breach'], ['Breach Engineers (Grigor)', 'breach'],
  ['Crew-chief Duarte', 'titan wounded'], ['carrier (Duarte)', 'titan wounded'],
  // the First
  ['Chief Veth Sunreach', 'horn'], ['Colonel Bayram Aksoy', 'horn'], ['Field Marshal Doran Ashe', 'road horn'], ['Colonel Ifor Bevan', 'road'], ['Colonel Thandiwe', 'road'],
  ['Reed-Captain Laleh', 'road'], ['engineer tank', 'titan'], ['Aerie-Captain Sola Dren', 'road two'],
  // the walls
  ['"battery":1', 'guns'], ['Wall Sweeper Battery, first gun', 'guns'], ['Gun-captain Anouk', 'guns'], ['Anouk Verbeek, Wall Sweeper', 'guns'],
  ['Brunna Coldiron', 'gate wounded'], ['Wall Guard on the third-ring wall', 'wounded'], ['Bolt-Captain Vytautas', 'guns road'], ['Captain Henrik Sjöberg', 'road'],
  ['Knight-Captain Rado', 'evening'], ['Reader-Captain Kunal', 'breach two'], ['Folarin Adeyemi', 'open'], ['Sergeant Ruslan Brightmoor', 'gate wounded'],
  ['Brek Stonefall, the Immovable', 'gate wounded'], ['Gate-Captain Branna', 'gate wounded'], ['Grand Marshal Rhegar', 'gate two wounded'],
  ['The King on the next tower', 'gate titan two evening'], ['Daven Holt, captain', 'gate two'], ['Caedran Morveil:', 'two'], ['Elyndra Valeheart: against', 'two'],
  ['Bramm Calder on the tower roof', 'horn two'], ['Bob Vale in a room', 'gate'], ['Lyria Valen on the second-ring wall', 'titan two'], ['Kiyu Otari', 'titan two'],
  // the rings behind
  ['Bastion-Captain Magnus', 'wounded'], ['Ember-Captain Sadia', 'wounded'], ['Ironwall phalanx', 'evening'], ['THE IRONWALL, ≈25,000', 'evening'],
  ['Captain Adwoa Mensah', 'titan wounded'], ['Lucía Paredes', 'wounded'], ['Seraphine Mire, Pillar', 'evening'], ['Grey Rite Vigil Cell', 'evening'],
  ['The Void Siege Battery, Ironpass', 'guns two'], ['Elysia Nocturne, Pillar', 'guns two'], ['The Stoneward Guardian', 'two'], ['The Last Ring tavern', 'horn evening'],
]);

// ---- Formation 11 (arc map): The Green Ring, the grove in the Elderwood's sealed south, spring 1061 ----
// South is at the TOP (the Void came out of the southern trees), so west is on the right and north at the bottom.
const GX = 1000, GY = 860, GR = 300, RR = 520; // grove centre, green radius, outer edge of the grey ring
const ringArc = (r, a1, a2, attrs) => { const p = a => [GX + r * Math.cos(a * Math.PI / 180), GY + r * Math.sin(a * Math.PI / 180)]; const [x1, y1] = p(a1), [x2, y2] = p(a2); return `<path d="M${x1} ${y1} A${r} ${r} 0 ${Math.abs(a2 - a1) > 180 ? 1 : 0} 1 ${x2} ${y2}" fill="none" ${attrs}/>`; };
const titanTree = (cx, cy, n) => tip(`Grove-Titan ${n} of 3: living treefolk. Walked out onto the grey on the south-west side in the night, where the green was narrowest and the healers nearest, and pushed their roots down through the ash. With Thorin's hands on their roots they took the whole charge of Keth'Maur's Hammer and were still standing at noon. One had an axe buried in it to the haft.`, `<circle cx="${cx}" cy="${cy}" r="17" fill="${C.a_elder[0]}" stroke="${C.a_elder[1]}" stroke-width="2.2" stroke-dasharray="5 3"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${cx} ${cy + 14} l${(i - 2) * 6} 12" stroke="${C.a_elder[1]}" stroke-width="1.4"/>`).join('')}${glyph('tower', cx, cy, C.a_elder[1], 0.75)}`);
// the eyrie flight: griffins, Skyhammer, drakes, gyrocopters, eagles
const flightMark = (cx, cy) => tip('The flight Orin Dael called from the headland before dawn, through the relays: the drakes and their riders under Sorin Vael, the Stormriders\' war griffins, the Skyhammer with their fire, the twenty gyrocopters of the Ironwhirl Squadron, and the Highbough Watch eagles going up from the white trees. Fire over the grey only.', Array.from({ length: 7 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); return glyph('wing', cx + s * k * 22, cy + k * 7, '#2E6A9A', 0.8); }).join('')) + text(cx, cy + 40, 'the eyrie flight', { bold: true, fill: '#1F4E73' }) + text(cx, cy + 53, 'griffins, Skyhammer, drakes, gyrocopters, eagles', { size: 10, fill: '#555' });
const f11 = {
  file: 'starhaven-battlemap-11-the-green-ring.svg',
  bg: '#EDEAE2',
  title: 'Formation 11 — The Green Ring (arc map): the grove in the Elderwood\'s sealed south, spring 1061, dawn',
  W: 2000, H: 1700,
  sub: 'King Rayden commands at the edge of the green · Elder-Queen Vaela Brightleaf and Commander Vessari Veydrith with the Elderwood · about 1,900 of Starhaven and 6,000 from Highbough hold the green against about 11,000 Nullborn under Keth\'Maur the Flayed · south is at the top',
  enemy: '▲  SOUTH: the dead forest. The Void host came out of these trees at sunset and across the grey at first light  ▲',
  pre: [
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#555" fill-opacity="0.5"/></marker><pattern id="dw" width="26" height="22" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="5.5" fill="#CFCBC2" stroke="#A9A49A" stroke-width="0.7"/><circle cx="20" cy="17" r="5" fill="#D4D0C8" stroke="#A9A49A" stroke-width="0.7"/></pattern></defs>',
    R(20, 84, 1960, 1306, 'url(#dw)', 'none'),
    text(30, 104, 'THE DEAD FOREST: ash that kept the shape of trees', { size: 11, bold: true, anchor: 'start', fill: '#6E6A60' }),
    `<circle cx="${GX}" cy="${GY}" r="${RR}" fill="#D7D4CE" stroke="#9A958A" stroke-width="2"/>`,
    ...[[1300, 520, 70, 8, 20], [720, 560, 90, 8, -15], [760, 1180, 80, 8, 30], [1330, 1130, 60, 7, -25], [1420, 860, 70, 7, 80], [580, 880, 70, 7, 95]].map(([x, y, rx, ry, rot]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#BDB8AE" transform="rotate(${rot} ${x} ${y})"/>`),
    text(GX - RR + 30, GY - 40, 'THE GREY RING', { size: 12, bold: true, anchor: 'start', fill: '#6E6A60' }),
    text(GX - RR + 30, GY - 25, 'half a mile of Void-dead ground', { size: 10, anchor: 'start', fill: '#6E6A60' }),
    text(GX - RR + 30, GY - 12, 'fire allowed here, and only here', { size: 10, anchor: 'start', fill: '#8C2F2F', bold: true }),
    ...[0, 40, 80, 120, 160, 200, 240, 280, 320].map(a => { const r = a * Math.PI / 180, x = GX + (GR + 8) * Math.cos(r), y = GY + (GR + 8) * Math.sin(r); return `<ellipse cx="${x}" cy="${y}" rx="26" ry="11" fill="#B8D59A" transform="rotate(${a + 90} ${x} ${y})"/>`; }),
    `<circle cx="${GX}" cy="${GY}" r="${GR}" fill="#BFDDA2" stroke="#6F9A4F" stroke-width="2"/>`,
    ...[250, 190, 130].map(r => `<circle cx="${GX}" cy="${GY}" r="${r}" fill="none" stroke="#F4F2EA" stroke-width="7" stroke-dasharray="3 9" stroke-linecap="round"/>`),
    text(GX - 160, GY + 245, 'THE WHITE TREES, ring inside ring', { size: 10, bold: true, fill: '#4F6E36' }),
    tip('The root: a pale arch in the inner ring, the one thing here that turns Void-ground back into soil. Seraphine knelt under it with both hands on it, and the whole green stepped out a stride into the grey. It cost her. In the battle, Saevran\'s mages turned on it.', `<path d="M${GX - 45} ${GY + 6} Q${GX} ${GY - 40} ${GX + 45} ${GY + 6}" fill="none" stroke="#F7F3E3" stroke-width="12" stroke-linecap="round"/><path d="M${GX - 45} ${GY + 6} Q${GX} ${GY - 40} ${GX + 45} ${GY + 6}" fill="none" stroke="#8FB86E" stroke-width="2"/><circle cx="${GX - 45}" cy="${GY + 6}" r="5" fill="#9A958A"/><circle cx="${GX + 45}" cy="${GY + 6}" r="5" fill="#9A958A"/>`),
    text(GX, GY + 26, 'THE ROOT', { size: 11, bold: true, fill: '#3F5A2A' }),
    tip('The seven keepers, grown into the inner trees, some almost to the shoulders. There were forty when Saoirse came. They opened their eyes, one after another, and called Seraphine "Mother".', [0, 1, 2, 3, 4, 5, 6].map(i => { const a = (i / 7) * 2 * Math.PI - Math.PI / 2, x = GX + 72 * Math.cos(a), y = GY + 72 * Math.sin(a); return `<ellipse cx="${x}" cy="${y}" rx="4" ry="9" fill="#EEF1E6" stroke="#8FA88A" stroke-width="1.2"/><circle cx="${x}" cy="${y - 4}" r="1.4" fill="#E2B33C"/>`; }).join('')),
    text(GX, GY + 98, 'the seven keepers', { size: 9.5, fill: '#4F6E36', bold: true }),
    text(GX, 1376, '▼ NORTH: the Grove Ward\'s hidden path back to the broken seal, and Highbough beyond', { size: 11, bold: true, fill: '#55703F' }),
    { raw: tip('The Grove Wardens\' ward over the southern edge of the grove: a long pale shimmer that turns arrows. The Redwake lantern volleys broke a hole in it; Dael Ashe\'s mages shut the hole with a dome of blue light.', ringArc(GR + 26, 230, 310, 'stroke="#9AC8E0" stroke-width="5" stroke-dasharray="2 6" stroke-linecap="round"')) + text(690, 548, 'Grove Wardens\' ward', { size: 10, bold: true, fill: '#2F6E8E' }), s: 'redwake' },
    { raw: '<ellipse cx="930" cy="545" rx="55" ry="12" fill="none" stroke="#7A3E9D" stroke-width="2.4" stroke-dasharray="5 4"/>' + text(868, 549, 'Dael\'s dome', { size: 9.5, bold: true, fill: '#55246F', anchor: 'end' }), s: 'redwake' },
    { raw: arrow('M935 455 L935 560', '#17171B'), s: 'orcs' },
    { raw: arrow('M1560 440 Q1460 560 1300 640', '#17171B'), s: 'hammer' },
    { raw: arrow('M1000 1125 Q1100 950 1145 790', '#7A3E9D'), s: 'passage' },
    { raw: arrow('M775 650 L775 565 L830 525', '#4E5DA8'), s: 'orcs end' },
    { raw: arrow('M1450 800 L1490 560', '#4E5DA8'), s: 'hammer' },
    { raw: '<path d="M1320 770 L1660 330" stroke="#E2B33C" stroke-width="2" stroke-dasharray="3 4"/>' + text(1530, 560, 'Lyria: 800 yards, a Voidbane arrow', { size: 10, bold: true, fill: '#8A5A00', anchor: 'start' }), s: 'hammer' },
    { raw: '<path d="M860 600 L660 475" stroke="#E2B33C" stroke-width="2" stroke-dasharray="3 4"/>', s: 'names' },
    { raw: '<path d="M1360 585 L520 480" stroke="#8A5A00" stroke-width="1.6" stroke-dasharray="2 4"/>', s: 'night' },
    { raw: tip('Elyndra Valeheart\'s ring of thorns, raised out of the dead ground round the King and Keth\'Maur with nothing alive to draw on, so from her own strength. Inside it the King fought him alone.', `<circle cx="1225" cy="505" r="52" fill="none" stroke="#2F6B2F" stroke-width="6" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="1225" cy="505" r="52" fill="none" stroke="#5FB86A" stroke-width="1.4"/>`) + text(1290, 508, 'the ring of thorns', { size: 10, bold: true, fill: '#2F6B2F', anchor: 'start' }), s: 'duel' },
  ],
  oval: '1 oval ≈ 50–150 (arc map, not to scale)',
  items: [
    // ---- the Void host
    { ...face(foe({ icon: 'sword', x: 700, y: 240, w: 600, h: 50, n: 16, rows: 2, name: 'Core Legions and Void Sworn', sub: 'the host\'s mass · about 11,000 in all (the Leafwalkers\' count)', who: 'The grey mass of the Void host, behind the archers and the Blood Orcs. It broke when Keth\'Maur died and went back into the dead forest.' }), 180), s: 'names end' },
    { ...face(foe({ icon: 'banner', x: 1330, y: 300, w: 120, h: 18, n: 3, name: 'Doom Drummers', sub: 'on the Void\'s left', who: 'Doom Drummers on the Void\'s left, beating out the Void\'s rhythm · the Glasswing Blades dropped on them out of the white trees' }), 180), s: 'air' },
    { ...face(foe({ icon: 'bow', x: 720, y: 400, w: 520, h: 22, n: 6, name: 'Redwake Rangers', sub: '480 in six companies', who: 'Redwake Rangers, the Nullborn\'s own archers, with a lantern at every captain\'s belt: the light ran along their arrows and broke a hole in the Grove Wardens\' ward. Broken in two places by the Arcane Artillery and the Branchline Engines, then burned by Velkan, Pyrewing and the Skyhammer.' }), 180), s: 'redwake' },
    { ...face(foe({ icon: 'sword', x: 760, y: 495, w: 350, h: 34, n: 12, rows: 2, name: 'Blood Orcs', sub: '1,200 red orcs', who: 'Blood Orcs: twelve hundred red orcs, held back by a Coordinator like dogs on a chain, then let go at Ketevan Deepbark\'s Woodborn line at a dead run. The Frosthold company cut their cords over the shields; the Moonblade Guard cut the charge in half.' }), 180, [700, 505]), s: 'orcs' },
    { raw: mark(1000, 365, 'Coordinator', 'The Coordinator behind the Blood Orcs: every cord ran back to it · Lyria (an ordinary arrow) and Bramm each killed one more Coordinator later that morning', 'foe', 'eye'), s: 'orcs end' },
    { ...face(foe({ icon: 'horse', x: 1490, y: 380, w: 150, h: 50, n: 9, rows: 2, name: 'Keth\'Maur\'s Hammer', sub: '900 Blood Orc War Riders', who: 'Blood Orc War Riders, Keth\'Maur\'s Hammer: nine hundred red orcs on armoured horses. Sat on the Void\'s left all morning, then came across the grey in a wedge with Keth\'Maur at the point. SKYREACH and Pyrewing took a third of their weight; when their Coordinator died, six hundred ran blind at the healers and broke on the Grove-Titans.' }), 225, [1660, 500]), s: 'hammer' },
    { raw: mark(1660, 330, 'Coordinator', 'The Coordinator pulling the Hammer, a great soft shape with no face at the foot of a dead tree · Lyria Valen, 800 yards through the smoke, one of her Voidbane arrows', 'foe', 'eye'), s: 'hammer' },
    { raw: mark(1440, 470, 'Keth\'Maur', 'Keth\'Maur the Flayed, forty-seven fights: led the Hammer on a grey horse, came off it before the charge hit when he felt his Coordinator die, and walked through the wreck to the King', 'foe', 'sword', true), s: 'hammer duel' },
    { raw: mark(1250, 490, '✝ Keth\'Maur', 'Where Keth\'Maur died inside the ring of thorns. Dawnpiercer burned him and Lastgate opened him, and both cuts closed; Onslaught threw him; the Vossfang chain held his blades. Under Temporal Frenzy the King broke his collarbone and chest with the shield edge, as Roland Ashguard had on the Strait Gate steps, then brought Kingsbane down. "Forty-seven." "This was forty-eight."', 'foe', 'skull', true), s: 'duel' },
    { raw: mark(660, 465, 'Hadrisk', 'Hadrisk the Hollow Lector, at dusk, alone in the middle of the grey with twelve priests behind him, reading the names of the missing. At "Nayra" Lyria shouted "Freed!" and shot the book out of his hands. He walked back with empty hands and did not pick up a single page. Escaped.', 'foe', 'skull', true), s: 'names' },
    { raw: mark(520, 470, 'Ithvess', 'Ithvess Lantern-Eye, the night before: killed a Brand tracker at the edge of the grey. Its red eye goes dark when you stop to listen. Bramm Calder did not stop to listen, and shot it at four hundred yards.', 'foe', 'eye', true), s: 'night' },
    { raw: mark(605, 590, 'Vezhira', 'Vezhira Palestripe, Void-marked duelist, at the east gap of the pike line · killed by Ikaika', 'foe', 'sword', true), s: 'orcs' },
    { raw: mark(1000, 200, 'someone at the back', 'Someone at the very back of the host who never came out, watching the root the whole time and not the battle (Elysia felt her; Ansgar asked "Sera Nullborn?"; Elysia did not know her name)', 'foe', 'eye', true), s: 'end' },
    { raw: tip('The fold: the air bent between two white trees in the outer ring, a hundred yards from Mosswall. The Riftstake Guard (ninety Void engineers) held it open with shields and black iron stakes; Barkveil rangers and beast riders came through into the healers. Torak pulled the stakes like tent pegs, and at the sixth the passage began to close.', `<ellipse cx="1150" cy="770" rx="26" ry="15" fill="#9D99A8" stroke="#17171B" stroke-width="2" stroke-dasharray="3 3"/>${[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 2 * Math.PI; return `<path d="M${1150 + 32 * Math.cos(a)} ${770 + 20 * Math.sin(a)} v8" stroke="#17171B" stroke-width="2"/>`; }).join('')}`) + text(1150, 800, 'the fold', { size: 9.5, bold: true, fill: '#0E0E10' }), s: 'passage' },
    { raw: mark(1212, 775, 'Saevran', 'Saevran the Red Oracle in the fold, with a dozen mages: turned them on the root. The Spell-Enders silenced the mages; his staff killed seven Spell-Enders; Velkan bent his bolts up into the sky and cracked the faces on his staff with Cinderwake. He ran back through the fold.', 'foe', 'star', true), s: 'passage' },
    { ...foe({ icon: 'bow', x: 1130, y: 730, w: 40, h: 10, n: 2, name: '', who: 'Barkveil rangers and beast riders out of the fold: loosed into the healers (Fatou\'s Ward of Mercy took the arrows); a rider went straight at Mosswall' }), s: 'passage' },

    // ---- the south edge of the green
    { k: 'spec', icon: 'shield', x: 880, y: 566, w: 240, h: 18, n: 8, rows: 1, cap: 'Capt.', who: 'Shield-Captain Ketevan Deepbark, the Woodborn Guardians (400), Thorin\'s living-bark shield line: "Plant." The whole line went back a pace when the Blood Orcs hit.', name: 'Woodborn Guardians 400 · Ketevan: "Plant."', sub: '', s: 'orcs end' },
    { k: 'spec', icon: 'spear', x: 900, y: 618, w: 200, h: 14, n: 6, rows: 1, cap: 'Capt.', who: 'Void-Captain Ansgar Ruud, the Frosthold Void Company (300 rune spears): saw the Blood Orcs\' cords and cut them over the Woodborn shoulders; that night they named themselves the Shears', name: 'Frosthold Void Company 300 (Ansgar)', sub: '', s: 'orcs end' },
    { k: 'a_elder', icon: 'spear', x: 690, y: 600, w: 170, h: 16, n: 5, rows: 1, cap: 'Capt.', who: 'Silverbough Pikes, from Highbough: the pike line with marked gaps left on purpose for the Moonblade Guard · captain not named', name: 'Silverbough Pikes', sub: '', s: 'orcs' },
    { k: 'a_elder', icon: 'spear', x: 1140, y: 600, w: 70, h: 16, n: 2, rows: 1, cap: false, who: 'Silverbough Pikes (west end of the line), from Highbough', name: '', sub: '', s: 'orcs' },
    { k: 'a_elder', icon: 'shield', x: 600, y: 630, w: 80, h: 14, n: 3, rows: 1, cap: 'Capt.', who: 'Coppice Shields, short spears, at the east gap of the pike line · captain not named · "They only do it once. If you need it twice, you\'ve lost."', name: 'Coppice Shields', sub: 'east gap', s: 'orcs' },
    { raw: mark(652, 590, 'Ikaika', 'Ikaika, a Thornblade Dancer of the deep clans: Thornblade Dancers never block, and the dance has two beats, not one. Killed Vezhira at the east gap.', 'known', 'dagger', true), s: 'orcs' },
    { k: 'a_elder', icon: 'sword', x: 690, y: 650, w: 170, h: 16, n: 6, rows: 1, cap: 'Capt.', who: 'The Moonblade Guard, the oldest regiment in the Elderwood (Moon Elf swordsmen in long mail): through the pike gaps once to cut the Blood Orc charge in half, back in three minutes · and a second time at the end, unordered, when the old Grove Warden asked · commander not named', name: 'Moonblade Guard', sub: 'through the gaps, once (then twice)', s: 'orcs end' },
    { k: 'spec', icon: 'bow', x: 880, y: 690, w: 110, h: 14, n: 3, rows: 1, cap: false, who: 'Starshot Rangers (Lyria Valen\'s) and the Silverleaf archers, shooting into the gaps the guns made', name: 'Starshot · Silverleaf', sub: '', s: 'redwake' },
    { k: 'a_elder', icon: 'bow', x: 1000, y: 690, w: 110, h: 14, n: 3, rows: 1, cap: false, who: 'Elderwood Longbows, along the inside of the trees with the Starshot Rangers', name: 'Elderwood Longbows', sub: '', s: 'redwake' },
    { k: 'mage', icon: 'star', x: 830, y: 745, w: 110, h: 14, n: 3, rows: 1, cap: 'Cmdr', who: 'Commander Dael Ashe\'s battlemages behind the archers, placed by Velkan: the first cast, as always, a shield over their own people (the dome over the hole in the ward)', name: 'Battlemages (Dael)', sub: '', s: 'redwake' },
    { k: 'spec', icon: 'gun', x: 540, y: 690, w: 80, h: 14, n: 2, rows: 1, cap: false, who: 'Arcane Artillery Corps (Kai\'s): runic cannon on the south side of the grove, shells bursting blue over the Redwake companies; spent the hours before dawn arguing about range with the elves beside them, in two languages', name: 'Arcane Artillery', sub: '', s: 'redwake' },
    { k: 'a_elder', icon: 'xbow', x: 540, y: 740, w: 80, h: 14, n: 2, rows: 1, cap: false, who: 'Branchline Engines: Wood Elf crews carried them in on their backs in sections and put them together on the south side before dawn; iron-tipped bolts as thick as a man\'s arm', name: 'Branchline Engines', sub: '', s: 'redwake' },
    { raw: mark(755, 770, 'Vessari', 'Commander Vessari Veydrith of the Elderwood, with the Elderwood line', 'a_elder', 'banner', true), s: 'orcs' },
    { raw: pillar(1203, 510, 'Rayden', 'Rayden Cale, King of Starhaven: gave the orders from Mosswall\'s shell; in the battle on the edge of the green behind the Woodborn line. Killed Keth\'Maur inside the ring of thorns, his arm bleeding, then carried Elyndra off the grey.'), s: 'duel' },
    { raw: solo(1150, 455, 'Daven', 'Daven Holt, Captain of the Dawnguard: met Keth\'Maur first and put Kingsward into the line of every blow, until Keth\'Maur hooked the shield'), s: 'duel' },
    { raw: solo(1300, 445, 'Caedran', 'Caedran Morveil: Lastgate opened Keth\'Maur from collarbone to hip and the cut closed; a hook through the back of his thigh'), s: 'duel' },
    { raw: solo(1295, 560, 'Elyndra', 'Elyndra Valeheart: Everbloom in the ash, the Heartseed dimming as she raised the ring of thorns; she could not walk afterwards and the King carried her'), s: 'duel' },
    { raw: solo(1365, 585, 'Bramm', 'Bramm Calder with his rifle Farline: shot Ithvess the night before; killed a Coordinator in the battle'), s: 'night end' },

    // ---- the air (fire over the grey only)
    { raw: pillar(640, 300, 'Aurelia', 'Aurelia Vex on Zephyros: ran three steps up a white tree and went up the last of the way as lightning. Lightning on the grey only.'), s: 'air' },
    { raw: pillar(780, 455, 'Velkan', 'Velkan Drake on Pyrewing: Cinderwake\'s fire in a long, low wave across the grey, then Pyrewing down the Redwake line from end to end, turning away from the white trees at the end of every pass'), s: 'redwake' },
    { raw: mark(1500, 260, 'SKYREACH', 'The first SKYREACH: Cyrus Vexley at the wheel and the two Iron Talon batteries of the Second Field Army at the rails; chain bolts through the War Riders three and four at a time', 'spec', 'ship'), s: 'air hammer' },
    { raw: mark(1660, 420, 'Pyrewing', 'Pyrewing, with Velkan down in the grove: on the Hammer\'s flank with blue fire', 'spec', 'wing', true), s: 'hammer' },
    { raw: flightMark(380, 190), s: 'air' },
    { raw: mark(1390, 300, 'Glasswing', 'Glasswing Blades, winged elves with two-handed greatswords: dropped out of the white trees onto the Doom Drummers, cut four or five times each in a breath, and were gone back up before the drummers turned round', 'a_elder', 'wing', true), s: 'air' },

    // ---- the south-west: the Hammer and the Grove-Titans
    { raw: titanTree(1265, 620, 1) + titanTree(1305, 665, 2) + titanTree(1335, 715, 3) + text(1365, 632, 'three Grove-Titans', { size: 10.5, bold: true, fill: '#353F78', anchor: 'start' }) + text(1365, 645, 'rooted in the grey all night', { size: 9.5, fill: '#555', anchor: 'start' }), s: 'night hammer end' },
    { raw: pillar(1255, 692, 'Thorin', 'Thorin Blackroot: knelt at the Grove-Titans\' feet with his hands on their roots while they took the charge; then walked into the pieces of it with Rootcleaver, Grond on one side and the Forest Golems on the other'), s: 'hammer' },
    { raw: mark(1215, 690, 'Grond', 'Grond and the Forest Golems, with the Rootcaller Shamans singing', 'spec', 'paw', true), s: 'hammer' },
    { k: 'spec', icon: 'horse', x: 1400, y: 820, w: 100, h: 18, n: 3, rows: 1, cap: 'Capt.', who: 'Elk-Captain Ithrien Moonvale, the Silver Moon Elk Riders of Greenveil: out from the trees to meet the Hammer', name: 'Elk Riders', sub: '', s: 'hammer' },
    { k: 'a_elder', icon: 'horse', x: 1400, y: 880, w: 140, h: 22, n: 5, rows: 1, cap: false, who: 'The Moonhorn Riders of the Elderwood and the Moonhorn Bowriders, loosing from the saddle at a gallop', name: 'Moonhorn Riders', sub: '', s: 'hammer' },
    { raw: mark(1560, 770, 'Othlira', 'Othlira Thalovar, the glaive-dancer: has never been touched in a fight', 'a_elder', 'dagger', true), s: 'hammer' },
    { k: 'a_elder', icon: 'paw', x: 1540, y: 600, w: 90, h: 16, n: 3, rows: 1, cap: false, who: 'Moon Saber Riders on their great silver cats, out of the dead trees on the Hammer\'s flank in short fast bursts, the way they hunt in the understory', name: 'Moon Sabers', sub: '', s: 'hammer' },
    { raw: pillar(1320, 770, 'Lyria', 'Lyria Valen: shot Hadrisk\'s book out of his hands at dusk; killed the Hammer\'s Coordinator at 800 yards with a Voidbane arrow, and another Coordinator later with an ordinary one'), s: 'names hammer' },

    // ---- inside the grove
    { raw: tip('Mosswall, Saoirse Yarrow\'s great tortoise, with a garden on his shell higher than a cottage roof: the King gave his orders from it, Sefaya slept on it and woke healed, and in the battle it turned its shell between the beast riders and the wounded.', `<ellipse cx="1170" cy="660" rx="30" ry="22" fill="#9DBB7E" stroke="#4F6E36" stroke-width="2"/><circle cx="1196" cy="646" r="7" fill="#B3A98A" stroke="#4F6E36" stroke-width="1.4"/>${[[-16, -6], [-4, -12], [8, -8], [-10, 6], [6, 6]].map(([dx, dy]) => `<circle cx="${1170 + dx}" cy="${660 + dy}" r="3.5" fill="#6F9A4F"/>`).join('')}`) + text(1170, 696, 'Mosswall', { size: 10, bold: true, fill: '#3F5A2A' }), s: 'path night passage' },
    { raw: mark(1165, 645, 'Saoirse', 'Saoirse Yarrow, keeper of the grove, on Mosswall\'s shell with her rowan staff: called Seraphine "Mother". In the battle: "Mosswall. Turn."', 'heal', 'cross', true), s: 'path passage' },
    { k: 'heal', icon: 'cross', x: 1060, y: 740, w: 60, h: 14, n: 2, rows: 1, cap: 'Capt.', who: 'Healer-Captain Fatou Diallo and the Combat Healers in the outer ring of white trees by Mosswall · Ward of Mercy over the healers when the fold opened', name: '', sub: '', s: 'passage' },
    { raw: pillar(1070, 805, 'Seraphine', 'Seraphine Mire: called "Mother" by Saoirse and the seven keepers; knelt at the root and the green stepped out a stride, and her nose bled. In the battle, with the healers when Saevran\'s mages turned on the root.'), s: 'path passage end' },
    { raw: mark(1030, 772, 'Orsik', 'Orsik: goes everywhere Seraphine goes', 'heal', 'shield'), s: 'passage' },
    { raw: mark(1110, 890, 'Constance', 'Constance Whitlock\'s Exorcist Knights: on the beast riders before they got up', 'spec', 'cross'), s: 'passage' },
    { raw: pillar(1185, 900, 'Elysia', 'Elysia Nocturne: named Saevran; pointed out the Coordinator; felt someone at the very back watching the root'), s: 'passage hammer end' },
    { raw: solo(1100, 950, 'Torak', 'Torak: walked up to the fold between the Riftstake Guard, who did not stop him, and pulled their stakes out until it closed'), s: 'passage' },
    { raw: mark(1150, 840, 'Velkan', 'Velkan Drake, off Pyrewing\'s back from twenty feet up: "Not here. Not on the green." No fire; he turned gravity round Saevran\'s bolts so they went straight up, then cracked the faces on Saevran\'s staff with Cinderwake', 'mage', 'star', true), s: 'passage' },
    { k: 'spec', icon: 'bow', x: 940, y: 1125, w: 120, h: 14, n: 4, rows: 1, cap: 'Capt.', who: 'Captain Faelan Quillmoss, the Spell-Enders (120 Silverleaf archers who hunt mages): waited on the north side all morning; "Silence," and every one of Saevran\'s mages fell silent. Seven of them did not get up from Saevran\'s bolt.', name: 'Spell-Enders (Faelan)', sub: 'waiting on the north side', s: 'passage' },
    { raw: pillar(915, 1030, 'Vaela', 'Elder-Queen Vaela Brightleaf: led the King here by the hidden Grove Ward path, and sent her eagles north so that Highbough emptied in a night ("And who\'s holding Highbough?")'), s: 'path night end' },
    { raw: mark(790, 960, 'Starreaders', 'The Starreaders read the sky in the night: "The Glasswing Blades will fly."', 'a_elder', 'star'), s: 'night' },
    { raw: mark(860, 1240, 'Highbough', 'Highbough came after midnight, all night, in silence: Moonblade Guard, Silverbough Pikes, Coppice Shields, Thornblade Dancers, Moon Saber Riders, Branchline Engines, Glasswing Blades, Grove-Titans and more. "Six thousand," said the Elder-Queen.', 'a_elder', 'banner'), s: 'night' },
    { raw: mark(1200, 1085, 'Greybough Bearers', 'Greybough Bearers: Elderwood engineers who build bridges and lifts and carry the wounded at a pace that does not jolt anybody', 'a_elder', 'cross'), s: 'path end' },
    { raw: mark(1300, 1220, 'SKYREACH, evening', 'SKYREACH on the grey outside the grove that night: Cain Drakhar on the roof heard the hum from the south-west, SKYREACH\'s note but older and very much bigger; Elysia looked at the same part of the sky', 'cmd', 'ship'), s: 'end' },
    { raw: mark(1255, 1010, 'Sefaya', 'Sefaya Windhollow: woke on Mosswall\'s shell with her legs and her grey hand healed; at the end of the morning Paora\'s old griffin came down and chose her', 'spec', 'wing'), s: 'night end' },
  ],
  legend: [['spec', 'Starhaven expedition'], ['a_elder', 'Elderwood'], ['mage', 'mages'], ['heal', 'healers and the grove\'s keeper'], ['solo', 'bodyguard / Solo Legend'], ['known', 'Known Name'], ['cmd', 'command'], ['foe', 'Nullborn']],
  foot: [
    'Use Back / Next under the map (or the arrow keys) to walk through the battle. Hover any marker for the name. South is at the TOP (the Void came out of the southern trees), so west is on the right: the Hammer\'s swing to the south-west comes in at the top right.',
    'Numbers from the record: Woodborn Guardians 400 · Frosthold Void Company 300 · Spell-Enders 120 · Redwake Rangers 480 · Blood Orcs 1,200 · War Riders 900 · Riftstake Guard 90 · Ironwhirl gyrocopters 20. Highbough sent 6,000. Losses: Starhaven 104, the Elderwood more than 600.',
    'Not on the map: the Radiant Cavaliers holding the landing beach. Fire was used on the grey only, never on the green. The grey ring and the grove are not to scale.',
  ],
};
f11.stepsY = 1412;
f11.steps = [
  { t: 'The Green Ring: the whole battle', c: [
    'In the sealed south of the Elderwood, a ring of white trees (green) stands in a half-mile ring of Void-dead ground (grey). At its heart is the root that turns Void-ground back into soil.',
    'The Void came for it with everything it had. South is at the top: the Void came out of the dead trees up there, and Starhaven and the Elderwood held the edge of the green.',
    'Press Next (or the right arrow key) to go through it in order. Each step lights the units in it and dims the rest.',
    'Charcoal blocks are the Nullborn; green are Starhaven; dashed blue are the Elderwood. Hover any marker to see who it is.'] },
  { id: 'path', t: 'The day before: the grove', c: [
    'Vaela led about 1,900 of Starhaven here by a hidden path from the broken seal.',
    'Saoirse Yarrow sat on her tortoise Mosswall at the edge of the green and called Seraphine "Mother". In the inner ring, seven old keepers opened their eyes and said the same.',
    'Seraphine knelt at the root, and the whole green stepped a stride out into the grey. It cost her.',
    'Look at: the root in the middle, the seven keepers round it, and Mosswall near the top-right edge of the green.'] },
  { id: 'names', t: 'Dusk: the names', c: [
    'About 11,000 Nullborn came out of the dead trees and stood at the top of the map.',
    'Hadrisk the Hollow Lector walked into the middle of the grey and read out the names of the Elderwood\'s missing.',
    'When he read "Nayra", Lyria shouted "Freed!" from the edge of the green and shot the book out of his hands. He walked away with empty hands.',
    'Look at: Hadrisk in the middle of the grey, and Lyria\'s gold line to him.'] },
  { id: 'night', t: 'Night: the red eye and the six thousand', c: [
    'Ithvess Lantern-Eye killed a Brand tracker at the edge of the grey. Its eye goes dark when you stop to listen. Bramm did not stop to listen, and shot it at 400 yards.',
    'Highbough emptied: six thousand elves came in silence all night. Three Grove-Titans, living trees, rooted themselves on the grey to the south-west.',
    'The Starreaders read the sky: the Glasswing Blades could fly. Sefaya slept on Mosswall\'s shell and woke healed.',
    'Look at: Ithvess on the grey (top left), the three Grove-Titans (top right of the green), and the Highbough marker at the bottom.'] },
  { id: 'redwake', t: 'First light: the archers and the fire', c: [
    'The Redwake Rangers\' lantern-lit volleys broke a hole in the Grove Wardens\' ward. Dael Ashe\'s mages shut it with a dome: the first cast is always a shield.',
    'Starhaven\'s Arcane Artillery and the elves\' Branchline Engines broke the Redwake line in two places; the archers shot into the gaps.',
    'Then Velkan and Pyrewing set the grey on fire. Fire was allowed on the grey, never on the green.',
    'Look at: the Redwake line on the grey, the hole in the ward with Dael\'s dome, and Velkan.'] },
  { id: 'air', t: 'The sky', c: [
    'Aurelia went up as lightning onto Zephyros. Orin Dael\'s flight came from the headland: griffins, drakes, the Skyhammer with fire, the dwarves\' gyrocopters, and the Highbough Watch eagles.',
    'SKYREACH came round low over the grey with Cyrus at the wheel and two Iron Talon batteries at the rails.',
    'The Glasswing Blades, winged elves with greatswords, dropped out of the white trees onto the Doom Drummers, cut, and were gone.',
    'Look at: the top of the map, and the Doom Drummers on the right.'] },
  { id: 'orcs', t: 'The Blood Orcs', c: [
    'The Coordinator let 1,200 Blood Orcs go. They hit Ketevan Deepbark\'s Woodborn Guardians: "Plant." The line went back a pace, and held.',
    'Behind the shields, the Frosthold Void Company cut the orcs\' cords, not the orcs.',
    'The Moonblade Guard went through the marked gaps in the pikes once, cut the charge in half, and came back. At the east gap, the young dancer Ikaika killed the duelist Vezhira.',
    'Look at: the Blood Orcs against the Woodborn line, and the east gap on the left.'] },
  { id: 'passage', t: 'The door in the grove', c: [
    'Behind the line, the air folded among the white trees: the Riftstake Guard held a passage open, and rangers and beast riders came out among the wounded.',
    'Fatou\'s Ward of Mercy took the arrows; Mosswall turned his shell; Constance and Orsik finished the riders.',
    'Saevran\'s mages turned on the root. Faelan\'s Spell-Enders silenced them, Velkan turned Saevran\'s bolts up into the sky and cracked his staff, and Torak pulled the stakes until the passage closed.',
    'Look at: the fold by Mosswall (top right of the green), and the Spell-Enders\' purple arrow from the north side.'] },
  { id: 'hammer', t: 'Keth\'Maur\'s Hammer', c: [
    'The 900 Blood Orc War Riders came across the grey to the south-west (top right), where the green was narrowest and the healers nearest.',
    'Elk Riders, Moonhorn Riders, Moon Sabers and Othlira met them; SKYREACH and Pyrewing took a third of their weight.',
    'Lyria shot their Coordinator at 800 yards with a Voidbane arrow. Six hundred riders ran blind at the healers and broke on the Grove-Titans, with Thorin\'s hands on their roots; then he drew Rootcleaver.',
    'Look at: the War Riders at the top right, Lyria\'s gold line, and the three Grove-Titans.'] },
  { id: 'duel', t: 'Forty-eight', c: [
    'Keth\'Maur came off his horse and walked through the wreck to the King. He hooked Daven\'s shield and put a hook through Caedran\'s thigh.',
    'Elyndra raised a ring of thorns round the King and him, from her own strength. Dawnpiercer\'s and Lastgate\'s cuts closed; Onslaught threw him.',
    'The King bound his blades with the Vossfang chain, called Temporal Frenzy, and broke him with the shield edge, as Roland Ashguard had. Then Kingsbane.',
    'Look at: the ring of thorns, just above the top-right edge of the green.'] },
  { id: 'end', t: 'Noon: the green holds', c: [
    'The host broke and went back into the dead trees. The Moonblade Guard went through the gaps a second time, unordered, because the old Grove Warden asked.',
    'Elysia felt someone at the very back who never came out, watching the root the whole time.',
    'Starhaven lost 104, the Elderwood more than 600. Paora\'s old griffin came down to Sefaya; the Frosthold company named itself the Shears.',
    'That night on SKYREACH, Cain heard the hum from the south-west: SKYREACH\'s note, but older and much bigger.',
    'Look at: the green, still whole.'] },
];

if (require.main === module) {
  const dir = process.argv[2] || '.';
  const assignments = require('./formation-officers.json');
  const maps = [f1, f2n, f2, f3, f4, f5, f5b, f6, f7, f8, f9, f9b, f10, f11];
  const todo = ['# Unnamed officers on the battle maps', '', 'Generated by `node tools/battlemap.js "unit formation/formations"`. Entries with a named officer or group lead are removed.', ''];
  let openCount = 0;
  for (const m of maps) {
    const formation = m.title.split(' ')[1];
    const posts = assignments[formation];
    const blocks = [...m.items, ...(m.wing || [])];
    const open = [];
    const occurrences = new Map();
    for (const b of blocks.filter(b => /not named/.test(b.who || ''))) {
      const key = b.who.replace(/\n/g, ' · ');
      const occurrence = occurrences.get(key) || 0;
      occurrences.set(key, occurrence + 1);
      const name = posts?.markers[key]?.[occurrence];
      if (name) {
        const details = key.split(' · ').flatMap(part => {
          if (!part.includes('not named')) return [part];
          return part.includes(':') ? [part.split(':')[0]] : [];
        });
        b.who = [name, ...details].join(' · ');
      } else {
        open.push(`- [ ] **${b.name || b.who.split(':')[0]}** — ${key}`);
      }
    }
    for (const entry of m.unnamed || []) {
      const lead = posts?.groups[entry];
      if (lead && entry.startsWith('**Grey Rite Vigil Cell leader**')) {
        const cell = blocks.find(b => b.name === 'Grey Rite Vigil Cell');
        if (cell) cell.who = `${lead} · ${cell.who}`;
      } else if (!lead) {
        open.push(`- [ ] ${entry}`);
      }
    }
    fs.writeFileSync(path.join(dir, m.file), map(m));
    if (open.length) {
      todo.push(`## ${m.title}`, '', `${open.length} ${open.length === 1 ? 'slot' : 'slots'}`, '', ...open, '');
      openCount += open.length;
    }
  }
  if (!openCount) todo.push('No entries remain.', '');
  fs.writeFileSync('UNNAMED_OFFICERS.md', todo.join('\n'));
  console.log('ok');
}
module.exports = { map };
