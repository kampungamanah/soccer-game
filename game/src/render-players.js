// Player and ball rendering: kits, numbers, run cycles, dives and shadows.
import { BALL_RADIUS, PLAYER_RADIUS, TEAMS } from './config.js';

const SKIN_TONES = ['#f2c49b', '#c68642', '#8d5524', '#ffdbac', '#a0663a', '#e8b08a'];
const HAIR_COLOURS = ['#201612', '#3b2416', '#101010', '#6b4423', '#201612', '#2c2c34'];

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function drawPlayerShadow(ctx, player) {
  ctx.fillStyle = 'rgba(0,40,16,0.34)';
  ctx.beginPath();
  ctx.ellipse(player.x + 5, player.y + 17, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawControlledRing(ctx, player, time, charge) {
  ctx.save();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = -time * 34;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 14, 27, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Bouncing marker above the controlled player.
  const bob = Math.sin(time * 6) * 3;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(player.x - 9, player.y - 43 + bob);
  ctx.lineTo(player.x + 9, player.y - 43 + bob);
  ctx.lineTo(player.x, player.y - 30 + bob);
  ctx.closePath();
  ctx.fill();
  if (charge > 0) {
    ctx.strokeStyle = charge > 0.85 ? '#ff4747' : '#ffb03a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 31, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlayer(ctx, player, match) {
  const team = TEAMS[player.team];
  const isKeeper = player.role === 'GK';
  const shirt = isKeeper ? team.keeper : team.shirt;
  const celebrateJump = player.celebrate > 0 ? Math.abs(Math.sin(match.time * 9 + player.id)) * 13 : 0;
  const diveOffset = player.dive > 0 ? player.diveDir * 20 * Math.min(1, player.dive * 2.4) : 0;
  const lungeOffset = player.lunge > 0 ? 15 : 0;
  const x = player.x + Math.cos(player.lungeAngle || player.facing) * lungeOffset;
  const y = player.y + diveOffset - celebrateJump;
  const speed = Math.hypot(player.vx, player.vy);
  const stride = speed > 14 ? Math.sin(player.runPhase) * 10 : 0;
  const facingX = Math.cos(player.facing);
  const sideX = -Math.sin(player.facing);

  drawPlayerShadow(ctx, player);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.16, 1.16);
  if (player.dive > 0) ctx.rotate(player.diveDir * 0.72);
  if (player.stumble > 0.22) ctx.rotate(Math.sin(match.time * 26 + player.id) * 0.14);

  // Legs with socks and boots, swinging against the run cycle.
  ctx.lineCap = 'round';
  for (const legSide of [-1, 1]) {
    const swing = legSide * stride;
    const hipX = sideX * legSide * 6;
    const footX = hipX + facingX * swing;
    const footY = 15 + Math.abs(swing) * 0.22;
    ctx.strokeStyle = SKIN_TONES[player.id % SKIN_TONES.length];
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(hipX, 7);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.strokeStyle = isKeeper ? '#222222' : team.socks;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(hipX + (footX - hipX) * 0.55, 7 + (footY - 7) * 0.55);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.fillStyle = '#151515';
    ctx.beginPath();
    ctx.ellipse(footX + facingX * 4, footY + 2, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shorts.
  ctx.fillStyle = isKeeper ? '#222222' : team.shorts;
  roundedRect(ctx, -12, 2, 24, 13, 5);
  ctx.fill();

  // Arms swing opposite the legs; keepers spread theirs wide.
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 7;
  for (const armSide of [-1, 1]) {
    const spread = isKeeper ? 19 : 14;
    const swing = isKeeper ? 0 : -armSide * stride * 0.65;
    ctx.beginPath();
    ctx.moveTo(armSide * 10, -13);
    ctx.lineTo(armSide * spread + facingX * swing, isKeeper ? -3 : 3 + Math.abs(swing) * 0.2);
    ctx.stroke();
    ctx.fillStyle = SKIN_TONES[player.id % SKIN_TONES.length];
    ctx.beginPath();
    ctx.arc(armSide * spread + facingX * swing, isKeeper ? -3 : 3, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shirt with a chest stripe and the squad number.
  ctx.fillStyle = shirt;
  roundedRect(ctx, -14, -19, 28, 25, 9);
  ctx.fill();
  ctx.fillStyle = isKeeper ? 'rgba(0,0,0,0.22)' : team.shirtDark;
  ctx.fillRect(-14, -7, 28, 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, -11);

  // Head and hair.
  ctx.fillStyle = SKIN_TONES[player.id % SKIN_TONES.length];
  ctx.beginPath();
  ctx.arc(0, -27, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAIR_COLOURS[player.id % HAIR_COLOURS.length];
  ctx.beginPath();
  ctx.arc(0, -30.5, 9.2, Math.PI * 1.02, Math.PI * 2.02);
  ctx.fill();
  ctx.restore();
}

export function drawBall(ctx, match) {
  const ball = match.ball;
  const scale = 1 + ball.z / 150;
  const radius = BALL_RADIUS * scale;
  const drawY = ball.y - ball.z * 0.55;
  ctx.fillStyle = `rgba(0,40,16,${Math.max(0.12, 0.36 - ball.z / 420)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x + ball.z * 0.18, ball.y + 8, radius * 1.05, radius * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(ball.x, drawY);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#17202b';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(angle) * radius * 0.42;
    const py = Math.sin(angle) * radius * 0.42;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2 + 0.63;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius * 0.82, Math.sin(angle) * radius * 0.82, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  void PLAYER_RADIUS;
}

export function drawAimArrow(ctx, player, mouse, charging) {
  if (!charging) return;
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  const length = 72;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,210,63,0.95)';
  ctx.fillStyle = 'rgba(255,210,63,0.95)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(player.x + Math.cos(angle) * 30, player.y + Math.sin(angle) * 30);
  ctx.lineTo(player.x + Math.cos(angle) * length, player.y + Math.sin(angle) * length);
  ctx.stroke();
  ctx.translate(player.x + Math.cos(angle) * (length + 10), player.y + Math.sin(angle) * (length + 10));
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-7, -8);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, match) {
  for (const particle of match.particles) {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.spin);
    ctx.globalAlpha = Math.min(1, particle.life);
    ctx.fillStyle = particle.colour;
    ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
