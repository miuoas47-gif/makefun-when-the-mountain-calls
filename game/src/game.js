// Game state and the turn rules: keyboard turns, gear-gated terrain, ordinary
// encounters with a real choice, the avalanche, and the run's end.
import { PLAYER_MAX_HP, HERB_HEAL, COLD_DAMAGE, ROCKFALL_DAMAGE } from './config.js';
import { createRandom, randInt } from './random.js';
import { createWorld, triggerAvalanche, isWalkable, regionAt, regionName, TILE } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_ENCOUNTER = 'encounter';
export const MODE_OVER = 'over';

export function createGame(seed) {
  const random = createRandom(seed * 7919 + 13);
  const world = createWorld(seed);
  const game = {
    seed,
    world,
    random,
    mode: MODE_TITLE,
    player: { x: world.start.x, y: world.start.y },
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    turns: 0,
    gear: new Set(),
    herbs: 0,
    foesSlain: 0,
    questDone: false,
    clueFound: false,
    outcome: null, // 'win' | 'dead'
    deathCause: '',
    encounter: null, // { foe }
    visited: new Set([1]),
    log: [],
  };
  log(game, 'The mountain calls. Find the way up, and come home.');
  log(game, `Quest: ${world.quest.name} — ${world.quest.goal}`);
  log(game, 'Word from the village: ' + world.quest.clue);
  return game;
}

export function log(game, message) {
  game.log.push(message);
  if (game.log.length > 5) game.log.shift();
}

export function regionOf(game) {
  return regionAt(game.player.x, game.player.y);
}

function foeAt(game, x, y) {
  return game.world.foes.find((f) => f.x === x && f.y === y) || null;
}

function itemAt(game, x, y) {
  return game.world.items.find((it) => it.x === x && it.y === y) || null;
}

function die(game, cause) {
  game.hp = 0;
  game.mode = MODE_OVER;
  game.outcome = 'dead';
  game.deathCause = cause;
  log(game, cause);
}

function win(game) {
  game.mode = MODE_OVER;
  game.outcome = 'win';
  log(game, 'You made it home. The mountain lets you go.');
}

/** The quest completes when the adventurer reaches the quest site. */
function completeQuest(game) {
  game.questDone = true;
  log(game, game.world.quest.done + ' Now come home — the trailhead waits.');
  triggerAvalanche(game.world, game.random);
  log(game, 'AVALANCHE! Rockfall buries the halls road — the pass has changed!');
}

function stepOnTile(game) {
  const { x, y } = game.player;
  const tile = game.world.grid[y][x];
  const region = regionAt(x, y);
  if (!game.visited.has(region)) {
    game.visited.add(region);
    log(game, `Region ${region}/9 — ${regionName(region)}.`);
  }
  if (tile === TILE.SNOW && !game.gear.has('cloak')) {
    game.hp -= COLD_DAMAGE;
    log(game, `Bitter cold on the ridge! -${COLD_DAMAGE} HP without a warm cloak.`);
    if (game.hp <= 0) { die(game, 'Frozen on the Cold Ridge, cloakless in the wind.'); return; }
  }
  if (tile === TILE.ROCKFALL) {
    game.hp -= ROCKFALL_DAMAGE;
    game.world.grid[y][x] = TILE.RUBBLE;
    log(game, `Rockfall! A stone catches you. -${ROCKFALL_DAMAGE} HP.`);
    if (game.hp <= 0) { die(game, 'Buried by rockfall on the changed pass.'); return; }
  }
  const item = itemAt(game, x, y);
  if (item) {
    game.world.items.splice(game.world.items.indexOf(item), 1);
    if (item.kind === 'gear') {
      game.gear.add(item.id);
      log(game, `Picked up ${item.name}. (${item.id === 'rope' ? 'The chasm can be crossed.' : item.id === 'cloak' ? 'The cold ridge can be borne.' : 'The dark halls can be lit.'})`);
    } else {
      game.herbs += 1;
      log(game, `Picked up a Mountain Herb. (Herbs: ${game.herbs})`);
    }
  }
  // The clue stone and the shrine: standing beside them reads them.
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = game.world.grid[y + dy] && game.world.grid[y + dy][x + dx];
    if (t === TILE.CLUE && !game.clueFound) {
      game.clueFound = true;
      log(game, 'Carved stone: "' + game.world.quest.clue + '" — the clue is true.');
    }
  }
  // The quest site.
  if (!game.questDone && x === game.world.questTile.x && y === game.world.questTile.y) {
    if (game.world.quest.kind === 'beast') {
      // The beast itself holds the den; stepping in starts the encounter.
      const beast = game.world.beast;
      if (beast && beast.hp > 0) startEncounter(game, beast);
    } else {
      completeQuest(game);
    }
  }
  // Home: back at the trailhead with the quest done.
  if (game.questDone && region === 1) win(game);
}

function startEncounter(game, foe) {
  game.mode = MODE_ENCOUNTER;
  game.encounter = { foe };
  log(game, `A ${foe.name} blocks the way! FIGHT (F), FLEE (R) or USE HERB (I)?`);
}

/** One keyboard turn: move, or act inside an encounter. Returns true if a turn passed. */
export function move(game, dx, dy) {
  if (game.mode !== MODE_PLAY) return false;
  const nx = game.player.x + dx;
  const ny = game.player.y + dy;
  const foe = foeAt(game, nx, ny);
  if (foe) {
    startEncounter(game, foe);
    return true;
  }
  if (!isWalkable(game.world, nx, ny, game.gear)) {
    const tile = game.world.grid[ny] && game.world.grid[ny][nx];
    if (tile === TILE.CHASM) log(game, 'The chasm yawns below. Rope & pitons would carry you across.');
    else if (tile === TILE.TREE) log(game, 'Thick pines block the way.');
    else if (tile === TILE.PEAK) log(game, 'Sheer rock. No way through.');
    else log(game, 'Solid rock. No way through.');
    return false;
  }
  game.player.x = nx;
  game.player.y = ny;
  game.turns += 1;
  stepOnTile(game);
  if (game.mode !== MODE_PLAY) return true;
  foesAct(game);
  return true;
}

function foeHit(game, foe, damage, what) {
  game.hp -= damage;
  log(game, `${what} hits you for ${damage}. (${game.hp}/${game.maxHp} HP)`);
  if (game.hp <= 0) die(game, `Slain by a ${foe.name} in region ${foe.region}.`);
}

/** Each foe near the adventurer takes a step toward them; one that arrives starts a fight. */
function foesAct(game) {
  for (const foe of [...game.world.foes]) {
    if (game.mode !== MODE_PLAY) return;
    const dist = Math.abs(foe.x - game.player.x) + Math.abs(foe.y - game.player.y);
    if (dist > 7 || dist === 0) continue;
    const steps = [];
    if (foe.x < game.player.x) steps.push([1, 0]);
    else if (foe.x > game.player.x) steps.push([-1, 0]);
    if (foe.y < game.player.y) steps.push([0, 1]);
    else if (foe.y > game.player.y) steps.push([0, -1]);
    for (const [dx, dy] of steps) {
      const nx = foe.x + dx;
      const ny = foe.y + dy;
      if (nx === game.player.x && ny === game.player.y) {
        startEncounter(game, foe);
        return;
      }
      if (!isWalkable(game.world, nx, ny, new Set(['rope']))) continue;
      if (foeAt(game, nx, ny)) continue;
      if (game.world.grid[ny][nx] === TILE.QUEST) continue;
      foe.x = nx;
      foe.y = ny;
      break;
    }
    if (Math.abs(foe.x - game.player.x) + Math.abs(foe.y - game.player.y) === 1) {
      startEncounter(game, foe);
      return;
    }
  }
}

/** The encounter choice: 'fight' | 'flee' | 'herb'. */
export function encounterAction(game, action) {
  if (game.mode !== MODE_ENCOUNTER || !game.encounter) return;
  const foe = game.encounter.foe;
  if (action === 'fight') {
    const damage = 2 + randInt(game.random, 3);
    foe.hp -= damage;
    log(game, `You strike the ${foe.name} for ${damage}. (${Math.max(foe.hp, 0)}/${foe.maxHp})`);
    if (foe.hp <= 0) {
      game.world.foes.splice(game.world.foes.indexOf(foe), 1);
      game.foesSlain += 1;
      game.encounter = null;
      game.mode = MODE_PLAY;
      log(game, `The ${foe.name} falls. The way is open.`);
      if (foe.isBeast) {
        completeQuest(game);
      }
      return;
    }
    foeHit(game, foe, foe.dmg, `The ${foe.name}`);
  } else if (action === 'flee') {
    if (game.random() < 0.6) {
      // Step back the way the adventurer came: one tile away from the foe.
      const dx = Math.sign(game.player.x - foe.x);
      const dy = Math.sign(game.player.y - foe.y);
      const nx = game.player.x + (dx !== 0 ? dx : 0);
      const ny = game.player.y + (dy !== 0 ? dy : 0);
      if ((dx !== 0 || dy !== 0) && isWalkable(game.world, nx, ny, game.gear) && !foeAt(game, nx, ny)) {
        game.player.x = nx;
        game.player.y = ny;
      }
      game.encounter = null;
      game.mode = MODE_PLAY;
      game.turns += 1;
      log(game, `You slip away from the ${foe.name}.`);
    } else {
      log(game, `No escape — the ${foe.name} is too quick!`);
      foeHit(game, foe, foe.dmg, `The ${foe.name}`);
    }
  } else if (action === 'herb') {
    if (game.herbs <= 0) {
      log(game, 'No herbs left. Fight or flee.');
      return;
    }
    game.herbs -= 1;
    game.hp = Math.min(game.maxHp, game.hp + HERB_HEAL);
    log(game, `You chew a Mountain Herb. +${HERB_HEAL} HP. (${game.hp}/${game.maxHp})`);
    foeHit(game, foe, foe.dmg, `The ${foe.name}`);
  }
}

export function startRun(game) {
  game.mode = MODE_PLAY;
  log(game, 'You shoulder your pack and step onto the trail. (Arrows / WASD to move)');
}

export function restart(game) {
  const fresh = createGame(game.seed);
  Object.keys(game).forEach((k) => delete game[k]);
  Object.assign(game, fresh);
}
