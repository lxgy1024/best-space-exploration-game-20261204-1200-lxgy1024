// hud.js — the DOM instruments: fuel, data, sites, clock, the survey log,
// discovery banners and warning toasts.

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return 'T+' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export function createHud(doc) {
  return {
    fuelFill: doc.getElementById('fuel-fill'),
    fuelNum: doc.getElementById('fuel-num'),
    dataNum: doc.getElementById('data-num'),
    sitesNum: doc.getElementById('sites-num'),
    clock: doc.getElementById('clock'),
    logList: doc.getElementById('log'),
    banner: doc.getElementById('banner'),
    bannerTitle: doc.getElementById('banner-title'),
    bannerText: doc.getElementById('banner-text'),
    toast: doc.getElementById('toast'),
    titleScreen: doc.getElementById('title-screen'),
    completeScreen: doc.getElementById('complete-screen'),
    finalStats: doc.getElementById('final-stats'),
    bannerUntil: 0,
    toastUntil: 0,
  };
}

export function updateHud(hud, state) {
  const ship = state.ship;
  const pct = Math.max(0, (ship.fuel / ship.maxFuel) * 100);
  hud.fuelFill.style.width = pct.toFixed(1) + '%';
  hud.fuelFill.className = pct < 25 ? 'low' : '';
  hud.fuelNum.textContent = Math.ceil(ship.fuel) + ' / ' + ship.maxFuel;
  hud.dataNum.textContent = String(ship.data);
  const charted = state.system.sites.filter((s) => s.charted).length;
  const total = state.system.sites.filter((s) => s.kind !== 'station').length;
  hud.sitesNum.textContent = charted + ' / ' + total;
  hud.clock.textContent = formatClock(state.time);
}

/** Append a line to the survey log; the newest entry rides on top. */
export function addLog(hud, state, html, kind) {
  const li = document.createElement('li');
  if (kind) li.className = kind;
  li.innerHTML = '<span class="log-time">' + formatClock(state.time) + '</span>' + html;
  hud.logList.prepend(li);
  while (hud.logList.children.length > 9) hud.logList.lastChild.remove();
}

export function showBanner(hud, title, text, now, seconds) {
  hud.bannerTitle.textContent = title;
  hud.bannerText.textContent = text;
  hud.banner.classList.remove('hidden');
  hud.bannerUntil = now + seconds;
}

export function showToast(hud, text, now, seconds) {
  hud.toast.textContent = text;
  hud.toast.classList.remove('hidden');
  hud.toastUntil = now + seconds;
}

export function tickOverlays(hud, now) {
  if (hud.bannerUntil && now > hud.bannerUntil) {
    hud.banner.classList.add('hidden');
    hud.bannerUntil = 0;
  }
  if (hud.toastUntil && now > hud.toastUntil) {
    hud.toast.classList.add('hidden');
    hud.toastUntil = 0;
  }
}

export function showTitle(hud, show) {
  hud.titleScreen.classList.toggle('hidden', !show);
}

export function showComplete(hud, state) {
  hud.finalStats.innerHTML =
    'Data recovered: <b>' + state.ship.data + '</b> &middot; Fuel remaining: <b>' +
    Math.ceil(state.ship.fuel) + ' / ' + state.ship.maxFuel + '</b> &middot; Flight time: <b>' +
    formatClock(state.time) + '</b>';
  hud.completeScreen.classList.remove('hidden');
}
