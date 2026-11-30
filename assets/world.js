// Roamulus: the 3D opening. A lone campervan on a hillside, night turning to dawn as you scroll.
// Everything is drawn in code: no models or textures to download.
import * as THREE from './vendor/three.module.min.js';

// ---------- small helpers ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.min(1, Math.max(0, t));
const smooth = t => t * t * (3 - 2 * t);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// value noise + fbm, enough for rolling hills
const P = new Uint8Array(512); { const r = rng(7); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const grad = (h, x, y) => ((h & 1) ? x : -x) + ((h & 2) ? y : -y);
function noise(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
  const a = P[X] + Y, b = P[X + 1] + Y;
  return lerp(lerp(grad(P[a], x, y), grad(P[b], x - 1, y), u), lerp(grad(P[a + 1], x, y - 1), grad(P[b + 1], x - 1, y - 1), u), v);
}
function fbm(x, y) { let f = 0, a = .5, k = 1; for (let i = 0; i < 5; i++) { f += a * noise(x * k, y * k); k *= 2.03; a *= .5; } return f; }

// The road: a gentle S from the van's hill off towards the far valley.
const roadPts = [[-6, 30], [0, 12], [6, -8], [2, -34], [-14, -62], [-10, -95], [8, -130], [30, -175], [40, -230]].map(([x, z]) => new THREE.Vector2(x, z));
const roadCurve2 = new THREE.SplineCurve(roadPts);
const roadSamples = roadCurve2.getSpacedPoints(400);
function distToRoad(x, z) { let d = 1e9; for (let i = 0; i < roadSamples.length; i += 2) { const p = roadSamples[i]; const dx = p.x - x, dz = p.y - z; const dd = dx * dx + dz * dz; if (dd < d) d = dd; } return Math.sqrt(d); }

const VAN = new THREE.Vector3(11, 0, 4); // the camp spot, beside the road
function height(x, z) {
  let h = fbm(x * .012, z * .012) * 34 + fbm(x * .05 + 9, z * .05) * 4;
  h += Math.max(0, (-z - 60) * .12); // land rises into the distance
  const dr = distToRoad(x, z); h = lerp(h * .25 + 1, h, smooth(clamp01((dr - 4) / 16))); // the road runs along a flattened valley
  const dv = Math.hypot(x - VAN.x, z - VAN.z); h = lerp(height.camp ?? h, h, smooth(clamp01((dv - 7) / 10))); // a level pitch for the van
  return h;
}
height.camp = undefined;

// ---------- the world ----------
export function createWorld(canvas, { onProgressLoad } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x1a2730, .014);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(38, 1, .5, 900);

  // sky dome with a soft sun
  const skyU = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunAmt: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunAmt; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y*1.6+0.08,0.0,1.0); vec3 c = mix(horizon, top, pow(h,0.7));
        float s = max(dot(normalize(vDir), normalize(sunDir)),0.0); c += sunCol * (pow(s,4000.0)*1.4 + pow(s,24.0)*0.3) * sunAmt;
        gl_FragColor = vec4(c,1.0); }`
  }));
  scene.add(sky);

  // stars, fading out at dawn
  const starGeo = new THREE.BufferGeometry(); { const r = rng(3), a = []; for (let i = 0; i < 1400; i++) { const t = r() * Math.PI * 2, y = .12 + r() * .88, rr = Math.sqrt(1 - y * y); a.push(Math.cos(t) * rr * 650, y * 650, Math.sin(t) * rr * 650); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff3d6, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  scene.add(stars);

  // lights
  const hemi = new THREE.HemisphereLight(0x9fb7c4, 0x1b241f, .5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd9a8, 0); scene.add(sun, sun.target);
  const moon = new THREE.DirectionalLight(0x9cc0e0, .8); moon.position.set(60, 120, 90); scene.add(moon);

  // terrain
  height.camp = undefined; height.camp = height(VAN.x, VAN.z);
  const SIZE = 520, SEG = 180;
  const tg = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -110);
  const pos = tg.attributes.position, col = [];
  const cLow = new THREE.Color(0x3c4a32), cHigh = new THREE.Color(0x6b6f5a), cRoad = new THREE.Color(0x2c2f2c), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z); pos.setY(i, y);
    tmp.copy(cLow).lerp(cHigh, clamp01((y - 6) / 30)); const dr = distToRoad(x, z); if (dr < 4.5) tmp.lerp(cRoad, .5);
    const n = fbm(x * .2, z * .2) * .18; tmp.offsetHSL(0, 0, n * .3); col.push(tmp.r, tmp.g, tmp.b);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  scene.add(terrain);

  // road ribbon with a dashed gold centre line
  {
    const pts = roadCurve2.getSpacedPoints(300), L = [], R = [], uv = [], v = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
      const dx = q.x - o.x, dz = q.y - o.y, len = Math.hypot(dx, dz) || 1, nx = -dz / len * 2.6, nz = dx / len * 2.6;
      for (const s of [-1, 1]) { const x = p.x + nx * s, z = p.y + nz * s; v.push(x, height(x, z) + .12, z); uv.push(s < 0 ? 0 : 1, i / 6); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#2e312f'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#d6a24a'; x.fillRect(30, 0, 4, 64);
    const tex = new THREE.CanvasTexture(c); tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })));
  }

  // pines, as one instanced mesh
  {
    const cone = new THREE.ConeGeometry(1, 1, 7, 1); cone.translate(0, .5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1f3128, flatShading: true, roughness: 1 });
    const N = 2600, trees = new THREE.InstancedMesh(cone, mat, N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const r = rng(11); let n = 0, tries = 0; const tint = new THREE.Color();
    while (n < N && tries++ < 40000) {
      const x = (r() - .5) * SIZE, z = -110 + (r() - .5) * SIZE;
      if (distToRoad(x, z) < 7 || Math.hypot(x - VAN.x, z - VAN.z) < 14) continue;
      { const dx = x - VAN.x, dz = z - VAN.z, d = Math.hypot(dx, dz); if (d < 110 && dx > -10 && dz > -12 && (dx + dz) / (d || 1) > .55) continue; } // the camera's sightline
      if (x > 34 && z > 30) continue; // nothing right in front of the opening shot
      if (fbm(x * .02 + 40, z * .02) < -.05) continue; // clearings
      const y = height(x, z), h = 6 + r() * 9; p.set(x, y - .3, z); s.set(h * (.28 + r() * .08), h, h * (.28 + r() * .08)); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      trees.setMatrixAt(n, m.compose(p, q, s)); trees.setColorAt(n, tint.setHSL(.38 + r() * .06, .22, .13 + r() * .07)); n++;
    }
    trees.count = n; scene.add(trees);
  }

  // the van: simple shapes, warm windows
  const van = new THREE.Group();
  {
    const body = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: .55, metalness: .1 });
    const lower = new THREE.MeshStandardMaterial({ color: 0x1d4a50, roughness: .5, metalness: .15 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: .7 });
    const glow = new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xffa23c, emissiveIntensity: 2.2 });
    const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); van.add(o); return o; };
    add(new THREE.BoxGeometry(6.2, 2.5, 2.3), body, 0, 2.15, 0);
    add(new THREE.BoxGeometry(6.22, .8, 2.32), lower, 0, 1.1, 0);
    add(new THREE.BoxGeometry(1.5, 1.4, 2.2), body, 3.75, 1.45, 0).geometry.translate(0, 0, 0);
    const nose = add(new THREE.BoxGeometry(1.2, 1.1, 2.18), body, 3.6, 2.55, 0); nose.rotation.z = -.55;
    add(new THREE.BoxGeometry(4.4, .25, 1.9), dark, -.4, 3.5, 0); // roof rack
    add(new THREE.BoxGeometry(1.4, .8, .05), glow, -1.9, 2.55, 1.17); add(new THREE.BoxGeometry(1.8, .8, .05), glow, .2, 2.55, 1.17);
    add(new THREE.BoxGeometry(.9, 1.8, .05), glow, 1.9, 2.1, 1.17); // open sliding door
    add(new THREE.BoxGeometry(1.4, .8, .05), glow, -1.9, 2.55, -1.17); add(new THREE.BoxGeometry(1.8, .8, .05), glow, .2, 2.55, -1.17);
    add(new THREE.BoxGeometry(.05, .9, 1.9), dark, 4.1, 2.45, 0).rotation.z = -.55; // windscreen
    for (const [x, z] of [[-2, 1.05], [2.6, 1.05], [-2, -1.05], [2.6, -1.05]]) { const w = add(new THREE.CylinderGeometry(.55, .55, .4, 18), dark, x, .55, z); w.rotation.x = Math.PI / 2; }
    const lamp = new THREE.PointLight(0xffa64a, 18, 26, 1.6); lamp.position.set(1, 2.4, 3); van.add(lamp);
    // a lantern and a string of lights to the tree line
    add(new THREE.BoxGeometry(.25, .4, .25), glow, 2.4, .3, 3.4);
    for (let i = 0; i < 9; i++) { const t = i / 8; add(new THREE.SphereGeometry(.09, 6, 6), glow, 3 + t * 5, 3.2 - Math.sin(t * Math.PI) * .8 - t * .6, 1.4 + t * 2.4); }
    van.position.set(VAN.x, height.camp, VAN.z); van.rotation.y = .5;
    scene.add(van);
  }

  // drifting mist: soft sprites
  const mist = new THREE.Group();
  {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c), r = rng(5);
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xcfdcdc, transparent: true, depthWrite: false, opacity: .35 }));
      const px = (r() - .5) * 220, pz = 20 - r() * 260; m.position.set(px, height(px, pz) + 2 + r() * 6, pz); const s = 30 + r() * 50; m.scale.set(s, s * .35, 1); m.userData.speed = .2 + r() * .4; mist.add(m);
    }
    scene.add(mist);
  }

  // ---------- the camera's route, keyed to scroll ----------
  const camPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(58, 30, 62), new THREE.Vector3(42, 18, 44), new THREE.Vector3(32, 11, 31), new THREE.Vector3(27, 7.5, 24),
    new THREE.Vector3(-4, 8, 20), new THREE.Vector3(-10, 15, 6), new THREE.Vector3(-6, 26, -8)
  ]);
  const lookPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(11, 4, 4), new THREE.Vector3(11, 3, 4), new THREE.Vector3(11, 2.6, 4), new THREE.Vector3(11, 2.4, 4),
    new THREE.Vector3(8, 2, -6), new THREE.Vector3(4, 6, -80), new THREE.Vector3(20, 12, -200)
  ]);

  // night → dawn → morning palettes
  const C = (h) => new THREE.Color(h);
  const keys = [
    { t: 0, top: C(0x0c1724), hor: C(0x3f5262), fog: C(0x354452), fogD: .0105, sun: 0, hemi: .7, stars: 1, exp: 1.05, mist: .4 },
    { t: .45, top: C(0x223450), hor: C(0x7a6670), fog: C(0x5a5760), fogD: .0095, sun: .5, hemi: .75, stars: .35, exp: 1.05, mist: .3 },
    { t: .75, top: C(0x395a78), hor: C(0xe0a27a), fog: C(0xb98e74), fogD: .009, sun: 1.6, hemi: .7, stars: 0, exp: 1.08, mist: .2 },
    { t: 1, top: C(0x6f9cc0), hor: C(0xf3d3a6), fog: C(0xd8c2a4), fogD: .0055, sun: 2.4, hemi: .95, stars: 0, exp: 1.12, mist: .08 },
  ];
  function palette(t) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], k = smooth(clamp01((t - a.t) / (b.t - a.t)));
    skyU.top.value.copy(a.top).lerp(b.top, k); skyU.horizon.value.copy(a.hor).lerp(b.hor, k);
    fog.color.copy(a.fog).lerp(b.fog, k); fog.density = lerp(a.fogD, b.fogD, k);
    sun.intensity = lerp(a.sun, b.sun, k); hemi.intensity = lerp(a.hemi, b.hemi, k); stars.material.opacity = lerp(a.stars, b.stars, k);
    renderer.toneMappingExposure = lerp(a.exp, b.exp, k);
    const m = lerp(a.mist, b.mist, k); mist.children.forEach(s => s.material.opacity = m);
    // sun rises behind the far valley
    const el = lerp(-.08, .32, t); sun.position.set(40, 300 * el + 10, -300); sun.target.position.set(0, 0, 0);
    skyU.sunDir.value.set(.12, el, -1).normalize(); skyU.sunCol.value.set(0xffc98a); skyU.sunAmt.value = clamp01(t * 1.6 - .25);
    moon.intensity = lerp(.8, 0, clamp01(t * 1.5));
  }

  let progress = 0, target = 0, w = 0, h = 0, running = true, last = performance.now();
  const pointer = new THREE.Vector2(), pSmooth = new THREE.Vector2();
  addEventListener('pointermove', e => pointer.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });

  function resize() {
    const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return;
    w = r.width; h = r.height; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < .8 ? 52 : 38; camera.updateProjectionMatrix();
  }
  const lookAt = new THREE.Vector3();
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    resize();
    progress += (target - progress) * Math.min(1, dt * 3.2);
    pSmooth.lerp(pointer, Math.min(1, dt * 2));
    const t = clamp01(progress);
    camPath.getPoint(t, camera.position); lookPath.getPoint(t, lookAt);
    camera.position.x += pSmooth.x * 2.2; camera.position.y -= pSmooth.y * 1.2;
    camera.lookAt(lookAt);
    palette(t);
    for (const s of mist.children) { s.position.x += s.userData.speed * dt * 1.5; if (s.position.x > 120) s.position.x = -120; }
    renderer.render(scene, camera);
  }

  onProgressLoad?.(1);
  requestAnimationFrame(frame);
  return {
    setProgress(t) { target = t; },
    pause() { running = false; },
    resume() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } },
  };
}
