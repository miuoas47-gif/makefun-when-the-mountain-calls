// Every tuning number, colour and piece of fixed text for When the Mountain Calls.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The map grid, in character cells. */
export const GRID = { cols: 46, rows: 24 };

/** Pixels per map cell, and where the map sits on the 1280x720 field. */
export const CELL = 18;
export const MAP_ORIGIN = { x: 24, y: 66 };

/** The side panel: x, width and the text sizes used inside it. */
export const PANEL = { x: 884, width: 372, titleSize: 20, headSize: 17, bodySize: 15, smallSize: 13 };

export const FONT = '"Courier New", Courier, monospace';

export const PALETTE = {
  backdrop: '#0b0e14',
  topbar: '#141a26',
  mapBg: '#10141d',
  panelBg: '#151b28',
  panelEdge: '#2c3648',
  text: '#e8e4d8',
  muted: '#9aa3b2',
  dim: '#5c6675',
  title: '#ffd479',
  quest: '#8fd3ff',
  danger: '#ff7a6e',
  good: '#7ddc8a',
  herb: '#7ddc8a',
  player: '#ffd479',
  enemy: '#ff7a6e',
  gear: '#8fd3ff',
  snow: '#dfe9f5',
  tree: '#5da864',
  chasm: '#3b6ea5',
  dark: '#05070a',
  rock: '#8a7f6a',
  shrine: '#c9a7ff',
  banner: '#ffcf5c',
};

/** The nine regions of the pass, in the order the trail visits them. */
export const REGIONS = [
  { id: 1, name: 'Trailhead', theme: 'trail' },
  { id: 2, name: 'Pinewood', theme: 'pines' },
  { id: 3, name: 'Scree Slope', theme: 'scree' },
  { id: 4, name: 'Chasm Crossing', theme: 'chasm' },
  { id: 5, name: 'Old Watchtower', theme: 'tower' },
  { id: 6, name: 'Cold Ridge', theme: 'ridge' },
  { id: 7, name: 'Shrine of Echoes', theme: 'shrine' },
  { id: 8, name: 'Dark Halls', theme: 'halls' },
  { id: 9, name: 'The Summit', theme: 'summit' },
];

/** The seed's one quest. Seed 1 is the curse; the others rotate by seed % 3. */
export const QUESTS = [
  {
    kind: 'relic',
    name: 'Recover the Relic',
    goal: 'Find the Sun Relic on the Summit and carry it home.',
    clue: 'The relic sleeps beneath the third cairn, past the dark halls.',
    targetGlyph: '%',
    targetName: 'Sun Relic',
    done: 'Relic recovered!',
  },
  {
    kind: 'curse',
    name: 'Break the Curse',
    goal: 'Reach the Cursed Spring on the Summit and break the curse.',
    clue: 'The curse breaks where the spring runs clear — carry light into the dark.',
    targetGlyph: 'O',
    targetName: 'Cursed Spring',
    done: 'The curse is broken!',
  },
  {
    kind: 'beast',
    name: 'Drive Out the Beast',
    goal: 'Drive the Grey Beast from its den on the Summit.',
    clue: 'The beast fears fire — bring a torch, and drive it from its den.',
    targetGlyph: 'B',
    targetName: 'Grey Beast',
    done: 'The beast is driven out!',
  },
];

/** Gear that gates danger. Each entry names the hazard it opens. */
export const GEAR_DEFS = [
  { id: 'rope', name: 'Rope & Pitons', glyph: 'r', blurb: 'Cross the chasm' },
  { id: 'cloak', name: 'Warm Cloak', glyph: 'c', blurb: 'Survive the Cold Ridge' },
  { id: 'torch', name: 'Storm Torch', glyph: 't', blurb: 'Light the Dark Halls' },
];

export const PLAYER_MAX_HP = 20;
export const HERB_HEAL = 6;
export const COLD_DAMAGE = 2;
export const ROCKFALL_DAMAGE = 3;

/** Foes that roam the pass: glyph, name, hit points, damage, where they live. */
export const FOE_KINDS = [
  { glyph: 'g', name: 'Mountain Goat', hp: 4, dmg: 1, regions: [2, 3] },
  { glyph: 'w', name: 'Snow Wolf', hp: 6, dmg: 2, regions: [3, 6] },
  { glyph: 's', name: 'Rock Sprite', hp: 5, dmg: 2, regions: [4, 5] },
  { glyph: 'b', name: 'Cave Bat', hp: 3, dmg: 1, regions: [7, 8] },
];

export const CREDITS = 'All art: original ASCII — no external assets.';
export const BYLINE = 'When the Mountain Calls — an original ASCII roguelike';
