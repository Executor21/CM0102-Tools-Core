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
// 3.0: merging doubles, importing and bringing data over from another database leave every link on the right record.
// CM_CLEAN_DATA = the Data folder of 3.9.68, CM_MORE_DATA = more Data folders (";" between them)
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const api = __importStar(require("../../src/db/api"));
const database_1 = require("../../src/db/database");
const S = __importStar(require("../../src/db/schema"));
const binary_1 = require("../../src/db/binary");
const links_1 = require("../../src/db/links");
const rows_1 = require("../../src/db/rows");
const tableio_1 = require("../../src/db/tableio");
const rules_1 = require("../../src/db/rules");
const fileids_1 = require("../../src/db/fileids");
const CLEAN = process.env.CM_CLEAN_DATA || "", have = (d) => !!d && fs.existsSync(path.join(d, "index.dat")), all = [CLEAN, ...(process.env.CM_MORE_DATA ?? "").split(";")].filter(have), skip = !have(CLEAN), two = all.length < 2;
const made = [], copy = (src) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "cm30-")); made.push(d); for (const f of fs.readdirSync(src))
    if (/\.(dat|cfg)$/i.test(f))
        fs.writeFileSync(path.join(d, f), fs.readFileSync(path.join(src, f))); return d; };
const clear = () => { for (const d of made.splice(0))
    fs.rmSync(d, { recursive: true, force: true }); };
const read = (d, f) => { const p = path.join(d, f); return fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0); };
const label = (d) => path.basename(path.resolve(d)), base = { allowCreate: false, matchByName: false, deriveFromValue: false };
const TARGETS = ["stadium", "city", "club", "nation", "continent", "colour", "comp", "award", "staff", "first_name", "second_name", "common_name"];
/** every link of the database by place, in the order of the rows. People: their record, staff data and preferences as seen from the person */
function links(d, target, people) {
    const db = new database_1.Database(d), m = new Map(), ids = people ?? Array.from({ length: db.nStaff }, (_, i) => i);
    for (const t of links_1.TABLES) {
        const b = read(d, t.file);
        for (const p of t.places)
            if (p.target === target) {
                const v = [];
                for (let i = 0; i + t.size <= b.length; i += t.size)
                    v.push(b.readInt32LE(i + p.at));
                m.set(`${t.key}.${p.label}+${p.at}`, v);
            }
    }
    const from = (key, places, off) => { for (const p of places)
        if (p.target === target)
            m.set(`${key}.${p.label}+${p.at}`, ids.map(s => { const o = off(s); return o < 0 ? -9 : db.sbuf.readInt32LE(o + p.at); })); };
    from("person", (0, links_1.staffPlaces)(db.layout), s => db.so(s));
    from("staff_data", links_1.NP_PLACES, s => db.nOff(s));
    if (db.layout === "v2")
        from("prefs", links_1.PREFS_PLACES, s => { const o = db.prefsOff(s); return o < 0 ? -1 : o - S.PREF_CLUBS; });
    return m;
}
const LISTS = /club_list/; // the list of a club is made from its people; the counters of derivedProblems look at it
for (const from of all)
    (0, node_test_1.test)(`3.0: ${label(from)}: merge of doubles, every link follows the person who stays`, () => {
        const d = copy(from), b = new database_1.Database(d), n = b.nStaff;
        // pairs that others point to: favourite people of clubs and people, preferred players, awards
        const pointed = [...new Set([...links(d, "staff")].filter(([k]) => /favourite|disliked|preferred|career/.test(k)).flatMap(([, v]) => { const x = v.filter(i => i > 0 && i < n - 1); return [x[0], x[x.length >> 1], x[x.length - 1]]; }).filter(x => x !== undefined))];
        const used = new Set(), groups = [];
        for (const p of pointed) {
            const k = p - 1;
            if (used.has(p) || used.has(k))
                continue;
            used.add(p);
            used.add(k);
            groups.push([k, p]);
        }
        strict_1.default.ok(groups.length > 2);
        const into = new Map(groups.map(([k, p]) => [p, k])), gone = [...into.keys()].sort((x, y) => x - y), next = (v) => { if (v < 0 || v >= n)
            return v; const k = into.get(v) ?? v; return k - gone.filter(x => x < k).length; };
        const stay = Array.from({ length: n }, (_, i) => i).filter(i => !into.has(i)), before = new Map(TARGETS.map(t => [t, links(d, t, stay)])), hist = api.readHistory(d), awards = read(d, "staff_comp_history.dat"), rosters = b.derivedProblems().rosters;
        const r = api.edMergeMany(d, groups, 0, true);
        strict_1.default.equal(r.removed, groups.length);
        const c = new database_1.Database(d);
        let followed = 0;
        for (const t of TARGETS) {
            const now = links(d, t);
            for (const [k, v] of before.get(t)) {
                if (LISTS.test(k) || k.startsWith("career"))
                    continue;
                const w = now.get(k);
                strict_1.default.equal(w.length, v.length, k);
                const self = k.startsWith("person") || k.startsWith("prefs") ? stay : null;
                v.forEach((x, i) => { if (t !== "staff") {
                    strict_1.default.equal(w[i], x, k);
                    return;
                } const y = next(x); if (into.has(x) && w[i] === y)
                    followed++; strict_1.default.ok(w[i] === y || (w[i] === -1 && x >= n) || (w[i] === -1 && into.has(x) && (self?.[i] === into.get(x) || [-8, -4, 4, 8].some(o => before.get(t).get(k.replace(/\d+$/, z => String(+z + o)))?.[i] === into.get(x)))), `${k} row ${i}: ${x} -> ${w[i]}, should be ${y}`); });
            }
        }
        strict_1.default.ok(followed > 0, "links to the person who went");
        strict_1.default.ok(c.derivedProblems().rosters <= rosters);
        // the career: every line is there, unless the one who stays had the same season and club already
        const h2 = api.readHistory(d);
        strict_1.default.equal(h2.length, hist.length - r.historyRemoved);
        const own = new Set(hist.filter(x => !into.has(x.staff)).map(x => `${x.staff}|${x.year}|${x.club}`));
        strict_1.default.equal(r.historyRemoved, hist.filter(x => into.has(x.staff) && own.has(`${into.get(x.staff)}|${x.year}|${x.club}`)).length);
        const a2 = read(d, "staff_comp_history.dat");
        for (let i = 0; i + 58 <= awards.length; i += 58)
            strict_1.default.equal(a2.readInt32LE(i + 18), next(awards.readInt32LE(i + 18)) >= n ? -1 : next(awards.readInt32LE(i + 18)));
        clear();
    });
(0, node_test_1.test)("3.0: a loan and a transfer in one season both stay in a merge, a favourite does not stand twice", { skip }, () => {
    const d = copy(CLEAN), h = api.readHistory(d);
    let line;
    const seen = new Map();
    for (const r of h) {
        const k = `${r.staff}|${r.year}|${r.club}`;
        if (r.staff > 0 && seen.has(k)) {
            line = r;
            break;
        }
        seen.set(k, r);
    }
    const p = line.staff, k = p - 1, b = new database_1.Database(d);
    b.cbuf.writeInt32LE(k, S.C_FAVSTAFF);
    b.cbuf.writeInt32LE(p, S.C_FAVSTAFF + 4);
    b.dirty.add("club.dat");
    b.save(false);
    const mine = h.filter(r => r.staff === p).length, his = h.filter(r => r.staff === k), clash = h.filter(r => r.staff === p && his.some(x => x.year === r.year && x.club === r.club)).length;
    api.edMerge(d, k, [p], true);
    strict_1.default.equal(api.readHistory(d).filter(r => r.staff === k).length, his.length + mine - clash);
    const c = new database_1.Database(d);
    strict_1.default.deepEqual([0, 4].map(o => c.cbuf.readInt32LE(S.C_FAVSTAFF + o)), [k, -1]);
    clear();
});
for (const from of all)
    (0, node_test_1.test)(`3.0: ${label(from)}: new people change no link of the others, and no old link points to them`, async () => {
        const d = copy(from), n = new database_1.Database(d).nStaff, before = new Map(TARGETS.map(t => [t, links(d, t)])), f = path.join(d, "x.csv"), names = new database_1.Database(d), nat = names.nations[names.nbuf.length / 290 >> 1];
        fs.writeFileSync(f, "first_name;second_name;dob;nation1\n" + Array.from({ length: 400 }, (_, i) => `Zq${i};Wx${i};01/01/1970;${nat}`).join("\n"));
        const r = await api.importFile(d, "players", f, { ...base, allowCreate: true }, true);
        strict_1.default.ok(r.applied, r.errors[0]);
        for (const t of TARGETS) {
            const now = links(d, t, Array.from({ length: n }, (_, i) => i));
            for (const [k, v] of before.get(t)) {
                const w = now.get(k);
                v.forEach((x, i) => strict_1.default.equal(w[i], t === "staff" && x >= n ? -1 : x, k));
            }
        }
        strict_1.default.equal([...(0, links_1.countLinks)(new database_1.Database(d), "staff", new Set(r.newIds))].length, 0);
        clear();
    });
(0, node_test_1.test)("3.0: a file of another database goes by the names, its numbers are not used", { skip: two }, async () => {
    const other = all[1], a = new database_1.Database(other), d = copy(CLEAN), b = new database_1.Database(d), f = path.join(d, "x.csv");
    const rows = (0, rows_1.buildRows)(a, "players").filter(r => { const c = b.clubsNamed(String(r.club)); return Number(r.club_id) >= 0 && c.length === 1 && c[0] !== Number(r.club_id) && a.clubsNamed(String(r.club)).length === 1; });
    const pick = new Map();
    for (const r of rows)
        if (!pick.has(Number(r.club_id)))
            pick.set(Number(r.club_id), r);
    const l = [...pick.values()].slice(0, 60);
    strict_1.default.ok(l.length >= 30);
    await (0, tableio_1.writeTable)(f, S.PLAYER_COLS, l);
    const r = await api.importFile(d, "players", f, { ...base, allowCreate: true, ignoreStaffId: true, autoFix: true, skipInvalid: true, skipRows: [] }, true);
    strict_1.default.ok(r.applied, r.errors[0]);
    strict_1.default.ok(r.notes.some(x => /name was used/.test(x)));
    const c = new database_1.Database(d), want = new Map(l.map(x => [(0, binary_1.norm)(String(x.common_name || `${x.first_name} ${x.second_name}`)), x]));
    let ok = 0;
    for (const id of r.newIds) {
        const w = want.get((0, binary_1.norm)(c.fullName(id)));
        if (w) {
            strict_1.default.equal((0, rows_1.staffRow)(c, id, "staff").club_id, b.clubsNamed(String(w.club))[0]);
            ok++;
        }
    }
    strict_1.default.ok(ok >= 30);
    // the same file as an update: nobody becomes somebody else
    const u = await api.importFile(d, "players", f, base, false);
    strict_1.default.equal(u.ok, false);
    strict_1.default.match(u.errors[0], /in this database, not .*another database/);
    clear();
});
(0, node_test_1.test)("3.0: the managers' preferred players of another database", { skip: two }, async () => {
    const d = copy(CLEAN), a = new database_1.Database(all[1]), rows = (0, rows_1.buildRows)(a, "nonplayers").slice(0, 40).map((r, i) => ({ ...r, club: "", club_id: "", club_job: "", second_name: `Wx${i}`, first_name: "Zq", common_name: "", nation1_id: "", nation2: "", nation2_id: "", nation1: new database_1.Database(d).nations[5], pref_gk: 7 })), f = path.join(d, "x.csv");
    await (0, tableio_1.writeTable)(f, S.NONPLAYER_COLS, rows);
    const r = await api.importFile(d, "nonplayers", f, { ...base, allowCreate: true, ignoreStaffId: true, autoFix: true }, true);
    strict_1.default.ok(r.applied, r.errors[0]);
    const c = new database_1.Database(d);
    for (const id of r.newIds)
        strict_1.default.equal(c.sbuf.readInt32LE(c.nOff(id) + S.NP_PREF0), -1);
    clear();
});
(0, node_test_1.test)("3.0: Compare And Merge gives new people the right club", { skip: two }, async () => {
    const other = all[1], d = copy(CLEAN), a = new database_1.Database(other), n = new database_1.Database(d).nStaff, cmp = await api.compareDbs(other, d, "players"), ids = cmp.list.filter(x => x.status === "ONLY IN FIRST").map(x => x.id).filter(i => a.sbuf.readInt32LE(a.so(i) + S.S_CLUB) >= 0).slice(0, 200);
    const r = await api.applyCompare(other, d, "players", ids);
    strict_1.default.deepEqual(r.errors, []);
    const c = new database_1.Database(d), want = new Map(ids.map(i => [(0, binary_1.norm)(a.fullName(i)), i]));
    let ok = 0;
    for (let i = n; i < c.nStaff; i++) {
        const o = want.get((0, binary_1.norm)(c.fullName(i))), club = (0, rows_1.staffRow)(c, i, "staff").club;
        if (o === undefined || !club)
            continue;
        strict_1.default.equal((0, binary_1.norm)(String(club)), (0, binary_1.norm)(String((0, rows_1.staffRow)(a, o, "staff").club)));
        ok++;
    }
    strict_1.default.ok(ok > 5);
    clear();
});
(0, node_test_1.test)("3.0: numbers and names of a file", () => {
    const db = ["Ajax", "Bari", "Celtic", "Derby"], look = new Map(db.map((n, i) => [(0, binary_1.norm)(n), i])), P = (rows) => new fileids_1.FilePairs("club", rows.map(([i, n]) => ({ club_id: String(i), club: n })), ["club"], i => [db[i] ?? ""], look);
    strict_1.default.equal(P([[1, "Bari"]]).pick(1, "Bari"), 1);
    strict_1.default.equal(P([[1, "bari "]]).pick(1, "bari "), 1);
    strict_1.default.equal(P([[1, ""]]).pick(1, ""), 1);
    strict_1.default.equal(P([[-1, ""]]).pick(-1, ""), -1);
    strict_1.default.equal(P([[1, "Bari"], [1, "Ajax"]]).pick(1, "Ajax"), 1, "the number was changed by hand: 1 stands with its own name in another row");
    strict_1.default.equal(P([[3, "Celtic"]]).pick(3, "Celtic"), null, "a number of another database");
    strict_1.default.equal(P([[9, "Celtic"]]).pick(9, "Celtic"), null);
    strict_1.default.equal(P([[3, "Everton"]]).pick(3, "Everton"), null);
    strict_1.default.throws(() => P([[3, "Celtic"]]).pick(3, "Celtic", 2), /empty the one that is wrong/);
});
(0, node_test_1.test)("3.0: clubs that change places between two divisions, too few and too many", { skip }, async () => {
    const d = copy(CLEAN), db = new database_1.Database(d), at = (n) => db.compId.get((0, binary_1.norm)(n)), P = at("English Premier Division"), F = at("English First Division"), C = at("English Conference"), of = (x) => Array.from({ length: db.nDom }, (_, i) => i).filter(i => db.cbuf.readInt32LE(i * 581 + S.C_DIV) === x), [p, q] = [of(P), of(F)];
    strict_1.default.equal((0, rules_1.divisionProblems)(db, new Map([[p[0], F], [q[0], P]])).length, 0);
    strict_1.default.equal((0, rules_1.divisionProblems)(db, new Map([[p[0], F]]))[0].clubs[0], p[0]);
    const more = of(at("English First Division")).length;
    strict_1.default.ok(more > 0);
    const free = Array.from({ length: db.nDom }, (_, i) => i).filter(i => db.cbuf.readInt32LE(i * 581 + S.C_DIV) < 0).slice(0, 3);
    strict_1.default.match((0, rules_1.divisionProblems)(db, new Map(free.map(i => [i, C])))[0].text, /at most 22/);
    const f = path.join(d, "c.csv"), row = (i, to) => `${i};${db.clubNames[i]};${db.compName(to)}`;
    fs.writeFileSync(f, `club_id;long_name;division\n${row(p[0], F)}\n`);
    const bad = await api.importFile(d, "clubs", f, base, true);
    strict_1.default.equal(bad.applied, false);
    strict_1.default.match(bad.errors[0], /must keep at least/);
    fs.writeFileSync(f, `club_id;long_name;division\n${row(p[0], F)}\n${row(q[0], P)}\n`);
    const good = await api.importFile(d, "clubs", f, base, true);
    strict_1.default.ok(good.applied, good.errors[0]);
    // Merge Tables takes both back, and the leagues keep their sizes
    const m = api.mergeTable(CLEAN, d, "clubs", "all-changed", ["division"]);
    strict_1.default.equal(m.updated, 2);
    strict_1.default.deepEqual(m.skipped, []);
    strict_1.default.deepEqual([...(0, rules_1.divisionCounts)(new database_1.Database(d))].sort(), [...(0, rules_1.divisionCounts)(db)].sort());
    clear();
});
(0, node_test_1.test)("3.0: a job needs its data", { skip }, async () => {
    const d = copy(CLEAN), db = new database_1.Database(d), f = path.join(d, "x.csv"), find = (pl) => { for (let s = 0; s < db.nStaff; s++)
        if ((db.po(s) >= 0) === pl && db.hasNp(s) === !pl && db.sbuf.readInt32LE(db.so(s) + S.S_CLUB) >= 0)
            return s; return -1; };
    for (const [s, job, kind] of [[find(false), 11, "nonplayers"], [find(false), 11, "staff"], [find(true), 8, "staff"]]) {
        fs.writeFileSync(f, `staff_id;club_job\n${s};${job}\n`);
        const r = await api.importFile(d, kind, f, base, false);
        strict_1.default.equal(r.ok, false);
        strict_1.default.match(r.errors[0], /Change role/);
    }
    clear();
});
