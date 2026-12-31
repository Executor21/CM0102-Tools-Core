// 3.6: a last holder that is made up for the FA Trophy is a club of the fifth level. With the best club of England there it was in the FA Cup twice (1969-70: eng_fa_cup.cpp wrote past its 152 clubs)
import test from "node:test"; import assert from "node:assert"; import * as fs from "fs"; import * as os from "os"; import * as path from "path";
import { adaptApply } from "../../src/db/adapt"; import { Database } from "../../src/db/database"; import { importHistoryData } from "../../src/db/historyimport";
const CLEAN = process.env.CM_CLEAN_DATA, CUPS = ["English FA Trophy", "English Conference Cup"];
const copy = () => { const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "c36-")), "Data"); fs.cpSync(CLEAN!, d, { recursive: true, dereference: true }); for (const f of fs.readdirSync(d)) fs.chmodSync(path.join(d, f), 0o777); return d; };
const check = (d: string, year?: number) => {
  const db = new Database(d), b = fs.readFileSync(path.join(d, "club_comp_history.dat")), conf = db.comps.indexOf("English Conference");
  for (const n of CUPS) {
    const c = db.comps.indexOf(n), rows: Buffer[] = []; for (let i = 0; i + 26 <= b.length; i += 26) if (b.readInt32LE(i + 4) === c) rows.push(b.subarray(i, i + 26)); assert.strictEqual(rows.length, 1, n); if (year) assert.strictEqual(rows[0].readInt16LE(8), year);
    for (const o of [10, 14, 18]) { const w = rows[0].readInt32LE(o); assert.ok(w >= 0, n); assert.strictEqual(db.cbuf.readInt32LE(w * 581 + 87), conf, `${n}: ${db.clubNames[w]}`); }
  }
};
test("Import History with a start in 1969: the holder of the FA Trophy comes from the Conference", { skip: !CLEAN }, () => {
  const d = copy(); importHistoryData(d, { comps: [], awards: [], marked: false, faults: null, bad: [] }, { start: 1969 }); check(d, 1968);
});
test("Adapt of a database without winners of the FA Trophy: the holder comes from the Conference", { skip: !CLEAN }, () => {
  const src = copy(), out = path.join(path.dirname(src), "Out"), a = new Database(src), ids = CUPS.map(n => a.comps.indexOf(n)), f = path.join(src, "club_comp_history.dat"), h = fs.readFileSync(f), keep: Buffer[] = []; assert.ok(ids.every(i => i >= 0));
  for (let i = 0; i + 26 <= h.length; i += 26) if (!ids.includes(h.readInt32LE(i + 4))) keep.push(Buffer.from(h.subarray(i, i + 26)));
  keep.forEach((r, i) => r.writeInt32LE(i, 0)); fs.writeFileSync(f, Buffer.concat(keep));
  const r: any = adaptApply(src, out, {}, { gameData: CLEAN!, dbExe: "", full: true, fillLeagues: true, startYear: 1969 }); check(r.dataDir ?? out);
});
