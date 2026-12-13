// Draws the formation charts for starhaven-formations.html. Run: node tools/formations.js "unit formation/formations"
// Data comes from starhaven-unit-wiki.html cards; check.js audits coverage and roles.
const fs = require('fs'), path = require('path');
const C = { // fill, stroke, text
  o1: ['#FCEBEB', '#A32D2D', '#791F1F'], o2: ['#EAF3DE', '#3B6D11', '#27500A'],
  o3: ['#E6F1FB', '#185FA5', '#0C447C'], o4: ['#EEEDFE', '#534AB7', '#3C3489'],
  o5: ['#FBEAF0', '#993556', '#72243E'], o: ['#E6F1FB', '#185FA5', '#0C447C'],
  v: ['#FAEEDA', '#854F0B', '#633806'], c: ['#E1F5EE', '#0F6E56', '#085041'],
  a: ['#FAECE7', '#993C1D', '#712B13'], s: ['#EFEFEF', '#5E5E5E', '#444444'],
  p: ['#FFF4D6', '#B08A1E', '#6B5208'], g: ['#FFFFFF', '#8A8A8A', '#555555'],
  m: ['#F3E8FA', '#7A3E9D', '#55246F'], h: ['#E8F6F8', '#2B7F8E', '#1D5963'],
};
const F = 'font-family="Helvetica, Arial, sans-serif"';
const W = 121.33333333333333;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// long labels get squeezed to the box width instead of spilling over
const fit = (t, max, w = W - 8) => t.length > max ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : '';

// Own unit-type glyphs (Total War style), drawn in a 16×16 box in the box's stroke colour.
const G = {
  sword: '<path d="M1.5 12.5 L9.5 2.5 L11 1 L10.5 3 L3 13.5 Z" fill="C"/><path d="M1 10 L4.5 13.5 M1.5 14.5 L2.5 13.5" stroke-width="1.6"/><path d="M9 8 h6.5 v3.5 q0 3 -3.25 4.5 q-3.25 -1.5 -3.25 -4.5 Z" fill="C"/>',
  spear: '<path d="M2 15 L12 5" stroke-width="1.4"/><path d="M11 3 L15 1 L13 5 Z" fill="C"/>',
  bow: '<path d="M5 1 Q15 8 5 15" fill="none" stroke-width="1.4"/><path d="M5 1 L5 15 M1 8 L14 8 M12 6 L14 8 L12 10" fill="none"/>',
  xbow: '<path d="M1 6 Q8 0 15 6" fill="none" stroke-width="1.4"/><path d="M8 3 L8 15 M1 6 L8 9 L15 6" fill="none" stroke-width="1.2"/>',
  horse: '<path d="M3 15 L3.6 10 Q1.5 9.5 1.2 12 L0.8 8.5 Q2 6.2 7 6.2 L10.5 6 L12 2.5 L13 3.4 L13.2 2 L15.5 5.2 L15 6.3 L13.4 6 L12.4 8.6 L12.8 15 L11.4 15 L11 10.6 L7 10.8 L6.2 15 L4.8 15 L5.2 10.6 Z" fill="C"/>',
  wing: '<path d="M1 12 Q6 2 15 2 Q12 5 13 6 Q10 7 11 9 Q7 9 8 11 Q4 11 1 12 Z" fill="C"/>',
  star: '<path d="M8 1 L10 6 L15 6 L11 9.5 L12.5 15 L8 11.5 L3.5 15 L5 9.5 L1 6 L6 6 Z" fill="C"/>',
  cross: '<path d="M6 1 h4 v5 h5 v4 h-5 v5 h-4 v-5 h-5 v-4 h5 Z" fill="C"/>',
  gun: '<circle cx="5" cy="12" r="3" fill="none" stroke-width="1.4"/><path d="M5 11 L15 4 L15 7 L7 13 Z" fill="C"/>',
  eye: '<path d="M1 8 Q8 1 15 8 Q8 15 1 8 Z" fill="none" stroke-width="1.3"/><circle cx="8" cy="8" r="2.4" fill="C"/>',
  dagger: '<path d="M8 0.5 L10.6 10 L5.4 10 Z" fill="C"/><path d="M3.5 10.5 h9 M8 10.5 v4.5" stroke-width="1.8"/>',
  paw: '<circle cx="8" cy="11" r="3.4" fill="C"/><circle cx="3" cy="7" r="1.7" fill="C"/><circle cx="6.3" cy="3.6" r="1.7" fill="C"/><circle cx="9.7" cy="3.6" r="1.7" fill="C"/><circle cx="13" cy="7" r="1.7" fill="C"/>',
  skull: '<path d="M8 1 Q15 1 14 8 L12 10 L12 14 L4 14 L4 10 L2 8 Q1 1 8 1 Z" fill="C"/><circle cx="5.6" cy="7" r="1.6" fill="#fff"/><circle cx="10.4" cy="7" r="1.6" fill="#fff"/>',
  hammer: '<path d="M3 2 h10 v5 h-10 Z" fill="C"/><path d="M8 7 L8 15" stroke-width="2"/>',
  ship: '<path d="M1 11 h14 L12 15 h-8 Z" fill="C"/><path d="M8 1 v10" stroke-width="1.2"/><path d="M8 2 L13 9 L8 9 Z" fill="C"/>',
  tower: '<path d="M3 15 V4 h2 v-2 h2 v2 h2 v-2 h2 v2 h2 V15 Z" fill="none" stroke-width="1.4"/><path d="M7 15 v-4 h2 v4" fill="none"/>',
  crown: '<path d="M1 13 L2 4 L5.5 8 L8 2 L10.5 8 L14 4 L15 13 Z" fill="C"/>',
  banner: '<path d="M3 1 V15" stroke-width="1.5"/><path d="M3 2 h11 l-3 3.5 l3 3.5 h-11 Z" fill="C"/>',
};
const R = [ // first match wins; tested on "name note"
  [/Aerie|Stormriders|Drake Riders|Skyhammer|Snowwing|Highbough|Glasswing|Ironwhirl|Skyship|Galehook|Disc Spotters|Skywarden|Ninth Sky Corps|aeries/, 'wing'],
  [/Fleet|hulls|Cutters|Golden Current|Tideguard|Squadron|Sea Command|ships/, 'ship'],
  [/Skeleton|Revenant|Preserved Dead|Undead|Bone Chariot|Sable Conclave/, 'skull'],
  [/Null Blades|Shadow|Greymark|Dusk|Mirova|Yami|Fang-Stalkers|Elimination|Spell-Enders|Scatter-Shot|The Web|Brand Order|Silverleaf|Whitecoat|Starshot|kill teams/, 'dagger'],
  [/Scout|Moonveil|Silent Wardens|Watch\b|Leafwalkers|Seers|Far-Walkers|Picket|Divers|Swimmers|TreeRunners|Lampriders|Cairn|Pale Dust|Low Tide|Veil Hunters|Pilots/, 'eye'],
  [/Gun|Thunder(ers|lock)|Arquebus|Cannon|Bombard|Battery|Mortar|War Wagons|Artillery|Trebuchet|Onager|Stonethrow|Scorpio|Iron Talon|Lances\b|Engines|Stone-Throwers|Iron Tide|Wrought|Titanbreaker|Bolt Carts|Snare|Siege train|Siege Crew|Bastion Fang|Ironbolt|Wall Sweeper|Mirelock|Dwarf guns/, 'gun'],
  [/Crossbow|Quarrel|Xbow|Bolt Corps|Pavise Cross/i, 'xbow'],
  [/Archer|Bow|Ranger|Kodandin|Recurve|Harpoon|Slinger|Longmark|Bramm/i, 'bow'],
  [/Bear|Rhino|Cat|Wolf|Elk|Mammoth|Elephant|Beast|RootFang|Golem|Hound|Hoarfrost|Fenrik|Moonfang|Moonhorn|Saber|Kuku|Hyena|Bull War|Reef Lancers|Colossi|Ironpack|Thunder Riders|Primal Vanguard/, 'paw'],
  [/Spear|Pike|Halberd|Glaive|Ironveil|Fang Order|Oath-Axes|Nightlance/, 'spear'],
  [/Engineer|Sapper|Miner|Tunnel|Pioneer|Towers|Rams|Glacierwalkers|Redtunnel|Pavise Shield|Shield Wall Eng|Sarang|Iron Road|Supply|Long Carry|Bearers|Harvest|Ironframe|Hush-Keepers|Reef Wardens|Aranyak|Crystal Relay|Forge Team/, 'hammer'],
];
function iconFor([name, note, kind]) {
  if (kind === 'p') return 'crown';
  if (kind === 'h') return 'cross';
  if (kind === 'm') return 'star';
  if (kind === 'g') return 'tower';
  const t = name + ' ' + note;
  for (const [re, g] of R) if (re.test(t)) return g;
  if (kind === 'v') return 'horse';
  if (/guard\b.*\d|Guard 96|Command Guard|marshal|Marshal|Sultan|Rudra|Brokk|Drogar|Talvela|Cassian|Brynhild|Syra Mael|Crest Vane|Kalina|Rhegar|Dena Veil|Edda Rensh|Koren|Rock's Five|Colors|Corwin|Rosalind|Gurn|Ilyana/.test(t)) return 'banner';
  return 'sword';
}
const glyph = (g, x, y, col) => `<g transform="translate(${x} ${y}) scale(1.2)" stroke="${col}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">${G[g].replace(/fill="C"/g, `fill="${col}" stroke="none"`)}</g>`;

function draw(f) {
  const own = f.own || 'o', out = [];
  out.push(`<text ${F} font-size="16" font-weight="bold" fill="#222" x="10" y="22">${esc(f.title)}</text>`);
  out.push(`<text ${F} font-size="11" fill="#666" x="10" y="40"${fit(f.sub, 66, 380)}>${esc(f.sub)}</text>`);
  let y = 62;
  if (f.enemy) {
    out.push(`<text ${F} font-size="11" fill="#666" x="200" y="62" text-anchor="middle">↑ enemy</text>`);
    out.push(`<line x1="10" y1="70" x2="390" y2="70" stroke="#999" stroke-width="0.8" stroke-dasharray="4 3"/>`);
    y = 90;
  }
  if (f.cols) { // column heads for wing layouts (left · centre · right)
    f.cols.forEach((t, i) => out.push(`<text ${F} font-size="10" font-weight="bold" fill="#999" x="${10 + i * (W + 8) + W / 2}" y="${y}" text-anchor="middle">${esc(t)}</text>`));
    y += 16;
  }
  for (const [label, boxes] of f.rows) {
    out.push(`<text ${F} font-size="11" fill="#666" x="10" y="${y}">${esc(label)}</text>`);
    let top = y + 10;
    boxes.forEach((b, i) => {
      if (i && i % 3 === 0) top += 46;
      if (!b) return; // empty slot keeps a wing column clear
      let [name, note, kind] = b; if (kind === 'o') kind = own;
      const [fill, stroke, txt] = C[kind], x = 10 + (i % 3) * (W + 8), cx = x + 11 + W / 2;
      const dash = kind === 'g' ? ' stroke-dasharray="3 2"' : '';
      out.push(`<rect x="${x}" y="${top}" width="${W}" height="38" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${kind === 'p' ? 1.2 : 0.6}"${dash}/>`);
      out.push(glyph(iconFor(b), x + 4, top + 9.5, stroke));
      out.push(`<text ${F} font-size="12" font-weight="bold" fill="${txt}" x="${cx}" y="${top + 12.92}" text-anchor="middle" dominant-baseline="central"${fit(name, 14, W - 30)}>${esc(name)}</text>`);
      out.push(`<text ${F} font-size="11" fill="${stroke}" x="${cx}" y="${top + 28.12}" text-anchor="middle" dominant-baseline="central"${fit(note, 17, W - 30)}>${esc(note)}</text>`);
    });
    y = top + 38 + 30;
  }
  for (const line of f.foot || []) {
    out.push(`<text ${F} font-size="10" fill="#666" x="10" y="${y - 8}"${fit(line, 72, 380)}>${esc(line)}</text>`);
    y += 14;
  }
  const leg = [[own, 'Own army'], ['p', 'Pillar, guard'], ['c', 'Corps'], ['a', 'Ally'], ['v', 'Cavalry'], ['m', 'Mage'], ['h', 'Healer'], ['s', 'Support'], ['g', 'Stays home']];
  let lx = 10; y += 4;
  for (const [k, t] of leg) {
    out.push(`<rect x="${lx}" y="${y - 9}" width="10" height="10" rx="2" fill="${C[k][0]}" stroke="${C[k][1]}" stroke-width="0.6"${k === 'g' ? ' stroke-dasharray="3 2"' : ''}/>`);
    out.push(`<text ${F} font-size="9" fill="#555" x="${lx + 13}" y="${y}">${t}</text>`);
    lx += 13 + t.length * 4.6 + 7;
  }
  const h = y + 16;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${h * 2}" viewBox="0 0 400 ${h}"><rect width="400" height="${h}" fill="#ffffff"/>${out.join('')}</svg>\n`;
}

// Every field army (1st–5th) carries this kit; drawn as boxes so healers and mages are visible.
const KIT = ['Healers, mages, countermagic (in every army)', [
  ['Apothecary Corps', 'field medics', 'h'], ['Ashen Guard', 'Combat Healers', 'h'], ['Mercy Riders', 'Ashen Guard', 'h'],
  ['Ninth Sky Battlemages', 'detachment', 'm'], ['Runebreakers', '450 · counter-magic', 'm'], ['Rune-Shield Guard', 'Null-Hunters too', 'm'],
  ['Shield Wall Engineers', 'detachment · on call', 's']]];
const KITFOOT = 'Also in every army: Iron Talon ×6 · Skywarden aerie · Dusk Corps co. · Ironpack 100 pairs · Ironveil Spear battalion + Halberdiers';
const KITFOOT2 = 'Scorpio Field Batteries (Orvin Slate) · Carroballista (cavalry) · Polybolus Repeater Corps (defence) · Thread-Runners · Projection Crystal relay · Undying Colors · Warband of the Dawnplate · Jade Crossbow + Chariot Runner contingents · Iron Road column';

const forms = [
  { file: '1-ironpass-front', own: 'o1', enemy: 1,
    title: 'Formation 1 · Ironpass Front',
    sub: '1st Field Army (Doran Ashe, ~43,400) + Ironwall + Void hunters + Ironmere + Elderwood',
    rows: [
      ['Pillars and their guards', [['Kael Varric', 'Pillar of the Wall', 'p'], ['Varn Ashclaw', "Kael's shadow", 'p'], ['Petra Allus', "Petra's Ashen Vanguard", 'p'],
                                    ['Elysia Nocturne', 'Pillar of the Veil', 'p'], ['Torak', 'with the Void Breakers', 'p'], ['Doran Ashe guard', '96 cavalry', 's']]],
      ['Air and scouts', [['Dawnwatch Aerie', '12 riders', 's'], ['Highbough Watch', 'Elderwood · air', 'a'], ['Glasswing Blades', 'Elderwood · air', 'a'],
                          ['Elderwood Leafwalkers', '1,400 · scouts', 'a'], ['Veil Seers', '14 · watch the Void', 'c']]],
      ['Front line', [['Heavy Infantry', '23,400', 'o'], ['Ironwall', '25,000 · the line holds', 'c'], ['Heavy Spearmen', '10,400', 'o'],
                      ['Ironmere Veterans', '15,600', 'a'], ['Ironmere Shock Inf', '5,200', 'a'], ['Moonblade Guard', '5,000 · Elderwood', 'a'],
                      ['Coppice Shields', 'Elderwood', 'a'], ['Silverbough Pikes', 'Elderwood', 'a'], ['Grove-Titans', 'Elderwood', 'a']]],
      ['Breach and Void hunt', [['Warbreakers', '14,400 · w/ 4th', 'c'], ['Fang Order', 'Void Breakers · beasts', 'c'], ['Brand Order', 'Void Breakers · track', 'c'],
                                ['Thornblade Dancers', '1,200 · Elderwood', 'a'], ['Grey Rite', 'Vigil Cells', 'm'], ['Roland Ashguard', 'Ironmere hero', 'a'],
                                ['Grundhammer Forge Team', '200 · Torvan Grund', 'c'], ['The Ironhold Guard', '500 · guard the swing', 'c']]],
      ['Ranged', [['Heavy Archers', '6,500', 'o'], ['Royal Archers', '2,600 · Ironmere', 'a'], ['Elderwood Longbows', '6,000', 'a']]],
      ['Flanks · cavalry', [['Royal Heavy Cav', 'left · 1,875', 'a'], ['Moonhorn Riders', '1,600 · Elderwood', 'a'], ['Assault Cavalry', 'right · 3,000', 'v'],
                            ['Moon Saber Riders', 'Elderwood', 'a'], ['Moonhorn Bowriders', 'Elderwood', 'a']]],
      ['Artillery and magic', [['Academy Battlemages', '300 · Ironmere', 'm'], ['Grove Wardens', '400 · Elderwood', 'm'], ['The Starreaders', '200 · Elderwood', 'm'],
                               ['Whitebough Circle', '5 · Elderwood', 'm'], ['Royal Engineers', '2,200 · 24 treb.', 'a'], ['Branchline Engines', 'Elderwood', 'a']]],
      KIT,
      ['Support', [['Greybough Bearers', 'Elderwood', 'a'], ['Titanbreaker Crews', 'Iron Legion', 'c']]],
      ['Holds Ironpass (does not march)', [['Wall Guard', 'Ironpass', 'g'], ['Gate Guard', 'Ironpass', 'g'], ['Bolt Corps', 'Ironpass', 'g'],
                                           ['Siege Crew', 'Ironpass', 'g'], ['Fort Titan Battery', 'Iron Legion', 'g'], ['Void Siege Battery', '8 platforms', 'g'],
                                           ['Bastion Fang', 'fortress guns', 'g'], ['Ironbolt Batteries', 'walls', 'g'], ['Wall Sweeper', 'fixed guns', 'g'],
                                           ['Stoneward Guardian', 'third-ring vault', 'g']]],
    ], foot: [KITFOOT, KITFOOT2] },

  { file: '2-northern-front', own: 'o2', enemy: 1, cols: ['WEST WING', 'CENTRE', 'EAST WING'],
    title: 'Formation 2 · Northern Front',
    sub: '2nd Field Army (Clea Halvorsen, ~45,000) + Stonemark (W) + Frostspire + Highland and Vanari (E)',
    rows: [
      ['Pillar and commanders', [['Brokk Graniteborn', 'Command Guard 36', 'a'], ['Aurelia Vex', 'Pillar of the Sky', 'p'], ['Drogar Stonefang', 'Highland clans', 'a'],
                                 ['Oskari Talvela', 'Frostspire marshal', 'a'], ['Clea Halvorsen guard', '96 cavalry', 's'], ['Rudra Vanar', 'Vanari', 'a']]],
      ['Air and scouts', [['Ironwhirl Squadron', '20 gyrocopters', 'a'], ['Stormriders', '96 · War Griffins', 'c'], ['Snowwing Riders', '60 · Frostspire', 'a'],
                          ['Whitecoat Stalkers', '400 · Frostspire', 'a'], ['Veilwatch Aerie', '12 riders', 's'], ['Vanari TreeRunners', '2,000', 'a']]],
      ['Skirmish screen', [['Goblin Skirmishers', '2,600', 'a'], ['Northern Slingers', '2,500', 'o'], ['Goblin Ambush Xbows', '690', 'a']]],
      ['Front line', [['Stonemark Bulwark', '3,750', 'a'], ['Coldmarch Ironline', '4,375 · Maren Coldhand', 'o'], ['Blackfang Shieldguards', '1,500 · anchor', 'a'],
                      ['Ironbreakers', '6,250 · Stonemark', 'a'], ['Medium Infantry', '15,600', 'o'], ['Vanari Warriors', '4,000', 'a'],
                      ['Longbeards', '2,500 · Gram Stons', 'a'], ['Frostspire Winter Guard', '12,000', 'a'], ['Redspire Clan', '3,250 · Kraag', 'a'],
                      ['Highcairn Oathguard', '1,500', 'a'], ['Light Infantry', '10,400', 'o'], ['Blue Orc Clan', '5,200', 'a'],
                      ['Deepwell Wellwardens', '1,200', 'a'], ['Icecrown Guard', '1,000', 'a'], ['Ancestor Guard', '960', 'a'],
                      ['Lanternhold Lamp-Guard', '900', 'a'], ['Rimeguard Axe-Bows', '4,000', 'a'], ['Shrinkhal', 'Vanari champion', 'a']]],
      ['Shock (second wave)', [['Hammerers', '1,000 · Stonemark', 'a'], ['Gauntlet Army', '15,600 · Vrakas Stonehide', 'c'], ['Mountain Berserkers', '1,800', 'a'],
                               ['The Shamesworn', '300', 'a'], ['Ashrunners', '3,600 · w/ 4th', 'c'], ['Half-Orc Barbarians', '3,900 · Vurd Shatterknee', 'a'],
                               ['Brak Graymaw', 'Bulwark champion', 'a'], ['Beastmen Berserkers', '720 · Northern Wilds', 'c'], ['Avalanche Breakers', '1,800', 'a'],
                               ['Frostborn Wardens', '200', 'a'], ['The Hoarbacks', '~150', 'a'], ['Red-Skinned Troll Tribe', '1,000', 'a'],
                               null, ['Ashpaw Volunteers', '1,875 · Gauntlet', 'c'], null,
                               null, null, ['Ogre Brutes', '500 · gate breakers', 'a'],
                               null, null, ['Vanari Shock Inf', '1,000 · Elites 100', 'a'],
                               null, null, ['Baboon Vanari', '500', 'a']]],
      ['Ranged and guns', [['Quarrelers', '1,875 · crossbows', 'a'], ['Archers', '5,200', 'o'], ['Hobgoblin Warbow', '3,900', 'a'],
                           ['Thunderers', '750 · Stonemark', 'a'], ['Frostlock Gunners', '1,500', 'a'], ['The Kodandin', '1,500 · Vanari', 'a']]],
      ['Flanks · cavalry', [['Kuku Gunriders', '3,000 · Stonemark', 'a'], ['Silver Swan North', 'lance · xbow · pursuit', 'v'], ['Dawnlancers', 'First · Second · Third Lance', 'v'],
                            ['Aurora Lancers', '800 · Frostspire', 'a'], ['Light Cavalry', '2,500', 'v'], ['Windlance Cavalry', '1,125 · Irae Duskwind', 'v'],
                            null, ['Dawnrunner Stable', 'Dawnlancer remounts', 'v'], null,
                            null, null, ['Hyena Riders', '1,500', 'a'],
                            null, null, ['Bull War Riders', '750', 'a'],
                            null, null, ['Thunder Riders', '600 · Vanari', 'a']]],
      ['Artillery and magic', [['Ironfort War Wagons', '50 · Stonemark', 'a'], ['Saga Rimvald', 'Archmage', 'm'], ['Stonefang Shamans', '92', 'm'],
                               ['Old Forge Runewrights', '24', 'm'], ['Frostspire Ice-Mages', '300', 'm'], ['Exorcist Knights', '720 · Holy Knights', 'm'],
                               ['Rime-Mortar Sleds', '30', 'a'], ['Vesna Kallio', 'the Frostcaller', 'm'], null]],
      KIT,
      ['Engineers and healers', [['Mountain Engineers', '460', 'a'], ['Glacierwalkers', '24', 'a'], ['Aranyak', 'Vanari support', 'a'],
                                 ['Ice-Sappers', '700 · Coldhollow', 'a'], ['Highfold Mercy', '60 elk · Ashen Guard', 'h'], ['Sarang', 'Vanari engineer', 'a'],
                                 ['Deep-Miners', '1,800 · Brightseam', 'a'], ['Old Hoarfrost', 'Frostspire beast', 'a'], null]],
      ['Holds Frosthold (does not march)', [['Mountain Skirmishers', 'Frosthold', 'g'], ['IceBreakers', 'Frosthold', 'g'], ['Snowtusk Cavalry', 'Frosthold', 'g'],
                                            ['Ranger Companies', 'Frosthold', 'g'], ['Frosthold Void Co.', '300', 'g'], ['Northern Militia', 'Frosthold', 'g'],
                                            ['Frostcleave Guardian', 'vault', 'g'], ['Bjorr Runebane', 'Bearkin settlement', 'g']]],
    ], foot: [KITFOOT, KITFOOT2] },

  { file: '3-east-and-dunes', own: 'o3', enemy: 1,
    title: 'Formation 3 · East and the Dunes',
    sub: '3rd Field Army (Haldor Rock, 56,000) + Holy Knights + Ashen Guard + Karath · Eastlamp to Sancthaven',
    rows: [
      ['Pillar and commanders', [['Seraphine Mire', 'Pillar of the Heart', 'p'], ['Brynhild Voss', 'Holy Knights', 'c'], ['Rashid al-Kavar', 'Sultan of Karath', 'a'],
                                 ["Rock's Five", 'Crown-paid', 'c'], ['Brek Tane Guard', '96 infantry', 's'], ['Samir al-Dusk Guard', '48', 'a']]],
      ['Air and scouts', [['Stormwatch Aerie', '12 riders', 's'], ['The Lampriders', '144 · patrols', 'v']]],
      ['Front line', [['Heavy Infantry', '26,000', 'o'], ['Heavy Spearmen', '10,400', 'o'], ['Pikemen', '7,800', 'o'],
                      ['Dawn Templars', '10,000 · Holy Knights', 'c'], ['Saintguard', '3,600 · Holy Knights', 'c'], ['Ashen Battle Wardens', 'Ashen Guard', 'h'],
                      ['Desert Sword, Shield', '26,000 · Karath', 'a'], ['Desert Spearmen', '19,500 · Karath', 'a'], null]],
      ['Ranged', [['Crossbowmen', '6,500', 'o'], ['Ashbow Archers', '5,200', 'o'], ['Pyrelight Archers', '600 · Holy Knights', 'c'],
                  ['Desert Archers', '15,600 · Karath', 'a']]],
      ['Flanks · cavalry', [['Recurve Company', 'of the Third · 500', 'v'], ['Silver Swan East', 'lance · xbow · pursuit', 'v'], ['Radiant Cavaliers', '1,440 · Holy Knights', 'v'],
                            ['Desert Cavalry', '2,500 · Karath', 'a'], ['Fighting Camelknights', '1,250 · Karath', 'a'], ['Desert Chariots', '250 · Karath', 'a']]],
      ['Beasts, artillery, magic', [['Karath Mammoths', '50 · towers', 'a'], ['War Elephants', '63 · Karath', 'a'], ['Battlemage Co.', 'raising', 'm'],
                                    ['Zafir', 'Karath mage', 'm'], ['Relic Wardens', '720 · Holy Knights', 'm'], ['Ashen Exorcists', 'Ashen Guard', 'h']]],
      KIT,
      ['Holds the east coast (does not march)', [['Dawncliff Shore Watch', 'sea fortress', 'g'], ['Sea Cannon Crew', 'Dawncliff', 'g'], ['Harbour Chain Guard', 'Dawncliff', 'g'],
                                                 ['Forgehaven Coastal Watch', '1,400', 'g'], ['Sandwake Riders', '600 · Dunewatch', 'g'], ['Mirelock Cannons', 'trials · Eastlamp', 'g']]],
    ], foot: [KITFOOT, KITFOOT2] },

  { file: '4-central-reserve', own: 'o4', enemy: 1,
    title: 'Formation 4 · Central Field Reserve',
    sub: '4th Field Army (Veyra Tal, ~30,400) + four Pillars + Greenveil · Starhold, goes anywhere',
    rows: [
      ['Pillars and their guards', [['Thorin Blackroot', 'Pillar of the Land', 'p'], ['Lyria Valen', 'Pillar of the Eye', 'p'], ['Velkan Drake', 'Pillar of the Mind', 'p'],
                                    ['Sylvaine Duskroot', "Thorin's guard", 'p'], ['Kiyu Otari', "Lyria's guard", 'p'], ['Nyx Ravel', 'Pillar of Secrets', 'p'],
                                    ['Dena Veil', 'Greenveil', 'a'], ['Veyra Tal guard', '96 cavalry', 's'], ["Koren's Guard", '36 · Dawnsteel', 'c']]],
      ['Air', [['Ironwatch Aerie', '12 riders', 's'], ['Drake Riders', '216 · Ninth Sky', 'c'], ['Spire Disc Spotters', '140 · Vaelmark', 'c']]],
      ['Scouts (out first)', [['Moonveil Wardens', '5,000 · Silent Wardens', 'c'], ['Starshot Rangers', '52', 'c'], ['The Far-Walkers', '80 · screen', 'c'],
                              ['Feral Hunters', '345 · Primal Vanguard', 'c']]],
      ['Front line', [['Medium Infantry', '13,000', 'o'], ['Halberdiers', '5,000', 'o'], ['Light Infantry', '7,800', 'o'],
                      ['Woodborn Guardians', '1,000 · Root-Watcher Sylen', 'c'], ['Stoneclaw Brutes', '2,500', 'c'], ['Warden Infantry', '2,600 · Greenveil', 'a'],
                      ['Glaive Formation', '720 · Dawnsteel', 'c'], ['Longblade Strike', '600 · Dawnsteel', 'c'], ['Spire Guard', '2,400 · guns escort', 'c']]],
      ['Ranged', [['Heavy Crossbowmen', '4,550', 'o'], ['Warden Archers', '1,950 · Greenveil', 'a'], ['Dawnbow Archers', '375 · Dawnsteel', 'c'],
                  ['Tower Crossbowmen', '1,800 · Vaelmark', 'c']]],
      ['Cavalry and beasts', [['Ironmane Lancers', '600 + 360 reserve · Dresh', 'v'], ['Silver Swan West', 'lance · xbow · pursuit', 'v'], ['Silver Moon Elk', '188 riders', 'v'],
                              ['War Bear Corps', '1,250 bears', 'c'], ['Mosshorn Rhinos', '75', 'c'], ['Thornfang Cats', '188', 'c'],
                              ['The RootFang', '180 · Fenrik', 'c'], ['Forest Golems', '28', 'c'], ['Dire Wolf Handlers', '230 · Greenveil', 'a'],
                              ['Forest Elk Cavalry', 'Greenveil', 'a']]],
      ['Artillery and magic', [['Arcane Artillery', '1,875 · Kai', 'm'], ['Arcane Cannon Corps', '875 · Vaelmark', 'm'], ['Rootcaller Shamans', '138', 'm'],
                               ['Ninth Sky Battlemages', '4,550 · home of all dets.', 'm'], ['Spire Pioneers', '600 · engineers', 'c'], null]],
      ['Special forces (Silverleaf, Null Blades)', [['Command Elimination', '120', 'c'], ['The Fang-Stalkers', '120', 'c'], ['The Spell-Enders', '120', 'c'],
                                                    ['The Scatter-Shot', '120', 'c'], ['The Evenmere Guard', 'Silverleaf HQ', 'c'], ['Null Blades', '575 · Greymark 80', 'c'],
                                                    ['Yami Holloway', 'with Dawnsteel', 'c'], ['Mirova', 'Null Blades', 'c'], null]],
      KIT,
      ['Healers', [['Hearthveil Healers', '240 · Vaelmark', 'h']]],
      ['Holds Greenveil (does not march)', [['Sentinel Guards', '1,440', 'g']]],
    ], foot: ['Warbreakers and Ashrunners are shared with the 1st and 2nd: the 4th takes them when it goes in as the hammer.', KITFOOT, KITFOOT2] },

  { file: '5-southern-front', own: 'o5', enemy: 1,
    title: 'Formation 5 · Southern Front',
    sub: '5th Field Army (Edda Rensh, ~24,000) + Silverhorn + Eldridge + Sable Conclave · Goldwake',
    rows: [
      ['Commanders and guards', [['Sister-Commander Edda Rensh', 'Dawnplate Guard 96', 's'], ['Cassian Silverhorn', 'Lord-Marshal', 'a'], ['Ser Corwin Leonhart', 'Silverhorn', 'a'],
                                 ['Rosalind Thornfield', 'Silverhorn', 'a'], ['Gurn Bramblefist', 'Silverhorn', 'a'], ['Arch-Necromancer\'s Undead Guard', '230 · Sable', 'a']]],
      ['Air and scouts', [['Sunwatch Aerie', '12 riders', 's'], ['Cairn Riders', '60', 'c'], ['Pale Dust Co.', '36', 'c'], ['Low Tide Co.', '80', 'c'],
                          ['Veil Hunters', '138 · Lumenfield', 'c']]],
      ['Skirmish screen', [['Light Infantry', '3,000', 'o'], ['Southern Slingers', 'sling line', 'o'], ['Willowmere Rangers', '2,500 · Wrenna', 'a']]],
      ['Front line', [['Heavy Infantry', '2,500', 'o'], ['Medium Infantry', '6,000', 'o'], ['Spearmen', '4,000', 'o'],
                      ['Verdant Spearguard', '4,000', 'a'], ['Silverhorn Blades', '2,500', 'a'], ['S. Frontier Guard', '2,000', 'o'],
                      ['Eldridge Infantry', '36,000', 'a'], ['Skeleton Infantry', '20,700 · Sable', 'a'], ['Preserved Dead', '15,000 · Sable', 'a']]],
      ['Ranged and guns', [['Archers', '2,000', 'o'], ['Crossbowmen', '3,000', 'o'], ['Thunderlock Gunners', '800 guns', 'o'],
                           ['Eldridge Rangers', '12,000', 'a']]],
      ['Flanks · cavalry', [['Heavy Lancers', '600', 'v'], ['Light Cavalry', '1,500', 'v'], ['Silver Swan South', 'lance · xbow · pursuit', 'v'],
                            ['Eldridge Cavalry', '16,000', 'a'], ['Revenant Knights', '2,300 · Sir Obinna', 'a'], ['Bone Chariots', '460 · Sable', 'a']]],
      ['Artillery and magic', [['Bolt Carts', '36 carts', 'o'], ['Bombard Battery', '12', 'o'], ['Snare Battery', '24', 'o'],
                               ['Mage Company', '240', 'm'], ['Sunspire Battlemages', '1,000 · Elowen', 'm'], ['Ashveil Reapers', '240 · Lumenfield', 'c']]],
      KIT,
      ['Healers and supply', [['Field Healers', '320 · 40 mage-healers', 'h'], ['Harvest Corps', '4,000 · Eldridge', 'a']]],
      ['Holds the south (does not march)', [['The Grasswatch', '720 · Saddlestone', 'g'], ['Saltreach Garrison', '900 · Kazra Tidewall', 'g'], ['The Last Fare', 'Saddlestone', 'g'],
                                            ['Hollow Order', 'Void Breakers · rifts', 'g'], ['Seal Order', 'Void Breakers', 'g'], ['Magmafall Guardian', 'Lumenfield vault', 'g']]],
    ], foot: ['Lumenfield has its own Void fractures, so the Void Breakers\' Hollow and Seal Orders stay there; Fang and Brand go north to Ironpass.', 'No Grey Rite cells here: the wiki posts them to the 1st–4th only.', KITFOOT, KITFOOT2] },

  { file: '6-sea-command', own: 'o', enemy: 0,
    title: 'Formation 6 · Sea Command',
    sub: 'Admiral Syra Mael + Crest Vane · Starhaven navy + sea allies · both coasts and the Saltreach',
    rows: [
      ['Command', [['Syra Mael', 'Admiral · Tideguard', 's'], ['Crest Vane', 'Thalassian League', 'a'], ['Odessa Kalina', 'Tidebreakers', 'c']]],
      ['Battle fleet', [['Dawnfleet', 'flagships', 'o'], ['Dawncliff Ramships', '60 hulls', 'o'], ['Stormcaller Bombards', '50 hulls', 'o'],
                        ['Cinderwake Fireships', '30 hulls', 'o'], ['First Fleet', 'Thalassian', 'a'], ['Second Fleet', 'Seren Vane', 'a'],
                        ['The Golden Current', '180 ships', 'a'], ['Mirren Cutters', '70 cutters', 'a'], ['Naval Artillery', 'Thalassian', 'a']]],
      ['Scouts, patrol, lift', [['Swiftwake Scouts', '40 hulls', 'o'], ['The Tideguard', '100 patrol boats', 'o'], ['Lanthorn Squadron', '8 · Skerrow', 'o'],
                                ['Tideborn Transports', '60 hulls', 'o'], ['Avarakai Skyships', '18 · Skyward Isles', 'a'], ['Seal-Kin Pilots', 'Coral', 'a']]],
      ['Marines and landing force', [['Tidebreaker Corps', '3,500 Dawncliff', 'c'], ['Tidebreakers W', '1,500 Saltmere', 'c'], ['Marine Boarding', 'Thalassian', 'a'],
                                     ['Federation Harbour Marines', '22,000 · Golden Coast', 'a'], ['Island Muster', '14,000 · Mirren', 'a'], ['Crown Reef Guard', '2,400 · Coral', 'a'],
                                     ['Undertide Spears', '1,800 · Coral', 'a'], ['Hippo-Kin Guard', 'Coral', 'a'], ['Reef Lancers', '400 · Coral', 'a'],
                                     ['Giant Warriors', '120 · Varathos', 'a'], ['Basalt Causeway Blades', '2,000 · Varathos', 'a'], ["Kira's Household", '12 · Varathos', 'a'],
                                     ['Galehook Flight', '300 · Skyward', 'a']]],
      ['Ranged and guns', [['Guild Arquebusiers', '8,000 · Golden Coast', 'a'], ['Gun Guild Bombards', '60', 'a'], ['Mirren Harpooners', '2,500', 'a'],
                           ['Stone-Throwers', '30 · Varathos', 'a']]],
      ['Sea mages and scouts', [['Runebreakers', '450 · on the flagships', 'm'], ['Arcanum Tidewatch', 'Saltmere', 'm'], ['Tidecallers', '90 · Coral', 'm'], ['Stormglass Callers', '60 · Skyward', 'm'],
                                ['Lantern Swimmers', '500 · Coral', 'a'], ['Gannet Divers', '200 · Skyward', 'a']]],
      ['Healers and support', [['Apothecary det.', 'ship surgeons', 'h'], ['Reef Wardens', '300 · Coral', 'a'], ['Hush-Keepers', 'Varathos', 'a'],
                               ['The Long Carry', '600 · Varathos', 'a']]],
      ['Holds the ports (does not sail)', [['Gold Quay Guard', '1,600 · Saltmere', 'g'], ['Sealstone Watch', '800 · Skerrow', 'g'], ['Harbor Garrisons', 'Thalassian', 'g'],
                                           ['Sea-State Island Garrisons', 'Thalassian', 'g']]],
    ], foot: ['Jobs: carry Ironmere to Dawncliff · screen the Saltreach for the 5th · land Eldridge · watch both coasts.'] },

  { file: '7-grand-reserve', own: 'o', enemy: 0,
    title: 'Formation 7 · Grand Reserve',
    sub: 'Rayden Cale + Grand Marshal Rhegar Thorne · Starhold · sent only where a front breaks',
    rows: [
      ['Pillars and their guards', [['Rayden Cale', 'Pillar of the Dawn', 'p'], ['Bob Vale', 'Pillar of the Bond', 'p'], ['Cain Drakhar', 'Pillar of Iron', 'p'],
                                    ['Caedran Morveil', "Rayden's guard", 'p'], ['Rhoswen Halloway', "Bob Vale's guard", 'p'], ['Rhegar Thorne', 'Grand Marshal', 's'],
                                    ['The Dawnguard', '480 · Daven Holt', 'c'], ['Crown Shadows', '80 · with Rayden', 'c'], ['Elyndra Valeheart', 'Crown mage', 'm'],
                                    ['Bramm Calder', 'Crown archer', 'c'], ["Vale's Voice", '10 · soul-link', 'm'], ['Vespera Drakewynn', 'commands Black Charge', 'c']]],
      ['House Sanguinar (rides with the Crown)', [['Ilyana Sanguinar', 'Rayden\'s partner', 'a'], ['Ebon Shieldwall', '800', 'a'], ['Nightlance Cohort', '450', 'a'],
                                                 ['Sanguine Lancers', '300', 'a'], ['Duskbow Corps', '300', 'a'], ['Moonfang Pack', '150', 'a']]],
      ['Hammer', [['Black Charge', '1,440 cataphracts', 'v'], ['Iron Tide', '350 tanks', 'c'], ['Ironframe Corps', '1,080', 'c'],
                  ['The Wrought', '12 · Rayden must authorise', 'c'], ['Closing Wings', '1,920', 'v'], ['Requiem Wardens', '600', 'v'],
                  ['Ashstride Warband', '500', 'v'], ['Aethran Colossi', '27 · Saltmere', 'c'], ['Red Bone Cavalry', '1,500 · hired', 'v']]],
      ['Reserve infantry', [['Black Bastions', '3,600', 'c'], ['The Doomcleavers', '1,200', 'c'], ['The Oath-Axes', '600', 'c'],
                            ['The Ember Company', '600', 'c'], ['Shieldline', '800 · Hammerguard', 'c'], ['Cinderhand', '400 · Hammerguard', 'c'],
                            ['The Reedwalkers', '1,500 · Koa Ashcord', 'c'], ['Iron Reavers', '1,000 · hired', 'c'], null]],
      ['Ranged, air, fire', [['Bowmen of Last Hollow', '1,800', 'c'], ['The Longmark', '75 · snipers', 'c'], ['Skyhammer', '60 · drakes, griffins', 'c'],
                             ['Drakekin Pyromancers', '240', 'm'], ['Skymark Corps', '12–18', 'm'], ['Skyhunter Lances', '6 launchers', 'c'],
                             ['Forgepact Battery', '480 · cannon, mortar', 'c']]],
      ['Beasts', [['Mammoth Corps', '88', 'c'], ['War Elephant Corps', '56', 'c']]],
      ['Siege train (to whichever front needs it)', [['Trebuchet Battery', 'Ironveil', 's'], ['Onager Battery', 'Stonecast', 's'], ['Stonethrow Corps', '75 crews', 's'],
                                                    ['Siege Towers', '12 · Rampart', 's'], ['Battering Rams', '6 · Ramhead', 's'], ['Tunnel Assault', '1,000 · Groundbreaker', 's'],
                                                    ['Redtunnel Corps', '400 · Rusk', 's'], ['Pavise Shield Corps', '2,000', 's'], ['Shield Wall Engineers', '1,000', 's']]],
      ['Scouts and intelligence', [['Picket Scouts', '150', 'c'], ['The Web', 'all capitals', 'c'], ['The Shadow Court', 'noble courts', 'c'],
                                   ['Crystal Relay', '10 operators', 'm']]],
      ['Healers and counter-magic', [['Apothecary reserve', 'Corps HQ', 'h'], ['Ashen Guard reserve', 'Sancthaven', 'h'], ['Runebreakers', '900 · last 900 of 3,600', 'm']]],
      ['Hire pool (on contract)', [['Skyspear Valkyries', '900 · Marika Goldspear', 's'], ['Shields of Lumenfield', '1,100', 's'], ["Petra's Vanguard", '150 · see F1', 's'],
                                   ['Silverchain Mages', '92', 'm'], ['Void Hounds', '69', 's'], ['The Unbroken Line', '140', 's'],
                                   ['Talon & Hex', '2', 's'], ['Barek Kade', 'shock', 's'], ['Lyss Anven', 'archer', 's']]],
      ['Holds Starhold (does not march)', [['Stormreach Guardian', 'Reserve vault', 'g'], ['The Silver Shields', '300 · Rhegar\'s guard', 'g']]],
    ], foot: ['Solo Legends (Aruksha, Tharos Avarakai) go wherever the hunt or the storm is; they are not tied to a formation.'] },

  { file: '8-open-ground-battle', own: 'o', enemy: 1, cols: ['LEFT WING', 'CENTRE', 'RIGHT WING'],
    title: 'Open-ground battle · two formations together',
    sub: 'Template: any two neighbouring formations meet the enemy in open country (example: 1st + 4th)',
    rows: [
      ['Out first (scouts, air)', [['Silent Wardens', 'Moonveil screen', 'c'], ['Skywarden aeries', '2 aeries', 's'], ['Far-Walkers', 'forward screen', 'c'],
                                   ['Stormriders', 'hunt enemy air', 'c'], ['Drake Riders', 'strike layer', 'c'], ['Null Blades', 'kill officers early', 'c']]],
      ['Skirmish line', [['Slingers', 'whichever army has them', 'o'], ['Light Infantry', '4th', 'o4'], ['Scatter-Shot', 'Silverleaf', 'c']]],
      ['Main line', [['Heavy Spearmen', '1st · anti-cavalry', 'o1'], ['Ironwall', 'the anchor', 'c'], ['Halberdiers', '4th', 'o4'],
                     ['Ironveil Spears', 'battalion per army', 'c'], ['Heavy Infantry', '1st', 'o1'], ['Medium Infantry', '4th', 'o4']]],
      ['Ranged behind the line', [['Heavy Archers', '1st', 'o1'], ['Arcane Artillery', 'opens the battle', 'm'], ['Heavy Crossbowmen', '4th', 'o4'],
                                  ['Scorpio Batteries', 'per regiment', 's'], ['Battlemages', 'both armies', 'm'], ['Runebreakers', 'stop enemy casters', 'm']]],
      ['Wings (cavalry)', [['Assault Cavalry', '1st', 'v'], null, ['Ironmane Lancers', '4th', 'v'],
                           ['Silver Swan', 'regional corps', 'v'], null, ['Beast corps', 'bears, rhinos, cats', 'c']]],
      ['Breakthrough (held back)', [['Warbreakers', 'break the line', 'c'], ['Black Charge', 'if Rayden releases it', 'v'], ['Ashrunners', 'pour into the gap', 'c']]],
      ['Healers and kit', [['Apothecary', 'behind each wing', 'h'], ['Ashen Guard', 'Combat Healers', 'h'], ['Mercy Riders', 'pull out the wounded', 'h'],
                           ['Iron Talon', '12 batteries', 's'], ['Iron Road', 'one supply column', 's'], ['Undying Colors', 'rally standards', 's']]],
      ['Command', [['Army 1 marshal', 'left', 's'], ['Senior marshal', 'commands both', 'p'], ['Army 2 marshal', 'right', 's']]],
    ], foot: ['Rule: the senior marshal (or the Pillar present) commands; each army keeps its own wing and its own healers.',
              'Allies take the wing next to their home border; mixed units never share one block of the line.'] },

  { file: '9-grand-battle-line', own: 'o', enemy: 1, cols: ['LEFT WING', 'CENTRE', 'RIGHT WING'],
    title: 'Grand Battle Line · everyone on one field',
    sub: 'All five field armies, the corps and every ally in one line · Rayden + Rhegar Thorne command',
    rows: [
      ['Air', [['Stormriders', 'Aurelia Vex', 'c'], ['Ninth Sky Corps', 'Velkan Drake', 'c'], ['Skyhammer', 'Skyward skyships', 'c'],
               ['Ironwhirl', 'Stonemark gyros', 'a'], ['Skywarden', '5 aeries', 's'], ['Snowwing Riders', 'Frostspire', 'a']]],
      ['Scouts and kill teams', [['Silent Wardens', 'Lyria Valen', 'c'], ['Null Blades', 'Nyx Ravel', 'c'], ['Silverleaf', '4th squads', 'c']]],
      ['Skirmish screen', [['2nd Army slingers', '+ goblins', 'o2'], ['Vanari TreeRunners', 'Kodandin bows', 'a'], ['5th light troops', '+ Willowmere', 'o5']]],
      ['Main line', [['2nd Field Army', 'north troops', 'o2'], ['1st Field Army', '+ Ironwall · centre', 'o1'], ['3rd Field Army', '56,000 · hold', 'o3'],
                     ['Stonemark Holds', 'dwarf shield wall', 'a'], ['Holy Knights', 'Dawn Templars', 'c'], ['Karath', 'sword, spear', 'a'],
                     ['Frostspire', 'Winter Guard', 'a'], ['Ironmere', 'veterans', 'a'], ['Eldridge', '36,000 infantry', 'a'],
                     ['Highland clans', 'orc, troll, ogre', 'a'], ['Elderwood', 'Moonblade Guard', 'a'], ['Sable Conclave', 'dead hold ground', 'a']]],
      ['Second line', [['Gauntlet Army', 'beastmen', 'c'], ['4th Field Army', 'mobile reserve', 'o4'], ['5th Field Army', '+ Silverhorn', 'o5'],
                       ['Ashrunners', 'gap runners', 'c'], ['Primal Vanguard', 'Thorin · beasts', 'c'], ['Warbreakers', 'breach', 'c']]],
      ['Ranged and artillery', [['Elderwood Longbows', '6,000', 'a'], ['Arcane Artillery', '+ Arcane Cannon', 'm'], ['Desert Archers', '15,600 · Karath', 'a'],
                                ['Dwarf guns', 'Thunderers, wagons', 'a'], ['Siege train', 'Grand Reserve', 's'], ['Gun Guild Bombards', 'Golden Coast', 'a']]],
      ['Cavalry wings', [['Dawnlancers', '+ Windlance', 'v'], null, ['Eldridge Cavalry', '16,000', 'a'],
                         ['Silver Swan N + W', 'regional corps', 'v'], null, ['Silver Swan S + E', '+ Karath horse', 'v'],
                         ['Kuku Gunriders', '+ Aurora Lancers', 'a'], null, ['Revenant Knights', 'Sable', 'a']]],
      ['Hammer (held back)', [['Ironmane Lancers', 'Dresh', 'v'], ['Black Charge', 'Vespera', 'v'], ['Iron Tide', 'Cain Drakhar', 'c'],
                              null, ['House Sanguinar', 'Ilyana', 'a'], null]],
      ['Magic and healing', [['Battlemage dets.', 'every army', 'm'], ['Runebreakers', '3,600 · counter-magic', 'm'], ['Ice-Mages', 'Frostspire', 'm'],
                             ['Ashen Guard', 'Seraphine Mire', 'h'], ['Apothecary Corps', 'every army', 'h'], ['Hearthveil Healers', 'Vaelmark', 'h']]],
      ['Command', [['Kael Varric', 'the line', 'p'], ['Rayden Cale', 'Dawnguard · Bob Vale', 'p'], ['Rhegar Thorne', 'Grand Marshal', 's']]],
      ['Stays out of this field', [['Sea Command', 'holds the coasts', 'g'], ['All garrisons', 'forts stay held', 'g'], ['Elysia Nocturne', 'Void watch, Lumenfield', 'g']]],
    ], foot: ['Left = northern forces, right = southern and desert forces, so every ally stands on the side nearest its home.'] },
];

if (require.main === module) {
  const OUT = process.argv[2];
  fs.mkdirSync(OUT, { recursive: true });
  // formations already redrawn as battle maps by tools/battlemap.js are no longer drawn here
  const REPLACED = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  for (const f of forms.filter(f => !REPLACED.has(f.file.split('-')[0]))) {
    const svg = draw(f);
    if (svg.includes('undefined')) throw new Error('bad box in ' + f.file);
    fs.writeFileSync(path.join(OUT, `starhaven-formation-${f.file}.svg`), svg);
    console.log('wrote', f.file);
  }
}
module.exports = { forms, KITFOOT, KITFOOT2, G };
