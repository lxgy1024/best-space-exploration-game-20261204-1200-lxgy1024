// main.js — Farlight Survey: boot, the flight loop, and the mission flow.
// Title -> flying -> survey complete. Screenshot states (?shot=...) stage
// real mid-game situations with the game's own systems, the way the kit's
// shots.json does, so the maker's screenshots are honest renders.

import { generateSystem, nearestSite } from './world.js';
import { createShip, createInput, bindInput, keyDown, stepShip, shipSpeed, SHIP } from './ship.js';
import { createScanState, stepScan, applyDiscovery, stepHarvest, callTow, surveyComplete } from './scan.js';
import { createCamera, fitCamera, screenToWorld, drawFrame } from './render.js';
import { createHud, updateHud, addLog, showBanner, showToast, tickOverlays, showTitle, showComplete, formatClock } from './hud.js';
import { ensureAudio, blipLaunch, blipDiscovery, blipWarn, blipTow, setScanHum } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hud = createHud(document);
const input = createInput();

const state = {
  mode: 'title',               // 'title' | 'playing' | 'complete'
  time: 0,
  system: generateSystem(seed),
  ship: null,
  scan: createScanState(),
  camera: createCamera(),
  effects: { fuelBurnScale: 1, revealAll: false },
  particles: [],
  waypoint: null,
  viewW: innerWidth,
  viewH: innerHeight,
  harvestNoteAt: -10,
  startedAt: 0,
};
state.ship = createShip(700, 2230);
state.ship.angle = -0.7;

function resize() {
  state.viewW = innerWidth;
  state.viewH = innerHeight;
  canvas.width = state.viewW;
  canvas.height = state.viewH;
}
addEventListener('resize', resize);
resize();

function siteByKey(key) {
  return state.system.sites.find((s) => s.key === key);
}

function logLaunch() {
  addLog(hud, state, 'Launched from <b>Farlight Anchorage</b>. Twelve sites to chart.', '');
  addLog(hud, state, 'Orders: scan every site. Watch the fuel — giants give it back.', '');
}

function launch() {
  if (state.mode === 'complete') { resetFlight(); return; }
  if (state.mode !== 'title') return;
  ensureAudio();
  state.mode = 'playing';
  state.startedAt = state.time;
  showTitle(hud, false);
  blipLaunch();
  if (!shot) logLaunch();
}

function resetFlight() {
  state.system = generateSystem(seed);
  state.ship = createShip(700, 2230);
  state.ship.angle = -0.7;
  state.scan = createScanState();
  state.effects = { fuelBurnScale: 1, revealAll: false };
  state.particles = [];
  state.waypoint = null;
  state.time = 0;
  hud.logList.innerHTML = '';
  hud.completeScreen.classList.add('hidden');
  state.mode = 'playing';
  logLaunch();
}

bindInput(input, canvas, launch);
addEventListener('keydown', (e) => ensureAudio());
addEventListener('wheel', (e) => {
  const z = state.camera.zoom * (e.deltaY < 0 ? 1.08 : 0.92);
  state.camera.zoom = Math.min(1.5, Math.max(0.55, z));
}, { passive: true });

function spawnParticles(x, y, n, color, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: life * (0.6 + Math.random() * 0.7), maxLife: life,
      color, size: size * (0.6 + Math.random() * 0.8),
    });
  }
}

function stepParticles(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.98; p.vy *= 0.98;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function onDiscovery(site) {
  const got = applyDiscovery(state, site);
  blipDiscovery();
  setScanHum(false);
  spawnParticles(site.x, site.y, 42, '138,255,209', 130, 1.4, 3.4);
  addLog(hud, state, '<b>' + site.name + '</b> charted. ' + site.title + ' (+' + got.data + ' Data)', 'find');
  showBanner(hud, site.title, site.text + got.extra, state.time, 6.5);
  if (surveyComplete(state.system)) {
    state.mode = 'complete';
    showComplete(hud, state);
    addLog(hud, state, '<b>Survey complete.</b> The Veyra Reach has a map at last.', 'find');
  }
}

function handleClicks() {
  if (!input.clickedAt) return;
  const w = screenToWorld(state.camera, input.clickedAt.x, input.clickedAt.y);
  input.clickedAt = null;
  if (state.mode !== 'playing') return;
  const { site, dist } = nearestSite(state.system, w.x, w.y);
  state.waypoint = site && dist < site.scanRange ? { x: site.x, y: site.y } : w;
}

function stepPlaying(dt) {
  state.time += dt;
  stepShip(state.ship, input, dt, state.effects);
  const ship = state.ship;
  if (state.demoThrust) ship.thrusting = true; // staged screenshot state: engine lit
  ship.x = Math.min(Math.max(ship.x, 30), 4400 - 30);
  ship.y = Math.min(Math.max(ship.y, 30), 3200 - 30);

  if (ship.thrusting && Math.random() < 0.6) {
    spawnParticles(
      ship.x - Math.cos(ship.angle) * 14, ship.y - Math.sin(ship.angle) * 14,
      1, '255,170,80', 40, 0.5, 2.6);
  }

  const wantScan = keyDown(input, 'e', ' ') || input.mouseDown;
  const finished = state.pinnedScan ? null : stepScan(state.scan, state.system, ship, wantScan, dt);
  setScanHum(state.scan.active && !state.pinnedScan);
  if (finished) onDiscovery(finished);

  const harvest = stepHarvest(state, dt);
  if (harvest === 'scoop-full') {
    addLog(hud, state, 'Tanks full — scooped from the giant\u2019s clouds.', '');
  } else if (harvest === 'docked-full') {
    addLog(hud, state, 'Docked at the Anchorage. Tanks full, log synced.', '');
  }

  if (ship.fuel <= 0 && !ship.fuelEmptyWarned) {
    ship.fuelEmptyWarned = true;
    blipWarn();
    if (ship.data >= SHIP.towCostData) {
      showToast(hud, 'Tank dry. Press R for an Anchorage tow — ' + SHIP.towCostData + ' Data.', state.time, 6);
      addLog(hud, state, 'Fuel exhausted. Drifting. A tow costs ' + SHIP.towCostData + ' Data (R).', 'warn');
    } else {
      showToast(hud, 'Tank dry and not enough Data for a tow. Drift to a giant or the Anchorage.', state.time, 6);
      addLog(hud, state, 'Fuel exhausted with no tow money. Momentum is all that is left.', 'warn');
    }
  }
  if (keyDown(input, 'r') && ship.fuel <= 0) {
    if (callTow(state)) {
      blipTow();
      addLog(hud, state, 'Tow skiff delivered ' + SHIP.towFuel + ' fuel. (-' + SHIP.towCostData + ' Data)', '');
      showToast(hud, 'Tow complete: ' + SHIP.towFuel + ' fuel aboard.', state.time, 4);
    }
  }
  handleClicks();
  stepParticles(dt);
}

// ---- screenshot states: honest mid-game situations, staged with the
// game's own scan/discovery systems so the log and HUD are real.
function stageShot(name) {
  state.mode = 'playing';
  showTitle(hud, false);
  const ship = state.ship;
  if (name === 'cover') {
    state.mode = 'title';
    showTitle(hud, true);
    ship.x = 860; ship.y = 2180; ship.angle = -0.5;
    state.camera.zoom = 0.72;
    logLaunch();
    return;
  }
  if (name === 'explore') {
    state.time = 168;
    for (const key of ['lantern', 'ossmere']) onDiscoveryQuiet(key);
    ship.x = 1560; ship.y = 1900; ship.vx = 66; ship.vy = -38;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.fuel = 71;
    state.demoThrust = true;
    state.waypoint = { x: siteByKey('nymphaea').x, y: siteByKey('nymphaea').y };
    state.time = 195;
    return;
  }
  if (name === 'discovery') {
    state.time = 372;
    for (const key of ['lantern', 'ossmere', 'comet', 'hulk', 'garden']) onDiscoveryQuiet(key);
    const threnos = siteByKey('threnos');
    ship.x = threnos.x - 150; ship.y = threnos.y + 95;
    ship.angle = -2.2; ship.fuel = 58;
    state.scan.target = threnos; state.scan.progress = 0.68; state.scan.active = true;
    state.pinnedScan = true;
    state.time = 402;
    return;
  }
  if (name === 'complete') {
    state.time = 402;
    for (const s of state.system.sites) {
      if (s.kind !== 'station' && !s.charted) {
        const got = applyDiscovery(state, s);
        state.time += 26;
        addLog(hud, state, '<b>' + s.name + '</b> charted. ' + s.title + ' (+' + got.data + ' Data)', 'find');
      }
    }
    addLog(hud, state, '<b>Survey complete.</b> The Veyra Reach has a map at last.', 'find');
    ship.x = 900; ship.y = 2200; ship.fuel = 43;
    state.time = 754;
    state.mode = 'complete';
    showComplete(hud, state);
  }
}

function onDiscoveryQuiet(key) {
  const site = siteByKey(key);
  if (!site || site.charted) return;
  const got = applyDiscovery(state, site);
  addLog(hud, state, '<b>' + site.name + '</b> charted. ' + site.title + ' (+' + got.data + ' Data)', 'find');
}

if (shot) stageShot(shot);

let last = performance.now();
function frame(nowMs) {
  const t = nowMs / 1000;
  let dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (state.mode === 'playing') stepPlaying(dt);
  else { state.time += dt * 0.25; stepParticles(dt); }
  fitCamera(state.camera, state.ship, state.viewW, state.viewH);
  drawFrame(ctx, state, t);
  updateHud(hud, state);
  tickOverlays(hud, state.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for the maker's own play-testing in the console.
window.farlight = { state, formatClock };
