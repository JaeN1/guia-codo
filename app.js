{
const $ = id => document.getElementById(id);
const cfg = { phase: 1, ex: 'ext', side: 'der', kg: 0, sets: 1, reps: 12, hold: 30, tear: '?', start: null, plan: [], planName: '', zone: '' };
const isIso = () => !!EX[cfg.ex].iso;
const items = new Map(); // sesiones (s-…), medidas de agarre (g-…) y puntos de dolor (d-…)
let S = null, voice = true, role = location.hash.startsWith('#movil') ? 'movil' : 'guia', view = role, tab = '';

// ---------- Guardado en este navegador ----------
const LS = 'guia-codo-v1';
const HERE = 'Tus registros se guardan solo en este navegador. Descarga una copia de vez en cuando.';
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify({ cfg, items: [...items] })); $('where').textContent = HERE; } catch { $('where').textContent = 'Este navegador no deja guardar datos. Descarga una copia antes de cerrar.'; } };
const put = (id, data) => { if (id !== 'cfg') items.set(id, data); saveLocal(); draw(); };
const del = id => { items.delete(id); saveLocal(); draw(); };
const saveCfg = () => put('cfg');
const okItem = ([k, v]) => /^[sgd]-\d+$/.test(k) && v && Number.isFinite(v.at) && (k[0] === 'd' ? ZONAS[v.zone] : k[0] === 's' ? Number.isFinite(v.pain) && EX[v.ex] : Number.isFinite(v.a));
const takeCfg = d => {
  if (!d) return; const n = (v, lo, hi, def) => Number.isFinite(v) && v >= lo && v <= hi ? v : def;
  Object.assign(cfg, { phase: Number.isInteger(d.phase) && PHASES[d.phase] ? d.phase : 1, ex: EX[d.ex] ? d.ex : 'ext', side: d.side === 'izq' ? 'izq' : 'der', kg: n(d.kg, 0, 5, 0), sets: n(d.sets, 1, 5, 1), reps: n(d.reps, 1, 15, 12), hold: n(d.hold, 10, 45, 30), tear: ['no', 'si'].includes(d.tear) ? d.tear : '?', start: Number.isFinite(d.start) ? d.start : null, plan: Array.isArray(d.plan) ? d.plan.filter(k => EX[k]).slice(0, 6) : [], planName: String(d.planName || '').slice(0, 60), zone: ZONAS[d.zone] ? d.zone : '' });
};
const load = o => { takeCfg(o.cfg); (Array.isArray(o.items) ? o.items : []).filter(okItem).forEach(([k, v]) => items.set(k, v)); };
try { const o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o) load(o); } catch { }
$('where').textContent = HERE;
$('exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ cfg, items: [...items] }, null, 1)], { type: 'application/json' })); a.download = 'guia-codo-copia.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('imp').onclick = () => $('impF').click();
$('impF').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || S) return; try { const o = JSON.parse(await f.text()); if (!o || !Array.isArray(o.items)) throw 0; load(o); saveLocal(); draw(); $('where').textContent = 'Copia cargada.'; } catch { $('where').textContent = 'Ese archivo no es una copia de esta guía.'; } };

const list = p => [...items].filter(([k]) => k.startsWith(p)).map(([k, v]) => ({ id: k, ...v })).sort((a, b) => a.at - b.at);
const day = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const weeks = () => cfg.start ? (Date.now() - cfg.start) / 6048e5 : 0;

// ---------- Sala: el móvil envía su ángulo y la pantalla guía envía el estado ----------
let remote = null, guide = null, lastCmd = null, sentAt = 0, qrFor = '';
const num = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
function read() {
  const all = Sala.peers(), s = role === 'guia' && all.find(p => p.presence.role === 'movil'), g = role === 'movil' && all.find(p => p.presence.role === 'guia');
  if (s) {
    const q = s.presence, n = q.n | 0, same = remote && remote.peer === s.peer;
    remote = { live: !!q.live, ex: String(q.ex || ''), a: num(q.a, -1, 2), pl: q.pl === 'mano' ? 'mano' : 'dorso', peer: s.peer, seen: performance.now() };
    if (!same || lastCmd === null) lastCmd = n; else if (n !== lastCmd) { lastCmd = n; if (view === 'guia') toggle(); }
  } else { remote = null; lastCmd = null; }
  guide = g ? { ex: EX[g.presence.ex] ? g.presence.ex : 'ext', st: String(g.presence.st || 'idle'), f: num(g.presence.f, 0, 1), rep: g.presence.rep | 0, p: PACE[g.presence.p] ? g.presence.p : 'ok', cue: String(g.presence.cue || 'Listo').slice(0, 60) } : null;
  status();
}
const say = o => Sala.presence(o);
const live = () => remote && remote.live && remote.ex === cfg.ex;
const NET = { off: 'Sin conectar.', wait: 'Preparando la conexión…', ready: 'Esperando al móvil. Puedes empezar sin él.', on: 'Conectando…', lost: 'Conexión perdida. Reintentando…', nocode: 'No encuentro esa pantalla guía. Comprueba el código y que siga abierta.', offline: 'Sin conexión con el servicio de enlace. Reintentando…', none: 'Este navegador no permite conectar dos dispositivos.' };
function setT(id, t) { const e = $(id); if (e.textContent !== t) e.textContent = t; }
function status() {
  if (role === 'guia') {
    $('dot').classList.toggle('on', !!live());
    setT('link', !remote ? (Sala.state === 'on' ? NET.ready : NET[Sala.state]) : live() ? 'Móvil conectado y calibrado.' : remote.live ? 'Móvil conectado. Falta calibrarlo para este ejercicio.' : 'Móvil conectado. Actívale el sensor.');
    if (Sala.code && qrFor !== Sala.code && Sala.mode === 'guia') { qrFor = Sala.code; setT('code', qrFor); try { const q = qrcode(0, 'M'); q.addData(location.href.split('#')[0] + '#movil-' + qrFor); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch { $('qr').hidden = true; } }
  } else {
    $('mDot').classList.toggle('on', !!guide); setT('mLink', guide ? 'Conectado a la pantalla guía.' : Sala.mode === 'movil' ? NET[Sala.state] : 'Escanea el QR de la pantalla guía o escribe su código.');
    $('join').hidden = !!guide; movilView();
  }
}

// ---------- Sonido y voz ----------
let ac = null;
function beep(f = 660, d = .09, g = .12) { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f; a.gain.setValueAtTime(g, ac.currentTime); a.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(a).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); }
function speak(t) { if (!voice) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.rate = 1.05; speechSynthesis.speak(u); } catch { } }
const wakeAudio = () => { try { ac = ac || new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch { } };

// ---------- Pantalla guía ----------
const opt = (el, arr, val) => { el.replaceChildren(...arr.map(([v, t]) => new Option(t, v))); el.value = String(val); };
const kgTxt = k => k ? fmt(k) + ' kg' : 'Sin peso';
function draw() {
  const ss = list('s-'), gs = list('g-'), e = EX[cfg.ex], iso = isIso(), T = tab || (cfg.plan.includes(cfg.ex) ? 'mia' : e.grp);
  const B = (t, on, f) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', on); b.disabled = !!S; b.onclick = f; return b; };
  const today = new Date().toDateString(), did = k => ss.some(s => s.ex === k && s.done && new Date(s.at).toDateString() === today);
  $('grps').replaceChildren(...[...(cfg.plan.length ? [['mia', 'Mi rutina']] : []), ...Object.entries(GRUPOS)].map(([k, t]) => B(t, k === T, () => { tab = k; draw(); })));
  $('planN').textContent = T === 'mia' ? 'Para ' + cfg.planName.toLowerCase() + '. Marcados, los que ya has hecho hoy.' : '';
  $('exs').replaceChildren(...(T === 'mia' ? cfg.plan : Object.keys(EX).filter(k => EX[k].grp === T)).map(k => B((T === 'mia' ? EX[k].name : EX[k].short) + (did(k) ? ' ✓' : ''), k === cfg.ex, () => choose(k))));
  $('side').value = cfg.side; $('tear').value = cfg.tear;
  opt($('sets'), [1, 2, 3, 4, 5].map(n => [n, n]), cfg.sets);
  $('repsL').textContent = iso ? 'Segundos' : 'Repeticiones';
  opt($('reps'), (iso ? [10, 20, 30, 45] : [6, 8, 10, 12, 15]).map(n => [n, n]), iso ? cfg.hold : cfg.reps);
  const canKg = cfg.tear === 'no' && !!e.kg && cfg.phase > 1; if (!canKg && cfg.kg) cfg.kg = 0;
  opt($('kg'), (canKg ? [0, .5, 1, 1.5, 2, 2.5, 3, 4, 5] : [0]).map(k => [k, kgTxt(k)]), cfg.kg);
  $('kgNote').textContent = !e.kg ? 'Este ejercicio se hace sin pesas.' : cfg.tear === 'si' ? 'Con rotura parcial, el peso lo decide tu médico o tu fisio. Aquí queda bloqueado, y consulta también antes de empezar sin peso.' : cfg.tear === '?' ? 'El peso se desbloquea en la fase de carga ligera y cuando confirmes que no hay rotura.' : cfg.phase < 2 ? 'El peso se desbloquea en la fase de carga ligera.' : 'Si agarrar la pesa duele, usa una muñequera lastrada en la palma.';
  ['side', 'sets', 'reps', 'kg', 'tear'].forEach(i => $(i).disabled = !!S);
  $('phs').replaceChildren(...PHASES.map((p, i) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', i === cfg.phase); b.disabled = !!S; [['h3', p.name], ['span', p.when], ['span', p.dose], ['span', p.freq]].forEach(([t, x]) => { const n = document.createElement(t); n.textContent = x; b.append(n); }); b.onclick = () => { Object.assign(cfg, fromPhase(i, cfg.ex)); tab = ''; saveCfg(); }; return b; }));
  const ad = advise(cfg, ss, weeks()); $('adv').textContent = ad.t; $('advB').hidden = !ad.set || !!S; $('advB').onclick = () => { Object.assign(cfg, ad.set); saveCfg(); };
  const last = ss[ss.length - 1]; $('next').hidden = !(last && !last.next && new Date(last.at).toDateString() !== new Date().toDateString());
  $('next').querySelectorAll('button').forEach(b => b.onclick = () => { const { id, ...d } = last; put(id, { ...d, next: b.dataset.n }); });
  logs($('logS'), ss, s => `${day(s.at)}: ${EX[s.ex]?.name || 'Ejercicio'}, ${EX[s.ex]?.iso ? s.sets + ' aguantes' : s.sets + ' × ' + s.reps}${s.kg ? ', ' + fmt(s.kg) + ' kg' : ''}. Dolor ${Number(s.pain)}/10${s.judged ? `, ritmo ${Math.round(s.good / s.judged * 100)} %` : ''}${s.done ? '' : ', sin terminar'}`);
  logs($('logG'), gs, g => `${day(g.at)}: ${fmt(Number(g.a))} kg${g.b ? `, el ${Math.round(g.a / g.b * 100)} % del sano` : ''}`);
  chart($('cP'), ss.slice(-20).map(s => [s.at, Number(s.pain)]), 10, 2, 'Límite 2/10', 'Aquí verás el dolor de cada sesión');
  chart($('cG'), gs.slice(-20).map(g => [g.at, Number(g.a)]), Math.max(20, ...gs.map(g => Math.max(+g.a, +g.b || 0))) * 1.1, gs.length && gs[gs.length - 1].b ? +gs[gs.length - 1].b : null, 'Brazo sano', 'Apunta la primera medida para empezar');
  if (!S) { $('exName').textContent = e.name; $('cue').textContent = e.how; $('big').textContent = iso ? cfg.hold : cfg.reps; $('sub').textContent = iso ? `segundos, ${cfg.sets} veces` : `repeticiones, ${cfg.sets} ${cfg.sets > 1 ? 'series' : 'serie'}. ${kgTxt(cfg.kg)}`; }
  $('cue').classList.toggle('idle', !S); $('tagMt').textContent = e.tag; $('tagEt').textContent = cfg.zone ? 'Tu punto de dolor' : 'Epicóndilo'; status();
}
function choose(k, keep) { const e = EX[k]; cfg.ex = k; if (!e.kg) cfg.kg = 0; if (e.iso) Object.assign(cfg, { sets: e.sets, hold: e.hold, reps: 1 }); else { const p = PHASES[Math.max(1, cfg.phase)]; Object.assign(cfg, { phase: Math.max(1, cfg.phase), sets: p.sets, reps: p.reps }); } if (e.iso && BASE[e.grp][0] === k) cfg.phase = 0; if (!keep) saveCfg(); }
function logs(ul, arr, txt) { ul.replaceChildren(...arr.slice(-5).reverse().map(x => { const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button'); s.textContent = txt(x); b.textContent = 'Borrar'; b.setAttribute('aria-label', 'Borrar registro del ' + day(x.at)); b.onclick = () => del(x.id); li.append(s, b); return li; })); }
function chart(svg, pts, max, ref, refT, empty) {
  const W = svg.clientWidth || 340, H = 210, l = 30, b = 26, X = i => pts.length < 2 ? l + (W - l) / 2 : l + 8 + i * (W - l - 24) / (pts.length - 1), Y = v => 10 + (H - b - 10) * (1 - v / max), out = [];
  [0, max / 2, max].forEach(v => out.push(`<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v) + 5}">${Math.round(v)}</text>`));
  if (ref != null) out.push(`<line x1="${l}" x2="${W}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="var(--ink)" stroke-dasharray="5 5"/><text x="${W}" y="${Y(ref) + (ref > max * .8 ? 19 : -7)}" text-anchor="end">${refT}</text>`);
  if (!pts.length) out.push(`<text x="${l + (W - l) / 2}" y="${Y(max * .68)}" text-anchor="middle">${empty}</text>`);
  else { out.push(`<polyline fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round" points="${pts.map((p, i) => X(i) + ',' + Y(p[1])).join(' ')}"/>`, ...pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p[1])}" r="5" fill="var(--red)"/>`), `<text x="${X(0)}" y="${H - 4}" text-anchor="${pts.length > 1 ? 'start' : 'middle'}">${day(pts[0][0])}</text>`); if (pts.length > 1) out.push(`<text x="${W}" y="${H - 4}" text-anchor="end">${day(pts[pts.length - 1][0])}</text>`); }
  svg.innerHTML = out.join('');
}
$('side').onchange = e => { cfg.side = e.target.value; saveCfg(); }; $('sets').onchange = e => { cfg.sets = +e.target.value; saveCfg(); };
$('reps').onchange = e => { cfg[isIso() ? 'hold' : 'reps'] = +e.target.value; saveCfg(); }; $('kg').onchange = e => { cfg.kg = +e.target.value; saveCfg(); }; $('tear').onchange = e => { cfg.tear = e.target.value; saveCfg(); };
$('gf').onsubmit = e => { e.preventDefault(); const n = i => parseFloat($(i).value.replace(',', '.')), a = n('gripA'), b = n('gripB'); if (!(a > 0 && a < 120) || $('gripB').value && !(b > 0 && b < 120)) { $('gMsg').textContent = 'Escribe los kilos con un número entre 1 y 120.'; return; } put('g-' + Date.now(), { at: Date.now(), a, b: b || null }); $('gripA').value = $('gripB').value = ''; $('gMsg').textContent = 'Guardado.'; };
$('voice').onclick = () => { voice = !voice; $('voice').setAttribute('aria-pressed', voice); if (!voice) try { speechSynthesis.cancel(); } catch { } };
$('skin').onclick = () => { if (!arm) return; arm.S.skin = !arm.S.skin; $('skin').setAttribute('aria-pressed', arm.S.skin); };

let lock = null; const awake = () => { try { if (!lock || lock.released) navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => { }); } catch { } };
function toggle() {
  wakeAudio(); awake();
  if (!S) { if (!$('sheet').hidden) return; S = new Session({ iso: isIso(), sets: cfg.sets, reps: isIso() ? 1 : cfg.reps, hold: cfg.hold, rest: isIso() ? (cfg.hold <= 10 ? 10 : 30) : 60 }); track.reset(); warned = -1; speak(EX[cfg.ex].name + '. Prepárate.'); draw(); }
  else if (S.st === 'pause') S.resume(); else if (S.st === 'rest') { S.t = S.rest; } else S.pause();
}
$('play').onclick = toggle;
$('hurt').onclick = () => { if (S) { S.pause(); finish(false); } };
function sheet(title, onPick, buttons = [], note) {
  $('shT').textContent = title; $('shS').textContent = note || '0 es nada de dolor y 10 el peor imaginable.'; $('pain').hidden = !onPick;
  $('pain').replaceChildren(...(onPick ? [...Array(11).keys()] : []).map(n => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => onPick(n); return b; }));
  $('shB').replaceChildren(...buttons.map(([t, f, go]) => { const b = document.createElement('button'); b.textContent = t; if (go) b.className = 'go'; b.onclick = f; return b; })); $('sheet').hidden = false;
}
const hide = () => $('sheet').hidden = true;
function askSet() {
  sheet('¿Cuánto dolor has tenido en esta serie?', n => {
    if (!S) return; S.pain(n); if (n <= 2) return hide();
    const st = S; st.hold0 = true;
    sheet('Has pasado de 2/10', null, [['Terminar por hoy', () => finish(false, st.maxPain), 1], ...(cfg.kg ? [['Seguir sin peso', () => { st.dropped = true; st.hold0 = false; hide(); }]] : [])], 'Lo prudente es parar aquí. En la próxima sesión, la guía te propondrá menos carga.');
  });
}
function finish(done, known) {
  const st = S; if (!st) return; S.st = 'done';
  const save = n => {
    const pain = Math.max(n, st.maxPain ?? 0), at = Date.now(); S = null; hide();
    if (!cfg.start) { cfg.start = at; saveCfg(); }
    put('s-' + at, { at, ex: cfg.ex, phase: cfg.phase, side: cfg.side, kg: cfg.kg, sets: cfg.sets, reps: cfg.reps, total: st.total, good: st.good, judged: st.judged, pain, done: done && !st.dropped });
    $('cue').textContent = pain >= 6 ? 'Descansa y consulta a tu fisio antes de seguir' : done ? 'Sesión guardada. Buen trabajo' : 'Guardado. Parar a tiempo también es avanzar'; speak(done ? 'Sesión completada.' : 'Sesión guardada.');
  };
  if (known != null) save(known); else sheet(done ? 'Sesión completada. ¿Dolor máximo?' : '¿Cuánto dolor has notado?', save);
}
const vib = p => { try { navigator.vibrate?.(p); } catch { } };

// ---------- Bucle ----------
const arm = window.makeArm ? makeArm($('cv')) : null; if (!arm) $('cv').hidden = true;
let last = performance.now(), act = 0, seen = true, beat = 0;
new IntersectionObserver(e => seen = e[0].isIntersecting).observe($('cv'));
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.25, (now - last) / 1000); last = now; if (role !== 'guia') return;
  const src = live() && EX[cfg.ex].sensor && now - remote.seen < 4000 ? Math.max(-.3, Math.min(1.3, remote.a)) : null;
  if (S && !(S.hold0 && S.st === 'rest')) {
    const before = S.st;
    for (const ev of S.step(dt, src)) {
      if (ev === 'up') speak(UP()[0]); if (ev === 'down') speak(DOWN()[0]); if (ev === 'hold') speak(EX[cfg.ex].say || 'Resiste');
      if (ev === 'rep') beep(880); if (ev === 'rest') { beep(520, .3); speak('Descansa'); askSet(); } if (ev === 'ready') hide(); if (ev === 'stuck') speak('Pausa');
      if (ev === 'done') { beep(1040, .4); finish(true); }
    }
    if (S && (S.st === 'ready' || S.st === 'rest' && S.rest - S.t < 3.05) && Math.floor(S.t) !== beat) { beat = Math.floor(S.t); beep(440, .05, .07); }
    if (S && before !== S.st) send(true);
  }
  hud(src, dt); send(false);
  if (!arm || !seen || document.hidden) return;
  const e = EX[cfg.ex], f = S ? S.f : e.iso ? .6 : .5 - .5 * Math.cos(now / 1000 * Math.PI / 4), goal = src != null ? src : f; act += (goal - act) * Math.min(1, dt * 14);
  const A = arm.S, me = { pitch: 0, roll: 0, lift: 0, ...e.pose(act) }, gh = { pitch: 0, roll: 0, ...e.pose(f) };
  Object.assign(A, me, { gp: gh.pitch, gr: gh.roll, act: e.act, stand: !!e.stand, view: e.view || 'out', side: cfg.side, effort: Math.max(0, act), ghost: !!S && src != null && !me.lift, pain: cfg.zone || (e.view === 'in' ? 'med' : 'lat') });
  A.phone = remote ? remote.pl : ''; arm.render();
  const small = $('cv').clientWidth < 560;
  [['tagE', 'pain', small ? 44 : 60], ['tagM', e.at, small ? 28 : 56]].forEach(([id, p, h]) => { const [x, y0] = arm.project(p), y = y0 + $('cv').offsetTop, el = $(id); el.classList.toggle('r', x > $('cv').clientWidth * .58); el.hidden = !!S && small || id === 'tagE' && !cfg.zone && e.view === 'in'; el.style.setProperty('--h', h + 'px'); el.style.transform = `translate(${x}px,${id === 'tagE' ? y + h : y - h - 26}px)`; });
}
const UP = () => EX[cfg.ex].up || ['Sube', 'Sube'], DOWN = () => EX[cfg.ex].down || ['Baja', 'Baja despacio'];
function cueText() {
  if (S.st === 'ready') return 'Prepárate: ' + Math.max(1, Math.ceil(3 - S.t)); if (S.st === 'pause') return 'En pausa. Si duele, para'; if (S.st === 'rest') return 'Descansa'; if (S.st === 'hold') return EX[cfg.ex].say || 'Resiste sin moverte'; if (S.st === 'done') return 'Hecho';
  if (S.t > S.T) return S.st === 'up' ? 'Un poco más, si no duele' : 'Termina de volver';
  return S.st === 'up' ? UP()[1] : DOWN()[1];
}
const track = makeTrack($('tk')), preview = new Session({}); preview.st = 'up'; let warned = -1;
function hud(src, dt) {
  const pv = S || (preview.reps = cfg.reps, preview), p = $('pace'), was = track.pace; $('tk').hidden = isIso();
  if (!isIso()) track.draw(pv, src, dt, !!S && !['pause', 'done'].includes(S.st) && !(S.hold0 && S.st === 'rest'));
  const go = S && (S.st === 'up' || S.st === 'down') && src != null; p.hidden = !(go || !S && src != null);
  if (!p.hidden) { setT('pace', go ? PACE[track.pace][0] : 'Mueve la mano: la bola eres tú'); p.style.color = go ? PACE[track.pace][1] : '#fff'; }
  if (go && track.pace !== was) { if (track.pace === 'fast' && warned !== S.total) { warned = S.total; speak('Más despacio'); } send(true); }
  setT('play', !S ? 'Empezar' : S.st === 'pause' ? 'Seguir' : S.st === 'rest' ? 'Saltar descanso' : 'Pausa'); $('hurt').hidden = !S || S.st === 'done'; if (!S) return;
  setT('cue', cueText()); const rest = S.st === 'rest', hold = S.st === 'hold'; setT('big', String(rest ? Math.ceil(S.rest - S.t) : S.iso ? Math.ceil(hold ? S.hold - S.t : S.hold) : S.rep));
  setT('sub', rest ? 'segundos de descanso' : `${S.iso ? 'segundos' : 'de ' + S.reps}, serie ${S.set} de ${S.sets}`);
}
function send(force) {
  const n = performance.now(); if (!force && n - sentAt < 120) return; if (!S && !force && n - sentAt < 1000) return; sentAt = n;
  say({ role: 'guia', ex: cfg.ex, st: S ? S.st : 'idle', f: S ? +S.f.toFixed(2) : 0, rep: S ? S.rep : 0, p: S ? track.pace : 'ok', cue: !S ? 'Listo' : track.pace !== 'ok' ? PACE[track.pace][0] : cueText() });
}

// ---------- Móvil sensor ----------
let place = 'dorso', g = null, gAt = 0, motion = false, cal = null, tmp = null, busy = false, cmd = 0, solo = 'ext', mRep = 0, mPace = 'ok';
const exNow = () => guide?.ex || solo;
function onMotion(e) { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const n = performance.now(), v = [a.x, a.y, a.z], k = g ? 1 - Math.exp(-(n - gAt) / 110) : 1; g = g ? g.map((q, i) => q + (v[i] - q) * k) : v; gAt = n; }
$('mOn').onclick = async () => {
  const msg = t => $('mMsg').textContent = t; wakeAudio();
  if (!window.DeviceMotionEvent) return msg('Este dispositivo no tiene sensor de movimiento, o la página no se ha abierto con https.');
  if (DeviceMotionEvent.requestPermission) { msg('Pidiendo permiso…'); try { if (await DeviceMotionEvent.requestPermission() !== 'granted') return msg('Permiso denegado. Cierra la pestaña, vuelve a abrir la página y acepta el permiso de movimiento.'); } catch { return msg('No he podido pedir el permiso. Vuelve a pulsar el botón.'); } }
  listen(msg);
};
function listen(msg) {
  addEventListener('devicemotion', onMotion); msg('Comprobando el sensor…');
  setTimeout(() => { if (g) { motion = true; awake(); movilView(); } else msg('No llegan datos de movimiento. Comprueba que el navegador tenga permitidos los sensores para esta página y vuelve a pulsar.'); }, 1200);
}
function movilView() {
  const ex = exNow(), e = EX[ex], ok = cal && cal.ex === ex; $('s1').hidden = motion; $('s2').hidden = !motion || ok && e.sensor; $('s3').hidden = !motion || !ok || !e.sensor;
  $('pN').textContent = place === 'dorso' ? 'Recomendado mientras duela agarrar. Pantalla hacia fuera.' : 'Solo si agarrarlo no pasa de 2/10. Un móvil ronda los 200 g, así que ya cuenta como carga.';
  if (!motion || busy) return;
  $('cB').hidden = !e.sensor;
  if (!e.sensor) { $('cT').textContent = e.name; $('cS').textContent = 'Este ejercicio no necesita el sensor. Deja el móvil y sigue la pantalla guía.'; }
  else if (!tmp) { $('cT').textContent = 'Primero, la posición baja'; $('cS').textContent = e.low + '.'; $('cB').textContent = 'Ya estoy, medir'; }
  else { $('cT').textContent = 'Ahora, tu tope cómodo'; $('cS').textContent = e.high + ' y mantenla ahí.'; $('cB').textContent = 'Ya estoy, medir'; }
}
$('cB').onclick = async () => {
  if (busy) return; busy = true; $('cB').disabled = true; for (let i = 2; i; i--) { $('cS').textContent = `Quieto: ${i}`; await new Promise(r => setTimeout(r, 1000)); }
  const now = [...g]; busy = false; $('cB').disabled = false; vib(60); beep(880);
  if (!tmp) { tmp = now; return movilView(); }
  const c = calibrate(tmp, now); tmp = null; if (!c) { movilView(); $('cS').textContent = 'Apenas he notado movimiento. Repite: ' + EX[exNow()].low.toLowerCase() + '.'; return; }
  cal = { ...c, ex: exNow() }; movilView();
};
$('reC').onclick = () => { cal = tmp = null; movilView(); };
[['pD', 'dorso'], ['pM', 'mano']].forEach(([id, p]) => $(id).onclick = () => { place = p; $('pD').setAttribute('aria-pressed', p === 'dorso'); $('pM').setAttribute('aria-pressed', p === 'mano'); cal = tmp = null; movilView(); });
let hT = 0; const fire = () => { hT = 0; cmd++; vib(80); say({ n: cmd }); };
$('holdB').onpointerdown = e => { e.preventDefault(); wakeAudio(); hT = setTimeout(fire, 700); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => $('holdB').addEventListener(n, () => { clearTimeout(hT); })); $('holdB').onkeydown = e => { if (e.key === 'Enter' && !e.repeat) fire(); }; $('holdB').oncontextmenu = e => e.preventDefault();
setInterval(() => {
  if (role !== 'movil') return; const ok = motion && cal && g && performance.now() - gAt < 1000, deg = ok ? angleOf(cal, g) : 0, a = ok ? deg / (cal.rom * .9) : 0;
  say({ role: 'movil', live: !!(motion && g), ex: ok ? cal.ex : '', a: +a.toFixed(3), pl: place, n: cmd });
  if (!ok) return; $('dA').style.transform = `scaleY(${Math.max(0, Math.min(1, a * .9))})`; $('dN').textContent = Math.round(deg) + '°'; $('dT').style.bottom = (guide ? guide.f : 1) * 90 + '%'; $('dC').textContent = guide ? String(guide.cue || 'Listo') : 'Sin conexión con la pantalla guía'; $('holdB').textContent = !guide || guide.st === 'idle' || guide.st === 'pause' ? 'Mantén pulsado para empezar' : guide.st === 'rest' ? 'Mantén pulsado para saltar descanso' : 'Mantén pulsado para pausar'; $('holdB').disabled = !guide;
  if (guide && guide.p !== mPace) { mPace = guide.p; if (mPace === 'fast') vib([40, 60, 40]); }
  if (guide && guide.rep !== mRep) { mRep = guide.rep; if (mRep) vib(40); }
}, 50);

// ---------- Localizador de dolor ----------
const dolor = makeDolor({
  side: () => cfg.side,
  last: () => list('d-').slice(-3).reverse().map(d => `${day(d.at)}: ${ZONAS[d.zone].name.toLowerCase()}${RES[d.res] ? '. ' + RES[d.res].name : '. Sin músculo claro'}`),
  save: d => put('d-' + Date.now(), { at: Date.now(), side: cfg.side, ...d }),
  start: (plan, ex, zone, name) => { Object.assign(cfg, { plan: [...plan], planName: name, zone }); tab = 'mia'; choose(ex, true); saveCfg(); location.hash = 'guia'; scrollTo(0, 0); }
});

// ---------- Papel de este dispositivo ----------
function setView(v) {
  view = v; role = v === 'movil' ? 'movil' : 'guia'; ['guia', 'movil', 'dolor'].forEach(k => $(k).hidden = k !== v); [['rGuia', 'guia'], ['rMovil', 'movil'], ['rDolor', 'dolor']].forEach(([b, k]) => $(b).setAttribute('aria-pressed', k === v));
  if (S && v !== 'guia') S.pause(); say(role === 'guia' ? { role, live: null, a: null, pl: null } : { role, st: null, f: null, cue: null });
  if (v === 'dolor') dolor.show(); else dolor.hide(); if (v === 'movil') movilView(); else draw();
}
const route = () => { const h = location.hash, m = h.startsWith('#movil'), c = Sala.clean(h.slice(7)); if (m) { if (c.length === 6) { $('codeI').value = c; Sala.join(c); } else if (Sala.mode !== 'movil') Sala.leave(); } else Sala.host(); setView(m ? 'movil' : h === '#dolor' ? 'dolor' : 'guia'); read(); };
$('rDolor').onclick = $('goDolor').onclick = () => { location.hash = 'dolor'; scrollTo(0, 0); };
$('rGuia').onclick = () => { location.hash = 'guia'; }; $('rMovil').onclick = () => { location.hash = 'movil'; };
$('join').onsubmit = e => { e.preventDefault(); const c = Sala.clean($('codeI').value); if (c.length !== 6) return setT('mLink', 'El código tiene 6 letras o números.'); location.hash = 'movil-' + c; Sala.join(c); };
addEventListener('hashchange', route); Sala.on(read); document.addEventListener('visibilitychange', () => { if (!document.hidden && (S || motion)) awake(); });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => view === 'guia' && draw(), 150); });
route(); requestAnimationFrame(frame);
}
