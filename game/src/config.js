// Ember Cup configuration: pitch geometry, kits, formations and difficulty.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 92, right: 1188, top: 118, bottom: 642 };
export const GOAL = { top: 312, bottom: 448, depth: 36, get centre() { return (this.top + this.bottom) / 2; } };
export const MATCH_SECONDS = 90; // ninety real seconds, shown as a ninety-minute clock
export const GOLDEN_GOAL_SECONDS = 30;

export const TEAMS = [
  {
    id: 'ember', name: 'EMBER FC', short: 'EMB', attackDir: 1,
    shirt: '#e63b2e', shirtDark: '#a91f16', shorts: '#fff4e0', socks: '#e63b2e',
    keeper: '#ffd23f', accent: '#ffb03a',
  },
  {
    id: 'tide', name: 'TIDE UNITED', short: 'TID', attackDir: -1,
    shirt: '#1769d6', shirtDark: '#0d3f86', shorts: '#10233f', socks: '#7fd0ff',
    keeper: '#39d98a', accent: '#7fd0ff',
  },
];

// Five-a-side shape per team, as fractions of the pitch. Ember defends the
// left goal and attacks right; Tide is mirrored when the squad is built.
export const FORMATION = [
  { role: 'GK', number: 1, fx: 0.035, fy: 0.50, pace: 0.92 },
  { role: 'DF', number: 4, fx: 0.20, fy: 0.24, pace: 0.96 },
  { role: 'DF', number: 5, fx: 0.20, fy: 0.76, pace: 0.96 },
  { role: 'MF', number: 8, fx: 0.40, fy: 0.50, pace: 1.02 },
  { role: 'FW', number: 9, fx: 0.47, fy: 0.34, pace: 1.06 },
  { role: 'FW', number: 11, fx: 0.47, fy: 0.66, pace: 1.06 },
];

export const DIFFICULTIES = [
  { name: 'ROOKIE', cpuPace: 0.86, cpuThink: 0.42, cpuShot: 0.62, keeperReach: 0.82 },
  { name: 'PRO', cpuPace: 0.97, cpuThink: 0.28, cpuShot: 0.78, keeperReach: 1.0 },
  { name: 'LEGEND', cpuPace: 1.07, cpuThink: 0.18, cpuShot: 0.92, keeperReach: 1.14 },
];

export const PLAYER_RADIUS = 17;
export const BALL_RADIUS = 10;
export const BASE_PACE = 238;

export function pitchX(fraction) { return PITCH.left + fraction * (PITCH.right - PITCH.left); }
export function pitchY(fraction) { return PITCH.top + fraction * (PITCH.bottom - PITCH.top); }
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function angleTo(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
export function formatClock(matchSeconds) {
  const total = Math.max(0, Math.floor(matchSeconds));
  const minutes = Math.min(120, Math.floor(total));
  const seconds = Math.floor((matchSeconds - Math.floor(matchSeconds)) * 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
