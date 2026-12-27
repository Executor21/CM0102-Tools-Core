// 2.9: the crash causes of CM0102 Rust 2.2 (loadchecks.ts). Needs the clean CM0102 Data folder (env CM_CLEAN_DATA), skipped without it.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as path from "path";
import { Database } from "../../src/db/database";
import * as S from "../../src/db/schema";
import { loadChecks, leinsterClubs, longCommonNameProblems } from "../../src/db/loadchecks";

const CLEAN = process.env.CM_CLEAN_DATA || "", skip = !(CLEAN && fs.existsSync(path.join(CLEAN, "index.dat")));
const NEW = ["fa_cup_conf", "leinster_cup", "nation_rep", "euro_nations_max", "senior_short", "nick_long", "name_brackets"];
const get = (db: Database, id: string, own = false) => loadChecks(db, CLEAN, { ownExe: own }).find(c => c.id === id)!;
const I = (c: number, o: number) => c * S.CLUB_SIZE + o;

test("2.9: the clean database has only the three names with a bracket", { skip }, () => {
  const db = new Database(CLEAN);
  assert.deepEqual(loadChecks(db, CLEAN, {}).filter(c => NEW.includes(c.id)).map(c => c.items.length), [0, 0, 0, 0, 0, 0, 3]);
  assert.equal(leinsterClubs(db), 12);
});
test("2.9: Conference, Leinster, nation reputation, Europe", { skip }, () => {
  const db = new Database(CLEAN), conf = db.comps.indexOf("English Conference"), eng = db.nations.indexOf("England");
  const free = [...Array(db.nDom).keys()].filter(c => db.cbuf.readInt32LE(I(c, S.C_NATION)) === eng && db.cbuf.readInt32LE(I(c, S.C_DIV)) !== conf).slice(-2);
  for (const c of free) db.cbuf.writeInt32LE(conf, I(c, S.C_DIV));
  assert.match(get(db, "fa_cup_conf").items[0], /24 clubs/); assert.equal(get(db, "fa_cup_conf").level, "stop"); assert.equal(get(db, "fa_cup_conf", true).level, "warn");
  const div = ["Irish Premier Division", "Irish First Division"].map(n => db.comps.indexOf(n)), irish = [...Array(db.nDom).keys()].filter(c => div.includes(db.cbuf.readInt32LE(I(c, S.C_DIV))));
  // without its stadium a club of Leinster leaves the count: the ones that do not change it are the others
  const inside = irish.filter(c => { const st = db.cbuf.readInt32LE(I(c, 0x69)); db.cbuf.writeInt32LE(-1, I(c, 0x69)); const n = leinsterClubs(db); db.cbuf.writeInt32LE(st, I(c, 0x69)); return n === 11; });
  assert.equal(inside.length, 12);
  const out = irish.find(c => !inside.includes(c))!, was0 = db.cbuf.readInt32LE(I(out, 0x69));
  db.cbuf.writeInt32LE(db.cbuf.readInt32LE(I(inside[0], 0x69)), I(out, 0x69));
  assert.match(get(db, "leinster_cup").items[0], /^13 clubs/); assert.equal(get(db, "leinster_cup").level, "stop");
  db.cbuf.writeInt32LE(was0, I(out, 0x69)); db.cbuf.writeInt32LE(-1, I(inside[0], 0x69));
  assert.match(get(db, "leinster_cup").items[0], /^11 clubs/); assert.equal(get(db, "leinster_cup").level, "warn");
  const rep = eng * S.NATION_SIZE + 142, was = db.nbuf.readInt16LE(rep);
  assert.ok(was === 8000);
  db.nbuf.writeInt16LE(6400, rep); assert.deepEqual(get(db, "nation_rep").items, ["England: reputation 6400"]); db.nbuf.writeInt16LE(was, rep);
  const eu = db.nbuf.readInt32LE(eng * S.NATION_SIZE + 113); for (let n = 0; n < db.nations.length; n++) db.nbuf.writeInt32LE(eu, n * S.NATION_SIZE + 113);
  assert.equal(get(db, "euro_nations_max").items.length, 1);
});
test("2.9: senior side, long common name", { skip }, () => {
  const db = new Database(CLEAN), it = db.nations.indexOf("Italy"), other = db.nations.indexOf("Greece"); let kept = 0;
  for (let s = 0; s < db.nStaff; s++) { const o = db.so(s) + S.S_NATION1, n = db.sbuf.readInt32LE(o); if (n === it && db.po(s) >= 0 && kept++ >= 14) db.sbuf.writeInt32LE(other, o); else if (n === other && db.po(s) < 0) db.sbuf.writeInt32LE(it, o); }
  assert.match(get(db, "senior_short").items.join("|"), /Italy: 1[0-4] players/);
  db.names.common.fill(0, S.NAME_SIZE, S.NAME_SIZE + 51); db.names.common.write("a".repeat(31), S.NAME_SIZE, "latin1"); assert.equal(longCommonNameProblems(db).length, 0);
  db.names.common.write("a".repeat(32), S.NAME_SIZE, "latin1"); assert.equal(longCommonNameProblems(db).length, 1);
});
