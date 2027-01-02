// Core 3.8: own numbers of clubs in Greece, England, Spain, Portugal and Italy. Needs env CM_CLEAN_DATA (clean 3.9.68 Data) for the database part, CM_CLEAN_EXE (the original cm0102.exe) for the bytes; else skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as api from "../../src/db/api";
import { Database } from "../../src/db/database";
import * as FREE_DATA from "../../src/db/freesizes.json";
import * as S from "../../src/db/schema";

const CLEAN = process.env.CM_CLEAN_DATA, skip = !CLEAN, EXE = process.env.CM_CLEAN_EXE, FREE: Record<string, any> = (FREE_DATA as any).default ?? FREE_DATA;
const copy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "cm38-")); fs.cpSync(CLEAN!, d, { recursive: true }); return d; };
const counts = (d: string) => { const db = new Database(d), m = new Map<string, number>(); for (let c = 0; c < db.nDom; c++) { const n = db.comps[db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV)]; if (n) m.set(n, (m.get(n) ?? 0) + 1); } return m; };
const wait = (d: string, patches: unknown[]) => fs.writeFileSync(path.join(d, "builder_names.json"), JSON.stringify({ renames: [], patches }));
const E = (a: number, b: number, c: number, e: number) => ({ "English Premier Division": a, "English First Division": b, "English Second Division": c, "English Third Division": e }), G = (a: number, b: number) => ({ "Greek National A Division": a, "Greek National B Division": b });
const P = (a: number, b: number) => ({ "Portuguese Premier League": a, "Portuguese Second League": b });

test("3.8: every number of clubs fits the original exe, and nothing touches", { skip: !EXE }, () => {
  const b = fs.readFileSync(EXE!); let sets = 0;
  const one = (place: string, sizes: Record<string, number>) => {
    if (api.freeProblem(place, sizes)) return; sets++; const l = api.freeSizeBytes(place, sizes).slice().sort((x, y) => x.at - y.at);
    l.forEach((x, i) => { assert.equal(b.subarray(x.at, x.at + x.old.length / 2).toString("hex"), x.old, `${place} ${x.at}`); assert.equal(x.old.length, x.new.length); if (i) assert.ok(x.at >= l[i - 1].at + l[i - 1].old.length / 2); });
  };
  for (let x = 10; x <= 24; x++) { for (let y = 10; y <= 24; y++) { one("Greece", G(x, y)); one("Portugal", P(x, y)); } one("Spain", { "Spanish First Division": x }); one("Italy", { "Italian Serie A": x }); }
  for (let a = 20; a <= 24; a++) for (let c = 20; c <= 24; c++) for (let e = 20; e <= 24; e++) one("England", E(a, c, e, 92 - a - c - e));
  assert.ok(sets > 400); assert.ok(Object.keys(FREE).length >= 10);
  for (const f of Object.values(FREE)) for (const [n, t] of Object.entries(f.dates as Record<string, string>)) assert.equal(t.length, 8 * (f.meets?.[n] ?? 2) * (Number(n) + (Number(n) % 2) - 1));
});
test("3.8: what the cups cannot hold is refused", () => {
  assert.equal(api.freeProblem("Greece", G(24, 20)), ""); assert.match(api.freeProblem("Greece", G(24, 21)), /44 clubs together, and now have 45/); assert.match(api.freeProblem("Greece", G(9, 14)), /10 to 24/); assert.match(api.freeProblem("Greece", G(14.5, 14)), /10 to 24/);
  // the FA Cup with 23 or 24 clubs in the Conference: its next list begins 8 bytes later, all 13 places or none
  const fa = (c: number) => api.freeSizeBytes("England", { ...E(20, 24, 24, 24), "English Conference": c }).filter(b => b.at >= 0x16fd7e && b.at <= 0x17000a && ![0x16fe0d, 0x16feab].includes(b.at)).map(b => parseInt(b.new, 16) - parseInt(b.old, 16));
  assert.deepEqual([fa(22).length, fa(20).length, fa(23), fa(24)], [0, 0, Array(13).fill(8), Array(13).fill(8)]);
  assert.equal(api.freeProblem("England", E(24, 24, 20, 24)), ""); assert.match(api.freeProblem("England", E(20, 20, 24, 24)), /must have 92/); assert.match(api.freeProblem("Italy", { "Italian Serie A": 21 }), /14 to 20/); assert.match(api.freeProblem("Italy", { "Italian Serie B": 18 }), /cannot change/); assert.match(api.freeProblem("Wales", {}), /no own numbers/);
  // the Greek Cup of 44 has no club of the lower divisions when the two take all its places: the loop that always took one is jumped over
  assert.ok(api.freeSizeBytes("Greece", G(24, 20)).some(x => x.at === 0x1e9b75 && x.new === "eb14")); assert.ok(!api.freeSizeBytes("Greece", G(23, 20)).some(x => x.at === 0x1e9b75));
  assert.equal(api.freeSizeBytes("Greece", G(14, 14)).length, 0); assert.equal(api.freeSizeBytes("England", {}).length, 0);
});
test("3.8: every division gets its clubs, the groups below stay full, and the way back", { skip }, () => {
  const d = copy(), was = counts(d), list: api.SizeArgs[] = [{ place: "England", on: true, sizes: E(24, 24, 20, 24) }, { place: "Greece", on: true, sizes: G(24, 20) }, { place: "Spain", on: true, sizes: { "Spanish First Division": 10 } }, { place: "Portugal", on: true, sizes: P(24, 10) }, { place: "Italy", on: true, sizes: { "Italian Serie A": 14 } }];
  const p = api.previewSizes(d, list); assert.deepEqual([...counts(d)], [...was]); const r = api.writeSizes(d, list).reports, now = counts(d); assert.deepEqual(r, p);
  for (const a of list) for (const [n, k] of Object.entries(a.sizes!)) assert.equal(now.get(n), k, n);
  for (const [n, k] of [["English Conference", 22], ["Spanish Second Division", 22], ["Spanish Second Division B1", 20], ["Spanish Second Division B4", 20], ["Portuguese Second Division B North", 20], ["Portuguese Second Division B South", 20], ["Italian Serie B", 20], ["Italian Serie C1/A", 18], ["Italian Serie C2/C", 18]] as [string, number][]) assert.equal(now.get(n), k, n);
  assert.equal([...now.values()].reduce((a, b) => a + b, 0), [...was.values()].reduce((a, b) => a + b, 0));
  assert.deepEqual(r.map(x => [x.id, x.drop, x.on]), ["England", "Greece", "Spain", "Portugal", "Italy"].map(n => ["free-size:" + n, "league-size:" + n, true])); assert.match(r[1].patch.note, /Greek National A Division 24, Greek National B Division 20 clubs/);
  wait(d, r.map(x => x.patch)); assert.deepEqual(api.sizeChoices(d).find(c => c.place === "Greece")!.free!.now, G(24, 20)); assert.throws(() => api.previewSizes(d, [list[1]]), /already/);
  const back = api.writeSizes(d, [{ place: "Greece", on: true, sizes: G(14, 14) }, { place: "Spain", on: false }]).reports; assert.equal(back[0].on, false); assert.equal(counts(d).get("Greek National A Division"), 16); assert.equal(counts(d).get("Spanish First Division"), 20);
});
test("3.8: the window knows where own numbers are possible", { skip }, () => {
  const l = api.sizeChoices(copy()), of = (n: string) => l.find(c => c.place === n)!; for (const n of ["England", "Greece", "Italy", "Portugal", "Spain"]) assert.ok(of(n).free, n);
  assert.equal(of("Spain").season, ""); assert.equal(of("England").season, "1980-81"); assert.equal(of("England").free!.exactly, 92); assert.equal(of("Greece").free!.atMost, 44); assert.equal(of("England").free!.divisions.filter(x => x.counts).length, 4); assert.equal(of("Portugal").free!.now, null);
  assert.throws(() => api.previewSizes(copy(), [{ place: "Spain", on: true }]), /no sizes of a season/);
});
