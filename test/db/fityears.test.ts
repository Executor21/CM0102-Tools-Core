// 3.3.0: databases of other seasons and patches fitted to CM0102: winners, Holland, the MLS, the youth
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { adaptApply } from "../../src/db/adapt";
import { readIndex } from "../../src/db/blank";
import { dropLaterWinners, moveWinners } from "../../src/db/fityears";
import { decodeText, encodeText } from "../../src/db/text";
import { CLUB_SIZE as CLUB, COMP_SIZE as COMP } from "../../src/db/schema";

const names = (size: number, l: string[]) => Buffer.concat(l.map((n, i) => { const b = Buffer.alloc(size); b.writeInt32LE(i, 0); encodeText(n, 51).copy(b, 4); return b; }));
const rows = (size: number, l: [number, number, number][], from = 0) => Buffer.concat(l.map(([c, y, w], i) => { const b = Buffer.alloc(size); b.writeInt32LE(from + i, 0); b.writeInt32LE(c, 4); b.writeInt16LE(y, 8); b.writeInt32LE(w, 10); return b; }));
const base = () => ({ "club_comp.dat": names(COMP, ["English Premier Division", "Italian Serie A"]), "club.dat": names(CLUB, ["Arsenal", "Leeds", "Milan"]) });
const list = (b: Buffer, size: number) => Array.from({ length: b.length / size }, (_, i) => [b.readInt32LE(i * size), b.readInt32LE(i * size + 4), b.readInt16LE(i * size + 8)]);

test("winners after the start are taken out, the numbers go on without a gap", () => {
  const clean = { ...base(), "club_comp_history.dat": rows(26, [[0, 1991, 0], [0, 1992, 1], [0, 1993, 0], [1, 1991, 2]]) };
  const F: Record<string, Buffer> = { ...base(), "club_comp_history.dat": rows(26, [[0, 1991, 0], [0, 1993, 0], [0, 2001, 1], [1, 1994, 2]]),
    "nation_comp_history.dat": rows(26, [[2, 1990, 0], [3, 2000, 1], [3, 1997, 1]], 4), "staff_comp_history.dat": rows(58, [[0, 1993, 1], [0, 1995, 1]]) };
  const took = dropLaterWinners(F, 1993, clean);
  assert.deepEqual([...took], [[19, 2], [20, 1], [18, 1]]);
  assert.deepEqual(list(F["club_comp_history.dat"], 26), [[0, 0, 1991], [1, 0, 1993]]);
  assert.deepEqual(list(F["nation_comp_history.dat"], 26), [[2, 2, 1990], [3, 3, 1992]]);   // the only holder stays, as the one of the year before
  assert.deepEqual(list(F["staff_comp_history.dat"], 58), [[0, 0, 1993]]);
});

test("a competition that writes 1993 for the season 1993-94 ends one year earlier", () => {
  const clean = { ...base(), "club_comp_history.dat": rows(26, [[0, 1990, 0], [0, 1991, 1], [0, 1992, 2], [0, 1993, 1], [0, 1994, 0]]) };
  const F: Record<string, Buffer> = { ...base(), "club_comp_history.dat": rows(26, [[0, 1989, 0], [0, 1990, 1], [0, 1991, 2], [0, 1992, 1], [0, 1993, 0]]), "nation_comp_history.dat": Buffer.alloc(0), "staff_comp_history.dat": Buffer.alloc(0) };
  dropLaterWinners(F, 1993, clean); assert.equal(list(F["club_comp_history.dat"], 26).pop()![2], 1992);
});

test("winners in real years go back to the dates of the people", () => {
  const F = { "club_comp_history.dat": rows(26, [[0, 2016, 0], [0, 0, 0]]), "nation_comp_history.dat": rows(26, [[1, 2014, 0]]) };
  assert.equal(moveWinners(F, -15), 2); assert.deepEqual([...list(F["club_comp_history.dat"], 26), ...list(F["nation_comp_history.dat"], 26)].map(r => r[2]), [2001, 0, 1999]);
});

// CM_OLD_DATABASES: the folder "Databases/Old Patches" of Databases.7z (the others lie beside it), CM_DATA: the Data folder of CM 01-02
const DB = process.env.CM_OLD_DATABASES ? path.dirname(process.env.CM_OLD_DATABASES) : "", GAME = process.env.CM_DATA ?? process.env.CM_CLEAN_DATA ?? "", sat = DB && fs.existsSync(path.join(DB, "Saturn 2016-2020")) ? path.join(DB, "Saturn 2016-2020") : "";
const out = (d: string, o: object) => { const t = fs.mkdtempSync(path.join(os.tmpdir(), "cmf-")), r = adaptApply(d, t, {}, { gameData: GAME, full: true, moveClubs: true, ...o }); return { r, d: r.dataDir, b: (f: string) => fs.readFileSync(path.join(r.dataDir, f)) }; };
const nameList = (b: Buffer, size: number) => Array.from({ length: b.length / size }, (_, i) => decodeText(b, i * size + 4, 51).trim());

test("Saturn: Netherlands becomes Holland with its clubs, no second nation; NIFL Championship 1 is the Irish League First Division", { skip: !sat || !GAME }, () => {
  const v1 = fs.readdirSync(sat).find(n => /\(v1\)/.test(n))!, src = path.join(sat, v1, "Data"), x = out(src, { winnersBy: -15 }), nat = nameList(x.b("nation.dat"), 290);
  assert.equal(nat.filter(n => /^(Holland|Netherlands)$/.test(n)).join(), "Holland");
  const cl = x.b("club.dat"), at = nat.indexOf("Holland"); let n = 0; for (let i = 0; i < cl.length; i += CLUB) if (cl.readInt32LE(i + 83) === at) n++; assert.ok(n >= 34, String(n));
  const cc = nameList(x.b("club_comp.dat"), COMP), div = cc.indexOf("Irish League First Division"); assert.ok(div >= 0 && !cc.includes("NIFL Championship 1"));
  let k = 0; for (let i = 0; i < cl.length; i += CLUB) if (cl.readInt32LE(i + 87) === div) k++; assert.ok(k >= 8, String(k));
  const h = x.b("club_comp_history.dat"); for (let i = 0; i < h.length; i += 26) assert.ok(h.readInt16LE(i + 8) <= 2005);
});

test("1977-78: the MLS has twelve clubs and the others of the NASL play in the A-League", { skip: !DB || !GAME || !fs.existsSync(path.join(DB, "Old Patches", "CM 77-78")) }, () => {
  const top = path.join(DB, "Old Patches", "CM 77-78"), x = out(path.join(top, "Data"), { startYear: 1977 }), cc = nameList(x.b("club_comp.dat"), COMP), cl = x.b("club.dat");
  const size = (d: string) => { const at = cc.indexOf(d); let n = 0; for (let i = 0; i < cl.length; i += CLUB) if (cl.readInt32LE(i + 87) === at) n++; return n; };
  assert.equal(size("American Major League"), 12); assert.ok(size("American A-League") > 0); assert.ok(x.r.report.some(l => /it has twelve places/.test(l)));
  // the Confederations Cup needs a holder: fifa_confed..cpp 881
  const nc = x.b("nation_comp.dat"), h = x.b("nation_comp_history.dat"), id = nc.readInt32LE(nameList(nc, COMP).indexOf("Confederations Cup") * COMP), y: number[] = [];
  for (let i = 0; i < h.length; i += 26) if (h.readInt32LE(i + 4) === id) y.push(h.readInt16LE(i + 8)); assert.deepEqual(y, [1976]);
});

test("a database with a byte after its last winner: the new rows are in their place", { skip: !sat || !GAME }, () => {
  const v3 = fs.readdirSync(sat).find(n => /\(v3\)/.test(n))!, src = path.join(sat, v3, "Data"); assert.notEqual(fs.statSync(path.join(src, "club_comp_history.dat")).size % 26, 0);
  const h = out(src, { winnersBy: -16 }).b("club_comp_history.dat"); assert.equal(h.length % 26, 0);
  for (let i = 0; i < h.length; i += 26) { assert.equal(h.readInt32LE(i), i / 26); assert.ok(h.readInt16LE(i + 8) < 2005); }
});

test("1970-71: the last CONCACAF Champions Cup has a runner-up for the World Club Championship", { skip: !DB || !GAME || !fs.existsSync(path.join(DB, "Old Patches", "CM 70-71")) }, () => {
  const top = path.join(DB, "Old Patches", "CM 70-71"), x = out(path.join(top, "Data"), { startYear: 1970 }), cup = nameList(x.b("club_comp.dat"), COMP).indexOf("CONCACAF Champions Cup"), h = x.b("club_comp_history.dat"); let last = -1;
  for (let i = 0; i < h.length; i += 26) if (h.readInt32LE(i + 4) === cup && (last < 0 || h.readInt16LE(i + 8) > h.readInt16LE(last + 8))) last = i;
  assert.equal(h.readInt16LE(last + 8), 1970); assert.ok(h.readInt32LE(last + 14) >= 0); assert.notEqual(h.readInt32LE(last + 14), h.readInt32LE(last + 10));
});

test("Saturn v7: the Confederations Cup is one of national teams, not Northern Irish Group C; the Asian Games have winners of Asia", { skip: !sat || !GAME }, () => {
  const v7 = fs.readdirSync(sat).find(n => /\(v7\)/.test(n))!, x = out(path.join(sat, v7, "Data"), { winnersBy: -17 }), nc = x.b("nation_comp.dat"), cups = nameList(nc, COMP), cc = nameList(x.b("club_comp.dat"), COMP), D = x.b("club.dat").length / CLUB, nat = nameList(x.b("nation.dat"), 290), h = x.b("nation_comp_history.dat");
  assert.deepEqual(cups, nameList(fs.readFileSync(path.join(GAME, "nation_comp.dat")), COMP)); assert.ok(cc.includes("Northern Irish Group C")); assert.ok(!cc.includes("Confederations Cup"));
  const wins = (n: string) => { const id = nc.readInt32LE(cups.indexOf(n) * COMP), l: string[] = []; for (let i = 0; i < h.length; i += 26) if (h.readInt32LE(i + 4) === id) l.push(nat[h.readInt32LE(i + 10) - D]); return l; };
  assert.ok(wins("Confederations Cup").includes("Brazil")); assert.ok(wins("Asian Games Football Tournament").includes("Iran")); assert.ok(!wins("Asian Games Football Tournament").includes("Mexico"));
  const n0 = x.b("club_comp_history.dat").length / 26; for (let i = 0; i < h.length; i += 26) assert.equal(h.readInt32LE(i), n0 + i / 26);
  // index.dat counts the rows that are there, else the game stops at the leagues: Setup..cpp 1672
  assert.equal(readIndex(x.b("index.dat")).entries.find(e => e.tid === 20)!.count, h.length / 26);
});
