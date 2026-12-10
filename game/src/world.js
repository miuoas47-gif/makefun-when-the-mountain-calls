// The mountain pass: nine connected regions on a 46x24 character grid, built from one
// seed. Rooms sit on a 3x3 lattice with corridors between neighbours, so the pass is a
// real network with more than one way home — which is what lets the avalanche block the
// old road without trapping the adventurer.
import { GRID, REGIONS, QUESTS, FOE_KINDS } from './config.js';
import { createRandom, randInt as ri, randPick as rp } from './random.js';

export const TILE = {
  WALL: '#', FLOOR: '.', RUBBLE: ',', TREE: 'T', CHASM: '~', SNOW: '*',
  PEAK: '^', SHRINE: 'O', CLUE: '?', DOOR: '+', ROCKFALL: '!', QUEST: null,
};

/** Room geometry: rooms are 13 wide, 6 tall, on a 15x7 lattice starting at (1,1). */
function roomRect(index) {
  const col = (index - 1) % 3;
  const row = Math.floor((index - 1) / 3);
  return { x0: 1 + col * 15, y0: 1 + row * 7, w: 13, h: 6, cx: 7 + col * 15, cy: 4 + row * 7 };
}

/** Which region a grid cell belongs to, by nearest room. */
export function regionAt(x, y) {
  const col = x < 15 ? 0 : x < 30 ? 1 : 2;
  const row = y < 7 ? 0 : y < 14 ? 1 : 2;
  return row * 3 + col + 1;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const quest = QUESTS[seed % QUESTS.length];
  const grid = [];
  for (let y = 0; y < GRID.rows; y += 1) {
    grid.push(new Array(GRID.cols).fill(TILE.WALL));
  }

  // Carve the nine rooms.
  for (let id = 1; id <= 9; id += 1) {
    const r = roomRect(id);
    for (let y = r.y0; y < r.y0 + r.h; y += 1) {
      for (let x = r.x0; x < r.x0 + r.w; x += 1) grid[y][x] = TILE.FLOOR;
    }
  }

  // Corridors: every neighbouring pair, so the pass is a looped network.
  const carveH = (row, col) => {
    const a = roomRect(row * 3 + col + 1);
    const b = roomRect(row * 3 + col + 2);
    for (let x = a.x0 + a.w - 1; x <= b.x0; x += 1) grid[a.cy][x] = TILE.DOOR;
    grid[a.cy][a.x0 + a.w - 1] = TILE.DOOR;
    grid[a.cy][b.x0] = TILE.DOOR;
  };
  const carveV = (row, col) => {
    const a = roomRect(row * 3 + col + 1);
    const b = roomRect((row + 1) * 3 + col + 1);
    for (let y = a.y0 + a.h - 1; y <= b.y0; y += 1) grid[y][a.cx] = TILE.DOOR;
    grid[a.y0 + a.h - 1][a.cx] = TILE.DOOR;
    grid[b.y0][a.cx] = TILE.DOOR;
  };
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 2; col += 1) carveH(row, col);
  }
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) carveV(row, col);
  }

  // Theme the rooms: each region gets its own ground.
  const scatter = (regionId, glyph, count) => {
    const r = roomRect(regionId);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < 400) {
      guard += 1;
      const x = r.x0 + 1 + ri(random, r.w - 2);
      const y = r.y0 + 1 + ri(random, r.h - 2);
      if (grid[y][x] !== TILE.FLOOR) continue;
      if (x === r.cx && y === r.cy) continue;
      grid[y][x] = glyph;
      placed += 1;
    }
  };
  scatter(1, TILE.TREE, 3);
  scatter(2, TILE.TREE, 7);
  scatter(3, TILE.RUBBLE, 8);
  scatter(5, TILE.WALL, 4); // fallen pillars in the watchtower
  scatter(6, TILE.SNOW, 14);
  scatter(9, TILE.SNOW, 6);
  scatter(9, TILE.PEAK, 5);
  scatter(7, TILE.RUBBLE, 3);

  // The chasm: a band of '~' right across region 4, so the room cannot be crossed
  // without rope and pitons. The band is inside the room only; corridors stay open.
  const r4 = roomRect(4);
  for (let x = r4.x0; x < r4.x0 + r4.w; x += 1) grid[r4.cy][x] = TILE.CHASM;

  // The shrine stone and the clue stone: fixed landmarks, never random.
  const r7 = roomRect(7);
  grid[r7.cy][r7.cx] = TILE.SHRINE;
  const r3 = roomRect(3);
  grid[r3.cy][r3.cx] = TILE.CLUE;

  // The quest site, at the heart of the Summit.
  const r9 = roomRect(9);
  const questTile = { x: r9.cx, y: r9.cy, glyph: quest.targetGlyph, name: quest.targetName };

  // Gear and herbs, placed where the trail expects them.
  const items = [];
  const placeItem = (regionId, def, extra) => {
    const r = roomRect(regionId);
    let guard = 0;
    while (guard < 400) {
      guard += 1;
      const x = r.x0 + 1 + ri(random, r.w - 2);
      const y = r.y0 + 1 + ri(random, r.h - 2);
      if (grid[y][x] !== TILE.FLOOR) continue;
      if (items.some((it) => it.x === x && it.y === y)) continue;
      items.push({ x, y, ...def, ...extra });
      return;
    }
  };
  placeItem(2, { kind: 'gear', id: 'rope', glyph: 'r', name: 'Rope & Pitons' });
  placeItem(5, { kind: 'gear', id: 'cloak', glyph: 'c', name: 'Warm Cloak' });
  placeItem(7, { kind: 'gear', id: 'torch', glyph: 't', name: 'Storm Torch' });
  placeItem(3, { kind: 'herb', id: 'herb', glyph: 'h', name: 'Mountain Herb' });
  placeItem(6, { kind: 'herb', id: 'herb', glyph: 'h', name: 'Mountain Herb' });
  placeItem(8, { kind: 'herb', id: 'herb', glyph: 'h', name: 'Mountain Herb' });

  // Foes: one or two per region from 2 to 8, of kinds that live there.
  const foes = [];
  const start = roomRect(1);
  for (let regionId = 2; regionId <= 8; regionId += 1) {
    const kinds = FOE_KINDS.filter((k) => k.regions.includes(regionId));
    const count = 1 + ri(random, 2);
    for (let i = 0; i < count; i += 1) {
      const kind = rp(random, kinds);
      const r = roomRect(regionId);
      let guard = 0;
      while (guard < 400) {
        guard += 1;
        const x = r.x0 + 1 + ri(random, r.w - 2);
        const y = r.y0 + 1 + ri(random, r.h - 2);
        if (grid[y][x] !== TILE.FLOOR) continue;
        if (foes.some((f) => f.x === x && f.y === y)) continue;
        if (items.some((it) => it.x === x && it.y === y)) continue;
        foes.push({
          x, y, glyph: kind.glyph, name: kind.name,
          hp: kind.hp, maxHp: kind.hp, dmg: kind.dmg, region: regionId,
        });
        break;
      }
    }
  }
  // The beast quest's target is a foe, not a tile: the Grey Beast holds the den.
  let beast = null;
  if (quest.kind === 'beast') {
    beast = {
      x: questTile.x, y: questTile.y, glyph: 'B', name: 'Grey Beast',
      hp: 10, maxHp: 10, dmg: 3, region: 9, isBeast: true,
    };
    foes.push(beast);
  }

  const world = {
    seed, quest, grid, items, foes, questTile, beast,
    start: { x: start.cx, y: start.cy },
    changed: false,
    // Corridor tiles between regions 8 and 9: the halls road the avalanche buries.
    hallsRoad: [],
  };
  const r8 = roomRect(8);
  for (let x = r8.x0 + r8.w - 1; x <= r9.x0; x += 1) {
    world.hallsRoad.push({ x, y: r8.cy });
  }

  return world;
}

/**
 * The avalanche: the pass changes. The halls road (regions 8-9) is buried under
 * rockfall, rubble and fresh hazards appear across the high pass, and the old
 * route home is gone — the way back runs over the Cold Ridge instead.
 */
export function triggerAvalanche(world, random) {
  if (world.changed) return;
  world.changed = true;
  for (const tile of world.hallsRoad) {
    world.grid[tile.y][tile.x] = TILE.WALL;
  }
  const scatterChanged = (regionId, glyph, count) => {
    const r = roomRect(regionId);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < 400) {
      guard += 1;
      const x = r.x0 + ri(random, r.w);
      const y = r.y0 + ri(random, r.h);
      const cur = world.grid[y][x];
      if (cur !== TILE.FLOOR && cur !== TILE.SNOW) continue;
      if (x === world.questTile.x && y === world.questTile.y) continue;
      world.grid[y][x] = glyph;
      placed += 1;
    }
  };
  scatterChanged(6, TILE.RUBBLE, 5);
  scatterChanged(7, TILE.RUBBLE, 4);
  scatterChanged(8, TILE.RUBBLE, 5);
  scatterChanged(9, TILE.RUBBLE, 4);
  scatterChanged(6, TILE.ROCKFALL, 2);
  scatterChanged(7, TILE.ROCKFALL, 2);
  scatterChanged(8, TILE.ROCKFALL, 2);
}

/** True when a tile can be stepped on, given the gear carried. */
export function isWalkable(world, x, y, gear) {
  if (x < 0 || y < 0 || x >= GRID.cols || y >= GRID.rows) return false;
  const tile = world.grid[y][x];
  if (tile === TILE.WALL || tile === TILE.TREE || tile === TILE.PEAK || tile === TILE.SHRINE || tile === TILE.CLUE) return false;
  if (tile === TILE.CHASM && !gear.has('rope')) return false;
  return true;
}

export function regionName(id) {
  return REGIONS[id - 1].name;
}

export { roomRect };
