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
// 3.6: a last holder that is made up for the FA Trophy is a club of the fifth level. With the best club of England there it was in the FA Cup twice (1969-70: eng_fa_cup.cpp wrote past its 152 clubs)
const node_test_1 = __importDefault(require("node:test"));
const node_assert_1 = __importDefault(require("node:assert"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const adapt_1 = require("../../src/db/adapt");
const database_1 = require("../../src/db/database");
const historyimport_1 = require("../../src/db/historyimport");
const CLEAN = process.env.CM_CLEAN_DATA, CUPS = ["English FA Trophy", "English Conference Cup"];
const copy = () => { const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "c36-")), "Data"); fs.cpSync(CLEAN, d, { recursive: true, dereference: true }); for (const f of fs.readdirSync(d))
    fs.chmodSync(path.join(d, f), 0o777); return d; };
const check = (d, year) => {
    const db = new database_1.Database(d), b = fs.readFileSync(path.join(d, "club_comp_history.dat")), conf = db.comps.indexOf("English Conference");
    for (const n of CUPS) {
        const c = db.comps.indexOf(n), rows = [];
        for (let i = 0; i + 26 <= b.length; i += 26)
            if (b.readInt32LE(i + 4) === c)
                rows.push(b.subarray(i, i + 26));
        node_assert_1.default.strictEqual(rows.length, 1, n);
        if (year)
            node_assert_1.default.strictEqual(rows[0].readInt16LE(8), year);
        for (const o of [10, 14, 18]) {
            const w = rows[0].readInt32LE(o);
            node_assert_1.default.ok(w >= 0, n);
            node_assert_1.default.strictEqual(db.cbuf.readInt32LE(w * 581 + 87), conf, `${n}: ${db.clubNames[w]}`);
        }
    }
};
(0, node_test_1.default)("Import History with a start in 1969: the holder of the FA Trophy comes from the Conference", { skip: !CLEAN }, () => {
    const d = copy();
    (0, historyimport_1.importHistoryData)(d, { comps: [], awards: [], marked: false, faults: null, bad: [] }, { start: 1969 });
    check(d, 1968);
});
(0, node_test_1.default)("Adapt of a database without winners of the FA Trophy: the holder comes from the Conference", { skip: !CLEAN }, () => {
    const src = copy(), out = path.join(path.dirname(src), "Out"), a = new database_1.Database(src), ids = CUPS.map(n => a.comps.indexOf(n)), f = path.join(src, "club_comp_history.dat"), h = fs.readFileSync(f), keep = [];
    node_assert_1.default.ok(ids.every(i => i >= 0));
    for (let i = 0; i + 26 <= h.length; i += 26)
        if (!ids.includes(h.readInt32LE(i + 4)))
            keep.push(Buffer.from(h.subarray(i, i + 26)));
    keep.forEach((r, i) => r.writeInt32LE(i, 0));
    fs.writeFileSync(f, Buffer.concat(keep));
    const r = (0, adapt_1.adaptApply)(src, out, {}, { gameData: CLEAN, dbExe: "", full: true, fillLeagues: true, startYear: 1969 });
    check(r.dataDir ?? out);
});
