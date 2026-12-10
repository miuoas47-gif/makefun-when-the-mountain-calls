// Drawing only: the game's state and the current screen in, pixels out. The 1280x720
// playfield is drawn in a fixed logical layout — map on the left, the quest panel on
// the right — so every screenshot reads the same at any window size.
import { FIELD, GRID, CELL, MAP_ORIGIN, PANEL, FONT, PALETTE, CREDITS, BYLINE, HERB_HEAL } from './config.js';
import { regionAt, regionName, TILE } from './world.js';
import { MODE_TITLE, MODE_PLAY, MODE_ENCOUNTER, MODE_OVER } from './game.js';

const TILE_COLORS = {
  [TILE.WALL]: '#6b6252',
  [TILE.FLOOR]: '#7d8590',
  [TILE.RUBBLE]: '#8a7f6a',
  [TILE.TREE]: '#5da864',
  [TILE.CHASM]: '#3b6ea5',
  [TILE.SNOW]: '#dfe9f5',
  [TILE.PEAK]: '#b9c2cc',
  [TILE.SHRINE]: '#c9a7ff',
  [TILE.CLUE]: '#ffd479',
  [TILE.DOOR]: '#c9a25e',
  [TILE.ROCKFALL]: '#ff7a6e',
};

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(value, x, y, size, color, align = 'left', bold = false) {
    context.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** Word-wrap a string to the panel width; returns the lines. */
  function wrap(value, size, maxWidth) {
    context.font = `${size}px ${FONT}`;
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : line + ' ' + word;
      if (context.measureText(next).width <= maxWidth || line === '') line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  function drawTopBar(game) {
    context.fillStyle = PALETTE.topbar;
    context.fillRect(0, 0, FIELD.width, 54);
    text('WHEN THE MOUNTAIN CALLS', 24, 34, 22, PALETTE.title, 'left', true);
    const region = regionAt(game.player.x, game.player.y);
    const right = `SEED ${game.seed}  ·  REGION ${region}/9 ${regionName(region)}  ·  HP ${game.hp}/${game.maxHp}`;
    text(right, FIELD.width - 24, 33, 16, PALETTE.text, 'right');
  }

  function drawMap(game) {
    const world = game.world;
    const hasTorch = game.gear.has('torch');
    context.fillStyle = PALETTE.mapBg;
    context.fillRect(MAP_ORIGIN.x - 6, MAP_ORIGIN.y - 6, GRID.cols * CELL + 12, GRID.rows * CELL + 12);
    for (let y = 0; y < GRID.rows; y += 1) {
      for (let x = 0; x < GRID.cols; x += 1) {
        const tile = world.grid[y][x];
        const px = MAP_ORIGIN.x + x * CELL;
        const py = MAP_ORIGIN.y + y * CELL;
        const inHalls = regionAt(x, y) === 8;
        const dark = inHalls && !hasTorch;
        let glyph = tile;
        let color = TILE_COLORS[tile] || PALETTE.text;
        if (dark && (tile === TILE.FLOOR || tile === TILE.RUBBLE)) {
          glyph = ' ';
        }
        // The quest site glows, until the quest is done.
        if (!game.questDone && x === world.questTile.x && y === world.questTile.y && world.quest.kind !== 'beast') {
          glyph = world.quest.targetGlyph;
          color = PALETTE.title;
        }
        context.font = `bold 16px ${FONT}`;
        context.fillStyle = color;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(glyph, px + CELL / 2, py + CELL / 2 + 1);
      }
    }
    // Items.
    for (const item of world.items) {
      if (regionAt(item.x, item.y) === 8 && !hasTorch) continue;
      const px = MAP_ORIGIN.x + item.x * CELL;
      const py = MAP_ORIGIN.y + item.y * CELL;
      context.font = `bold 16px ${FONT}`;
      context.fillStyle = item.kind === 'gear' ? PALETTE.gear : PALETTE.herb;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(item.glyph, px + CELL / 2, py + CELL / 2 + 1);
    }
    // Foes.
    for (const foe of world.foes) {
      if (regionAt(foe.x, foe.y) === 8 && !hasTorch) continue;
      const px = MAP_ORIGIN.x + foe.x * CELL;
      const py = MAP_ORIGIN.y + foe.y * CELL;
      context.font = `bold 16px ${FONT}`;
      context.fillStyle = foe.isBeast ? '#ff9d5c' : PALETTE.enemy;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(foe.glyph, px + CELL / 2, py + CELL / 2 + 1);
    }
    // The adventurer.
    const px = MAP_ORIGIN.x + game.player.x * CELL;
    const py = MAP_ORIGIN.y + game.player.y * CELL;
    context.font = `bold 17px ${FONT}`;
    context.fillStyle = PALETTE.player;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('@', px + CELL / 2, py + CELL / 2 + 1);
  }

  function drawPanel(game) {
    const world = game.world;
    const x = PANEL.x;
    const w = PANEL.width;
    let y = MAP_ORIGIN.y + 4;
    context.fillStyle = PALETTE.panelBg;
    context.fillRect(x - 12, MAP_ORIGIN.y - 6, w + 24, GRID.rows * CELL + 12);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(x - 12, MAP_ORIGIN.y - 6, w + 24, GRID.rows * CELL + 12);

    const head = (label) => {
      text(label, x, y, PANEL.headSize, PALETTE.title, 'left', true);
      y += 24;
    };
    const body = (line, color = PALETTE.text, size = PANEL.bodySize) => {
      text(line, x, y, size, color);
      y += 21;
    };

    head(`SEED ${game.seed}  ·  REGION ${regionAt(game.player.x, game.player.y)}/9`);
    body(regionName(regionAt(game.player.x, game.player.y)), PALETTE.muted);
    y += 6;
    head('QUEST — ' + world.quest.name.toUpperCase());
    for (const line of wrap(world.quest.goal, PANEL.bodySize, w)) body(line);
    y += 6;
    head('TRUE CLUE');
    for (const line of wrap('"' + world.quest.clue + '"', PANEL.bodySize, w)) body(line, PALETTE.quest);
    if (game.clueFound) body('(confirmed at the carved stone)', PALETTE.good, PANEL.smallSize);
    y += 6;
    head('GEAR');
    const gearLines = [
      ['rope', 'Rope & Pitons', 'cross the chasm'],
      ['cloak', 'Warm Cloak', 'survive the Cold Ridge'],
      ['torch', 'Storm Torch', 'light the Dark Halls'],
    ];
    for (const [id, name, blurb] of gearLines) {
      const owned = game.gear.has(id);
      body(`${owned ? '[x]' : '[ ]'} ${name} — ${blurb}`, owned ? PALETTE.good : PALETTE.muted);
    }
    body(`Herbs: ${game.herbs}  (I to use in a fight)`, PALETTE.text);
    y += 6;
    head('THE RUN');
    body(`HP ${game.hp}/${game.maxHp}   Turns ${game.turns}   Foes slain ${game.foesSlain}`);
    body(`Regions visited ${game.visited.size}/9`);
    body(game.questDone ? 'Quest: DONE — head home!' : 'Quest: not yet',
      game.questDone ? PALETTE.good : PALETTE.text);
    if (world.changed) {
      body('PASS CHANGED: halls road buried!', PALETTE.banner, PANEL.bodySize);
      body('The way back runs over the Cold Ridge.', PALETTE.banner, PANEL.smallSize);
    }
    y += 6;
    head('CONTROLS');
    body('Arrows / WASD — move (one turn each)', PALETTE.muted, PANEL.smallSize);
    body('F fight · R flee · I use herb (in a fight)', PALETTE.muted, PANEL.smallSize);
    body('Space start · R restart after the end', PALETTE.muted, PANEL.smallSize);
  }

  function drawLog(game) {
    let y = MAP_ORIGIN.y + GRID.rows * CELL + 34;
    context.fillStyle = PALETTE.topbar;
    context.fillRect(MAP_ORIGIN.x - 6, y - 24, GRID.cols * CELL + 12, 118);
    const lines = game.log.slice(-3);
    for (const line of lines) {
      text(line, MAP_ORIGIN.x + 6, y, 15, PALETTE.text);
      y += 22;
    }
    text(BYLINE, MAP_ORIGIN.x + 6, y + 8, 13, PALETTE.dim);
    text(CREDITS, MAP_ORIGIN.x + 6, y + 28, 13, PALETTE.dim);
  }

  function drawEncounter(game) {
    const foe = game.encounter.foe;
    const bw = 620;
    const bh = 210;
    const bx = MAP_ORIGIN.x + (GRID.cols * CELL - bw) / 2;
    const by = MAP_ORIGIN.y + 110;
    context.fillStyle = 'rgba(8, 10, 15, 0.94)';
    context.fillRect(bx, by, bw, bh);
    context.strokeStyle = PALETTE.danger;
    context.lineWidth = 2;
    context.strokeRect(bx, by, bw, bh);
    context.lineWidth = 1;
    let y = by + 38;
    text(`A ${foe.name} blocks the way!`, bx + 24, y, 20, PALETTE.danger, 'left', true);
    y += 32;
    text(`Foe HP ${Math.max(foe.hp, 0)}/${foe.maxHp}    ·    Your HP ${game.hp}/${game.maxHp}    ·    Herbs ${game.herbs}`, bx + 24, y, 15, PALETTE.text);
    y += 34;
    text('F — FIGHT  (your blade, 2–4 damage; it strikes back)', bx + 24, y, 16, PALETTE.text);
    y += 28;
    text('R — FLEE   (about 6 in 10 to slip away)', bx + 24, y, 16, PALETTE.text);
    y += 28;
    text(`I — USE HERB  (heal ${HERB_HEAL} HP, then it strikes)`, bx + 24, y, 16, game.herbs > 0 ? PALETTE.text : PALETTE.dim);
    y += 30;
    text('Choose: fighting is risky, fleeing may fail, herbs are scarce.', bx + 24, y, 13, PALETTE.muted);
  }

  function drawTitle(game) {
    context.fillStyle = 'rgba(8, 10, 15, 0.82)';
    context.fillRect(0, 54, FIELD.width, FIELD.height - 54);
    const bw = 760;
    const bh = 420;
    const bx = (FIELD.width - bw) / 2;
    const by = 110;
    context.fillStyle = PALETTE.panelBg;
    context.fillRect(bx, by, bw, bh);
    context.strokeStyle = PALETTE.title;
    context.lineWidth = 2;
    context.strokeRect(bx, by, bw, bh);
    context.lineWidth = 1;
    let y = by + 56;
    text('WHEN THE MOUNTAIN CALLS', bx + bw / 2, y, 34, PALETTE.title, 'center', true);
    y += 40;
    text('An original ASCII roguelike  ·  nine regions, one quest, one way home', bx + bw / 2, y, 16, PALETTE.muted, 'center');
    y += 48;
    text(`SEED ${game.seed}  —  QUEST: ${game.world.quest.name}`, bx + bw / 2, y, 18, PALETTE.quest, 'center', true);
    y += 30;
    for (const line of wrap(game.world.quest.goal, 16, bw - 120)) {
      text(line, bx + bw / 2, y, 16, PALETTE.text, 'center');
      y += 24;
    }
    y += 10;
    text('TRUE CLUE: "' + game.world.quest.clue + '"', bx + bw / 2, y, 15, PALETTE.quest, 'center');
    y += 52;
    text('Arrows / WASD to move — one turn each. Gear gates danger:', bx + bw / 2, y, 15, PALETTE.text, 'center');
    y += 26;
    text('rope crosses the chasm · cloak bears the cold ridge · torch lights the dark halls', bx + bw / 2, y, 15, PALETTE.text, 'center');
    y += 52;
    text('PRESS SPACE TO BEGIN', bx + bw / 2, y, 20, PALETTE.good, 'center', true);
    y += 36;
    text(CREDITS, bx + bw / 2, y, 13, PALETTE.dim, 'center');
  }

  function drawOver(game) {
    context.fillStyle = 'rgba(8, 10, 15, 0.88)';
    context.fillRect(0, 54, FIELD.width, FIELD.height - 54);
    const bw = 760;
    const bh = 400;
    const bx = (FIELD.width - bw) / 2;
    const by = 120;
    context.fillStyle = PALETTE.panelBg;
    context.fillRect(bx, by, bw, bh);
    context.strokeStyle = game.outcome === 'win' ? PALETTE.good : PALETTE.danger;
    context.lineWidth = 2;
    context.strokeRect(bx, by, bw, bh);
    context.lineWidth = 1;
    let y = by + 58;
    if (game.outcome === 'win') {
      text(game.world.quest.done.toUpperCase(), bx + bw / 2, y, 30, PALETTE.good, 'center', true);
      y += 40;
      text('YOU MADE IT HOME — THE RUN IS WON', bx + bw / 2, y, 18, PALETTE.text, 'center');
    } else {
      text('YOU DIED', bx + bw / 2, y, 34, PALETTE.danger, 'center', true);
      y += 40;
      text(game.deathCause, bx + bw / 2, y, 16, PALETTE.text, 'center');
    }
    y += 56;
    const summary = [
      `Quest: ${game.world.quest.name} — ${game.questDone ? 'complete' : 'unfinished'}`,
      `Turns ${game.turns}  ·  Regions visited ${game.visited.size}/9  ·  Foes slain ${game.foesSlain}`,
      `Gear carried: ${[...game.gear].join(', ') || 'none'}  ·  Herbs left ${game.herbs}`,
      `Outcome: ${game.outcome === 'win' ? 'WIN — relic, curse or beast settled, and home again' : 'LOSS — the mountain keeps its dead'}`,
    ];
    for (const line of summary) {
      text(line, bx + bw / 2, y, 16, PALETTE.text, 'center');
      y += 28;
    }
    y += 24;
    text('PRESS R TO TRY AGAIN', bx + bw / 2, y, 18, PALETTE.good, 'center', true);
    y += 36;
    text(CREDITS, bx + bw / 2, y, 13, PALETTE.dim, 'center');
  }

  function draw(game) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawTopBar(game);
    drawMap(game);
    drawPanel(game);
    drawLog(game);
    if (game.mode === MODE_TITLE) drawTitle(game);
    else if (game.mode === MODE_ENCOUNTER) drawEncounter(game);
    else if (game.mode === MODE_OVER) drawOver(game);
  }

  return { draw, resize };
}
