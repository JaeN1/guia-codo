// Pista de ritmo: el recorrido avanza hacia ti, el aro blanco es el ritmo y la bola eres tú.
const PACE = { ok: ['En ritmo', '#8ff0d0'], fast: ['Vas rápido, frena', '#ffd24a'], slow: ['Vas lento, acompaña', '#8cc4ff'] };
function makeTrack(cv) {
  const c = cv.getContext('2d'); let hist = [], clock = 0, e = 0, pace = 'ok';
  const TOL = .18;
  return {
    get pace() { return pace; },
    reset() { hist = []; clock = 0; e = 0; pace = 'ok'; },
    // s: sesión (o vista previa), a: tu posición o null, run: el tiempo corre
    draw(s, a, dt, run) {
      const W = cv.clientWidth, H = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
      if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
      const x0 = W * .34, pps = W / (W < 560 ? 9 : 14), pad = 30, y = v => H - pad - Math.max(-.12, Math.min(1.12, v)) * (H - 2 * pad), f = s.at(0), moving = run && (s.st === 'up' || s.st === 'down');
      if (moving && a != null) {
        e += ((s.st === 'up' ? a - f : f - a) - e) * Math.min(1, dt * 5);
        pace = e > (pace === 'fast' ? TOL * .65 : TOL) ? 'fast' : e < -(pace === 'slow' ? TOL * .65 : TOL) ? 'slow' : 'ok';
      } else { e = 0; pace = 'ok'; }
      if (run) { clock += dt; hist.push({ t: clock, f, a, p: pace }); while (hist.length && (clock - hist[0].t) * pps > x0 + 40) hist.shift(); }
      // Carril: por dentro vas en ritmo
      const path = new Path2D(); let first = true; const to = (x, v) => { first ? path.moveTo(x, y(v)) : path.lineTo(x, y(v)); first = false; };
      if (hist.length) hist.forEach(h => to(x0 - (clock - h.t) * pps, h.f)); else to(0, 0);
      for (let u = 0; u * pps < W - x0 + 40; u += .08) to(x0 + u * pps, s.at(u));
      c.strokeStyle = '#ffffff24'; c.lineWidth = 2 * TOL * (H - 2 * pad); c.stroke(path); c.strokeStyle = '#ffffff8c'; c.lineWidth = 2; c.setLineDash([2, 8]); c.stroke(path); c.setLineDash([]);
      // Tu rastro, con el color del ritmo que llevabas
      c.lineWidth = 5; for (let i = 1; i < hist.length; i++) { const p = hist[i - 1], q = hist[i]; if (p.a == null || q.a == null) continue; c.strokeStyle = PACE[q.p][1]; c.beginPath(); c.moveTo(x0 - (clock - p.t) * pps, y(p.a)); c.lineTo(x0 - (clock - q.t) * pps, y(q.a)); c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x0, y(f), 21, 0, 7); c.stroke();
      if (a != null) {
        c.fillStyle = '#ff5a45'; c.beginPath(); c.arc(x0, y(a), 14, 0, 7); c.fill();
        if (pace !== 'ok') { c.strokeStyle = PACE[pace][1]; c.lineWidth = 5; c.beginPath(); c.arc(x0, y(a), 17, 0, 7); c.stroke(); }
        c.font = '600 16px Barlow,sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText('Tú', x0 - 28, y(a) + 5);
      }
    }
  };
}
