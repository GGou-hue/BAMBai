// Boot watchdog for the loading screen.
//
// Why this exists: the engine's boot does the heavy city build in one long
// synchronous block (physics, colliders, trees, minimap). While that runs the
// main thread is busy, so the eased "%" on the loading screen cannot advance —
// it sits at whatever it reached (usually ~68%) and the whole page looks dead.
// Nothing is actually wrong; the browser just can't repaint.
//
// This module keeps the screen honest:
//  - it notices when the percentage stops moving and says what is happening,
//  - the "working" indicator is pure CSS, so it keeps animating on the
//    compositor even while the main thread is blocked,
//  - any boot error (thrown, rejected, or a watchdog timeout) is shown on the
//    loading screen with a Reload and a "try Lite mode" button instead of
//    leaving the player staring at a frozen number.

const STALL_MS = 25000;        // % unchanged this long => the sync build is running
const BLOCKED_GAP_MS = 3000;   // a timer gap this big means the thread was blocked
const GIVEUP_MS = 480000;      // 8 min and still not playable => offer lite mode

const CSS = `
.bambai-boot-status {
  position: fixed; left: 50%; bottom: calc(6vh + 148px); translate: -50% 0;
  z-index: 40; display: none; align-items: center; gap: .7em;
  max-width: min(34em, 86vw); padding: .7em 1em;
  background: rgba(9, 5, 15, .88); border: 1px solid rgba(255, 255, 255, .16);
  border-radius: .8em; color: #f6efe4;
  font: 600 .92em/1.35 "Inter Tight", system-ui, sans-serif;
  box-shadow: 0 10px 34px rgba(0, 0, 0, .55);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  pointer-events: none; text-align: left;
}
.bambai-boot-status.on { display: flex; }
.bambai-boot-status.err { border-color: rgba(255, 92, 68, .8); background: rgba(38, 10, 10, .94); pointer-events: auto; }
.bambai-boot-status .bs-dots { flex: 0 0 auto; display: inline-flex; gap: .18em; }
.bambai-boot-status .bs-dots i {
  width: .42em; height: .42em; border-radius: 50%; background: var(--marigold, #ffb22e);
  animation: bambai-bs 1.15s ease-in-out infinite;
}
.bambai-boot-status .bs-dots i:nth-child(2) { animation-delay: .16s; }
.bambai-boot-status .bs-dots i:nth-child(3) { animation-delay: .32s; }
@keyframes bambai-bs { 0%, 100% { opacity: .25; scale: .8; } 45% { opacity: 1; scale: 1.1; } }
.bambai-boot-status b { color: var(--marigold, #ffb22e); font-weight: 800; }
.bambai-boot-status .bs-acts { display: flex; gap: .5em; margin-top: .55em; flex-wrap: wrap; }
.bambai-boot-status button {
  font: 800 .82em/1 "Inter Tight", system-ui, sans-serif; letter-spacing: .06em;
  text-transform: uppercase; padding: .6em .9em; border-radius: .5em; cursor: pointer;
  border: 1px solid rgba(255, 255, 255, .28); background: rgba(255, 255, 255, .1); color: #fff;
}
.bambai-boot-status button.primary { background: var(--marigold, #ffb22e); border-color: transparent; color: #17101f; }
.bambai-boot-status .bs-msg { word-break: break-word; }
/* the road bar keeps a moving sheen during the sync build (compositor only) */
.bambai-boot-slow .nu-road::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .5), transparent);
  background-size: 45% 100%; background-repeat: no-repeat;
  animation: bambai-road 1.5s linear infinite;
}
@keyframes bambai-road { from { background-position: -50% 0; } to { background-position: 150% 0; } }
@media (prefers-reduced-motion: reduce) {
  .bambai-boot-status .bs-dots i { animation: none; }
  .bambai-boot-slow .nu-road::after { animation: none; }
}
`;

let el = null;
let msgEl = null;
let actsEl = null;
let started = false;
let lastPct = null;
let lastPctAt = 0;
let lastTick = 0;
let born = 0;
let failed = false;
const log = [];

// record a stage name so an error can say where it died
export function bootStage(name) {
  log.push({ name, at: Math.round(performance.now()) });
  if (log.length > 12) log.shift();
  const b = document.getElementById('boot-label');
  if (b) b.textContent = name;
  if (failed) return;
  hide(); // a new stage means we are moving again
}

function mount() {
  if (el) return el;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  el = document.createElement('div');
  el.className = 'bambai-boot-status';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span class="bs-dots"><i></i><i></i><i></i></span><div class="bs-msg"></div>';
  msgEl = el.querySelector('.bs-msg');
  document.body.append(el);
  return el;
}

function show(html, { error = false, acts = false } = {}) {
  mount();
  if (failed && !error) return; // never talk over a real failure
  if (msgEl.dataset.html !== html) { // rewrite only on change: keeps the dots animating
    msgEl.innerHTML = html;
    msgEl.dataset.html = html;
  }
  el.classList.add('on');
  el.classList.toggle('err', error);
  document.documentElement.classList.add('bambai-boot-slow');
  if (acts && !actsEl) {
    actsEl = document.createElement('div');
    actsEl.className = 'bs-acts';
    actsEl.innerHTML = '<button class="primary" data-bs="reload">Reload</button>'
      + '<button data-bs="lite">Try Lite mode</button>'
      + '<button data-bs="copy">Copy report</button>';
    msgEl.append(actsEl);
    if (actsEl.parentElement !== msgEl) msgEl.append(actsEl);
    actsEl.addEventListener('click', (e) => {
      const a = e.target.closest('[data-bs]')?.dataset.bs;
      if (a === 'reload') location.reload();
      if (a === 'lite') location.href = liteUrl();
      if (a === 'copy') {
        const report = failed?.report ?? `stuck at ${lastPct}%`;
        navigator.clipboard?.writeText(report).then(() => {
          e.target.textContent = 'Copied';
        }, () => { e.target.textContent = 'Copy failed'; });
      }
    });
  }
}

function hide() {
  if (!el) return;
  el.classList.remove('on', 'err');
  document.documentElement.classList.remove('bambai-boot-slow');
}

function liteUrl() {
  // lowest preset + the engine's own "liteboot" flag (it blocks quality
  // step-up, so a short-memory machine stops climbing back into trouble)
  try { sessionStorage.setItem('nammauru.liteboot', '1'); } catch { /* private mode */ }
  const u = new URL(location.href);
  u.searchParams.set('q', 'lowest');
  return u.toString();
}

function fmtErr(e) {
  if (!e) return 'unknown error';
  const name = e.name || 'Error';
  const message = e.message || String(e);
  return `${name}: ${message}`.slice(0, 300);
}

// Turn a failure into something the player can read and act on.
export function bootFailed(where, e) {
  if (failed) return;
  const when = log.length ? log[log.length - 1].name : where;
  const text = fmtErr(e);
  failed = {
    at: where,
    stage: when,
    pct: lastPct,
    text,
    report: `BAMBai boot failed\nwhere: ${where}\nstage: ${when}\nprogress: ${lastPct}\nurl: ${location.href}\nuserAgent: ${navigator.userAgent}\nstages: ${log.map((l) => `${l.name}@${l.at}ms`).join(' → ')}\n${e?.stack ? e.stack.slice(0, 1500) : text}`,
  };
  console.error(`[boot] failed at ${where} (${when}, ${lastPct}):`, e);
  show(`<b>BAMBai could not finish loading.</b><br>Stopped at <b>${when}</b> (${lastPct}).<br>`
    + `<span style="opacity:.85">${text.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</span>`, { error: true, acts: true });
}

export function initBootWatch() {
  if (started) return;
  started = true;
  born = performance.now();
  mount();

  addEventListener('error', (e) => {
    if (window.__ready) return; // the game is up: let the engine handle it
    if (!e.error && (!e.message || e.message === 'Script error.')) return; // opaque, not ours
    bootFailed('window error', e.error || e.message);
  });
  addEventListener('unhandledrejection', (e) => {
    if (window.__ready) return;
    bootFailed('unhandled rejection', e.reason);
  });

  // poll: cheap, and the gap between ticks tells us when the thread was blocked
  setInterval(() => {
    const now = performance.now();
    const gap = lastTick ? now - lastTick : 0;
    lastTick = now;
    if (failed) return;

    if (window.__ready) {
      hide();
      const screen = document.querySelector('.nu-loading');
      if (!screen) return;
    }
    const loading = document.querySelector('.nu-loading');
    const out = loading?.querySelector('output');
    if (!loading || !out) { hide(); return; }

    const pct = out.textContent?.trim() || '';
    if (pct !== lastPct) { lastPct = pct; lastPctAt = now; }
    const stalledFor = now - lastPctAt;
    const blocked = gap > BLOCKED_GAP_MS;
    const elapsed = now - born;

    if (stalledFor > STALL_MS) {
      const row = loading.querySelector('.nu-load-row span');
      if (row && !row.dataset.slow) {
        row.dataset.slow = '1';
        row.textContent = 'Building Mumbai \u00b7 the slow stretch';
      }
      if (elapsed > GIVEUP_MS) {
        show(`<b>Still building Mumbai.</b><br>That is longer than it should take. `
          + 'A slower laptop or a full browser tab can do this. Closing other tabs and apps helps, '
          + 'and Lite mode builds the city with far less memory.', { acts: true });
      } else {
        show(`<b>Building the city, street by street.</b><br>This is the slow stretch — the tab may look `
          + `frozen at ${pct || 'this point'} while it works. Keep it open, it does finish.`);
      }
    } else if (blocked && !window.__ready) {
      // thread was busy but progress moved: stay quiet, the bar is honest again
      hide();
    }
  }, 1000);
}
