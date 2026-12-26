// Pestaña «¿Dónde duele?»: zona, señales de alerta, punto exacto, pruebas y resultado.
// api: { side(), save(registro), start(plan, ejercicio, zona, nombre), last() }
function makeDolor(api) {
  const $ = id => document.getElementById(id), box = $('dStep'), arm = window.makeArm ? makeArm($('cv2')) : null;
  let step = 'zona', zona = null, touch = null, ans = {}, i = 0, alerts = new Set(), doms = false, view = 'out', on = false, out = null, seen = true;
  if (arm) { arm.look(.05, .62); new IntersectionObserver(e => seen = e[0].isIntersecting).observe($('cv2')); } else $('cv2').hidden = true;
  const el = (tag, txt, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); if (txt != null) n.textContent = txt; n.append(...kids); return n; };
  const btn = (txt, f, go) => el('button', txt, { onclick: f, className: go ? 'go' : '' });
  const row = (...k) => el('div', null, { className: 'row' }, ...k);

  const spots = Object.entries(ZONAS).map(([id, z]) => { const b = el('button', z.n, { className: 'spot', onclick: () => pick(id) }); b.setAttribute('aria-label', z.name); $('spots').append(b); return [id, z, b]; });
  [['vOut', 'out'], ['vIn', 'in']].forEach(([b, w]) => $(b).onclick = () => { view = w; paintView(); });
  const paintView = () => { $('vOut').setAttribute('aria-pressed', view === 'out'); $('vIn').setAttribute('aria-pressed', view === 'in'); };

  function pick(id) { zona = id; view = ZONAS[id].view; touch = null; ans = {}; i = 0; doms = false; out = null; go(alerts.size ? 'alerta' : step === 'zona' ? 'senales' : 'tocar'); }
  function go(s) { step = s; render(); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $('dTitle').focus({ preventScroll: true }); }
  const head = (t, small) => [small ? el('p', small, { className: 'small soft' }) : '', el('h1', t, { id: 'dTitle', tabIndex: -1 })];

  function render() {
    paintView(); spots.forEach(([id, , b]) => b.setAttribute('aria-pressed', id === zona)); const z = zona && ZONAS[zona], n = z ? z.tests.length : 0;
    if (step === 'zona') {
      const last = api.last();
      box.replaceChildren(...head('¿Dónde te duele hoy?'), el('p', 'Toca el punto en el brazo o elígelo aquí. Después lo afinamos tocando y moviendo la mano.'),
        el('div', null, { className: 'zonas' }, ...Object.entries(ZONAS).map(([id, q]) => el('button', null, { onclick: () => pick(id) }, el('b', q.n), el('span', q.name)))),
        btn('Me duele en otro sitio', () => go('otro')), last.length ? el('div', null, { className: 'hist' }, el('h3', 'Tus últimos puntos de dolor'), ...last.map(t => el('p', t, { className: 'small' }))) : '');
    } else if (step === 'otro') {
      box.replaceChildren(...head('Esa zona no la cubre la guía'), el('p', 'El pliegue de delante, la punta del codo, el hombro o la mano tienen otras causas y otras pruebas. Si el dolor es fuerte, empezó de golpe o no mejora en unas dos semanas, pide que te lo miren.'), row(btn('Volver', () => go('zona'))));
    } else if (step === 'senales') {
      const next = btn('', () => { if (alerts.size) go('alerta'); else go('tocar'); }, 1), sync = () => next.textContent = alerts.size ? 'Ver qué hacer' : 'Nada de esto, seguir';
      box.replaceChildren(...head('¿Te pasa algo de esto?', z.name), el('div', null, { className: 'checks' }, ...ALERTAS.map((t, k) => { const c = el('input', null, { type: 'checkbox', id: 'al' + k, checked: alerts.has(k), onchange: e => { e.target.checked ? alerts.add(k) : alerts.delete(k); sync(); } }); return el('label', null, {}, c, el('span', t)); })), row(next, btn('Atrás', () => go('zona')))); sync();
    } else if (step === 'alerta') {
      const urg = [2, 3, 4].some(k => alerts.has(k)) || alerts.has(1);
      box.replaceChildren(...head(urg ? 'Que te lo vean pronto' : 'Consúltalo antes de hacer ejercicio', z?.name), el('p', 'Has marcado:'), el('ul', null, {}, ...[...alerts].sort().map(k => el('li', ALERTAS[k]))),
        el('p', urg ? 'Con estas señales no conviene probar fuerza ni hacer ejercicios en casa. Acude a tu centro de salud. Si hay deformidad, fiebre o has perdido fuerza de golpe, ve a urgencias.' : 'Puede haber un nervio implicado u otra causa que esta guía no distingue. Coméntalo con tu médico o tu fisio antes de cargar la zona.'),
        row(btn('Cambiar mis respuestas', () => go('senales')), btn('Elegir otra zona', () => { alerts.clear(); go('zona'); })));
    } else if (step === 'tocar') {
      box.replaceChildren(...head('Encuentra el punto exacto', z.name), el('p', z.find), el('p', '¿Dónde duele más al apretar?', { style: 'font-weight:600' }),
        el('div', null, { className: 'opts' }, ...z.touch.map(([t, a], k) => btn(t, () => { if (typeof a === 'string') return pick(a); touch = k; i = 0; go('prueba'); }))),
        z.doms ? el('label', null, { className: 'check' }, el('input', null, { type: 'checkbox', id: 'doms', checked: doms, onchange: e => doms = e.target.checked }), el('span', 'Empezó uno o dos días después de hacer ejercicio y se siente como agujetas')) : '', row(btn('Atrás', () => go('senales'))));
    } else if (step === 'prueba') {
      const id = z.tests[i], p = PRUEBAS[id], set = v => { ans[id] = v; if (++i >= n) finish(); else go('prueba'); };
      box.replaceChildren(...head(p.t, `Prueba ${i + 1} de ${n}`), el('p', p.how), el('p', 'Empuja suave, unos 5 segundos. En el 3D se ilumina el músculo que estás probando.', { className: 'small soft' }),
        el('div', null, { className: 'opts' }, btn(p.yes || 'Duele justo en mi punto', () => set('si')), btn(p.other || 'Duele, pero en otro sitio', () => set('otro')), btn('No duele', () => set('no'))),
        row(btn('Atrás', () => { if (i) { i--; go('prueba'); } else go('tocar'); }), btn('No puedo hacerla', () => set('no'))));
    } else result();
  }
  function finish() { out = localizar(zona, touch, ans); api.save({ zone: zona, res: out.res, doms }); go('fin'); }
  function result() {
    const z = ZONAS[zona], again = btn('Empezar de nuevo', () => { zona = null; alerts.clear(); go('zona'); });
    const domsTxt = doms ? el('p', 'Por cómo lo cuentas, también pueden ser agujetas de los ejercicios. Suelen notarse más al día siguiente o a los dos días y luego ceden. Espera a que bajen y vuelve con menos carga.', { className: 'note' }) : '';
    if (!out.res) return box.replaceChildren(...head('No sale un músculo claro', z.name), el('p', out.otro ? 'Alguna prueba te duele en otro sitio. Repite la búsqueda eligiendo ese punto.' : 'Ninguna prueba reproduce tu dolor. Puede ser una molestia pasajera, o venir de otra zona.'), domsTxt, el('p', 'Descansa hoy de cargas y repítelo en uno o dos días. Si sigue igual en dos semanas, que te lo exploren.'), row(again));
    const r = RES[out.res], care = !r.plan.length;
    box.replaceChildren(...head(r.name, r.grp(zona)), el('p', out.conf === 'claro' ? 'Es lo que mejor encaja con tus respuestas.' : 'Es lo más probable, pero tus respuestas señalan más de un músculo.', { style: 'font-weight:600' }), el('p', r.what),
      el('ul', null, {}, ...out.why.map(t => el('li', t))), out.also.length ? el('p', 'También podría ser: ' + out.also.map(k => RES[k].name.toLowerCase()).join(' o ') + '.') : '', domsTxt,
      r.note ? el('p', r.note, { className: 'note' }) : '',
      care ? '' : el('div', null, { className: 'planL' }, el('h3', 'Ejercicios indicados'), ...r.plan.map((k, j) => el('div', null, {}, el('span', null, {}, el('b', EX[k].name), el('small', EX[k].how + '.')), btn(j ? 'Hacer' : 'Empezar', () => api.start(r.plan, k, zona, r.name), !j))), el('p', 'Si mover la muñeca pasa de 2/10, haz solo el aguante estático y el estiramiento que no moleste.', { className: 'small soft' })),
      el('p', null, {}, el('b', 'Evita por ahora: '), r.no), el('p', 'Tocarte y moverte orienta, pero no confirma: varios músculos comparten tendón y un nervio puede doler igual. Si no mejora en 6 semanas, o aparece hormigueo o debilidad, consúltalo.', { className: 'small soft' }),
      el('p', 'Fuentes: ', { className: 'small soft' }, ...r.src.flatMap((k, j) => [j ? ', ' : '', el('a', FUENTE[k][0], { href: FUENTE[k][1], target: '_blank', rel: 'noopener' })])), row(again));
  }

  let k = 0; const cur = { pitch: 0, roll: 0, lift: 0 };
  function frame(now) {
    if (!on) return; requestAnimationFrame(frame); if (!arm || !seen || document.hidden) return;
    const A = arm.S, z = zona && ZONAS[zona], p = step === 'prueba' ? PRUEBAS[z.tests[i]] : null, r = step === 'fin' && out?.res ? RES[out.res] : null, w = .5 - .5 * Math.cos(now / 1000 * Math.PI / 2);
    const ex = p ? EX[p.ex] : r && r.plan.length ? EX[r.plan[0]] : null, base = view === 'in' ? { roll: 180 } : {}, t = { pitch: 0, roll: 0, lift: 0, ...base, ...(ex ? ex.pose(w) : {}) };
    k = Math.min(1, k + .02); for (const q in cur) cur[q] += (t[q] - cur[q]) * .12; Object.assign(A, cur);
    A.side = api.side(); A.stand = !!ex?.stand; A.view = p || r ? ex?.view || view : view; A.act = p ? p.m : r ? r.m : {}; A.effort = p ? .4 + .6 * w : 1; A.pain = zona || 'lat'; A.ghost = false; A.phone = ''; arm.showPain(!!zona); arm.render();
    const pickable = step === 'zona' || step === 'senales' || step === 'tocar';
    spots.forEach(([, q, b]) => { const vis = pickable && q.view === view; b.hidden = !vis; if (vis) { const [x, y] = arm.at(q.p); b.style.transform = `translate(${x - 22}px,${y - 22}px)`; } });
  }
  render();
  return { show() { if (!on) { on = true; requestAnimationFrame(frame); } render(); }, hide() { on = false; } };
}
