// world.js — the Veyra Reach: a seeded star system of chartable sites.
// Everything is generated from one seed so every flight (and every
// screenshot) sees the same Reach.

export const WORLD_W = 4400;
export const WORLD_H = 3200;

/** Small deterministic RNG (mulberry32). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SITE_DEFS = [
  { key: 'anchorage', name: 'Farlight Anchorage', kind: 'station', x: 700, y: 2350, radius: 46,
    scanRange: 190, data: 0,
    title: 'Home berth',
    text: 'The Anchorage refuels any survey ship free of charge. Every route in the Reach starts and ends here.' },
  { key: 'veyra', name: 'Veyra, the Restless Star', kind: 'star', x: 2200, y: 1600, radius: 120,
    scanRange: 430, data: 30,
    title: 'A star that breathes',
    text: 'Veyra pulses on a nine-day cycle no model predicted. Its corona carries patterned static — too regular to be weather.' },
  { key: 'ossmere', name: 'Ossmere', kind: 'rocky', x: 1150, y: 900, radius: 58,
    scanRange: 210, data: 18,
    title: 'The amber desert',
    text: 'A windless desert of amber glass. The dunes ring faintly when the star pulses, like a struck bell the size of a world.' },
  { key: 'threnos', name: 'Threnos', kind: 'ice', x: 3050, y: 620, radius: 64,
    scanRange: 215, data: 26, effect: 'ion-sail',
    title: 'Artifact: the Ion Sail',
    text: 'Beneath the ice, a sail of woven light older than the Anchorage. Fitted to the Kestrel-Dawn, it cuts fuel burn by two fifths.' },
  { key: 'caldera', name: 'Caldera-9', kind: 'lava', x: 3450, y: 1450, radius: 54,
    scanRange: 205, data: 22,
    title: 'The forge world',
    text: 'Lava rivers braid and re-braid overnight. Something down there is moving the channels — or the world is still being built.' },
  { key: 'nymphaea', name: 'Nymphaea', kind: 'ocean', x: 1500, y: 2050, radius: 70,
    scanRange: 220, data: 24,
    title: 'The listening ocean',
    text: 'An ocean with no continents and one sound: a slow chord rising from the deep, answering Veyra pulse for pulse.' },
  { key: 'gullveig', name: 'Gullveig', kind: 'giant', x: 3750, y: 2350, radius: 96,
    scanRange: 300, data: 28, effect: 'deep-tanks',
    title: 'Artifact: Deep Tanks',
    text: 'A wrecked tender in Gullveig\u2019s rings carries intact deep-space tanks. Salvaged and fitted: fuel capacity up by half. Skim the giant to scoop fuel.' },
  { key: 'lantern', name: "Sorrow's Lantern", kind: 'giant', x: 800, y: 480, radius: 88,
    scanRange: 290, data: 25,
    title: 'The violet giant',
    text: 'A gas giant that glows faintly from inside, as if lit for someone expected home. Skim its upper clouds to scoop fuel.' },
  { key: 'comet', name: 'The Pale Comet', kind: 'comet', x: 2650, y: 2650, radius: 30,
    scanRange: 200, data: 20,
    title: 'A letter in ice',
    text: 'The comet\u2019s tail carries carved ice — deliberate shapes, worn smooth. Someone wrote on this comet and let the star read it.' },
  { key: 'hulk', name: 'Hulk of the Meridian Choir', kind: 'derelict', x: 2050, y: 480, radius: 48,
    scanRange: 200, data: 32,
    title: 'The silent choir',
    text: 'A generation ship, dark for centuries. Its chapel logs end mid-hymn: \u201Cwe heard the star answer, and stopped to listen.\u201D' },
  { key: 'dark', name: 'The Listening Dark', kind: 'anomaly', x: 3900, y: 700, radius: 40,
    scanRange: 210, data: 40, effect: 'cartographers-eye',
    title: 'Artifact: the Cartographer\u2019s Eye',
    text: 'A lens of black glass that shows the Reach as it is, not as it seems. The minimap now marks every uncharted site.' },
  { key: 'garden', name: 'The Hanging Garden', kind: 'garden', x: 1250, y: 2900, radius: 44,
    scanRange: 200, data: 27,
    title: 'A garden with no gardener',
    text: 'Trees grow in vacuum here, rooted in a comet\u2019s bones, drinking starlight. They lean — all of them — toward Veyra.' },
  { key: 'vault', name: 'The Sealed Vault', kind: 'rocky', x: 3100, y: 1950, radius: 50,
    scanRange: 205, data: 34,
    title: 'What the Choir left behind',
    text: 'A vault of black stone in a crater, sealed with the Choir\u2019s mark. It is not locked against opening. It is locked against hurrying.' },
];

/** Generate the full system for a seed: sites, belt rocks, background stars. */
export function generateSystem(seed) {
  const rng = mulberry32(seed * 7919 + 13);
  const sites = SITE_DEFS.map((d) => ({ ...d, charted: false, scanProgress: 0 }));
  const belt = [];
  for (let i = 0; i < 90; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = 950 + rng() * 260;
    belt.push({
      x: 2200 + Math.cos(ang) * dist * 1.25,
      y: 1600 + Math.sin(ang) * dist * 0.82,
      r: 5 + rng() * 15,
      rot: rng() * Math.PI,
      verts: 5 + Math.floor(rng() * 4),
      shade: 0.6 + rng() * 0.4,
    });
  }
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: rng() * 1.7 + 0.4, tw: rng() * Math.PI * 2, layer: rng() < 0.5 ? 0 : 1 });
  }
  const nebulae = [];
  const nebColors = ['rgba(64,42,140,', 'rgba(16,80,110,', 'rgba(120,40,80,', 'rgba(20,60,50,'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 420 + rng() * 520, color: nebColors[i % nebColors.length] });
  }
  return { sites, belt, stars, nebulae };
}

/** The site nearest to a point, or null. */
export function nearestSite(system, x, y) {
  let best = null, bestD = Infinity;
  for (const s of system.sites) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, dist: bestD };
}
