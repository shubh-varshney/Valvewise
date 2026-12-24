/* 3D view of a built plant. It draws what sim.js calculates and adds no results of its own.
   three.js (MIT licence, in vendor/) is loaded only when somebody first opens the 3D view. */
(function () {
  'use strict';
  const S = 1 / 25, LINE = 1.6, HIGH = 7.6, R = 2.05, LOW = 1.25, TALL = 4.5;   // board to metres-ish, pipe height, relief pipe height, vessel radius, floor and height of the liquid space
  const COLOUR = { feed: 0xF5A800, product: 0x1FA34A, cooling: 0x0A6CFF, heating: 0xFF6A00, relief: 0xDCE6EC };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let loading = null, T = null;

  function load() {
    return loading = loading || new Promise((ok, no) => {
      const x = document.createElement('script'); x.src = 'vendor/three.min.js';
      x.onload = () => { T = window.THREE; ok(); }; x.onerror = () => { loading = null; no(new Error('three.js')); };
      document.head.append(x);
    });
  }

  function create(box, on) {   // on: { pick(id), move(id, x, y), drop() }
    const gl = new T.WebGLRenderer({ antialias: true, alpha: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1.6, 0.5, 300);
    gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    const labels = document.createElement('div'); labels.className = 'labels3'; box.append(gl.domElement, labels);

    /* Plain studio lighting, so steel looks like steel and not like the red floor. */
    const room = new T.Scene(); room.background = new T.Color(0x8E969C);
    const panel = (x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(0, 9, 0, 12, 12, 5); panel(-10, 3, 4, 5, 8, 3); panel(10, 4, -3, 4, 9, 2.4); panel(0, -8, 0, 20, 20, 0.35);
    const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, 0.03).texture;
    const sun = new T.DirectionalLight(0xffffff, 2.1); sun.position.set(-14, 30, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 80 }); scene.add(sun, new T.HemisphereLight(0xffffff, 0xB87A80, 0.55));
    const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ opacity: 0.42, color: 0x2A0208 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const grid = new T.GridHelper(120, 60, 0xffffff, 0xffffff); grid.material.transparent = true; grid.material.opacity = 0.09; grid.material.depthWrite = false; grid.position.y = 0.005; scene.add(grid);

    /* ---- materials ---- */
    const std = (color, metalness, roughness, more) => new T.MeshStandardMaterial({ color, metalness, roughness, ...more });
    const M = {
      steel: std(0xC9D0D6, 0.92, 0.27), dark: std(0x59626B, 0.8, 0.42), paint: std(0xEEF1F3, 0.15, 0.45), concrete: std(0xBDB9B4, 0, 0.95), motor: std(0x1F7A6D, 0.3, 0.42), yellow: std(0xF5C211, 0.2, 0.45), black: std(0x24282C, 0.3, 0.6), brass: std(0xC9973B, 0.85, 0.35), orange: std(0xE4682A, 0.25, 0.5), green: std(0x2E8B4F, 0.2, 0.45), face: std(0xffffff, 0, 0.5),
      glass: std(0xDDF1FA, 0, 0.06, { transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide }), pipe: std(0xE6F3F8, 0.1, 0.08, { transparent: true, opacity: 0.13, depthWrite: false }), hit: new T.MeshBasicMaterial({ visible: false }), cable: std(0x2F3439, 0.2, 0.7)
    };
    const shared = new Set(Object.values(M));
    const strip = document.createElement('canvas'); strip.width = 64; strip.height = 16; { const c = strip.getContext('2d'); c.fillStyle = '#c4c4c4'; c.fillRect(0, 0, 64, 16); const q = c.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.55, 'rgba(255,255,255,1)'); q.addColorStop(0.62, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 16); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(42, 0, 9, 16); }
    const flowTexture = new T.CanvasTexture(strip); flowTexture.wrapS = flowTexture.wrapT = T.RepeatWrapping;

    /* ---- small builders ---- */
    const mesh = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); const see = mat !== M.glass && mat !== M.pipe && mat !== M.hit; m.castShadow = see; m.receiveShadow = see; if (parent) parent.add(m); return m; };
    const cyl = (r1, r2, h, mat, x, y, z, p, seg) => mesh(new T.CylinderGeometry(r1, r2, h, seg || 32), mat, x, y, z, p);
    const across = m => { m.rotation.z = Math.PI / 2; return m; };
    const cube = (w, h, d, mat, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, p);
    const dome = (r, flat, mat, y, up, p) => { const m = mesh(new T.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, y, 0, p); m.scale.y = up ? flat : -flat; if (!up) { m.scale.y = flat; m.rotation.x = Math.PI; } return m; };
    const post = (h, p, x, z) => { cyl(0.09, 0.09, h, M.dark, x || 0, h / 2, z || 0, p, 12); cyl(0.32, 0.36, 0.12, M.concrete, x || 0, 0.06, z || 0, p, 20); };

    let plant = new T.Group(), parts = new Map(), pipes = [], chosen = null, frame = 0, dirty = true, running = false, lastTime = 0, now = null, g = null;
    scene.add(plant);
    const pos = n => [(n.x - 550) * S, (n.y - 330) * S];

    /* ---- parts ---- */
    const build = {
      vessel(n, p, u, jacket) {
        const hot = n.kind === 'reactor';
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; cyl(0.13, 0.13, 1.5, M.dark, Math.cos(a) * R * 0.82, 0.75, Math.sin(a) * R * 0.82, p, 12); cube(0.5, 0.1, 0.5, M.concrete, Math.cos(a) * R * 0.82, 0.05, Math.sin(a) * R * 0.82, p); }
        dome(R, 0.38, M.steel, LOW, false, p); dome(R, 0.38, M.steel, LOW + TALL, true, p);
        for (const y of [LOW, LOW + TALL]) { const t = mesh(new T.TorusGeometry(R + 0.03, 0.1, 12, 56), M.steel, 0, y, 0, p); t.rotation.x = Math.PI / 2; }
        u.shell = cyl(R, R, TALL, M.glass.clone(), 0, LOW + TALL / 2, 0, p, 56); u.shell.castShadow = u.shell.receiveShadow = false; u.shell.renderOrder = 3; u.shell.geometry.dispose(); u.shell.geometry = new T.CylinderGeometry(R, R, TALL, 56, 1, true);
        u.liquidMat = std(COLOUR.feed, 0, 0.18, { transparent: true, opacity: 0.95, envMapIntensity: 0.35 }); u.liquid = cyl(R - 0.07, R - 0.07, 1, u.liquidMat, 0, 0, 0, p, 56); u.liquid.castShadow = false;
        u.topMat = std(COLOUR.feed, 0, 0.1, { envMapIntensity: 0.5 }); u.top = cyl(R - 0.07, R - 0.07, 0.04, u.topMat, 0, 0, 0, p, 56); u.top.castShadow = false;
        for (let i = 0; i < 2; i++) { const a = i * Math.PI + 0.5; cube(0.1, TALL, 0.1, M.steel, Math.cos(a) * (R + 0.02), LOW + TALL / 2, Math.sin(a) * (R + 0.02), p); }
        cyl(0.42, 0.42, 0.3, M.steel, 0.8, LOW + TALL + 0.74, 0.5, p); cyl(0.5, 0.5, 0.08, M.dark, 0.8, LOW + TALL + 0.92, 0.5, p);   // manhole
        if (hot) {
          u.stir = new T.Group(); p.add(u.stir); cyl(0.07, 0.07, 4.6, M.steel, 0, 3.4, 0, u.stir, 12);
          for (const y of [1.7, 3]) for (let i = 0; i < 3; i++) { const b = cube(1.05, 0.26, 0.05, M.steel, 0, y, 0, u.stir); b.rotation.set(0.6, i * Math.PI * 2 / 3, 0, 'YXZ'); b.translateX(0.55); }
          cyl(0.2, 0.3, 0.6, M.dark, 0, LOW + TALL + 0.95, 0, p); cyl(0.36, 0.36, 0.95, M.motor, 0, LOW + TALL + 1.7, 0, p); cyl(0.39, 0.39, 0.1, M.dark, 0, LOW + TALL + 2.2, 0, p);
        }
        if (jacket) { const c = COLOUR[jacket]; u.jacketMat = std(c, 0, 0.2, { transparent: true, opacity: 0.55, depthWrite: false, envMapIntensity: 0.3, emissive: c, emissiveIntensity: 0.25 }); const j = mesh(new T.CylinderGeometry(R + 0.36, R + 0.36, 2.5, 56, 1, true), u.jacketMat, 0, LOW + 1.35, 0, p); j.castShadow = false; j.renderOrder = 4; for (const y of [LOW + 0.1, LOW + 2.6]) { const t = mesh(new T.TorusGeometry(R + 0.2, 0.17, 12, 56), M.steel, 0, y, 0, p); t.rotation.x = Math.PI / 2; } }
        const pts = new T.BufferGeometry(), at = new Float32Array(150); u.seeds = Array.from({ length: 50 }, () => [Math.sqrt(Math.random()) * 1.8, Math.random() * 6.28, Math.random()]); pts.setAttribute('position', new T.BufferAttribute(at, 3));
        u.bubbles = new T.Points(pts, new T.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.85, depthTest: false })); u.bubbles.frustumCulled = false; u.bubbles.renderOrder = 5; p.add(u.bubbles); u.height = hot ? 8.4 : 7.3; u.radius = R + 0.4;
      },
      valve(n, p, u) {
        for (const s of [-1, 1]) { const c = across(cyl(0.12, 0.5, 0.62, M.steel, s * 0.31, LINE, 0, p)); if (s > 0) c.rotation.z = -Math.PI / 2; c.rotation.z = s > 0 ? Math.PI / 2 : -Math.PI / 2; across(cyl(0.56, 0.56, 0.12, M.dark, s * 0.68, LINE, 0, p)); }
        cyl(0.09, 0.09, 0.9, M.steel, 0, LINE + 0.45, 0, p, 12); u.headMat = std(0x2B6CB0, 0.25, 0.4); cyl(0.6, 0.6, 0.16, u.headMat, 0, LINE + 0.95, 0, p); const d = dome(0.58, 0.5, u.headMat, LINE + 1.03, true, p); d.castShadow = true;
        post(LINE - 0.35, p); u.height = 3.4;
      },
      pump(n, p, u) {
        cube(2.5, 0.28, 1.2, M.concrete, 0.25, 0.14, 0, p); const v = cyl(0.68, 0.68, 0.5, M.steel, -0.35, LINE - 0.35, 0, p); v.rotation.z = Math.PI / 2; cyl(0.24, 0.24, 1, M.steel, -0.35, LINE - 0.05, 0, p); across(cyl(0.2, 0.2, 0.5, M.dark, 0.1, LINE - 0.35, 0, p));
        u.headMat = std(0x1F7A6D, 0.3, 0.4); across(cyl(0.5, 0.5, 1.15, u.headMat, 0.85, LINE - 0.35, 0, p)); for (let i = 0; i < 7; i++) across(cyl(0.55, 0.55, 0.04, u.headMat, 0.42 + i * 0.14, LINE - 0.35, 0, p));
        u.fan = new T.Group(); u.fan.position.set(1.47, LINE - 0.35, 0); p.add(u.fan); for (let i = 0; i < 4; i++) { const b = cube(0.05, 0.42, 0.13, M.yellow, 0, 0, 0, u.fan); b.rotation.x = i * Math.PI / 2; b.translateY(0.21); } cube(0.3, 0.8, 0.7, M.dark, 0.85, 0.62, 0, p); u.height = 2.9;
      },
      cooler(n, p, u) {
        across(cyl(0.72, 0.72, 2.2, M.steel, 0, LINE, 0, p)); u.headMat = std(0x2B6CB0, 0.3, 0.35); for (const s of [-1, 1]) { across(cyl(0.86, 0.86, 0.14, M.dark, s * 1.1, LINE, 0, p)); const e = mesh(new T.SphereGeometry(0.72, 28, 14), u.headMat, s * 1.16, LINE, 0, p); e.scale.x = 0.55; cube(0.3, LINE - 0.6, 1, M.concrete, s * 0.65, (LINE - 0.6) / 2, 0, p); }
        for (const s of [-0.5, 0, 0.5]) across(cyl(0.75, 0.75, 0.06, M.dark, s, LINE, 0, p)); u.height = 3.2;
      },
      feed(n, p, u) {   // horizontal drum
        const m = std(COLOUR.feed, 0.2, 0.4); u.headMat = m; across(cyl(0.95, 0.95, 2.2, M.paint, 0, LINE, 0, p)); for (const s of [-1, 1]) { const e = mesh(new T.SphereGeometry(0.95, 28, 14), M.paint, s * 1.1, LINE, 0, p); e.scale.x = 0.45; cube(0.3, 1, 1.5, M.concrete, s * 0.7, 0.5, 0, p); } across(cyl(0.97, 0.97, 0.55, m, 0, LINE, 0, p)); u.height = 3.4;
      },
      cool(n, p, u) {   // cooling tower
        const pts = []; for (let i = 0; i <= 18; i++) { const y = i / 18; pts.push(new T.Vector2(0.92 + 0.85 * (y - 0.68) ** 2 * 1.9, 0.5 + y * 3.9)); }
        const m = mesh(new T.LatheGeometry(pts, 44), std(0xE4E1DC, 0, 0.9, { side: T.DoubleSide }), 0, 0, 0, p); m.castShadow = true; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; cyl(0.06, 0.06, 0.6, M.concrete, Math.cos(a) * 1.6, 0.3, Math.sin(a) * 1.6, p, 8); }
        cyl(1.95, 1.95, 0.3, M.concrete, 0, 0.15, 0, p); cyl(1.8, 1.8, 0.05, u.headMat = std(COLOUR.cooling, 0, 0.12, { envMapIntensity: 0.25 }), 0, 0.33, 0, p); across(cyl(0.3, 0.3, 1, M.dark, 1.3, LINE, 0, p)); u.puffs = puffs(p, 0, 4.4, 0, 0xffffff, 0.55); u.height = 5.4;
      },
      hot(n, p, u) {   // boiler
        across(cyl(1, 1, 2.3, u.headMat = std(COLOUR.heating, 0.25, 0.42), 0, LINE, 0, p)); for (const s of [-1, 1]) { across(cyl(1.06, 1.06, 0.16, M.dark, s * 1.15, LINE, 0, p)); cube(0.4, 0.65, 1.5, M.concrete, s * 0.7, 0.33, 0, p); } cyl(0.26, 0.3, 2.6, M.steel, -0.6, 3.6, 0, p); u.puffs = puffs(p, -0.6, 5, 0, 0xffffff, 0.4); u.height = 5.4;
      },
      out(n, p, u) {   // product tank with drums
        cyl(1.1, 1.1, 2.2, M.paint, 0, 1.25, 0, p); dome(1.1, 0.3, M.paint, 2.35, true, p); cyl(1.12, 1.12, 0.5, M.green, 0, 1.3, 0, p); cyl(1.25, 1.25, 0.15, M.concrete, 0, 0.08, 0, p); for (const [x, z] of [[0.5, 1.7], [-0.4, 1.8], [1.35, 1.25]]) { cyl(0.34, 0.34, 0.95, M.green, x, 0.48, z, p, 20); for (const y of [0.3, 0.66]) cyl(0.36, 0.36, 0.05, M.dark, x, y, z, p, 20); } u.height = 3.5;
      },
      flare(n, p, u) {
        cyl(0.2, 0.28, 10, M.steel, 0, 5, 0, p, 20); cyl(0.75, 0.85, 0.25, M.concrete, 0, 0.12, 0, p); cyl(0.34, 0.22, 0.5, M.dark, 0, 10.1, 0, p, 20); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, w = cyl(0.025, 0.025, 8.6, M.dark, Math.cos(a) * 1.05, 4.1, Math.sin(a) * 1.05, p, 6); w.rotation.set(Math.sin(a) * -0.245, 0, Math.cos(a) * 0.245); }
        u.flame = new T.Group(); u.flame.position.y = 10.3; p.add(u.flame); for (const [r, h, c, o] of [[0.62, 2.7, 0xFF5A0A, 0.75], [0.42, 1.9, 0xFFB01F, 0.9], [0.22, 1.1, 0xFFF3B0, 1]]) { const f = mesh(new T.ConeGeometry(r, h, 20, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false }), 0, h / 2, 0, u.flame); f.castShadow = f.receiveShadow = false; }
        u.light = new T.PointLight(0xFF8A2A, 90, 26); u.light.position.y = 1.4; u.flame.add(u.light); u.flame.visible = false; u.height = 11.4;
      },
      relief(n, p, u) {
        post(HIGH - 0.4, p); across(cyl(0.44, 0.12, 0.6, M.steel, -0.3, HIGH, 0, p)); across(cyl(0.12, 0.44, 0.6, M.steel, 0.3, HIGH, 0, p)); u.headMat = std(0xD62839, 0.25, 0.4); cyl(0.3, 0.36, 1, u.headMat, 0, HIGH + 0.65, 0, p); cyl(0.14, 0.14, 0.35, M.brass, 0, HIGH + 1.3, 0, p); u.height = HIGH + 2;
      },
      tool(n, p, u) {
        post(3, p); const c = n.kind === 'indicator' ? M.steel : n.kind === 'alarm' ? M.yellow : M.black;
        if (n.kind === 'indicator') { const d = cyl(0.55, 0.55, 0.24, c, 0, 3.2, 0, p); d.rotation.x = Math.PI / 2.4; const f = cyl(0.47, 0.47, 0.26, M.face, 0, 3.2, 0, p); f.rotation.x = Math.PI / 2.4; f.translateY(0.01); u.needle = new T.Group(); u.needle.position.set(0, 3.2, 0); u.needle.rotation.x = Math.PI / 2.4 - Math.PI / 2; p.add(u.needle); u.pointer = new T.Group(); u.needle.add(u.pointer); cube(0.06, 0.36, 0.03, std(0xD62839, 0, 0.5), 0, 0.16, 0.16, u.pointer); }
        else { cube(0.85, 1, 0.45, c, 0, 3.1, 0, p); u.lampMat = std(n.kind === 'alarm' ? 0xFFA800 : 0xD62839, 0, 0.3, { emissive: n.kind === 'alarm' ? 0xFFA800 : 0xFF1F2F, emissiveIntensity: 0.05 }); cyl(0.2, 0.24, 0.34, u.lampMat, 0, 3.78, 0, p, 20); cube(0.5, 0.3, 0.02, M.face, 0, 3.2, 0.24, p); }
        u.height = 4.5;
      }
    };
    function puffs(p, x, y, z, color, size) { const a = []; for (let i = 0; i < 5; i++) { const m = mesh(new T.SphereGeometry(size, 14, 10), new T.MeshStandardMaterial({ color, transparent: true, opacity: 0, depthWrite: false, roughness: 1 }), x, y, z, p); m.castShadow = m.receiveShadow = false; m.userData = { x, y, k: i / 5 }; m.visible = false; a.push(m); } return a; }

    /* ---- pipes ---- */
    function pipePath(e, a, b, role, d) {
      const flat = d.slice(1).split('L').map(q => q.split(' ').map(Number)).map(([x, y]) => [(x - 550) * S, (y - 330) * S]), y = role === 'relief' ? HIGH : role === 'signal' ? 3 : LINE;
      const edge = (from, to, c, r) => { const dx = to[0] - from[0], dz = to[1] - from[1], fx = from[0] - c[0], fz = from[1] - c[1], A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - r * r, q = B * B - 4 * A * C; if (A < 1e-9 || q < 0) return from; const t = (-B + Math.sqrt(q)) / (2 * A); return t > 0 && t < 1 ? [from[0] + dx * t, from[1] + dz * t] : from; };
      const va = Sim.type(a) === 'vessel', vb = Sim.type(b) === 'vessel', out = [];
      if (va && role !== 'relief') flat[0] = edge(flat[0], flat[1], pos(a), R - 0.05);
      let rise = null; const L = flat.length - 1;
      if (vb) { const jacket = role !== 'process', c = pos(b), end = edge(flat[L], flat[L - 1], c, jacket ? R + 0.3 : R - 0.05); if (!jacket) { const near = edge(flat[L], flat[L - 1], c, R + 0.75); rise = [near, end]; flat[L] = near; } else flat[L] = end; }
      if (va && role === 'relief') { const c = pos(a); flat[0] = [Math.min(c[0] + 0.55, Math.max(c[0] - 0.55, flat[0][0])), c[1]]; if (flat[1]) { if (Math.abs(flat[1][0] - (a.x + 14 - 550) * S) < 0.01) flat[1] = [flat[0][0], flat[1][1]]; } out.push(new T.Vector3(flat[0][0], LOW + TALL + 0.55, flat[0][1])); }
      for (const [x, z] of flat) out.push(new T.Vector3(x, y, z));
      if (rise) out.push(new T.Vector3(rise[0][0], LOW + TALL - 0.6, rise[0][1]), new T.Vector3(rise[1][0], LOW + TALL - 0.6, rise[1][1]));
      return out.filter((v, i) => !i || v.distanceTo(out[i - 1]) > 0.02);
    }
    function curve(pts) {
      const c = new T.CurvePath(); let from = pts[0];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i], next = pts[i + 1]; if (!next) { c.add(new T.LineCurve3(from, p)); break; }
        const k = Math.min(0.45, from.distanceTo(p) / 2.2, p.distanceTo(next) / 2.2), a = p.clone().lerp(from, k / from.distanceTo(p)), b = p.clone().lerp(next, k / p.distanceTo(next));
        c.add(new T.LineCurve3(from, a)); c.add(new T.QuadraticBezierCurve3(a, p, b)); from = b;
      }
      return c;
    }
    /* The part whose contents a pipe carries: a supply or a vessel. */
    const origin = (id, seen) => { const n = g.nodes.find(x => x.id === id); if (['source', 'vessel'].includes(Sim.type(n))) return n; if (seen.has(id)) return null; seen.add(id); for (const e of g.edges) if (e.to === id) { const o = origin(e.from, seen); if (o && o.kind !== 'cool' && o.kind !== 'hot') return o; } for (const e of g.edges) if (e.to === id) return origin(e.from, seen); return null; };

    function clear() { plant.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !shared.has(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); scene.remove(plant); plant = new T.Group(); scene.add(plant); parts = new Map(); pipes = []; }
    function set(graph, roles, routes, selected, text) {
      g = graph; clear(); const old = new Map([...labels.children].map(x => [x.dataset.id, x])), keepFocus = document.activeElement && labels.contains(document.activeElement) ? document.activeElement.dataset.id : null;
      for (const n of g.nodes) {
        const p = new T.Group(), u = { n, p, k: Sim.type(n) }, [x, z] = pos(n), into = g.edges.map((e, i) => (e.to === n.id ? roles[i] : '')); p.position.set(x, 0, z); plant.add(p);
        const kind = u.k === 'vessel' ? 'vessel' : ['indicator', 'alarm', 'trip'].includes(u.k) ? 'tool' : n.kind;
        build[kind](n, p, u, into.includes('cooling') ? 'cooling' : into.includes('heating') ? 'heating' : null);
        if (u.headMat) u.head0 = u.headMat.color.getHex();
        const r = u.radius || 1.35, hit = mesh(new T.CylinderGeometry(r, r, u.height, 12), M.hit, 0, u.height / 2, 0, p); hit.userData.id = n.id; u.hit = hit;
        u.ring = mesh(new T.RingGeometry(r + 0.15, r + 0.4, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }), 0, 0.03, 0, p); u.ring.rotation.x = -Math.PI / 2; u.ring.castShadow = false; u.ring.visible = false;
        const l = old.get(n.id) || document.createElement('button'); old.delete(n.id); if (!l.dataset.id) { l.type = 'button'; l.dataset.id = n.id; l.onclick = () => on.pick(l.dataset.id); l.append(document.createElement('b'), document.createElement('span')); l.firstChild.textContent = n.id; labels.append(l); }
        l.setAttribute('aria-label', text(n)); u.label = l; parts.set(n.id, u);
      }
      old.forEach(x => x.remove()); if (keepFocus && parts.has(keepFocus)) parts.get(keepFocus).label.focus({ preventScroll: true });
      g.edges.forEach((e, i) => {
        const a = parts.get(e.from).n, b = parts.get(e.to).n, role = roles[i], pts = pipePath(e, a, b, role, routes[i]); if (pts.length < 2) { pipes.push(null); return; }
        const c = curve(pts), len = c.getLength(), seg = Math.max(8, Math.min(260, Math.round(len * 7)));
        if (role === 'signal') { mesh(new T.TubeGeometry(c, seg, 0.045, 6), M.cable, 0, 0, 0, plant); pipes.push(null); return; }
        const r = role === 'relief' ? 0.24 : 0.32, shell = mesh(new T.TubeGeometry(c, seg, r, 14), M.pipe, 0, 0, 0, plant); shell.renderOrder = 2; shell.castShadow = true;
        const map = flowTexture.clone(); map.needsUpdate = true; map.repeat.set(Math.max(1, Math.round(len / 1.5)), 1); const mat = std(COLOUR[role] || COLOUR.feed, 0, 0.3, { map, emissiveMap: map, emissive: COLOUR[role] || COLOUR.feed, emissiveIntensity: 0.45, envMapIntensity: 0.25 }), fluid = mesh(new T.TubeGeometry(c, seg, r - 0.05, 14), mat, 0, 0, 0, plant); fluid.castShadow = false;
        for (const t of [0, 1]) { const f = cyl(r + 0.12, r + 0.12, 0.12, M.steel, 0, 0, 0, plant, 20); f.position.copy(c.getPointAt(t)); f.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), c.getTangentAt(t).normalize()); }
        for (let d = 3; d < len - 2 && role !== 'relief'; d += 5) { const q = c.getPointAt(d / len); if (Math.abs(q.y - LINE) < 0.05) { const s = new T.Group(); s.position.set(q.x, 0, q.z); plant.add(s); cyl(0.06, 0.06, LINE - 0.2, M.dark, 0, (LINE - 0.2) / 2, 0, s, 10); cube(0.5, 0.1, 0.5, M.concrete, 0, 0.05, 0, s); cube(0.5, 0.08, 0.5, M.dark, 0, LINE - 0.27, 0, s); } }
        pipes.push({ e, i, role, mat, map, fluid, from: origin(e.from, new Set()), speed: 0 });
      });
      select(selected); wake();
    }

    /* ---- one frame of data from the simulation ---- */
    const A = () => new T.Color(COLOUR.feed), mix = (c, C, tint) => { c.set(COLOUR.product).lerp(A(), Math.min(1, Math.max(0, C))); if (tint > 0) c.lerp(new T.Color(0xFF2A10), tint); return c; };
    function update(sim, text, playing) {
      now = sim; running = playing;
      for (const u of parts.values()) {
        const n = u.n, v = sim.ves[n.id], broken = !!sim.fault[n.id], acted = !!sim.tripped[n.id]; u.broken = broken; u.acted = acted;
        if (u.headMat) { u.headMat.color.set(broken ? 0xFF1428 : u.head0); u.headMat.emissive.set(broken ? 0xFF0018 : 0); }
        if (v) {
          const h = Math.max(0.02, TALL * Math.min(100, v.level) / 100); u.liquid.scale.y = h; u.liquid.position.y = LOW + h / 2; u.top.position.y = LOW + h; u.liquid.visible = u.top.visible = v.level > 0.5; u.h = h;
          const near = Math.min(1, Math.max(0, (v.temp / n.v.tmax - 0.85) / 0.3)); mix(u.liquidMat.color, v.C, near * 0.8); u.topMat.color.copy(u.liquidMat.color).lerp(new T.Color(0xffffff), 0.22); u.liquidMat.emissive.set(0xFF2A00); u.liquidMat.emissiveIntensity = near * 0.35;
          u.over = v.temp > n.v.tmax || v.pressure > n.v.pmax || v.level >= Sim.FULL; u.boil = near > 0 ? near : 0; u.shell.material.color.set(u.over ? 0xFF3040 : 0xDDF1FA); u.shell.material.opacity = u.over ? 0.34 : 0.14;
          if (u.jacketMat) { const live = g.edges.some((e, i) => e.to === n.id && pipes[i] && ['cooling', 'heating'].includes(pipes[i].role) && (sim.flow[i] > 0.05 || sim.t === 0)); u.jacketMat.opacity = live ? 0.55 : 0.07; }
        }
        if (u.flame) u.flame.visible = g.edges.some(e => e.to === n.id && parts.get(e.from).n.kind === 'relief' && g.edges.some(x => x.to === e.from && sim.ves[x.from] && sim.ves[x.from].relief));
        if (u.puffs) u.steam = g.edges.some((e, i) => e.from === n.id && sim.flow[i] > 0.05);
        if (u.pointer) { const e = g.edges.find(x => x.to === n.id), w = e && sim.ves[e.from], o = e && parts.get(e.from).n; const f = w ? (n.v.param === 'level' ? w.level / 100 : n.v.param === 'pressure' ? w.pressure / (o.v.pmax * 1.3) : w.temp / (o.v.tmax * 1.3)) : 0.5; u.pointer.rotation.z = 2.2 - 4.4 * Math.min(1, Math.max(0, f)); }
        const t = text(n); u.label.lastChild.textContent = t.value; u.label.className = [t.bad && 'bad', acted && 'acted', broken && 'broken', chosen === n.id && 'sel'].filter(Boolean).join(' ');
        if (u.fan) u.turn = !broken && !sim.stopPump[n.id] && g.edges.some((e, i) => e.to === n.id && sim.flow[i] > 0.05);
      }
      for (const p of pipes) {
        if (!p) continue; let q = sim.flow[p.i] || 0; if (p.role === 'relief') { const id = Sim.type(parts.get(p.e.from).n) === 'vessel' ? p.e.from : (g.edges.find(x => x.to === p.e.from) || {}).from; q = id && sim.ves[id] && sim.ves[id].relief ? 25 : 0; }
        p.speed = q; p.fluid.visible = q > 0.05 || (sim.t === 0 && p.role !== 'relief');
        if (p.role === 'process') { const o = p.from, v = o && sim.ves[o.id]; if (o && o.kind === 'cool') p.mat.color.set(COLOUR.cooling); else if (o && o.kind === 'hot') p.mat.color.set(COLOUR.heating); else mix(p.mat.color, v ? v.C : 1, v ? Math.min(0.8, Math.max(0, (v.temp / o.v.tmax - 0.85) / 0.3)) : 0); }
      }
      for (const p of pipes) if (p) p.mat.emissive.copy(p.mat.color);
      wake();
    }
    function select(id) { chosen = id; for (const u of parts.values()) { u.ring.visible = u.n.id === id; u.label.classList.toggle('sel', u.n.id === id); } wake(); }

    /* ---- camera ---- */
    const eye = { a: 0.42, b: 0.98, r: 50 }, aim = new T.Vector3(0, 1.5, 0);
    function aimCamera() { cam.position.set(aim.x + eye.r * Math.sin(eye.b) * Math.sin(eye.a), aim.y + eye.r * Math.cos(eye.b), aim.z + eye.r * Math.sin(eye.b) * Math.cos(eye.a)); cam.lookAt(aim); cam.updateMatrixWorld(); }
    function fit() {
      eye.a = 0.42; eye.b = 0.98; if (!g || !g.nodes.length) { aim.set(0, 0, 0); eye.r = 48; return wake(); }
      const xs = g.nodes.map(n => pos(n)[0]), zs = g.nodes.map(n => pos(n)[1]); aim.set((Math.min(...xs) + Math.max(...xs)) / 2, 2.4, (Math.min(...zs) + Math.max(...zs)) / 2);
      const pts = []; for (const u of parts.values()) for (const y of [0, u.height + 0.6]) for (const s of [-1.6, 1.6]) pts.push(new T.Vector3(u.p.position.x + s, y, u.p.position.z));
      for (eye.r = 16; eye.r < 110; eye.r *= 1.04) { aimCamera(); if (pts.every(v => { const q = v.clone().project(cam); return Math.abs(q.x) < 0.93 && q.y < 0.9 && q.y > -0.88; })) break; } wake();
    }
    const zoom = k => { eye.r = Math.min(120, Math.max(9, eye.r * k)); wake(); };
    const ray = new T.Raycaster(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0), ndc = e => { const r = gl.domElement.getBoundingClientRect(); return new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
    const hitAt = e => { ray.setFromCamera(ndc(e), cam); const x = ray.intersectObjects([...parts.values()].map(u => u.hit), false)[0]; return x ? x.object.userData.id : null; };
    const boardAt = e => { ray.setFromCamera(ndc(e), cam); const v = ray.ray.intersectPlane(flat, new T.Vector3()); return v ? { x: v.x / S + 550, y: v.z / S + 330 } : null; };
    M.hit.visible = true; M.hit.colorWrite = false; M.hit.depthWrite = false; M.hit.transparent = true; M.hit.opacity = 0;
    gl.domElement.addEventListener('pointerdown', e => {
      if (e.button > 0) return; const id = hitAt(e), x0 = e.clientX, y0 = e.clientY, a = eye.a, b = eye.b, p0 = boardAt(e), n = id && parts.get(id).n, nx = n && n.x, ny = n && n.y; let go = false;
      const move = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!go && Math.hypot(dx, dy) < 5) return; go = true; if (n && p0) { const p = boardAt(ev); if (p) on.move(id, nx + p.x - p0.x, ny + p.y - p0.y); } else { eye.a = a - dx * 0.006; eye.b = Math.min(1.5, Math.max(0.12, b - dy * 0.005)); wake(); } };
      const up = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (go && n) on.drop(); else if (!go && ev.type === 'pointerup') on.pick(id); };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    gl.domElement.addEventListener('pointermove', e => { if (!e.buttons) gl.domElement.style.cursor = hitAt(e) ? 'pointer' : 'grab'; });
    gl.domElement.addEventListener('wheel', e => { if (!e.ctrlKey && !document.fullscreenElement) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.91); }, { passive: false });

    /* ---- drawing. It runs only while something moves. ---- */
    function wake() { dirty = true; if (!frame) frame = requestAnimationFrame(draw); }
    function draw(ms) {
      frame = 0; if (!box.isConnected || box.hidden) return; const dt = Math.min(0.05, (ms - lastTime) / 1000) || 0; lastTime = ms;
      const w = box.clientWidth, h = box.clientHeight, size = gl.getSize(new T.Vector2()); if (w && h && (size.x !== w || size.y !== h)) { gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      const time = ms / 1000; let alive = running && !still;
      if (alive) for (const p of pipes) if (p && p.fluid.visible && p.speed) p.map.offset.x -= dt * Math.min(2.6, 0.35 + p.speed * 0.07);
      for (const u of parts.values()) {
        if (u.stir && alive) u.stir.rotation.y += dt * 3; if (u.fan && u.turn && alive) u.fan.rotation.x += dt * 14;
        const blink = still ? 1 : 0.5 + 0.5 * Math.sin(time * 7); if (u.headMat) u.headMat.emissiveIntensity = u.broken ? 0.25 + 0.6 * blink : 0; if (u.lampMat) u.lampMat.emissiveIntensity = u.acted ? 1 + 2.5 * blink : 0.05; if ((u.broken || u.acted || u.over) && !still) alive = true;
        if (u.over) u.shell.material.opacity = 0.24 + 0.2 * blink;
        if (u.bubbles) { u.bubbles.visible = u.boil > 0 && u.h > 0.3; if (u.bubbles.visible) { const at = u.bubbles.geometry.attributes.position; u.seeds.forEach(([r, a, k], i) => { const f = (k + (running && !still ? time * 0.55 : 0)) % 1; at.setXYZ(i, Math.cos(a) * r, LOW + f * u.h, Math.sin(a) * r); }); at.needsUpdate = true; u.bubbles.geometry.setDrawRange(0, Math.ceil(50 * u.boil)); } }
        if (u.flame && u.flame.visible) { const f = still ? 1 : 0.88 + 0.16 * Math.sin(time * 19) + 0.08 * Math.sin(time * 31); u.flame.scale.set(1, f, 1); u.flame.rotation.y = time; u.light.intensity = 90 * f; if (!still) alive = true; }
        if (u.puffs) for (const m of u.puffs) { const f = (m.userData.k + time * 0.18) % 1; m.visible = !!u.steam && !still; m.position.set(m.userData.x + f * 0.9, m.userData.y + f * 2.8, f * -0.4); m.scale.setScalar(0.5 + f * 1.4); m.material.opacity = 0.42 * Math.sin(Math.PI * f); }
      }
      aimCamera(); gl.render(scene, cam);
      /* Labels sit above their part. A label that would cover another moves up until it is clear. */
      const v = new T.Vector3(), spots = [], done = [];
      for (const u of parts.values()) { v.set(u.p.position.x, u.height, u.p.position.z).project(cam); const vis = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.05; u.label.style.visibility = vis ? '' : 'hidden'; if (vis) spots.push({ u, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, w: u.label.offsetWidth, h: u.label.offsetHeight }); }
      for (const s of spots.sort((a, b) => b.y - a.y)) {
        s.x = Math.min(w - s.w / 2 - 3, Math.max(s.w / 2 + 3, s.x));
        for (let i = 0; i < 12; i++) { const hit = done.find(d => Math.abs(d.x - s.x) < (d.w + s.w) / 2 + 3 && s.y > d.y - d.h - 3 && s.y - s.h < d.y + 3); if (!hit) break; s.y = hit.y - hit.h - 4; }
        s.y = Math.max(s.h + 3, s.y); done.push(s); s.u.label.style.transform = `translate(-50%,-100%) translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`;
      }
      dirty = false; if (alive) wake();
    }
    let shape = 0; new ResizeObserver(() => { const k = box.clientWidth / (box.clientHeight || 1); if (!k) return; if (shape && Math.abs(k / shape - 1) > 0.12) { cam.aspect = k; cam.updateProjectionMatrix(); fit(); } shape = k; wake(); }).observe(box);
    return { set, update, select, fit, zoom, turn: d => { eye.a += d; wake(); }, boardAt, wake, hitAt };
  }
  window.Plant3D = { load, create, COLOUR };
})();
