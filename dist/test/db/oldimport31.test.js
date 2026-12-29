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
// Core 3.1: a file of an older game goes into CM 01/02. CM_CLEAN_DATA = Data of 3.9.68, CM_DATA_98 = Data of CM3 98/99
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const api = __importStar(require("../../src/db/api"));
const database_1 = require("../../src/db/database");
const rows_1 = require("../../src/db/rows");
const tableio_1 = require("../../src/db/tableio");
const binary_1 = require("../../src/db/binary");
const CLEAN = process.env.CM_CLEAN_DATA, OLD = process.env.CM_DATA_98, skip = !CLEAN || !OLD;
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), "cm31o-"));
const copy = (from) => { const d = temp(); for (const f of fs.readdirSync(from))
    if (/\.(dat|cfg)$/i.test(f))
        fs.copyFileSync(path.join(from, f), path.join(d, f)); return d; };
const key = (r) => `${(0, binary_1.norm)(`${r.first_name} ${r.second_name}`)}|${r.dob}`;
const FIELDS = ["ca", "pa", "home_rep", "world_rep", "pace", "finishing", "passing", "consistency", "gk", "st", "right", "value", "caps", "ambition"];
for (const mode of ["missing", "merge"])
    (0, node_test_1.test)(`3.1: players of CM3 98/99 go into 3.9.68 (${mode})`, { skip }, async () => {
        const d = copy(CLEAN), f = path.join(temp(), "p.xlsx");
        await api.exportTable(OLD, "players", f);
        const was = new Map((0, rows_1.buildRows)(new database_1.Database(d), "players").map(r => [r.staff_id, r])), stops = new Set(api.edValidate(d).filter(c => c.level === "stop" && c.count).map(c => c.id)), derived = new database_1.Database(d).derivedProblems();
        const p = await api.importOldPeople(d, "players", f, { mode, contractYears: 3 }, false);
        strict_1.default.deepEqual(p.errors, []);
        strict_1.default.equal(p.applied, false);
        strict_1.default.ok(p.rowsToCreate > 5000);
        strict_1.default.equal(p.rowsToChange > 0, mode === "merge");
        strict_1.default.ok(p.unknown.length > 100 && p.noPlaceCount > 0 && p.similarCount > 0 && p.otherRole > 0);
        const r = await api.importOldPeople(d, "players", f, { mode, contractYears: 3 }, true);
        strict_1.default.ok(r.applied && r.verified && r.backup);
        const db = new database_1.Database(d), after = (0, rows_1.buildRows)(db, "players"), now = new Map(after.map(x => [x.staff_id, x]));
        if (mode === "missing")
            for (const [id, x] of was)
                strict_1.default.deepEqual({ ...now.get(id), }, x); // nobody who was here changed
        const fresh = new Set(r.newIds), old = new Map();
        for (const x of (0, rows_1.buildRows)(new database_1.Database(OLD), "players")) {
            const k = key(x);
            old.set(k, [...old.get(k) ?? [], x]);
        }
        const times = new Map();
        for (const x of after)
            times.set(key(x), (times.get(key(x)) ?? 0) + 1);
        const called = (id) => [(0, binary_1.norm)(db.clubName(id)), (0, binary_1.norm)(db.clubShort[id] ?? "")];
        let same = 0, club = 0, other = 0, seen = 0;
        for (const x of after) {
            if (mode === "missing" && !fresh.has(x.staff_id))
                continue;
            const o = old.get(key(x));
            if (o?.length !== 1 || !x.dob || times.get(key(x)) !== 1)
                continue;
            seen++;
            for (const c of FIELDS)
                if (Number(o[0][c]) > 0 || (c === "pa" && Number(o[0][c]) < 0))
                    strict_1.default.equal(String(x[c]), String(o[0][c]), `${key(x)} ${c}`);
            same++;
            if (o[0].club && x.club && fresh.has(x.staff_id)) {
                if (called(x.club_id).includes((0, binary_1.norm)(o[0].club)))
                    club++;
                else
                    other++;
                if (o[0].contract_end)
                    strict_1.default.equal(Number(String(x.contract_end).slice(0, 4)), Number(String(o[0].contract_end).slice(0, 4)) + 3);
            }
        }
        strict_1.default.ok(seen > 2500 && same === seen && club > 100 && other < club * 0.02, `${seen} ${club} ${other}`);
        const d2 = db.derivedProblems();
        strict_1.default.ok(d2.rosters <= derived.rosters && d2.nations <= derived.nations && d2.names <= derived.names);
        strict_1.default.deepEqual(api.edValidate(d).filter(c => c.level === "stop" && c.count && !stops.has(c.id)).map(c => c.id), []);
        if (mode === "missing") {
            const again = await api.importOldPeople(d, "players", f, { mode, contractYears: 3 }, true);
            strict_1.default.deepEqual([again.rowsToCreate, again.rowsToChange, again.applied], [0, 0, false]);
        }
    });
(0, node_test_1.test)("3.1: staff and clubs of CM3 98/99, another name for a club, a wrong file", { skip }, async () => {
    const d = copy(CLEAN), f = path.join(temp(), "n.csv");
    await api.exportTable(OLD, "nonplayers", f);
    const r = await api.importOldPeople(d, "nonplayers", f, { mode: "missing" }, true);
    strict_1.default.ok(r.applied);
    const db = new database_1.Database(d), fresh = new Set(r.newIds);
    for (const x of (0, rows_1.buildRows)(db, "nonplayers"))
        if (fresh.has(x.staff_id))
            strict_1.default.ok(!(x.club_job >= 11 && x.club_job <= 15), `${key(x)} ${x.club_job}`);
    await strict_1.default.rejects(api.importOldPeople(d, "players", f, { mode: "missing" }, false), /not a file of players/);
    const t = await (0, tableio_1.readTable)(f), one = { ...t.rows[0], staff_id: "5", first_name: "Nexus", second_name: "Testman", common_name: "", dob: "", club: "Panathinaikos Of Old", club_id: "77", club_job: "9", nation1: "Greece" }, g = path.join(temp(), "g.csv");
    await (0, tableio_1.writeTable)(g, t.cols, [one], ";", "n");
    const a = await api.importOldPeople(d, "nonplayers", g, { mode: "missing" }, false);
    strict_1.default.deepEqual([a.noClub, a.rowsToCreate, a.unknown.map(u => u.value)], [1, 1, ["Panathinaikos Of Old"]]);
    const b = await api.importOldPeople(d, "nonplayers", g, { mode: "missing", aliases: { [a.unknown[0].key]: "Panathinaikos" } }, true);
    strict_1.default.equal(b.noClub, 0);
    const x = (0, rows_1.buildRows)(new database_1.Database(d), "nonplayers").find(q => q.staff_id === b.newIds[0]);
    strict_1.default.deepEqual([x.second_name, x.club, x.club_job], ["Testman", "Panathinaikos", 9]);
    const c = path.join(temp(), "c.xlsx");
    await api.exportTable(OLD, "clubs", c);
    const div = (q) => (0, rows_1.buildRows)(new database_1.Database(q), "clubs").map(y => y.division_id).join(), before = div(d);
    const k = await api.importOldClubs(d, c, true);
    strict_1.default.ok(k.applied && k.rowsToChange > 1000 && k.notHere > 0);
    strict_1.default.equal(div(d), before);
});
(0, node_test_1.test)("3.1: histories and referees of CM3 98/99 go into 3.9.68", { skip }, async () => {
    const d = copy(CLEAN), f = path.join(temp(), "r.xlsx");
    await api.exportWorld(OLD, "referees", f);
    const p = await api.importWorld(d, "referees", f, { add: true }, true);
    strict_1.default.deepEqual(p.errors, []);
    strict_1.default.ok(p.applied && p.rowsToCreate > 100 && p.rowsToChange > 100);
    const again = await api.importWorld(d, "referees", f, { add: true }, true);
    strict_1.default.deepEqual([again.rowsToCreate, again.applied], [0, false], JSON.stringify([again.rowsToChange, again.changes.slice(0, 3)]));
    for (const k of ["comp_history", "award_history", "career_history"]) {
        const h = path.join(temp(), "h.xlsx");
        await api.exportHistory(OLD, k, h);
        const r = await api.importHistoryRows(d, h, { mode: "add", skipProblems: true }, true);
        strict_1.default.ok(r.applied && r.added + r.changed > 0, k);
    }
    strict_1.default.deepEqual(api.edValidate(d).filter(c => c.level === "stop" && c.count).map(c => c.id), api.edValidate(copy(CLEAN)).filter(c => c.level === "stop" && c.count).map(c => c.id));
});
