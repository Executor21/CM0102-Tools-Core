// The list of the hosts of the tournaments for starts after 2001 (Core 4.0): hosts.json is made by tools/hosts.py, which runs the original code beside ours.
import test from "node:test"; import assert from "node:assert/strict"; import * as fs from "fs";
// @ts-ignore
import * as sy from "../../src/exe/core/startyear"; 
// @ts-ignore
import * as guard from "../../src/exe/core/guard";
const WC = 0xf79c, EURO = 0xf7a4, US = 0xf4f8, MEXICO = 0xf3d0, GERMANY = 0xf314, EXE = process.env.CM0102_EXE;
test("every edition of the first years after the start is in the list, with its host decided", () => {
  for (let y = 2002; y <= 2100; y++) {
    const l = sy.hostRows(y) as [number, number, number[], number, number, number][]; assert.equal(l.length, 57);
    for (const comp of [WC, EURO]) {
      const mine = l.filter(r => r[0] === comp), years = mine.map(r => r[1]).sort((a, b) => a - b), first = Math.ceil((y - (comp === WC ? 2 : 0)) / 4) * 4 + (comp === WC ? 2 : 0);
      assert.deepEqual(years, Array.from({ length: 8 }, (_, i) => first + 4 * i), `${y}`);
      for (const r of mine) if (r[1] <= y + 5) assert.notEqual(r[3], 254, `${y}: ${r[1]} has no host`);
      for (const r of mine) { assert.equal(r[2][3], 0); assert.equal(r[2][5], 0); }   // the game takes a second host only from the first candidate
    }
  }
});
test("the real hosts", () => {
  const host = (start: number, comp: number, y: number) => (sy.hostRows(start) as any[]).find(r => r[0] === comp && r[1] === y)![2].filter((x: number) => x);
  assert.deepEqual(host(2022, EURO, 2024), [GERMANY]); assert.deepEqual(host(2023, WC, 2026), [US, MEXICO]); assert.deepEqual(host(2025, WC, 2026), [US]); assert.equal(host(2026, WC, 2030).length, 2);
});
test("an exe goes there and back, also one of an older version", { skip: !EXE }, () => {
  const e = new Uint8Array(fs.readFileSync(EXE!));
  for (const y of [2002, 2005, 2023, 2026, 2027]) {
    const a = sy.setStartYear(e, y).bytes; assert.ok(sy.inspect(a).hostsRight); assert.equal(Buffer.compare(Buffer.from(sy.setStartYear(a, 2001).bytes), Buffer.from(e)), 0);
    const old = Uint8Array.from(e); sy.writeYear(old, y); sy.writeLongAgo(old, y); sy.writeSeasons(old, y); for (const [o, h] of (sy.FIRST_WORLD_CUP as any)[y] ?? []) Buffer.from(h, "hex").forEach((v, i) => { old[o + i] = v; }); sy.writeTitles(old, y);
    assert.equal(sy.inspect(old).hostsRight, false); assert.deepEqual(guard.foreign(old, sy.setStartYear(old, 2031).bytes), []); assert.equal(Buffer.compare(Buffer.from(sy.setStartYear(old, 2001).bytes), Buffer.from(e)), 0);
  }
});
