/* Detailed, textured stand-ins for the proposed works. Classic script: defines window.DockModels. */
(function () {
  'use strict';

  /* ---------- helpers ---------- */

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function tex(c, repeat) {
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
  }

  // per-pixel grain; keeps alpha
  function grain(c, amt, seed) {
    const g = c.getContext('2d');
    const id = g.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    const r = rng(seed || 1);
    for (let i = 0; i < d.length; i += 4) {
      const n = (r() - 0.5) * amt;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    g.putImageData(id, 0, 0);
    return c;
  }

  function mat(color, rough, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: rough === undefined ? 0.8 : rough }, extra || {}));
  }

  function box(w, h, d, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    return m;
  }

  function cyl(rt, rb, h, material, x, y, z, seg) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), material);
    m.position.set(x, y, z);
    return m;
  }

  // lettering with per-letter wobble and a few drips, shrunk to fit maxW
  function painted(g, text, cx, cy, size, color, maxW, seed, drips) {
    const r = rng(seed || 3);
    const font = (s) => 'italic bold ' + s + 'px "Arial Black", Impact, sans-serif';
    g.font = font(size);
    let total = 0;
    for (const ch of text) total += g.measureText(ch).width;
    if (total > maxW) { size = size * maxW / total; g.font = font(size); total = maxW; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let x = cx - total / 2;
    for (const ch of text) {
      const w = g.measureText(ch).width;
      g.save();
      g.translate(x + w / 2, cy + (r() - 0.5) * size * 0.07);
      g.rotate((r() - 0.5) * 0.06);
      g.fillStyle = color;
      g.fillText(ch, 0, 0);
      g.restore();
      if (drips && ch !== ' ' && r() < 0.14) {
        g.fillStyle = color;
        g.fillRect(x + w * (0.3 + r() * 0.4), cy + size * 0.38, 2.5, size * (0.12 + r() * 0.3));
      }
      x += w;
    }
  }

  // small upright label card so each stand-in names itself
  function placard(title, lines, x, z) {
    const c = canvas(512, 224);
    const g = c.getContext('2d');
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 512, 224);
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.strokeRect(6, 6, 500, 212);
    g.fillStyle = '#1a1a1a'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = 'bold 36px Helvetica, Arial, sans-serif';
    g.fillText(title, 24, 52);
    g.font = '26px Helvetica, Arial, sans-serif';
    lines.forEach((l, i) => g.fillText(l, 24, 102 + i * 38));
    const grp = new THREE.Group();
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.306),
      new THREE.MeshStandardMaterial({ map: tex(c), roughness: 1 })
    );
    card.position.set(x, 0.5, z);
    card.rotation.x = -0.25;
    grp.add(card);
    grp.add(box(0.025, 0.4, 0.025, mat(0x2a2a2a), x, 0.2, z - 0.03));
    grp.userData.isPlacard = true;
    return grp;
  }

  /* ---------- textures shared with the scene ---------- */

  function concreteTex() {
    const c = canvas(512, 512);
    const g = c.getContext('2d');
    const r = rng(77);
    g.fillStyle = '#8b8a87'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 512, rad = 40 + r() * 120;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() < 0.5;
      gr.addColorStop(0, dark ? 'rgba(40,40,40,0.14)' : 'rgba(255,255,255,0.10)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      let x = r() * 512, y = r() * 512;
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 60; y += (r() - 0.2) * 40; g.lineTo(x, y); }
      g.stroke();
    }
    grain(c, 38, 5);
    return tex(c, [28, 28]);
  }

  function placeholderTex(label, tint) {
    const W = 1024, H = 512;
    const c = canvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = tint; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
    for (let y = 0, row = 0; y < H; y += 32, row++) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      const off = (row % 2) * 60;
      for (let x = -off; x < W; x += 120) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.88)';
    g.fillRect(W / 2 - 330, H / 2 - 56, 660, 112);
    g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 38px Helvetica, Arial, sans-serif';
    g.fillText(label, W / 2, H / 2 - 12);
    g.font = '24px Helvetica, Arial, sans-serif';
    g.fillText('Dev mode: choose an image for this panel', W / 2, H / 2 + 30);
    grain(c, 18, 2);
    return tex(c);
  }

  /* ---------- 1. Stephen Gaffney: hand-painted dock sign ---------- */

  function boardTex() {
    const c = canvas(512, 512);
    const g = c.getContext('2d');
    const r = rng(14);
    g.fillStyle = '#b3261e'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,5,5,0.08)' : 'rgba(255,170,150,0.06)';
      g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 30 + r() * 150);
    }
    g.fillStyle = 'rgba(40,5,5,0.55)';
    for (let x = 128; x < 512; x += 128) g.fillRect(x - 1, 0, 3, 512);
    for (let i = 0; i < 24; i++) {
      const x = r() * 512, y = r() * 512, rad = 10 + r() * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(230,200,170,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    grain(c, 22, 9);
    return tex(c);
  }

  function signPlateTex(lines) {
    const W = 1024, H = 512;
    const c = canvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = '#efeadb'; g.fillRect(0, 0, W, H);
    const r = rng(33);
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, rad = 20 + r() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(120,90,50,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.strokeStyle = '#b3261e'; g.lineWidth = 12;
    g.strokeRect(26, 26, W - 52, H - 52);
    g.lineWidth = 4; g.strokeRect(46, 46, W - 92, H - 92);
    lines.forEach((l, i) => painted(g, l.text, W / 2, l.y, l.size, '#b3261e', W - 150, 40 + i, true));
    grain(c, 16, 6);
    return tex(c);
  }

  function buildGaffney() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const bt = boardTex();
    const boardMat = new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 0.6, roughness: 0.85 });
    solid.add(box(1.9, 1.5, 0.05, boardMat, 0, 0.9, 0));
    const trim = mat(0x7d1812, 0.85);
    solid.add(box(1.96, 0.05, 0.07, trim, 0, 1.675, 0));
    solid.add(box(1.96, 0.05, 0.07, trim, 0, 0.125, 0));
    const foot = mat(0x333333, 0.6);
    solid.add(box(0.1, 0.16, 0.4, foot, -0.7, 0.08, 0.1));
    solid.add(box(0.1, 0.16, 0.4, foot, 0.7, 0.08, 0.1));
    const plateTex = signPlateTex([
      { text: 'LOADING DOCK', y: 170, size: 130 },
      { text: 'DELIVERIES IN REAR', y: 290, size: 70 },
      { text: 'KEEP CLEAR 24 HRS · 7 DAYS', y: 385, size: 52 }
    ]);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.85),
      new THREE.MeshStandardMaterial({ map: plateTex, bumpMap: plateTex, bumpScale: 0.4, roughness: 0.75 })
    );
    plate.position.set(0, 1.08, 0.028);
    solid.add(plate);
    const small = canvas(512, 96);
    const sg = small.getContext('2d');
    sg.fillStyle = '#efeadb'; sg.fillRect(0, 0, 512, 96);
    sg.strokeStyle = '#b3261e'; sg.lineWidth = 6; sg.strokeRect(6, 6, 500, 84);
    painted(sg, 'FREIGHT ELEVATOR', 256, 50, 44, '#b3261e', 440, 61, false);
    grain(small, 14, 8);
    const plate2 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.11), new THREE.MeshStandardMaterial({ map: tex(small), roughness: 0.8 }));
    plate2.position.set(0, 0.45, 0.028);
    solid.add(plate2);
    const screw = mat(0x888888, 0.4, { metalness: 0.6 });
    [[-0.82, 1.45], [0.82, 1.45], [-0.82, 0.7], [0.82, 0.7]].forEach((p) => {
      const s = cyl(0.012, 0.012, 0.01, screw, p[0], p[1], 0.034, 8);
      s.rotation.x = Math.PI / 2;
      solid.add(s);
    });
    solid.add(placard('STEPHEN GAFFNEY', ['Hand-painted dock signage', 'Custom commission'], 0, 0.8));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 2. Luba Drozd: hung steel sheets, floor board, wire ---------- */

  function steelTex(seed) {
    const c = canvas(256, 512);
    const g = c.getContext('2d');
    const r = rng(seed);
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#cdc9c1'); gr.addColorStop(0.55, '#a8a39b'); gr.addColorStop(1, '#85807a');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      g.fillRect(r() * 256, 0, 1 + r() * 2, 512);
    }
    for (let i = 0; i < 34; i++) {
      const x = r() < 0.6 ? r() * 50 : 206 + r() * 50, y = r() * 512, rad = 3 + r() * 12;
      const rg = g.createRadialGradient(x, y, 0, x, y, rad * 1.8);
      rg.addColorStop(0, 'rgba(165,88,40,0.8)'); rg.addColorStop(0.6, 'rgba(150,90,50,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(x - rad * 2, y - rad * 2, rad * 4, rad * 4);
    }
    g.strokeStyle = 'rgba(60,55,50,0.5)'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 508);
    grain(c, 20, seed);
    return tex(c);
  }

  function buildDrozd() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const wireMat = new THREE.LineBasicMaterial({ color: 0x2c2c2c });
    const topY = 3.4;
    [1.85, 1.35, 0.85, 0.3].forEach((b, i) => {
      const h = 1.3, w = 0.75;
      const x = (i - 1.5) * 0.85;
      const t = steelTex(3 + i);
      const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.5, metalness: 0.45, roughness: 0.5 });
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), m);
      const z = i % 2 ? 0.12 : -0.08;
      sheet.position.set(x, b + h / 2, z);
      sheet.rotation.y = (i % 2 ? -1 : 1) * 0.18;
      solid.add(sheet);
      const pts = [];
      [-0.25, 0.25].forEach((dx) => {
        const lx = x + dx * Math.cos(sheet.rotation.y);
        const lz = z - dx * Math.sin(sheet.rotation.y);
        pts.push(new THREE.Vector3(lx, b + h, lz));
        pts.push(new THREE.Vector3(lx, topY, lz));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), mat(0x222222, 0.4, { metalness: 0.7 }));
        ring.position.set(lx, b + h - 0.02, lz);
        solid.add(ring);
      });
      solid.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    });
    const wb = canvas(256, 256);
    const wg = wb.getContext('2d');
    wg.fillStyle = '#e9e8e3'; wg.fillRect(0, 0, 256, 256);
    grain(wb, 14, 4);
    const board = box(1.3, 0.025, 0.85, new THREE.MeshStandardMaterial({ map: tex(wb), roughness: 0.85 }), 0.2, 0.014, 0.75);
    board.rotation.y = -0.2;
    solid.add(board);
    const bar = mat(0x1a1a1a, 0.45, { metalness: 0.4 });
    const b1 = box(0.5, 0.025, 0.05, bar, -0.15, 0.035, 0.72); b1.rotation.y = -0.2; solid.add(b1);
    const b2 = box(0.3, 0.025, 0.05, bar, 0.4, 0.035, 0.62); b2.rotation.y = -0.2; solid.add(b2);
    const plate = box(0.28, 0.018, 0.22, mat(0x55575a, 0.45, { metalness: 0.6 }), 0.75, 0.034, 0.85);
    plate.rotation.y = -0.2; solid.add(plate);
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.2, 2.0, -0.08), new THREE.Vector3(-0.6, 1.9, 0.1),
      new THREE.Vector3(0.0, 1.2, 0.4), new THREE.Vector3(0.1, 0.05, 0.7)
    ]);
    solid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arc.getPoints(40)), wireMat));
    solid.add(placard('LUBA DROZD', ['Site-specific sound', 'Stairwell, staggered heights'], 0.2, 1.7));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 3. sTo Len: gomitaku scrolls ---------- */

  function inkTexture(seed) {
    const c = canvas(512, 1536);
    const g = c.getContext('2d');
    const r = rng(seed);
    g.fillStyle = '#eee6d3'; g.fillRect(0, 0, 512, 1536);
    for (let i = 0; i < 60; i++) {
      const x = r() * 512, y = r() * 1536, rad = 20 + r() * 80;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(150,120,80,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const cols = 4, cw = 512 / cols;
    g.shadowColor = 'rgba(20,18,16,0.6)'; g.shadowBlur = 5;
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw + 8, y = row * 126 + 8;
        const kind = r();
        g.fillStyle = 'rgba(20,18,16,0.85)';
        g.strokeStyle = 'rgba(20,18,16,0.82)';
        if (kind < 0.35) {
          g.fillRect(x + r() * 10, y + r() * 10, cw - 16 - r() * 30, 110 - r() * 50);
        } else if (kind < 0.6) {
          g.beginPath(); g.arc(x + cw / 2, y + 55, 20 + r() * 38, 0, 7); g.fill();
          if (r() < 0.5) {
            g.fillStyle = '#eee6d3';
            g.beginPath(); g.arc(x + cw / 2, y + 55, 10 + r() * 14, 0, 7); g.fill();
          }
        } else if (kind < 0.85) {
          for (let k = 0; k < 6; k++) g.fillRect(x + k * 18 + r() * 4, y + r() * 20, 8 + r() * 4, 90 - r() * 30);
        } else {
          g.lineWidth = 5; g.strokeRect(x + 6, y + 6, cw - 28, 100);
          g.lineWidth = 3; g.strokeRect(x + 22, y + 22, cw - 60, 68);
        }
      }
    }
    g.shadowBlur = 0;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = 'rgba(20,18,16,' + (0.08 + r() * 0.35) + ')';
      g.fillRect(r() * 512, r() * 1536, 2 + r() * 3, 2 + r() * 3);
    }
    grain(c, 18, seed);
    return tex(c);
  }

  function buildStoLen() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const rodMat = mat(0x1c1c1c, 0.5, { metalness: 0.2 });
    const cord = new THREE.LineBasicMaterial({ color: 0x222222 });
    [0, 1, 2].forEach((i) => {
      const x = (i - 1) * 1.05;
      const top = i === 1 ? 2.6 : 2.9;
      const h = top - 0.05;
      const map = inkTexture(11 + i * 7);
      const mt = new THREE.MeshStandardMaterial({ map: map, bumpMap: map, bumpScale: 0.35, side: THREE.DoubleSide, roughness: 1 });
      const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.95, h), mt);
      scroll.position.set(x, top - h / 2, 0);
      solid.add(scroll);
      const t2 = map.clone();
      t2.needsUpdate = true;
      t2.repeat.set(1, 0.35);
      const trail = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.9),
        new THREE.MeshStandardMaterial({ map: t2, side: THREE.DoubleSide, roughness: 1 })
      );
      trail.rotation.x = -Math.PI / 2;
      trail.position.set(x, 0.015, 0.45);
      solid.add(trail);
      const rod = cyl(0.025, 0.025, 1.05, rodMat, x, top + 0.03, 0, 12);
      rod.rotation.z = Math.PI / 2;
      solid.add(rod);
      [-1, 1].forEach((s) => {
        const cap = cyl(0.032, 0.032, 0.03, rodMat, x + s * 0.53, top + 0.03, 0, 12);
        cap.rotation.z = Math.PI / 2;
        solid.add(cap);
        const cp = [new THREE.Vector3(x + s * 0.5, top + 0.03, 0), new THREE.Vector3(x + s * 0.5, top + 0.6, 0)];
        solid.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cp), cord));
      });
    });
    // black thread fringe at the end of the middle trail
    const r = rng(5);
    const pts = [];
    for (let k = 0; k < 70; k++) {
      const fx = (r() - 0.5) * 0.95;
      pts.push(new THREE.Vector3(fx, 0.02, 0.9));
      pts.push(new THREE.Vector3(fx + (r() - 0.5) * 0.08, 0.02, 0.9 + 0.05 + r() * 0.12));
    }
    solid.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x151515 })));
    solid.add(placard('sTo Len', ['Gomitaku, ink on paper', 'Scrolls hung, pooling on floor'], 0, 1.4));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 4. Fernando Sucari: OSB crate ---------- */

  function osbTex(kind) {
    const c = canvas(256, 512);
    const g = c.getContext('2d');
    const r = rng(9);
    g.fillStyle = '#c8a362'; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 520; i++) {
      const tone = 150 + Math.floor(r() * 75);
      g.fillStyle = 'rgba(' + tone + ',' + (tone - 45) + ',' + (tone - 108) + ',0.6)';
      g.save();
      g.translate(r() * 256, r() * 512);
      g.rotate(r() * Math.PI);
      g.fillRect(0, 0, 14 + r() * 36, 5 + r() * 9);
      g.restore();
    }
    g.fillStyle = 'rgba(70,45,20,0.35)';
    g.fillRect(0, 255, 256, 3);
    if (kind === 'front') {
      g.strokeStyle = '#d0312d'; g.fillStyle = '#d0312d'; g.lineWidth = 5;
      g.strokeRect(160, 40, 70, 84);
      [182, 208].forEach((x) => {
        g.beginPath(); g.moveTo(x, 90); g.lineTo(x, 60); g.stroke();
        g.beginPath(); g.moveTo(x - 9, 68); g.lineTo(x, 52); g.lineTo(x + 9, 68); g.closePath(); g.fill();
      });
      g.fillRect(170, 100, 50, 6);
    }
    if (kind === 'front' || kind === 'side') {
      g.fillStyle = 'rgba(30,25,20,0.85)';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 26px "Arial Black", Impact, sans-serif';
      g.fillText(kind === 'front' ? 'THIS SIDE IN' : 'ESTE LADO', 128, 330);
      if (kind === 'side') g.fillText('HACIA ADENTRO', 128, 366);
    }
    grain(c, 24, 4);
    return tex(c);
  }

  function buildSucari() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const mk = (k) => { const t = osbTex(k); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.7, roughness: 0.95 }); };
    const plain = mk('plain'), front = mk('front'), side = mk('side');
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.9, 0.75), [side, plain, plain, plain, front, plain]);
    crate.position.y = 0.97;
    solid.add(crate);
    const raw = mat(0xb48e4e, 0.9);
    [0.03, 0.98, 1.92].forEach((y, i) => solid.add(box(0.79, i === 1 ? 0.04 : 0.06, 0.79, raw, 0, y, 0)));
    [[-0.385, -0.385], [0.385, -0.385], [-0.385, 0.385], [0.385, 0.385]].forEach((p) => {
      solid.add(box(0.045, 1.9, 0.045, raw, p[0], 0.97, p[1]));
    });
    const steel = mat(0x777a7c, 0.4, { metalness: 0.7 });
    const scr = [];
    for (let k = 0; k < 8; k++) {
      [0.2, 1.77].forEach((y) => {
        const s = cyl(0.01, 0.01, 0.008, steel, -0.3 + k * 0.085, y, 0.386, 8);
        s.rotation.x = Math.PI / 2;
        solid.add(s);
      });
    }
    solid.add(placard('FERNANDO SUCARI', ['Este lado hacia adentro', 'OSB shipping crate'], 0, 0.9));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 5. Shakespeare Gordon Studio: paper impression of the roll-up door ---------- */

  function doorTexture() {
    const W = 1536, H = 1152;
    const c = canvas(W, H);
    const g = c.getContext('2d');
    const r = rng(5);
    const k = W / 1024;
    const pts = [];
    pts.push([24 * k, 24 * k], [W - 24 * k, 24 * k]);
    for (let i = 0; i <= 12; i++) pts.push([W - (24 + r() * 46) * k, (24 + 744 * i / 12) * k]);
    for (let i = 16; i >= 0; i--) pts.push([(24 + 976 * i / 16) * k, H - (24 + r() * 80) * k]);
    for (let i = 12; i >= 0; i--) pts.push([(24 + r() * 36) * k, (24 + 744 * i / 12) * k]);
    g.save();
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.clip();
    g.fillStyle = '#ebe5d6'; g.fillRect(0, 0, W, H);
    const slat = 72;
    for (let y = 0; y < H; y += slat) {
      for (let s = 0; s < slat; s += 8) {
        g.fillStyle = (s / 8) % 2 ? 'rgba(90,70,50,0.13)' : 'rgba(255,255,255,0.22)';
        g.fillRect(0, y + s, W, 4);
      }
      g.strokeStyle = 'rgba(110,80,50,0.65)'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, rad = 40 + r() * 140;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(150,95,50,0.3)'); gr.addColorStop(1, 'rgba(150,100,55,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * W, y = r() * H;
      g.fillStyle = 'rgba(90,60,35,0.55)';
      g.beginPath(); g.ellipse(x, y, 10 + r() * 22, 8 + r() * 16, r() * 3, 0, 7); g.fill();
    }
    g.restore();
    grain(c, 16, 3);
    return tex(c);
  }

  function buildShakespeareGordon() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const geo = new THREE.PlaneGeometry(2.4, 1.8, 64, 48);
    const pos = geo.attributes.position;
    const r = rng(12);
    const ph = [r() * 6, r() * 6, r() * 6];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.sin(x * 3.1 + ph[0]) * 0.03 + Math.cos(y * 2.3 + ph[1]) * 0.02 + Math.sin(x * 9 + y * 7 + ph[2]) * 0.006);
    }
    geo.computeVertexNormals();
    const dt = doorTexture();
    const paper = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: dt, bumpMap: dt, bumpScale: 1.2, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1
    }));
    paper.position.set(0, 1.7, 0);
    paper.userData.noShadow = true;
    solid.add(paper);
    const rod = cyl(0.025, 0.025, 2.5, mat(0x3b2f26, 0.7), 0, 2.62, 0, 12);
    rod.rotation.z = Math.PI / 2;
    solid.add(rod);
    const cord = new THREE.LineBasicMaterial({ color: 0x222222 });
    [-1, 1].forEach((s) => {
      solid.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(s * 1.0, 2.62, 0), new THREE.Vector3(s * 1.0, 3.5, 0)]), cord));
    });
    solid.add(placard('SHAKESPEARE GORDON', ['Paper cast of the roll-up door', 'In-building installation'], 0, 0.7));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 6. "Made in America" photograph (text placeholder) ---------- */

  function buildPhoto() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const c = canvas(800, 600);
    const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 800, 600);
    gr.addColorStop(0, '#c9289f'); gr.addColorStop(1, '#8e1a78');
    x.fillStyle = gr; x.fillRect(0, 0, 800, 600);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 78px "Arial Black", Impact, sans-serif';
    x.fillText('MADE IN AMERICA', 400, 260);
    x.font = '48px Helvetica, Arial, sans-serif';
    x.fillText('photo', 400, 350);
    grain(c, 22, 2);
    solid.add(box(1.8, 1.4, 0.05, mat(0x151515, 0.5), 0, 1.1, 0));
    solid.add(box(1.68, 1.28, 0.052, mat(0xf2f0ea, 0.9), 0, 1.1, 0));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.12), new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.55 }));
    pic.position.set(0, 1.1, 0.029);
    solid.add(pic);
    const cap = canvas(512, 64);
    const cg = cap.getContext('2d');
    cg.fillStyle = '#f4f1ea'; cg.fillRect(0, 0, 512, 64);
    cg.fillStyle = '#1a1a1a'; cg.font = '26px Helvetica, Arial, sans-serif'; cg.textAlign = 'left'; cg.textBaseline = 'middle';
    cg.fillText('Made in America (photograph)', 12, 34);
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.075), new THREE.MeshStandardMaterial({ map: tex(cap), roughness: 1 }));
    cp.position.set(0.55, 0.28, 0.03);
    solid.add(cp);
    const foot = mat(0x2a2a2a, 0.6);
    solid.add(box(0.1, 0.4, 0.4, foot, -0.6, 0.2, 0.15));
    solid.add(box(0.1, 0.4, 0.4, foot, 0.6, 0.2, 0.15));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 7. Reception table with flyers, pamphlets, refreshments ---------- */

  function flyerTex(title, sub, bg, seed) {
    const c = canvas(320, 452);
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 320, 452);
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 38px Helvetica, Arial, sans-serif';
    g.fillText(title, 160, 90);
    g.fillRect(40, 130, 240, 150);
    g.fillStyle = bg; g.fillRect(52, 142, 216, 126);
    g.fillStyle = '#1a1a1a'; g.font = '22px Helvetica, Arial, sans-serif';
    sub.forEach((s, i) => g.fillText(s, 160, 330 + i * 32));
    grain(c, 10, seed || 1);
    return tex(c);
  }

  function buildReception() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const wood = mat(0xb08a5a, 0.7);
    [[-0.85, -0.3], [0.85, -0.3], [-0.85, 0.3], [0.85, 0.3]].forEach((p) => {
      solid.add(box(0.05, 0.73, 0.05, wood, p[0], 0.365, p[1]));
    });
    solid.add(box(1.8, 0.04, 0.7, wood, 0, 0.73, 0));
    const cc = canvas(256, 256);
    const cg = cc.getContext('2d');
    cg.fillStyle = '#f1eee6'; cg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 30; i++) { cg.fillStyle = 'rgba(0,0,0,0.035)'; cg.fillRect(i * 9, 0, 4, 256); }
    grain(cc, 10, 7);
    const cloth = new THREE.MeshStandardMaterial({ map: tex(cc), roughness: 1 });
    solid.add(box(1.86, 0.015, 0.76, cloth, 0, 0.757, 0));
    solid.add(box(1.86, 0.34, 0.012, cloth, 0, 0.6, 0.376));
    solid.add(box(0.012, 0.34, 0.76, cloth, -0.93, 0.6, 0));
    solid.add(box(0.012, 0.34, 0.76, cloth, 0.93, 0.6, 0));
    const top = 0.77;
    const flyer = new THREE.MeshStandardMaterial({ map: flyerTex('EXHIBITION', ['Loading dock, 160-168 7th St', 'Gowanus, Brooklyn', 'Opening reception'], '#f3efe6', 2), roughness: 0.9 });
    const side = mat(0xf3efe6, 0.9);
    [[-0.7, 0.1, 0.2], [-0.45, 0.12, -0.15]].forEach((p) => {
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.003, 0.297), [side, side, flyer, side, side, side]);
        m.position.set(p[0] + (i % 2) * 0.004, top + 0.002 + i * 0.003, p[1]);
        m.rotation.y = p[2] + (i % 3) * 0.02;
        solid.add(m);
      }
    });
    const pam = new THREE.MeshStandardMaterial({ map: flyerTex('PAMPHLET', ['Artists, works, map', 'Checklist'], '#e4d9c4', 3), roughness: 0.9 });
    const pside = mat(0xe4d9c4, 0.9);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.21), [pside, pside, pam, pside, pside, pside]);
      m.position.set(-0.15, top + 0.002 + i * 0.004, 0.12);
      m.rotation.y = -0.15;
      solid.add(m);
    }
    const standing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.21, 0.004), [pside, pside, pside, pside, pam, pside]);
    standing.position.set(0.0, top + 0.1, -0.15);
    standing.rotation.x = -0.25;
    solid.add(standing);
    solid.add(box(0.5, 0.02, 0.3, mat(0xb8b8b6, 0.3, { metalness: 0.7 }), 0.5, top + 0.01, 0.1));
    const cup = mat(0xffffff, 0.5);
    for (let i = 0; i < 6; i++) {
      solid.add(cyl(0.032, 0.026, 0.09, cup, 0.34 + (i % 3) * 0.08, top + 0.065, 0.04 + Math.floor(i / 3) * 0.08, 16));
    }
    const bottle = mat(0x1f4d33, 0.25, { metalness: 0.1 });
    [[0.68, -0.18], [0.78, -0.2]].forEach((p) => {
      solid.add(cyl(0.04, 0.04, 0.2, bottle, p[0], top + 0.1, p[1], 16));
      solid.add(cyl(0.014, 0.018, 0.1, bottle, p[0], top + 0.25, p[1], 10));
    });
    solid.add(cyl(0.13, 0.12, 0.015, mat(0xe8e2d6, 0.5), 0.4, top + 0.008, -0.2, 28));
    const snack = mat(0xc9954e, 0.9);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), snack);
      s.position.set(0.4 + Math.cos(a) * 0.06 * (i % 3 + 1) / 2, top + 0.03, -0.2 + Math.sin(a) * 0.06 * (i % 3 + 1) / 2);
      solid.add(s);
    }
    solid.add(placard('RECEPTION', ['Flyers, pamphlets,', 'refreshments (studio)'], 0, 0.75));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 8. Hanging lamp sculpture ---------- */

  function buildLamp() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const r = rng(21);
    const cy = 2.35;
    const bark = canvas(128, 128);
    const bg = bark.getContext('2d');
    bg.fillStyle = '#8a6a4a'; bg.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) { bg.fillStyle = 'rgba(40,25,10,0.25)'; bg.fillRect(r() * 128, 0, 1 + r() * 2, 128); }
    grain(bark, 30, 3);
    const bt = tex(bark, [6, 1]);
    const wood = new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 1, roughness: 0.95 });
    for (let i = 0; i < 6; i++) {
      const pts = [];
      for (let k = 0; k < 6; k++) pts.push(new THREE.Vector3((r() - 0.5) * 0.55, cy + (r() - 0.5) * 0.35, (r() - 0.5) * 0.4));
      solid.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.022, 7), wood));
    }
    const colors = [0xe8742a, 0xf0d23c, 0xa9d23a, 0xd8333a, 0xe8527a, 0xf08a2e, 0xf0d23c, 0xd8333a, 0xe8742a];
    const hose = [0x4a8a4a, 0xd9b84a, 0x222222, 0xe0873a, 0xb34a4a];
    colors.forEach((col, i) => {
      const a = (i / colors.length) * Math.PI * 2 + r() * 0.5;
      const reach = 0.5 + r() * 0.55;
      const ex = Math.cos(a) * reach * 1.3, ez = Math.sin(a) * reach * 0.6;
      const ey = cy - 0.25 - r() * 0.45;
      const start = new THREE.Vector3((r() - 0.5) * 0.25, cy + (r() - 0.5) * 0.15, (r() - 0.5) * 0.2);
      const mid = new THREE.Vector3((start.x + ex) / 2, Math.max(start.y, ey) + 0.12, (start.z + ez) / 2);
      const end = new THREE.Vector3(ex, ey, ez);
      solid.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, end]), 22, 0.014, 7), mat(hose[i % hose.length], 0.45)));
      const cupMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.6, side: THREE.DoubleSide });
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cupMat);
      cup.rotation.x = Math.PI + (r() - 0.5) * 0.7;
      cup.rotation.z = (r() - 0.5) * 0.7;
      cup.position.copy(end);
      solid.add(cup);
    });
    solid.add(new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, cy + 0.15, 0), new THREE.Vector3(0, 3.6, 0)]),
      new THREE.LineBasicMaterial({ color: 0x222222 })));
    const glow = new THREE.PointLight(0xffa860, 0.7, 5);
    glow.position.set(0, cy - 0.3, 0);
    solid.add(glow);
    solid.add(placard('HANGING LAMP', ['Branches, hoses, glowing cups', 'Hung from the ceiling'], 0, 0.2));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 9. Wall shelf with manufactured objects ---------- */

  function boxTex() {
    const c = canvas(160, 240);
    const x = c.getContext('2d');
    x.fillStyle = '#e4533a'; x.fillRect(0, 0, 160, 240);
    x.fillStyle = '#f3efe6'; x.fillRect(0, 0, 160, 34);
    x.fillStyle = '#1a1a1a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 18px Helvetica, Arial, sans-serif';
    x.fillText('DETERGENT', 80, 18);
    x.font = 'bold 66px "Arial Black", Impact, sans-serif';
    x.fillText('Bold', 80, 110);
    x.font = 'bold 80px "Arial Black", Impact, sans-serif';
    x.fillText('3', 80, 185);
    grain(c, 12, 2);
    return tex(c);
  }

  function plyTex() {
    const c = canvas(256, 64);
    const g = c.getContext('2d');
    const r = rng(8);
    g.fillStyle = '#c99a5b'; g.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(100,60,20,0.18)'; g.fillRect(0, r() * 64, 256, 1); }
    grain(c, 18, 3);
    return tex(c);
  }

  function buildShelf() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const baseY = 0.95;
    solid.add(box(1.7, 1.1, 0.04, mat(0xf0efec, 0.9), 0, 1.0, -0.03));
    const foot = mat(0x3a3a3a, 0.6);
    solid.add(box(0.1, 0.16, 0.4, foot, -0.65, 0.08, 0.05));
    solid.add(box(0.1, 0.16, 0.4, foot, 0.65, 0.08, 0.05));
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(0.24, 0); shape.lineTo(0.3, 0.18); shape.lineTo(0.06, 0.18); shape.closePath();
    const ply = new THREE.MeshStandardMaterial({ map: plyTex(), roughness: 0.85 });
    function seg(len, color, x0) {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
      const m = new THREE.Mesh(geo, [ply, mat(color, 0.35)]);
      m.rotation.y = -Math.PI / 2;
      m.position.set(x0 + len, baseY, 0.0);
      solid.add(m);
    }
    seg(0.5, 0x7a1f26, -0.6);
    seg(0.9, 0x1b1b1b, -0.1);
    const topY = baseY + 0.18;
    const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.15, metalness: 0.15 });
    [-0.45, -0.22].forEach((x) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 18), black);
      b.scale.y = 0.95;
      b.position.set(x, topY + 0.075, 0.16);
      solid.add(b);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.03, 14), black);
      spout.position.set(x, topY + 0.15, 0.16);
      solid.add(spout);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 18), black);
      h.position.set(x - 0.075, topY + 0.085, 0.16);
      solid.add(h);
    });
    const bm = new THREE.MeshStandardMaterial({ map: boxTex(), roughness: 0.7 });
    const side = mat(0xe4533a, 0.8);
    [0.18, 0.4, 0.62].forEach((x) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.06), [side, side, side, side, bm, side]);
      b.position.set(x, topY + 0.11, 0.1);
      solid.add(b);
    });
    solid.add(placard('WALL SHELF', ['Manufactured objects', 'Pitchers, detergent boxes'], 0, 0.7));
    g.userData.bounds = solid;
    return g;
  }

  /* ---------- 10. Human figure, jet black ---------- */

  function buildFigure() {
    const g = new THREE.Group();
    const solid = new THREE.Group();
    g.add(solid);
    const black = new THREE.MeshLambertMaterial({ color: 0x000000 });
    [-0.09, 0.09].forEach((x) => {
      solid.add(cyl(0.07, 0.045, 0.85, black, x, 0.425, 0, 16));
      solid.add(box(0.08, 0.04, 0.2, black, x, 0.02, 0.04));
    });
    const torso = cyl(0.17, 0.14, 0.62, black, 0, 1.16, 0, 18);
    torso.scale.z = 0.6;
    solid.add(torso);
    [-1, 1].forEach((s) => {
      const a = cyl(0.04, 0.032, 0.62, black, s * 0.225, 1.15, 0, 12);
      a.rotation.z = s * 0.05;
      solid.add(a);
    });
    solid.add(cyl(0.05, 0.055, 0.1, black, 0, 1.5, 0, 12));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), black);
    head.scale.y = 1.15;
    head.position.y = 1.63;
    solid.add(head);
    g.userData.bounds = solid;
    return g;
  }

  window.DockModels = {
    concreteTex: concreteTex,
    placeholderTex: placeholderTex,
    tex: tex,
    works: [
      { id: 'gaffney', label: 'Stephen Gaffney: hand-painted sign', build: buildGaffney },
      { id: 'drozd', label: 'Luba Drozd: steel sheets, sound', build: buildDrozd },
      { id: 'stolen', label: 'sTo Len: gomitaku scrolls', build: buildStoLen },
      { id: 'sg', label: 'Shakespeare Gordon: door cast', build: buildShakespeareGordon },
      { id: 'photo', label: 'Made in America: photo', build: buildPhoto },
      { id: 'sucari', label: 'Fernando Sucari: crate', build: buildSucari },
      { id: 'lamp', label: 'Hanging lamp: branches, glowing cups', build: buildLamp },
      { id: 'shelf', label: 'Wall shelf: manufactured objects', build: buildShelf },
      { id: 'reception', label: 'Reception: table, flyers, refreshments', build: buildReception },
      { id: 'figure', label: 'Human figure: 1.75 m scale', build: buildFigure }
    ]
  };
})();