// Landscape top-down battle maps (one per formation). Run: node tools/battlemap.js "unit formation/formations"
// Numbers come from the unit wiki cards; regiment splits that the wiki doesn't give are a chart convention (see each map's foot).
const fs = require('fs'), path = require('path');
const { G: G0 } = require('./formations.js');
const G = { ...G0, tank: '<path d="M1 10 h14 v3 q0 2 -2 2 h-10 q-2 0 -2 -2 Z" fill="C"/><path d="M3 10 V7 h8 V10" fill="C"/><path d="M11 8 H16" stroke-width="1.6"/>', sling: '<path d="M2 14 Q8 1 14 14" stroke-width="1.5"/><circle cx="8" cy="6.5" r="2.4" fill="C"/>', wheel: '<circle cx="8" cy="8" r="6.5" stroke-width="1.5"/><circle cx="8" cy="8" r="1.6" fill="C"/><path d="M8 1.5 V14.5 M1.5 8 H14.5 M3.4 3.4 L12.6 12.6 M12.6 3.4 L3.4 12.6" stroke-width="1"/>' };
const C = { // fill, stroke, text
  own: ['#F6DADA', '#A32D2D', '#6E1A1A'], spec: ['#DDF0E8', '#0F6E56', '#085041'],
  ally: ['#F8E2D8', '#993C1D', '#712B13'], mage: ['#EEE2F7', '#7A3E9D', '#55246F'],
  heal: ['#DDF0F3', '#2B7F8E', '#1D5963'], sup: ['#E8E8E8', '#5E5E5E', '#3A3A3A'],
  cmd: ['#FFF1CC', '#B08A1E', '#6B5208'], wall: ['#D9D4C7', '#6B6252', '#4A4335'],
  merc: ['#EFE3CF', '#7A5A2A', '#5A3F14'], solo: ['#FFE9A8', '#8A5A00', '#5A3A00'],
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
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"${b.dash ? ' stroke-dasharray="5 3"' : ''}/>`);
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
  out.push(`<path d="M${cx} ${y} L${cx + w / 2} ${y + h} L${cx - w / 2} ${y + h} Z" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`);
  for (let r = 1; r < 6; r++) {
    const yy = y + 10 + r * (h - 14) / 5.5, half = (yy - y) / h * w / 2 - 7;
    for (let xx = cx - half; xx <= cx + half + 0.1; xx += 12) out.push(`<ellipse cx="${xx}" cy="${yy}" rx="4" ry="2.6" fill="none" stroke="${stroke}" stroke-width="0.9"/>`);
  }
  out.push(tip(b.who, `<circle cx="${cx}" cy="${y - 10}" r="13" fill="transparent"/><circle cx="${cx}" cy="${y - 6}" r="5" fill="#E2B33C" stroke="${stroke}" stroke-width="1.3"/><path d="M${cx + 3} ${y - 2} L${cx + 14} ${y - 30}" stroke="${stroke}" stroke-width="1.6"/><path d="M${cx + 14} ${y - 30} l-1 6 l4 -2 Z" fill="${stroke}"/>`));
  out.push(glyph('horse', cx - 22, y - 18, stroke));
  if (b.k !== 'ally') out.push(standard(cx, y + h * 0.62));
  out.push(text(cx, y + h + 13, b.name, { fill: ink, bold: true }));
  if (b.sub) out.push(text(cx, y + h + 26, b.sub, { size: 10, fill: '#555' }));
  return out.join('');
}

// Small bolt-thrower marker (Scorpio, Polybolus, Carroballista) with a tooltip.
const piece = (x, y, k, g, who) => tip(who, `<rect x="${x}" y="${y}" width="18" height="14" rx="2" fill="${C[k][0]}" stroke="${C[k][1]}" stroke-width="1.2"/>${glyph(g, x + 9, y + 7, C[k][1], 0.7)}`);
// Battery: a small square with a gun glyph, no companies.
const battery = (x, y, k, label) => `<rect x="${x}" y="${y}" width="22" height="16" rx="2" fill="${C[k][0]}" stroke="${C[k][1]}" stroke-width="1.3"/>${glyph('gun', x + 11, y + 8, C[k][1], 0.8)}` + (label ? text(x + 11, y + 28, label, { size: 9, fill: '#555' }) : '');

const draw = b => b.wedge ? wedge(b) : b.battery ? battery(b.x, b.y, b.k, b.name) : b.raw || block(b);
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
  out.push(...(m.pre || []));
  out.push(`<g transform="translate(${m.dx || 0} 0)">`, ...m.items.map(draw), '</g>');
  out.push(...(m.wing || []).map(draw));
  // legend + foot
  const ly = H - 70;
  out.push(`<line x1="20" y1="${ly - 16}" x2="${W - 20}" y2="${ly - 16}" stroke="#CFC6AE"/>`);
  let lx = 24;
  for (const [k, t] of m.legend) { out.push(`<rect x="${lx}" y="${ly - 9}" width="14" height="11" fill="${C[k][0]}" stroke="${C[k][1]}"/>` + text(lx + 20, ly, t, { size: 11, anchor: 'start' })); lx += 30 + t.length * 6.2; }
  out.push(captain(lx + 10, ly + 2, '#6B5208') + text(lx + 22, ly, 'captain / colonel', { size: 11, anchor: 'start' }));
  out.push(`<ellipse cx="${lx + 150}" cy="${ly - 3}" rx="7" ry="4" fill="none" stroke="#555"/>` + text(lx + 162, ly, m.oval, { size: 11, anchor: 'start' }));
  m.foot.forEach((t, i) => out.push(text(24, ly + 22 + i * 15, t, { size: 10.5, anchor: 'start', fill: '#555' })));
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
const solo = (cx, cy, name, who) => tip(who, `<circle cx="${cx}" cy="${cy}" r="10" fill="${C.solo[0]}" stroke="${C.solo[1]}" stroke-width="1.6"/>${glyph('star', cx, cy, C.solo[1], 0.75)}`) + text(cx, cy + 22, name, { size: 10.5, bold: true, fill: C.solo[2] });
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
  sub: 'Doran Ashe\'s 1st Army (~43,400) with Warbreakers, Black Bastions, 60 tanks, Ashstride, chariots · Kael and the Ironwall (25,000) as the anvil · mercenaries Void Hounds, Iron Reavers · Solo Legends Garek Tyrant, Barek Kade, Torak · Vanari if Rudra answers',
  enemy: '▲  ENEMY  ▲',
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
    { wedge: 1, k: 'spec', cx: 1440, y: 500, w: 150, h: 70, who: 'Chief Veth Sunreach, the Ashstride Warband', name: 'Ashstride Warband (centaurs)', sub: '875 · Veth Sunreach · lent by Rhegar' },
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
  sub: 'Clea Halvorsen\'s 2nd Army (~45,000 with Windlance) · Aurelia Vex and the Stormriders in the sky · the Gauntlet Army on its own front · Frostspire guns and Ice-Mages · Silver Swan North · mercenaries Red Bone Cavalry, Silverchain Mages · Solo Legends Iskar Valanthe, Vorn Ashcaller, Lyss Anven',
  enemy: '▲  ENEMY: whatever comes down from the north (Vel\'Nathar)  ▲',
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
    { k: 'merc', icon: 'star', x: 1190, y: 560, w: 100, h: 24, n: 2, rows: 1, cap: 'Gen.', who: 'Silverchain Mages (mercenary, 92): Arcanist-General Mael Sorn · ward-breaking and counter-magic', name: 'Silverchain', sub: '92 · mercenary' },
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
    { k: 'merc', icon: 'star', x: 1190, y: 560, w: 100, h: 24, n: 2, rows: 1, cap: 'Gen.', who: 'Silverchain Mages (mercenary, 92): Arcanist-General Mael Sorn · ward-breaking and counter-magic', name: 'Silverchain', sub: '92 · mercenary' },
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
    { k: 'merc', icon: 'spear', x: 230, y: 350, w: 150, h: 26, n: 3, rows: 1, cap: 'Queen', who: 'Warqueen Lola Skyward, the Skyspear Valkyries (all-female free company, one campaign at a time): they have never lost a formation fight they were paid in full to hold · plug the seam to the Third', name: 'Skyspear Valkyries', sub: '900 · mercenary' },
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
    { raw: solo(1090, 640, 'Yami Holloway', 'Yami Holloway, mercenary rogue attached to the Dawnsteel Order on contracts nobody expects to survive') },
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
    { wedge: 1, k: 'spec', cx: 1800, y: 290, w: 120, h: 66, who: 'Dresh Ironmane, the Ironmane Lancers, first squadron (posted south before harvest, ~400 mi from Ironmane Fields): heavy lances against horse archers pinned on the walls', name: 'Ironmane Lancers I', sub: '480 · Dresh' },
    { wedge: 1, k: 'spec', cx: 1800, y: 420, w: 120, h: 66, who: 'Ironmane Lancers, second squadron: squadron captain not named · covers the keep gate while the families go in', name: 'Ironmane Lancers II', sub: '480 · the gate' },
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
    { wedge: 1, k: 'spec', cx: 2010, y: 600, w: 120, h: 66, who: 'Dresh Ironmane, the Ironmane Lancers, first squadron (lent; posted south for the harvest): charges beside the tanks', name: 'Ironmane Lancers I', sub: '480 · Dresh' },
    { wedge: 1, k: 'spec', cx: 2200, y: 600, w: 120, h: 66, who: 'Ironmane Lancers, second squadron: squadron captain not named · held back to catch what the first flushes out', name: 'Ironmane Lancers II', sub: '480 · held back' },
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

if (require.main === module) {
  const dir = process.argv[2] || '.';
  const assignments = require('./formation-officers.json');
  const maps = [f1, f2n, f2, f3, f4, f5, f5b];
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
