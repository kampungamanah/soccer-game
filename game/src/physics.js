// Movement and ball physics: dribbling, saves, posts, goals and restarts.
import { BALL_RADIUS, DIFFICULTIES, GOAL, PITCH, PLAYER_RADIUS, TEAMS, clamp, distance } from './config.js';
import { goalkeeper, nearestOutfielder, outfielders, resetKickoff, showBanner } from './world.js';

export function stepPlayers(match, dt) {
  for (const player of match.players) {
    player.cooldown = Math.max(0, player.cooldown - dt);
    player.stumble = Math.max(0, player.stumble - dt);
    player.dive = Math.max(0, player.dive - dt);
    player.lunge = Math.max(0, (player.lunge || 0) - dt);
    if (!player.sprinting) player.stamina = clamp(player.stamina + dt * 0.16, 0, 1);
    const speedScale = player.stumble > 0 ? 0.28 : 1;
    player.x += player.vx * speedScale * dt;
    player.y += player.vy * speedScale * dt;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 12) player.runPhase += dt * speed * 0.055;
    player.x = clamp(player.x, PITCH.left - 26, PITCH.right + 26);
    player.y = clamp(player.y, PITCH.top - 8, PITCH.bottom + 8);
  }
  // Soft separation so players jostle instead of stacking on one spot.
  for (let i = 0; i < match.players.length; i++) {
    for (let j = i + 1; j < match.players.length; j++) {
      const a = match.players[i];
      const b = match.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const gap = Math.hypot(dx, dy);
      const minimum = PLAYER_RADIUS * 1.72;
      if (gap > 0.01 && gap < minimum) {
        const push = (minimum - gap) / 2;
        a.x -= (dx / gap) * push;
        a.y -= (dy / gap) * push;
        b.x += (dx / gap) * push;
        b.y += (dy / gap) * push;
      }
    }
  }
}

export function spawnConfetti(match, teamIndex, x, y) {
  const colours = [TEAMS[teamIndex].shirt, TEAMS[teamIndex].accent, '#ffffff', '#ffd23f'];
  for (let i = 0; i < 130; i++) {
    const angle = match.random() * Math.PI * 2;
    const speed = 60 + match.random() * 330;
    match.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 150,
      life: 1.4 + match.random() * 1.5,
      size: 3 + match.random() * 6,
      colour: colours[i % colours.length],
      spin: match.random() * Math.PI,
    });
  }
}

export function stepParticles(match, dt) {
  for (const particle of match.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.vx *= 0.985;
    particle.spin += dt * 7;
  }
  match.particles = match.particles.filter((particle) => particle.life > 0);
}

function awardGoal(match, scoringTeam, events) {
  match.score[scoringTeam] += 1;
  match.lastScorer = scoringTeam;
  match.mode = 'goal';
  match.goalTimer = 3.0;
  match.crowdExcitement = 1;
  match.ball.vx *= 0.1;
  match.ball.vy *= 0.1;
  match.ball.vz = Math.min(match.ball.vz, 0);
  for (const player of match.players) {
    player.celebrate = player.team === scoringTeam ? 2.6 : 0;
    player.vx = 0;
    player.vy = 0;
  }
  spawnConfetti(match, scoringTeam, match.ball.x, match.ball.y);
  spawnConfetti(match, scoringTeam, 640, 150);
  showBanner(match, 'GOAL!', `${TEAMS[scoringTeam].name}  ${match.score[0]} - ${match.score[1]}  ${TEAMS[1 - scoringTeam].name}`, 2.8);
  events.push({ type: 'goal', team: scoringTeam });
}

function restartWithBall(match, teamIndex, x, y, banner, sub) {
  const taker = teamIndex === null
    ? goalkeeper(match, match.ball.lastTouch === 0 ? 1 : 0)
    : nearestOutfielder(match, teamIndex, { x, y });
  taker.x = clamp(x, PITCH.left + 24, PITCH.right - 24);
  taker.y = clamp(y, PITCH.top + 24, PITCH.bottom - 24);
  taker.vx = 0;
  taker.vy = 0;
  taker.facing = TEAMS[taker.team].attackDir === 1 ? 0 : Math.PI;
  match.ball.x = taker.x + TEAMS[taker.team].attackDir * 24;
  match.ball.y = taker.y;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.z = 0;
  match.ball.vz = 0;
  match.ball.owner = taker;
  match.ball.passTargetId = null;
  match.ball.shotTeam = null;
  match.ball.lastTouch = taker.team;
  match.restartTimer = 0.75;
  showBanner(match, banner, sub, 1.25);
}

function handleOutOfBounds(match, events) {
  const ball = match.ball;
  if (ball.y < PITCH.top - BALL_RADIUS || ball.y > PITCH.bottom + BALL_RADIUS) {
    const team = 1 - ball.lastTouch;
    const y = ball.y < PITCH.top ? PITCH.top + 22 : PITCH.bottom - 22;
    restartWithBall(match, team, clamp(ball.x, PITCH.left + 40, PITCH.right - 40), y,
      'THROW-IN', `${TEAMS[team].name} ball`);
    events.push({ type: 'whistle' });
    return true;
  }
  if (ball.x < PITCH.left - BALL_RADIUS || ball.x > PITCH.right + BALL_RADIUS) {
    const defendingTeam = ball.x < PITCH.left ? 0 : 1;
    const attackingTeam = 1 - defendingTeam;
    if (ball.lastTouch === attackingTeam) {
      const keeper = goalkeeper(match, defendingTeam);
      restartWithBall(match, null, keeper.x, keeper.y, 'GOAL KICK', `${TEAMS[defendingTeam].name} restart`);
    } else {
      const cornerX = ball.x < PITCH.left ? PITCH.left + 26 : PITCH.right - 26;
      const cornerY = ball.y < GOAL.centre ? PITCH.top + 26 : PITCH.bottom - 26;
      restartWithBall(match, attackingTeam, cornerX, cornerY, 'CORNER', `${TEAMS[attackingTeam].name} to swing it in`);
    }
    events.push({ type: 'whistle' });
    return true;
  }
  return false;
}

function bounceOffPosts(match, events) {
  const ball = match.ball;
  const posts = [
    { x: PITCH.left, y: GOAL.top }, { x: PITCH.left, y: GOAL.bottom },
    { x: PITCH.right, y: GOAL.top }, { x: PITCH.right, y: GOAL.bottom },
  ];
  for (const post of posts) {
    const gap = distance(ball, post);
    if (gap < BALL_RADIUS + 7 && ball.z < 58) {
      const nx = (ball.x - post.x) / Math.max(1, gap);
      const ny = (ball.y - post.y) / Math.max(1, gap);
      const dot = ball.vx * nx + ball.vy * ny;
      ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
      ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
      ball.x = post.x + nx * (BALL_RADIUS + 8);
      ball.y = post.y + ny * (BALL_RADIUS + 8);
      match.crowdExcitement = Math.min(1, match.crowdExcitement + 0.35);
      showBanner(match, 'OFF THE POST!', 'So close', 1.1);
      events.push({ type: 'post' });
    }
  }
}

function keeperIntervention(match, events) {
  const ball = match.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 180 || ball.z > 62) return;
  for (const teamIndex of [0, 1]) {
    const keeper = goalkeeper(match, teamIndex);
    const goalX = teamIndex === 0 ? PITCH.left : PITCH.right;
    const headingToGoal = teamIndex === 0 ? ball.vx < -60 : ball.vx > 60;
    if (!headingToGoal || Math.abs(ball.x - goalX) > 150) continue;
    // A firmly struck shot is past the keeper before the dive fully extends.
    const powerFactor = ball.shotTeam !== null ? clamp(1.18 - (ball.shotPower || 0.6) * 0.5, 0.62, 1) : 1;
    const reach = 29 * powerFactor
      * (teamIndex === 1 ? DIFFICULTIES[match.difficultyIndex].keeperReach : 1.02);
    if (distance(ball, keeper) < reach) {
      keeper.dive = 0.65;
      keeper.diveDir = ball.y < keeper.y ? -1 : 1;
      match.stats.saves[teamIndex] += 1;
      if (speed < 560 && ball.shotTeam === null) {
        ball.owner = keeper;
        ball.vx = 0;
        ball.vy = 0;
        ball.z = 0;
        ball.lastTouch = teamIndex;
        keeper.holdTime = 0;
        showBanner(match, 'CLAIMED!', `${TEAMS[teamIndex].name} keeper holds it`, 1.0);
      } else {
        const away = teamIndex === 0 ? 1 : -1;
        ball.vx = away * (260 + match.random() * 180);
        ball.vy = (ball.y < GOAL.centre ? -1 : 1) * (240 + match.random() * 220);
        ball.vz = 150;
        ball.lastTouch = teamIndex;
        ball.shotTeam = null;
        showBanner(match, 'WHAT A SAVE!', `${TEAMS[teamIndex].name} keeper turns it away`, 1.35);
      }
      match.crowdExcitement = Math.min(1, match.crowdExcitement + 0.4);
      events.push({ type: 'save', team: teamIndex });
      return;
    }
  }
}

function playerInterception(match, events) {
  const ball = match.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (ball.z > 44) return;
  for (const player of match.players) {
    if (player.role === 'GK' || player.cooldown > 0.18) continue;
    if (distance(ball, player) > PLAYER_RADIUS + BALL_RADIUS + 4) continue;
    const isTarget = ball.passTargetId === player.id;
    const sameTeamPass = ball.passTargetId && player.team === ball.lastTouch;
    if (ball.shotTeam !== null && player.team !== ball.shotTeam && speed > 620) {
      // A defender can block a rocket, but it spins loose rather than sticking.
      if (match.random() < 0.55) {
        ball.vx *= -0.34;
        ball.vy = (match.random() - 0.5) * 520;
        ball.vz = 120;
        ball.lastTouch = player.team;
        ball.shotTeam = null;
        showBanner(match, 'BLOCKED!', 'A defender throws a body in the way', 1.0);
        events.push({ type: 'block' });
      }
      return;
    }
    const canControl = isTarget || speed < 430 || (sameTeamPass && speed < 560);
    const interceptChance = player.team !== ball.lastTouch && ball.passTargetId ? 0.42 : 1;
    if (canControl && match.random() < interceptChance) {
      ball.owner = player;
      ball.vx = 0;
      ball.vy = 0;
      ball.z = 0;
      ball.vz = 0;
      ball.lastTouch = player.team;
      ball.passTargetId = null;
      ball.shotTeam = null;
      if (player.team === 0) match.controlledId = player.id;
      events.push({ type: 'touch', team: player.team });
      return;
    }
  }
}

export function stepBall(match, dt, events) {
  const ball = match.ball;
  if (ball.owner) {
    const owner = ball.owner;
    ball.x = owner.x + Math.cos(owner.facing) * 25;
    ball.y = owner.y + Math.sin(owner.facing) * 25;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.z = 0;
    ball.vz = 0;
    ball.spin += dt * Math.hypot(owner.vx, owner.vy) * 0.04;
    match.stats.possession[owner.team] += dt;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 760 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -190) {
      ball.vz = -ball.vz * 0.42;
      events.push({ type: 'bounce' });
    } else {
      ball.vz = 0;
    }
  }
  const friction = ball.z > 4 ? 0.995 : 0.982;
  ball.vx *= Math.pow(friction, dt * 60);
  ball.vy *= Math.pow(friction, dt * 60);
  ball.spin += dt * Math.hypot(ball.vx, ball.vy) * 0.035;

  const inGoalMouth = ball.y > GOAL.top + 4 && ball.y < GOAL.bottom - 4 && ball.z < 72;
  if (inGoalMouth && ball.x < PITCH.left - 8) { awardGoal(match, 1, events); return; }
  if (inGoalMouth && ball.x > PITCH.right + 8) { awardGoal(match, 0, events); return; }
  bounceOffPosts(match, events);
  keeperIntervention(match, events);
  if (!ball.owner) playerInterception(match, events);
  if (!ball.owner && match.mode === 'play') handleOutOfBounds(match, events);
}

export function finishGoalCelebration(match) {
  if (match.goldenGoal) return 'end';
  resetKickoff(match, 1 - match.lastScorer, true);
  match.mode = 'play';
  return 'play';
}

export function looseBallChasers(match, teamIndex) {
  return outfielders(match, teamIndex)
    .slice()
    .sort((a, b) => distance(a, match.ball) - distance(b, match.ball));
}
