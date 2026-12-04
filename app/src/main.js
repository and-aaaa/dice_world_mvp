// Living Paper World — MVP.
// Visuals: paper-world-design skill / Codex DICE World (ortho camera, VSM light, layered board, paper models).
// Logic (kept from the Claude MVP): seeded rolls, instant reactions, offline event library + step runner, world traces.
import * as THREE from "three";
import { EVENTS } from "./events.js";
import { buildVillage, makeResident, makeDie, box, disk, group, tree, white, cut, paperLeaves, plaza } from "./paper.js";
import { distance, unit, offset, fixtures, dieRadius, makeSpace } from "./space.js";

// ---------- seeded rng (reproducible: ?seed=123) ----------
const seedParam = new URLSearchParams(location.search).get("seed");
const SEED = seedParam ? +seedParam : Date.now() % 1e9;
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry32(SEED);
const R = (a, b) => a + (b - a) * rnd();
const clamp = (n) => Math.max(0, Math.min(1, n));
const mix = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// ---------- renderer / camera / light (values from the skill's implementation notes) ----------
const viewport = document.getElementById("viewport");
const cap = document.getElementById("cap");
const btn = document.getElementById("roll");
const setCap = (s) => (cap.textContent = s);
const THEME = 0xd7dad9;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
viewport.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(THEME);
const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 100);
const EYE = new THREE.Vector3(9, 13.13, 15.8);
const HOME = new THREE.Vector3(0, 0.43, 0);
const cam = { focus: HOME.clone(), zoom: 1 }, camGoal = { focus: HOME.clone(), zoom: 1 };
let shake = 0;
function resize() {
  const { clientWidth: w, clientHeight: h } = viewport;
  if (!w || !h) return;
  const aspect = w / h, span = Math.max(10.5, 13 / aspect);
  Object.assign(camera, { left: -span * aspect / 2, right: span * aspect / 2, top: span / 2, bottom: -span / 2 });
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
new ResizeObserver(resize).observe(viewport);
resize();

const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: THEME, roughness: 0.96 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.78; floor.receiveShadow = true;
scene.add(floor, new THREE.HemisphereLight(0xf9fafd, 0x797d76, 2.1));
const key = new THREE.DirectionalLight(0xfffcf4, 1.85);
key.position.set(-7, 12, 5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.5, far: 34 });
Object.assign(key.shadow, { bias: -0.00032, normalBias: 0.025, radius: 3.6, blurSamples: 8 });
scene.add(key);
const shadowDir = new THREE.Vector3(-key.position.x, 0, -key.position.z).normalize();
const toCamera = new THREE.Vector3(EYE.x, 0, EYE.z).normalize();

// ---------- world ----------
const village = buildVillage(scene);
const space = makeSpace(village.base, village.terrace);
const GROUND = 0.035;
const extraSolids = []; // obstacles added by events (saplings)
const dyn = []; // props spawned by events (persist as world changes)
const imprints = [];
const rings = [];
let leafImpulse = -30;

// ---------- the die ----------
const die = { obj: null, half: 0.735, hatch: [], circles: [], value: 1, pos: new THREE.Vector3(), settled: false, landed: false, wobble: 0, blink: 0, yaw: new THREE.Quaternion() };
const dieTop = () => die.half * 2 + 0.05;
function solids(withDie = true) {
  const list = fixtures.concat(extraSolids);
  return withDie && die.obj && die.landed ? list.concat([{ id: "die", kind: "die", x: die.pos.x, z: die.pos.z, r: dieRadius }]) : list;
}

// ---------- residents ----------
const RES = [
  { color: 0x969d94, accent: 0x444b44, speed: 0.62, at: [-2.8, 0.45] },
  { color: 0xdbd7c7, accent: 0x746655, speed: 0.45, at: [3.08, 2.81] },
  { color: 0x666d66, accent: 0xe8e6dc, speed: 0.5, at: [3.18, -1.64] },
  { color: 0xe0ddd0, accent: 0x676e64, speed: 0.38, at: [-2.52, 2.51] },
];
let time = 0;
class Resident {
  constructor(i, d) {
    Object.assign(this, makeResident(scene, d.color, d.accent));
    this.i = i; this.speed = d.speed; this.pos = this.root.position; this.pos.set(d.at[0], GROUND, d.at[1]);
    this.lift = 0; this.heading = R(0, 6.28); this.root.rotation.y = this.heading;
    this.mode = "life"; this.cmd = null; this.target = null; this.timer = R(0.5, 3);
    this.mood = "calm"; this.moodT = 0; this.wave = 0; this.hopT = -1; this.sit = 0; this.sitGoal = 0; this.look = 0;
    this.walk = 0; this.gait = i * 1.5; this.phase = i * 2.17; this.wp = null; this.routeAt = 0; this.stuck = 0;
  }
  setMood(m, dur = 2) { this.mood = m; this.moodT = dur; }
  walkTo(p, speed = 1, opts = {}) { this.cmd = { type: "walk", p: { x: p.x, z: p.z }, speed, ...opts }; this.mode = "script"; this.wp = null; this.stuck = 0; }
  jumpTo(p, lift) { this.cmd = { type: "jump", p: { x: p.x, z: p.z }, lift, t: 0, from: { x: this.pos.x, z: this.pos.z }, fromLift: this.lift }; this.mode = "script"; }
  release() {
    this.mode = "life"; this.faceCam = false; this.timer = R(0.5, 2); this.target = null; this.sitGoal = 0; this.mood = "calm"; this.wave = 0; this.root.visible = true;
    if (this.lift > 0.05) { // get down from the die, toward the camera side
      const want = { x: die.pos.x + toCamera.x * (1.25 + this.i * 0.1) + (this.i - 1.5) * 0.4, z: die.pos.z + toCamera.z * (1.25 + this.i * 0.1) - (this.i - 1.5) * 0.4 };
      this.jumpTo(space.nearest(want, 0.16, solids()) ?? want, 0); this.mode = "life";
    } else this.cmd = null;
  }
  // step toward a ground goal with the Codex walkable-space helpers; returns true when arrived or given up
  stepToward(goal, speed, dt, withDie) {
    const objs = solids(withDie);
    if (distance(this.pos, goal) < 0.12) return true;
    if (!this.wp || time > this.routeAt) {
      const safe = space.nearest(goal, 0.16, objs);
      this.wp = safe && space.waypoint(this.pos, safe, 0.16, objs);
      this.routeAt = time + 0.22;
      if (safe && distance(this.pos, safe) < 0.12) return true;
    }
    if (!this.wp) { this.stuck += dt; return this.stuck > 1.2; }
    const step = Math.min(distance(this.pos, this.wp), speed * dt);
    const next = offset(this.pos, unit(this.pos, this.wp), step);
    const hit = space.obstacle(next, 0.145, objs);
    if (space.onGround(next, 0.145) && (!hit || distance(next, hit) > distance(this.pos, hit) + 0.001)) {
      this.pos.x = next.x; this.pos.z = next.z; this.stuck = 0;
      if (step > 1e-4) this.heading = Math.atan2(this.wp.x - this.pos.x + 1e-6, this.wp.z - this.pos.z);
      this.moving = step > 1e-4;
    } else { this.stuck += dt; this.wp = null; if (this.stuck > 1.2) return true; }
    return false;
  }
  update(dt) {
    this.moving = false;
    const c = this.cmd;
    if (c && c.type === "walk") {
      if (this.stepToward(c.p, c.speed, dt, !c.ignoreDie)) this.cmd = null;
    } else if (c && c.type === "jump") {
      c.t += dt / 0.8; const k = Math.min(1, c.t);
      this.pos.x = mix(c.from.x, c.p.x, k); this.pos.z = mix(c.from.z, c.p.z, k);
      this.lift = mix(c.fromLift, c.lift, k) + Math.sin(k * Math.PI) * 0.8;
      if (Math.hypot(c.p.x - c.from.x, c.p.z - c.from.z) > 0.05) this.heading = Math.atan2(c.p.x - c.from.x, c.p.z - c.from.z);
      if (k >= 1) { this.lift = c.lift; this.cmd = null; }
    } else if (c && c.type === "rise") {
      c.t += dt / 0.7; const k = Math.min(1, c.t), e = 1 - (1 - k) * (1 - k);
      this.pos.x = c.p.x; this.pos.z = c.p.z; this.lift = mix(c.from, c.to, e); if (k >= 1) this.cmd = null;
    } else if (this.mode === "life") {
      this.timer -= dt;
      if (!this.target && this.timer <= 0) {
        const objs = solids();
        for (let k = 0; k < 12 && !this.target; k++) { const p = { x: this.pos.x + R(-2.6, 2.6), z: this.pos.z + R(-2.6, 2.6) }; if (space.allowed(p, 0.2, objs)) this.target = p; }
        if (!this.target) this.timer = 0.8;
      }
      if (this.target && this.stepToward(this.target, this.speed, dt, true)) { this.target = null; this.timer = R(1, 3.5); if (rnd() < 0.2) this.hopT = 0; }
    }
    // in an event and standing still: face the die
    if (this.faceCam) this.heading = Math.atan2(toCamera.x, toCamera.z);
    else if (this.mode === "script" && !this.moving && !(c && c.type === "jump") && die.landed) this.heading = Math.atan2(die.pos.x - this.pos.x, die.pos.z - this.pos.z);
    this.pos.y = GROUND + this.lift;

    // ---- rig animation (Codex updateResident gait/blink/head, plus our moods & gestures) ----
    const amp = reduced.matches ? 0.45 : 1;
    let dy = this.heading - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * Math.min(1, dt * 7);
    this.walk = mix(this.walk, this.moving ? 1 : 0, Math.min(dt * 8, 1));
    this.gait += dt * (7 + this.speed * 3) * this.walk;
    const stride = Math.sin(this.gait) * this.walk;
    let hop = 0;
    if (this.hopT >= 0) { this.hopT += dt / 0.5; hop = Math.sin(Math.min(1, this.hopT) * Math.PI); if (this.hopT >= 1) this.hopT = -1; }
    this.sit = mix(this.sit, this.sitGoal, Math.min(1, dt * 6));
    this.look = mix(this.look, 0, Math.min(1, dt * 1.2));
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = "calm"; }
    if (this.wave > 0) this.wave -= dt;
    const m = this.mood, idle = 1 - this.walk;
    this.rig.position.y = amp * (Math.abs(stride) * 0.056 + hop * 0.26 + 0.012 * Math.sin(time * 2.8 + this.phase)) - this.sit * 0.13;
    this.rig.rotation.z = stride * 0.065 * amp;
    this.rig.rotation.x = m === "surprise" ? -0.12 : 0;
    this.head.rotation.x = -this.look * 0.55 + 0.04 * Math.sin(time * 2 + this.phase) - hop * 0.14;
    this.head.rotation.z = 0.075 * Math.sin(time * 1.53 + this.phase) * idle;
    this.head.rotation.y = 0.09 * Math.sin(time * 1.1 + this.phase) * idle;
    this.legs.forEach((leg, i) => (leg.rotation.x = (i ? 1 : -1) * 0.68 * stride * amp - this.sit * 1.3));
    this.arms.forEach((arm, i) => {
      arm.rotation.x = (i ? -1 : 1) * 0.52 * stride - hop * 0.89;
      arm.rotation.z = (i ? 1 : -1) * (0.14 + hop * 0.47 + (m === "surprise" ? 0.75 : 0));
    });
    if (this.wave > 0) { this.arms[1].rotation.x = 0; this.arms[1].rotation.z = 2.5 + Math.sin(time * 14) * 0.35; }
    const blink = (time + this.phase) % 3.83 < 0.115;
    this.eyes.forEach((e) => { e.scale.x = 0.91 * (m === "surprise" ? 1.25 : 1); e.scale.y = blink ? 0.12 : m === "happy" ? 0.45 : m === "surprise" ? 1.55 : 1.17 + hop * 0.3; });
    this.mouth.scale.set(m === "happy" ? 1.7 : m === "surprise" ? 0.85 : 1, m === "surprise" ? 0.95 : m === "happy" ? 0.5 : 0.26 + hop * 0.6, 0.24);
  }
}
const residents = RES.map((d, i) => new Resident(i, d));
function separate() { // keep residents from overlapping on the ground
  for (let a = 0; a < residents.length; a++) for (let b = a + 1; b < residents.length; b++) {
    const A = residents[a], B = residents[b]; if (A.lift > 0.05 || B.lift > 0.05 || !A.root.visible || !B.root.visible) continue;
    const d = distance(A.pos, B.pos); if (d > 0.001 && d < 0.4) { const u = unit(A.pos, B.pos), k = (0.4 - d) / 2; A.pos.x -= u.x * k; A.pos.z -= u.z * k; B.pos.x += u.x * k; B.pos.z += u.z * k; }
  }
}

// ---------- world state ----------
const world = { recent: [], busy: false };

// ---------- event runner (unchanged ops; positions re-scaled to the new village) ----------
let runner = null;
const near = () => residents.slice().sort((a, b) => distance(a.pos, die.pos) - distance(b.pos, die.pos))[0];
function whoList(w) {
  if (w === "all") return residents;
  if (w === "near") return [near()];
  if (w === "others") { const n = near(); return residents.filter((r) => r !== n); }
  if (w && w.startsWith("first:")) return residents.slice(0, +w.slice(6));
  if (w && /^r\d+$/.test(w)) return [residents[+w.slice(1)]];
  return residents;
}
function resolve(target, idx = 0, n = 1) {
  const dp = die.pos, a = (idx / n) * Math.PI * 2 + 0.6;
  if (target === "die.ring") return { x: dp.x + Math.cos(a) * 2.0, z: dp.z + Math.sin(a) * 2.0 };
  if (target === "die.base") return { x: dp.x + Math.cos(a) * 1.08, z: dp.z + Math.sin(a) * 1.08 };
  if (target === "die.shadow") { const perp = { x: -shadowDir.z, z: shadowDir.x }, s = (idx - (n - 1) / 2) * 0.48; return { x: dp.x + shadowDir.x * 1.75 + perp.x * s, z: dp.z + shadowDir.z * 1.75 + perp.z * s }; }
  if (target === "die.side") return { x: dp.x + toCamera.x * 1.35 + 0.35, z: dp.z + toCamera.z * 1.35 - 0.35 };
  return { x: dp.x, z: dp.z };
}
function spawnProp(kind, at) {
  const want = resolve(at);
  const p = space.nearest(want, kind === "blanket" ? 0.3 : 0.22, solids()) ?? want;
  const g = group(scene, p.x, GROUND - 0.02, p.z);
  if (kind === "blanket") { box(g, 1.75, 0.03, 1.05, cut, 0, 0.03, 0); box(g, 1.6, 0.034, 0.9, white, 0, 0.05, 0); g.rotation.y = Math.atan2(shadowDir.x, shadowDir.z); }
  else { tree(g, 0, 0, 0, 0.42, R(0, 6)); extraSolids.push({ id: "sapling" + dyn.length, kind: "sapling", x: p.x, z: p.z, r: 0.14 }); }
  g.scale.setScalar(0.01);
  dyn.push({ g, t: 0 });
  if (dyn.length > 5) scene.remove(dyn.shift().g);
  if (extraSolids.length > 3) extraSolids.shift();
}
const OPS = {
  camera: (s) => { camGoal.focus.set(die.pos.x * 0.85, 0.43, die.pos.z * 0.85); camGoal.zoom = Math.min(1.4, 1 + (s.zoom - 1) * 0.8); },
  walkTo: (s) => whoList(s.who).forEach((r) => r.walkTo(resolve(s.target, residents.indexOf(r), residents.length), (s.speed || 1.4) * 0.7)),
  vanish: (s) => whoList(s.who).forEach((r) => { r.root.visible = false; r.cmd = null; }),
  hatch: (s) => s.pips.forEach((i) => die.hatch[i] && (die.hatch[i].goal = s.open)),
  rise: (s) => {
    const r = whoList(s.who)[0], h = die.hatch[s.pip]; if (!r || !h) return;
    const wp = h.panel.localToWorld(h.local.clone());
    r.root.visible = true; r.mode = "script";
    // pop the head (and a little shoulder) out of the open pip; the body stays hidden inside the die
    r.cmd = { type: "rise", p: { x: wp.x, z: wp.z }, from: dieTop() - 1.05, to: dieTop() - 0.6, t: 0 };
    r.faceCam = true; r.setMood("happy", 5);
  },
  emote: (s) => whoList(s.who).forEach((r) => r.setMood(s.mood, s.dur || 2)),
  wave: (s) => whoList(s.who).forEach((r) => (r.wave = s.dur || 2)),
  hop: (s) => whoList(s.who).forEach((r, i) => setTimeout(() => (r.hopT = 0), i * 120)),
  blink: () => (die.blink = 1),
  wobble: (s) => (die.wobble = s.amp || 0.1),
  spawn: (s) => spawnProp(s.kind, s.place),
  sit: (s) => whoList(s.who).forEach((r) => (r.sitGoal = s.on ? 1 : 0)),
  climb: (s) => { const r = whoList(s.who)[0]; r.jumpTo({ x: die.pos.x + 0.15, z: die.pos.z + 0.15 }, dieTop() - GROUND); setTimeout(() => (r.faceCam = true), 850); },
  end: () => endEvent(),
};
function startEvent() {
  const facts = { value: die.value, landDist: Math.min(...residents.map((r) => distance(r.pos, die.pos))) * 1.3 }; // ×1.3: keep weights on the old island scale
  const recent = world.recent.slice(-2).map((e) => e.id);
  const weights = EVENTS.map((e) => e.weight(facts) * (recent.includes(e.id) ? 0.3 : 1));
  let x = rnd() * weights.reduce((a, b) => a + b, 0), pick = EVENTS[0];
  for (let i = 0; i < EVENTS.length; i++) { x -= weights[i]; if (x <= 0) { pick = EVENTS[i]; break; } }
  runner = { ev: pick, steps: pick.build(facts, residents.length), t: 0, i: 0 };
  world.recent.push({ id: pick.id, title: pick.title, value: die.value });
  setCap(`주사위 ${die.value} · ${pick.title}`);
}
function endEvent() {
  runner = null; phase = null;
  residents.forEach((r) => r.release());
  die.hatch.forEach((h) => (h.goal = 0));
  camGoal.focus.copy(HOME); camGoal.zoom = 1;
  world.busy = false; btn.disabled = false;
  setCap(`주사위 ${die.value} · 달라진 마을에서 일상이 이어집니다.`);
}

// ---------- roll ----------
let phase = null; // {k:'fall'|'wait', t}
function roll() {
  if (world.busy) return;
  world.busy = true; btn.disabled = true; runner = null;
  residents.forEach((r) => { r.root.visible = true; r.sitGoal = 0; if (r.lift > 0.05) r.lift = 0; });
  if (die.obj) { // the previous die leaves a paper imprint, then is taken away
    const print = disk(scene, 0.42, 0.034, cut, die.pos.x, 0.039, die.pos.z, 8);
    imprints.push(print); if (imprints.length > 3) scene.remove(imprints.shift());
    scene.remove(die.obj);
  }
  const value = 1 + Math.floor(rnd() * 6);
  const built = makeDie(scene, value);
  Object.assign(die, { obj: built.die, half: built.half, hatch: built.hatch, value, settled: false, landed: false, wobble: 0, blink: 0 });
  die.circles = []; die.obj.traverse((o) => o.geometry && o.geometry.type === "CircleGeometry" && die.circles.push(o));
  const objs = solids(false);
  let landing = null;
  // prefer open ground with ~1 unit of room around the die so events have space; fall back to any free spot
  for (let i = 0; i < 140 && !landing; i++) { const p = { x: R(-5.2, 5.2), z: R(-4.05, 4.05) }; if (space.allowed(p, dieRadius + (i < 100 ? 1.0 : 0.05), objs)) landing = p; }
  landing ??= space.nearest(plaza, dieRadius, objs) ?? { x: plaza.x, z: plaza.z };
  die.pos.set(landing.x, die.half + 0.05, landing.z);
  die.yaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R(-0.5, 0.7));
  die.obj.position.set(landing.x, 7, landing.z);
  phase = { k: "fall", t: 0 };
  setCap(`주사위 ${value}…`);
  // instant reaction (no AI involved): everyone stops, looks up and startles
  residents.forEach((r, i) => { r.mode = "script"; r.cmd = null; r.look = 1; r.heading = Math.atan2(landing.x - r.pos.x, landing.z - r.pos.z); setTimeout(() => r.setMood("surprise", 1.6), 200 + i * 90); });
}
function onLand() {
  die.landed = true; die.settled = true; shake = 0.35; leafImpulse = time;
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xa6aaa0, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(die.pos.x, 0.07, die.pos.z); scene.add(m); rings.push({ m, t: 0 });
  residents.forEach((r, i) => {
    const d = distance(r.pos, die.pos);
    if (d < 2.4) { // too close: flee
      const away = offset(r.pos, unit(die.pos, r.pos), 1.5 + R(0, 0.8));
      r.walkTo(space.nearest(away, 0.2, solids()) ?? away, 2.4, { ignoreDie: true }); r.setMood("surprise", 2); r.hopT = 0;
    } else { // far enough: curious
      const a = i * 1.7 + R(-0.3, 0.3);
      r.walkTo({ x: die.pos.x + Math.cos(a) * 2.3, z: die.pos.z + Math.sin(a) * 2.3 }, 0.9); r.setMood("calm", 1);
    }
  });
  phase = { k: "wait", t: 0 };
}

// ---------- input ----------
btn.onclick = roll;
let down = null;
viewport.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
viewport.addEventListener("pointerup", (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) roll(); down = null; });
addEventListener("keydown", (e) => { if (e.code === "Space" && e.target === document.body) { e.preventDefault(); roll(); } });

// ---------- loop ----------
const tumble = new THREE.Quaternion(), spin = new THREE.Euler(), wob = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.065, (now - last) / 1000)); last = now; time += dt;
  // die: Codex-style arc fall with tumble that unwinds into the settled yaw, then a decaying bounce
  if (die.obj) {
    const o = die.obj;
    if (phase && phase.k === "fall") {
      phase.t += dt; const u = clamp(phase.t / 0.88);
      o.position.set(die.pos.x - 1.05 * (1 - u), die.half + 0.05 + 5.95 * (1 - u * u), die.pos.z - 0.55 * (1 - u));
      spin.set(-Math.PI * 2 * (1 - u), Math.PI * 1.49 * (1 - u), Math.PI * 2.55 * (1 - u));
      o.quaternion.copy(tumble.setFromEuler(spin).multiply(die.yaw));
      if (u === 1) { die.impactAt = time; onLand(); }
    } else if (die.settled) {
      const h = time - die.impactAt;
      o.position.set(die.pos.x, die.half + 0.05 + (h < 0.55 ? 0.27 * Math.abs(Math.sin(h * 13)) * Math.exp(-h * 6) : 0), die.pos.z);
      o.quaternion.copy(die.yaw);
      if (die.wobble > 0) { o.quaternion.multiply(wob.setFromAxisAngle(Z, Math.sin(time * 38) * die.wobble)); die.wobble = Math.max(0, die.wobble - dt * 0.12); }
    }
    if (die.blink > 0) { die.blink = Math.max(0, die.blink - dt * 0.45); const k = 1 - 0.88 * Math.max(0, Math.sin(die.blink * 12.5)) * (die.blink > 0 ? 1 : 0); die.circles.forEach((c) => (c.scale.y = k)); }
    die.hatch.forEach((h) => { h.open = mix(h.open, h.goal, Math.min(1, dt * 6)); h.pivot.rotation.x = h.open * 2.0; });
  }
  if (phase && phase.k === "wait") { phase.t += dt; if (phase.t > 2.4 && !runner) startEvent(); }
  if (runner) { runner.t += dt; while (runner && runner.i < runner.steps.length && runner.steps[runner.i].at <= runner.t) { const s = runner.steps[runner.i++]; (OPS[s.do] || (() => {}))(s); } }
  residents.forEach((r) => r.update(dt));
  separate();
  dyn.forEach((d) => { d.t += dt * 1.5; const e = 1 - Math.pow(1 - clamp(d.t), 3); d.g.scale.setScalar(Math.max(0.01, e)); });
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; r.m.scale.setScalar(1 + r.t * 3); r.m.material.opacity = Math.max(0, 0.8 - r.t * 1.2); if (r.t > 0.7) { scene.remove(r.m); rings.splice(i, 1); } }
  // environment (Codex updateEnvironment): paper leaves sway, pinwheel turns; a landing makes them tremble
  const amp = reduced.matches ? 0.45 : 1, since = time - leafImpulse;
  const tremor = since < 2 ? Math.sin(since * 16) * 0.22 * Math.exp(-since * 2.8) : 0;
  for (const { item, phase: ph, amount } of paperLeaves) { item.rotation.z = (Math.sin(time * 1.26 + ph) * amount + tremor) * amp; item.rotation.x = Math.sin(time * 0.76 + ph) * amount * 0.58 * amp; }
  village.wheel.rotation.z += dt * (0.36 + (since < 2 ? 3 * Math.exp(-since * 1.5) : 0));
  // camera: fixed orthographic three-quarter view; events pan + zoom gently (max 1.4)
  cam.focus.lerp(camGoal.focus, Math.min(1, dt * 2)); cam.zoom = mix(cam.zoom, camGoal.zoom, Math.min(1, dt * 2));
  shake = Math.max(0, shake - dt * 1.2);
  camera.position.copy(EYE).add(cam.focus); camera.position.y += Math.sin(time * 60) * shake * 0.12 * amp;
  camera.lookAt(cam.focus);
  if (Math.abs(camera.zoom - cam.zoom) > 1e-4) { camera.zoom = cam.zoom; camera.updateProjectionMatrix(); }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
window.__world = { residents, die, world, roll, EVENTS, get runner() { return runner; }, get phase() { return phase; }, get time() { return time; } };
requestAnimationFrame(frame);
