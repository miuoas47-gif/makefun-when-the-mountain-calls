// Boot and the one loop: input is read every frame, each key press is one turn, and
// the renderer paints what is there. The game moves between four screens: title,
// play, encounter and over.
//
// ?seed=N fixes the pass. ?shot=start|encounter|return|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { createGame, startRun, restart, move, encounterAction, MODE_TITLE, MODE_PLAY, MODE_ENCOUNTER, MODE_OVER } from './game.js';
import { createInput, ACTION_CONFIRM, ACTION_RESTART } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);
// A handle for automated checks (and for players poking at the state in devtools).
window.__game = game;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  input.setMode(game.mode);
  announce('When the Mountain Calls. Press Space to begin.');

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (game.mode === MODE_TITLE) {
        startRun(game);
        announce(`Playing. Quest: ${game.world.quest.name}.`);
      }
    }
    if (actions & ACTION_RESTART && game.mode === MODE_OVER) {
      restart(game);
      startRun(game);
      announce('A new run begins. Same mountain, same seed.');
    }
    if (game.mode === MODE_PLAY) {
      const step = input.takeMove();
      if (step) {
        move(game, step[0], step[1]);
        if (game.mode === MODE_OVER) {
          announce(game.outcome === 'win' ? 'You made it home. The run is won.' : `You died. ${game.deathCause}`);
        }
      }
    } else if (game.mode === MODE_ENCOUNTER) {
      const choice = input.takeEncounterChoice();
      if (choice) {
        encounterAction(game, choice);
        if (game.mode === MODE_OVER) announce(`You died. ${game.deathCause}`);
      }
    }
    input.setMode(game.mode);
    renderer.draw(game);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
