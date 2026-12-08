// Stadium rendering: crowd, floodlights, striped pitch, markings and goals.
import { GOAL, PITCH, VIEW } from './config.js';

function crowdDot(x, y, time, excitement) {
  const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  const fraction = hash - Math.floor(hash);
  const colours = ['#f2c14e', '#e63b2e', '#7fd0ff', '#f7f3e8', '#39d98a', '#ff8fab', '#cdb4ff'];
  const bounce = Math.sin(time * (3 + excitement * 7) + fraction * 19) * (1 + excitement * 4);
  return { colour: colours[Math.floor(fraction * colours.length)], bounce, radius: 3.4 + fraction * 2.2 };
}

export function drawCrowd(ctx, match) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#101b33');
  gradient.addColorStop(0.5, '#1a2c4d');
  gradient.addColorStop(1, '#0c1426');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const bands = [
    { x: 0, y: 6, w: VIEW.width, h: 76 },
    { x: 0, y: 676, w: VIEW.width, h: 40 },
    { x: 4, y: 92, w: 58, h: 574 },
    { x: 1218, y: 92, w: 58, h: 574 },
  ];
  for (const band of bands) {
    for (let y = band.y + 8; y < band.y + band.h; y += 13) {
      for (let x = band.x + 8 + ((y / 13) % 2) * 6; x < band.x + band.w - 4; x += 13) {
        const dot = crowdDot(x, y, match.time, match.crowdExcitement);
        ctx.fillStyle = dot.colour;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(x, y + dot.bounce, dot.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  // Floodlight glow in the four corners.
  for (const [x, y] of [[70, 60], [1210, 60], [70, 680], [1210, 680]]) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 190);
    glow.addColorStop(0, 'rgba(255,244,190,0.5)');
    glow.addColorStop(1, 'rgba(255,244,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 190, y - 190, 380, 380);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawAdBoards(ctx) {
  const messages = ['EMBER CUP', 'PASS • PRESS • SHOOT', 'TIDE UNITED', 'GOLDEN GOAL', 'EMBER FC'];
  ctx.save();
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const boardWidth = (PITCH.right - PITCH.left) / messages.length;
  messages.forEach((message, index) => {
    const x = PITCH.left + index * boardWidth;
    for (const y of [88, 646]) {
      ctx.fillStyle = index % 2 ? '#10233f' : '#e63b2e';
      ctx.fillRect(x, y, boardWidth - 3, 27);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(message, x + boardWidth / 2, y + 14);
    }
  });
  ctx.restore();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawPitch(ctx) {
  const width = PITCH.right - PITCH.left;
  const height = PITCH.bottom - PITCH.top;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#2e9e4f';
  ctx.fillRect(PITCH.left - 14, PITCH.top - 6, width + 28, height + 12);
  ctx.shadowBlur = 0;
  // Mowing stripes.
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#35ad58' : '#2b9a4c';
    ctx.fillRect(PITCH.left + (width / stripes) * i, PITCH.top, width / stripes + 1, height);
  }
  // A soft centre sheen so the surface does not read flat.
  const sheen = ctx.createRadialGradient(640, 380, 80, 640, 380, 720);
  sheen.addColorStop(0, 'rgba(255,255,220,0.13)');
  sheen.addColorStop(1, 'rgba(0,60,20,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.left, PITCH.top, width, height);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.left, PITCH.top, width, height);
  line(ctx, 640, PITCH.top, 640, PITCH.bottom);
  ctx.beginPath();
  ctx.arc(640, GOAL.centre, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(640, GOAL.centre, 6, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [-1, 1]) {
    const edge = side < 0 ? PITCH.left : PITCH.right;
    const inward = -side;
    // Penalty box and six-yard box.
    ctx.strokeRect(side < 0 ? edge : edge - 168, GOAL.centre - 142, 168, 284);
    ctx.strokeRect(side < 0 ? edge : edge - 68, GOAL.centre - 82, 68, 164);
    const spotX = edge + inward * 118;
    ctx.beginPath();
    ctx.arc(spotX, GOAL.centre, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, GOAL.centre, 62, side < 0 ? -0.95 : Math.PI - 0.95, side < 0 ? 0.95 : Math.PI + 0.95);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [x, y, start] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 18, start, start + Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGoal(ctx, side) {
  // side -1: left goal, +1: right goal. Net box sits behind the line.
  const lineX = side < 0 ? PITCH.left : PITCH.right;
  const backX = lineX + side * GOAL.depth;
  ctx.save();
  ctx.fillStyle = 'rgba(240,248,255,0.28)';
  ctx.fillRect(Math.min(lineX, backX), GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let y = GOAL.top; y <= GOAL.bottom; y += 13) line(ctx, lineX, y, backX, y);
  for (let i = 0; i <= 3; i++) {
    const x = lineX + side * (GOAL.depth / 3) * i;
    line(ctx, x, GOAL.top, x, GOAL.bottom);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  line(ctx, lineX, GOAL.top, backX, GOAL.top);
  line(ctx, lineX, GOAL.bottom, backX, GOAL.bottom);
  line(ctx, backX, GOAL.top, backX, GOAL.bottom);
  ctx.fillStyle = '#ffffff';
  for (const y of [GOAL.top, GOAL.bottom]) {
    ctx.beginPath();
    ctx.arc(lineX, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStadium(ctx, match) {
  drawCrowd(ctx, match);
  drawAdBoards(ctx);
  drawPitch(ctx);
  drawGoal(ctx, -1);
  drawGoal(ctx, 1);
}
