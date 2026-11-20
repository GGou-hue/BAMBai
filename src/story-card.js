/**
 * BAMBai — Character Story Card
 * Shows the selected protagonist's full story (name, role, backstory,
 * signature mechanics, quote, opening mission) as a cinematic card when the
 * game boots. Dismiss with click / Enter / Escape, or auto-dismisses.
 */

import { PROTAGONISTS } from './character-select.js';

const byId = (id) => PROTAGONISTS.find((p) => p.id === id);

export function showStoryCard(who) {
  const p = byId(who) || byId('arjun');
  if (!p || document.getElementById('nu-story-card')) return Promise.resolve(false);

  const stats = Object.entries(p.stats ?? {})
    .map(([k, v]) => `<div class="sc-stat"><span>${p.statLabels?.[k] ?? k}</span><b><i style="width:${Math.round(v)}%"></i></b><em>${Math.round(v)}</em></div>`)
    .join('');

  const mech = (p.mechanics ?? []).map((m) => `<li>${m}</li>`).join('');

  const el = document.createElement('div');
  el.id = 'nu-story-card';
  el.style.cssText = [
    'position:fixed', 'inset:0', 'z-index:998', 'display:flex', 'align-items:center', 'justify-content:center',
    'background:radial-gradient(ellipse at center, rgba(8,6,4,.55) 0%, rgba(5,4,3,.92) 100%)',
    'opacity:0', 'transition:opacity .9s'
  ].join(';');
  el.innerHTML = `
  <div style="max-width:660px;width:92%;max-height:86vh;overflow:auto;background:linear-gradient(160deg, rgba(20,14,8,.97), rgba(10,7,5,.99));border:1px solid ${p.accentColor ?? '#c8963e'}55;border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,.8);padding:28px 34px;color:#f3e9d2;font:15px/1.55 Georgia,'Times New Roman',serif">
    <div style="display:flex;align-items:center;gap:16px;border-bottom:1px solid ${p.accentColor ?? '#c8963e'}33;padding-bottom:14px">
      <img src="${p.portrait}" alt="" style="width:74px;height:74px;border-radius:50%;object-fit:cover;border:2px solid ${p.accentColor ?? '#c8963e'};background:#241a10"
           onerror="this.style.display='none'">
      <div>
        <div style="font-size:11px;letter-spacing:.28em;color:${p.accentColor ?? '#c8963e'};text-transform:uppercase">Bambai · Chapter 1 · ${p.openingMission ?? 'The Opening'}</div>
        <div style="font-size:24px;font-weight:bold;margin-top:4px">${p.name}</div>
        <div style="font-size:13px;opacity:.8">${p.subtitle ?? p.role ?? ''}</div>
      </div>
    </div>
    <div style="margin-top:14px;font-size:15px;line-height:1.6">${p.backstory ?? ''}</div>
    ${mech ? `<div style="margin-top:14px"><div style="font-size:11px;letter-spacing:.22em;opacity:.7;text-transform:uppercase;margin-bottom:6px">Signature</div><ul style="margin:0;padding-left:18px;font-size:13.5px;opacity:.92">${mech}</ul></div>` : ''}
    ${stats ? `<div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:6px 22px">${stats}</div>` : ''}
    ${p.quote ? `<div style="margin-top:16px;padding:12px 16px;background:rgba(255,209,102,.07);border-left:3px solid ${p.accentColor ?? '#c8963e'};font-style:italic">“${p.quote.en ?? p.quote.hi ?? ''}”</div>` : ''}
    <div style="margin-top:16px;text-align:center;font-size:12px;letter-spacing:.18em;opacity:.65;text-transform:uppercase">Click or press Enter to step into Bambai</div>
  </div>`;

  const styles = document.createElement('style');
  styles.textContent = `.sc-stat{display:flex;align-items:center;gap:8px;font-size:12.5px}
.sc-stat span{width:110px;opacity:.75}
.sc-stat b{flex:1;height:5px;background:rgba(255,255,255,.12);border-radius:3px;overflow:hidden}
.sc-stat b i{display:block;height:100%;background:${p.accentColor ?? '#c8963e'}}
.sc-stat em{font-style:normal;width:28px;text-align:right;opacity:.85}`;
  el.appendChild(styles);

  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 1000);
    removeEventListener('keydown', onKey, true);
  };
  const onKey = (e) => {
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape' || e.code === 'Space') {
      e.preventDefault();
      close();
    }
  };
  addEventListener('keydown', onKey, true);
  el.addEventListener('click', close);
  document.body.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(close, 22000);
  return Promise.resolve(true);
}
