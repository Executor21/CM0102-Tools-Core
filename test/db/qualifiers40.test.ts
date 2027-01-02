// The qualifiers for fewer nations of Europe and Asia (4.0.0): bytes against the untouched exe, and the size of the groups
import { test } from "node:test"; import assert from "node:assert/strict"; import * as fs from "fs";
import { hideNations, qualifiersPatch } from "../../src/db/qualifiers";
import type { Database } from "../../src/db/database";
import { NATION_SIZE } from "../../src/db/schema";
import { CONFIG } from "../../src/db/config";
/** a database with so many nations in Europe and Asia */
function world(europe: number, asia: number): Database {
  const names = [...Array.from({ length: europe }, (_, i) => `Euro ${i}`), ...Array.from({ length: asia }, (_, i) => `Asia ${i}`), "Brazil"], nbuf = Buffer.alloc(names.length * NATION_SIZE);
  names.forEach((_, i) => nbuf.writeInt32LE(i < europe ? 2 : i < europe + asia ? 1 : 5, i * NATION_SIZE + 113));
  return { nbuf, nations: names, nationId: new Map(names.map((n, i) => [n.toLowerCase(), i])), dirty: new Set<string>() } as unknown as Database;
}
test("51 nations in Europe and 45 in Asia need no change, 41 to 49 cannot be played", () => {
  assert.equal(qualifiersPatch(world(51, 45)), null);
  for (const n of [49, 41, 29]) assert.throws(() => qualifiersPatch(world(n, 45)), /cannot be played/);
  assert.throws(() => qualifiersPatch(world(51, 42)), /cannot be played/);
});
test("nations leave only Europe and Asia, and only once", () => {
  const db = world(52, 45); assert.deepEqual(hideNations(db, ["Euro 3", "Asia 2", "Brazil", "Nobody"]), ["Euro 3", "Asia 2"]);
  assert.equal(db.nbuf.readInt32LE(3 * NATION_SIZE + 113), -1); assert.ok(db.dirty.has("nation.dat")); assert.deepEqual(hideNations(db, ["Euro 3"]), []); assert.equal(qualifiersPatch(db), null);
});
test("the patch holds the bytes of the original exe", { skip: !process.env.CM0102_EXE }, () => {
  const exe = fs.readFileSync(process.env.CM0102_EXE!);
  for (const [e, a] of [[38, 40], [37, 40], [35, 45], [50, 45]]) {
    const p = qualifiersPatch(world(e, a))!; let end = 0; assert.equal(p.zones.Europe, e);
    for (const b of p.bytes) { assert.ok(b.at >= end); assert.equal(b.old.length, b.new.length); end = b.at + b.old.length / 2; assert.equal(exe.subarray(b.at, end).toString("hex"), b.old, b.at.toString(16)); }
  }
});
/** what the 45 bytes work out, for the groups from -1 on */
const sizes = (nations: number, groups: number, most: number) => Array.from({ length: groups }, (_, i) => Math.min(most, Math.floor(nations / groups) + (i < nations % groups ? 1 : 0)));
test("every nation has a place in the groups, or the last one or three stay out as in the old databases", () => {
  const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
  for (const n of [35, 36, 37, 38]) { assert.equal(sum(sizes(n - 2, 9, 4)), n - 2); assert.ok(n - 1 - sum(sizes(n - 1, 9, 4)) <= 1); for (const [out, g] of [[1, 9], [2, 9], [3, 8]]) { const s = sizes(n - out, g, 4); assert.ok(n - out - sum(s) <= 3); assert.ok(Math.min(...s) >= 3); } }
  for (const out of [1, 2]) { const s = sizes(50 - out, 9, 6); assert.equal(sum(s), 50 - out); assert.ok(Math.min(...s) >= 5); }
});
test("zoneNeed is the original number until an app says another", () => { assert.equal(CONFIG.zoneNeed("Europe", 51), 51); });
