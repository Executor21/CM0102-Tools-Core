// 3.7: every byte that a start year writes is known to the guard. Needs CM0102_EXE, the untouched cm0102.exe 3.9.68.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sy = require("../../src/exe/core/startyear"), guard = require("../../src/exe/core/guard");
const EXE = process.env.CM0102_EXE;

test("every start year goes into the original exe, with and without the date-shift code, and from there to another one", { skip: !EXE }, () => {
  const orig = new Uint8Array(fs.readFileSync(EXE!)); let before = orig;
  for (let y = sy.MIN_YEAR; y <= sy.MAX_YEAR; y++) {
    const next = sy.setStartYear(orig, y, { titles: true }).bytes; assert.deepEqual(guard.foreign(orig, next), [], String(y));
    assert.deepEqual(guard.foreign(before, sy.setStartYear(before, y, { titles: true }).bytes), [], "to " + y); before = next;
    if (y > 2001) assert.deepEqual(guard.foreign(orig, sy.setStartYear(orig, y, { dateShift: true }).bytes), [], y + " with the date-shift code");
  }
});
test("an exe that an older version made gets the nations of its first World Cup", { skip: !EXE }, () => {
  const orig = new Uint8Array(fs.readFileSync(EXE!));
  for (const y of Object.keys(sy.FIRST_WORLD_CUP).map(Number)) {
    const right = sy.setStartYear(orig, y).bytes, old = Uint8Array.from(right); for (const [o, h] of sy.FIRST_WORLD_CUP[y]) for (let i = 0; i < h.length / 2; i++) old[o + i] = orig[o + i];
    assert.equal(sy.inspect(old).firstWorldCupRight, false); const next = Uint8Array.from(old); sy.writeFirstWorldCup(next, y); sy.writeHosts(next, y);
    assert.deepEqual(guard.foreign(old, next), [], String(y)); assert.ok(Buffer.from(next).equals(Buffer.from(right)));
  }
});
