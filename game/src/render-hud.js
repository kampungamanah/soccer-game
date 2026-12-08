// Scoreboard, clock, stamina, banners, title screen and full-time report.
import { DIFFICULTIES, TEAMS, VIEW, formatClock } from './config.js';
import { controlledPlayer } from './world.js';

function pill(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawScoreboard(ctx, match) {
  const width = 520;
  const x = (VIEW.width - width) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  pill(ctx, x, 14, width, 58, 16, 'rgba(10,20,38,0.92)');
  ctx.shadowBlur = 0;
  // Team colour blocks.
  pill(ctx, x + 10, 23, 118, 40, 10, TEAMS[0].shirt);
  pill(ctx, x + width - 128, 23, 118, 40, 10, TEAMS[1].shirt);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText(TEAMS[0].short, x + 69, 44);
  ctx.fillText(TEAMS[1].short, x + width - 69, 44);
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, VIEW.width / 2 - 54, 44);
  ctx.fillStyle = match.goldenGoal ? '#ffd23f' : '#bfe9ff';
  ctx.font = '800 27px ui-monospace, monospace';
  ctx.fillText(formatClock(match.clock), VIEW.width / 2 + 92, 38);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(match.goldenGoal ? 'GOLDEN GOAL' : DIFFICULTIES[match.difficultyIndex].name, VIEW.width / 2 + 92, 59);
  ctx.restore();
}

export function drawStaminaAndHints(ctx, match) {
  const player = controlledPlayer(match);
  ctx.save();
  pill(ctx, 18, VIEW.height - 38, 236, 28, 10, 'rgba(10,20,38,0.82)');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  #${player.number}`, 30, VIEW.height - 23);
  pill(ctx, 132, VIEW.height - 30, 108, 13, 6, 'rgba(255,255,255,0.22)');
  pill(ctx, 132, VIEW.height - 30, Math.max(8, 108 * player.stamina), 13, 6,
    player.stamina > 0.3 ? '#39d98a' : '#ff4747');
  pill(ctx, 386, VIEW.height - 38, 660, 28, 10, 'rgba(10,20,38,0.72)');
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move  •  SHIFT sprint  •  J pass / tackle  •  HOLD SPACE shoot, aim with mouse  •  L switch  •  P pause',
    716, VIEW.height - 23);
  ctx.restore();
}

export function drawBanner(ctx, match) {
  if (!match.banner || match.time > match.bannerUntil) return;
  const remaining = match.bannerUntil - match.time;
  const scale = remaining > 1.35 ? 1 + (remaining - 1.35) * 0.5 : 1;
  ctx.save();
  ctx.translate(VIEW.width / 2, 238);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bannerSize = match.banner.length > 12 ? 58 : match.banner.length > 8 ? 72 : 88;
  ctx.font = `900 ${bannerSize}px system-ui, sans-serif`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(8,18,34,0.88)';
  ctx.strokeText(match.banner, 0, 0);
  const gradient = ctx.createLinearGradient(0, -46, 0, 46);
  gradient.addColorStop(0, '#fff3b0');
  gradient.addColorStop(0.55, '#ffd23f');
  gradient.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = gradient;
  ctx.fillText(match.banner, 0, 0);
  if (match.bannerSub) {
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(match.bannerSub, 0, 66);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(match.bannerSub, 0, 66);
  }
  ctx.restore();
}

function drawPanel(ctx, x, y, width, height) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 30;
  pill(ctx, x, y, width, height, 26, 'rgba(8,18,34,0.9)');
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,210,63,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function drawTitleScreen(ctx, match) {
  ctx.fillStyle = 'rgba(5,12,24,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPanel(ctx, 290, 128, 700, 438);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText('EMBER CUP', VIEW.width / 2, 198);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('EMBER FC  vs  TIDE UNITED', VIEW.width / 2, 252);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Six-a-side arcade football: pass into space, press high,', VIEW.width / 2, 298);
  ctx.fillText('charge your shot and beat the keeper before full time.', VIEW.width / 2, 326);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move   •   SHIFT sprint   •   J pass & tackle', VIEW.width / 2, 378);
  ctx.fillText('Hold SPACE or mouse to shoot — aim with the mouse', VIEW.width / 2, 406);
  ctx.fillText('L switch player   •   P pause   •   M mute', VIEW.width / 2, 434);
  DIFFICULTIES.forEach((difficulty, index) => {
    const x = 430 + index * 150;
    const selected = match.difficultyIndex === index;
    pill(ctx, x, 466, 132, 42, 12, selected ? '#ffd23f' : 'rgba(255,255,255,0.14)');
    ctx.fillStyle = selected ? '#17202b' : '#ffffff';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`${index + 1}  ${difficulty.name}`, x + 66, 488);
  });
  const pulse = 0.72 + Math.sin(match.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', VIEW.width / 2, 540);
  ctx.restore();
}

function possessionPercent(match) {
  const total = match.stats.possession[0] + match.stats.possession[1];
  if (!total) return [50, 50];
  const first = Math.round((match.stats.possession[0] / total) * 100);
  return [first, 100 - first];
}

export function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(5,12,24,0.48)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPanel(ctx, 320, 104, 640, 492);
  const [first, second] = match.score;
  const headline = first === second ? 'FULL TIME — DRAW'
    : `${TEAMS[first > second ? 0 : 1].name} WIN THE CUP!`;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // A simple gold cup above the headline.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(606, 138);
  ctx.lineTo(674, 138);
  ctx.lineTo(666, 184);
  ctx.quadraticCurveTo(640, 202, 614, 184);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(602, 156, 17, Math.PI * 0.45, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(678, 156, 17, Math.PI * -0.45, Math.PI * 0.55);
  ctx.stroke();
  ctx.fillRect(632, 194, 16, 18);
  ctx.fillRect(612, 212, 56, 9);
  ctx.font = '900 43px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(headline, VIEW.width / 2, 262);
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short}  ${first} - ${second}  ${TEAMS[1].short}`, VIEW.width / 2, 326);
  const possession = possessionPercent(match);
  const rows = [
    ['Shots', match.stats.shots[0], match.stats.shots[1]],
    ['Passes', match.stats.passes[0], match.stats.passes[1]],
    ['Tackles won', match.stats.tackles[0], match.stats.tackles[1]],
    ['Saves', match.stats.saves[0], match.stats.saves[1]],
    ['Possession', `${possession[0]}%`, `${possession[1]}%`],
  ];
  ctx.font = '700 21px system-ui, sans-serif';
  rows.forEach((row, index) => {
    const y = 386 + index * 34;
    ctx.fillStyle = TEAMS[0].accent;
    ctx.fillText(String(row[1]), 500, y);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(row[0], VIEW.width / 2, y);
    ctx.fillStyle = TEAMS[1].accent;
    ctx.fillText(String(row[2]), 780, y);
  });
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK FOR A REMATCH', VIEW.width / 2, 568);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,12,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText('Press P to resume', VIEW.width / 2, 392);
  ctx.restore();
}

export function drawHud(ctx, match) {
  drawScoreboard(ctx, match);
  if (match.mode === 'play' || match.mode === 'goal') drawStaminaAndHints(ctx, match);
  drawBanner(ctx, match);
  if (match.mode === 'title') drawTitleScreen(ctx, match);
  if (match.mode === 'end') drawFullTime(ctx, match);
  if (match.paused && match.mode === 'play') drawPaused(ctx);
}
