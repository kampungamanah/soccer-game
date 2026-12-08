// On-ball actions: passing into space, charged shots and slide tackles.
import { GOAL, PITCH, TEAMS, angleTo, clamp, distance } from './config.js';
import { attackingGoalX, outfielders } from './world.js';

export function releaseBall(match, player, vx, vy, vz = 0) {
  const ball = match.ball;
  ball.owner = null;
  ball.x = player.x + Math.cos(player.facing) * 24;
  ball.y = player.y + Math.sin(player.facing) * 24;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
  ball.z = Math.max(ball.z, 2);
  ball.lastTouch = player.team;
  ball.passTargetId = null;
  ball.shotTeam = null;
  player.cooldown = Math.max(player.cooldown, 0.32);
}

export function choosePassReceiver(match, player, aimAngle) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of outfielders(match, player.team)) {
    if (mate.id === player.id) continue;
    const toMate = angleTo(player, mate);
    let angleGap = Math.abs(toMate - aimAngle);
    if (angleGap > Math.PI) angleGap = Math.PI * 2 - angleGap;
    const forward = (mate.x - player.x) * TEAMS[player.team].attackDir;
    const score = -angleGap * 260 + forward * 0.55 - distance(player, mate) * 0.22
      + (mate.role === 'FW' ? 36 : 0);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function passBall(match, player, receiver, audio) {
  if (!receiver || match.ball.owner !== player) return false;
  // Lead the receiver so the pass travels into the space they are running to.
  const lead = 0.34;
  const target = {
    x: clamp(receiver.x + receiver.vx * lead, PITCH.left + 18, PITCH.right - 18),
    y: clamp(receiver.y + receiver.vy * lead, PITCH.top + 18, PITCH.bottom - 18),
  };
  const gap = Math.max(40, distance(player, target));
  const speed = clamp(gap * 2.15, 330, 690);
  const angle = angleTo(player, target);
  player.facing = angle;
  releaseBall(match, player, Math.cos(angle) * speed, Math.sin(angle) * speed, gap > 330 ? 120 : 0);
  match.ball.passTargetId = receiver.id;
  match.stats.passes[player.team] += 1;
  audio?.pass();
  return true;
}

export function shootBall(match, player, aimPoint, power, audio) {
  if (match.ball.owner !== player) return false;
  const clampedPower = clamp(power, 0.18, 1);
  const goalX = attackingGoalX(player.team);
  const aim = {
    x: goalX + TEAMS[player.team].attackDir * 26,
    y: clamp(aimPoint.y, GOAL.top - 34, GOAL.bottom + 34),
  };
  // A full-power strike wanders a little; a placed finish stays true.
  const wander = (match.random() - 0.5) * (clampedPower > 0.86 ? 54 : 16);
  aim.y += wander;
  const angle = angleTo(player, aim);
  const speed = 560 + clampedPower * 620;
  player.facing = angle;
  releaseBall(match, player, Math.cos(angle) * speed, Math.sin(angle) * speed, 90 + clampedPower * 300);
  match.ball.shotTeam = player.team;
  match.ball.shotPower = clampedPower;
  match.stats.shots[player.team] += 1;
  match.crowdExcitement = Math.min(1, match.crowdExcitement + 0.3);
  audio?.kick(clampedPower);
  return true;
}

export function cpuAimPoint(match, player) {
  const keeperSide = match.random() < 0.5 ? GOAL.top + 26 : GOAL.bottom - 26;
  const error = (match.random() - 0.5) * 46;
  return { x: attackingGoalX(player.team), y: keeperSide + error };
}

export function attemptTackle(match, player, audio) {
  const ball = match.ball;
  if (player.cooldown > 0 || player.stumble > 0) return false;
  player.cooldown = 0.78;
  player.lunge = 0.24;
  player.lungeAngle = angleTo(player, ball);
  audio?.tackle();
  const owner = ball.owner;
  if (!owner || owner.team === player.team) {
    // A loose-ball lunge still nudges the ball away from danger.
    if (!owner && distance(player, ball) < 46) {
      const angle = angleTo(player, ball);
      ball.vx = Math.cos(angle) * 360;
      ball.vy = Math.sin(angle) * 360;
      ball.lastTouch = player.team;
      return true;
    }
    player.stumble = 0.32;
    return false;
  }
  const reach = distance(player, owner);
  if (reach > 58) {
    player.stumble = 0.38;
    return false;
  }
  const chance = clamp(0.86 - reach / 150 - (owner.pace - 1) * 0.4, 0.34, 0.82);
  match.stats.tackles[player.team] += 1;
  if (match.random() < chance) {
    owner.stumble = 0.5;
    ball.owner = player;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.lastTouch = player.team;
    ball.passTargetId = null;
    player.facing = angleTo(player, { x: attackingGoalX(player.team), y: GOAL.centre });
    return true;
  }
  player.stumble = 0.55;
  return false;
}

export function keeperDistribute(match, keeper, audio) {
  const mates = outfielders(match, keeper.team);
  const receiver = mates.reduce((best, mate) => {
    const score = (mate.x - keeper.x) * TEAMS[keeper.team].attackDir
      - Math.abs(mate.y - GOAL.centre) * 0.4;
    return !best || score > best.score ? { mate, score } : best;
  }, null)?.mate;
  return receiver ? passBall(match, keeper, receiver, audio) : false;
}
