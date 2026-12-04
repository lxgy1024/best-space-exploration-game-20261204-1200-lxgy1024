// scan.js — scanning sites, applying discoveries, fuel scooping and the tow.
// A discovery is never just points: artifacts refit the ship, giants refuel
// it, and every charted site redraws the route you plan next.

import { nearestSite } from './world.js';
import { SHIP } from './ship.js';

export const SCAN_SECONDS = 2.6;

export function createScanState() {
  return { target: null, progress: 0, active: false };
}

/** The uncharted site the ship could scan right now, or null. */
export function scannableSite(system, ship) {
  const { site, dist } = nearestSite(system, ship.x, ship.y);
  if (!site || site.charted) return null;
  if (site.kind === 'station') return null;
  return dist <= site.scanRange ? site : null;
}

/**
 * Advance scanning. Holding the scan key inside a site's range fills the
 * ring; drifting out or letting go drains it. Returns a finished site when
 * a scan completes on this step, else null.
 */
export function stepScan(scan, system, ship, wantScan, dt) {
  const site = scannableSite(system, ship);
  if (wantScan && site) {
    if (scan.target !== site) { scan.target = site; scan.progress = 0; }
    scan.active = true;
    scan.progress += dt / SCAN_SECONDS;
    if (scan.progress >= 1) {
      scan.target = null; scan.progress = 0; scan.active = false;
      return site;
    }
  } else {
    scan.active = false;
    scan.progress = Math.max(0, scan.progress - dt * 1.6);
    if (scan.progress === 0) scan.target = null;
  }
  return null;
}

/** Chart a site and apply what it holds. Returns the log/banner facts. */
export function applyDiscovery(state, site) {
  site.charted = true;
  const ship = state.ship;
  ship.data += site.data;
  let extra = '';
  if (site.effect === 'ion-sail') {
    state.effects.fuelBurnScale = 0.6;
    extra = ' Fuel burn reduced.';
  } else if (site.effect === 'deep-tanks') {
    ship.maxFuel = 150;
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 50);
    extra = ' Fuel capacity is now 150.';
  } else if (site.effect === 'cartographers-eye') {
    state.effects.revealAll = true;
    extra = ' The minimap now shows every site.';
  }
  return { data: site.data, extra };
}

/** Sites that give something back just for being near: giants and home. */
export function stepHarvest(state, dt) {
  const ship = state.ship;
  const { site, dist } = nearestSite(state.system, ship.x, ship.y);
  if (!site) return null;
  if (site.kind === 'giant' && dist < site.radius + 130) {
    const before = ship.fuel;
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 9 * dt);
    if (before < ship.maxFuel && ship.fuel >= ship.maxFuel) return 'scoop-full';
    return ship.fuel > before ? 'scooping' : null;
  }
  if (site.kind === 'station' && dist < site.scanRange) {
    const before = ship.fuel;
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 22 * dt);
    if (before < ship.maxFuel && ship.fuel >= ship.maxFuel) return 'docked-full';
    return ship.fuel > before ? 'docking' : null;
  }
  return null;
}

/** Emergency tow: an Anchorage skiff drags you home, for a fee in Data. */
export function callTow(state) {
  const ship = state.ship;
  if (ship.fuel > 0 || ship.data < SHIP.towCostData) return false;
  ship.data -= SHIP.towCostData;
  ship.fuel = SHIP.towFuel;
  ship.fuelEmptyWarned = false;
  return true;
}

export function chartedCount(system) {
  return system.sites.filter((s) => s.charted).length;
}

export function chartableTotal(system) {
  return system.sites.filter((s) => s.kind !== 'station').length;
}

export function surveyComplete(system) {
  return chartedCount(system) >= chartableTotal(system);
}
