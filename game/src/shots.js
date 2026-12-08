// Deterministic screenshot scenes, reached with ?shot=match|attack|goal|end.
// Each one arranges a real match state and renders it with the game's own code.
import { spawnConfetti, stepParticles } from './physics.js';
import { showBanner } from './world.js';

function place(match, team, number, x, y, facing = 0) {
  const player = match.players.find((candidate) => candidate.team === team && candidate.number === number);
  player.x = x;
  player.y = y;
  player.vx = Math.cos(facing) * 90;
  player.vy = Math.sin(facing) * 90;
  player.facing = facing;
  player.runPhase = player.id * 1.37;
  return player;
}

function scatterMatch(match) {
  // Ember in red attacking right, Tide in blue defending the right goal.
  place(match, 0, 1, 132, 382, 0);
  place(match, 0, 4, 330, 238, 0.25);
  place(match, 0, 5, 318, 522, -0.2);
  place(match, 0, 8, 742, 368, -0.12);
  place(match, 0, 9, 934, 272, 0.18);
  place(match, 0, 11, 902, 500, -0.3);
  place(match, 1, 1, 1146, 382, Math.PI);
  place(match, 1, 4, 986, 300, Math.PI + 0.4);
  place(match, 1, 5, 972, 478, Math.PI - 0.35);
  place(match, 1, 8, 812, 420, Math.PI + 0.25);
  place(match, 1, 9, 560, 300, Math.PI);
  place(match, 1, 11, 588, 486, Math.PI - 0.2);
}

function setBall(match, x, y, owner = null, z = 0) {
  match.ball.x = x;
  match.ball.y = y;
  match.ball.z = z;
  match.ball.vx = owner ? owner.vx : 520;
  match.ball.vy = owner ? owner.vy : -60;
  match.ball.vz = 0;
  match.ball.owner = owner;
  match.ball.spin = 2.4;
}

export function applyShotScene(match, name) {
  if (!['match', 'attack', 'goal', 'end'].includes(name)) return false;
  match.shotScene = true;
  match.time = 12.35;
  match.difficultyIndex = 1;
  match.stats = {
    shots: [9, 7], passes: [64, 51], tackles: [11, 9], saves: [4, 5],
    possession: [48, 39],
  };
  scatterMatch(match);

  if (name === 'match') {
    match.mode = 'play';
    match.score = [2, 1];
    match.clock = 63.42;
    const carrier = place(match, 0, 8, 742, 368, -0.1);
    setBall(match, 768, 366, carrier);
    match.controlledId = carrier.id;
    match.charge = 0.42;
    match.charging = true;
    match.shotMouse = { x: 1170, y: 330 };
    match.crowdExcitement = 0.72;
  }
  if (name === 'attack') {
    match.mode = 'play';
    match.score = [1, 1];
    match.clock = 78.18;
    const shooter = place(match, 0, 9, 918, 332, -0.16);
    shooter.lunge = 0.2;
    shooter.lungeAngle = -0.16;
    const keeper = place(match, 1, 1, 1138, 344, Math.PI);
    keeper.dive = 0.62;
    keeper.diveDir = -1;
    place(match, 1, 4, 1006, 402, Math.PI + 0.5);
    setBall(match, 1038, 306, null, 42);
    match.controlledId = shooter.id;
    match.crowdExcitement = 0.95;
    // No banner here: the rising shot and the diving keeper tell the story.
  }
  if (name === 'goal') {
    match.mode = 'goal';
    match.score = [3, 2];
    match.clock = 84.55;
    match.lastScorer = 0;
    for (const player of match.players) player.celebrate = player.team === 0 ? 2.4 : 0;
    place(match, 0, 9, 1018, 360, -0.4);
    place(match, 0, 11, 946, 452, -0.7);
    place(match, 0, 8, 838, 330, 0.2);
    const keeper = place(match, 1, 1, 1128, 438, Math.PI);
    keeper.dive = 0.5;
    keeper.diveDir = 1;
    setBall(match, 1206, 356, null, 18);
    match.controlledId = match.players.find((player) => player.team === 0 && player.number === 9).id;
    match.crowdExcitement = 1;
    spawnConfetti(match, 0, 1160, 380);
    spawnConfetti(match, 0, 640, 170);
    for (let i = 0; i < 26; i++) stepParticles(match, 1 / 60);
    showBanner(match, 'GOAL!', 'EMBER FC  3 - 2  TIDE UNITED', 3);
  }
  if (name === 'end') {
    match.mode = 'end';
    match.score = [3, 2];
    match.clock = 90;
    for (const player of match.players) {
      player.celebrate = player.team === 0 ? 2 : 0;
      player.vx = 0;
      player.vy = 0;
    }
    const carrier = place(match, 0, 8, 640, 430, 0);
    carrier.vx = 0;
    carrier.vy = 0;
    setBall(match, 666, 430, carrier);
    match.controlledId = carrier.id;
    match.crowdExcitement = 0.9;
    spawnConfetti(match, 0, 640, 180);
    for (let i = 0; i < 18; i++) stepParticles(match, 1 / 60);
  }
  return true;
}
