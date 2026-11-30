// Emberfall Vale — keyboard and mouse input. Tracks held keys, the
// mouse position in world space, clicks, and single-press edges so the
// game loop can ask "was this just pressed?" once per frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseWorldX = 0;
    this.mouseWorldY = 0;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      this.keys.add(key);
      this.justPressed.add(key);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      this.mouseDown = true;
      this.mouseClicked = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button !== 0) return;
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  held(...keys) {
    return keys.some((k) => this.keys.has(k));
  }

  pressed(...keys) {
    return keys.some((k) => this.justPressed.has(k));
  }

  // Call at the end of each frame: edges live for exactly one update.
  endFrame() {
    this.justPressed.clear();
    this.mouseClicked = false;
  }

  // Convert the mouse position into world coordinates for aiming.
  updateWorldMouse(camera) {
    this.mouseWorldX = camera.x + this.mouseX;
    this.mouseWorldY = camera.y + this.mouseY;
  }
}
