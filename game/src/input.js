// input.js — keyboard and mouse state, sampled once per frame by the game
// loop so controls answer in the same frame they are pressed.

export function createInputState(canvas) {
  const input = {
    keysDown: new Set(),
    keysPressed: new Set(),
    mouseX: 640,
    mouseY: 300,
    mouseDown: false,
    clickQueued: false,
    parryQueued: false,
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!input.keysDown.has(key)) input.keysPressed.add(key);
    input.keysDown.add(key);
    if (key === ' ') input.parryQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keysDown.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouseDown = true;
    input.clickQueued = true;
    input.parryQueued = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  return input;
}

export function readMoveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keysDown.has('a') || input.keysDown.has('arrowleft')) x -= 1;
  if (input.keysDown.has('d') || input.keysDown.has('arrowright')) x += 1;
  if (input.keysDown.has('w') || input.keysDown.has('arrowup')) y -= 1;
  if (input.keysDown.has('s') || input.keysDown.has('arrowdown')) y += 1;
  const length = Math.hypot(x, y);
  if (length > 0) {
    x /= length;
    y /= length;
  }
  return { x, y };
}

export function consumeFrameInput(input) {
  const frame = {
    parryPressed: input.parryQueued,
    clicked: input.clickQueued,
    pressed: new Set(input.keysPressed),
  };
  input.parryQueued = false;
  input.clickQueued = false;
  input.keysPressed.clear();
  return frame;
}
