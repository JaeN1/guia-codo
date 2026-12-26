// Brazo 3D esquemático (three.js). x: del codo a la mano, y: dorso, z: cara externa del codo.
function makeArm(canvas) {
  const T = window.THREE; if (!T) return null;
  let gl; try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 50), world = new T.Group(); scene.add(world);
  scene.add(new T.HemisphereLight(0xfff4ec, 0x15484d, .85));
  const key = new T.DirectionalLight(0xffffff, .95); key.position.set(-2, 5, 4); scene.add(key);
  const rim = new T.DirectionalLight(0x8fe0dc, .5); rim.position.set(3, 1, -4); scene.add(rim);
  const v = (x, y, z) => new T.Vector3(x, y, z), Z = v(0, 0, 1), X = v(1, 0, 0);
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: .6, ...o });

  // Tubo de radio variable; se puede recalcular en cada cuadro.
  function tube(pts, rad, m, ns = 26, nr = 12, flat = 1) {
    const g = new T.BufferGeometry(), idx = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array((ns + 1) * nr * 3), 3));
    for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) {
      const a = i * nr + j, b = i * nr + (j + 1) % nr, c = a + nr, d = b + nr; idx.push(a, b, c, b, d, c);
    }
    g.setIndex(idx);
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false;
    mesh.shape = p => {
      const curve = new T.CatmullRomCurve3(p), pos = g.attributes.position; let k = 0;
      for (let i = 0; i <= ns; i++) {
        const t = i / ns, c = curve.getPoint(t), d = curve.getTangent(t), n = v(0, 0, 0).crossVectors(Z, d).normalize(), b = v(0, 0, 0).crossVectors(d, n), r = rad(t);
        for (let j = 0; j < nr; j++, k++) {
          const q = j / nr * Math.PI * 2, u = Math.cos(q) * r * flat, w = Math.sin(q) * r;
          pos.setXYZ(k, c.x + n.x * u + b.x * w, c.y + n.y * u + b.y * w, c.z + n.z * u + b.z * w);
        }
      }
      pos.needsUpdate = true; g.computeVertexNormals();
    };
    mesh.shape(pts); return mesh;
  }
  const rod = r => t => r * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.abs(2 * t - 1), 10)));
  const belly = (r, at = .3, w = .2, ten = .03) => t => ten * Math.min(1, t * 14 + .5) + r * Math.exp(-Math.pow((t - at) / (t < at ? w * .9 : w * 1.25), 2));

  const bone = mat('#efe3cb', { roughness: .75 }), skinM = mat('#f0b797', { transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide, roughness: .8 });
  const handM = mat('#f2bd9e', { roughness: .72 }), ghostM = mat('#ffffff', { transparent: true, opacity: .28, depthWrite: false });
  const tableM = mat('#1f6a6e', { roughness: .9 });

  const table = new T.Mesh(new T.BoxGeometry(3.7, .16, 2.3), tableM); table.position.set(-.72, -.66, 0); world.add(table);

  // Huesos y piel
  world.add(tube([v(-1.35, -.02, .2), v(-.6, 0, .16), v(.4, .02, -.08), v(1.22, .02, -.18)], t => .075 + .05 * t * t + .05 * Math.exp(-t * 22), bone));
  world.add(tube([v(-1.62, -.02, -.1), v(-.7, -.1, -.08), v(.4, -.04, .12), v(1.2, .02, .24)], t => .12 - .06 * t + .03 * Math.exp(-t * 14), bone));
  world.add(tube([v(-1.42, .02, .02), v(-1.62, .5, .02), v(-1.86, 1.12, 0)], t => .13 + .1 * Math.exp(-t * 9), bone));
  world.add(tube([v(-1.42, .04, -.42), v(-1.4, .04, 0), v(-1.4, .04, .46)].map((p, i) => i === 1 ? v(-1.41, .06, .001) : p), () => .001, bone, 4, 4));
  const epi = new T.Mesh(new T.SphereGeometry(.13, 20, 14), mat('#ff5a45', { emissive: 0xff2a10, emissiveIntensity: .5 })); epi.position.set(-1.36, .06, .42); world.add(epi);
  const bump = new T.Mesh(new T.SphereGeometry(.13, 16, 12), bone); bump.position.set(-1.38, .02, -.36); world.add(bump);
  const skin = tube([v(-1.75, -.02, .02), v(-1.2, 0, .04), v(-.5, 0, .04), v(.4, 0, .02), v(1.36, 0, 0)], t => .56 + .07 * Math.sin(Math.PI * Math.min(1, t * 1.9)) - .27 * t * t * (1.6 - .6 * t), skinM, 30, 22, .86); world.add(skin);
  const upper = tube([v(-1.55, .05, .02), v(-1.72, .6, .02), v(-2.02, 1.42, 0)], t => .5 * Math.sqrt(Math.max(.01, 1 - Math.pow(t, 10))), skinM, 24, 20); world.add(upper);

  // Mano (y mano fantasma, que marca el ritmo)
  function hand(m, ghost) {
    const g = new T.Group(); g.position.set(1.36, 0, 0);
    const palm = tube([v(-.12, 0, 0), v(.15, .01, 0), v(.55, .02, .01), v(.92, .01, .01)], t => (.27 + .17 * Math.sin(Math.PI * Math.min(1, .12 + t * .72))) * Math.sqrt(Math.max(.03, 1 - Math.pow(t, 9))), m, 20, 22, .42); g.add(palm);
    [[-.29, .72, .1], [-.1, .82, .105], [.1, .76, .1], [.28, .6, .088]].forEach(([z, l, r]) => g.add(tube([v(.72, .02, z * .92), v(.72 + l * .45, .035, z * 1.06), v(.74 + l * .8, -.015, z * 1.12), v(.74 + l, -.08, z * 1.14)], rod(r), m, 16, 12)));
    g.add(tube([v(.05, -.03, -.24), v(.32, -.07, -.46), v(.58, -.09, -.6), v(.78, -.1, -.64)], rod(.115), m, 16, 12));
    if (!ghost) world.add(g); else { g.visible = false; world.add(g); }
    return g;
  }
  const real = hand(handM), ghost = hand(ghostM, true);
  const tenM = mat('#f7ead2', { roughness: .4 });
  [[-.27], [-.09], [.1], [.26]].forEach(([z]) => real.add(tube([v(-.02, .165, .05 + z * .15), v(.3, .2, z * .6), v(.72, .17, z * .95)], () => .02, tenM, 10, 6)));
  const phone = new T.Group();
  phone.add(new T.Mesh(new T.BoxGeometry(.98, .05, .5), mat('#111719', { roughness: .35 })));
  const scr = new T.Mesh(new T.BoxGeometry(.9, .01, .44), mat('#e9fffb', { emissive: 0x9fe6df, emissiveIntensity: .35 })); scr.position.y = .031; phone.add(scr);
  const strap = new T.Mesh(new T.TorusGeometry(.36, .035, 8, 40), mat('#ff5a45')); strap.scale.set(1.3, .62, 1); strap.rotation.y = Math.PI / 2; strap.position.set(.05, -.17, 0); phone.add(strap);
  phone.position.set(.42, .26, 0); phone.visible = false; real.add(phone);

  // Músculos: [id, nombre, puntos fijos, inserción en la mano, vientre]
  const E = [-1.34, .08, .44], defs = [
    ['ecrb', [E, [-.72, .36, .34], [.1, .32, .04], [.95, .2, -.1], [1.3, .19, -.07]], [.3, .17, -.04], belly(.15, .27, .17)],
    ['ecrl', [[-1.52, .26, .4], [-.8, .42, .1], [.1, .3, -.18], [.95, .17, -.22], [1.3, .17, -.19]], [.28, .15, -.2], belly(.13, .25, .16)],
    ['edc', [E, [-.62, .24, .5], [.15, .33, .24], [.95, .21, .06], [1.3, .19, .05]], [.1, .175, .04], belly(.14, .36, .2)],
    ['ecu', [E, [-.6, .04, .56], [.2, .16, .44], [.95, .1, .32], [1.3, .1, .3]], [.24, .1, .28], belly(.12, .38, .2)],
    ['sup', [E, [-1.05, .02, .34], [-.75, .06, .2], [-.5, .08, .1]], null, belly(.11, .45, .3)],
    ['pt', [[-1.36, 0, -.4], [-.95, .1, -.3], [-.5, .16, -.12], [-.12, .12, 0]], null, belly(.12, .4, .28)],
    ['flx', [[-1.36, -.04, -.42], [-.7, -.26, -.24], [.15, -.26, 0], [.95, -.15, .02], [1.3, -.12, 0]], [.34, -.12, 0], belly(.22, .3, .2, .045)]
  ];
  const mus = {};
  defs.forEach(([id, fix, ins, r]) => {
    const m = mat('#b9473f', { roughness: .5 }), pts = [...fix.map(p => v(...p))]; if (ins) pts.push(v(1.36 + ins[0], ins[1], ins[2]));
    const mesh = tube(pts, r, m, 30, 12); world.add(mesh); mus[id] = { mesh, m, fix, ins, on: 0, move: !!ins || id === 'sup' };
  });
  const ACTIVE = { ext: { ecrb: 1, ecrl: .75, edc: .6, ecu: .6 }, iso: { ecrb: 1, ecrl: .75, edc: .6, ecu: .6 }, pro: { sup: 1, pt: .8 }, grip: { flx: 1, ecrb: .6, edc: .5 } };
  const off = new T.Color('#8d4a47').convertSRGBToLinear(), hot = new T.Color('#ff4a35').convertSRGBToLinear();

  const S = { ex: 'ext', pitch: -38, roll: 0, gp: -38, gr: 0, effort: 0, ghost: false, side: 'der', phone: '', skin: false };
  let yaw = .1, tilt = .36, dist = 9, down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, yaw, tilt]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (down) { yaw = down[2] - (e.clientX - down[0]) * .008; tilt = Math.max(-.3, Math.min(1.3, down[3] + (e.clientY - down[1]) * .006)); } });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => down = null));

  let lastKey = '';
  function pose(g, p, r) { g.rotation.set(0, 0, 0); g.rotateZ(p / 57.3); g.rotateX(r / 57.3); g.updateMatrix(); }
  function render() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.round(w * gl.getPixelRatio()) || canvas.height !== Math.round(h * gl.getPixelRatio())) gl.setSize(w, h, false);
    cam.aspect = w / h; dist = Math.max(7.6, 11.4 / Math.min(1.5, cam.aspect)); cam.updateProjectionMatrix();
    const cx = .35;
    cam.position.set(cx + Math.sin(yaw) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, Math.cos(yaw) * Math.cos(tilt) * dist); cam.lookAt(cx, .16, 0);
    world.scale.z = S.side === 'izq' ? -1 : 1;
    pose(real, S.pitch, S.roll); pose(ghost, S.gp, S.gr); ghost.visible = S.ghost;
    phone.visible = !!S.phone; phone.position.y = S.phone === 'mano' ? -.25 : .26; strap.visible = S.phone !== 'mano';
    skinM.opacity = S.skin ? .96 : .2; skinM.depthWrite = S.skin;
    const k = S.pitch.toFixed(1) + S.roll.toFixed(1);
    if (k !== lastKey) {
      lastKey = k;
      for (const id in mus) {
        const u = mus[id]; if (!u.move) continue;
        const pts = u.fix.map(p => v(...p).applyAxisAngle(X, S.roll / 57.3 * Math.max(0, Math.min(1, (p[0] + 1) / 2.3))));
        if (u.ins) pts.push(v(...u.ins).applyMatrix4(real.matrix)); u.mesh.shape(pts);
      }
    }
    const act = ACTIVE[S.ex] || {};
    for (const id in mus) { const u = mus[id], to = (act[id] || 0) * (.45 + .55 * S.effort); u.on += (to - u.on) * .15; u.m.color.copy(off).lerp(hot, u.on); u.m.emissive.setRGB(.55 * u.on * u.on, .03 * u.on, .01 * u.on); }
    epi.scale.setScalar(1 + .12 * Math.sin(performance.now() / 420));
    gl.render(scene, cam);
  }
  const P = { epi: v(-1.36, .12, .5), ecrb: v(-.62, .5, .3), sup: v(-.75, .12, .3), flx: v(-.4, -.3, .1) };
  const project = id => { const p = P[id].clone(); p.z *= world.scale.z; p.project(cam); return [(p.x + 1) / 2 * canvas.clientWidth, (1 - p.y) / 2 * canvas.clientHeight]; };
  return { S, render, project, turn: d => yaw += d };
}
