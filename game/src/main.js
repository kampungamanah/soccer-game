// Ember Cup entry point: game loop, human controls, clock and match flow.
import { BASE_PACE, MATCH_SECONDS, TEAMS, clamp } from './config.js';
import { MatchAudio } from './audio.js';
import { Input } from './input.js';
import { attemptTackle, choosePassReceiver, passBall, shootBall } from './actions.js';
import { updateTeamAi } from './ai.js';
import { finishGoalCelebration, spawnConfetti, stepBall, stepParticles, stepPlayers } from './physics.js';
import { drawStadium } from './render-pitch.js';
import { drawAimArrow, drawBall, drawControlledRing, drawParticles, drawPlayer } from './render-players.js';
import { drawHud } from './render-hud.js';
import { applyShotScene } from './shots.js';
import {
  chooseControlled, controlledPlayer, createMatch, resetKickoff, showBanner,
  startMatch, switchControlled,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = new Input(canvas);
const audio = new MatchAudio();
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261208;
const match = createMatch(1, seed);
applyShotScene(match, params.get('shot') || '');

window.addEventListener('pointerdown', () => audio.unlock());
window.addEventListener('keydown', () => audio.unlock());

function announceStatus() {
  statusLine.textContent = `${TEAMS[0].name} ${match.score[0]}, ${TEAMS[1].name} ${match.score[1]}, `
    + `minute ${Math.floor(match.clock)}, ${match.mode}`;
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'goal') audio.goalHorn();
    if (event.type === 'save' || event.type === 'block') audio.save();
    if (event.type === 'post') audio.post();
    if (event.type === 'bounce') audio.bounce();
    if (event.type === 'whistle') audio.whistle(1);
  }
  if (events.length) announceStatus();
}

function endMatch() {
  match.mode = 'end';
  match.charging = false;
  match.charge = 0;
  audio.fullTime();
  if (match.score[0] !== match.score[1]) {
    spawnConfetti(match, match.score[0] > match.score[1] ? 0 : 1, 640, 190);
  }
  announceStatus();
}

function updateClock(dt) {
  match.clock += dt;
  if (!match.goldenGoal && match.clock >= MATCH_SECONDS && match.score[0] === match.score[1]) {
    match.goldenGoal = true;
    match.crowdExcitement = 1;
    showBanner(match, 'GOLDEN GOAL', 'Next goal wins the Ember Cup', 2.4);
    audio.whistle(1);
    audio.crowdSwell(0.9);
  }
  if ((!match.goldenGoal && match.clock >= MATCH_SECONDS && match.score[0] !== match.score[1])
    || (match.goldenGoal && match.clock >= MATCH_SECONDS + 30)) {
    endMatch();
  }
}

function updateHuman(dt) {
  const player = controlledPlayer(match);
  if (!player) return;
  const move = input.moveVector();
  const moving = Math.hypot(move.x, move.y) > 0;
  const wantsSprint = input.sprinting && moving && player.stamina > 0.04;
  player.sprinting = wantsSprint;
  if (wantsSprint) player.stamina = clamp(player.stamina - dt * 0.3, 0, 1);
  const ownerPenalty = match.ball.owner === player ? 0.94 : 1;
  const speed = BASE_PACE * player.pace * ownerPenalty * (wantsSprint ? 1.42 : 1);
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  if (moving && !match.charging) player.facing = Math.atan2(move.y, move.x);

  if (input.switchPressed && match.ball.owner?.team !== 0) switchControlled(match);

  if (match.ball.owner === player) {
    if (input.passPressed) {
      const aimAngle = moving ? Math.atan2(move.y, move.x)
        : Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
      const receiver = choosePassReceiver(match, player, aimAngle);
      if (passBall(match, player, receiver, audio)) {
        match.charging = false;
        match.charge = 0;
      }
    } else if (input.shootHeld) {
      match.charging = true;
      match.charge = clamp(match.charge + dt / 0.85, 0, 1);
      player.facing = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
      player.vx *= 0.45;
      player.vy *= 0.45;
    } else if (match.charging) {
      shootBall(match, player, input.mouse, 0.25 + match.charge * 0.75, audio);
      match.charging = false;
      match.charge = 0;
    }
  } else {
    if (match.charging) {
      match.charging = false;
      match.charge = 0;
    }
    if (input.tacklePressed && match.ball.owner?.team === 1) {
      attemptTackle(match, player, audio);
    }
  }
}

function updatePlay(dt) {
  if (match.restartTimer > 0) {
    match.restartTimer -= dt;
    stepParticles(match, dt);
    return;
  }
  updateClock(dt);
  if (match.mode !== 'play') return;
  chooseControlled(match);
  updateHuman(dt);
  updateTeamAi(match, dt, audio);
  stepPlayers(match, dt);
  const events = [];
  stepBall(match, dt, events);
  handleEvents(events);
  stepParticles(match, dt);
  match.crowdExcitement += (0.28 - match.crowdExcitement) * dt * 0.22;
}

function updateGoal(dt) {
  match.goalTimer -= dt;
  match.clock += dt; // the match clock keeps running through the celebration
  stepParticles(match, dt);
  match.ball.x += match.ball.vx * dt;
  match.ball.y += match.ball.vy * dt;
  match.ball.x = clamp(match.ball.x, 62, 1218);
  match.ball.y = clamp(match.ball.y, 300, 460);
  match.ball.z = Math.max(0, match.ball.z - dt * 60);
  match.ball.vx *= 0.94;
  match.ball.vy *= 0.94;
  if (match.goalTimer > 0) return;
  if (match.goldenGoal || (match.clock >= MATCH_SECONDS && match.score[0] !== match.score[1])) {
    endMatch();
    return;
  }
  finishGoalCelebration(match);
  audio.whistle(1);
  announceStatus();
}

function update(dt) {
  match.time += dt;
  if (input.mutePressed) audio.toggleMute();
  if (match.mode === 'title') {
    const difficulty = input.difficultyPressed();
    if (difficulty >= 0) match.difficultyIndex = difficulty;
    if (input.startPressed) {
      audio.unlock();
      startMatch(match);
      audio.whistle(1);
      audio.crowdSwell(0.65);
      announceStatus();
    }
    stepParticles(match, dt);
    return;
  }
  if (match.mode === 'end') {
    stepParticles(match, dt);
    if (input.restartPressed) {
      startMatch(match);
      audio.whistle(1);
      announceStatus();
    }
    return;
  }
  if (input.pausePressed && match.mode === 'play') match.paused = !match.paused;
  if (match.paused) return;
  if (match.mode === 'goal') updateGoal(dt);
  else updatePlay(dt);
}

function render() {
  drawStadium(ctx, match);
  const player = controlledPlayer(match);
  if (player && (match.mode === 'play' || match.shotScene)) {
    drawControlledRing(ctx, player, match.time, match.charge);
    drawAimArrow(ctx, player, match.shotMouse || input.mouse, match.charging);
  }
  const sorted = match.players.slice().sort((a, b) => a.y - b.y);
  for (const candidate of sorted) drawPlayer(ctx, candidate, match);
  drawBall(ctx, match);
  drawParticles(ctx, match);
  drawHud(ctx, match);
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = Math.min(0.033, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  if (!match.shotScene) update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

announceStatus();
requestAnimationFrame(frame);

// A small handle for automated play-testing; harmless during normal play.
window.__emberCup = {
  match,
  start: () => startMatch(match),
  kickoff: (team) => resetKickoff(match, team, true),
  state: () => ({
    mode: match.mode,
    score: [...match.score],
    clock: match.clock,
    ownerTeam: match.ball.owner?.team ?? null,
    ball: { x: match.ball.x, y: match.ball.y, z: match.ball.z },
    controlled: controlledPlayer(match)?.number ?? null,
    stats: JSON.parse(JSON.stringify(match.stats)),
  }),
};
