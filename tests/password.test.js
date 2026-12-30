import test from "node:test";
import assert from "node:assert/strict";
import {
  CHARACTER_SETS,
  calculateStrength,
  generatePassword,
  validateSettings,
} from "../js/password.js";

const all = { length: 20, uppercase: true, lowercase: true, numbers: true, symbols: true };

test("validation rejects missing types, invalid lengths and too-short selections", () => {
  assert.equal(validateSettings({ length: 10 }).field, "options");
  for (const length of [0, -1, 21, 2.5, NaN]) {
    assert.equal(validateSettings({ ...all, length }).field, "length");
    assert.throws(() => generatePassword({ ...all, length }), RangeError);
  }
  assert.match(validateSettings({ ...all, length: 3 }).message, /at least 4/);
  assert.throws(() => generatePassword({ length: 10 }), RangeError);
  assert.equal(validateSettings({ ...all, length: 4 }), null);
});

test("every combination uses only selected characters and includes each selected type", () => {
  const names = Object.keys(CHARACTER_SETS);
  for (let mask = 1; mask < 16; mask++) {
    const settings = Object.fromEntries(names.map((name, i) => [name, Boolean(mask & (1 << i))]));
    const selected = names.filter((name) => settings[name]).map((name) => CHARACTER_SETS[name]);
    for (const length of [selected.length, 10, 20]) {
      for (let i = 0; i < 5; i++) {
        const password = generatePassword({ ...settings, length });
        assert.equal(password.length, length);
        assert.ok([...password].every((char) => selected.some((set) => set.includes(char))));
        for (const set of selected) {
          assert.ok([...password].some((char) => set.includes(char)));
        }
      }
    }
  }
});

test("strength estimate preserves the original thresholds and clears invalid settings", () => {
  assert.equal(calculateStrength({ ...all, length: 0 }), -1);
  assert.equal(calculateStrength({ length: 12 }), -1);
  assert.equal(calculateStrength({ length: 20, uppercase: true }), 0);
  assert.equal(calculateStrength({ ...all, length: 5 }), 0);
  assert.equal(calculateStrength({ ...all, length: 6 }), 1);
  assert.equal(calculateStrength({ ...all, length: 8 }), 2);
  assert.equal(calculateStrength({ ...all, length: 12 }), 3);
});

test("random index rejects biased samples and does not use Math.random", () => {
  const samples = [0xffffffff, 0, 9];
  const randomSource = {
    getRandomValues(buffer) {
      assert.ok(buffer instanceof Uint32Array);
      buffer[0] = samples.shift();
      return buffer;
    },
  };
  const original = Math.random;
  Math.random = () => { throw new Error("Insecure randomness used"); };
  try {
    assert.equal(generatePassword({ length: 2, numbers: true }, randomSource), "09");
    assert.equal(samples.length, 0);
  } finally {
    Math.random = original;
  }
});

test("generation rejects candidates that omit a selected type", () => {
  // Uppercase followed by lowercase in a 52-character pool.
  const samples = [0, 1, 0, 26];
  const randomSource = {
    getRandomValues(buffer) {
      buffer[0] = samples.shift();
      return buffer;
    },
  };
  assert.equal(generatePassword({ length: 2, uppercase: true, lowercase: true }, randomSource), "Aa");
  assert.equal(samples.length, 0);
});

test("generation fails closed if secure randomness is unavailable", () => {
  assert.throws(() => generatePassword(all, null), /Secure random/);
});
