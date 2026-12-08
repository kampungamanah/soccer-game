// Keyboard and mouse input, translated into one readable control state.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 980, y: 380, down: false, clicked: false };
    this.listen();
  }

  listen() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('pointermove', (event) => this.trackMouse(event));
    this.canvas.addEventListener('pointerdown', (event) => {
      this.trackMouse(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
  }

  trackMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
  }

  held(...names) { return names.some((name) => this.keys.has(name)); }
  justPressed(...names) { return names.some((name) => this.pressed.has(name)); }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held('a', 'arrowleft')) x -= 1;
    if (this.held('d', 'arrowright')) x += 1;
    if (this.held('w', 'arrowup')) y -= 1;
    if (this.held('s', 'arrowdown')) y += 1;
    const length = Math.hypot(x, y);
    return length ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  }

  get sprinting() { return this.held('shift'); }
  get shootHeld() { return this.held(' ', 'k') || this.mouse.down; }
  get passPressed() { return this.justPressed('j', 'x'); }
  get tacklePressed() { return this.justPressed('j', 'x', ' '); }
  get switchPressed() { return this.justPressed('l', 'tab', 'c'); }
  get startPressed() { return this.justPressed('enter', ' ') || this.mouse.clicked; }
  get pausePressed() { return this.justPressed('p', 'escape'); }
  get mutePressed() { return this.justPressed('m'); }
  get restartPressed() { return this.justPressed('r', 'enter') || this.mouse.clicked; }

  difficultyPressed() {
    if (this.justPressed('1')) return 0;
    if (this.justPressed('2')) return 1;
    if (this.justPressed('3')) return 2;
    return -1;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
