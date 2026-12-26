// Conexión directa entre la pantalla guía y el móvil (WebRTC con PeerJS).
// La guía abre una sala con un código; el móvil entra con ese código o con el QR.
const Sala = (() => {
  const PRE = 'guia-codo-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let peer = null, mode = '', code = '', me = {}, state = 'off', gen = 0, timer = 0, tries = 0;
  const links = new Map(), subs = [];
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => ABC[b % ABC.length]).join('');
  const clean = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const peers = () => [...links.values()].filter(l => l.data && performance.now() - l.seen < 6000).map(l => ({ peer: l.c.connectionId, presence: l.data })).reverse();
  const fire = () => subs.forEach(f => f());
  const set = s => { if (state !== s) { state = s; fire(); } };
  const later = (f, ms) => { clearTimeout(timer); const g = gen; timer = setTimeout(() => g === gen && f(), ms); };
  const send = c => { if (c.open && !(c.dataChannel?.bufferedAmount > 20000)) c.send(me); };

  function wire(c) {
    const l = { c, data: null, seen: 0 };
    c.on('open', () => { if (mode === 'guia') links.forEach((o, k) => { if (k !== c.connectionId) { o.c.close(); links.delete(k); } }); links.set(c.connectionId, l); tries = 0; set('on'); send(c); });
    c.on('data', d => { if (!d || typeof d !== 'object') return; l.data = d; l.seen = performance.now(); fire(); });
    const gone = () => { links.delete(c.connectionId); if (mode === 'movil') { set('lost'); later(dial, 2500); } fire(); };
    c.on('close', gone); c.on('error', gone);
  }
  function dial() { if (peer?.disconnected && !peer.destroyed) peer.reconnect(); if (peer && !peer.destroyed) wire(peer.connect(PRE + code, { serialization: 'json', reliable: true })); }
  function open(m, c) {
    close(); mode = m; code = c; if (!window.Peer) return set('none'); set('wait');
    peer = m === 'guia' ? new Peer(PRE + code, window.PEER_OPTS) : new Peer(window.PEER_OPTS); const mine = peer;
    peer.on('open', () => { if (mine !== peer) return; if (m === 'guia') { tries = 0; set('ready'); } else dial(); });
    peer.on('connection', x => m === 'guia' && wire(x));
    peer.on('disconnected', () => { if (mine === peer && !peer.destroyed) later(() => peer.reconnect(), 1500); });
    peer.on('error', e => {
      if (mine !== peer) return;
      if (e.type === 'unavailable-id') return later(() => open('guia', ++tries > 3 ? remember(newCode()) : code), 2000); // recarga: el código anterior tarda en liberarse
      if (e.type === 'peer-unavailable') { set('nocode'); return later(dial, 3000); }
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { set('offline'); later(() => open(mode, code), 5000); } else if (e.type === 'browser-incompatible') set('none');
    });
  }
  function close() { gen++; clearTimeout(timer); links.clear(); const p = peer; peer = null; if (p) p.destroy(); }
  const remember = c => { try { sessionStorage.setItem('guia-codo-sala', c); } catch { } return c; };
  const saved = () => { try { return clean(sessionStorage.getItem('guia-codo-sala')); } catch { return ''; } };
  setInterval(fire, 1500); // detecta silencios
  addEventListener('pagehide', () => peer?.destroy());
  return {
    host: () => { if (mode !== 'guia') open('guia', remember(saved().length === 6 ? saved() : newCode())); },
    join: c => { c = clean(c); if (c.length === 6 && !(mode === 'movil' && code === c && state !== 'off')) open('movil', c); },
    leave: () => { close(); mode = ''; set('off'); },
    presence: p => { me = { ...me, ...p }; for (const k in me) if (me[k] === null) delete me[k]; links.forEach(l => send(l.c)); },
    on: f => subs.push(f), peers, clean, get state() { return state; }, get code() { return code; }, get mode() { return mode; }
  };
})();
