// The screenshot scenes behind ?shot=start|encounter|return|end. Each one plays the real
// rules forward from a fresh game, steered by a small pilot that walks the seeded pass
// with Dijkstra (snow costs extra without a cloak, rockfall costs extra, foes block),
// so every frame is what a short game really looks like and the same seed always
// gives the same frame.
import { TILE } from './world.js';
import { isWalkable } from './world.js';
import { GRID } from './config.js';
import { startRun, move, encounterAction, MODE_ENCOUNTER, MODE_OVER, MODE_PLAY } from './game.js';

const MAX_STEPS = 600;

/** Cheapest route from the adventurer to `target`, or null when unreachable. */
function findPath(game, target) {
  const world = game.world;
  const start = game.player;
  const key = (x, y) => y * GRID.cols + x;
  const cost = new Map([[key(start.x, start.y), 0]]);
  const cameFrom = new Map();
  const open = [[0, start.x, start.y]];
  const foeHere = (x, y) => world.foes.some((f) => f.x === x && f.y === y);
  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i += 1) if (open[i][0] < open[best][0]) best = i;
    const [c, x, y] = open.splice(best, 1)[0];
    if (x === target.x && y === target.y) {
      const path = [];
      let cur = key(x, y);
      while (cur !== key(start.x, start.y)) {
        const px = cur % GRID.cols;
        const py = Math.floor(cur / GRID.cols);
        path.unshift({ x: px, y: py });
        cur = cameFrom.get(cur);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GRID.cols || ny >= GRID.rows) continue;
      if (!isWalkable(world, nx, ny, game.gear)) continue;
      let step = 1;
      const tile = world.grid[ny][nx];
      if (tile === TILE.SNOW && !game.gear.has('cloak')) step += 3;
      if (tile === TILE.ROCKFALL) step += 4;
      // A foe in the way costs barely extra — the pilot fights through, rather
      // than circling forever while the foe shadows it down a corridor. (A big
      // penalty made the cheapest route flip every turn as the foe moved.)
      if (foeHere(nx, ny)) step += 1;
      const nc = c + step;
      const k = key(nx, ny);
      if (cost.has(k) && cost.get(k) <= nc) continue;
      cost.set(k, nc);
      cameFrom.set(k, key(x, y));
      open.push([nc, nx, ny]);
    }
  }
  return null;
}

/** Fight (or mend, when hurt) until the encounter ends. */
function resolveEncounter(game) {
  let guard = 0;
  while (game.mode === MODE_ENCOUNTER && guard < 50) {
    guard += 1;
    if (game.hp <= 8 && game.herbs > 0) encounterAction(game, 'herb');
    else encounterAction(game, 'fight');
  }
}

/** Walk the pilot toward `target` until it arrives (or the run ends). With
 * `stopOnEncounter`, a fight stops the walk at once, dialog showing. */
function walkTo(game, target, stopOnEncounter = false) {
  let guard = 0;
  while (guard < MAX_STEPS) {
    guard += 1;
    if (game.mode === MODE_OVER) return;
    if (game.mode === MODE_ENCOUNTER) {
      if (stopOnEncounter) return;
      resolveEncounter(game);
      continue;
    }
    if (game.player.x === target.x && game.player.y === target.y) return;
    const path = findPath(game, target);
    if (!path || path.length === 0) return;
    const next = path[0];
    move(game, next.x - game.player.x, next.y - game.player.y);
  }
}

/** Walk toward `target` for at most `n` steps, fighting anything in the way. */
function walkToward(game, target, n) {
  let steps = 0;
  let guard = 0;
  while (steps < n && guard < MAX_STEPS) {
    guard += 1;
    if (game.mode === MODE_OVER) return;
    if (game.mode === MODE_ENCOUNTER) { resolveEncounter(game); continue; }
    if (game.player.x === target.x && game.player.y === target.y) return;
    const path = findPath(game, target);
    if (!path || path.length === 0) return;
    const next = path[0];
    if (move(game, next.x - game.player.x, next.y - game.player.y)) steps += 1;
  }
}

function findGear(game, id) {
  return game.world.items.find((it) => it.kind === 'gear' && it.id === id) || null;
}

/** Play the quest through: gear, then the quest site. */
function playQuest(game) {
  for (const id of ['rope', 'cloak', 'torch']) {
    const item = findGear(game, id);
    if (item) walkTo(game, item);
    if (game.mode === MODE_OVER) return;
  }
  const quest = game.world.questTile;
  if (game.world.quest.kind === 'beast' && game.world.beast) {
    // Step up to the den and drive the beast out.
    walkTo(game, { x: quest.x - 1, y: quest.y });
    if (game.mode === MODE_PLAY) move(game, 1, 0);
    resolveEncounter(game);
  } else {
    walkTo(game, quest);
  }
}

/** Walk up to the nearest foe and step into the fight; stop the moment a fight starts. */
function engageNearestFoe(game) {
  let guard = 0;
  while (guard < 40) {
    guard += 1;
    if (game.mode === MODE_OVER) return;
    if (game.mode === MODE_ENCOUNTER) return;
    if (game.world.foes.length === 0) return;
    let best = null;
    let bestDist = Infinity;
    for (const foe of game.world.foes) {
      const d = Math.abs(foe.x - game.player.x) + Math.abs(foe.y - game.player.y);
      if (d < bestDist) { bestDist = d; best = foe; }
    }
    if (!best) return;
    // Step onto a tile beside the foe, then step in.
    let approached = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const tx = best.x + dx;
      const ty = best.y + dy;
      if (!isWalkable(game.world, tx, ty, game.gear)) continue;
      if (game.world.foes.some((f) => f.x === tx && f.y === ty)) continue;
      walkTo(game, { x: tx, y: ty }, true);
      if (game.mode === MODE_ENCOUNTER) return;
      if (game.mode !== MODE_PLAY) return;
      if (game.player.x === tx && game.player.y === ty) {
        move(game, -dx, -dy);
        approached = true;
        break;
      }
    }
    if (game.mode === MODE_ENCOUNTER) return;
    if (!approached) return;
  }
}

export function stageShot(name, game) {
  startRun(game);
  if (name === 'encounter') {
    const rope = findGear(game, 'rope');
    if (rope) walkTo(game, rope);
    engageNearestFoe(game);
  } else if (name === 'return') {
    playQuest(game);
    if (game.mode === MODE_PLAY) {
      // A few steps home along the changed pass: the halls road is buried now,
      // so the way back runs over the ridge instead.
      walkToward(game, game.world.start, 12);
    }
  } else if (name === 'end') {
    playQuest(game);
    if (game.mode === MODE_PLAY) walkTo(game, game.world.start);
  }
  // 'start' (or anything else) is the fresh game at turn zero.
}
