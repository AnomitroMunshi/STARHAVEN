const FIFTH_ARMY_WHEAT = `<path d="M8 16C6 13 4.5 9 3 5" fill="none" stroke="#8f5b24" stroke-width=".7"/>
        <path fill="#8f5b24" d="M4 8C1.7 7.7 1.5 6.2 1.5 5.4 3.1 5.8 3.8 6.7 4 8Zm.9 2.4C2.5 10 2 8.9 2 8.1c1.6.2 2.7 1 2.9 2.3Zm1.2 2.4c-2.4-.1-3.1-1.4-3.3-2.1 1.7.1 2.9.8 3.3 2.1Zm1.3 2.3c-2.5-.1-3.3-1.3-3.6-2 1.6 0 3 .7 3.6 2ZM3.5 6.8C2.4 5.9 2.3 4.6 2.6 3.5c1.3.8 1.5 2.1.9 3.3Zm.9 2.1c-.9-1.4-.7-2.7.2-3.7.9 1.1.8 2.5-.2 3.7Zm1.1 2.4c-.8-1.5-.6-2.8.4-3.8.8 1.2.7 2.6-.4 3.8Zm1.2 2.3c-.7-1.4-.4-2.8.6-3.7.7 1.1.5 2.6-.6 3.7Z"/>`;

// The standards follow the infantry portraits.
const FIELD_ARMY_HERALDRY = {
  1: {
    field: "#18283b",
    trim: "#cba258",
    charge: `<path fill="#e4bc6c" d="m10 1 1.3 6.1L15 4.5l-2.3 4.2L19 10l-6.3 1.3 2.3 4.2-3.7-2.6L10 19l-1.3-6.1L5 15.5l2.3-4.2L1 10l6.3-1.3L5 4.5l3.7 2.6Z"/>
      <path fill="none" stroke="#8e6537" stroke-width=".45" d="M10 2v16M2 10h16M5.5 5.5l9 9m0-9-9 9"/>`
  },
  2: {
    field: "#263a2a",
    trim: "#b8b9a4",
    charge: `<path fill="#bdc6be" d="M4.7 6C-.8 12 4 17.4 10 16.5 16 17.4 20.8 12 15.3 6c2.7 5.7-1.3 8-5.3 8S2 11.7 4.7 6Z"/>
      <path fill="#e3e7df" d="M9.4 1.5h1.2v2.1h2.3v1H11v11.3l-1 2.6-1-2.6V4.6H7.1v-1h2.3Z"/>`
  },
  3: {
    field: "#1c3042",
    trim: "#b6b3a4",
    charge: `<path fill="#c0bfb5" d="M8 2h1.3v1.7h1.4V2H12v3h3v2h-2v1.7c3.7 1 5.9 4 5.9 8.2-2.8-2.6-4.5-3.2-6.9-3.2v2.1L10 19l-2-3.2v-2.1c-2.4 0-4.1.6-6.9 3.2 0-4.2 2.2-7.2 5.9-8.2V7H5V5h3Z"/>
      <path fill="none" stroke="#50585d" stroke-width=".6" d="M10 6v10M2 14q8-7 16 0M4 10l1 2m2-3 .5 2m5.5-2-.5 2m3.5-1-1 2"/>`
  },
  4: {
    field: "#222832",
    trim: "#c7b181",
    charge: `<circle cx="10" cy="10" r="6.1" fill="none" stroke="#aa9063" stroke-width=".9"/>
      <path fill="#e3d0a5" d="m10 1 1.5 7.5L19 10l-7.5 1.5L10 19l-1.5-7.5L1 10l7.5-1.5Z"/>
      <path fill="none" stroke="#8a7455" stroke-width=".55" d="M10 2v16M2 10h16"/>`
  },
  5: {
    field: "#d6bc91",
    trim: "#79562e",
    charge: `<g>${FIFTH_ARMY_WHEAT}</g>
      <g transform="translate(20 0) scale(-1 1)">${FIFTH_ARMY_WHEAT}</g>
      <path fill="#382d25" d="M9.25 1.5h1.5V5h2.4l.85 1.15H11l-.35 9.2L10 19l-.65-3.65L9 6.15H6L6.85 5h2.4Z"/>`
  }
};

const renderUnitSigil = (() => {
  const motifs = {
    tower: "M3 7V3h3v3h3V3h3v3h3V3h2v4l-2 2v8H5V9zM5 9h10M8 17v-4a2 2 0 0 1 4 0v4",
    shield: "M4 3h12v7c0 3-2 5-6 8-4-3-6-5-6-8zM10 5v10M6 9h8",
    bow: "M6 3c6 1 10 5 11 11L6 3 3 17l14-3M5 15 15 5m-4 0h4v4",
    horse: "M5 17v-5l2-4 3-3V2l3 3 4 4-1 3h-3l-2-2-1 4 4 3zM13 7h.1",
    spear: "m10 2 4 5-4 4-4-4zM10 11v7m-4-5h8",
    paw: "M6 16c-2-2 1-5 4-6 3 1 6 4 4 6-1 1-3 0-4 0s-3 1-4 0zM4 9 3 7m5 0L7 4m5 3 1-3m3 5 1-2",
    wings: "M10 14C6 14 3 10 2 5c3 2 5 2 8 5 3-3 5-3 8-5-1 5-4 9-8 9zm0 0v3M4 10l4 1m8-1-4 1",
    star: "M10 2c0 5 3 8 8 8-5 0-8 3-8 8 0-5-3-8-8-8 5 0 8-3 8-8z",
    sun: "M13 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0zM10 2v2m0 12v2M2 10h2m12 0h2M4 4l2 2m8 8 2 2m0-12-2 2m-8 8-2 2",
    crownSun: "M14.8 10a4.8 4.8 0 1 1-9.6 0 4.8 4.8 0 1 1 9.6 0zM10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6 5 5m10 10 1.4 1.4m0-12.8L15 5M5 15l-1.4 1.4M7.4 9l1.4 1.2L10 8l1.2 2.2L12.6 9l-.6 3.3H8z",
    dagger: "m15 3 2 0v2L9 14l-3-3zM4 9l7 7m-5-3-3 4",
    hammer: "M5 3h9l3 3v3H5L3 7V5zm4 6v8h3V9",
    cannon: "M3 5h14v4H7L3 8zM13 9l2 6h2M10 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0z",
    anchor: "M12 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM10 6v11M6 9h8M3 12c0 3 3 5 7 5s7-2 7-5M3 12l3 1m11-1-3 1",
    skull: "M6 13C2 12 2 3 10 3s8 9 4 10v4H6zM7 9h.5m5 0h.5M9 14v3m2-3v3",
    fang: "M3 6q7 3 14 0l-3 10-3-6H9l-3 6z",
    crown: "M3 6l4 4 3-6 3 6 4-4-2 10H5zM5 13h10",
    cross: "M8 3h4v5h5v4h-5v5H8v-5H3V8h5z",
    eye: "M2 10q8-10 16 0-8 10-16 0zM12.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z",
    flame: "M10 2c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2-5l2 3c2-3 2-5 1-8zM10 12c2 2 2 4 0 5-2-1-2-3 0-5z",
    moon: "M13 3a7.2 7.2 0 1 0 4 11A7 7 0 0 1 13 3z",
    antlers: "M10 17v-5m0 0C5 12 3 8 4 4m6 8c5 0 7-4 6-8M4 8 2 6m14 2 2-2M7 11l1-5m5 5-1-5",
    leaf: "M16 3C7 3 3 7 5 13c6 4 11-2 11-10zM3 17 13 7M8 12V8m2 2h4",
    waves: "M2 7c3 0 3-3 6-3s3 3 6 3c2 0 3-1 4-2M2 12c3 0 3-3 6-3s3 3 6 3c2 0 3-1 4-2M2 17c3 0 3-3 6-3s3 3 6 3c2 0 3-1 4-2",
    horn: "M5 15c5 0 9-3 10-10l3 1c-1 7-6 11-13 11l-2-1zM13 5l5 2M8 14l1 2",
    axe: "M9 3v14m2-12 5-2 1 8-6-2M7 5 3 4l-1 6 5-1",
    bolt: "M11 2 4 11h5l-1 7 8-10h-5z",
    snowflake: "M10 2v16M3 6l14 8M3 14l14-8M7 3l3 3 3-3M7 17l3-3 3 3",
    sword: "M13 3h4v4l-7 7-4-4zm-8 6 6 6m-3-3-5 5",
    unicorn: "M4 17v-4l3-5 3-2 1-3 2 3 5-4-3 6 2 2-1 3h-3l-2-3-2 4 4 3z",
    swan: "M17 5c-2-4-6-4-7-1-1 2 2 4 1 6-1 1-5 0-8-3 0 6 3 9 8 9 4 0 6-2 6-5 0-2-3-4-3-5 0-1 1-1 3-1zM5 16h11",
    anvil: "M2 6h16l-3 4h-3v3l3 2v2H5v-2l3-2v-3H5z",
    shell: "M8 17c0-5-6-5-6-9 0-3 5-5 8-5s8 2 8 5c0 4-6 4-6 9zM10 5v10M6 6l4 9 4-9",
    peak: "m2 16 5-8 3 3 3-7 5 12zM10 11l3 1 2-3",
    ringSword: "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0zM10 2v16M7 6h6M7 14h6",
    ringAxe: "M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0zM10 2v16M10 4l4-1 1 4-5-1",
    ringStar: "M15.5 10a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0zM10 1v18M1 10h18M4 4l12 12M16 4 4 16",
    pointStar: "m10 1 1.3 6.4 4.4-3.1-3.1 4.4L19 10l-6.4 1.3 3.1 4.4-4.4-3.1L10 19l-1.3-6.4-4.4 3.1 3.1-4.4L1 10l6.4-1.3-3.1-4.4 4.4 3.1z",
    pointedCross: "M10 1l1 6 5-1 2 2-7 1-1 10-1-10-7-1 2-2 5 1z",
    sprig: "M10 18V3m0 3 2-2m-2 4C6 8 6 6 5 5c3 0 4 1 5 3Zm0 1c1-2 3-3 5-3-1 2-2 3-5 3Zm0 3c-3 0-4-1-5-3 3 0 4 1 5 3Zm0 1c1-2 2-3 5-3-1 2-2 3-5 3Zm0 3c-3 0-4-1-5-3 3 0 4 1 5 3Zm0 1c1-2 3-3 5-3-1 2-2 3-5 3Z",
    treeShield: "M3 3h14v7c0 3-3 6-7 8-4-2-7-5-7-8zM10 15V5m0 7-4-4m4 4 4-4M6 11h3m2 0h3m-4-2-2-3m2 3 2-3",
    tree: "M10 18V4M10 13C6 13 4 11 3 7m7 6c4 0 6-2 7-6M10 9 6 5m4 4 4-4m-4 11-3 2m3-2 3 2M3 10l2 1m12-1-2 1",
    crestedPeak: "m2 14 5-7 3 4 3-8 5 11ZM8 8l2-1 2 1M6 17h8",
    iceDiamond: "M10 2l7 8-7 8-7-8zM10 5v10M6 10h8M8 8l4 4m0-4-4 4",
    wingSpear: "M10 2l2 4-2 2-2-2zM10 8v10M9 13C6 12 5 8 2 7c1 5 4 9 7 9m2-3c3-1 4-5 7-6-1 5-4 9-7 9",
    wingBow: "M10 4v13m0-5C7 10 5 7 2 5c0 6 4 10 8 12m0-5c3-2 5-5 8-7 0 6-4 10-8 12M4 10l3 1m9-1-3 1",
    crescent: "M4 5c-5 6 0 12 6 12s11-6 6-12c2 5-1 8-6 8S2 10 4 5Z",
    mace: "M10 10v8m0-15v2M6 5h8l1 3-2 2H7L5 8zm-3 2 2 1m10 0 2-1M8 5V3m4 2V3",
    fist: "M5 10V6h2V4h2V3h2v1h2v2h2v5l-2 3v3H7v-3L4 11zm2-4v3m2-5v5m2-5v5m2-3v3M7 14h6",
    eyeSword: "M3 10q7-8 14 0-7 8-14 0ZM10 2v16m-3-5h6",
    pavise: "M5 3h10v10l-5 4-5-4zM10 5v9M7 8h6",
    uprightCrossbow: "M2 9c4-5 12-5 16 0l-8 5zM10 2v17M8 4l2-2 2 2",
    skullRoots: "M6 11C3 9 5 3 10 3s7 6 4 8l-2 2H8zM8 8h.2m3.6 0h.2M10 13v5m-1-5-3 5m5-5 3 5M6 5 3 3m11 2 3-2",
    compassSail: "M10 2l5 12H5zM10 2v15M2 15h16M16 10a6 6 0 0 1-12 0",
    breakingBlades: "M3 15l5-5m3-3 5-5 2 1-2 2m-5 6-2 2m-2 2-3 3M2 7l4 4m5 4 4 3m0-6 3 3",
    crestWave: "M2 14c6 2 5-8 11-8 3 0 3 3 1 4 0-2-3-2-4 1 2 1 4 0 6 1l2 2M2 17c2 0 3 1 5 1s3-1 5-1 3 1 6 1"
  };

  const branchMotifs = {
    Infantry: "sword", Ranged: "bow", Cavalry: "horse", Polearm: "spear",
    "Beast Cavalry": "paw", Flying: "wings", Magic: "star", Religious: "sun",
    Stealth: "dagger", Engineering: "hammer", Artillery: "cannon", Naval: "anchor",
    Undead: "skull", Vampire: "fang", Command: "crown", Support: "cross",
    Intelligence: "eye", Animals: "paw"
  };

  // Unit-specific designs take precedence over motifs shared by a branch.
  const unitMotifs = {
    "stonemark-bulwark": "tower",
    "silverhorn-spearguard": "unicorn",
    "silverhorn-blades": "unicorn",
    "guardian-spear": "spear",
    "guardian-shield": "shield",
    "guardian-axe": "axe",
    "guardian-hammer": "hammer",
    "frostspire-rimeguard": "snowflake",
    "black-charge": "spear",
    "bull-war-riders": "horn",
    "combat-healers": "cross",
    "apothecary": "cross",
    "arcane-artillery": "cannon",
    "pyrelight-archers": "flame",
    "moonveil-wardens": "moon",
    "elderwood-leafwalkers": "leaf",
    "silver-moon-elk-riders": "antlers",
    "great-elk": "antlers",
    "snowtusk-cavalry": "snowflake",
    "lantern-swimmers": "waves",
    "drake-riders": "flame",
    "stormriders": "bolt",
    warblade: "horse",
    pyrewing: "flame",
    auriel: "wings"
  };

  // Dark fields and light metal keep the charge legible at card size.
  const metals = [
    ["#232931", "#d2d9dc"], ["#392320", "#f2c891"],
    ["#20322e", "#c4e1b0"], ["#222e45", "#b9d6f2"],
    ["#36213d", "#e6bfee"], ["#431e2a", "#f2baba"],
    ["#34301e", "#f0d879"], ["#22393e", "#ace0da"]
  ];

  // Match known devices where the lore supplies one. The remaining devices
  // are wiki artwork based on the army, house, or region's identity.
  const forceDevices = {
    "Ashen Guard": ["flame", 1],
    "Coral Archipelago": ["shell", 7],
    "Dawncliff Garrison": ["sun", 3],
    "Eldridge Kingdom": ["crown", 3],
    "Elderwood Sovereignty": ["leaf", 2],
    "Frosthold Garrison": ["tower", 0],
    "Frostspire Dominion": ["snowflake", 3],
    "Golden Coast Federation": ["sun", 6],
    "Greenveil Defense Forces": ["shield", 2],
    "Highland Coalition": ["peak", 1],
    "House Sanguinar": ["fang", 5],
    "House Silverhorn": ["unicorn", 2, "#edf1e5"],
    "Iron Legion": ["anvil", 0],
    "Irondeep Confederacy": ["anvil", 1],
    "Ironmere Kingdom": ["crown", 0],
    "Ironpass Garrison": ["tower", 0],
    "Isle-States of Mirren": ["waves", 7],
    "Karath Sultanate": ["sun", 1],
    "Kingdom of Ironmere": ["crown", 0],
    "Ninth Sky Corps": ["wings", 4],
    "Null Blades": ["dagger", 4],
    "Pillar of Lyria Valen": ["moon", 3],
    "Primal Vanguard": ["paw", 2],
    "Sable Conclave": ["skull", 4],
    "Skyward Isles": ["wings", 7],
    "Starhaven Beast Corps": ["paw", 0],
    "Starhaven Naval Registry": ["anchor", 3],
    "Starhaven Siege Command": ["cannon", 0],
    "Stonemark Holds": ["peak", 0],
    "Thalassian League": ["anchor", 7],
    "Vaelmark Garrison": ["star", 4],
    "Vanari Clan": ["antlers", 2],
    "Varathos": ["peak", 4],
    "Alliance of Varathos": ["peak", 4],
    "Verdant Crown": ["unicorn", 2, "#edf1e5"],
    "Void Breakers": ["bolt", 0],
    "Zharak Emirates": ["sun", 5]
  };

  // These devices are visible on the Starhaven portraits. Where a unit carries
  // its own flag, use that device before the formation's standard.
  const silverleafStandard = ["sprig", "#284039", "#eff0df"];
  const ironveilStandard = ["wingSpear", "#1c2c3e", "#c8a460"];
  const dawnfleetStandard = ["pointStar", "#24364b", "#c5a46a"];
  const dawncliffStandard = ["ringStar", "#253951", "#bdab86"];
  const ironpassStandard = ["tower", "#232931", "#c0bcb0"];
  const ashenStandard = ["pointedCross", "#ddd9cb", "#956f43"];
  const portraitDevices = {
    ironwall: ["tower", "#232931", "#d2d9dc"],
    "black-bastions": ["ringSword", "#24201c", "#b7a17c"],
    "the-oath-axes": ["ringAxe", "#21272c", "#b9a06b"],
    "ashfield-silver-shields": ["shield", "#2b3239", "#e0e2e0"],
    "sentinel-guards": ["treeShield", "#29392a", "#e0dbbc"],
    "warden-infantry": ["tree", "#29392a", "#d4d5b6"],
    "warden-archers": ["crescent", "#29392a", "#d4d5b6"],
    "ember-company": ["flame", "#292522", "#bd7050"],
    warbreakers: ["breakingBlades", "#482629", "#d3a099"],
    "mtn-skirmishers": ["crestedPeak", "#26374b", "#becdd9"],
    icebreakers: ["iceDiamond", "#183448", "#91bed6"],
    "northern-militia": ["snowflake", "#203447", "#dce9ec"],
    "grundhammer-forge": ["mace", "#2c2721", "#bba479"],
    "ironhold-guard": ["mace", "#2c2721", "#bba479"],
    "hammerguard-shieldline": ["ringStar", "#252e27", "#baa46e"],
    "hammerguard-cinderhand": ["ringStar", "#25282c", "#dd7c50"],
    "gauntlet-army": ["fist", "#26231f", "#c3aa77"],
    "ironpass-wall-guard": ironpassStandard,
    "ironpass-bolt-corps": ironpassStandard,
    "ironpass-gate-guard": ironpassStandard,
    "ironpass-siege-crew": ironpassStandard,
    "dawncliff-shore-watch": dawncliffStandard,
    "dawncliff-harbour-chain": dawncliffStandard,
    "silverleaf-cmd": silverleafStandard,
    "silverleaf-beast": silverleafStandard,
    "silverleaf-caster": silverleafStandard,
    "silverleaf-formation": silverleafStandard,
    "silverleaf-scout": silverleafStandard,
    "silverleaf-guard": silverleafStandard,
    "woodborn-guardians": ["tree", "#373c29", "#c4b58d"],
    "stoneclaw-brutes": ["skullRoots", "#38392b", "#c4b58d"],
    "known-root-watcher-sylen": ["tree", "#373c29", "#c4b58d"],
    rootfang: ["crescent", "#313b27", "#d9d0ac"],
    windlance: ["wingBow", "#2a3b29", "#dcd9bc"],
    "jade-crossbow": ["uprightCrossbow", "#29392e", "#c9a974"],
    ironveil: ironveilStandard,
    "ironveil-halb": ironveilStandard,
    "known-tenn-ferryn": ironveilStandard,
    "fang-order": ["eyeSword", "#33273f", "#c5acd5"],
    "hollow-order": ["ringStar", "#292832", "#bcb1cd"],
    "battle-wardens": ashenStandard,
    "combat-healers": ashenStandard,
    "mercy-riders": ashenStandard,
    "pavise-shield-corps": ["pavise", "#383d31", "#d9ccb2"],
    "ironbolt-batteries": ["uprightCrossbow", "#262d34", "#bda472"],
    "iron-road": ["ringStar", "#302e29", "#bda77f"],
    dawnfleet: dawnfleetStandard,
    "swiftwake-scouts": ["compassSail", "#24364b", "#c5a46a"],
    "cinderwake-fireships": dawnfleetStandard,
    "stormcaller-bombards": dawnfleetStandard,
    "tideborn-transports": dawnfleetStandard,
    "dawncliff-ramships": ["pointStar", "#823731", "#332826", "M9 3h10v26.35L14 33l-5-3.65Z"],
    tideguard: ["crestWave", "#4a3133", "#d0c5b4"],
    "undying-colors-c": ["ringStar", "#252a31", "#e3dec9"],
    "iron-tide": ["pointStar", "#2d2923", "#c7a465"],
    "known-maren-coldhand": ["ringSword", "#263832", "#d3d8cc"]
  };

  const illustratedStandards = {
    "Dawnsteel Order": ["ringStar", "#252729", "#d9d0bb"],
    "Holy Knights": ["pointedCross", "#e1d3b5", "#8a602b"],
    "Ninth Sky Corps": ["ringStar", "#1c2c46", "#c0d0ed"],
    "Pillar of Rayden Cale": ["crownSun", "#431e2a", "#e4bc6c"]
  };

  const silverSwanStandards = {
    north: ["swan", "#d1dce1", "#455d72"],
    south: ["swan", "#49345d", "#e5e6ef"],
    east: ["swan", "#ad874e", "#fff2d2"],
    west: ["swan", "#414d47", "#d8e0da"]
  };

  const ornaments = [
    "", "M0-1.8 1.5 0 0 1.8-1.5 0Z", "M-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z",
    "M-1-1h2v2h-2Z", "M0-1.5 1.5 1h-3Z", "M-1.5-1 0 .2 1.5-1v1.2L0 1.5-1.5.2Z",
    "M-1.5-.4h3v.8h-3Z", "M-.4-1.5h.8v1.1h1.1v.8H.4v1.1h-.8V.4h-1.1v-.8h1.1Z"
  ];

  function hashUnitId(id) {
    let hash = 2166136261;
    for (const character of id) {
      hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
    }
    return (hash ^ (hash >>> 16)) >>> 0;
  }

  return function renderUnitSigil(card) {
    const hash = hashUnitId(card.id);
    const force = card.army?.split(" — ", 1)[0] || "";
    const armyNumber = force.match(/^([1-5])(?:st|nd|rd|th) Field Army(?: \(attached\))?$/)?.[1];
    const heraldry = FIELD_ARMY_HERALDRY[armyNumber];
    const swanRegion = force === "Silver Swan Cavalry Corps" ? card.id.split("-").at(-1) : "";
    const artwork = portraitDevices[card.id] || illustratedStandards[force] || silverSwanStandards[swanRegion];
    const device = forceDevices[force];
    const motif = artwork?.[0] || device?.[0] || unitMotifs[card.id] || branchMotifs[card["data-br"]] || "shield";
    const [field, trim] = metals[device?.[1] ?? (hash >>> 2) % metals.length];
    const enamel = heraldry?.field || artwork?.[1] || field;
    const metal = heraldry?.trim || artwork?.[2] || device?.[2] || trim;
    const stripe = artwork?.[3] ? `<path d="${artwork[3]}" fill="#dccdb0"/>` : "";
    const charge = heraldry?.charge || `<path d="${motifs[motif]}" fill="none" stroke="${metal}"
        stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`;
    const ornamentsMarkup = heraldry || artwork ? "" : `<g fill="${metal}" opacity=".8">
        <path d="${ornaments[(hash >>> 14) % ornaments.length]}" transform="translate(6 6) scale(.75)"/>
        <path d="${ornaments[(hash >>> 17) % ornaments.length]}" transform="translate(22 6) scale(.75)"/>
        <path d="${ornaments[(hash >>> 5) % ornaments.length]}" transform="translate(9 25)"/>
        <path d="${ornaments[(hash >>> 11) % ornaments.length]}" transform="translate(14 28.5)"/>
        <path d="${ornaments[(hash >>> 8) % ornaments.length]}" transform="translate(19 25)"/>
      </g>`;

    return `<svg class="unit-sigil" viewBox="0 0 28 36" aria-hidden="true" focusable="false">
      <path d="M3 3h22v22L14 33 3 25Z" fill="${enamel}" stroke="${metal}" stroke-opacity=".75" stroke-width="1.1"/>
      ${stripe}
      <g transform="translate(4 5)">${charge}</g>
      ${ornamentsMarkup}
    </svg>`;
  };
})();
