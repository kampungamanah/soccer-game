// Match state: squads, ball, clock, score, banners and kickoff resets.
import { FORMATION, GOAL, MATCH_SECONDS, PITCH, TEAMS, pitchX, pitchY } from './config.js';
import { makeRandom } from './random.js';

let nextPlayerId = 1;

export function createPlayer(teamIndex, slot) {
  const team = TEAMS[teamIndex];
  const fx = team.attackDir === 1 ? slot.fx : 1 - slot.fx;
  const home = { x: pitchX(fx), y: pitchY(slot.fy) };
  return {
    id: nextPlayerId++,
    team: teamIndex,
    role: slot.role,
    number: slot.number,
    pace: slot.pace,
    home,
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    facing: team.attackDir === 1 ? 0 : Math.PI,
    runPhase: Math.random() * Math.PI * 2,
    stamina: 1,
    cooldown: 0,
    stumble: 0,
    dive: 0,
    diveDir: 0,
    thinkAt: 0,
    target: { ...home },
    celebrate: 0,
  };
}

export function createMatch(difficultyIndex = 1, seed = 20261208) {
  nextPlayerId = 1;
  const players = [];
  TEAMS.forEach((team, teamIndex) => {
    FORMATION.forEach((slot) => players.push(createPlayer(teamIndex, slot)));
  });
  const match = {
    mode: 'title', // title | play | goal | end
    paused: false,
    difficultyIndex,
    players,
    ball: { x: pitchX(0.5), y: pitchY(0.5), vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, spin: 0 },
    score: [0, 0],
    clock: 0,
    goldenGoal: false,
    controlledId: null,
    charge: 0,
    charging: false,
    banner: '',
    bannerSub: '',
    bannerUntil: 0,
    goalTimer: 0,
    lastScorer: -1,
    kickoffTeam: 0,
    restartTimer: 0,
    message: 'Press ENTER or click to kick off',
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], saves: [0, 0], possession: [0, 0] },
    particles: [],
    crowdExcitement: 0.25,
    time: 0,
    random: makeRandom(seed),
    shotScene: false,
  };
  resetKickoff(match, 0, false);
  return match;
}

export function teamPlayers(match, teamIndex) {
  return match.players.filter((player) => player.team === teamIndex);
}

export function outfielders(match, teamIndex) {
  return teamPlayers(match, teamIndex).filter((player) => player.role !== 'GK');
}

export function goalkeeper(match, teamIndex) {
  return match.players.find((player) => player.team === teamIndex && player.role === 'GK');
}

export function playerById(match, id) {
  return match.players.find((player) => player.id === id) || null;
}

export function controlledPlayer(match) {
  return playerById(match, match.controlledId) || nearestOutfielder(match, 0, match.ball);
}

export function nearestOutfielder(match, teamIndex, point, excludeId = -1) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of outfielders(match, teamIndex)) {
    if (player.id === excludeId) continue;
    const d = Math.hypot(player.x - point.x, player.y - point.y);
    if (d < bestDistance) { bestDistance = d; best = player; }
  }
  return best;
}

export function resetPositions(match) {
  for (const player of match.players) {
    player.x = player.home.x;
    player.y = player.home.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = TEAMS[player.team].attackDir === 1 ? 0 : Math.PI;
    player.stumble = 0;
    player.dive = 0;
    player.target = { ...player.home };
  }
}

export function resetKickoff(match, teamIndex, announce = true) {
  resetPositions(match);
  match.ball.x = pitchX(0.5);
  match.ball.y = pitchY(0.5);
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.z = 0;
  match.ball.vz = 0;
  const taker = outfielders(match, teamIndex).find((player) => player.number === 9);
  taker.x = match.ball.x - TEAMS[teamIndex].attackDir * 26;
  taker.y = match.ball.y;
  taker.facing = TEAMS[teamIndex].attackDir === 1 ? 0 : Math.PI;
  match.ball.owner = taker;
  match.ball.lastTouch = teamIndex;
  match.kickoffTeam = teamIndex;
  match.charge = 0;
  match.charging = false;
  match.restartTimer = announce ? 0.85 : 0;
  if (announce) showBanner(match, 'KICK OFF', `${TEAMS[teamIndex].name} to restart`, 1.1);
  chooseControlled(match, true);
}

export function startMatch(match) {
  match.score = [0, 0];
  match.clock = 0;
  match.goldenGoal = false;
  match.lastScorer = -1;
  match.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0], saves: [0, 0], possession: [0, 0] };
  match.particles = [];
  match.mode = 'play';
  match.paused = false;
  resetKickoff(match, 0, true);
}

export function showBanner(match, text, sub = '', seconds = 1.6) {
  match.banner = text;
  match.bannerSub = sub;
  match.bannerUntil = match.time + seconds;
}

export function chooseControlled(match, force = false) {
  const owner = match.ball.owner;
  if (owner && owner.team === 0 && owner.role !== 'GK') {
    match.controlledId = owner.id;
    return;
  }
  const current = playerById(match, match.controlledId);
  if (!force && current && current.team === 0 && current.role !== 'GK') {
    const nearest = nearestOutfielder(match, 0, match.ball);
    const currentDistance = Math.hypot(current.x - match.ball.x, current.y - match.ball.y);
    const nearestDistance = Math.hypot(nearest.x - match.ball.x, nearest.y - match.ball.y);
    if (currentDistance < nearestDistance + 90) return;
  }
  match.controlledId = nearestOutfielder(match, 0, match.ball).id;
}

export function switchControlled(match) {
  const sorted = outfielders(match, 0)
    .slice()
    .sort((a, b) => Math.hypot(a.x - match.ball.x, a.y - match.ball.y)
      - Math.hypot(b.x - match.ball.x, b.y - match.ball.y));
  const index = sorted.findIndex((player) => player.id === match.controlledId);
  const next = sorted[(index + 1) % Math.min(3, sorted.length)];
  if (next) match.controlledId = next.id;
}

export function attackingGoalX(teamIndex) {
  return TEAMS[teamIndex].attackDir === 1 ? PITCH.right : PITCH.left;
}

export function defendingGoalX(teamIndex) {
  return TEAMS[teamIndex].attackDir === 1 ? PITCH.left : PITCH.right;
}

export function matchMinute(match) {
  return Math.min(120, match.clock);
}

export function isFullTime(match) {
  if (match.goldenGoal) return match.clock >= MATCH_SECONDS + 30;
  return match.clock >= MATCH_SECONDS && match.score[0] !== match.score[1];
}

export { GOAL };
