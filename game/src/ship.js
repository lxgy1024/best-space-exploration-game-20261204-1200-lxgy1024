// ship.js — the Kestrel-Dawn: thrust-and-drift flight, keyboard + mouse input.

export const SHIP = {
  thrustAccel: 165,       // px/s^2 under main thrust
  boostMultiplier: 2.1,   // SHIFT boost thrust
  turnRate: 3.1,          // rad/s
  brakeRate: 2.4,         // velocity shed per second while braking
  driftKeep: 0.12,        // fraction of velocity lost per second (near-zero: you drift)
  fuelBurn: 3.4,          // fuel per second of main thrust
  fuelBurnBoost: 8.5,
  towCostData: 15,
  towFuel: 25,
};

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, maxFuel: 100, data: 0,
    thrusting: false, boosting: false, braking: false,
    fuelEmptyWarned: false,
  };
}

/** Keyboard + mouse state, filled by listeners in main.js. */
export function createInput() {
  return {
    keys: new Set(),
    mouseX: 0, mouseY: 0, mouseDown: false,
    clickedAt: null,        // {x, y} in screen space, consumed by main.js
    scanHeld: false,
  };
}

export function bindInput(input, canvas, onLaunch) {
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.keys.add(e.key.toLowerCase());
    if (e.key === 'Enter') onLaunch();
  });
  addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => { input.mouseX = e.clientX; input.mouseY = e.clientY; });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    input.clickedAt = { x: e.clientX, y: e.clientY };
    onLaunch();
  });
  addEventListener('mouseup', () => { input.mouseDown = false; });
}

export function keyDown(input, ...names) {
  return names.some((n) => input.keys.has(n));
}

/**
 * Advance the ship one step. Burns fuel only while thrusting; with an empty
 * tank the ship simply drifts — the Reach is patient, and so is momentum.
 */
export function stepShip(ship, input, dt, effects) {
  const turn = (keyDown(input, 'a', 'arrowleft') ? -1 : 0) + (keyDown(input, 'd', 'arrowright') ? 1 : 0);
  ship.angle += turn * SHIP.turnRate * dt;

  const wantThrust = keyDown(input, 'w', 'arrowup');
  const wantBoost = wantThrust && keyDown(input, 'shift');
  ship.boosting = wantBoost && ship.fuel > 0;
  ship.thrusting = wantThrust && ship.fuel > 0;
  if (ship.thrusting) {
    const accel = SHIP.thrustAccel * (ship.boosting ? SHIP.boostMultiplier : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    const burn = (ship.boosting ? SHIP.fuelBurnBoost : SHIP.fuelBurn) * effects.fuelBurnScale;
    ship.fuel = Math.max(0, ship.fuel - burn * dt);
  }

  ship.braking = keyDown(input, 's', 'arrowdown');
  if (ship.braking) {
    const keep = Math.max(0, 1 - SHIP.brakeRate * dt);
    ship.vx *= keep; ship.vy *= keep;
  }

  const drift = Math.exp(-SHIP.driftKeep * dt);
  ship.vx *= drift; ship.vy *= drift;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
