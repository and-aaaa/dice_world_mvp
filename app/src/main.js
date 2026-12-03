// Living Paper World — MVP (M0+M1+M2 slice): paper island, 4 residents with a life loop, one die, instant reactions, offline event library.
import * as THREE from "three";
import { EVENTS } from "./events.js";

// ---------- seeded rng (reproducible: ?seed=123) ----------
const seedParam = new URLSearchParams(location.search).get("seed");
const SEED = seedParam ? +seedParam : Date.now() % 1e9;
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry32(SEED);
const R = (a, b) => a + (b - a) * rnd();

// ---------- renderer / camera / light ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9e3d2);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
const cam = { target: new THREE.Vector3(0, 0.6, 0), dist: 25, azim: Math.PI / 4, elev: 0.62 };
const camGoal = { target: new THREE.Vector3(0, 0.6, 0), dist: 25 };
let shake = 0;

scene.add(new THREE.HemisphereLight(0xffffff, 0xd2c9b2, 1.05));
const sun = new THREE.DirectionalLight(0xffffff, 1.9);
sun.position.set(-7, 13, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
sun.shadow.bias = -0.0004;
sun.shadow.radius = 5;
scene.add(sun);
const shadowDir = new THREE.Vector3(-sun.position.x, 0, -sun.position.z).normalize();

const M = {
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3ecd9, roughness: 1, flatShading: true }),
  white: new THREE.MeshStandardMaterial({ color: 0xfcfaf3, roughness: 1, flatShading: true }),
  grey: new THREE.MeshStandardMaterial({ color: 0xcfc6ae, roughness: 1, flatShading: true }),
  grey2: new THREE.MeshStandardMaterial({ color: 0xa9a08a, roughness: 1, flatShading: true }),
  ink: new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.9 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x2c2c32, roughness: 1 }),
};
const shade = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

// ---------- island ----------
const island = new THREE.Group();
const top = shade(new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.6, 9), M.ivory)); top.position.y = -0.3; island.add(top);
const rim = shade(new THREE.Mesh(new THREE.CylinderGeometry(7.25, 7.25, 0.16, 9), M.grey)); rim.position.y = -0.68; island.add(rim);
const under = shade(new THREE.Mesh(new THREE.ConeGeometry(7, 4.2, 9), M.grey)); under.rotation.x = Math.PI; under.position.y = -2.85; island.add(under);
const under2 = shade(new THREE.Mesh(new THREE.ConeGeometry(4.2, 3, 9), M.grey2)); under2.rotation.x = Math.PI; under2.position.y = -5.2; island.add(under2);
scene.add(island);

const props = new THREE.Group(); scene.add(props);
function house(x, z, ry, s = 1) {
  const g = new THREE.Group();
  const b = shade(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.3), M.white)); b.position.y = 0.55; g.add(b);
  const roof = shade(new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 4), M.grey)); roof.position.y = 1.5; roof.rotation.y = Math.PI / 4; g.add(roof);
  for (const dx of [-0.38, 0.38]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.34), M.hole); w.position.set(dx, 0.62, 0.656); g.add(w); }
  g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); props.add(g);
}
function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const tr = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 5), M.ink)); tr.position.y = 0.25; g.add(tr);
  [[0.7, 0.55], [0.55, 1.0], [0.38, 1.4]].forEach(([r, y], i) => { const c = shade(new THREE.Mesh(new THREE.ConeGeometry(r, 0.8, 6), i === 1 ? M.grey : M.white)); c.position.y = y + 0.3; g.add(c); });
  g.position.set(x, 0, z); g.scale.setScalar(s); props.add(g); return g;
}
house(-4.6, -2.2, 0.7); house(-3.2, -4.4, 0.2, 0.9); house(4.5, -3.6, -0.7, 1.1);
tree(4.8, 2.6, 1.1); tree(5.3, 1.2, 0.8); tree(-5.2, 2.8, 1); tree(-1.2, 5.3, 0.9);
for (let i = 0; i < 6; i++) { const st = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(R(0.12, 0.25), 0), M.grey)); const a = R(0, 6.28), r = R(2, 6); st.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r); props.add(st); }
const dyn = []; // props spawned by events (persist as world changes)

// ---------- residents ----------
const ISLAND_R = 5.4;
class Resident {
  constructor(i, x, z) {
    this.i = i; this.pos = new THREE.Vector3(x, 0, z); this.y = 0; this.heading = R(0, 6.28);
    this.mode = "life"; this.cmd = null; this.t = R(0, 10); this.timer = R(0.5, 3); this.target = null;
    this.mood = "calm"; this.moodT = 0; this.wave = 0; this.hopT = -1; this.sit = 0; this.sitGoal = 0; this.look = 0;
    const g = (this.g = new THREE.Group());
    const bodyM = i % 2 ? M.white : M.ivory;
    this.body = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.75, 6), bodyM)); this.body.position.y = 0.45; g.add(this.body);
    this.headG = new THREE.Group(); this.headG.position.y = 1.2; g.add(this.headG);
    const head = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), M.white)); head.scale.set(1, 0.95, 0.95); this.headG.add(head);
    this.eyes = [-0.17, 0.17].map((x) => { const e = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), M.ink); e.scale.set(1, 1.35, 1); e.position.set(x, 0.04, 0.435); this.headG.add(e); return e; });
    this.mouth = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.02), M.ink); this.mouth.position.set(0, -0.14, 0.44); this.headG.add(this.mouth);
    this.arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.3, 0.75, 0); const a = shade(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), M.ink)); a.position.y = -0.18; p.add(a); g.add(p); return p; });
    this.feet = [-1, 1].map((s) => { const f = shade(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.2), M.ink)); f.position.set(s * 0.12, 0.04, 0.04); g.add(f); return f; });
    scene.add(g);
  }
  setMood(m, dur = 2) { this.mood = m; this.moodT = dur; }
  walkTo(p, speed = 1.4, opts = {}) { this.cmd = { type: "walk", p: p.clone(), speed, ...opts }; this.mode = "script"; }
  stop() { this.cmd = null; }
  release() { this.mode = "life"; this.cmd = null; this.timer = R(0.5, 2); this.target = null; this.sitGoal = 0; this.mood = "calm"; this.wave = 0; if (this.y > 0.1) this.jumpTo(this.pos.clone().add(new THREE.Vector3(R(-1.5, 1.5), 0, 2.2)), 0, true); }
  jumpTo(p, y, ignoreDie) { this.cmd = { type: "jump", p: p.clone(), y, t: 0, from: this.pos.clone(), fromY: this.y, ignoreDie }; this.mode = "script"; }
  update(dt, t) {
    this.t += dt;
    let moving = false;
    const c = this.cmd;
    if (c && c.type === "walk") {
      const d = c.p.clone().sub(this.pos); d.y = 0; const dist = d.length();
      if (dist < 0.12) { this.cmd = null; } else { d.normalize(); this.pos.addScaledVector(d, Math.min(dist, c.speed * dt)); this.heading = Math.atan2(d.x, d.z); moving = true; }
    } else if (c && c.type === "jump") {
      c.t += dt / 0.8; const k = Math.min(1, c.t);
      this.pos.lerpVectors(c.from, c.p, k); this.pos.y = 0;
      this.y = c.fromY + (c.y - c.fromY) * k + Math.sin(k * Math.PI) * 0.9;
      const d = c.p.clone().sub(c.from); if (d.lengthSq() > 0.01) this.heading = Math.atan2(d.x, d.z);
      if (k >= 1) { this.y = c.y; this.cmd = null; }
    } else if (c && c.type === "rise") {
      c.t += dt / 0.7; const k = Math.min(1, c.t); const e = 1 - (1 - k) * (1 - k);
      this.pos.copy(c.p); this.pos.y = 0; this.y = c.y0 + (c.y1 - c.y0) * e; if (k >= 1) this.cmd = null;
    } else if (this.mode === "life") {
      this.timer -= dt;
      if (!this.target && this.timer <= 0) {
        for (let k = 0; k < 8; k++) { const a = R(0, 6.28), r = R(0.5, ISLAND_R - 1); const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); if (!die.group.visible || p.distanceTo(die.group.position) > 2.2) { this.target = p; break; } }
        if (!this.target) this.timer = 1;
      }
      if (this.target) {
        const d = this.target.clone().sub(this.pos); d.y = 0; const dist = d.length();
        if (dist < 0.12) { this.target = null; this.timer = R(1, 3.5); if (rnd() < 0.25) this.hopT = 0; }
        else { d.normalize(); this.pos.addScaledVector(d, Math.min(dist, 0.9 * dt)); this.heading = Math.atan2(d.x, d.z); moving = true; }
      }
    }
    // keep off the die
    if (die.group.visible && die.settled && !(c && (c.ignoreDie || c.type === "jump" || c.type === "rise")) && this.y < 0.1) {
      const dd = this.pos.clone().sub(die.group.position); dd.y = 0; const dl = dd.length();
      if (dl < 1.25 && dl > 0.001) this.pos.addScaledVector(dd.normalize(), 1.25 - dl);
    }
    // ---- visuals ----
    this.sit += (this.sitGoal - this.sit) * Math.min(1, dt * 6);
    const bob = moving ? Math.abs(Math.sin(this.t * 10 + this.i)) * 0.1 : 0;
    let hop = 0;
    if (this.hopT >= 0) { this.hopT += dt / 0.55; hop = Math.sin(Math.min(1, this.hopT) * Math.PI) * 0.55; if (this.hopT >= 1) this.hopT = -1; }
    this.g.position.set(this.pos.x, this.y + bob + hop - this.sit * 0.3, this.pos.z);
    let dy = this.heading - this.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.g.rotation.y += dy * Math.min(1, dt * 9);
    this.body.scale.y = 1 - this.sit * 0.35;
    const sw = moving ? Math.sin(this.t * 10 + this.i) * 0.6 : 0;
    const waving = this.wave > 0; if (waving) this.wave -= dt;
    this.arms[0].rotation.x = sw; this.arms[1].rotation.x = -sw;
    this.arms[1].rotation.z = waving ? -2.5 + Math.sin(this.t * 14) * 0.45 : 0;
    this.arms[0].rotation.z = this.mood === "surprise" ? 0.9 : 0;
    this.headG.rotation.x = -this.look * 0.7;
    this.look += (0 - this.look) * Math.min(1, dt * 1.5);
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = "calm"; }
    const m = this.mood;
    const es = m === "surprise" ? 1.5 : m === "happy" ? 0.8 : 1;
    this.eyes.forEach((e) => e.scale.set(es, 1.35 * es * (m === "happy" ? 0.7 : 1), 1));
    this.mouth.scale.set(m === "surprise" ? 0.7 : m === "happy" ? 1.8 : 1, m === "surprise" ? 5 : m === "happy" ? 2 : 1, 1);
    this.mouth.position.y = m === "happy" ? -0.12 : -0.14;
  }
}
const residents = [[-1.5, 1.5], [1.8, 2.2], [0.5, -2.2], [-2.8, -0.4]].map(([x, z], i) => new Resident(i, x, z));

// ---------- the die ----------
const DS = 1.6, H = DS / 2;
const LAYOUT = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const PR = 0.17;
const die = { group: new THREE.Group(), settled: false, value: 1, hatch: [], pipsTop: [], blink: 0, wobble: 0, vel: 0, spin: new THREE.Vector3(), busy: false, landed: false };
die.group.visible = false;
scene.add(die.group);
function buildDie(value) {
  die.group.clear(); die.hatch = []; die.pipsTop = [];
  const box = shade(new THREE.Mesh(new THREE.BoxGeometry(DS, DS, DS), M.white)); die.group.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: 0xa9a08a })); die.group.add(edges);
  const pairs = [[1, 6], [2, 5], [3, 4]].filter((p) => !p.includes(value));
  const pair = [1, 6, 2, 5, 3, 4].map((v) => v);
  const sideA = pairs[0], sideB = pairs[1];
  const faces = [
    { n: [0, 1, 0], v: value }, { n: [0, -1, 0], v: 7 - value },
    { n: [1, 0, 0], v: sideA[0] }, { n: [-1, 0, 0], v: sideA[1] },
    { n: [0, 0, 1], v: sideB[0] }, { n: [0, 0, -1], v: sideB[1] },
  ];
  for (const f of faces) {
    const fg = new THREE.Group(); const n = new THREE.Vector3(...f.n);
    fg.position.copy(n).multiplyScalar(H); fg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); die.group.add(fg);
    LAYOUT[f.v].forEach(([x, z], k) => {
      const px = x * 0.42, pz = z * 0.42;
      if (f.v === value && f.n[1] === 1) {
        const hole = new THREE.Mesh(new THREE.CircleGeometry(PR, 20), M.hole); hole.rotation.x = -Math.PI / 2; hole.position.set(px, 0.002, pz); fg.add(hole);
        const pivot = new THREE.Group(); pivot.position.set(px, 0.006, pz - PR); fg.add(pivot);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(PR * 1.02, 20), M.ink); disc.rotation.x = -Math.PI / 2; disc.position.z = PR; pivot.add(disc);
        die.hatch.push({ pivot, open: 0, goal: 0, holeLocal: new THREE.Vector3(px, H, pz), disc });
      } else {
        const d = new THREE.Mesh(new THREE.CircleGeometry(PR, 20), M.ink); d.rotation.x = -Math.PI / 2; d.position.set(px, 0.003, pz); fg.add(d);
      }
    });
  }
}

const rings = [];
function ring(pos) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 40), new THREE.MeshBasicMaterial({ color: 0xa9a08a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.02, pos.z); scene.add(m); rings.push({ m, t: 0 });
}

// ---------- world state ----------
const world = { recent: [], busy: false };
const cap = document.getElementById("cap");
const btn = document.getElementById("roll");
const setCap = (s) => (cap.textContent = s);

// ---------- event runner ----------
let runner = null;
const near = () => { const dp = die.group.position; return residents.slice().sort((a, b) => a.pos.distanceTo(dp) - b.pos.distanceTo(dp))[0]; };
function whoList(w, ctx) {
  if (w === "all") return residents;
  if (w === "near") return [near()];
  if (w === "others") { const n = near(); return residents.filter((r) => r !== n); }
  if (w && w.startsWith("first:")) return residents.slice(0, +w.slice(6));
  if (w && /^r\d+$/.test(w)) return [residents[+w.slice(1)]];
  return residents;
}
function resolve(target, r, idx, n) {
  const dp = die.group.position; const a = (idx / n) * Math.PI * 2 + 0.6;
  if (target === "die.ring") return new THREE.Vector3(dp.x + Math.cos(a) * 2.5, 0, dp.z + Math.sin(a) * 2.5);
  if (target === "die.base") return new THREE.Vector3(dp.x + Math.cos(a) * 1.3, 0, dp.z + Math.sin(a) * 1.3);
  if (target === "die.shadow") { const perp = new THREE.Vector3(-shadowDir.z, 0, shadowDir.x); return dp.clone().addScaledVector(shadowDir, 2.0).addScaledVector(perp, (idx - (n - 1) / 2) * 0.75); }
  if (target === "die.side") return dp.clone().addScaledVector(shadowDir, -2.2).add(new THREE.Vector3(0, 0, 0.6));
  return dp.clone();
}
function spawnProp(kind, at) {
  const p = resolve(at, null, 0, 1); let g;
  if (kind === "blanket") { g = shade(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.5), M.white)); g.position.set(p.x, 0.03, p.z); g.rotation.y = Math.atan2(shadowDir.x, shadowDir.z); g.userData.border = true; }
  else { g = tree(p.x, p.z, 0.5); props.remove(g); }
  g.scale.multiplyScalar(0.01); scene.add(g); dyn.push({ g, t: 0, s: kind === "blanket" ? 1 : 0.5 });
  if (dyn.length > 5) { const o = dyn.shift(); scene.remove(o.g); }
}
const OPS = {
  camera: (s) => { camGoal.target.copy(die.group.position).setY(0.8); camGoal.dist = 25 / s.zoom; },
  walkTo: (s) => { const L = whoList(s.who); L.forEach((r, i) => r.walkTo(resolve(s.target, r, residents.indexOf(r), residents.length), s.speed || 1.4)); },
  vanish: (s) => whoList(s.who).forEach((r) => { r.g.visible = false; r.cmd = null; }),
  hatch: (s) => s.pips.forEach((i) => die.hatch[i] && (die.hatch[i].goal = s.open)),
  rise: (s) => { const r = whoList(s.who)[0]; const h = die.hatch[s.pip]; if (!r || !h) return; const wp = die.group.localToWorld(h.holeLocal.clone()); r.g.visible = true; r.cmd = { type: "rise", p: wp, y0: wp.y - 1.3, y1: wp.y, t: 0 }; r.mode = "script"; r.heading = Math.PI / 4; r.setMood("happy", 5); },
  emote: (s) => whoList(s.who).forEach((r) => r.setMood(s.mood, s.dur || 2)),
  wave: (s) => whoList(s.who).forEach((r) => (r.wave = s.dur || 2)),
  hop: (s) => whoList(s.who).forEach((r, i) => setTimeout(() => (r.hopT = 0), i * 120)),
  face: (s) => {},
  blink: () => (die.blink = 1),
  wobble: (s) => (die.wobble = s.amp || 0.1),
  spawn: (s) => spawnProp(s.kind, s.at),
  sit: (s) => whoList(s.who).forEach((r) => (r.sitGoal = s.on ? 1 : 0)),
  climb: (s) => { const r = whoList(s.who)[0]; const dp = die.group.position; r.jumpTo(new THREE.Vector3(dp.x, 0, dp.z).add(new THREE.Vector3(0.2, 0, 0.2)), DS, true); },
  end: () => endEvent(),
};
function startEvent() {
  const facts = { value: die.value, landDist: Math.min(...residents.map((r) => r.pos.distanceTo(die.group.position))) };
  const recent = world.recent.slice(-2).map((e) => e.id);
  const weights = EVENTS.map((e) => e.weight(facts) * (recent.includes(e.id) ? 0.3 : 1));
  let x = rnd() * weights.reduce((a, b) => a + b, 0), pick = EVENTS[0];
  for (let i = 0; i < EVENTS.length; i++) { x -= weights[i]; if (x <= 0) { pick = EVENTS[i]; break; } }
  const steps = pick.build(facts, residents.length);
  runner = { ev: pick, steps, t: 0, i: 0 };
  world.recent.push({ id: pick.id, title: pick.title, value: die.value });
  setCap(`주사위 ${die.value} · ${pick.title}\n(씨드 ${SEED})`);
}
function endEvent() {
  runner = null; phase = null; // bug fix: phase stayed "wait", so a finished event immediately re-triggered another one
  residents.forEach((r) => { r.g.visible = true; r.release(); });
  die.hatch.forEach((h) => (h.goal = 0));
  camGoal.target.set(0, 0.6, 0); camGoal.dist = 25;
  world.busy = false; btn.disabled = false;
}

// ---------- roll ----------
let phase = null; // {k:'fall'|'react'|'wait', t}
function roll() {
  if (world.busy) return;
  world.busy = true; btn.disabled = true; runner = null; die.bounced = false;
  residents.forEach((r) => { r.g.visible = true; r.sitGoal = 0; if (r.y > 0.1) { r.y = 0; } });
  const value = 1 + Math.floor(rnd() * 6);
  die.value = value; buildDie(value);
  const tx = R(-2.4, 2.4), tz = R(-2.2, 2.6);
  die.target = new THREE.Vector3(tx, H, tz);
  die.group.position.set(tx, 16, tz); die.group.visible = true; die.settled = false; die.landed = false; die.vel = 0;
  die.group.quaternion.setFromEuler(new THREE.Euler(R(0, 6), R(0, 6), R(0, 6)));
  die.spin.set(R(-6, 6), R(-6, 6), R(-6, 6));
  die.finalQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(-0.6, 0.6), 0));
  phase = { k: "fall", t: 0 };
  setCap(`주사위 ${value}…`);
  // instant reaction: look up and startle (no AI involved)
  residents.forEach((r, i) => { r.mode = "script"; r.cmd = null; r.look = 1; setTimeout(() => r.setMood("surprise", 1.6), 200 + i * 90); });
}
function onLand() {
  die.landed = true; die.settled = true; shake = 0.35; ring(die.group.position);
  const dp = die.group.position;
  residents.forEach((r, i) => {
    const d = r.pos.distanceTo(dp);
    if (d < 3.4) { // too close: flee
      const away = r.pos.clone().sub(dp).setY(0).normalize().multiplyScalar(2.2 + R(0, 1.2)).add(r.pos);
      const L = away.length(); if (L > ISLAND_R) away.multiplyScalar(ISLAND_R / L);
      r.walkTo(away, 3.4, { ignoreDie: true }); r.setMood("surprise", 2); r.hopT = 0;
    } else { // far enough: curious
      r.walkTo(new THREE.Vector3(dp.x + Math.cos(i * 1.7) * 3.2, 0, dp.z + Math.sin(i * 1.7) * 3.2), 1.3); r.setMood("calm", 1);
    }
  });
  phase = { k: "wait", t: 0 };
}

// ---------- loop ----------
const clock = new THREE.Clock();
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
btn.onclick = roll;
renderer.domElement.addEventListener("click", roll);
addEventListener("keydown", (e) => { if (e.code === "Space") roll(); });

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  // die physics
  if (phase && phase.k === "fall") {
    die.vel += -34 * dt; die.group.position.y += die.vel * dt;
    die.group.rotation.x += die.spin.x * dt; die.group.rotation.y += die.spin.y * dt; die.group.rotation.z += die.spin.z * dt;
    if (die.group.position.y <= H) {
      die.group.position.y = H;
      if (!die.bounced) { die.bounced = true; die.vel = 7; onLandFirst(); } else { die.vel = 0; die.bounced = false; die.group.quaternion.copy(die.finalQ); onLand2(); }
    }
  }
  if (die.settled) {
    die.group.quaternion.slerp(die.finalQ, Math.min(1, dt * 12));
    if (die.wobble > 0) { die.group.rotation.z = Math.sin(t * 38) * die.wobble; die.wobble -= dt * 0.12; if (die.wobble < 0) die.wobble = 0; }
    if (die.blink > 0) { die.blink -= dt * 0.45; die.group.children.forEach((c) => c.children.forEach((cc) => { if (cc.geometry && cc.geometry.type === "CircleGeometry" && cc.material === M.ink) cc.scale.setScalar(1 - 0.85 * Math.max(0, Math.sin(die.blink * 12.5)) * (die.blink > 0 ? 1 : 0)); })); if (die.blink <= 0) die.group.children.forEach((c) => c.children.forEach((cc) => cc.scale && cc.geometry && cc.geometry.type === "CircleGeometry" && cc.scale.setScalar(1))); }
  }
  die.hatch.forEach((h) => { h.open += (h.goal - h.open) * Math.min(1, dt * 6); h.pivot.rotation.x = -h.open * 2.1; });
  if (phase && phase.k === "wait") { phase.t += dt; if (phase.t > 2.4 && !runner) { startEvent(); } }
  if (runner) { runner.t += dt; while (runner && runner.i < runner.steps.length && runner.steps[runner.i].at <= runner.t) { const s = runner.steps[runner.i++]; (OPS[s.do] || (() => {}))(s); } }
  residents.forEach((r) => r.update(dt, t));
  dyn.forEach((d) => { d.t += dt * 1.5; const k = Math.min(1, d.t); const e = 1 - Math.pow(1 - k, 3); d.g.scale.setScalar(Math.max(0.01, d.s * e)); });
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; r.m.scale.setScalar(1 + r.t * 4); r.m.material.opacity = Math.max(0, 0.8 - r.t * 1.2); if (r.t > 0.7) { scene.remove(r.m); rings.splice(i, 1); } }
  // camera
  cam.target.lerp(camGoal.target, Math.min(1, dt * 2.2)); cam.dist += (camGoal.dist - cam.dist) * Math.min(1, dt * 2.2);
  shake = Math.max(0, shake - dt * 1.2);
  const az = cam.azim + Math.sin(t * 0.12) * 0.05;
  camera.position.set(cam.target.x + Math.cos(az) * Math.cos(cam.elev) * cam.dist, cam.target.y + Math.sin(cam.elev) * cam.dist + Math.sin(t * 60) * shake * 0.25, cam.target.z + Math.sin(az) * Math.cos(cam.elev) * cam.dist);
  camera.lookAt(cam.target);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function onLandFirst() { shake = 0.4; ring(die.group.position); }
function onLand2() { onLand(); }
residents.forEach((r) => r.update(0.016, 0));
window.__world = { residents, die, world, roll, get runner() { return runner; }, get phase() { return phase; } };
frame();
