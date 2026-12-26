// Lógica pura: ángulo del sensor, motor de la sesión y regla de carga.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const DEG = 180 / Math.PI;

// g0: gravedad con la mano en reposo. g1: gravedad en el tope cómodo.
// El eje sale de las dos posturas, así que da igual cómo vaya colocado el móvil.
function calibrate(g0, g1) {
  const c = cross(g0, g1), n = Math.hypot(...c), rom = Math.atan2(n, dot(g0, g1)) * DEG;
  return rom < 12 || n < 1e-6 ? null : { g0, ax: c.map(v => v / n), rom };
}
const angleOf = (cal, g) => Math.atan2(dot(cross(cal.g0, g), cal.ax), dot(cal.g0, g)) * DEG;

const ease = x => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;

// a: posición real de la mano (0 reposo, 1 objetivo) o null si no hay sensor.
class Session {
  constructor(o) {
    Object.assign(this, { sets: 1, reps: 12, T: 4, hold: 30, rest: 60, iso: false }, o);
    Object.assign(this, { st: 'ready', t: 0, set: 1, rep: 0, f: 0, total: 0, good: 0, judged: 0, err: 0, n: 0, peak: 0, maxPain: null, cue: '' });
  }
  go(st) { this.st = st; this.t = 0; }
  pause() { if (!['pause', 'done', 'rest'].includes(this.st)) { this.go('pause'); this.f = 0; } }
  resume() { if (this.st === 'pause') this.go('ready'); }
  pain(v) { this.maxPain = Math.max(this.maxPain ?? 0, v); }
  step(dt, a = null) {
    const ev = []; this.t += dt;
    const track = () => {
      if (a == null) return;
      this.err += Math.abs(a - this.f); this.n++; this.peak = Math.max(this.peak, a);
      const ahead = this.st === 'up' ? a - this.f : this.f - a;
      this.cue = ahead > .3 ? 'slow' : '';
    };
    if (this.st === 'ready') {
      this.f = 0; this.err = this.n = this.peak = 0; this.cue = '';
      if (this.t >= 3) { this.go(this.iso ? 'hold' : 'up'); ev.push(this.st); }
    } else if (this.st === 'up') {
      this.f = ease(this.t / this.T); track();
      if (this.t >= this.T && (a == null || a >= .8)) { this.go('down'); ev.push('down'); }
      else if (this.t > this.T + 10) { this.pause(); ev.push('stuck'); }
    } else if (this.st === 'down') {
      this.f = 1 - ease(this.t / this.T); track();
      if (this.t >= this.T && (a == null || a <= .25)) {
        this.rep++; this.total++;
        if (this.n) { this.judged++; if (this.err / this.n < .2) this.good++; }
        this.err = this.n = this.peak = 0; ev.push('rep');
        if (this.rep >= this.reps) this.endSet(ev); else { this.go('up'); ev.push('up'); }
      } else if (this.t > this.T + 10) { this.pause(); ev.push('stuck'); }
    } else if (this.st === 'hold') {
      this.f = 1;
      if (this.t >= this.hold) { this.rep = 1; this.total++; this.endSet(ev); }
    } else if (this.st === 'rest') {
      this.f = 0;
      if (this.t >= this.rest) { this.set++; this.rep = 0; this.go('ready'); ev.push('ready'); }
    }
    return ev;
  }
  // Objetivo dentro de u segundos, para dibujar el recorrido que viene.
  at(u) {
    const T = this.T, cyc = (c, rep) => { const i = Math.floor(c / (2 * T)), p = c - i * 2 * T; return c < 0 || rep + i >= this.reps ? 0 : p < T ? ease(p / T) : 1 - ease((p - T) / T); };
    if (this.iso) return 0;
    if (this.st === 'up' || this.st === 'down') return cyc((this.st === 'down' ? T : 0) + Math.min(this.t, T * .9999) + u, this.rep);
    if (this.st === 'ready') return cyc(u - (3 - this.t), this.rep);
    return this.st === 'rest' ? cyc(u - (this.rest - this.t) - 3, 0) : 0;
  }
  endSet(ev) {
    this.f = 0; this.cue = '';
    if (this.set >= this.sets) { this.go('done'); ev.push('done'); } else { this.go('rest'); ev.push('rest'); }
  }
}

if (typeof module !== 'undefined') Object.assign(globalThis, require('./ejercicios.js'));
const PHASES = [
  { name: 'Estático', when: 'Si mover la muñeca pasa de 2/10', freq: '2 veces al día', dose: '5 aguantes de 30 a 45 s' },
  { name: 'Movimiento', when: 'Semanas 0 a 2', sets: 1, reps: 12, freq: '2 veces al día', dose: '12 a 15 repeticiones' },
  { name: 'Carga ligera', when: 'Semanas 2 a 6', sets: 3, reps: 8, freq: '1 vez al día, ambos brazos', dose: '3 series de 8 a 12' },
  { name: 'Fuerza', when: 'Desde la semana 6', sets: 3, reps: 6, freq: 'Días alternos', dose: '3 series de 6 a 8 con más peso' }
];
// Ajustes al entrar en una fase. Mantiene el ejercicio si ya es de movimiento.
function fromPhase(i, ex = 'ext') {
  const base = BASE[EX[ex].grp];
  if (i === 0) { const e = EX[base[0]]; return { phase: 0, ex: base[0], sets: e.sets, reps: 1, kg: 0, hold: e.hold }; }
  return { phase: i, ex: EX[ex].iso ? base[1] : ex, sets: PHASES[i].sets, reps: PHASES[i].reps, kg: 0 };
}

// Decide con las últimas sesiones de este ejercicio y esta carga.
function advise(cfg, all, weeks) {
  const e = EX[cfg.ex], same = s => s.phase === cfg.phase && s.kg === cfg.kg && s.reps === cfg.reps;
  if (all.length && all[all.length - 1].pain >= 6) return { k: 'stop', t: 'La última sesión llegó a 6 o más. Descansa y consúltalo con tu fisio antes de seguir.' };
  const sessions = all.filter(s => s.ex === cfg.ex && s.side === cfg.side), last = sessions[sessions.length - 1];
  if (!last) return { k: 'keep', t: 'Haz la primera sesión de este ejercicio y apunta el dolor.' };
  const bad = last.pain > 2 || last.next === 'peor', why = last.pain > 2 ? 'La última pasó de 2/10. ' : 'Al día siguiente estabas peor. ';
  if (e.iso) {
    if (bad) return cfg.hold > 10 ? { k: 'down', t: why + 'Empuja con menos fuerza y aguanta menos tiempo.', set: { hold: cfg.hold > 20 ? 20 : 10 } } : { k: 'down', t: why + 'Descansa hoy y vuelve a probar más suave.' };
    let n = 0; for (let i = sessions.length - 1; i >= 0 && sessions[i].pain <= 2 && sessions[i].next !== 'peor' && sessions[i].done; i--) n++;
    if (BASE[e.grp][0] !== cfg.ex || e.grp === 'P') return { k: 'keep', t: 'Va bien. Mantenlo dentro de tu rutina.' };
    return n < 3 ? { k: 'keep', t: `Mantén. Llevas ${n} de 3 sesiones buenas con este ejercicio.` } : { k: 'up', t: 'Tres sesiones buenas. Prueba ya con movimiento.', set: fromPhase(1, cfg.ex) };
  }
  if (!same(last)) return { k: 'keep', t: 'Carga recién cambiada. Repite tres sesiones antes de volver a tocarla.' };
  if (bad) {
    if (cfg.kg > 0) { const kg = Math.max(0, cfg.kg - .5); return { k: 'down', t: why + (kg ? `Baja a ${fmt(kg)} kg.` : 'Sigue sin peso.'), set: { kg } }; }
    if (cfg.phase > 1) return { k: 'down', t: why + 'Vuelve a la fase de movimiento, sin peso.', set: fromPhase(1, cfg.ex) };
    return { k: 'down', t: why + 'Pasa al ejercicio estático unos días.', set: fromPhase(0, cfg.ex) };
  }
  let run = 0;
  for (let i = sessions.length - 1; i >= 0 && same(sessions[i]) && sessions[i].pain <= 2 && sessions[i].next !== 'peor' && sessions[i].done; i--) run++;
  if (run < 3) return { k: 'keep', t: `Mantén. Llevas ${run} de 3 sesiones buenas con esta carga.` };
  const ph = Math.max(1, cfg.phase), top = [15, 15, 12, 8][ph];
  if (cfg.reps < top) { const reps = Math.min(top, cfg.reps + (ph === 1 ? 3 : 2)); return { k: 'up', t: `Tres sesiones buenas. Sube a ${reps} repeticiones.`, set: { reps } }; }
  if (ph === 1) return weeks >= 2 ? { k: 'up', t: 'Listo para la fase de carga ligera. Empieza sin peso.', set: fromPhase(2, cfg.ex) } : { k: 'keep', t: 'Vas bien. Completa las dos semanas antes de cargar.' };
  if (!e.kg) return { k: 'keep', t: 'Vas bien. Usa una goma o masilla algo más dura cuando te resulte fácil.' };
  if (cfg.tear !== 'no') return { k: 'keep', t: 'Toca añadir peso, pero antes confirma que la ecografía no mostró rotura.' };
  const kg = cfg.kg + .5; if (kg > 5) return { k: 'keep', t: 'Has llegado al tope de peso de esta guía. Habla con tu fisio para seguir progresando.' };
  return { k: 'up', t: `Tres sesiones buenas. Sube a ${fmt(kg)} kg.`, set: { kg, reps: PHASES[ph].reps } };
}
const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
if (typeof module !== 'undefined') module.exports = { calibrate, angleOf, Session, advise, PHASES, fromPhase };
