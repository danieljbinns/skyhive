// Skyhive 3D tower (three.js). Loaded lazily by script.js so the UI still works without WebGL.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const FH = 1.15;            // floor height
const LOBBY_H = 2.1;

function floorDims(n) {      // gentle setbacks every few floors
  if (n >= 13) return [5.2, 3.8];
  if (n >= 8) return [6.0, 4.4];
  return [6.8, 5.0];
}
function floorY(n) { return n === 0 ? LOBBY_H / 2 : LOBBY_H + (n - 1) * FH + FH / 2; }

function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function windowTexture({ w = 1024, h = 128, cols = 26, seed = 'x', lit = 0.6, accent = '#ffd166', sign = '', vacant = false, lobby = false }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const r = rng(seed);
  const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#0b1230'); grad.addColorStop(1, '#060a1c');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const pad = 6, cw = (w - pad * 2) / cols;
  for (let i = 0; i < cols; i++) {
    const x = pad + i * cw + 2, y = 14, ww = cw - 4, hh = h - 30;
    let col;
    if (vacant) col = r() < 0.08 ? 'rgba(255,209,102,0.35)' : 'rgba(40,52,95,0.55)';
    else if (lobby) col = r() < 0.5 ? 'rgba(255,214,150,0.55)' : 'rgba(255,190,110,0.35)';
    else { const p = r(); col = p < lit * 0.75 ? 'rgba(255,224,160,' + (0.65 + r() * 0.35) + ')' : p < lit ? hexA(accent, 0.55 + r() * 0.35) : 'rgba(30,42,82,' + (0.5 + r() * 0.3) + ')'; }
    g.fillStyle = col; g.fillRect(x, y, ww, hh);
    if (!vacant && r() < 0.25) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + ww * 0.15, y + hh * 0.55, ww * 0.25, hh * 0.45); } // silhouettes
  }
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 10, w, 10);
  if (sign) {
    g.font = '700 ' + Math.round(h * 0.34) + 'px system-ui, -apple-system, Segoe UI, sans-serif';
    const tw = Math.min(g.measureText(sign).width + 40, w * 0.7), sx = (w - tw) / 2, sy = h * 0.22, sh = h * 0.5;
    g.fillStyle = 'rgba(5,8,20,0.82)'; roundRect(g, sx, sy, tw, sh, 10); g.fill();
    g.strokeStyle = accent; g.lineWidth = 3; roundRect(g, sx, sy, tw, sh, 10); g.stroke();
    g.fillStyle = accent; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = accent; g.shadowBlur = 12;
    g.fillText(sign, w / 2, sy + sh / 2 + 1, tw - 24);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function cityTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); const r = rng('citytex');
  g.fillStyle = '#0d1430'; g.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 250; y += 12) for (let x = 6; x < 122; x += 14) {
    const p = r(); g.fillStyle = p < 0.22 ? 'rgba(255,214,150,' + (0.5 + r() * 0.5) + ')' : p < 0.28 ? 'rgba(140,180,255,0.6)' : 'rgba(40,52,95,0.6)';
    g.fillRect(x, y, 8, 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a.toFixed(2) + ')'; }

export function createTower(canvas, opts) {
  const onPick = opts.onPick || (() => {}), onFloorChange = opts.onFloorChange || (() => {}), onArrive = opts.onArrive || (() => {});
  const mobileQ = matchMedia('(max-width: 820px)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobileQ.matches ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070b1a');
  scene.fog = new THREE.FogExp2('#0a1030', 0.018);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(18, 10, 22);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 7; controls.maxDistance = 60; controls.maxPolarAngle = Math.PI * 0.49; controls.minPolarAngle = Math.PI * 0.12;
  controls.enablePan = false; controls.autoRotate = true; controls.autoRotateSpeed = 0.6;
  controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.9;
  controls.target.set(0, 4, 0);

  // lights
  scene.add(new THREE.HemisphereLight('#8fa6ff', '#120c20', 0.55));
  const moon = new THREE.DirectionalLight('#c9d4ff', 1.1); moon.position.set(-20, 40, 15); scene.add(moon);
  const warm = new THREE.PointLight('#ffb347', 30, 30, 2); warm.position.set(0, 1.5, 6); scene.add(warm);

  // sky: stars + moon disc
  {
    const N = 1400, pos = new Float32Array(N * 3), r = rng('stars');
    for (let i = 0; i < N; i++) { const th = r() * Math.PI * 2, ph = Math.acos(1 - r() * 0.95), R = 180; pos[i * 3] = R * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = R * Math.cos(ph) + 10; pos[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfd8ff', size: 0.7, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.85 })));
    const m = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({ color: '#fff3d1', fog: false }));
    m.position.set(-70, 80, -110); m.lookAt(0, 0, 0); scene.add(m);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.08, fog: false }));
    halo.position.copy(m.position).multiplyScalar(1.01); halo.lookAt(0, 0, 0); scene.add(halo);
  }

  // ground + city
  {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), new THREE.MeshStandardMaterial({ color: '#0a0f24', roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const grid = new THREE.GridHelper(160, 64, '#1d2a5c', '#121a3d'); grid.position.y = 0.01; grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ color: '#141b3c', roughness: 0.6, metalness: 0.3 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; scene.add(plaza);
    const ring = new THREE.Mesh(new THREE.RingGeometry(8.7, 9, 64), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.35 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; scene.add(ring);

    const tex = cityTexture(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshStandardMaterial({ color: '#2a3460', map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.7 });
    const count = mobileQ.matches ? 90 : 160;
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, count);
    const r = rng('city2'), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let k = 0;
    while (k < count) {
      const ang = r() * Math.PI * 2, dist = 16 + Math.pow(r(), 0.7) * 70;
      const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
      if (dist < 24 && r() < 0.6) continue; // keep the tower's surroundings open
      const h = 2 + Math.pow(r(), 2) * (dist < 30 ? 9 : 16), w = 2 + r() * 3.5, d = 2 + r() * 3.5;
      p.set(x, h / 2, z); s.set(w, h, d); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.round(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.2);
      m4.compose(p, q, s); inst.setMatrixAt(k++, m4);
    }
    scene.add(inst);
  }

  // tower
  const tower = new THREE.Group(); scene.add(tower);
  let floorMeshes = [], floorsData = [], topY = 10, outline = null, crownLight = null, beacon = null;
  const shaftGroup = new THREE.Group(); scene.add(shaftGroup);
  let car = null, carTargetY = floorY(0), carY = floorY(0);
  const glow = new THREE.PointLight('#ffd166', 0, 9, 2); scene.add(glow);

  const slabMat = new THREE.MeshStandardMaterial({ color: '#1b2246', metalness: 0.8, roughness: 0.35 });
  const matCache = [];
  function disposeTower() {
    tower.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    matCache.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); matCache.length = 0;
    tower.clear(); shaftGroup.clear(); floorMeshes = [];
  }

  function build(floors) {
    disposeTower(); floorsData = floors;
    floors.forEach(f => {
      const n = f.n, isLobby = f.type === 'lobby', vacant = f.type === 'vacant';
      const [W, D] = isLobby ? [7.6, 5.8] : floorDims(n);
      const h = isLobby ? LOBBY_H : FH, y = floorY(n);
      const accent = f.company ? f.company.color : vacant ? '#ffd166' : '#ffe2aa';
      const seed = f.company ? f.company.slug : 'f' + n;
      const sign = isLobby ? 'SKYHIVE' : vacant ? 'FOR LEASE · FLOOR ' + n : f.company.name;
      const front = windowTexture({ seed, accent, sign, vacant, lobby: isLobby, h: isLobby ? 192 : 128, lit: f.company && f.company.tenant ? 0.8 : 0.6 });
      const side = windowTexture({ w: 512, cols: 14, seed: seed + 's', accent, vacant, lobby: isLobby, h: isLobby ? 192 : 128 });
      const back = windowTexture({ seed: seed + 'b', accent, vacant, lobby: isLobby, h: isLobby ? 192 : 128 });
      const mk = (t) => { const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: vacant ? 0.5 : isLobby ? 0.6 : 0.95, roughness: 0.25, metalness: 0.55 }); matCache.push(m); return m; };
      const mats = [mk(side), mk(side), slabMat, slabMat, mk(front), mk(back)];
      const band = new THREE.Mesh(new THREE.BoxGeometry(W, h * 0.86, D), mats);
      band.position.y = y; band.userData.n = n; tower.add(band); floorMeshes.push(band);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.18, h * 0.14, D + 0.18), slabMat);
      slab.position.y = y - h / 2 + h * 0.07; slab.userData.n = n; tower.add(slab); floorMeshes.push(slab);
      // accent fins on the corners
      const finMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: vacant ? 0.25 : 0.6, roughness: 0.4 }); matCache.push(finMat);
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 0.86, 0.08), finMat);
        fin.position.set(sx * (W / 2 + 0.02), y, sz * (D / 2 + 0.02)); tower.add(fin);
      }
      if (vacant) {
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.05, h * 0.9, D + 0.05)), new THREE.LineDashedMaterial({ color: '#ffd166', dashSize: 0.25, gapSize: 0.15 }));
        e.computeLineDistances(); e.position.y = y; tower.add(e);
      }
      if (isLobby) {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.4), new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb347', emissiveIntensity: 0.8 }));
        canopy.position.set(0, 1.35, D / 2 + 0.7); tower.add(canopy);
      }
    });
    // crown
    const last = floors[floors.length - 1];
    topY = floorY(last.n) + FH / 2;
    const [W, D] = floorDims(last.n + 1);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.9, D * 0.8), new THREE.MeshStandardMaterial({ color: '#121838', metalness: 0.9, roughness: 0.3 }));
    crown.position.y = topY + 0.45; tower.add(crown);
    const band = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.1, D * 0.82), new THREE.MeshBasicMaterial({ color: '#ffd166' }));
    band.position.y = topY + 0.85; tower.add(band);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 4.5, 8), new THREE.MeshStandardMaterial({ color: '#8892c0', metalness: 0.9, roughness: 0.3 }));
    mast.position.y = topY + 0.9 + 2.25; tower.add(mast);
    beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshBasicMaterial({ color: '#ff3355' }));
    beacon.position.y = topY + 0.9 + 4.5; tower.add(beacon);
    crownLight = new THREE.PointLight('#ff3355', 4, 6); crownLight.position.copy(beacon.position); tower.add(crownLight);

    // glass elevator shaft on the right side
    const [W0] = floorDims(1);
    const sx = W0 / 2 + 0.75, shaftH = topY;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.1, shaftH, 1.1), new THREE.MeshPhysicalMaterial({ color: '#8fb3ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, depthWrite: false }));
    shaft.position.set(sx, shaftH / 2, 0); shaftGroup.add(shaft);
    const rails = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, shaftH, 1.1)), new THREE.LineBasicMaterial({ color: '#6c7cc7', transparent: true, opacity: 0.6 }));
    rails.position.copy(shaft.position); shaftGroup.add(rails);
    car = new THREE.Mesh(new THREE.BoxGeometry(0.9, FH * 0.8, 0.9), new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb347', emissiveIntensity: 1.3, transparent: true, opacity: 0.92 }));
    car.position.set(sx, carY, 0); shaftGroup.add(car);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 4), new THREE.MeshBasicMaterial({ color: '#c0c8f0' }));
    cable.name = 'cable'; shaftGroup.add(cable);
    // the outline used for the selected floor
    outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ffd166', transparent: true, opacity: 1 }));
    tower.add(outline); setOutline(current);
    controls.maxDistance = Math.max(60, fitDist() * 1.4);
    if (!built) { built = true; overview(true); }
  }
  let built = false;

  // drones = agents carrying finished jobs between floors
  const drones = [];
  {
    const geo = new THREE.SphereGeometry(0.07, 8, 8);
    const n = mobileQ.matches ? 14 : 26, r = rng('drones');
    for (let i = 0; i < n; i++) {
      const col = ['#ffd166', '#7aa2ff', '#3ddc97', '#ff8db4'][i % 4];
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col }));
      m.userData = { r: 4.5 + r() * 3, sp: (0.15 + r() * 0.35) * (r() < 0.5 ? -1 : 1), ph: r() * Math.PI * 2, y0: r(), y1: r(), t: r() };
      scene.add(m); drones.push(m);
    }
  }

  let current = 0;
  function setOutline(n) {
    if (!outline) return;
    const f = floorsData.find(x => x.n === n) || floorsData[0]; if (!f) return;
    const [W, D] = f.type === 'lobby' ? [7.6, 5.8] : floorDims(n); const h = f.type === 'lobby' ? LOBBY_H : FH;
    outline.scale.set(W + 0.3, h * 0.95, D + 0.3); outline.position.y = floorY(n);
    outline.material.color.set(f.company ? f.company.color : '#ffd166');
  }

  // camera animation
  let anim = null;
  function tween(toTarget, toDist, ms, done) {
    const fromT = controls.target.clone(), fromP = camera.position.clone();
    const dir = fromP.clone().sub(fromT); const fromD = dir.length(); dir.normalize();
    const t0 = performance.now();
    anim = (now) => {
      let k = Math.min(1, (now - t0) / ms); k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      controls.target.lerpVectors(fromT, toTarget, k);
      const d = fromD + (toDist - fromD) * k;
      camera.position.copy(controls.target).addScaledVector(dir, d);
      camera.position.y = THREE.MathUtils.lerp(fromP.y, toTarget.y + d * 0.28, k);
      if (k >= 1) { anim = null; done && done(); }
    };
  }

  function goTo(n, { fly = true } = {}) {
    current = n; setOutline(n); carTargetY = floorY(n);
    controls.autoRotate = false; resumeLater();
    const dist = Math.min(Math.max(14, camera.position.distanceTo(controls.target)), 26);
    if (fly) tween(new THREE.Vector3(0, floorY(n), 0), dist, 1100);
  }
  function enterOffice(n, done) {
    goTo(n, { fly: false });
    // swing around to the front of the floor, close up
    const target = new THREE.Vector3(0, floorY(n), 0);
    const fromP = camera.position.clone(), fromT = controls.target.clone(), t0 = performance.now(), ms = 1000;
    const endP = new THREE.Vector3(1.8, floorY(n) + 0.6, 7.2);
    anim = (now) => {
      let k = Math.min(1, (now - t0) / ms); k = 1 - Math.pow(1 - k, 3);
      controls.target.lerpVectors(fromT, target, k); camera.position.lerpVectors(fromP, endP, k);
      if (k >= 1) { anim = null; done && done(); }
    };
  }
  function fitDist() {
    const w = innerWidth, h = innerHeight, panel = document.getElementById('panel');
    const pr = panel ? panel.getBoundingClientRect() : { width: 0, height: 0 };
    const effH = mobileQ.matches ? Math.max(0.35, (h - Math.min(pr.height, h * 0.6)) / h) : 1;
    const effW = mobileQ.matches ? 1 : Math.max(0.4, (w - pr.width - 14) / w);
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), aspect = w / h;
    const dV = ((topY + 6) / 2) / t / effH, dH = (13 / 2) / (t * aspect * effW);
    return Math.max(dV, dH) * 1.02;
  }
  function leaveOffice() { tween(new THREE.Vector3(0, floorY(current), 0), 18, 900); }
  function overview(instant) {
    const tgt = new THREE.Vector3(0, topY * 0.5, 0), d = fitDist();
    if (instant) { controls.target.copy(tgt); camera.position.set(0.62, 0.3, 0.72).normalize().multiplyScalar(d).add(tgt); return; }
    tween(tgt, d, 1200);
  }

  let resumeTimer = null;
  function resumeLater() { clearTimeout(resumeTimer); resumeTimer = setTimeout(() => { controls.autoRotate = !anim && !document.body.classList.contains('in-office'); }, 12000); }
  controls.addEventListener('start', () => { controls.autoRotate = false; anim = null; resumeLater(); opts.onInteract && opts.onInteract(); });

  // picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved > 7) return;
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(floorMeshes, false)[0];
    if (hit) onPick(hit.object.userData.n);
  });
  let hoverN = -1;
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || down) return;
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(floorMeshes, false)[0];
    const n = hit ? hit.object.userData.n : -1;
    if (n !== hoverN) { hoverN = n; canvas.style.cursor = n >= 0 ? 'pointer' : 'grab'; opts.onHover && opts.onHover(n); }
  });

  // layout: keep the tower centred in the part of the screen the panel doesn't cover
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const panel = document.getElementById('panel');
    let ox = 0, oy = 0;
    if (panel && !document.body.classList.contains('in-office')) {
      const r = panel.getBoundingClientRect();
      if (mobileQ.matches) oy = Math.min(r.height, h * 0.6) / 2 - 24; else ox = (r.width + 14) / 2;
    }
    camera.setViewOffset(w, h, ox, oy, w, h);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); new ResizeObserver(resize).observe(document.getElementById('panel'));

  let lastFloor = -1, arrived = true, running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });
  const clock = new THREE.Clock();
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (anim) anim(performance.now());
    if (car) {
      const diff = carTargetY - carY, step = Math.sign(diff) * Math.min(Math.abs(diff), dt * (2.2 + Math.abs(diff) * 1.6));
      carY += step; car.position.y = carY;
      const cable = shaftGroup.getObjectByName('cable');
      if (cable) { const len = Math.max(0.01, topY - carY - FH * 0.4); cable.scale.y = len; cable.position.set(car.position.x, carY + FH * 0.4 + len / 2, 0); }
      const fl = nearestFloor(carY);
      if (fl !== lastFloor) { lastFloor = fl; onFloorChange(fl, Math.abs(diff) < 0.01 ? 0 : Math.sign(diff)); }
      if (Math.abs(diff) < 0.005 && !arrived) { arrived = true; onArrive(current); onFloorChange(current, 0); }
      if (Math.abs(diff) >= 0.005) arrived = false;
      glow.position.set(car.position.x, carY, 0.8); glow.intensity = 3 + Math.sin(t * 3) * 0.6;
    }
    if (outline) outline.material.opacity = 0.55 + Math.sin(t * 4) * 0.45;
    if (beacon) { const on = Math.sin(t * 3) > 0.3; beacon.visible = on; crownLight.intensity = on ? 5 : 0; }
    for (const d of drones) {
      const u = d.userData; u.t += dt * Math.abs(u.sp) * 0.18; if (u.t > 1) { u.t = 0; u.y0 = u.y1; u.y1 = Math.random(); }
      const k = u.t < 0.5 ? 2 * u.t * u.t : 1 - Math.pow(-2 * u.t + 2, 2) / 2;
      const yy = (u.y0 + (u.y1 - u.y0) * k) * topY, a = u.ph + t * u.sp;
      d.position.set(Math.cos(a) * u.r, yy + 0.4, Math.sin(a) * u.r * 0.8);
    }
    controls.update();
    renderer.render(scene, camera);
  }
  function nearestFloor(y) { if (y < LOBBY_H) return 0; return Math.max(1, Math.min(floorsData.length - 1, Math.round((y - LOBBY_H - FH / 2) / FH) + 1)); }

  resize(); loop();
  return { build, goTo, enterOffice, leaveOffice, overview, resize, floorY, renderer, get current() { return current; }, setAutoRotate: v => { controls.autoRotate = v; } };
}
