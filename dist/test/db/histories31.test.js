"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Core 3.1: histories to a file and back, jobs, coaches with the job Player, CM 98/99. CM_CLEAN_DATA = Data of 3.9.68, CM_DATA_98 = Data of CM3 98/99
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const api = __importStar(require("../../src/db/api"));
const database_1 = require("../../src/db/database");
const tableio_1 = require("../../src/db/tableio");
const binary_1 = require("../../src/db/binary");
const S = __importStar(require("../../src/db/schema"));
const CLEAN = process.env.CM_CLEAN_DATA, OLD = process.env.CM_DATA_98, SYN = path.resolve(__dirname, "..", "testdata"), skip = !CLEAN, skip98 = !OLD;
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), "cm31-"));
const copy = (from) => { const d = temp(); for (const f of fs.readdirSync(from))
    if (/\.(dat|cfg)$/i.test(f))
        fs.copyFileSync(path.join(from, f), path.join(d, f)); return d; };
const FILES = ["club_comp_history.dat", "nation_comp_history.dat", "staff_comp_history.dat", "staff_history.dat", "index.dat", "first_names.dat", "second_names.dat", "staff.dat"];
const state = (d) => FILES.map(f => fs.readFileSync(path.join(d, f)));
const KINDS = ["comp_history", "award_history", "career_history"];
async function edit(d, kind, fn, ext = "csv") { const f = path.join(temp(), "h." + ext); await api.exportHistory(d, kind, f); const t = await (0, tableio_1.readTable)(f), g = path.join(temp(), "g." + ext); await (0, tableio_1.writeTable)(g, t.cols, fn(t.rows.map(r => ({ ...r }))), ";", "h"); return g; }
(0, node_test_1.test)("3.1: every job of the game has its name, the ones a person can be given leave out Retired Player", () => {
    for (const [j, n] of [[2, "Managing Director"], [3, "General Manager"], [4, "Director of Football"], [7, "Reserve Team Manager"], [14, "Player/Reserve Manager"], [16, "Retired Player"], [17, "Media Pundit"]])
        strict_1.default.equal(S.JOB_NAMES[j], n);
    strict_1.default.equal(api.ALL_JOBS[17], "Media Pundit");
    strict_1.default.equal(api.ALL_JOBS[0], "No job");
    strict_1.default.ok(!(16 in api.ALL_JOBS));
});
for (const [label, src, sk] of [["3.9.68", CLEAN, skip], ["98/99", OLD, skip98]])
    for (const kind of KINDS)
        (0, node_test_1.test)(`3.1: ${label} ${kind}: export and import, unchanged, writes nothing in both ways and formats`, { skip: sk }, async () => {
            const d = copy(src), before = state(d);
            for (const [ext, mode] of [["xlsx", "replace"], ["csv", "add"]]) {
                const f = path.join(temp(), "h." + ext), n = await api.exportHistory(d, kind, f), size = kind === "comp_history" ? 26 : kind === "award_history" ? 58 : 17;
                const all = (kind === "comp_history" ? [0, 1] : kind === "award_history" ? [2] : [3]).reduce((a, i) => a + before[i].length / size, 0);
                strict_1.default.ok(n > 0.7 * all && n <= all, `${n} of ${all}`);
                const r = await api.importHistoryRows(d, f, { mode }, true);
                strict_1.default.deepEqual([r.kind, r.ok, r.applied, r.added, r.changed, r.removed, r.errorCount], [kind, true, false, 0, 0, 0, 0], JSON.stringify(r.errors.slice(0, 5)));
            }
            state(d).forEach((b, i) => strict_1.default.ok(b.equals(before[i]), FILES[i]));
        });
(0, node_test_1.test)("3.1: competitions: change, add and remove rows; the others stay; the backup brings it back", { skip }, async () => {
    const d = copy(CLEAN), before = state(d), is = (r) => r.competition === "Greek Cup";
    let first = "", last = 0;
    const f = await edit(d, "comp_history", rows => { const l = rows.filter(is); last = Math.max(...l.map(r => +r.year)); const x = l.find(r => +r.year === 1990); first = x.winner; x.winner = "Iraklis Salonika"; x.winner_id = ""; const y = { ...l[0], year: "1901" }; return [...l.filter(r => r.year !== "1980"), y]; });
    const p = await api.importHistoryRows(d, f, { mode: "replace" }, false);
    strict_1.default.deepEqual([p.ok, p.applied, p.added, p.changed, p.removed, p.groups], [true, false, 1, 1, 1, 1], p.errors.join());
    state(d).forEach((b, i) => strict_1.default.ok(b.equals(before[i])));
    const r = await api.importHistoryRows(d, f, { mode: "replace" }, true);
    strict_1.default.ok(r.applied);
    const db = new database_1.Database(d), id = db.comps.indexOf("Greek Cup"), rows = (b) => { const o = []; for (let i = 0; i < b.length; i += 26)
        o.push(b.subarray(i, i + 26)); return o; };
    const now = rows(fs.readFileSync(path.join(d, FILES[0]))), was = rows(before[0]), at = (l, y) => l.find(b => b.readInt32LE(4) === id && b.readInt16LE(8) === y);
    strict_1.default.equal(db.clubName(at(now, 1990).readInt32LE(10)), "Iraklis Salonika");
    strict_1.default.notEqual(first, "Iraklis Salonika");
    strict_1.default.equal(at(now, 1980), undefined);
    strict_1.default.ok(at(now, 1901));
    strict_1.default.equal(Math.max(...now.filter(b => b.readInt32LE(4) === id).map(b => b.readInt16LE(8))), last);
    const rest = (l) => l.filter(b => b.readInt32LE(4) !== id).map(b => b.subarray(4).toString("hex"));
    strict_1.default.deepEqual(rest(now), rest(was));
    now.forEach((b, i) => strict_1.default.equal(b.readInt32LE(0), i));
    const nat = rows(fs.readFileSync(path.join(d, FILES[1])));
    nat.forEach((b, i) => strict_1.default.equal(b.readInt32LE(0), now.length + i));
    api.restoreBackup(d, path.basename(r.backup));
    state(d).forEach((b, i) => strict_1.default.ok(b.equals(before[i]), FILES[i]));
});
(0, node_test_1.test)("3.1: add leaves what the file does not have, and wrong rows stop the file or are left out", { skip }, async () => {
    const d = copy(CLEAN), n0 = fs.statSync(path.join(d, FILES[0])).size / 26;
    const f = await edit(d, "comp_history", rows => { const l = rows.filter(r => r.competition === "Greek Cup"); return [{ ...l[0], year: "1901" }, { ...l[0], year: "1902", winner: "No Such Club", winner_id: "" }, { ...l[0], year: "x" }, { ...l[0], year: "1903", winner: "Greece", winner_id: "" }]; });
    const e = await api.importHistoryRows(d, f, { mode: "add" }, true);
    strict_1.default.deepEqual([e.ok, e.applied, e.errorCount], [false, false, 3]);
    strict_1.default.equal(fs.statSync(path.join(d, FILES[0])).size / 26, n0);
    const r = await api.importHistoryRows(d, f, { mode: "add", skipProblems: true }, true);
    strict_1.default.deepEqual([r.applied, r.added, r.skippedCount], [true, 1, 3]);
    strict_1.default.equal(fs.statSync(path.join(d, FILES[0])).size / 26, n0 + 1);
    const g = await edit(d, "comp_history", rows => rows.filter(x => x.competition === "Greek Cup").map((x, i) => (i ? x : { ...x, winner: "No Such Club", winner_id: "" })).slice(0, 5));
    const s = await api.importHistoryRows(d, g, { mode: "replace", skipProblems: true }, true);
    strict_1.default.deepEqual([s.applied, s.groups], [false, 0]); // a competition with a wrong row is not cut short
});
(0, node_test_1.test)("3.1: a last winner without a nation is refused (it stops the game)", { skip }, async () => {
    const d = copy(CLEAN), db = new database_1.Database(d);
    let ghost = -1;
    for (let i = 0; i < db.nDom && ghost < 0; i++)
        if (db.cbuf.readInt32LE(i * 581 + S.C_NATION) < 0 && db.clubNames[i] && db.clubsNamed(db.clubNames[i]).length === 1)
            ghost = i;
    strict_1.default.ok(ghost >= 0);
    const f = await edit(d, "comp_history", rows => { const l = rows.filter(r => r.competition === "Greek Cup"), y = Math.max(...l.map(r => +r.year)); return [{ ...l.find(r => +r.year === y), winner: db.clubNames[ghost], winner_id: String(ghost) }]; });
    const r = await api.importHistoryRows(d, f, {}, true);
    strict_1.default.equal(r.applied, false);
    strict_1.default.match(r.errors.join(), /has no nation/);
});
(0, node_test_1.test)("3.1: awards: a person of the database is linked, another goes in as a name", { skip }, async () => {
    const d = copy(CLEAN), db = new database_1.Database(d);
    let aw = "", who = -1;
    for (let s = 0; s < db.nStaff && who < 0; s++)
        if (db.fullName(s) === "Alan Shearer")
            who = s;
    strict_1.default.ok(who >= 0);
    const f = await edit(d, "award_history", rows => { aw = rows[0].award_id; const x = rows.filter(r => r.award_id === aw); return [{ ...x[0], year: "1901", first: "Alan Shearer", first_staff_id: String(who) }, { ...x[0], year: "1902", first: "Qwertas Zxcvbnas", first_staff_id: "" }]; });
    const r = await api.importHistoryRows(d, f, {}, true);
    strict_1.default.ok(r.applied, r.errors.join());
    strict_1.default.equal(r.added, 2);
    const b = fs.readFileSync(path.join(d, FILES[2])), c = new database_1.Database(d), row = (y) => { for (let i = 0; i < b.length; i += 58)
        if (b.readInt32LE(i + 4) === +aw && b.readInt16LE(i + 8) === y)
            return i; return -1; };
    strict_1.default.equal(b.readInt32LE(row(1901) + 18), who);
    strict_1.default.equal(b.readInt32LE(row(1902) + 18), -1);
    strict_1.default.equal(c.nameText("second", b.readInt32LE(row(1902) + 14)), "Zxcvbnas");
    strict_1.default.deepEqual(c.problems, []);
});
(0, node_test_1.test)("3.1: careers: one person changes, everybody else keeps his lines", { skip }, async () => {
    const d = copy(CLEAN), was = api.readHistory(d), who = was[1000].staff, mine = was.filter(r => r.staff === who);
    const f = await edit(d, "career_history", rows => { const l = rows.filter(r => r.staff_id === String(who)); l[0].apps = "77"; return [...l, { ...l[0], year: "1977", club: "Panathinaikos", club_id: "", apps: "3", goals: "1" }]; });
    const r = await api.importHistoryRows(d, f, { mode: "replace" }, true);
    strict_1.default.ok(r.applied, r.errors.join());
    strict_1.default.deepEqual([r.added, r.changed, r.removed], [1, 1, 0]);
    const now = api.readHistory(d), db = new database_1.Database(d);
    strict_1.default.equal(now.length, was.length + 1);
    strict_1.default.deepEqual(now.filter(x => x.staff !== who), was.filter(x => x.staff !== who));
    const l = now.filter(x => x.staff === who);
    strict_1.default.equal(l.length, mine.length + 1);
    const n = l.find(x => x.year === 1977);
    strict_1.default.deepEqual([db.clubName(n.club), n.apps, n.goals], ["Panathinaikos", 3, 1]);
    strict_1.default.equal(db.byTid.get(17).count, now.length);
});
(0, node_test_1.test)("3.1: careers of CM 98/99 into 3.9.68 go by name, never to somebody else", { skip: skip || skip98 }, async () => {
    const d = copy(CLEAN), from = copy(OLD), f = path.join(temp(), "c.csv");
    await api.exportHistory(from, "career_history", f, ";", { nation: "England" });
    const t = await (0, tableio_1.readTable)(f);
    const r = await api.importHistoryRows(d, f, { mode: "add", skipProblems: true }, true);
    strict_1.default.ok(r.applied);
    strict_1.default.ok(r.added > 0);
    const plain = (x) => (0, binary_1.loose)(x), names = new Set(t.rows.map(x => plain(x.name))), db = new database_1.Database(d), was = api.readHistory(CLEAN), now = api.readHistory(d), old = new Map();
    for (const x of was)
        old.set(x.staff, (old.get(x.staff) ?? 0) + 1);
    const cnt = new Map();
    for (const x of now)
        cnt.set(x.staff, (cnt.get(x.staff) ?? 0) + 1);
    for (const [s, k] of cnt)
        if (k !== (old.get(s) ?? 0))
            strict_1.default.ok(names.has(plain(db.fullName(s))), db.fullName(s));
});
(0, node_test_1.test)("3.1: winners and awards of CM 98/99 into 3.9.68: right clubs, nothing emptied, no full name cut short", { skip: skip || skip98 }, async () => {
    const d = copy(CLEAN), from = copy(OLD), f = path.join(temp(), "c.csv"), g = path.join(temp(), "a.csv");
    await api.exportHistory(from, "comp_history", f);
    await api.exportHistory(from, "award_history", g);
    const r = await api.importHistoryRows(d, f, { mode: "add", skipProblems: true }, false);
    strict_1.default.ok(r.ok, r.errors.join());
    strict_1.default.ok(r.skippedCount < r.rowsRead / 2, `${r.skippedCount} of ${r.rowsRead}`);
    for (const l of r.lines)
        if (l.old)
            for (const [i, x] of l.old.split(" / ").entries())
                if (i && x !== "-")
                    strict_1.default.notEqual(l.new.split(" / ")[i], "-", l.old + " > " + l.new);
    const a = await api.importHistoryRows(d, g, { mode: "add", skipProblems: true }, false);
    strict_1.default.ok(a.ok);
    strict_1.default.ok(!a.lines.some(l => /George Weah/.test(l.old) && !/George Weah/.test(l.new)));
});
(0, node_test_1.test)("3.1: CM 98/99 opens with its extra table, an edit changes only its field, people can be added and deleted", { skip: skip98 }, async () => {
    const d = copy(OLD), info = api.dbInfo(d);
    strict_1.default.deepEqual(info.problems, []);
    strict_1.default.equal(info.layout, "v1");
    const a = fs.readFileSync(path.join(d, "staff.dat")), ix = fs.readFileSync(path.join(d, "index.dat"));
    await api.edSave(d, { edits: [{ staff_id: 100, kind: "players", fields: { ca: "111" } }] });
    const b = fs.readFileSync(path.join(d, "staff.dat"));
    strict_1.default.equal(a.length, b.length);
    let diff = 0;
    for (let i = 0; i < a.length; i++)
        if (a[i] !== b[i])
            diff++;
    strict_1.default.ok(diff >= 1 && diff <= 2);
    strict_1.default.ok(ix.equals(fs.readFileSync(path.join(d, "index.dat"))));
    api.edDelete(d, [5, 6]);
    const c = new database_1.Database(d);
    strict_1.default.equal(c.nStaff, info.staff - 2);
    strict_1.default.equal(c.mid.length, 160);
    strict_1.default.ok(c.mid.equals(a.subarray(43979 * 157, 43979 * 157 + 160)));
    strict_1.default.equal(await api.exportTable(d, "players", path.join(temp(), "p.csv")), c.nPl);
});
(0, node_test_1.test)("3.1: coaches with the job Player: out of the pure staff export, found and fixed", { skip }, async () => {
    const d = copy(CLEAN), f = path.join(temp(), "s.csv"), of = async () => { await api.exportTable(d, "nonplayers", f, ";", { pureStaff: true }); return (await (0, tableio_1.readTable)(f)).rows; }, before = await of();
    strict_1.default.ok(before.every(r => r.club_job !== "11"));
    strict_1.default.ok(before.every(r => r.club_job_name || +r.club_job <= 0), "a job without a name");
    strict_1.default.equal(api.edValidate(d).find(c => c.id === "player_staff").count, 107);
    const r = api.edValidateFix(d, ["player_staff"]);
    strict_1.default.equal(r.done.coaches + r.done.player_data, 107);
    strict_1.default.equal(r.checks.find(c => c.id === "player_staff").count, 0);
    strict_1.default.equal((await of()).length, before.length + r.done.coaches);
    strict_1.default.deepEqual(new database_1.Database(d).derivedProblems(), { rosters: 0, names: 0, nations: 0 });
});
(0, node_test_1.test)("3.1: a game folder leads to its Data folder", () => {
    const d = temp();
    fs.cpSync(path.join(SYN, "v1"), path.join(d, "Data"), { recursive: true });
    fs.writeFileSync(path.join(d, "cm3.exe"), "");
    strict_1.default.equal(api.dataFolder(d), path.join(d, "Data"));
    strict_1.default.equal(api.dataFolder(path.join(d, "Data")), path.join(d, "Data"));
    strict_1.default.equal(api.dbInfo(path.join(d, "Data")).game, "CM3 98/99");
    strict_1.default.throws(() => api.dataFolder(temp()), /index\.dat/);
});
