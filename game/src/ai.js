// Team AI: support runs, pressing, goalkeeper positioning and CPU attacks.
import { BASE_PACE, DIFFICULTIES, GOAL, PITCH, TEAMS, angleTo, clamp, distance } from './config.js';
import { choosePassReceiver, cpuAimPoint, keeperDistribute, passBall, shootBall, attemptTackle } from './actions.js';
import { attackingGoalX, defendingGoalX, goalkeeper, nearestOutfielder, outfielders } from './world.js';

export function steerTo(player, target, speedFactor = 1, arriveRadius = 26) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const gap = Math.hypot(dx, dy);
  if (gap < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const arrive = clamp(gap / arriveRadius, 0.18, 1);
  const speed = BASE_PACE * player.pace * speedFactor * arrive;
  player.vx = (dx / gap) * speed;
  player.vy = (dy / gap) * speed;
  if (speedFactor > 0.25) player.facing = Math.atan2(dy, dx);
  player.target = { x: target.x, y: target.y };
}

function shiftedHome(match, player) {
  const ballPull = (match.ball.x - (PITCH.left + PITCH.right) / 2) * 0.34;
  const ownBall = match.ball.owner?.team === player.team;
  const push = ownBall ? TEAMS[player.team].attackDir * 54 : -TEAMS[player.team].attackDir * 26;
  return {
    x: clamp(player.home.x + ballPull + push, PITCH.left + 24, PITCH.right - 24),
    y: clamp(player.home.y + (match.ball.y - GOAL.centre) * 0.16, PITCH.top + 24, PITCH.bottom - 24),
  };
}

function updateGoalkeeper(match, keeper, dt, audio) {
  const team = TEAMS[keeper.team];
  const goalX = defendingGoalX(keeper.team);
  const ballThreat = Math.abs(match.ball.x - goalX) < 360;
  const target = {
    x: goalX + team.attackDir * (ballThreat ? 42 : 30),
    y: clamp(GOAL.centre + (match.ball.y - GOAL.centre) * 0.42, GOAL.top - 8, GOAL.bottom + 8),
  };
  steerTo(keeper, target, ballThreat ? 1.02 : 0.82, 18);
  keeper.facing = angleTo(keeper, match.ball);
  if (match.ball.owner === keeper) {
    keeper.holdTime = (keeper.holdTime || 0) + dt;
    steerTo(keeper, { x: goalX + team.attackDir * 70, y: GOAL.centre }, 0.45);
    if (keeper.holdTime > 0.9) {
      keeper.holdTime = 0;
      keeperDistribute(match, keeper, audio);
    }
  } else {
    keeper.holdTime = 0;
  }
}

function supportTarget(match, player) {
  const home = shiftedHome(match, player);
  if (player.role === 'FW' && match.ball.owner?.team === player.team) {
    // Forwards stretch the last line instead of standing beside the carrier.
    home.x += TEAMS[player.team].attackDir * 92;
    home.y += player.number === 9 ? -44 : 44;
  }
  if (player.role === 'MF' && match.ball.owner?.team === player.team) {
    home.y += match.ball.y < GOAL.centre ? 86 : -86;
  }
  home.x = clamp(home.x, PITCH.left + 22, PITCH.right - 22);
  home.y = clamp(home.y, PITCH.top + 22, PITCH.bottom - 22);
  return home;
}

function pressingPlayers(match, teamIndex) {
  return outfielders(match, teamIndex)
    .slice()
    .sort((a, b) => distance(a, match.ball) - distance(b, match.ball))
    .slice(0, 2);
}

function updateOutfielderWithoutBall(match, player, difficulty) {
  const ball = match.ball;
  const owner = ball.owner;
  const cpuFactor = player.team === 1 ? difficulty.cpuPace : 0.98;
  if (!owner) {
    const chasers = pressingPlayers(match, player.team);
    const isPassTarget = ball.passTargetId === player.id;
    if (isPassTarget || chasers[0]?.id === player.id) {
      const predicted = { x: ball.x + ball.vx * 0.22, y: ball.y + ball.vy * 0.22 };
      steerTo(player, predicted, 1.08 * cpuFactor, 12);
    } else if (chasers[1]?.id === player.id && distance(player, ball) < 300) {
      steerTo(player, { x: ball.x, y: ball.y }, 0.96 * cpuFactor, 20);
    } else {
      steerTo(player, supportTarget(match, player), 0.82 * cpuFactor);
    }
    return;
  }
  if (owner.team === player.team) {
    steerTo(player, supportTarget(match, player), 0.9 * cpuFactor);
    return;
  }
  const pressers = pressingPlayers(match, player.team);
  const pressRank = pressers.findIndex((candidate) => candidate.id === player.id);
  const humanIsPressing = player.team === 0 && pressers[0]?.id === match.controlledId;
  if (pressRank === 0 || (pressRank === 1 && (player.team === 1 || humanIsPressing))) {
    const goalSide = {
      x: owner.x - TEAMS[owner.team].attackDir * 20,
      y: owner.y + (player.y < owner.y ? -8 : 8),
    };
    steerTo(player, goalSide, (pressRank === 0 ? 1.04 : 0.94) * cpuFactor, 10);
  } else {
    const home = shiftedHome(match, player);
    home.x -= TEAMS[player.team].attackDir * 34; // drop goal-side when defending
    steerTo(player, home, 0.86 * cpuFactor);
  }
}

function updateCpuCarrier(match, carrier, difficulty, audio) {
  const goal = { x: attackingGoalX(carrier.team), y: GOAL.centre };
  const goalDistance = distance(carrier, goal);
  const nearestDefender = nearestOutfielder(match, 0, carrier);
  const pressure = nearestDefender ? distance(carrier, nearestDefender) : 999;
  carrier.thinkAt -= 1 / 60;
  if (goalDistance < 302 && Math.abs(carrier.y - GOAL.centre) < 182) {
    if (carrier.thinkAt <= 0) {
      const power = clamp(0.52 + (345 - goalDistance) / 520, 0.5, 0.94) * difficulty.cpuShot + 0.18;
      shootBall(match, carrier, cpuAimPoint(match, carrier), power, audio);
      carrier.thinkAt = difficulty.cpuThink;
      return;
    }
  } else if (pressure < 92 && carrier.thinkAt <= 0) {
    const receiver = choosePassReceiver(match, carrier, angleTo(carrier, goal));
    if (receiver && match.random() < 0.82) passBall(match, carrier, receiver, audio);
    carrier.thinkAt = difficulty.cpuThink + match.random() * 0.25;
    return;
  } else if (carrier.thinkAt <= 0 && match.random() < 0.16) {
    const receiver = choosePassReceiver(match, carrier, angleTo(carrier, goal));
    if (receiver) passBall(match, carrier, receiver, audio);
    carrier.thinkAt = difficulty.cpuThink + 0.3;
    return;
  }
  // Dribble at goal, swerving away from the closest defender.
  let targetY = GOAL.centre + Math.sin(match.time * 1.7 + carrier.id) * 72;
  if (nearestDefender && pressure < 150) {
    targetY += carrier.y < nearestDefender.y ? -118 : 118;
  }
  steerTo(carrier, { x: goal.x, y: clamp(targetY, PITCH.top + 44, PITCH.bottom - 44) },
    0.98 * difficulty.cpuPace, 30);
}

function updateEmberAiCarrier(match, carrier, audio) {
  const goal = { x: attackingGoalX(0), y: GOAL.centre };
  if (distance(carrier, goal) < 300) {
    shootBall(match, carrier, cpuAimPoint(match, carrier), 0.72, audio);
    return;
  }
  steerTo(carrier, goal, 0.92, 30);
  carrier.thinkAt -= 1 / 60;
  if (carrier.thinkAt <= 0) {
    const receiver = choosePassReceiver(match, carrier, angleTo(carrier, goal));
    if (receiver) passBall(match, carrier, receiver, audio);
    carrier.thinkAt = 0.5;
  }
}

function maybeCpuTackle(match, player, difficulty, audio) {
  const owner = match.ball.owner;
  if (!owner || owner.team !== 0 || player.team !== 1) return;
  if (distance(player, owner) < 50 && player.cooldown <= 0 && match.random() < 0.013 * difficulty.cpuPace) {
    attemptTackle(match, player, audio);
  }
}

function maybeTeammateTackle(match, player, audio) {
  // Ember team-mates also step in, so the CPU cannot dribble through untouched
  // while the human is steering somebody else.
  const owner = match.ball.owner;
  if (!owner || owner.team !== 1 || player.team !== 0) return;
  if (distance(player, owner) < 48 && player.cooldown <= 0 && match.random() < 0.011) {
    attemptTackle(match, player, audio);
  }
}

export function updateTeamAi(match, dt, audio) {
  const difficulty = DIFFICULTIES[match.difficultyIndex];
  for (const player of match.players) {
    if (player.role === 'GK') {
      updateGoalkeeper(match, player, dt, audio);
      continue;
    }
    if (player.id === match.controlledId && player.team === 0) continue;
    if (match.ball.owner === player) {
      if (player.team === 1) updateCpuCarrier(match, player, difficulty, audio);
      else updateEmberAiCarrier(match, player, audio);
    } else {
      updateOutfielderWithoutBall(match, player, difficulty);
      maybeCpuTackle(match, player, difficulty, audio);
      maybeTeammateTackle(match, player, audio);
    }
  }
  // Keep a reference used by the HUD-free debug view honest about both keepers.
  void goalkeeper(match, 0);
  void goalkeeper(match, 1);
}
