// Core 3.9: own numbers of clubs in 12 more nations, and the numbers of every season 1965-66 to 2000-01. Needs env CM_CLEAN_DATA (clean 3.9.68 Data) for the database part, CM_CLEAN_EXE (the original cm0102.exe) for the bytes; else skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as api from "../../src/db/api";
import { Database } from "../../src/db/database";
import * as S from "../../src/db/schema";

const CLEAN = process.env.CM_CLEAN_DATA, skip = !CLEAN, EXE = process.env.CM_CLEAN_EXE;
const NEW = ["Germany", "Croatia", "Russia", "France", "Holland", "Belgium", "Scotland", "Northern Ireland", "Sweden", "Denmark", "Turkey", "Japan"], ALL = ["England", "Greece", "Spain", "Portugal", "Italy", ...NEW];
const copy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "cm39-")); fs.cpSync(CLEAN!, d, { recursive: true }); return d; }, gone = (d: string) => fs.rmSync(d, { recursive: true, force: true });
const counts = (d: string) => { const db = new Database(d), m = new Map<string, number>(); for (let c = 0; c < db.nDom; c++) { const n = db.comps[db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV)]; m.set(n ?? "", (m.get(n ?? "") ?? 0) + 1); } return m; };
const wait = (d: string, patches: unknown[]) => fs.writeFileSync(path.join(d, "builder_names.json"), JSON.stringify({ renames: [], patches }));
const fits = (b: Buffer, place: string, sizes: Record<string, number>) => {
  const l = api.freeSizeBytes(place, sizes).slice().sort((x, y) => x.at - y.at);
  l.forEach((x, i) => { assert.equal(b.subarray(x.at, x.at + x.old.length / 2).toString("hex"), x.old, `${place} ${x.at.toString(16)}`); assert.equal(x.old.length, x.new.length); if (i) assert.ok(x.at >= l[i - 1].at + l[i - 1].old.length / 2, `${place} ${x.at.toString(16)} twice`); }); return l;
};

test("3.9: the numbers of every season can be played, and fit the original exe", { skip: !EXE }, () => {
  const b = fs.readFileSync(EXE!); let n = 0;
  for (const p of ALL) for (let y = api.SEASON_FIRST; y <= api.SEASON_LAST; y++) { const s = api.seasonSizes(p, y); if (!s) continue; assert.equal(api.freeProblem(p, s), "", `${p} ${y}`); fits(b, p, s); n++; }
  assert.ok(n > 400, String(n)); assert.equal(api.seasonSizes("Northern Ireland", 1980), null); assert.equal(api.seasonSizes("Scotland", 1970), null); assert.equal(api.seasonSizes("England", 1964), null);
  assert.deepEqual(Object.values(api.seasonSizes("England", 1987)!), [21, 23, 24, 24, 22]); assert.deepEqual(api.seasonSizes("Sweden", 1991), { "Swedish Premier Division": 10 });
});
test("3.9: own numbers in the new nations: the limits, and the cups follow", { skip: !EXE }, () => {
  const b = fs.readFileSync(EXE!), has = (l: { at: number; new: string }[], at: number, v: string) => assert.ok(l.some(x => x.at === at && x.new === v), at.toString(16));
  const F = (x: number, y: number) => ({ "French First Division": x, "French Second Division": y }); assert.match(api.freeProblem("France", F(17, 20)), /18 to 20/);
  has(fits(b, "France", F(18, 18)), 0x1b92ed, "24"); assert.ok(!fits(b, "France", F(20, 22)).some(x => x.at === 0x1b92ed));   // the league of the reserve sides stays at 72
  has(fits(b, "Holland", { "Dutch Premier Division": 18, "Dutch First Division": 20 }), 0x1f4a63 - 0, fits(b, "Holland", { "Dutch Premier Division": 18, "Dutch First Division": 20 }).find(x => x.at === 0x1f4a63)!.new);
  assert.match(api.freeProblem("Croatia", { "Croatian First Division": 12, "Croatian Second Division North": 14 }), /48 clubs together or more/); assert.match(api.freeProblem("Scotland", { "Scottish Premier Division": 11 }), /cannot change/);
  const N = (x: number, y: number) => ({ "Northern Irish League Premier Division": x, "Northern Irish League First Division": y }); fits(b, "Northern Ireland", N(16, 16)); fits(b, "Northern Ireland", N(8, 12)); assert.match(api.freeProblem("Northern Ireland", N(8, 8)), /20 clubs together or more/);
  for (const p of NEW) assert.equal(api.freeSizeBytes(p, {}).length, 0, p);
});
for (const y of [1970, 1987, 1993, 1995]) test(`3.9: the sizes of ${y} in every nation`, { skip }, () => {
  const d = copy(); try {
    const was = counts(d), list: api.SizeArgs[] = ALL.filter(p => api.seasonSizes(p, y)).map(place => ({ place, on: true, sizes: api.seasonSizes(place, y)!, season: y })), r = api.writeSizes(d, list).reports, now = counts(d);
    for (const [i, a] of list.entries()) if (r[i].on) for (const [n, k] of Object.entries(a.sizes!)) assert.equal(now.get(n), k, n);
    assert.equal([...now.values()].reduce((a, b) => a + b, 0), [...was.values()].reduce((a, b) => a + b, 0)); for (const x of r) if (x.on) assert.equal(x.patch.season, y);
    wait(d, r.filter(x => x.on).map(x => x.patch)); const c = api.sizeChoices(d); assert.equal(c.find(x => x.place === "Italy")!.free!.season, r.find(x => x.place === "Italy")!.on ? y : null);
    const back = api.writeSizes(d, list.map(a => ({ place: a.place, on: false }))).reports; assert.ok(back.every(x => !x.on)); const end = counts(d);
    for (const x of c) for (const v of x.divisions) if (v.normal !== null) assert.equal(end.get(v.name), v.normal, v.name);
  } finally { gone(d); }
});
test("3.9: Scotland takes the leagues of its seasons whole", { skip }, () => {
  const d = copy(); try {
    const s = api.seasonSizes("Scotland", 1980)!; assert.deepEqual(Object.values(s), [10, 14, 14, 10]); assert.match(api.freeProblem("Scotland", { ...s, "Scottish Third Division": 9 }), /cannot change/);
    const [r] = api.writeSizes(d, [{ place: "Scotland", on: true, sizes: s, season: 1980 }]).reports; assert.equal(counts(d).get("Scottish Premier Division"), 10); assert.match(r.patch.note, /Scottish Premier Division 10/);
    wait(d, [r.patch]); assert.equal(api.sizesNow([r.patch]).get("scottish premier division"), 10); assert.throws(() => api.previewSizes(d, [{ place: "Scotland", on: true, sizes: s }]), /already/);
    const f = api.sizeChoices(d).find(c => c.place === "Scotland")!.free!; assert.equal(f.season, 1980); assert.equal(f.seasons.length, 36); assert.match(f.seasons[0].why, /too few Scottish clubs/);
  } finally { gone(d); }
});
