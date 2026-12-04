// Offline event library (stage 1). Each event: weight(facts) + build(facts, n) -> JSON-like step list for the engine's event runner.
// No number->event fixed mapping: weights depend on die *facts* (pip count, landing distance, shadow) and on recent history.
export const EVENTS = [
  {
    id: "hatch_house", title: "점이 문이 되다",
    weight: (f) => (f.value >= 3 ? 3 : 0.25),
    build: (f, n) => {
      const k = Math.min(f.value, n);
      const s = [
        { at: 0.0, do: "camera", focus: "die", zoom: 1.45 },
        { at: 0.0, do: "walkTo", who: "all", target: "die.base", speed: 2.0 },
        { at: 2.4, do: "vanish", who: "first:" + k },
        { at: 2.6, do: "hatch", pips: Array.from({ length: k }, (_, i) => i), open: 1 },
      ];
      for (let i = 0; i < k; i++) s.push({ at: 3.3 + i * 0.45, do: "rise", who: "r" + i, pip: i });
      s.push({ at: 3.3 + k * 0.45, do: "emote", who: "all", mood: "happy", dur: 4 });
      s.push({ at: 3.3 + k * 0.45, do: "wave", who: "all", dur: 3.5 });
      s.push({ at: 8.0, do: "hatch", pips: Array.from({ length: k }, (_, i) => i), open: 0 });
      s.push({ at: 8.2, do: "end" });
      return s;
    },
  },
  {
    id: "die_wakes", title: "눈 깜빡이는 주사위",
    weight: (f) => (f.value <= 2 ? 3 : 0.6),
    build: () => [
      { at: 0.0, do: "camera", focus: "die", zoom: 1.5 },
      { at: 0.0, do: "walkTo", who: "all", target: "die.ring", speed: 0.9 },
      { at: 1.8, do: "blink" },
      { at: 3.2, do: "emote", who: "all", mood: "surprise", dur: 1.5 },
      { at: 3.2, do: "hop", who: "all" },
      { at: 4.2, do: "wobble", amp: 0.12 },
      { at: 4.6, do: "walkTo", who: "near", target: "die.base", speed: 1.2 },
      { at: 5.8, do: "wave", who: "near", dur: 2 },
      { at: 6.2, do: "spawn", kind: "sapling", place: "die.side" },
      { at: 6.4, do: "emote", who: "all", mood: "happy", dur: 3 },
      { at: 9.0, do: "end" },
    ],
  },
  {
    id: "ride_die", title: "꼭대기 도전",
    weight: () => 1.1,
    build: () => [
      { at: 0.0, do: "camera", focus: "die", zoom: 1.3 },
      { at: 0.2, do: "walkTo", who: "near", target: "die.base", speed: 1.8 },
      { at: 0.4, do: "walkTo", who: "others", target: "die.ring", speed: 1.4 },
      { at: 2.0, do: "emote", who: "near", mood: "calm", dur: 1 },
      { at: 2.4, do: "climb", who: "near" },
      { at: 3.4, do: "wobble", amp: 0.1 },
      { at: 3.6, do: "emote", who: "near", mood: "happy", dur: 4 },
      { at: 3.6, do: "wave", who: "near", dur: 3 },
      { at: 3.9, do: "hop", who: "others" },
      { at: 3.9, do: "emote", who: "others", mood: "surprise", dur: 2 },
      { at: 7.4, do: "emote", who: "others", mood: "happy", dur: 2 },
      { at: 8.6, do: "end" },
    ],
  },
  {
    id: "picnic_shadow", title: "그림자 소풍",
    weight: (f) => 1.2 + (f.landDist > 3 ? 0.5 : 0),
    build: () => [
      { at: 0.0, do: "camera", focus: "die", zoom: 1.2 },
      { at: 0.2, do: "walkTo", who: "all", target: "die.shadow", speed: 1.8 },
      { at: 2.8, do: "spawn", kind: "blanket", place: "die.shadow" },
      { at: 3.4, do: "sit", who: "all", on: 1 },
      { at: 3.6, do: "emote", who: "all", mood: "happy", dur: 3 },
      { at: 7.0, do: "sit", who: "all", on: 0 },
      { at: 7.6, do: "end" },
    ],
  },
];
