// Builds unit-map-data.js for starhaven-unit-map.html: every unit card (unit wiki + animal units)
// placed on the Kingdom plan using WORLD.COORDS, plus the plan's geography from the main wiki.
// Run: node tools/unit_map.js   (re-run after adding units or places)
const fs = require('fs');
const wiki = fs.readFileSync('starhaven_wiki.html', 'utf8');
const uw = fs.readFileSync('starhaven-unit-wiki.html', 'utf8');

const constVal = (src, name) => { // evaluate `const NAME = <literal>;`
  const i = src.indexOf('const ' + name + ' = ');
  if (i < 0) throw new Error('missing ' + name);
  const start = i + ('const ' + name + ' = ').length;
  const open = src[start], close = open === '[' ? ']' : '}';
  let d = 0, q = null, k = start;
  for (; k < src.length; k++) { const c = src[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === '/' && src[k + 1] === '/') { k = src.indexOf('\n', k); continue; } // skip line comments (they hold apostrophes)
    if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === open) d++; else if (c === close && --d === 0) break; }
  return eval('(' + src.slice(start, k + 1) + ')');
};
const WORLD = constVal(wiki, 'WORLD'), LOCATIONS = constVal(wiki, 'LOCATIONS'), ARMIES = constVal(wiki, 'ARMIES');
const GEO = { MP_T: constVal(wiki, 'MP_T'), MP_GEO: constVal(wiki, 'MP_GEO'), MP_NAT: constVal(wiki, 'MP_NAT'), MP_REALM: constVal(wiki, 'MP_REALM'), MP_EXTRA: constVal(wiki, 'MP_EXTRA'), MP_DUNES: constVal(wiki, 'MP_DUNES') };
const UNIT_DATA = constVal(uw, 'UNIT_DATA');
const animals = eval('(' + fs.readFileSync('starhaven-animal-units.js', 'utf8').replace(/^[\s\S]*?=\s*/, '').replace(/;\s*$/, '') + ')');
UNIT_DATA.push(animals);

const C = WORLD.COORDS;
const places = LOCATIONS.filter(l => C[l.name]).map(l => ({ name: l.name, type: l.type, x: C[l.name][0], y: C[l.name][1] }));
const byName = Object.fromEntries(places.map(p => [p.name, p]));
// foreign nations sit at their MP_NAT point
for (const [n, [x, y]] of Object.entries(GEO.MP_NAT)) if (!byName[n]) byName[n] = { name: n, type: 'nation', x, y };

// words in a unit's location text that name a place differently from the Atlas (checked against the cards)
const ALIAS = [
  [/North Regional Depot/i, 'Silver Swan North Depot'], [/South Regional Depot/i, 'Silver Swan South Depot'],
  [/East Regional Depot/i, 'Silver Swan East Depot'], [/West Regional Depot/i, 'Silver Swan West Depot'],
  [/dunes fort/i, '@dunes'], [/Goldwake/i, '@goldwake'], [/Saddlestone/i, 'Saddlestone Keep'], [/Eastlamp/i, 'Eastlamp'],
  [/Ironpass Forward|1st (Field )?Army|First Field Army/i, 'Ironpass Forward Post'],
  [/2nd (Field )?Army|Second Field Army|Coldmarch/i, 'The Coldmarch'],
  [/3rd (Field )?Army|Third Field Army/i, 'Eastlamp'],
  [/4th (Field )?Army|Fourth Field Army|Central Reserve|Starhold Reserve|Rhegar|HQ Reserve|Starhold/i, 'Starhold'],
  [/Ironpass/i, 'Ironpass Citadel'], [/Lumenfield/i, 'Lumenfield HQ'],  [/White Citadel|Sancthaven/i, 'Sancthaven'], [/Tidegate|Forgehaven|Fortgehaven/i, 'Forgehaven'],
  [/Greywood|Greenveil|Primal Vanguard/i, 'Greenveil'], [/Vaelmark|Arcanum|Ninth Sky/i, 'Vaelmark'], [/Skyperch|Tempestian/i, 'Skyperch'],
  [/Dawncliff/i, 'Dawncliff Sea Fortress'], [/Frosthold/i, 'Frosthold Bastion'], [/Veilhold/i, 'Veilhold Keep'],
  [/Stonemark/i, 'The Stonemark Holds'], [/Greypeak|Highland|Drogar|Drokha|Stormmassif/i, '@greypeak'], [/Titan Highlands|Unknown North/i, 'Titan Highlands'],
  [/Karvossa|Crimson Court/i, 'Karvossa'], [/Irondeep/i, 'Irondeep Confederacy'], [/Ironmere/i, 'Ironmere Kingdom'],
  [/Frostspire/i, 'Frostspire Dominion'], [/Karath/i, 'Karath Sultanate'], [/Zharak/i, 'Zharak Emirates'],
  [/Sable Conclave|Sable Isles/i, 'The Sable Isles'], [/Thalassia/i, 'Thalassian League'], [/Northern Wilds/i, 'The Northern Wilds'],
  [/Velmora/i, 'Velmora'], [/Verdant|Silverhorn/i, 'The Verdant Crown'], [/Kessrin/i, 'The Kessrin Horselords'],
  [/Nullborn|Void Front/i, '@void'], [/Saltmere/i, 'Saltmere'], [/Skerrow/i, 'Skerrow'], [/Goldgate/i, 'Goldgate'],
];
// places planned in the vault but not yet in the Atlas (coordinates from starhaven_idea_vault.md)
const SPECIAL = { '@goldwake': { name: 'Goldwake (planned)', type: 'city', x: -120, y: 312 }, '@dunes': { name: 'The dunes fort (unnamed)', type: 'fort', x: 258, y: 358 }, '@greypeak': { name: 'Greypeak Highland Approaches', type: 'frontier', x: -200, y: -150 }, '@void': { name: 'The Void Front', type: 'nation', x: 455, y: -55 } };
// bodyguards and personal mounts follow the base of the person they go with
const CHARS = constVal(wiki, 'CHARACTERS');
const charBase = Object.fromEntries(CHARS.filter(c => c.base).map(c => [c.name, c.base]));
const charNames = Object.keys(charBase).sort((a, b) => b.length - a.length);
// Duskwall is classified and stored at a dummy 0,0: its units go to "no fixed base"
delete byName['Duskwall Hidden Bastion'];
const placeNames = Object.keys(byName).sort((a, b) => b.length - a.length);
function resolve(loc, army) {
  if (/wherever|with |proximity/i.test(loc || '')) {
    const who = charNames.find(n => loc.includes(n)) || charNames.find(n => n.split(' ')[0].length > 3 && new RegExp('\\b' + n.split(' ')[0] + '\\b').test(loc));
    if (who) { const b = charBase[who]; return byName[b] || SPECIAL[(ALIAS.find(([re]) => re.test(b)) || [])[1]] || byName[(ALIAS.find(([re]) => re.test(b)) || [])[1]] || null; }
  }
  // the place named first in the text wins ("Saddlestone Keep — the Kessrin Marches" → Saddlestone); ties go to the longer name
  for (const txt of [loc, army]) { if (!txt) continue;
    const low = txt.toLowerCase(), cands = [];
    for (const n of placeNames) { const i = n.length > 4 ? low.indexOf(n.toLowerCase()) : -1; if (i >= 0) cands.push([i, n.length, byName[n]]); }
    for (const [re, to] of ALIAS) { const m = txt.match(re); if (m) cands.push([m.index, m[0].length, SPECIAL[to] || byName[to]]); }
    const best = cands.filter(c => c[2]).sort((a, b) => a[0] - b[0] || b[1] - a[1])[0];
    if (best) return best[2];
  }
  return null;
}

const units = [], unplaced = [];
for (const sec of UNIT_DATA) for (const g of sec.subgroups || []) for (const c of g.cards || []) {
  const p = resolve(c.location, c.army);
  const mobile = /mobile|distributed|deployable|all fronts|embedded|kingdom-wide|travelling/i.test(c.location || '');
  const u = { id: c.id, n: c.name, br: c['data-br'] || c.branch, sec: sec.branch, grp: g.label, cls: c.className, src: c['data-src'], pill: c.srcPill, loc: c.location || '', army: c.army || '', total: c.total || '', img: c.image || '', notes: c.notes || '', mobile };
  if (p) { u.p = p.name; if (!byName[p.name]) byName[p.name] = p; } else unplaced.push(u.n + '  —  ' + u.loc);
  units.push(u);
}
const usedPlaces = Object.values(byName).filter(p => units.some(u => u.p === p.name));
const out = { generated: new Date().toISOString().slice(0, 10), places: Object.values(byName), units, geo: GEO, armies: ARMIES.map(a => ({ n: a.name, hq: a.hq, cmd: a.commander })) };
fs.writeFileSync('unit-map-data.js', '// generated by tools/unit_map.js — do not edit by hand\nconst UNIT_MAP = ' + JSON.stringify(out) + ';\n');
console.log(`units ${units.length}, placed ${units.length - unplaced.length}, at ${usedPlaces.length} places, unplaced ${unplaced.length}`);
if (process.argv.includes('-v')) unplaced.forEach(s => console.log('  ? ' + s));
