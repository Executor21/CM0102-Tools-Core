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
// 3.3.0: databases of other seasons and patches fitted to CM0102: winners, Holland, the MLS, the youth
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const adapt_1 = require("../../src/db/adapt");
const blank_1 = require("../../src/db/blank");
const fityears_1 = require("../../src/db/fityears");
const text_1 = require("../../src/db/text");
const schema_1 = require("../../src/db/schema");
const names = (size, l) => Buffer.concat(l.map((n, i) => { const b = Buffer.alloc(size); b.writeInt32LE(i, 0); (0, text_1.encodeText)(n, 51).copy(b, 4); return b; }));
const rows = (size, l, from = 0) => Buffer.concat(l.map(([c, y, w], i) => { const b = Buffer.alloc(size); b.writeInt32LE(from + i, 0); b.writeInt32LE(c, 4); b.writeInt16LE(y, 8); b.writeInt32LE(w, 10); return b; }));
const base = () => ({ "club_comp.dat": names(schema_1.COMP_SIZE, ["English Premier Division", "Italian Serie A"]), "club.dat": names(schema_1.CLUB_SIZE, ["Arsenal", "Leeds", "Milan"]) });
const list = (b, size) => Array.from({ length: b.length / size }, (_, i) => [b.readInt32LE(i * size), b.readInt32LE(i * size + 4), b.readInt16LE(i * size + 8)]);
(0, node_test_1.test)("winners after the start are taken out, the numbers go on without a gap", () => {
    const clean = { ...base(), "club_comp_history.dat": rows(26, [[0, 1991, 0], [0, 1992, 1], [0, 1993, 0], [1, 1991, 2]]) };
    const F = { ...base(), "club_comp_history.dat": rows(26, [[0, 1991, 0], [0, 1993, 0], [0, 2001, 1], [1, 1994, 2]]),
        "nation_comp_history.dat": rows(26, [[2, 1990, 0], [3, 2000, 1], [3, 1997, 1]], 4), "staff_comp_history.dat": rows(58, [[0, 1993, 1], [0, 1995, 1]]) };
    const took = (0, fityears_1.dropLaterWinners)(F, 1993, clean);
    strict_1.default.deepEqual([...took], [[19, 2], [20, 1], [18, 1]]);
    strict_1.default.deepEqual(list(F["club_comp_history.dat"], 26), [[0, 0, 1991], [1, 0, 1993]]);
    strict_1.default.deepEqual(list(F["nation_comp_history.dat"], 26), [[2, 2, 1990], [3, 3, 1992]]); // the only holder stays, as the one of the year before
    strict_1.default.deepEqual(list(F["staff_comp_history.dat"], 58), [[0, 0, 1993]]);
});
(0, node_test_1.test)("a competition that writes 1993 for the season 1993-94 ends one year earlier", () => {
    const clean = { ...base(), "club_comp_history.dat": rows(26, [[0, 1990, 0], [0, 1991, 1], [0, 1992, 2], [0, 1993, 1], [0, 1994, 0]]) };
    const F = { ...base(), "club_comp_history.dat": rows(26, [[0, 1989, 0], [0, 1990, 1], [0, 1991, 2], [0, 1992, 1], [0, 1993, 0]]), "nation_comp_history.dat": Buffer.alloc(0), "staff_comp_history.dat": Buffer.alloc(0) };
    (0, fityears_1.dropLaterWinners)(F, 1993, clean);
    strict_1.default.equal(list(F["club_comp_history.dat"], 26).pop()[2], 1992);
});
(0, node_test_1.test)("winners in real years go back to the dates of the people", () => {
    const F = { "club_comp_history.dat": rows(26, [[0, 2016, 0], [0, 0, 0]]), "nation_comp_history.dat": rows(26, [[1, 2014, 0]]) };
    strict_1.default.equal((0, fityears_1.moveWinners)(F, -15), 2);
    strict_1.default.deepEqual([...list(F["club_comp_history.dat"], 26), ...list(F["nation_comp_history.dat"], 26)].map(r => r[2]), [2001, 0, 1999]);
});
// CM_OLD_DATABASES: the folder "Databases/Old Patches" of Databases.7z (the others lie beside it), CM_DATA: the Data folder of CM 01-02
const DB = process.env.CM_OLD_DATABASES ? path.dirname(process.env.CM_OLD_DATABASES) : "", GAME = process.env.CM_DATA ?? process.env.CM_CLEAN_DATA ?? "", sat = DB && fs.existsSync(path.join(DB, "Saturn 2016-2020")) ? path.join(DB, "Saturn 2016-2020") : "";
const out = (d, o) => { const t = fs.mkdtempSync(path.join(os.tmpdir(), "cmf-")), r = (0, adapt_1.adaptApply)(d, t, {}, { gameData: GAME, full: true, moveClubs: true, ...o }); return { r, d: r.dataDir, b: (f) => fs.readFileSync(path.join(r.dataDir, f)) }; };
const nameList = (b, size) => Array.from({ length: b.length / size }, (_, i) => (0, text_1.decodeText)(b, i * size + 4, 51).trim());
(0, node_test_1.test)("Saturn: Netherlands becomes Holland with its clubs, no second nation; NIFL Championship 1 is the Irish League First Division", { skip: !sat || !GAME }, () => {
    const v1 = fs.readdirSync(sat).find(n => /\(v1\)/.test(n)), src = path.join(sat, v1, "Data"), x = out(src, { winnersBy: -15 }), nat = nameList(x.b("nation.dat"), 290);
    strict_1.default.equal(nat.filter(n => /^(Holland|Netherlands)$/.test(n)).join(), "Holland");
    const cl = x.b("club.dat"), at = nat.indexOf("Holland");
    let n = 0;
    for (let i = 0; i < cl.length; i += schema_1.CLUB_SIZE)
        if (cl.readInt32LE(i + 83) === at)
            n++;
    strict_1.default.ok(n >= 34, String(n));
    const cc = nameList(x.b("club_comp.dat"), schema_1.COMP_SIZE), div = cc.indexOf("Irish League First Division");
    strict_1.default.ok(div >= 0 && !cc.includes("NIFL Championship 1"));
    let k = 0;
    for (let i = 0; i < cl.length; i += schema_1.CLUB_SIZE)
        if (cl.readInt32LE(i + 87) === div)
            k++;
    strict_1.default.ok(k >= 8, String(k));
    const h = x.b("club_comp_history.dat");
    for (let i = 0; i < h.length; i += 26)
        strict_1.default.ok(h.readInt16LE(i + 8) <= 2005);
});
(0, node_test_1.test)("1977-78: the MLS has twelve clubs and the others of the NASL play in the A-League", { skip: !DB || !GAME || !fs.existsSync(path.join(DB, "Old Patches", "CM 77-78")) }, () => {
    const top = path.join(DB, "Old Patches", "CM 77-78"), x = out(path.join(top, "Data"), { startYear: 1977 }), cc = nameList(x.b("club_comp.dat"), schema_1.COMP_SIZE), cl = x.b("club.dat");
    const size = (d) => { const at = cc.indexOf(d); let n = 0; for (let i = 0; i < cl.length; i += schema_1.CLUB_SIZE)
        if (cl.readInt32LE(i + 87) === at)
            n++; return n; };
    strict_1.default.equal(size("American Major League"), 12);
    strict_1.default.ok(size("American A-League") > 0);
    strict_1.default.ok(x.r.report.some(l => /it has twelve places/.test(l)));
    // the Confederations Cup needs a holder: fifa_confed..cpp 881
    const nc = x.b("nation_comp.dat"), h = x.b("nation_comp_history.dat"), id = nc.readInt32LE(nameList(nc, schema_1.COMP_SIZE).indexOf("Confederations Cup") * schema_1.COMP_SIZE), y = [];
    for (let i = 0; i < h.length; i += 26)
        if (h.readInt32LE(i + 4) === id)
            y.push(h.readInt16LE(i + 8));
    strict_1.default.deepEqual(y, [1976]);
});
(0, node_test_1.test)("a database with a byte after its last winner: the new rows are in their place", { skip: !sat || !GAME }, () => {
    const v3 = fs.readdirSync(sat).find(n => /\(v3\)/.test(n)), src = path.join(sat, v3, "Data");
    strict_1.default.notEqual(fs.statSync(path.join(src, "club_comp_history.dat")).size % 26, 0);
    const h = out(src, { winnersBy: -16 }).b("club_comp_history.dat");
    strict_1.default.equal(h.length % 26, 0);
    for (let i = 0; i < h.length; i += 26) {
        strict_1.default.equal(h.readInt32LE(i), i / 26);
        strict_1.default.ok(h.readInt16LE(i + 8) < 2005);
    }
});
(0, node_test_1.test)("1970-71: the last CONCACAF Champions Cup has a runner-up for the World Club Championship", { skip: !DB || !GAME || !fs.existsSync(path.join(DB, "Old Patches", "CM 70-71")) }, () => {
    const top = path.join(DB, "Old Patches", "CM 70-71"), x = out(path.join(top, "Data"), { startYear: 1970 }), cup = nameList(x.b("club_comp.dat"), schema_1.COMP_SIZE).indexOf("CONCACAF Champions Cup"), h = x.b("club_comp_history.dat");
    let last = -1;
    for (let i = 0; i < h.length; i += 26)
        if (h.readInt32LE(i + 4) === cup && (last < 0 || h.readInt16LE(i + 8) > h.readInt16LE(last + 8)))
            last = i;
    strict_1.default.equal(h.readInt16LE(last + 8), 1970);
    strict_1.default.ok(h.readInt32LE(last + 14) >= 0);
    strict_1.default.notEqual(h.readInt32LE(last + 14), h.readInt32LE(last + 10));
});
(0, node_test_1.test)("Saturn v7: the Confederations Cup is one of national teams, not Northern Irish Group C; the Asian Games have winners of Asia", { skip: !sat || !GAME }, () => {
    const v7 = fs.readdirSync(sat).find(n => /\(v7\)/.test(n)), x = out(path.join(sat, v7, "Data"), { winnersBy: -17 }), nc = x.b("nation_comp.dat"), cups = nameList(nc, schema_1.COMP_SIZE), cc = nameList(x.b("club_comp.dat"), schema_1.COMP_SIZE), D = x.b("club.dat").length / schema_1.CLUB_SIZE, nat = nameList(x.b("nation.dat"), 290), h = x.b("nation_comp_history.dat");
    strict_1.default.deepEqual(cups, nameList(fs.readFileSync(path.join(GAME, "nation_comp.dat")), schema_1.COMP_SIZE));
    strict_1.default.ok(cc.includes("Northern Irish Group C"));
    strict_1.default.ok(!cc.includes("Confederations Cup"));
    const wins = (n) => { const id = nc.readInt32LE(cups.indexOf(n) * schema_1.COMP_SIZE), l = []; for (let i = 0; i < h.length; i += 26)
        if (h.readInt32LE(i + 4) === id)
            l.push(nat[h.readInt32LE(i + 10) - D]); return l; };
    strict_1.default.ok(wins("Confederations Cup").includes("Brazil"));
    strict_1.default.ok(wins("Asian Games Football Tournament").includes("Iran"));
    strict_1.default.ok(!wins("Asian Games Football Tournament").includes("Mexico"));
    const n0 = x.b("club_comp_history.dat").length / 26;
    for (let i = 0; i < h.length; i += 26)
        strict_1.default.equal(h.readInt32LE(i), n0 + i / 26);
    // index.dat counts the rows that are there, else the game stops at the leagues: Setup..cpp 1672
    strict_1.default.equal((0, blank_1.readIndex)(x.b("index.dat")).entries.find(e => e.tid === 20).count, h.length / 26);
});
