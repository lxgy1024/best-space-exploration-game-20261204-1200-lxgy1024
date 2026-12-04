// render.js — everything the canvas shows: the Reach, its sites, the ship,
// the scan ring, drifting particles, and the corner minimap.

import { WORLD_W, WORLD_H } from './world.js';

export function createCamera() {
  return { x: 0, y: 0, zoom: 1 };
}

export function fitCamera(cam, ship, viewW, viewH) {
  cam.x = Math.min(Math.max(ship.x - viewW / 2 / cam.zoom, 0), Math.max(0, WORLD_W - viewW / cam.zoom));
  cam.y = Math.min(Math.max(ship.y - viewH / 2 / cam.zoom, 0), Math.max(0, WORLD_H - viewH / cam.zoom));
}

export function worldToScreen(cam, wx, wy) {
  return { x: (wx - cam.x) * cam.zoom, y: (wy - cam.y) * cam.zoom };
}

export function screenToWorld(cam, sx, sy) {
  return { x: sx / cam.zoom + cam.x, y: sy / cam.zoom + cam.y };
}

function drawBackdrop(ctx, state, viewW, viewH, t) {
  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, viewW, viewH);
  const cam = state.camera;
  for (const n of state.system.nebulae) {
    const p = worldToScreen(cam, n.x, n.y);
    const r = n.r * cam.zoom;
    if (p.x + r < 0 || p.y + r < 0 || p.x - r > viewW || p.y - r > viewH) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, n.color + '0.20)');
    g.addColorStop(1, n.color + '0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  for (const s of state.system.stars) {
    const par = s.layer === 0 ? 0.55 : 0.85;
    const sx = (s.x - cam.x * par) * cam.zoom;
    const sy = (s.y - cam.y * par) * cam.zoom;
    if (sx < -4 || sy < -4 || sx > viewW + 4 || sy > viewH + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + s.tw);
    ctx.fillStyle = `rgba(210,226,255,${(0.35 + 0.5 * tw).toFixed(3)})`;
    ctx.fillRect(sx, sy, s.r * cam.zoom, s.r * cam.zoom);
  }
}

function drawStar(ctx, p, r, t) {
  const pulse = 1 + 0.03 * Math.sin(t * 0.7);
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 3.1 * pulse);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(0.35, 'rgba(255,150,60,0.30)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.1 * pulse, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffd166');
  body.addColorStop(1, '#f08c2e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
}

function planetPalette(site) {
  switch (site.kind) {
    case 'ice': return ['#dff6ff', '#7fd4e8', '#3d7ea6'];
    case 'lava': return ['#ffb37a', '#e8590c', '#5c1a06'];
    case 'ocean': return ['#bfe8ff', '#3f9fd8', '#144a7a'];
    case 'giant': return site.key === 'gullveig' ? ['#ffe3ae', '#e0a458', '#8a5a24'] : ['#e6ccff', '#9a6ae0', '#4a2a7a'];
    case 'garden': return ['#d8ffd0', '#6fce62', '#1f5c2e'];
    default: return ['#ffd9a0', '#c98d4e', '#6e4520'];
  }
}

function drawPlanet(ctx, site, p, r, t) {
  const [hi, mid, deep] = planetPalette(site);
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.15, p.x, p.y, r);
  g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.clip();
  if (site.kind === 'giant') {
    ctx.globalAlpha = 0.28; ctx.fillStyle = deep;
    for (let i = -2; i <= 2; i++) ctx.fillRect(p.x - r, p.y + i * r * 0.34 - r * 0.09, r * 2, r * 0.16);
    ctx.globalAlpha = 1;
  } else if (site.kind === 'lava') {
    ctx.strokeStyle = 'rgba(255,220,120,0.85)'; ctx.lineWidth = Math.max(1.4, r * 0.045);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x - r * 0.8, p.y + (i - 1) * r * 0.42);
      ctx.bezierCurveTo(p.x - r * 0.2, p.y + (i - 1) * r * 0.42 + r * 0.3, p.x + r * 0.3, p.y + (i - 1) * r * 0.42 - r * 0.25, p.x + r * 0.85, p.y + (i - 1) * r * 0.42 + r * 0.1);
      ctx.stroke();
    }
  } else if (site.kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - r * 0.82, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x + r * 0.2, p.y + r * 0.85, r * 0.45, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'garden') {
    ctx.strokeStyle = 'rgba(30,90,40,0.8)'; ctx.lineWidth = Math.max(1.2, r * 0.05);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(p.x + Math.cos(a) * r * 0.6, p.y + Math.sin(a) * r * 0.6 - r * 0.2, p.x + Math.cos(a) * r * 0.95, p.y + Math.sin(a) * r * 0.95);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + site.radius;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * 0.45, p.y + Math.sin(a) * r * 0.4, r * (0.1 + (i % 3) * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (site.key === 'gullveig') {
    ctx.strokeStyle = 'rgba(255,227,174,0.55)'; ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.45, r * 0.4, -0.35, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSite(ctx, state, site, t) {
  const cam = state.camera;
  const p = worldToScreen(cam, site.x, site.y);
  const r = Math.max(6, site.radius * cam.zoom);
  if (p.x + r * 3 < 0 || p.y + r * 3 < 0 || p.x - r * 3 > state.viewW || p.y - r * 3 > state.viewH) return;
  if (site.kind === 'star') drawStar(ctx, p, r, t);
  else if (site.kind === 'station') drawStation(ctx, p, r, t);
  else if (site.kind === 'derelict') drawDerelict(ctx, p, r, t);
  else if (site.kind === 'comet') drawComet(ctx, p, r, t);
  else if (site.kind === 'anomaly') drawAnomaly(ctx, p, r, t);
  else drawPlanet(ctx, site, p, r, t);

  if (site.charted) {
    ctx.strokeStyle = 'rgba(138,255,209,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.charted ? 'rgba(190,255,225,0.95)' : 'rgba(210,226,255,0.85)';
  ctx.fillText(site.charted ? site.name + ' ✓' : site.name, p.x, p.y + r + 20);
}

function drawStation(ctx, p, r, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(t * 0.12);
  ctx.strokeStyle = '#9fc2ff'; ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(159,194,255,0.6)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2.5, r * 0.16), 0, Math.PI * 2); ctx.fill();
}

function drawDerelict(ctx, p, r, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(0.6 + Math.sin(t * 0.2) * 0.03);
  ctx.fillStyle = '#5a6a86';
  ctx.fillRect(-r, -r * 0.22, r * 2, r * 0.44);
  ctx.fillStyle = '#42506a';
  ctx.fillRect(-r * 0.2, -r * 0.55, r * 0.7, r * 1.1);
  ctx.fillStyle = 'rgba(255,200,87,0.9)';
  for (let i = 0; i < 3; i++) ctx.fillRect(-r * 0.8 + i * r * 0.5, -r * 0.08, r * 0.14, r * 0.14);
  ctx.restore();
}

function drawComet(ctx, p, r, t) {
  const grad = ctx.createLinearGradient(p.x, p.y, p.x - r * 5, p.y - r * 2.4);
  grad.addColorStop(0, 'rgba(210,240,255,0.55)');
  grad.addColorStop(1, 'rgba(210,240,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - r * 0.7);
  ctx.lineTo(p.x - r * 5, p.y - r * 2.4);
  ctx.lineTo(p.x - r * 5, p.y + r * 1.4);
  ctx.lineTo(p.x, p.y + r * 0.7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.62, 0, Math.PI * 2); ctx.fill();
}

function drawAnomaly(ctx, p, r, t) {
  const wob = 1 + 0.08 * Math.sin(t * 1.3);
  ctx.fillStyle = '#05050d';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * wob, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(190,140,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * wob, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,140,255,0.3)';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.5 * wob, 0, Math.PI * 2); ctx.stroke();
}

function drawBelt(ctx, state) {
  const cam = state.camera;
  ctx.fillStyle = '#8a7a66';
  for (const rock of state.system.belt) {
    const p = worldToScreen(cam, rock.x, rock.y);
    const r = rock.r * cam.zoom;
    if (p.x + r < 0 || p.y + r < 0 || p.x - r > state.viewW || p.y - r > state.viewH) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.rot);
    ctx.globalAlpha = 0.5 + rock.shade * 0.4;
    ctx.beginPath();
    for (let i = 0; i < rock.verts; i++) {
      const a = (i / rock.verts) * Math.PI * 2;
      const rr = r * (0.7 + ((i * 37) % 10) / 22);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state, t) {
  const ship = state.ship;
  const p = worldToScreen(state.camera, ship.x, ship.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 0.75 + Math.random() * 0.5;
    const len = (ship.boosting ? 34 : 22) * flick;
    const flame = ctx.createLinearGradient(-10, 0, -10 - len, 0);
    flame.addColorStop(0, 'rgba(255,240,190,0.95)');
    flame.addColorStop(0.4, 'rgba(255,150,60,0.8)');
    flame.addColorStop(1, 'rgba(255,80,30,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -5); ctx.lineTo(-10 - len, 0); ctx.lineTo(-10, 5);
    ctx.closePath(); ctx.fill();
  }
  // The Kestrel-Dawn: a white dart with amber fins and a teal cockpit.
  ctx.fillStyle = '#f2f5ff';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-6, -7); ctx.lineTo(-11, -14); ctx.lineTo(-12, -4);
  ctx.lineTo(-12, 4); ctx.lineTo(-11, 14); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.moveTo(-6, -7); ctx.lineTo(-11, -14); ctx.lineTo(-12, -4); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 7); ctx.lineTo(-11, 14); ctx.lineTo(-12, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#37e0c8';
  ctx.beginPath(); ctx.ellipse(5, 0, 5, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawScan(ctx, state, t) {
  const scan = state.scan;
  if (!scan.target) return;
  const p = worldToScreen(state.camera, scan.target.x, scan.target.y);
  const base = scan.target.radius * state.camera.zoom;
  ctx.strokeStyle = 'rgba(138,255,209,0.35)'; ctx.lineWidth = 2;
  const sweep = base + 16 + 5 * Math.sin(t * 5);
  ctx.beginPath(); ctx.arc(p.x, p.y, sweep, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#8affd1'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y, sweep, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2); ctx.stroke();
  ctx.font = '13px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#8affd1';
  ctx.fillText('SCANNING ' + scan.target.name + ' — ' + Math.floor(scan.progress * 100) + '%', p.x, p.y - sweep - 12);
}

function drawWaypoint(ctx, state, t) {
  if (!state.waypoint) return;
  const ship = worldToScreen(state.camera, state.ship.x, state.ship.y);
  const wp = worldToScreen(state.camera, state.waypoint.x, state.waypoint.y);
  ctx.strokeStyle = 'rgba(255,200,87,0.4)';
  ctx.setLineDash([6, 8]);
  ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(wp.x, wp.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 1.8;
  const r = 9 + 2 * Math.sin(t * 3);
  ctx.beginPath(); ctx.arc(wp.x, wp.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wp.x - r, wp.y); ctx.lineTo(wp.x + r, wp.y);
  ctx.moveTo(wp.x, wp.y - r); ctx.lineTo(wp.x, wp.y + r);
  ctx.stroke();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const p = worldToScreen(state.camera, pt.x, pt.y);
    ctx.fillStyle = `rgba(${pt.color},${Math.max(0, pt.life / pt.maxLife).toFixed(3)})`;
    ctx.fillRect(p.x - pt.size / 2, p.y - pt.size / 2, pt.size, pt.size);
  }
}

export function drawMinimap(ctx, state) {
  const w = 196, h = 142, x0 = 14, y0 = state.viewH - h - 14;
  ctx.fillStyle = 'rgba(6,12,28,0.82)';
  ctx.strokeStyle = 'rgba(122,168,255,0.5)';
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.fill(); ctx.stroke();
  const sx = (wx) => x0 + (wx / WORLD_W) * w;
  const sy = (wy) => y0 + (wy / WORLD_H) * h;
  for (const s of state.system.sites) {
    const known = s.charted || state.effects.revealAll || s.kind === 'station';
    ctx.fillStyle = s.charted ? '#8affd1' : known ? '#ffc857' : 'rgba(140,160,200,0.35)';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.charted ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
  }
  const ship = state.ship;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(sx(ship.x), sy(ship.y), 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.arc(sx(ship.x), sy(ship.y), 5.5, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '10px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(160,185,235,0.9)';
  ctx.fillText('VEYRA REACH — CHART', x0 + 8, y0 + 14);
}

/** Draw one frame. */
export function drawFrame(ctx, state, t) {
  drawBackdrop(ctx, state, state.viewW, state.viewH, t);
  drawBelt(ctx, state);
  for (const site of state.system.sites) drawSite(ctx, state, site, t);
  drawWaypoint(ctx, state, t);
  drawScan(ctx, state, t);
  drawShip(ctx, state, t);
  drawParticles(ctx, state);
  drawMinimap(ctx, state);
}
