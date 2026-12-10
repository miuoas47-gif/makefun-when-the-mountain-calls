// Keyboard input. Held keys are not needed — this is a turn game, so every press is
// one turn: arrows or WASD move, F/R/I answer an encounter, Space starts, R restarts.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const CONFIRM = new Set(['Space', 'Enter']);
const RESTART = new Set(['KeyR']);

export function createInput() {
  let queuedMove = null;
  let encounterChoice = null;
  let actions = 0;
  let mode = 'title';

  /** The loop tells input which screen is up, so R means flee in a fight and restart on the end screen. */
  function setMode(next) {
    mode = next;
    if (mode !== 'encounter') encounterChoice = null;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (MOVES[event.code]) {
      queuedMove = MOVES[event.code];
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyF' && mode === 'encounter') { encounterChoice = 'fight'; event.preventDefault(); return; }
    if (event.code === 'KeyR') {
      if (mode === 'encounter') encounterChoice = 'flee';
      else if (mode === 'over') actions |= ACTION_RESTART;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyI' && mode === 'encounter') { encounterChoice = 'herb'; event.preventDefault(); return; }
    if (CONFIRM.has(event.code)) {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    }
  });

  return {
    setMode,
    /** The next queued move, or null. */
    takeMove() {
      const m = queuedMove;
      queuedMove = null;
      return m;
    },
    /** The next queued encounter choice, or null. */
    takeEncounterChoice() {
      const c = encounterChoice;
      encounterChoice = null;
      return c;
    },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
