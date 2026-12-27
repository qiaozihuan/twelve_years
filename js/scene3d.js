/* ============================================================
 * 学途十二载 · 3D 成长校园（Three.js r128）
 * 低多边形浮空校园：教学楼 / 操场 / 图书馆 / 艺术角 / 家
 * 可拖动旋转、滚轮缩放、点击建筑；随年级长高、随季节换装
 * ============================================================ */
(function () {
  'use strict';

  let THREE = window.THREE;
  let renderer, scene, camera, world, island, avatar, raycaster, pointer;
  let dom, canvas, labelsEl, bubbleEl;
  let onZoneCb = null;
  let ready = false, failed = false;
  let zoneGroups = {}, zoneAnchors = {}, zoneLabels = {}, pickables = [];
  let schoolWing, schoolTower, gradeSignCanvas, gradeSignCtx, gradeSignTex, lastGradeDrawn = -1;
  let avatarParts = null, avatarTarget = null, avatarStage = 'primary', avatarWalkPhase = 0;
  let uniformMats = [], scarfMesh, capGroup, treeEntries = [], flowerGroup, grassMat;
  let flagMesh, clockHand, sunMesh, sunGlow;
  let season = 'autumn';
  let balloons = [], celebrateTimer = 0;
  let orbit = { theta: 0.46, phi: 0.43, radius: 19.6, targetTheta: 0.46, targetPhi: 0.43, targetRadius: 19.6 };
  let autoRotate = true, userInteracted = 0, dragging = false, dragMoved = false, dragX = 0, dragY = 0, lastPX = 0, lastPY = 0;
  let focusOffset = { x: 0, y: 0, z: 0 };
  let focusTarget = { x: 0, y: 0, z: 0 };
  let clock = { last: 0, t: 0 };
  let labelVec = null;
  let resizeObs = null;
  let reducedMotion = false;

  const PALETTE = {
    grass: '#9ccf7d', grassSpring: '#98cd7e', grassAutumn: '#adc77c', grassSummer: '#8fca72',
    trunk: '#9b6b47', cream: '#fff1d8', wall: '#ffe8c9', coral: '#e26755', roof: '#d9614f',
    blue: '#9ec9f2', glass: '#86c0ef', gold: '#f2c66d', wood: '#b97850', dark: '#34435e'
  };

  const STANDS = {
    classroom: { x: -2.15, z: 0.55, cam: { x: -0.65, y: 0.15, z: -0.45 } },
    playground: { x: -3.25, z: 2.55, cam: { x: -0.9, y: -0.05, z: 0.45 } },
    library: { x: 2.55, z: 0.25, cam: { x: 0.7, y: 0.15, z: -0.35 } },
    art: { x: 3.45, z: 1.65, cam: { x: 0.85, y: 0.05, z: 0.35 } },
    home: { x: 0.35, z: 3.05, cam: { x: 0, y: 0.05, z: 0.65 } }
  };

  const SEASON_TREES = {
    autumn: ['#e58f3d', '#e8b541', '#d96551', '#eea94c', '#c9793e'],
    spring: ['#6fbd73', '#8ccf7f', '#f2a7ba', '#77c07a', '#f4b7c6'],
    summer: ['#3f9c61', '#58b06b', '#2f8f55', '#66b878', '#32995b']
  };

  /* ---------------- 小工具 ---------------- */
  function mat(color, opt) {
    opt = opt || {};
    return new THREE.MeshStandardMaterial({
      color: color, roughness: opt.rough == null ? 0.86 : opt.rough, metalness: opt.metal || 0,
      flatShading: !!opt.flat, emissive: opt.emissive || 0x000000, emissiveIntensity: opt.emissiveIntensity || 0,
      transparent: !!opt.transparent, opacity: opt.opacity == null ? 1 : opt.opacity
    });
  }

  function makeMesh(geo, material, parent, x, y, z) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  function addBox(parent, w, h, d, color, x, y, z, opt) {
    return makeMesh(new THREE.BoxGeometry(w, h, d), mat(color, opt), parent, x, y, z);
  }

  function addCyl(parent, rTop, rBottom, h, color, x, y, z, seg, opt) {
    return makeMesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg || 16), mat(color, opt), parent, x, y, z);
  }

  function addSphere(parent, r, color, x, y, z, opt) {
    return makeMesh(new THREE.SphereGeometry(r, 18, 14), mat(color, opt), parent, x, y, z);
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function makeSignPlane(text, bg, fg, width, height, border) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 160);
    roundedRect(ctx, 8, 12, 496, 136, 34);
    ctx.fillStyle = bg; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = border || 'rgba(255,255,255,0.9)'; ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = '900 76px "Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 84);
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.userData.isSign = true;
    return m;
  }

  function syncDrawGradeSign(text) {
    if (!gradeSignCanvas) return;
    const ctx = gradeSignCtx;
    ctx.clearRect(0, 0, 512, 144);
    roundedRect(ctx, 6, 8, 500, 128, 28);
    ctx.fillStyle = '#fff8ea'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#e26755'; ctx.stroke();
    ctx.fillStyle = '#2b3b55';
    ctx.font = '900 78px "Noto Serif SC","Noto Serif CJK SC","Songti SC",serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 76);
    if (gradeSignTex) gradeSignTex.needsUpdate = true;
  }

  /* ---------------- 场景构建 ---------------- */
  function buildIsland() {
    island = new THREE.Group();
    world.add(island);

    // 草地顶面
    grassMat = mat(PALETTE.grass, { rough: 0.95 });
    const top = makeMesh(new THREE.CylinderGeometry(10.2, 9.75, 1.15, 44), grassMat, island, 0, -0.575, 0);
    top.castShadow = false;
    // 草地边缘一圈浅色
    const rim = makeMesh(new THREE.TorusGeometry(10.0, 0.16, 8, 52), mat('#c7dd9d', { rough: 1 }), island, 0, -0.14, 0);
    rim.rotation.x = Math.PI / 2; rim.castShadow = false;
    // 岩层
    const cliff1 = makeMesh(new THREE.CylinderGeometry(9.85, 7.8, 1.5, 22), mat('#c09164', { flat: true, rough: 1 }), island, 0, -1.9, 0);
    cliff1.castShadow = true;
    const cliff2 = makeMesh(new THREE.CylinderGeometry(7.8, 2.6, 4.6, 11), mat('#a67c58', { flat: true, rough: 1 }), island, 0, -4.95, 0);
    cliff2.rotation.y = 0.28;
    const tip = makeMesh(new THREE.ConeGeometry(2.7, 3.0, 9), mat('#937052', { flat: true, rough: 1 }), island, 0.1, -8.7, -0.2);
    tip.rotation.x = Math.PI;
    // 悬浮小石块
    const rockPos = [[6.6, -4.6, 2.6, 0.7], [-6.2, -5.4, 2.8, 0.9], [-3.8, -4.4, -5.6, 0.65], [5.1, -6.2, -4.2, 0.55], [1.8, -3.4, 7.6, 0.42]];
    rockPos.forEach(function (p) {
      const rock = makeMesh(new THREE.IcosahedronGeometry(p[3], 0), mat('#b38863', { flat: true, rough: 1 }), island, p[0], p[1], p[2]);
      rock.rotation.set(p[0], p[1], p[2]);
    });

    // 中央广场与道路
    makeMesh(new THREE.CylinderGeometry(2.25, 2.35, 0.14, 30), mat('#f6e8cd', { rough: 0.95 }), island, 0, 0.07, 0);
    const ringMesh = makeMesh(new THREE.TorusGeometry(2.25, 0.09, 8, 44), mat('#e8d2ad', { rough: 1 }), island, 0, 0.15, 0);
    ringMesh.rotation.x = Math.PI / 2; ringMesh.castShadow = false;
    const centerInlay = makeMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 24), mat('#eeddc0', { rough: 1 }), island, 0, 0.16, 0);
    centerInlay.castShadow = false;

    const pathColor = '#f1e0c4';
    const pathTargets = [[-2.8, -2.5, 0.75], [-5.0, 2.4, 0.72], [3.95, -1.85, 0.68], [4.65, 2.05, 0.66], [0.35, 4.1, 0.72]];
    pathTargets.forEach(function (t) {
      const dx = t[0], dz = t[1], len = Math.sqrt(dx * dx + dz * dz);
      const p = addBox(island, t[2], 0.055, len, pathColor, dx / 2, 0.032, dz / 2, { rough: 1 });
      p.rotation.y = Math.atan2(dx, dz);
      p.castShadow = false;
    });
    // 几块汀步
    for (let i = 0; i < 5; i++) {
      const stone = makeMesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 7), mat('#e7d5b8', { rough: 1 }), island, 0.35 + (i % 2 ? 0.16 : -0.16), 0.04, 3.25 + i * 0.28);
      stone.castShadow = false;
    }

    // 草丛与小花
    const tuftGeo = new THREE.ConeGeometry(0.12, 0.42, 5);
    const tuftMats = [mat('#78b968', { rough: 1 }), mat('#8cc777', { rough: 1 }), mat('#6faf62', { rough: 1 })];
    for (let i = 0; i < 68; i++) {
      const a = (i * 2.399) % (Math.PI * 2);
      const rr = 2.7 + ((i * 37) % 65) / 10;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (nearZone(x, z, 1.3)) continue;
      const tuft = new THREE.Mesh(tuftGeo, tuftMats[i % 3]);
      tuft.position.set(x, 0.15, z);
      tuft.rotation.y = a;
      tuft.castShadow = false;
      island.add(tuft);
    }
    flowerGroup = new THREE.Group();
    island.add(flowerGroup);
    const flowerColors = ['#ff9db1', '#ffd166', '#fff7f0', '#c7a6ff', '#ff8f7a'];
    for (let i = 0; i < 26; i++) {
      const a = (i * 1.93 + 0.4) % (Math.PI * 2);
      const rr = 3.0 + ((i * 53) % 58) / 10;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (nearZone(x, z, 1.1)) continue;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 4), mat('#5e9e55', { rough: 1 }));
      stem.position.set(x, 0.12, z); flowerGroup.add(stem);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(flowerColors[i % flowerColors.length], { rough: 0.9 }));
      head.position.set(x, 0.27, z); head.castShadow = false; flowerGroup.add(head);
    }
  }

  function nearZone(x, z, pad) {
    const pts = [[-2.8, -2.6, 3.5], [-4.9, 2.4, 3.2], [3.9, -1.9, 2.4], [4.8, 2.1, 2.2], [0.35, 4.25, 1.8]];
    for (let i = 0; i < pts.length; i++) {
      if (Math.hypot(x - pts[i][0], z - pts[i][1]) < pts[i][2] + (pad || 0)) return true;
    }
    return false;
  }

  function buildTree(x, z, baseScale, kind) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunkH = 1.15 + (kind === 1 ? 0.35 : 0);
    addCyl(g, 0.13, 0.19, trunkH, PALETTE.trunk, 0, trunkH / 2, 0, 8, { flat: true, rough: 1 });
    const foliage = [];
    const fMat = mat('#e58f3d', { rough: 0.95, flat: true });
    if (kind === 1) {
      // 松树：三层锥形
      for (let i = 0; i < 3; i++) {
        const cone = makeMesh(new THREE.ConeGeometry(0.78 - i * 0.17, 0.85, 7), fMat, g, 0, trunkH + 0.35 + i * 0.5, 0);
        foliage.push(cone);
      }
    } else {
      const s1 = makeMesh(new THREE.SphereGeometry(0.82, 9, 7), fMat, g, 0, trunkH + 0.62, 0);
      s1.scale.set(1.05, 0.95, 1.0);
      const s2 = makeMesh(new THREE.SphereGeometry(0.58, 8, 6), fMat, g, 0.55, trunkH + 0.34, 0.18);
      const s3 = makeMesh(new THREE.SphereGeometry(0.5, 8, 6), fMat, g, -0.48, trunkH + 0.4, -0.2);
      foliage.push(s1, s2, s3);
    }
    // 樱花粉点缀（春）
    const blossomMat = mat('#ffe0e8', { rough: 0.9 });
    const blossoms = new THREE.Group();
    if (kind === 0) {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), blossomMat);
        b.position.set(Math.cos(a) * 0.62, trunkH + 0.6 + Math.sin(i * 1.7) * 0.36, Math.sin(a) * 0.55 + 0.35);
        b.castShadow = false; blossoms.add(b);
      }
    }
    g.add(blossoms);
    g.userData = { baseScale: baseScale, kind: kind, foliage: foliage, foliageMat: fMat, blossoms: blossoms, phase: x * 0.7 + z * 0.3 };
    island.add(g);
    treeEntries.push(g);
    return g;
  }

  function buildSchool() {
    const g = new THREE.Group();
    g.position.set(-2.8, 0, -2.65);
    g.rotation.y = 0.14;
    zoneGroups.classroom = g;
    island.add(g);

    addBox(g, 6.3, 0.18, 3.9, '#f1ddc0', 0, 0.09, 0, { rough: 1 });
    // 主楼
    addBox(g, 5.2, 3.0, 2.8, PALETTE.wall, 0, 1.68, 0);
    // 屋檐装饰
    addBox(g, 5.72, 0.18, 3.25, '#f6d6b4', 0, 3.2, 0);
    // 屋顶（四棱锥）
    const roof = makeMesh(new THREE.ConeGeometry(3.9, 1.5, 4), mat(PALETTE.roof, { rough: 0.9 }), g, 0, 3.98, 0);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 0.82, 0.76);
    const roofTop = addSphere(g, 0.13, PALETTE.gold, 0, 4.84, 0, { rough: 0.5, metal: 0.2 });

    // 窗户
    for (let r = 0; r < 2; r++) {
      for (let c = -1; c <= 1; c++) {
        const wx = c * 1.55, wy = r === 0 ? 2.35 : 1.38;
        addBox(g, 0.74, 0.8, 0.07, '#fffaf0', wx, wy, 1.41, { rough: 0.8 });
        addBox(g, 0.58, 0.64, 0.09, PALETTE.glass, wx, wy, 1.45, { rough: 0.35 });
        addBox(g, 0.05, 0.64, 0.1, '#fffaf0', wx, wy, 1.47);
        addBox(g, 0.58, 0.05, 0.1, '#fffaf0', wx, wy, 1.47);
      }
    }
    // 门
    addBox(g, 1.04, 1.32, 0.09, '#d59a63', 0, 0.84, 1.42);
    addBox(g, 0.78, 1.08, 0.11, '#b76a4a', 0, 0.72, 1.46);
    addSphere(g, 0.055, PALETTE.gold, 0.24, 0.78, 1.53, { rough: 0.4, metal: 0.3 });
    // 台阶
    addBox(g, 1.5, 0.12, 0.42, '#f0dcc0', 0, 0.06, 1.72);
    addBox(g, 1.8, 0.08, 0.62, '#e9d3b4', 0, 0.04, 1.95);

    // 校门 + 年级牌
    [-1.25, 1.25].forEach(function (x) {
      addBox(g, 0.28, 1.62, 0.3, '#fff3df', x, 0.9, 2.35);
      addBox(g, 0.36, 0.12, 0.38, PALETTE.coral, x, 1.76, 2.35);
    });
    addBox(g, 3.0, 0.18, 0.34, '#e26755', 0, 1.86, 2.35);
    gradeSignCanvas = document.createElement('canvas');
    gradeSignCanvas.width = 512; gradeSignCanvas.height = 144;
    gradeSignCtx = gradeSignCanvas.getContext('2d');
    gradeSignTex = new THREE.CanvasTexture(gradeSignCanvas);
    gradeSignTex.minFilter = THREE.LinearFilter;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 0.69), new THREE.MeshBasicMaterial({ map: gradeSignTex, transparent: true }));
    board.position.set(0, 1.86, 2.535);
    g.add(board);
    gradeSignTex.image = gradeSignCanvas;

    // 旗杆与红旗
    addCyl(g, 0.035, 0.045, 3.9, '#e8eef5', -3.05, 2.12, 1.7, 8, { rough: 0.4 });
    addSphere(g, 0.11, PALETTE.gold, -3.05, 4.14, 1.7, { rough: 0.4, metal: 0.3 });
    const flagGeo = new THREE.PlaneGeometry(0.95, 0.58, 6, 1);
    flagMesh = new THREE.Mesh(flagGeo, mat('#e84a4a', { rough: 0.85, flat: true, emissive: 0x5a0f0f, emissiveIntensity: 0.15 }));
    flagMesh.position.set(-2.55, 3.78, 1.7);
    flagMesh.userData.baseX = flagGeo.attributes.position.array.slice();
    flagMesh.castShadow = true;
    g.add(flagMesh);

    // 初中部：右侧副楼
    schoolWing = new THREE.Group();
    schoolWing.position.set(3.45, 0, -0.1);
    addBox(schoolWing, 1.75, 2.45, 2.45, '#ffe3c6', 0, 1.4, 0);
    addBox(schoolWing, 2.05, 0.16, 2.75, '#f6d6b4', 0, 2.66, 0);
    const wroof = makeMesh(new THREE.ConeGeometry(1.45, 1.05, 4), mat('#e07a5f'), schoolWing, 0, 3.2, 0);
    wroof.rotation.y = Math.PI / 4; wroof.scale.set(1.08, 0.82, 1.0);
    for (let r = 0; r < 2; r++) {
      for (let c = -1; c <= 1; c += 2) {
        const wx = c * 0.38, wy = r === 0 ? 1.95 : 1.1;
        addBox(schoolWing, 0.34, 0.56, 0.07, '#fffaf0', wx, wy, 1.235);
        addBox(schoolWing, 0.24, 0.44, 0.09, PALETTE.glass, wx, wy, 1.265, { rough: 0.35 });
      }
    }
    schoolWing.visible = false;
    g.add(schoolWing);

    // 高中部：钟楼
    schoolTower = new THREE.Group();
    schoolTower.position.set(-3.35, 0, -0.45);
    addBox(schoolTower, 1.18, 4.9, 1.18, '#ffe0c2', 0, 2.55, 0);
    addBox(schoolTower, 1.35, 0.16, 1.35, '#f6d6b4', 0, 5.05, 0);
    const troof = makeMesh(new THREE.ConeGeometry(1.02, 1.3, 4), mat(PALETTE.roof), schoolTower, 0, 5.75, 0);
    troof.rotation.y = Math.PI / 4;
    addSphere(schoolTower, 0.1, PALETTE.gold, 0, 6.5, 0, { rough: 0.4, metal: 0.3 });
    // 钟面
    const clockFace = makeMesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 24), mat('#fffaf0', { rough: 0.6 }), schoolTower, 0, 4.05, 0.62);
    clockFace.rotation.x = Math.PI / 2;
    const clockRim = makeMesh(new THREE.TorusGeometry(0.47, 0.055, 8, 28), mat(PALETTE.gold, { rough: 0.45, metal: 0.2 }), schoolTower, 0, 4.05, 0.665);
    clockHand = new THREE.Group();
    clockHand.position.set(0, 4.05, 0.7);
    const hand1 = addBox(clockHand, 0.045, 0.3, 0.03, '#3a4760', 0, 0.13, 0);
    const hand2 = addBox(clockHand, 0.04, 0.2, 0.03, '#3a4760', 0.07, 0.02, 0.005);
    hand2.rotation.z = -1.05;
    schoolTower.add(clockHand);
    // 小窗
    for (let i = 0; i < 2; i++) {
      addBox(schoolTower, 0.3, 0.5, 0.07, PALETTE.glass, 0, 2.55 - i * 0.92, 0.6, { rough: 0.35 });
    }
    schoolTower.visible = false;
    g.add(schoolTower);

    zoneAnchors.classroom = new THREE.Vector3(-2.8, 5.7, -2.1);
  }

  function buildLibrary() {
    const g = new THREE.Group();
    g.position.set(3.95, 0, -1.9);
    g.rotation.y = -0.26;
    zoneGroups.library = g;
    island.add(g);

    addCyl(g, 2.2, 2.3, 0.2, '#f1e0c6', 0, 0.1, 0, 28, { rough: 1 });
    addCyl(g, 1.9, 1.96, 2.65, '#b7cdf1', 0, 1.5, 0, 28);
    // 穹顶
    const dome = makeMesh(new THREE.SphereGeometry(2.02, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2c66d', { rough: 0.8 }), g, 0, 2.8, 0);
    dome.scale.set(1, 0.66, 1);
    addCyl(g, 0.11, 0.11, 0.5, PALETTE.gold, 0, 4.23, 0, 10, { rough: 0.4, metal: 0.2 });
    addSphere(g, 0.18, PALETTE.gold, 0, 4.55, 0, { rough: 0.4, metal: 0.2 });
    // 门
    addBox(g, 1.0, 1.34, 0.12, '#f7e6ce', 0, 0.82, 1.86);
    addBox(g, 0.78, 1.14, 0.14, '#8f5c3f', 0, 0.76, 1.9);
    addSphere(g, 0.05, PALETTE.gold, 0.22, 0.78, 1.99, { rough: 0.4, metal: 0.3 });
    // 台阶
    addBox(g, 1.6, 0.12, 0.5, '#edd9bd', 0, 0.06, 2.2);
    // 窗
    [-1.05, 1.05].forEach(function (x) {
      const ang = Math.atan2(x, 1.58);
      const win = addBox(g, 0.46, 0.76, 0.09, '#fdf7eb', x, 1.78, 1.5 + Math.abs(x) * 0.02);
      win.rotation.y = -ang * 0.9;
      const glass = addBox(g, 0.32, 0.6, 0.11, '#7fb7ea', x, 1.78, 1.53 + Math.abs(x) * 0.02, { rough: 0.35 });
      glass.rotation.y = win.rotation.y;
    });
    // 屋顶下的环带
    const band = makeMesh(new THREE.TorusGeometry(1.94, 0.09, 8, 40), mat('#f7e6ce', { rough: 0.8 }), g, 0, 2.76, 0);
    band.rotation.x = Math.PI / 2;
    // 门前书堆
    addBox(g, 0.95, 0.17, 0.66, '#e76f51', 1.9, 0.32, 1.4).rotation.y = 0.2;
    addBox(g, 0.88, 0.15, 0.62, '#2a9d8f', 1.86, 0.49, 1.42).rotation.y = -0.14;
    addBox(g, 0.8, 0.14, 0.58, '#f2c66d', 1.92, 0.65, 1.4).rotation.y = 0.1;
    const sign = makeSignPlane('图书馆', '#fff6e6', '#3b557a', 1.9, 0.56, '#f0d9b6');
    sign.position.set(0, 2.3, 1.93);
    g.add(sign);
    zoneAnchors.library = new THREE.Vector3(3.95, 5.55, -1.5);
  }

  function buildPlayground() {
    const g = new THREE.Group();
    g.position.set(-4.95, 0, 2.4);
    g.rotation.y = 0.26;
    zoneGroups.playground = g;
    island.add(g);

    // 跑道
    const track = makeMesh(new THREE.RingGeometry(2.05, 2.88, 44), mat('#d96b60', { rough: 0.95 }), g, 0, 0.035, 0);
    track.rotation.x = -Math.PI / 2;
    const field = makeMesh(new THREE.CircleGeometry(2.03, 44), mat('#86c879', { rough: 0.95 }), g, 0, 0.045, 0);
    field.rotation.x = -Math.PI / 2;
    [2.46, 2.75].forEach(function (rr, idx) {
      const line = makeMesh(new THREE.RingGeometry(rr - 0.022, rr + 0.022, 44), mat('#fff4e4', { rough: 0.9 }), g, 0, 0.052, 0);
      line.rotation.x = -Math.PI / 2; line.castShadow = false;
    });
    const centerCircle = makeMesh(new THREE.RingGeometry(0.55, 0.59, 28), mat('#fff4e4', { rough: 0.9 }), g, 0, 0.054, 0);
    centerCircle.rotation.x = -Math.PI / 2; centerCircle.castShadow = false;
    // 球门 / 篮球架
    addCyl(g, 0.06, 0.075, 2.1, '#eef2f7', 0.85, 1.05, -1.85, 8, { rough: 0.5 });
    addBox(g, 0.95, 0.62, 0.08, '#fffaf2', 0.85, 2.25, -1.76);
    addBox(g, 0.46, 0.32, 0.09, '#e26755', 0.85, 2.24, -1.71);
    const hoop = makeMesh(new THREE.TorusGeometry(0.19, 0.032, 8, 20), mat('#f08c2e', { rough: 0.5 }), g, 0.85, 1.92, -1.48);
    hoop.rotation.x = Math.PI / 2;
    // 足球
    addSphere(g, 0.24, '#fffaf2', -0.55, 0.29, 0.45, { rough: 0.8 });
    addSphere(g, 0.085, '#34435e', -0.55, 0.51, 0.45, { rough: 0.8 });
    // 看台
    addBox(g, 2.4, 0.18, 0.42, '#f2d8b8', 0, 0.1, 3.25);
    addBox(g, 2.2, 0.36, 0.42, '#eccaa3', 0, 0.27, 3.62);
    addBox(g, 2.0, 0.54, 0.42, '#e5bb8d', 0, 0.44, 3.99);
    // 小围栏球柱
    addCyl(g, 0.035, 0.035, 0.85, '#e9eef5', -3.15, 0.42, 0.8, 6, { rough: 0.5 });
    addSphere(g, 0.07, '#e76f51', -3.15, 0.88, 0.8);
    zoneAnchors.playground = new THREE.Vector3(-5.1, 2.35, 2.65);
  }

  function buildArt() {
    const g = new THREE.Group();
    g.position.set(4.8, 0, 2.12);
    g.rotation.y = -0.32;
    zoneGroups.art = g;
    island.add(g);

    addCyl(g, 1.9, 2.0, 0.14, '#f6e6cc', 0, 0.07, 0, 24, { rough: 1 });
    // 四根柱子
    [[-1.2, 1.0], [1.2, 1.0], [-1.2, -1.0], [1.2, -1.0]].forEach(function (p) {
      addCyl(g, 0.075, 0.085, 1.85, '#fff5e4', p[0], 1.0, p[1], 8, { rough: 0.8 });
      addBox(g, 0.26, 0.15, 0.26, '#e8d3b3', p[0], 0.16, p[1]);
    });
    const roof = makeMesh(new THREE.ConeGeometry(2.05, 0.95, 8), mat('#54b6a7', { rough: 0.85 }), g, 0, 2.45, 0);
    addSphere(g, 0.14, '#f2c66d', 0, 3.0, 0, { rough: 0.4, metal: 0.2 });
    const roofTrim = makeMesh(new THREE.TorusGeometry(1.76, 0.07, 8, 32), mat('#fff3e0', { rough: 0.8 }), g, 0, 2.0, 0);
    roofTrim.rotation.x = Math.PI / 2;
    // 画架
    const easel = new THREE.Group();
    easel.position.set(-0.52, 0.15, 0.45); easel.rotation.y = 0.25;
    addBox(easel, 0.07, 1.15, 0.07, '#b67b50', -0.3, 0.58, 0, { rough: 0.9 }).rotation.z = -0.12;
    addBox(easel, 0.07, 1.15, 0.07, '#b67b50', 0.3, 0.58, 0, { rough: 0.9 }).rotation.z = 0.12;
    addBox(easel, 0.74, 0.95, 0.07, '#b67b50', 0, 0.72, 0, { rough: 0.9 });
    addBox(easel, 0.72, 0.66, 0.06, '#fffaf0', 0, 0.96, 0.075, { rough: 0.8 });
    [['#ff8fab', -0.16, 1.06], ['#ffd166', 0.08, 0.96], ['#54b6a7', 0.2, 1.08], ['#5b8def', -0.02, 0.86]].forEach(function (p) {
      const dot = addSphere(easel, 0.078, p[0], p[1], p[2], 0.12, { rough: 0.8 });
      dot.scale.z = 0.35;
    });
    addBox(easel, 0.76, 0.05, 0.12, '#b67b50', 0, 0.58, 0.1);
    g.add(easel);
    // 钢琴
    const piano = new THREE.Group();
    piano.position.set(0.78, 0.15, 0.05); piano.rotation.y = -0.22;
    addBox(piano, 0.82, 0.92, 0.42, '#5e4137', 0, 0.5, 0);
    addBox(piano, 0.82, 0.14, 0.34, '#4c342c', 0, 1.0, 0.04);
    addBox(piano, 0.78, 0.06, 0.2, '#fffaf0', 0, 0.82, 0.2);
    for (let i = 0; i < 5; i++) addBox(piano, 0.035, 0.05, 0.11, '#29323f', -0.27 + i * 0.135, 0.86, 0.24);
    addBox(piano, 0.5, 0.08, 0.28, '#7a5548', 0, 0.3, 0.55);
    addBox(piano, 0.08, 0.3, 0.24, '#5e4137', -0.2, 0.15, 0.55);
    addBox(piano, 0.08, 0.3, 0.24, '#5e4137', 0.2, 0.15, 0.55);
    g.add(piano);
    // 彩色气球/装饰球
    [['#ff8fab', -1.55, 1.8, 0.8], ['#ffd166', 1.6, 1.7, 0.85], ['#5b8def', 1.75, 1.15, 0.3]].forEach(function (p) {
      addSphere(g, 0.16, p[0], p[1], p[2], p[3], { rough: 0.6 });
    });
    const sign = makeSignPlane('艺术角', '#fff5e3', '#a8563a', 1.7, 0.5, '#f2c66d');
    sign.position.set(0, 1.86, 1.32);
    g.add(sign);
    zoneAnchors.art = new THREE.Vector3(4.85, 3.75, 2.35);
  }

  function buildHome() {
    const g = new THREE.Group();
    g.position.set(0.35, 0, 4.25);
    g.rotation.y = 0.02;
    zoneGroups.home = g;
    island.add(g);

    addBox(g, 2.55, 0.14, 2.25, '#f0dfc5', 0, 0.07, 0, { rough: 1 });
    addBox(g, 2.15, 1.35, 1.78, '#fff0d4', 0, 0.81, 0);
    // 屋顶
    const roof = makeMesh(new THREE.ConeGeometry(1.68, 0.98, 4), mat('#d9774f', { rough: 0.86 }), g, 0, 1.92, 0);
    roof.rotation.y = Math.PI / 4; roof.scale.set(1.13, 1.0, 0.95);
    // 烟囱
    addBox(g, 0.26, 0.72, 0.26, '#b86b4b', 0.62, 2.08, -0.18);
    addBox(g, 0.34, 0.1, 0.34, '#9f5b3f', 0.62, 2.47, -0.18);
    // 门与窗
    addBox(g, 0.66, 0.98, 0.08, '#f7e2c3', -0.52, 0.62, 0.9);
    addBox(g, 0.5, 0.84, 0.1, '#b97752', -0.52, 0.56, 0.93);
    addSphere(g, 0.04, PALETTE.gold, -0.34, 0.58, 0.99, { rough: 0.4, metal: 0.3 });
    addBox(g, 0.7, 0.68, 0.08, '#fffaf0', 0.5, 0.93, 0.9);
    addBox(g, 0.54, 0.52, 0.1, '#ffd66b', 0.5, 0.93, 0.93, { rough: 0.4, emissive: 0x8a5a00, emissiveIntensity: 0.25 });
    addBox(g, 0.045, 0.52, 0.11, '#fffaf0', 0.5, 0.93, 0.95);
    addBox(g, 0.54, 0.045, 0.11, '#fffaf0', 0.5, 0.93, 0.95);
    // 小栅栏
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      addBox(g, 0.07, 0.42, 0.07, '#fff7ea', i * 0.36, 0.28, 1.38, { rough: 0.8 });
    }
    addBox(g, 1.65, 0.06, 0.07, '#fff7ea', 0, 0.42, 1.38, { rough: 0.8 });
    const sign = makeSignPlane('家', '#fff3df', '#a55a3f', 0.82, 0.32, '#f2c66d');
    sign.position.set(0.48, 1.4, 0.925);
    sign.scale.set(1, 1, 1);
    g.add(sign);
    zoneAnchors.home = new THREE.Vector3(0.35, 2.85, 4.45);
  }

  /* ---------------- 学生形象 ---------------- */
  function buildAvatar() {
    const g = new THREE.Group();
    g.position.set(0.15, 0, 1.0);
    world.add(g);
    avatarParts = { arms: [], legs: [], bodyMat: null };

    const shoeMat = mat('#2f3950', { rough: 0.8 });
    [-0.15, 0.15].forEach(function (x) {
      const legPivot = new THREE.Group();
      legPivot.position.set(x, 0.56, 0);
      const leg = addCyl(legPivot, 0.105, 0.115, 0.5, '#344563', 0, -0.25, 0, 10);
      const shoe = makeMesh(new THREE.SphereGeometry(0.15, 12, 8), shoeMat, legPivot, 0, -0.51, 0.05);
      shoe.scale.set(1.0, 0.55, 1.55);
      g.add(legPivot);
      avatarParts.legs.push(legPivot);
    });

    const bodyMat = mat('#f7f2e6', { rough: 0.88 });
    avatarParts.bodyMat = bodyMat;
    uniformMats.push(bodyMat);
    const body = addCyl(g, 0.29, 0.35, 0.62, '#f7f2e6', 0, 0.86, 0, 18);
    body.material = bodyMat;
    // 衣领
    const collar = makeMesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), mat('#ffffff', { rough: 0.8 }), g, 0, 1.15, 0);
    collar.rotation.x = Math.PI / 2;
    // 上衣下摆
    const hem = addCyl(g, 0.345, 0.36, 0.08, '#ffffff', 0, 0.58, 0, 18, { rough: 0.8 });
    hem.scale.y = 0.8;

    // 手臂
    [-1, 1].forEach(function (side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.34, 1.08, 0);
      const arm = addCyl(pivot, 0.075, 0.085, 0.5, '#f7f2e6', 0, -0.25, 0, 10);
      arm.material = bodyMat;
      const hand = addSphere(pivot, 0.09, '#f6c9a8', 0, -0.53, 0, { rough: 0.85 });
      pivot.rotation.z = side * 0.18;
      g.add(pivot);
      avatarParts.arms.push(pivot);
    });

    // 头
    const head = new THREE.Group();
    head.position.y = 1.52;
    const face = addSphere(head, 0.33, '#f6c9a8', 0, 0, 0, { rough: 0.85 });
    face.scale.set(1, 0.96, 0.96);
    const hair = addSphere(head, 0.345, '#3b2a24', 0, 0.1, -0.035, { rough: 0.9 });
    hair.scale.set(1.01, 0.72, 1.0);
    const fringe = addSphere(head, 0.2, '#3b2a24', -0.1, 0.2, 0.22, { rough: 0.9 });
    fringe.scale.set(1.30, 0.55, 0.7);
    [-0.115, 0.115].forEach(function (x) {
      const eye = addSphere(head, 0.048, '#2c2522', x, 0.02, 0.288, { rough: 0.6 });
      eye.scale.set(0.82, 1.15, 0.5);
      const shine = addSphere(head, 0.015, '#ffffff', x + 0.018, 0.04, 0.32, { rough: 0.4 });
      shine.castShadow = false;
    });
    [-0.2, 0.2].forEach(function (x) {
      const cheek = addSphere(head, 0.06, '#f5a39a', x, -0.08, 0.255, { rough: 0.9 });
      cheek.scale.set(1.0, 0.55, 0.25); cheek.castShadow = false;
    });
    const mouth = addSphere(head, 0.035, '#b65c52', 0, -0.12, 0.3, { rough: 0.9 });
    mouth.scale.set(1.6, 0.5, 0.3); mouth.castShadow = false;
    g.add(head);

    // 红领巾（小学）
    scarfMesh = new THREE.Group();
    const scarfRing = makeMesh(new THREE.TorusGeometry(0.255, 0.065, 8, 22), mat('#e63f3f', { rough: 0.85 }), scarfMesh, 0, 1.16, 0);
    scarfRing.rotation.x = Math.PI / 2;
    const scarfTail = addBox(scarfMesh, 0.22, 0.26, 0.06, '#e63f3f', 0.05, 0.98, 0.29, { rough: 0.85 });
    scarfTail.rotation.z = 0.12;
    g.add(scarfMesh);

    // 书包
    const bag = new THREE.Group();
    bag.position.set(0, 0.88, -0.34);
    addBox(bag, 0.46, 0.55, 0.22, '#e76f51', 0, 0, 0, { rough: 0.85 });
    addBox(bag, 0.32, 0.18, 0.07, '#f4a261', 0, -0.11, -0.14, { rough: 0.85 });
    addBox(bag, 0.46, 0.08, 0.25, '#d65f45', 0, 0.17, 0, { rough: 0.85 });
    g.add(bag);

    // 学士帽（高考后）
    capGroup = new THREE.Group();
    capGroup.position.set(0, 1.83, 0);
    const capBase = addCyl(capGroup, 0.27, 0.29, 0.14, '#2f3550', 0, 0.02, 0, 18, { rough: 0.8 });
    const capBoard = addBox(capGroup, 0.58, 0.045, 0.58, '#2f3550', 0, 0.12, 0, { rough: 0.8 });
    capBoard.rotation.y = Math.PI / 4;
    addBox(capGroup, 0.035, 0.28, 0.035, '#f2c66d', 0.22, 0.0, 0.06, { rough: 0.6 });
    addSphere(capGroup, 0.055, '#f2c66d', 0.22, -0.15, 0.06, { rough: 0.4, metal: 0.2 });
    capGroup.visible = false;
    g.add(capGroup);

    avatar = g;
    avatarTarget = new THREE.Vector3(0.15, 0, 1.0);
    avatar.userData = { part: 'avatar' };
  }

  /* ---------------- 云朵 / 太阳 ---------------- */
  function buildSkyProps() {
    const cloudMat = mat('#ffffff', { rough: 1, transparent: true, opacity: 0.92 });
    const cloudSpecs = [[-7.2, 6.2, -4.5, 0.9], [4.8, 7.0, -6.4, 0.8], [8.2, 5.2, 2.6, 0.72], [-5.6, 4.6, 6.2, 0.7], [0.2, 8.2, -9.0, 1.05], [-8.8, -1.0, 3.6, 0.55], [6.5, -2.2, -3.0, 0.62]];
    cloudSpecs.forEach(function (c, idx) {
      const g = new THREE.Group();
      g.position.set(c[0], c[1], c[2]);
      g.scale.setScalar(c[3]);
      [[0, 0, 0, 0.85], [0.85, -0.1, 0.1, 0.62], [-0.85, -0.14, -0.05, 0.58], [0.25, 0.36, -0.05, 0.56], [-0.3, -0.3, 0.15, 0.48]].forEach(function (s) {
        const b = addSphere(g, s[3], '#ffffff', s[0], s[1], s[2], { rough: 1, transparent: true, opacity: 0.92 });
        b.material = cloudMat; b.castShadow = false; b.receiveShadow = false;
      });
      g.userData = { baseX: c[0], phase: idx * 1.37 };
      world.add(g);
    });
    sunMesh = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 16), new THREE.MeshBasicMaterial({ color: '#ffd66b' }));
    sunMesh.position.set(8.2, 7.8, -8.6);
    world.add(sunMesh);
    sunGlow = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 16), new THREE.MeshBasicMaterial({ color: '#ffe6a3', transparent: true, opacity: 0.26 }));
    sunGlow.position.copy(sunMesh.position);
    world.add(sunGlow);
  }

  /* ---------------- 初始化 ---------------- */
  function init(container, options) {
    dom = container;
    options = options || {};
    onZoneCb = options.onZone || function () {};
    canvas = dom.querySelector('#campusCanvas');
    labelsEl = dom.querySelector('#zoneLabels');
    bubbleEl = dom.querySelector('#avatarBubble');
    reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reducedMotion) autoRotate = false;
    if (!THREE) { fail(); return false; }
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.physicallyCorrectLights = false;

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
      raycaster = new THREE.Raycaster();
      pointer = new THREE.Vector2();

      // 灯光
      const hemi = new THREE.HemisphereLight(0xfff7e8, 0x9fc2a4, 0.92);
      scene.add(hemi);
      const dir = new THREE.DirectionalLight(0xfff0d2, 0.95);
      dir.position.set(8, 14, 8);
      dir.castShadow = true;
      dir.shadow.mapSize.width = 1024;
      dir.shadow.mapSize.height = 1024;
      dir.shadow.camera.near = 1;
      dir.shadow.camera.far = 40;
      dir.shadow.camera.left = -13;
      dir.shadow.camera.right = 13;
      dir.shadow.camera.top = 13;
      dir.shadow.camera.bottom = -13;
      dir.shadow.bias = -0.0012;
      scene.add(dir);
      const fill = new THREE.DirectionalLight(0xbcd7ff, 0.28);
      fill.position.set(-7, 5, 6);
      scene.add(fill);

      world = new THREE.Group();
      scene.add(world);

      buildIsland();
      buildSchool();
      buildLibrary();
      buildPlayground();
      buildArt();
      buildHome();
      buildAvatar();
      buildSkyProps();

      // 装饰树
      const treeSpecs = [[-7.35, -2.9, 0.95, 0], [-6.55, 0.15, 0.82, 1], [-1.35, -6.55, 0.9, 1], [1.55, -6.7, 0.86, 0], [6.95, -3.65, 0.92, 0], [7.85, -0.15, 0.8, 1], [6.35, 5.3, 0.84, 0], [2.9, 6.75, 0.78, 0], [-3.45, 6.35, 0.88, 0], [-7.45, 4.55, 0.86, 0], [-0.45, -4.55, 0.62, 1], [5.2, 0.75, 0.56, 0]];
      treeSpecs.forEach(function (t) { buildTree(t[0], t[1], t[2], t[3]); });

      pickables = [zoneGroups.classroom, zoneGroups.library, zoneGroups.playground, zoneGroups.art, zoneGroups.home].filter(Boolean);
      // 给可点击物体打标记
      pickables.forEach(function (group, idx) {
        const zone = ['classroom', 'library', 'playground', 'art', 'home'][idx];
        group.traverse(function (o) { if (o.isMesh) o.userData.zone = zone; });
      });

      // HTML 标签层
      if (labelsEl) {
        labelsEl.innerHTML = '';
        const defs = [['classroom', '教室'], ['playground', '操场'], ['library', '图书馆'], ['art', '艺术角'], ['home', '家']];
        defs.forEach(function (d) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'zone-tag';
          b.dataset.zone = d[0];
          b.innerHTML = '<span class="zdot"></span>' + d[1];
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            selectZone(d[0]);
          });
          labelsEl.appendChild(b);
          zoneLabels[d[0]] = b;
        });
      }
      labelVec = new THREE.Vector3();

      bindPointerEvents();

      if (typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(resize);
        resizeObs.observe(dom);
      }
      window.addEventListener('resize', resize);
      resize();
      applySeason(season, 70);
      syncDrawGradeSign('一年级');
      applyAvatarLook('primary', false);
      ready = true;
      dom.classList.remove('no-webgl');
      clock.last = performance.now();
      requestAnimationFrame(animate);
      return true;
    } catch (err) {
      console.warn('[Campus3D] WebGL 初始化失败：', err);
      fail();
      return false;
    }
  }

  function fail() {
    failed = true; ready = false;
    if (dom) dom.classList.add('no-webgl');
  }

  function resize() {
    if (!renderer || !dom) return;
    const w = dom.clientWidth, h = dom.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function selectZone(zone) {
    if (zoneGroups[zone]) pulse(zone);
    userInteracted = performance.now();
    if (typeof onZoneCb === 'function') onZoneCb(zone);
  }

  function setRayFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pickZoneAt(ev) {
    if (!raycaster || !pickables.length) return '';
    setRayFromEvent(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    if (!hits.length) return '';
    let o = hits[0].object;
    while (o && !o.userData.zone) o = o.parent;
    return o ? o.userData.zone : '';
  }

  function bindPointerEvents() {
    canvas.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      dragging = true; dragMoved = false;
      lastPX = ev.clientX; lastPY = ev.clientY;
      userInteracted = performance.now();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (dragging) {
        const dx = ev.clientX - lastPX, dy = ev.clientY - lastPY;
        if (Math.abs(dx) + Math.abs(dy) > 2.5) dragMoved = true;
        orbit.targetTheta -= dx * 0.0068;
        orbit.targetPhi = Math.max(0.16, Math.min(0.95, orbit.targetPhi + dy * 0.0042));
        lastPX = ev.clientX; lastPY = ev.clientY;
        userInteracted = performance.now();
      } else {
        const z = pickZoneAt(ev);
        canvas.style.cursor = z ? 'pointer' : 'grab';
      }
    });
    function release(ev) {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = 'grab';
      if (!dragMoved) {
        const z = pickZoneAt(ev);
        if (z) selectZone(z);
      }
      userInteracted = performance.now();
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', function () { dragging = false; });
    canvas.addEventListener('pointerleave', function () { if (!dragging) canvas.style.cursor = 'grab'; });
    canvas.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      orbit.targetRadius = Math.max(14.2, Math.min(27.5, orbit.targetRadius + ev.deltaY * 0.012));
      userInteracted = performance.now();
    }, { passive: false });
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  }

  /* ---------------- 状态与外观 ---------------- */
  function setState(st) {
    if (!ready || !st) return;
    const grade = st.grade || 1;
    const stage = st.stage || 'primary';
    // 季节
    let newSeason = st.term === 1 ? 'autumn' : 'spring';
    if (grade === 12 && st.term === 2 && st.week >= 4) newSeason = 'summer';
    if (st.graduated) newSeason = 'summer';
    if (newSeason !== season) applySeason(newSeason, st.mood);
    // sky mood
    if (dom) dom.setAttribute('data-season', newSeason);
    if (canvas) canvas.style.filter = st.mood < 35 ? 'saturate(0.78) brightness(0.96)' : 'none';
    // 建筑成长
    if (schoolWing) schoolWing.visible = grade >= 7;
    if (schoolTower) schoolTower.visible = grade >= 10;
    if (lastGradeDrawn !== grade) {
      const label = window.XT_DATA ? window.XT_DATA.GRADE_LABEL[grade] : '';
      syncDrawGradeSign(label || '一年级');
      lastGradeDrawn = grade;
    }
    // 树随年级长高
    const growth = 0.80 + Math.min(grade, 12) * 0.022;
    treeEntries.forEach(function (t) {
      const s = t.userData.baseScale * growth;
      t.scale.setScalar(s);
    });
    applyAvatarLook(stage, !!st.graduated);
  }

  function applySeason(s, mood) {
    season = s;
    const colors = SEASON_TREES[s] || SEASON_TREES.autumn;
    treeEntries.forEach(function (t, i) {
      const c = colors[i % colors.length];
      t.userData.foliageMat.color.set(c);
      if (t.userData.blossoms) t.userData.blossoms.visible = (s === 'spring');
    });
    if (grassMat) {
      grassMat.color.set(s === 'autumn' ? PALETTE.grassAutumn : s === 'spring' ? PALETTE.grassSpring : PALETTE.grassSummer);
    }
    if (flowerGroup) flowerGroup.visible = s !== 'autumn';
    if (dom) dom.setAttribute('data-season', s);
  }

  function applyAvatarLook(stage, graduated) {
    if (!avatar) return;
    avatarStage = stage;
    let scale = 0.8, color = '#f7f2e6';
    if (stage === 'junior') { scale = 0.92; color = '#8ab6e0'; }
    if (stage === 'senior') { scale = 1.02; color = '#506fa6'; }
    avatar.scale.setScalar(scale);
    avatarParts.bodyMat.color.set(color);
    // 小学戴红领巾；初高中不戴
    if (scarfMesh) scarfMesh.visible = (stage === 'primary') && !graduated;
    if (capGroup) capGroup.visible = !!graduated;
    if (avatarParts && avatarParts.arms) {
      avatarParts.arms.forEach(function (a, i) { a.rotation.z = (i === 0 ? -1 : 1) * 0.18; });
    }
  }

  function focusZone(zone, bubbleText) {
    if (!ready) return;
    const s = STANDS[zone] || STANDS.classroom;
    if (avatarTarget) avatarTarget.set(s.x, 0, s.z);
    focusTarget.x = s.cam.x; focusTarget.y = s.cam.y; focusTarget.z = s.cam.z;
    pulse(zone);
    userInteracted = performance.now();
    if (bubbleText) setBubble(bubbleText);
  }

  function pulse(zone) {
    const g = zoneGroups[zone];
    if (g) g.userData.pop = 1;
  }

  function setBubble(text) {
    if (!bubbleEl) return;
    if (text) {
      bubbleEl.textContent = text;
      bubbleEl.classList.add('show');
    } else {
      bubbleEl.classList.remove('show');
    }
  }

  function resetView() {
    orbit.targetTheta = 0.46; orbit.targetPhi = 0.43; orbit.targetRadius = 19.6;
    focusTarget.x = 0; focusTarget.y = 0; focusTarget.z = 0;
    if (avatarTarget) avatarTarget.set(0.15, 0, 1.0);
    userInteracted = 0;
  }

  function setAutoRotate(v) {
    autoRotate = !!v;
  }

  function celebrate() {
    if (!ready) return;
    celebrateTimer = 2.4;
    const colors = ['#ff8fab', '#ffd166', '#54b6a7', '#5b8def', '#f08c2e', '#c7a6ff'];
    for (let i = 0; i < 30; i++) {
      const g = new THREE.Group();
      const c = colors[i % colors.length];
      const b = addSphere(g, 0.17, c, 0, 0, 0, { rough: 0.6 });
      b.scale.set(1, 1.25, 1); b.castShadow = false;
      const string = addCyl(g, 0.012, 0.012, 0.38, '#fff8ef', 0, -0.36, 0, 4, { rough: 0.8 });
      string.castShadow = false;
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.random() * 4.2;
      g.position.set(Math.cos(a) * r, 0.4 + Math.random() * 2.2, Math.sin(a) * r);
      g.userData = { vy: 0.014 + Math.random() * 0.012, phase: Math.random() * 6.28, seed: a, life: 0 };
      world.add(g);
      balloons.push(g);
    }
  }

  /* ---------------- 每帧渲染 ---------------- */
  function animate(now) {
    if (!ready) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - clock.last) / 1000 || 0.016);
    clock.last = now; clock.t += dt;
    const t = clock.t;

    // 闲置自动旋转
    if (autoRotate && !dragging && !reducedMotion && (now - userInteracted > 4500)) {
      orbit.targetTheta += dt * 0.075;
    }
    orbit.theta += (orbit.targetTheta - orbit.theta) * Math.min(1, dt * 7);
    orbit.phi += (orbit.targetPhi - orbit.phi) * Math.min(1, dt * 7);
    orbit.radius += (orbit.targetRadius - orbit.radius) * Math.min(1, dt * 6);
    focusOffset.x += (focusTarget.x - focusOffset.x) * Math.min(1, dt * 3.2);
    focusOffset.y += (focusTarget.y - focusOffset.y) * Math.min(1, dt * 3.2);
    focusOffset.z += (focusTarget.z - focusOffset.z) * Math.min(1, dt * 3.2);

    const cx = focusOffset.x, cy = 1.75 + focusOffset.y, cz = focusOffset.z;
    const cp = Math.cos(orbit.phi), sp = Math.sin(orbit.phi);
    camera.position.set(cx + orbit.radius * cp * Math.sin(orbit.theta), cy + orbit.radius * sp, cz + orbit.radius * cp * Math.cos(orbit.theta));
    camera.lookAt(cx, cy, cz);

    // 世界轻微浮动
    world.position.y = Math.sin(t * 0.55) * 0.12;
    world.rotation.z = Math.sin(t * 0.33) * 0.008;

    // 树、花轻微摇摆
    treeEntries.forEach(function (tr, i) {
      tr.rotation.z = Math.sin(t * 0.9 + tr.userData.phase) * 0.012;
    });

    // 旗帜飘动
    if (flagMesh) {
      const pos = flagMesh.geometry.attributes.position;
      const base = flagMesh.userData.baseX;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const k = (x + 0.475) / 0.95;
        pos.setZ(i, Math.sin(t * 4 + k * 5.2) * 0.085 * k);
      }
      pos.needsUpdate = true;
      flagMesh.geometry.computeVertexNormals();
    }
    // 钟表指针
    if (clockHand) clockHand.rotation.z = -t * 0.25;
    // 太阳光晕
    if (sunGlow) {
      const s = 1 + Math.sin(t * 1.7) * 0.06;
      sunGlow.scale.setScalar(s);
    }

    // 云朵漂移
    world.children.forEach(function (o) {
      if (o.userData && o.userData.phase !== undefined && o.userData.baseX !== undefined) {
        o.position.x = o.userData.baseX + Math.sin(t * 0.12 + o.userData.phase) * 0.5;
      }
    });

    // 区域弹跳
    Object.keys(zoneGroups).forEach(function (k) {
      const g = zoneGroups[k];
      if (g.userData.pop > 0) {
        g.userData.pop = Math.max(0, g.userData.pop - dt * 2.6);
        const p = g.userData.pop;
        const sc = 1 + Math.sin((1 - p) * Math.PI) * 0.035;
        g.scale.setScalar(sc);
      } else if (g.scale.x !== 1) {
        g.scale.setScalar(1);
      }
    });

    // 学生移动与走路摆动
    let moving = false;
    if (avatar && avatarTarget) {
      const dx = avatarTarget.x - avatar.position.x, dz = avatarTarget.z - avatar.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.045) {
        const speed = 2.4;
        const step = Math.min(dist, speed * dt);
        avatar.position.x += dx / dist * step;
        avatar.position.z += dz / dist * step;
        const targetRot = Math.atan2(dx, dz);
        let diff = targetRot - avatar.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        avatar.rotation.y += diff * Math.min(1, dt * 8);
        moving = true;
      }
      avatarWalkPhase += dt * (moving ? 10 : 2.2);
      const swing = moving ? Math.sin(avatarWalkPhase) * 0.55 : Math.sin(t * 1.6) * 0.04;
      if (avatarParts) {
        avatarParts.legs[0].rotation.x = swing;
        avatarParts.legs[1].rotation.x = -swing;
        avatarParts.arms[0].rotation.x = -swing * 0.8;
        avatarParts.arms[1].rotation.x = swing * 0.8;
      }
      let jumpY = 0;
      if (celebrateTimer > 0) {
        celebrateTimer = Math.max(0, celebrateTimer - dt);
        jumpY = Math.abs(Math.sin(t * 7.5)) * 0.28;
      }
      avatar.position.y = jumpY;
      if (avatar.rotation.y < -Math.PI) avatar.rotation.y += Math.PI * 2;
      if (avatar.rotation.y > Math.PI) avatar.rotation.y -= Math.PI * 2;
    }

    // 气球
    if (balloons.length) {
      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        b.userData.life += dt;
        b.position.y += b.userData.vy;
        b.position.x += Math.sin(t * 1.6 + b.userData.phase) * 0.008;
        b.rotation.z = Math.sin(t * 2 + b.userData.phase) * 0.12;
        if (b.userData.life > 9 || b.position.y > 12) {
          world.remove(b); balloons.splice(i, 1);
        }
      }
    }

    renderer.render(scene, camera);
    updateOverlayPositions();
  }

  function projectToDom(vec, out) {
    labelVec.copy(vec);
    world.updateMatrixWorld();
    if (vec.isVector3 && vec.userData === undefined) { /* noop */ }
    labelVec.project(camera);
    const w = dom.clientWidth, h = dom.clientHeight;
    out.x = (labelVec.x * 0.5 + 0.5) * w;
    out.y = (-labelVec.y * 0.5 + 0.5) * h;
    out.visible = labelVec.z < 1 && labelVec.z > -1 && out.x > -30 && out.x < w + 30 && out.y > -20 && out.y < h + 20;
    return out;
  }

  const tmpOut = { x: 0, y: 0, visible: false };
  const tmpVec = { x: 0, y: 0, z: 0 };

  function updateOverlayPositions() {
    if (!dom) return;
    // 标签
    Object.keys(zoneLabels).forEach(function (zone) {
      const el = zoneLabels[zone];
      const anchor = zoneAnchors[zone];
      if (!anchor) return;
      tmpVec.x = anchor.x; tmpVec.y = anchor.y + world.position.y; tmpVec.z = anchor.z;
      projectToDom(tmpVec, tmpOut);
      if (!tmpOut.visible) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; return; }
      el.style.opacity = '1'; el.style.pointerEvents = 'auto';
      el.style.transform = 'translate(-50%, -50%) translate3d(' + tmpOut.x.toFixed(1) + 'px,' + tmpOut.y.toFixed(1) + 'px,0)';
    });
    // 学生气泡
    if (bubbleEl && avatar) {
      const sc = avatar.scale.y;
      tmpVec.x = avatar.position.x;
      tmpVec.y = avatar.position.y + 1.95 * sc + 0.35;
      tmpVec.z = avatar.position.z;
      projectToDom(tmpVec, tmpOut);
      if (tmpOut.visible) {
        bubbleEl.style.transform = 'translate(-50%, -100%) translate3d(' + tmpOut.x.toFixed(1) + 'px,' + tmpOut.y.toFixed(1) + 'px,0)';
      }
    }
  }

  window.Campus3D = {
    init: init, setState: setState, focusZone: focusZone, setBubble: setBubble,
    resetView: resetView, setAutoRotate: setAutoRotate, celebrate: celebrate, pulse: pulse,
    isReady: function () { return ready; }
  };
})();