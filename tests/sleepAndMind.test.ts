import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSES, SESSION_TECHNIQUES, buildGuide, promptAt } from '../lib/meditation.ts';
import { EMPTY_SNORE_STATE, addReading, readSound, snoreSummary } from '../lib/snoring.ts';
import { makeNoise } from '../lib/sound.ts';

test('every meditation has guidance that fits its length', () => {
  const data = JSON.parse(readFileSync(new URL('../data/meditations.json', import.meta.url), 'utf8'));
  const sessions = data.categories.flatMap((c: { sessions: { id: string; duration: number }[] }) => c.sessions);
  for (const s of sessions) assert.ok(SESSION_TECHNIQUES[s.id], s.id);
  const all = [
    ...sessions.map((s: { id: string; duration: number }) => ({ techniques: SESSION_TECHNIQUES[s.id], minutes: s.duration })),
    ...COURSES.flatMap(c => c.lessons),
  ];
  for (const { techniques, minutes } of all) {
    const guide = buildGuide(techniques, minutes);
    assert.equal(guide[0].at, 0);
    guide.slice(1).forEach((p, i) => assert.ok(p.at - guide[i].at >= 20, 'each prompt stays long enough to read'));
    assert.ok(guide[guide.length - 1].at < minutes * 60);
  }
  const guide = buildGuide(['counting'], 8);
  assert.deepEqual([promptAt(guide, 0), promptAt(guide, 59), promptAt(guide, 60), promptAt(guide, 9999)], [0, 0, 1, 7]);
});

test('possible snoring is a loud, low sound that lasts', () => {
  const quiet = { low: 20, high: 15 }, snore = { low: 60, high: 20 }, hiss = { low: 60, high: 70 };
  const listen = (sound: (t: number) => typeof quiet, seconds: number) => {
    let state = EMPTY_SNORE_STATE;
    for (let i = 0; i <= seconds * 5; i++) state = addReading(state, sound(i / 5), i / 5);
    return snoreSummary(state.events);
  };
  assert.equal(listen(() => quiet, 60).count, 0);
  assert.equal(listen(t => (t > 5 && t % 5 < 1 ? hiss : quiet), 60).count, 0, 'hiss is not snoring');
  assert.equal(listen(t => (t === 10 ? snore : quiet), 60).count, 0, 'one knock is not snoring');
  const night = listen(t => (t >= 5 && t % 5 < 1.5 ? snore : quiet), 59);
  assert.equal(night.count, 11);
  assert.ok(night.seconds >= 13 && night.seconds <= 17);
});

test('sound readings look at the right pitches', () => {
  const spectrum = new Uint8Array(1024); // 48 kHz: each step is about 23 Hz
  spectrum.fill(255, 2, 22);
  const r = readSound(spectrum, 48000);
  assert.ok(r.low > 85 && r.high === 0);
});

test('sleep sounds stay in range and loop without a jump', () => {
  for (const color of ['white', 'pink', 'brown'] as const) {
    const noise = makeNoise(color, 48000);
    assert.equal(noise.length, 48000);
    assert.ok(noise.every(v => Math.abs(v) <= 1));
  }
  const brown = makeNoise('brown', 48000);
  assert.ok(Math.abs(brown[0] - brown[47999]) < 0.1);
});
