(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const M = window.DockModels;
  if (!M || !window.THREE) {
    document.body.insertAdjacentHTML('beforeend',
      '<p style="position:fixed;left:20px;top:20px;color:#fff;font:14px sans-serif">Something did not load: ' +
      (!window.THREE ? 'three.js (check your internet connection). ' : '') +
      (!M ? 'models.js (it must sit next to index.html).' : '') + '</p>');
    return;
  }
  const params = new URLSearchParams(location.search);
  const isFile = location.protocol === 'file:';
  const DRAFT_KEY = 'dockWalkthroughDraft.v1';
  const D2R = Math.PI / 180;

  /* ---------- default layout (used when layout.js is empty) ---------- */

  // Each "room" is a photo wrapped onto a simple box (back wall, side walls, floor, ceiling),
  // so the single wide-angle photo reads as a space you can step into.
  // rect = the back wall's outline in the photo, as fractions of its width and height: [left, top, right, bottom].
  const ROOM_DEFS = [
    { id: 'dock-room', label: 'Dock room (photo)', tint: '#7d3a30', imgW: 1024, imgH: 768 },
    { id: 'studio-room', label: 'Studio room (photo)', tint: '#5d6068', imgW: 1600, imgH: 1200 }
  ];

  const DEFAULT = {
    items: {
      gaffney: { x: -1.9, y: 0, z: -3.55, s: 0.8, ry: 0, v: true },
      drozd: { x: 0, y: 0, z: -1.6, s: 0.65, ry: 0, v: true },
      stolen: { x: 0.15, y: 0, z: -3.45, s: 0.7, ry: 0, v: true },
      sg: { x: 2.0, y: 0, z: -3.55, s: 0.65, ry: 0, v: true },
      photo: { x: -2.4, y: 0, z: -1.6, s: 0.75, ry: 1.571, v: true },
      sucari: { x: -1.2, y: 0, z: -0.4, s: 0.8, ry: 0, v: true },
      lamp: { x: 1.2, y: 0, z: -0.8, s: 0.75, ry: 0, v: true },
      shelf: { x: 2.4, y: 0, z: -1.6, s: 0.75, ry: -1.571, v: true },
      reception: { x: 17, y: 0, z: -1.8, s: 1, ry: 0, v: true },
      figure: { x: 0.2, y: 0, z: -0.3, s: 1, ry: 0, v: true },
      'dock-room': { x: 0, y: 0, z: -4, s: 1, ry: 0, v: true, image: 'photos/dock-back.jpg', wm: 5.6, hfov: 90, rect: [0.305, 0.368, 0.674, 0.648] },
      'studio-room': { x: 17, y: 0, z: -4, s: 1, ry: 0, v: true, image: 'photos/studio-back.jpg', wm: 7.2, hfov: 90, rect: [0.327, 0.371, 0.678, 0.621] }
    },
    viewpoints: [
      { name: 'The dock, from the street', pos: [0.163, 1.689, 3.585], yaw: 0, pitch: 0 },
      { name: 'The dock, from the left', pos: [-2.1, 1.6, 2.6], yaw: -0.45, pitch: 0 },
      { name: 'The studio', pos: [16.949, 1.858, 6.249], yaw: 0, pitch: 0 }
    ],
    light: { sunAz: 30, shadow: 0.5, cards: true }
  };

  const BOUNDS = { x0: -9, x1: 28, z0: -7, z1: 11 };

  /* ---------- layout sources ---------- */

  function readDraft() {
    try { const t = localStorage.getItem(DRAFT_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  }
  const published = (window.DOCK_LAYOUT && typeof window.DOCK_LAYOUT === 'object') ? window.DOCK_LAYOUT : null;

  // The page always opens in view mode. Dev mode needs the access word (see requestDev).
  let devMode = false;
  let usingDraft = false;
  const source = published;
  document.body.className = 'view';

  function stateFor(id, src) {
    return Object.assign({}, DEFAULT.items[id], (src && src.items && src.items[id]) || {});
  }
  function viewpointsFor(src) {
    return (src && src.viewpoints && src.viewpoints.length === 3) ? src.viewpoints : DEFAULT.viewpoints;
  }
  function lightFor(src) {
    return Object.assign({}, DEFAULT.light, (src && src.light) || {});
  }

  /* ---------- renderer, scene, camera ---------- */

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  $('stage').appendChild(renderer.domElement);
  const canvas = renderer.domElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1d1c1b);

  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.05, 300);
  camera.rotation.order = 'YXZ';
  const cam = { x: 0, y: 1.6, z: 8, yaw: 0, pitch: 0 };

  function applyCamera() {
    camera.position.set(cam.x, cam.y, cam.z);
    camera.rotation.set(cam.pitch, cam.yaw, 0);
  }

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e6, 0.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera;
  sc.left = -16; sc.right = 16; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 60;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.target.position.set(10, 0, 0);
  scene.add(sun);
  scene.add(sun.target);

  const light = lightFor(source);

  function updateLight() {
    const az = light.sunAz * D2R, el = 55 * D2R;
    sun.position.set(
      10 + Math.sin(az) * 12 * Math.cos(el),
      Math.sin(el) * 12,
      Math.cos(az) * 12 * Math.cos(el)
    );
    sun.intensity = 1.1 * light.shadow;
    hemi.intensity = 1.3 - 0.6 * light.shadow;
    items.forEach((it) => { if (it.shadow) it.shadow.material.opacity = 0.55 * light.shadow; });
  }

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ map: M.concreteTex(), roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(80, 80, 0xffffff, 0xffffff);
  grid.position.y = 0.003;
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  grid.visible = false;
  scene.add(grid);

  /* ---------- items: works and photo panels ---------- */

  const items = [];
  const loader = new THREE.TextureLoader();

  function register(it, group, isPanel) {
    it.group = group;
    it.pickables = [];
    group.traverse((o) => {
      if (o.isMesh) {
        if (!isPanel) o.castShadow = !(o.material && o.material.isMeshBasicMaterial) && !o.userData.noShadow;
        it.pickables.push(o);
      }
    });
    if (it.kind === 'room') it.pickables = [];   // rooms are selected from the list, so dragging on a wall just looks around
    scene.add(group);
    items.push(it);
  }

  M.works.forEach((w) => {
    register({ id: w.id, label: w.label, kind: 'work' }, w.build(), false);
  });

  ROOM_DEFS.forEach((p) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ map: M.placeholderTex(p.label, p.tint), side: THREE.DoubleSide })
    );
    g.add(mesh);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.3 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.receiveShadow = true;
    g.add(shadow);
    const it = {
      id: p.id, label: p.label, kind: 'room', mesh: mesh, shadow: shadow, image: null,
      placeholder: mesh.material.map, imgW: p.imgW, imgH: p.imgH,
      room: { wm: 5.6, hfov: 90, rect: [0.3, 0.37, 0.67, 0.65] }
    };
    register(it, g, true);
  });

  function byId(id) { return items.find((i) => i.id === id); }

  /* ---- photo room geometry: the photo is projected onto a box seen from the camera that took it ---- */

  function roomParams(it) {
    const P = it.room, W = it.imgW, H = it.imgH;
    const fpx = (W / 2) / Math.tan(P.hfov * D2R / 2);
    const cx = W / 2, cy = H / 2;
    const x0 = P.rect[0] * W, y0 = P.rect[1] * H, x1 = P.rect[2] * W, y1 = P.rect[3] * H;
    const d = fpx * P.wm / Math.max(1, x1 - x0);
    const k = d / fpx;
    const xl = (x0 - cx) * k, xr = (x1 - cx) * k, yt = (cy - y0) * k, yb = (cy - y1) * k;
    const h0 = -yb;
    const zl = xl < 0 ? fpx * (-xl) / cx : 0.5;
    const zr = xr > 0 ? fpx * xr / (W - cx) : 0.5;
    const zf = fpx * h0 / (H - cy);
    const zc = yt > 0 ? fpx * yt / cy : 0.5;
    const zn = Math.min(d - 0.5, Math.max(zl, zr, zf, zc, 0.4));
    return { fpx: fpx, cx: cx, cy: cy, W: W, H: H, d: d, xl: xl, xr: xr, yt: yt, yb: yb, xc: (xl + xr) / 2, h0: h0, zn: zn };
  }

  function roomGeometry(R) {
    const N = 12, pos = [], uv = [], idx = [];
    function face(fn) {
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        for (let j = 0; j <= N; j++) {
          const q = fn(i / N, j / N);
          pos.push(q[0] - R.xc, q[1] + R.h0, R.d - q[2]);
          uv.push((R.cx + R.fpx * q[0] / q[2]) / R.W, 1 - (R.cy - R.fpx * q[1] / q[2]) / R.H);
        }
      }
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const a = base + i * (N + 1) + j, b = a + 1, c = a + N + 1, e = c + 1;
          idx.push(a, b, c, b, e, c);
        }
      }
    }
    const zs = (t) => R.d + (R.zn - R.d) * t;
    const xs = (s) => R.xl + (R.xr - R.xl) * s;
    const ys = (t) => R.yb + (R.yt - R.yb) * t;
    face((s, t) => [xs(s), ys(t), R.d]);        // back wall
    face((s, t) => [R.xl, ys(t), zs(s)]);       // left wall
    face((s, t) => [R.xr, ys(t), zs(s)]);       // right wall
    face((s, t) => [xs(s), R.yb, zs(t)]);       // floor
    face((s, t) => [xs(s), R.yt, zs(t)]);       // ceiling
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  function rebuildRoom(it) {
    const P = it.room;
    P.rect[0] = Math.min(P.rect[0], P.rect[2] - 0.05);
    P.rect[1] = Math.min(P.rect[1], P.rect[3] - 0.05);
    const R = roomParams(it);
    it.R = R;
    it.mesh.geometry.dispose();
    it.mesh.geometry = roomGeometry(R);
    it.shadow.geometry.dispose();
    it.shadow.geometry = new THREE.PlaneGeometry(R.xr - R.xl, Math.max(0.5, R.d - R.zn));
    it.shadow.position.set(0, 0.004, (R.d - R.zn) / 2);
    it.walk = { x0: R.xl - R.xc + 0.3, x1: R.xr - R.xc - 0.3, z0: 0.5, z1: R.d };
    it.camLocal = { x: -R.xc, y: R.h0, z: R.d };
  }

  const localPreview = {};   // 'photos/name.jpg' -> blob URL, for images chosen this session

  function setRoomImage(it, src) {
    if (!src) return;
    loader.load(src, (t) => {
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 8;
      it.mesh.material.map = t;
      it.mesh.material.needsUpdate = true;
      if (t.image && t.image.width && (t.image.width !== it.imgW || t.image.height !== it.imgH)) {
        it.imgW = t.image.width; it.imgH = t.image.height;
        rebuildRoom(it);
      }
      if (selected === it) syncSelectedUI();
    }, undefined, () => { console.warn('Could not load', src); });
  }

  function applyItem(it, st, loadImages) {
    it.group.position.set(st.x, st.y, st.z);
    it.group.scale.setScalar(st.s);
    it.group.rotation.set(0, st.ry, 0);
    it.group.visible = !!st.v;
    if (it.kind === 'room') {
      it.room = { wm: st.wm, hfov: st.hfov, rect: st.rect.slice() };
      rebuildRoom(it);
      if (loadImages) {
        if (st.image && !isFile) setRoomImage(it, st.image);
        it.image = st.image || null;
      }
    }
  }

  function applyLayout(src, loadImages) {
    items.forEach((it) => applyItem(it, stateFor(it.id, src), loadImages));
    const lt = lightFor(src);
    light.sunAz = lt.sunAz; light.shadow = lt.shadow; light.cards = lt.cards;
    updateLight(); applyCards();
    vps = JSON.parse(JSON.stringify(viewpointsFor(src)));
  }

  function round(n) { return Math.round(n * 1000) / 1000; }

  function currentLayout() {
    const out = { version: 1, items: {}, viewpoints: vps, light: { sunAz: light.sunAz, shadow: light.shadow, cards: light.cards } };
    items.forEach((it) => {
      const g = it.group;
      const st = { x: round(g.position.x), y: round(g.position.y), z: round(g.position.z), s: round(g.scale.x), ry: round(g.rotation.y), v: g.visible };
      if (it.kind === 'room') { st.image = it.image || null; st.wm = round(it.room.wm); st.hfov = round(it.room.hfov); st.rect = it.room.rect.map(round); }
      out.items[it.id] = st;
    });
    return out;
  }

  function applyCards() {
    items.forEach((it) => it.group.traverse((o) => { if (o.userData && o.userData.isPlacard) o.visible = !!light.cards; }));
  }

  let vps = JSON.parse(JSON.stringify(viewpointsFor(source)));
  applyLayout(source, true);

  /* ---------- autosave (dev mode only) ---------- */

  let saveTimer = null;

  function saveDraft() {
    if (!devMode) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(currentLayout()));
      $('draftNote').textContent = 'Draft autosaved in this browser.';
    } catch (e) {
      $('draftNote').textContent = 'Could not autosave (browser storage blocked). Use Save layout.';
    }
  }

  function scheduleSave() {
    if (!devMode) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveDraft(); if (!drag) commitHistory(); }, 450);
  }

  /* ---------- undo / redo (dev mode) ---------- */

  const undoStack = [];
  const redoStack = [];
  let lastSnap = null;

  function snap() { return JSON.stringify(currentLayout()); }

  function updateHistoryButtons() {
    $('undoBtn').disabled = !undoStack.length;
    $('redoBtn').disabled = !redoStack.length;
  }

  function histInit() { lastSnap = snap(); undoStack.length = 0; redoStack.length = 0; updateHistoryButtons(); }

  // merge = true folds the change into the last step (used when an image finishes loading)
  function commitHistory(merge) {
    if (!devMode || lastSnap === null) return;
    const now = snap();
    if (now === lastSnap) return;
    if (!merge) {
      undoStack.push(lastSnap);
      if (undoStack.length > 100) undoStack.shift();
      redoStack.length = 0;
    }
    lastSnap = now;
    updateHistoryButtons();
  }

  function restoreSnapshot(text) {
    const d = JSON.parse(text);
    items.forEach((it) => {
      const st = stateFor(it.id, d);
      applyItem(it, st, false);
      if (it.kind === 'room') {
        const img = st.image || null;
        if (img !== it.image) {
          if (!img) { it.mesh.material.map = it.placeholder; it.mesh.material.needsUpdate = true; }
          else setRoomImage(it, localPreview[img] || img);
          it.image = img;
        }
      }
    });
    const lt = lightFor(d);
    light.sunAz = lt.sunAz; light.shadow = lt.shadow; light.cards = lt.cards;
    updateLight(); applyCards();
    vps = JSON.parse(JSON.stringify(viewpointsFor(d)));
    syncChecks(); syncLightUI(); syncSelectedUI();
    lastSnap = text;
    saveDraft();
    updateHistoryButtons();
  }

  function undo() {
    clearTimeout(saveTimer);
    commitHistory();
    if (!undoStack.length) return;
    redoStack.push(lastSnap);
    restoreSnapshot(undoStack.pop());
    showName('Undo');
  }

  function redo() {
    clearTimeout(saveTimer);
    commitHistory();
    if (!redoStack.length) return;
    undoStack.push(lastSnap);
    restoreSnapshot(redoStack.pop());
    showName('Redo');
  }

  /* ---------- camera movement and viewpoints ---------- */

  const keys = {};
  let tween = null;

  function goTo(i, instant) {
    const v = vps[i];
    if (!v) return;
    const to = { x: v.pos[0], y: v.pos[1], z: v.pos[2], yaw: v.yaw, pitch: v.pitch };
    if (instant) { Object.assign(cam, to); applyCamera(); }
    else {
      let dy = to.yaw - cam.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      tween = { t0: performance.now(), dur: 1100, from: Object.assign({}, cam), to: to, dyaw: dy };
    }
    showName(v.name);
  }

  let nameTimer = null;
  function showName(text) {
    const el = $('vpName');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(nameTimer);
    nameTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function setViewpoint(i) {
    vps[i] = { name: vps[i].name, pos: [round(cam.x), round(cam.y), round(cam.z)], yaw: round(cam.yaw), pitch: round(cam.pitch) };
    scheduleSave();
    showName('View ' + (i + 1) + ' set');
  }

  // You can walk anywhere inside the photo rooms; with no room showing, anywhere within BOUNDS.
  function walkable(x, z) {
    const rooms = items.filter((i) => i.kind === 'room' && i.group.visible && i.walk);
    if (!rooms.length) return x >= BOUNDS.x0 && x <= BOUNDS.x1 && z >= BOUNDS.z0 && z <= BOUNDS.z1;
    return rooms.some((r) => {
      const g = r.group, s = g.scale.x, dx = x - g.position.x, dz = z - g.position.z;
      const c = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y);
      const lx = (dx * c - dz * sn) / s, lz = (dx * sn + dz * c) / s;
      return lx >= r.walk.x0 && lx <= r.walk.x1 && lz >= r.walk.z0 && lz <= r.walk.z1;
    });
  }

  function stepCamera(dt) {
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      cam.x = tween.from.x + (tween.to.x - tween.from.x) * e;
      cam.y = tween.from.y + (tween.to.y - tween.from.y) * e;
      cam.z = tween.from.z + (tween.to.z - tween.from.z) * e;
      cam.yaw = tween.from.yaw + tween.dyaw * e;
      cam.pitch = tween.from.pitch + (tween.to.pitch - tween.from.pitch) * e;
      if (k >= 1) tween = null;
    }
    let f = 0, r = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD) r += 1;
    if (keys.KeyA) r -= 1;
    if (keys.ArrowRight) cam.yaw -= 1.6 * dt;
    if (keys.ArrowLeft) cam.yaw += 1.6 * dt;
    if (f || r) {
      tween = null;
      const sp = (keys.ShiftLeft || keys.ShiftRight ? 4.5 : 2.0) * dt;
      const nx = cam.x + (-Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * r) * sp;
      const nz = cam.z + (-Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * r) * sp;
      if (!walkable(cam.x, cam.z) || walkable(nx, nz)) { cam.x = nx; cam.z = nz; }
      else if (walkable(nx, cam.z)) cam.x = nx;
      else if (walkable(cam.x, nz)) cam.z = nz;
    }
    applyCamera();
  }

  /* ---------- selection and dev panel ---------- */

  let selected = null;
  const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0xffd400);
  selBox.visible = false;
  scene.add(selBox);

  function setOut(id, v, d) { $(id).textContent = Number(v).toFixed(d); }

  function syncSelectedUI() {
    const it = selected;
    items.forEach((x) => x.row && x.row.classList.toggle('selected', x === it));
    $('selName').textContent = it ? it.label.split(':')[0] : 'none';
    $('panelFile').disabled = !(it && it.kind === 'room');
    $('panelHint').textContent = it && it.kind === 'room'
      ? (it.image ? 'Photo: ' + it.image + '. Make sure that file is in the photos folder.' : 'No photo yet. After choosing one, put a copy in the photos folder with the same name, then save the layout.')
      : 'Select a room first. After choosing a photo, put a copy of the file in the photos folder with the same name, then save the layout.';
    $('roomSec').hidden = !(it && it.kind === 'room');
    if (it && it.kind === 'room') syncRoomUI(it);
    if (it) {
      $('sScale').value = it.group.scale.x;
      $('sRot').value = Math.round(it.group.rotation.y / D2R);
      $('sHeight').value = it.group.position.y;
      setOut('oScale', it.group.scale.x, 2);
      setOut('oRot', it.group.rotation.y / D2R, 0);
      setOut('oHeight', it.group.position.y, 2);
    }
  }

  function select(it) { selected = it; syncSelectedUI(); }

  function buildList(listId, kind) {
    const ul = $(listId);
    items.filter((i) => i.kind === kind).forEach((it) => {
      const li = document.createElement('li');
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = it.group.visible;
      cb.addEventListener('click', (e) => e.stopPropagation());
      cb.addEventListener('change', () => {
        it.group.visible = cb.checked;
        if (!cb.checked && selected === it) select(null);
        scheduleSave();
      });
      const sp = document.createElement('span');
      sp.textContent = it.label;
      li.appendChild(cb); li.appendChild(sp);
      li.addEventListener('click', () => { if (it.group.visible) select(it); });
      it.cb = cb; it.row = li;
      ul.appendChild(li);
    });
  }
  buildList('panels', 'room');
  buildList('works', 'work');

  function syncChecks() { items.forEach((it) => { if (it.cb) it.cb.checked = it.group.visible; }); }

  $('sScale').addEventListener('input', (e) => {
    if (!selected) return;
    selected.group.scale.setScalar(parseFloat(e.target.value));
    setOut('oScale', e.target.value, 2); scheduleSave();
  });
  $('sRot').addEventListener('input', (e) => {
    if (!selected) return;
    selected.group.rotation.y = parseFloat(e.target.value) * D2R;
    setOut('oRot', e.target.value, 0); scheduleSave();
  });
  $('sHeight').addEventListener('input', (e) => {
    if (!selected) return;
    selected.group.position.y = parseFloat(e.target.value);
    setOut('oHeight', e.target.value, 2); scheduleSave();
  });
  document.querySelectorAll('#panel input[type=range]').forEach((r) => {
    r.addEventListener('change', () => r.blur());
  });

  $('resetItem').addEventListener('click', () => {
    if (!selected) return;
    applyItem(selected, stateFor(selected.id, published), true);
    syncSelectedUI(); syncChecks(); scheduleSave();
  });
  $('resetAll').addEventListener('click', () => {
    applyLayout(published, true);
    syncChecks(); syncLightUI(); syncSelectedUI(); scheduleSave();
  });
  $('focus').addEventListener('click', () => {
    if (!selected) return;
    const g = selected.group;
    const ry = g.rotation.y;
    if (selected.kind === 'room' && selected.camLocal) {
      // go to where the photo was taken
      const c = selected.camLocal, sc2 = g.scale.x, co = Math.cos(ry), si = Math.sin(ry);
      tween = {
        t0: performance.now(), dur: 900, from: Object.assign({}, cam),
        to: { x: g.position.x + (c.x * co + c.z * si) * sc2, y: c.y * sc2, z: g.position.z + (-c.x * si + c.z * co) * sc2, yaw: ry, pitch: 0 },
        dyaw: Math.atan2(Math.sin(ry - cam.yaw), Math.cos(ry - cam.yaw))
      };
      return;
    }
    const dist = 4.5;
    tween = {
      t0: performance.now(), dur: 900, from: Object.assign({}, cam),
      to: { x: g.position.x + Math.sin(ry) * dist, y: 1.6, z: g.position.z + Math.cos(ry) * dist, yaw: ry, pitch: 0 },
      dyaw: Math.atan2(Math.sin(ry - cam.yaw), Math.cos(ry - cam.yaw))
    };
  });

  $('panelFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f || !selected || selected.kind !== 'room') return;
    const safe = f.name.replace(/[^A-Za-z0-9._-]+/g, '-');
    const url = URL.createObjectURL(f);
    localPreview['photos/' + safe] = url;
    setRoomImage(selected, url);
    selected.image = 'photos/' + safe;
    syncSelectedUI();
    saveDraft();
    commitHistory();
    e.target.value = '';
  });

  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => goTo(parseInt(b.dataset.go, 10))));
  document.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => setViewpoint(parseInt(b.dataset.set, 10))));

  /* ---- room (photo box) sliders ---- */

  const ROOM_CTRL = [
    { id: 'rWm', out: 'oRWm', get: (r) => r.wm, set: (r, v) => { r.wm = v; }, d: 2 },
    { id: 'rFov', out: 'oRFov', get: (r) => r.hfov, set: (r, v) => { r.hfov = v; }, d: 0 },
    { id: 'rL', out: 'oRL', get: (r) => r.rect[0], set: (r, v) => { r.rect[0] = v; }, d: 3 },
    { id: 'rT', out: 'oRT', get: (r) => r.rect[1], set: (r, v) => { r.rect[1] = v; }, d: 3 },
    { id: 'rR', out: 'oRR', get: (r) => r.rect[2], set: (r, v) => { r.rect[2] = v; }, d: 3 },
    { id: 'rB', out: 'oRB', get: (r) => r.rect[3], set: (r, v) => { r.rect[3] = v; }, d: 3 }
  ];

  function syncRoomUI(it) {
    ROOM_CTRL.forEach((c) => { $(c.id).value = c.get(it.room); setOut(c.out, c.get(it.room), c.d); });
  }

  ROOM_CTRL.forEach((c) => {
    $(c.id).addEventListener('input', (e) => {
      if (!selected || selected.kind !== 'room') return;
      c.set(selected.room, parseFloat(e.target.value));
      rebuildRoom(selected);
      setOut(c.out, e.target.value, c.d);
      scheduleSave();
    });
  });

  function syncLightUI() {
    $('sSun').value = light.sunAz; setOut('oSun', light.sunAz, 0);
    $('sShadow').value = light.shadow; setOut('oShadow', light.shadow, 2);
    $('cCards').checked = !!light.cards;
  }
  $('sSun').addEventListener('input', (e) => { light.sunAz = parseFloat(e.target.value); setOut('oSun', light.sunAz, 0); updateLight(); scheduleSave(); });
  $('sShadow').addEventListener('input', (e) => { light.shadow = parseFloat(e.target.value); setOut('oShadow', light.shadow, 2); updateLight(); scheduleSave(); });
  $('cGrid').addEventListener('change', (e) => { grid.visible = e.target.checked; });
  $('cCards').addEventListener('change', (e) => { light.cards = e.target.checked; applyCards(); scheduleSave(); });
  syncLightUI();

  $('export').addEventListener('click', () => {
    const text = '/* Published layout. Replace layout.js in the repo with this file and commit. */\nwindow.DOCK_LAYOUT = ' +
      JSON.stringify(currentLayout(), null, 2) + ';\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
    a.download = 'layout.js';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('discard').addEventListener('click', () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
    location.href = location.pathname + '?dev';
  });
  $('draftNote').textContent = usingDraft ? 'Restored your local draft.' : 'Starting from the published layout.';

  /* ---------- mode switch ---------- */

  function setMode(dev) {
    if (dev && !devMode) {
      const d = readDraft();
      if (d && !usingDraft) { applyLayout(d, true); usingDraft = true; syncChecks(); syncLightUI(); $('draftNote').textContent = 'Restored your local draft.'; }
    }
    const wasDev = devMode;
    devMode = dev;
    document.body.className = dev ? 'dev' : 'view';
    if (dev && !wasDev) histInit();
    if (!dev) { select(null); grid.visible = false; $('cGrid').checked = false; }
    resize();
  }


  /* ---------- access word for dev mode ---------- */
  // A light lock so visitors do not edit by accident. The word is stored only as a hash, but this
  // is client-side code, so it will not stop someone determined. To change the word, open the
  // browser console, run hashWord('your new word'), and paste the result into ACCESS_HASH.
  const ACCESS_HASH = 'u1ifhmwzid';

  function hashWord(str) {
    str = String(str).toLowerCase().trim().replace(/\s+/g, ' ');
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  window.hashWord = hashWord;

  function isUnlocked() { try { return sessionStorage.getItem('dockUnlocked') === '1'; } catch (e) { return false; } }
  function markUnlocked() { try { sessionStorage.setItem('dockUnlocked', '1'); } catch (e) { /* ignore */ } }

  function closeGate() { $('gate').hidden = true; $('gateWord').value = ''; $('gateMsg').textContent = ''; canvas.focus(); }

  function requestDev() {
    if (isUnlocked()) { setMode(true); return; }
    $('gate').hidden = false;
    $('gateMsg').textContent = '';
    setTimeout(() => $('gateWord').focus(), 30);
  }

  $('gateForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (hashWord($('gateWord').value) === ACCESS_HASH) {
      markUnlocked(); closeGate(); setMode(true);
    } else {
      $('gateMsg').textContent = 'That is not the word.';
      $('gateWord').select();
    }
  });
  $('gateCancel').addEventListener('click', closeGate);
  $('editBtn').addEventListener('click', requestDev);
  $('undoBtn').addEventListener('click', undo);
  $('redoBtn').addEventListener('click', redo);
  $('gateWord').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGate(); });

  /* ---------- pointer: look around, or move things in dev mode ---------- */

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  let drag = null;

  function setMouse(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
  }

  function findItem(obj) {
    return items.find((it) => it.pickables.indexOf(obj) !== -1) || null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    quietHint();
    if (e.button !== 0) return;
    let target = null;
    if (devMode) {
      setMouse(e);
      const meshes = [];
      items.forEach((it) => { if (it.group.visible) it.pickables.forEach((m) => meshes.push(m)); });
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length) target = findItem(hits[0].object);
    }
    if (target) {
      select(target);
      const off = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(dragPlane, hit)) off.set(target.group.position.x - hit.x, 0, target.group.position.z - hit.z);
      drag = { type: 'item', item: target, off: off };
    } else {
      if (devMode) select(null);
      drag = { type: 'look', x: e.clientX, y: e.clientY };
      tween = null;
    }
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.type === 'look') {
      cam.yaw -= (e.clientX - drag.x) * 0.0035;
      cam.pitch = Math.max(-1.2, Math.min(1.2, cam.pitch - (e.clientY - drag.y) * 0.0035));
      drag.x = e.clientX; drag.y = e.clientY;
    } else {
      setMouse(e);
      if (raycaster.ray.intersectPlane(dragPlane, hit)) {
        drag.item.group.position.x = hit.x + drag.off.x;
        drag.item.group.position.z = hit.z + drag.off.z;
        scheduleSave();
      }
    }
  });
  function endDrag() {
    const was = drag;
    drag = null;
    canvas.classList.remove('dragging');
    if (was && was.type === 'item') { saveDraft(); commitHistory(); }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    if (!devMode || !selected) return;
    e.preventDefault();
    const s = Math.min(3, Math.max(0.2, selected.group.scale.x * (e.deltaY < 0 ? 1.05 : 1 / 1.05)));
    selected.group.scale.setScalar(s);
    $('sScale').value = s; setOut('oScale', s, 2);
    scheduleSave();
  }, { passive: false });

  /* ---------- keyboard ---------- */

  function quietHint() { setTimeout(() => $('hint').classList.add('hide'), 3000); }
  setTimeout(() => $('hint').classList.add('hide'), 10000);

  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && t.tagName === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox') return;
    if ((e.metaKey || e.ctrlKey) && devMode && (e.code === 'KeyZ' || e.code === 'KeyY')) {
      e.preventDefault();
      if (e.code === 'KeyY' || e.shiftKey) redo(); else undo();
      return;
    }
    if (!e.metaKey && !e.ctrlKey) keys[e.code] = true;
    if (e.code === 'KeyD' && e.shiftKey) { if (devMode) setMode(false); else requestDev(); return; }
    if (e.code === 'KeyF' && !e.shiftKey) {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      return;
    }
    if (e.code === 'Digit1') goTo(0);
    if (e.code === 'Digit2') goTo(1);
    if (e.code === 'Digit3') goTo(2);
    if (e.code.indexOf('Arrow') === 0 && t === document.body) e.preventDefault();
    quietHint();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });

  /* ---------- size, loop ---------- */

  function resize() {
    const w = window.innerWidth - (devMode ? 310 : 0), h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    stepCamera(dt);
    floor.visible = !items.some((i) => i.kind === 'room' && i.group.visible);
    if (devMode && selected && selected.group.visible) {
      selBox.setFromObject(selected.group.userData.bounds || selected.group);
      selBox.visible = true;
    } else selBox.visible = false;
    renderer.render(scene, camera);
  }

  goTo(0, true);
  resize();
  if (params.has('dev')) requestDev();
  syncSelectedUI();
  requestAnimationFrame(loop);
  showName(vps[0].name);
})();