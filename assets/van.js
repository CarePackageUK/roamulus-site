// Roamulus: the campervan at camp. A high-roof panel van drawn in code: a real side profile,
// rounded panels, two-tone paint, glass, wheels, lights, and a small camp beside it.
import * as THREE from './vendor/three.module.min.js';

// Shapes are in metres. The van points along +X; +Z is the camp side (sliding door, awning).
const W = 1.92; // body width before the rounded edges

function profile() {
  const s = new THREE.Shape();
  s.moveTo(-3.3, .42);
  s.lineTo(-2.62, .42); s.absarc(-2.15, .42, .47, Math.PI, 0, true); // rear wheel arch
  s.lineTo(1.68, .42); s.absarc(2.15, .42, .47, Math.PI, 0, true); // front wheel arch
  s.lineTo(3.4, .42);
  s.quadraticCurveTo(3.56, .42, 3.56, .6);
  s.lineTo(3.56, 1.12);
  s.quadraticCurveTo(3.56, 1.3, 3.38, 1.35); // nose
  s.lineTo(2.78, 1.52); // bonnet
  s.quadraticCurveTo(2.62, 1.56, 2.56, 1.7);
  s.lineTo(2.22, 2.4); // windscreen
  s.quadraticCurveTo(2.1, 2.6, 1.86, 2.66);
  s.quadraticCurveTo(1.7, 2.84, 1.45, 2.88); // the high roof's front lip
  s.lineTo(-3.18, 2.9);
  s.quadraticCurveTo(-3.42, 2.9, -3.42, 2.66);
  s.lineTo(-3.42, .62);
  s.quadraticCurveTo(-3.42, .42, -3.3, .42);
  return s;
}

function rounded(x, y, w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// A night-to-dawn environment for reflections, built from a tiny gradient scene.
function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = d.y; vec3 top = vec3(.18,.26,.36); vec3 hor = vec3(.85,.62,.45); vec3 gr = vec3(.06,.07,.06); vec3 c = h > 0.0 ? mix(hor, top, pow(h,.5)) : mix(hor*.35, gr, pow(-h,.4)); gl_FragColor = vec4(c,1.0); }'
  }));
  sc.add(sky);
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ color: 0xffb060 }));
  warm.position.set(0, 1, 9); warm.lookAt(0, 0, 0); sc.add(warm);
  const env = pm.fromScene(sc, .02).texture; pm.dispose();
  return env;
}

export function buildCamp(renderer) {
  const env = makeEnv(renderer);
  const camp = new THREE.Group();
  const van = new THREE.Group(); camp.add(van);

  // paint: cream over petrol, with a gold pinstripe, done in the shader so the line is crisp
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, metalness: .15, clearcoat: 1, clearcoatRoughness: .12, envMap: env, envMapIntensity: .9 });
  paint.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <color_fragment>',
      `#include <color_fragment>
       vec3 cream = vec3(.86,.83,.76); vec3 petrol = vec3(.035,.17,.19); vec3 gold = vec3(.86,.6,.22);
       float low = 1.0 - smoothstep(1.02, 1.03, vY);
       float stripe = smoothstep(1.06,1.065,vY) * (1.0 - smoothstep(1.11,1.115,vY));
       diffuseColor.rgb = mix(mix(cream, petrol, low), gold, stripe);`);
  };
  const body = new THREE.ExtrudeGeometry(profile(), { depth: W, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 5, curveSegments: 24 });
  body.translate(0, 0, -W / 2);
  van.add(new THREE.Mesh(body, paint));

  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1316, roughness: .05, metalness: .2, envMap: env, envMapIntensity: 1.4, clearcoat: 1 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xffc678, emissive: 0xffa443, emissiveIntensity: 2.4 });
  const dimGlow = new THREE.MeshStandardMaterial({ color: 0x3a2a18, emissive: 0xff9a3c, emissiveIntensity: .9, roughness: .3 });
  const black = new THREE.MeshStandardMaterial({ color: 0x15191b, roughness: .55, metalness: .1 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xc9ccce, roughness: .2, metalness: 1, envMap: env });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111314, roughness: .9 });

  // windscreen: a quad laid just outside the sloped profile
  {
    const nx = .9, ny = .44, o = .085, z = W / 2 + .02;
    const v = [2.6 + nx * o, 1.66 + ny * o, -z, 2.6 + nx * o, 1.66 + ny * o, z, 2.24 + nx * o, 2.42 + ny * o, z, 2.24 + nx * o, 2.42 + ny * o, -z];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    const m = new THREE.Mesh(g, glass); m.material = glass.clone(); m.material.side = THREE.DoubleSide; van.add(m);
  }
  // side glass on both sides
  const side = (shape, mat, z, sideSign) => {
    const g = new THREE.ShapeGeometry(shape, 12); const m = new THREE.Mesh(g, mat);
    m.position.z = z; van.add(m); return m;
  };
  const off = W / 2 + .075;
  for (const s of [1, -1]) {
    const cab = new THREE.Shape(); cab.moveTo(1.55, 1.62); cab.lineTo(2.42, 1.62); cab.lineTo(2.12, 2.26); cab.quadraticCurveTo(2.04, 2.36, 1.9, 2.36); cab.lineTo(1.55, 2.36); cab.lineTo(1.55, 1.62);
    const m = side(cab, glass, off * s, 1);
    const w1 = side(rounded(-2.55, 1.78, 1.1, .62, .12), glow, off * s, 1);
    const w2 = side(rounded(-.95, 1.78, 1.4, .62, .12), s > 0 ? glow : dimGlow, off * s, 1);
    const w3 = side(rounded(-3.2, 2.48, .9, .26, .08), dimGlow, off * s, 1); // high-roof window
    if (s < 0) for (const o of [m, w1, w2, w3]) o.scale.z = -1;
  }
  // the sliding door, open on the camp side: warm light spilling out
  { const d = new THREE.Mesh(new THREE.ShapeGeometry(rounded(.62, .55, .95, 1.95, .06)), glow); d.position.z = off + .002; van.add(d); }
  { const step = new THREE.Mesh(new THREE.BoxGeometry(.9, .06, .35), black); step.position.set(1.09, .42, W / 2 + .22); van.add(step); }
  // rear glass
  { const r = new THREE.Mesh(new THREE.ShapeGeometry(rounded(-.85, 1.75, 1.7, .7, .1)), dimGlow); r.rotation.y = -Math.PI / 2; r.position.x = -3.5; van.add(r); }

  // bumpers, grille, lights
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); van.add(o); return o; };
  add(new THREE.BoxGeometry(.22, .32, W + .18), black, 3.58, .58, 0);
  add(new THREE.BoxGeometry(.18, .3, W + .16), black, -3.5, .58, 0);
  add(new THREE.BoxGeometry(.06, .3, 1.1), black, 3.63, 1.0, 0); // grille
  for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(.065, .025, 1.0), chrome, 3.66, .92 + i * .08, 0);
  const head = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff1cf, emissiveIntensity: .6, roughness: .1 });
  for (const z of [-.72, .72]) { add(new THREE.BoxGeometry(.08, .16, .34), head, 3.6, 1.18, z); }
  const tail = new THREE.MeshStandardMaterial({ color: 0x5a0d0d, emissive: 0xc81e1e, emissiveIntensity: .8 });
  for (const z of [-.98, .98]) add(new THREE.BoxGeometry(.06, .5, .1), tail, -3.5, 1.05, z);
  // mirrors
  for (const s of [1, -1]) { add(new THREE.BoxGeometry(.06, .05, .3), black, 2.2, 1.85, s * (W / 2 + .2)); add(new THREE.BoxGeometry(.12, .3, .1), black, 2.16, 1.75, s * (W / 2 + .36)); }
  // roof: solar panel, vent, rack rails, ladder
  add(new THREE.BoxGeometry(1.6, .04, 1.05), new THREE.MeshPhysicalMaterial({ color: 0x0f1a2a, roughness: .15, metalness: .5, envMap: env }), -.9, 2.99, 0);
  add(new THREE.BoxGeometry(.5, .14, .5), black, -2.5, 3.02, 0);
  for (const z of [-.8, .8]) add(new THREE.BoxGeometry(3.9, .05, .05), chrome, -.9, 3.05, z);
  for (const z of [-.35, .35]) add(new THREE.CylinderGeometry(.025, .025, 2.2, 8), chrome, -3.52, 1.8, z);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.02, .02, .72, 6), chrome, -3.52, .9 + i * .36, 0, Math.PI / 2);

  // wheels: tyre, alloy, hub
  const tyreG = new THREE.CylinderGeometry(.39, .39, .27, 32); tyreG.rotateX(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(.25, .25, .28, 24); rimG.rotateX(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(.07, .07, .3, 12); hubG.rotateX(Math.PI / 2);
  for (const x of [-2.15, 2.15]) for (const s of [1, -1]) {
    const z = s * (W / 2 - .04);
    add(tyreG, rubber, x, .39, z); add(rimG, chrome, x, .39, z + s * .005); add(hubG, black, x, .39, z + s * .01);
  }
  // soft shadow under the van
  {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = .02; van.add(sh);
  }

  // the camp: an awning, two chairs, a table, a lantern and a string of lights
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xd9c49a, roughness: .9, side: THREE.DoubleSide });
  {
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.2), canvasMat); aw.position.set(-.6, 2.48, W / 2 + 1.1); aw.rotation.x = -Math.PI / 2 + .2; camp.add(aw);
    const pole = new THREE.CylinderGeometry(.025, .025, 2.3, 8);
    for (const x of [-2.2, 1.0]) { const p = new THREE.Mesh(pole, chrome); p.position.set(x, 1.15, W / 2 + 2.15); camp.add(p); }
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 3.4, 12), black); roll.rotation.z = Math.PI / 2; roll.position.set(-.6, 2.72, W / 2 + .04); camp.add(roll);
  }
  const chair = (x, z, r) => {
    const g = new THREE.Group(); const fab = new THREE.MeshStandardMaterial({ color: 0x1d4a50, roughness: .85, side: THREE.DoubleSide });
    const seat = new THREE.Mesh(new THREE.PlaneGeometry(.5, .45), fab); seat.rotation.x = -Math.PI / 2 + .15; seat.position.y = .42; g.add(seat);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(.5, .55), fab); back.position.set(0, .72, -.24); back.rotation.x = -.18; g.add(back);
    for (const [a, b] of [[-.24, .2], [.24, .2], [-.24, -.24], [.24, -.24]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .45, 6), chrome); l.position.set(a, .22, b); g.add(l); }
    g.position.set(x, 0, z); g.rotation.y = r; camp.add(g);
  };
  chair(-1.4, W / 2 + 1.7, 2.6); chair(.1, W / 2 + 2.0, 3.5);
  { const t = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .04, 20), new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: .7 })); t.position.set(-.65, .62, W / 2 + 2.25); camp.add(t);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .6, 6), chrome); leg.position.set(-.65, .31, W / 2 + 2.25); camp.add(leg);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .09, 10), new THREE.MeshStandardMaterial({ color: 0xe9e3d6 })); mug.position.set(-.55, .69, W / 2 + 2.2); camp.add(mug); }
  { const l = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), glow); l.position.set(-1.2, 2.05, W / 2 + 1.6); camp.add(l);
    const pl = new THREE.PointLight(0xffa64a, 9, 14, 1.8); pl.position.copy(l.position); camp.add(pl); }
  for (let i = 0; i < 12; i++) { const t = i / 11; const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), glow); b.position.set(-2.2 + t * 3.2, 2.45 - Math.sin(t * Math.PI) * .25, W / 2 + 2.12); camp.add(b); }
  const inside = new THREE.PointLight(0xffa64a, 14, 18, 1.6); inside.position.set(1.1, 1.6, W / 2 + .9); camp.add(inside);

  return camp;
}
