// Core 3.1: a file of an older game goes into CM 01/02. CM_CLEAN_DATA = Data of 3.9.68, CM_DATA_98 = Data of CM3 98/99
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as api from "../../src/db/api";
import { Database } from "../../src/db/database";
import { buildRows } from "../../src/db/rows";
import { readTable, writeTable } from "../../src/db/tableio";
import { norm } from "../../src/db/binary";

const CLEAN = process.env.CM_CLEAN_DATA, OLD = process.env.CM_DATA_98, skip = !CLEAN || !OLD;
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), "cm31o-"));
const copy = (from: string) => { const d = temp(); for (const f of fs.readdirSync(from)) if (/\.(dat|cfg)$/i.test(f)) fs.copyFileSync(path.join(from, f), path.join(d, f)); return d; };
type Row = Record<string, any>;
const key = (r: Row) => `${norm(`${r.first_name} ${r.second_name}`)}|${r.dob}`;
const FIELDS = ["ca", "pa", "home_rep", "world_rep", "pace", "finishing", "passing", "consistency", "gk", "st", "right", "value", "caps", "ambition"];

for (const mode of ["missing", "merge"] as const) test(`3.1: players of CM3 98/99 go into 3.9.68 (${mode})`, { skip }, async () => {
  const d = copy(CLEAN!), f = path.join(temp(), "p.xlsx"); await api.exportTable(OLD!, "players", f);
  const was = new Map((buildRows(new Database(d), "players") as Row[]).map(r => [r.staff_id, r])), stops = new Set(api.edValidate(d).filter(c => c.level === "stop" && c.count).map(c => c.id)), derived = new Database(d).derivedProblems();
  const p = await api.importOldPeople(d, "players", f, { mode, contractYears: 3 }, false); assert.deepEqual(p.errors, []); assert.equal(p.applied, false); assert.ok(p.rowsToCreate > 5000);
  assert.equal(p.rowsToChange > 0, mode === "merge"); assert.ok(p.unknown.length > 100 && p.noPlaceCount > 0 && p.similarCount > 0 && p.otherRole > 0);
  const r = await api.importOldPeople(d, "players", f, { mode, contractYears: 3 }, true); assert.ok(r.applied && r.verified && r.backup);
  const db = new Database(d), after = buildRows(db, "players") as Row[], now = new Map(after.map(x => [x.staff_id, x]));
  if (mode === "missing") for (const [id, x] of was) assert.deepEqual({ ...now.get(id), }, x);   // nobody who was here changed
  const fresh = new Set(r.newIds!), old = new Map<string, Row[]>(); for (const x of buildRows(new Database(OLD!), "players") as Row[]) { const k = key(x); old.set(k, [...old.get(k) ?? [], x]); }
  const times = new Map<string, number>(); for (const x of after) times.set(key(x), (times.get(key(x)) ?? 0) + 1);
  const called = (id: number) => [norm(db.clubName(id)), norm(db.clubShort[id] ?? "")];
  let same = 0, club = 0, other = 0, seen = 0;
  for (const x of after) {
    if (mode === "missing" && !fresh.has(x.staff_id)) continue; const o = old.get(key(x)); if (o?.length !== 1 || !x.dob || times.get(key(x)) !== 1) continue; seen++;
    for (const c of FIELDS) if (Number(o[0][c]) > 0 || (c === "pa" && Number(o[0][c]) < 0)) assert.equal(String(x[c]), String(o[0][c]), `${key(x)} ${c}`); same++;
    if (o[0].club && x.club && fresh.has(x.staff_id)) { if (called(x.club_id).includes(norm(o[0].club))) club++; else other++; if (o[0].contract_end) assert.equal(Number(String(x.contract_end).slice(0, 4)), Number(String(o[0].contract_end).slice(0, 4)) + 3); }
  }
  assert.ok(seen > 2500 && same === seen && club > 100 && other < club * 0.02, `${seen} ${club} ${other}`);
  const d2 = db.derivedProblems(); assert.ok(d2.rosters <= derived.rosters && d2.nations <= derived.nations && d2.names <= derived.names);
  assert.deepEqual(api.edValidate(d).filter(c => c.level === "stop" && c.count && !stops.has(c.id)).map(c => c.id), []);
  if (mode === "missing") { const again = await api.importOldPeople(d, "players", f, { mode, contractYears: 3 }, true); assert.deepEqual([again.rowsToCreate, again.rowsToChange, again.applied], [0, 0, false]); }
});

test("3.1: staff and clubs of CM3 98/99, another name for a club, a wrong file", { skip }, async () => {
  const d = copy(CLEAN!), f = path.join(temp(), "n.csv"); await api.exportTable(OLD!, "nonplayers", f);
  const r = await api.importOldPeople(d, "nonplayers", f, { mode: "missing" }, true); assert.ok(r.applied);
  const db = new Database(d), fresh = new Set(r.newIds!); for (const x of buildRows(db, "nonplayers") as Row[]) if (fresh.has(x.staff_id)) assert.ok(!(x.club_job >= 11 && x.club_job <= 15), `${key(x)} ${x.club_job}`);
  await assert.rejects(api.importOldPeople(d, "players", f, { mode: "missing" }, false), /not a file of players/);
  const t = await readTable(f), one = { ...t.rows[0], staff_id: "5", first_name: "Nexus", second_name: "Testman", common_name: "", dob: "", club: "Panathinaikos Of Old", club_id: "77", club_job: "9", nation1: "Greece" } as Record<string, string>, g = path.join(temp(), "g.csv"); await writeTable(g, t.cols, [one], ";", "n");
  const a = await api.importOldPeople(d, "nonplayers", g, { mode: "missing" }, false); assert.deepEqual([a.noClub, a.rowsToCreate, a.unknown.map(u => u.value)], [1, 1, ["Panathinaikos Of Old"]]);
  const b = await api.importOldPeople(d, "nonplayers", g, { mode: "missing", aliases: { [a.unknown[0].key]: "Panathinaikos" } }, true); assert.equal(b.noClub, 0);
  const x = (buildRows(new Database(d), "nonplayers") as Row[]).find(q => q.staff_id === b.newIds![0])!; assert.deepEqual([x.second_name, x.club, x.club_job], ["Testman", "Panathinaikos", 9]);
  const c = path.join(temp(), "c.xlsx"); await api.exportTable(OLD!, "clubs", c); const div = (q: string) => (buildRows(new Database(q), "clubs") as Row[]).map(y => y.division_id).join(), before = div(d);
  const k = await api.importOldClubs(d, c, true); assert.ok(k.applied && k.rowsToChange > 1000 && k.notHere > 0); assert.equal(div(d), before);
});

test("3.1: histories and referees of CM3 98/99 go into 3.9.68", { skip }, async () => {
  const d = copy(CLEAN!), f = path.join(temp(), "r.xlsx"); await api.exportWorld(OLD!, "referees", f);
  const p = await api.importWorld(d, "referees", f, { add: true }, true); assert.deepEqual(p.errors, []); assert.ok(p.applied && p.rowsToCreate > 100 && p.rowsToChange > 100);
  const again = await api.importWorld(d, "referees", f, { add: true }, true); assert.deepEqual([again.rowsToCreate, again.applied], [0, false], JSON.stringify([again.rowsToChange, again.changes.slice(0, 3)]));
  for (const k of ["comp_history", "award_history", "career_history"] as const) { const h = path.join(temp(), "h.xlsx"); await api.exportHistory(OLD!, k, h); const r = await api.importHistoryRows(d, h, { mode: "add", skipProblems: true }, true); assert.ok(r.applied && r.added + r.changed > 0, k); }
  assert.deepEqual(api.edValidate(d).filter(c => c.level === "stop" && c.count).map(c => c.id), api.edValidate(copy(CLEAN!)).filter(c => c.level === "stop" && c.count).map(c => c.id));
});
