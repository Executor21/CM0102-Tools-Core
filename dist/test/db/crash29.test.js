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
// 2.9: the crash causes of CM0102 Rust 2.2 (loadchecks.ts). Needs the clean CM0102 Data folder (env CM_CLEAN_DATA), skipped without it.
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const database_1 = require("../../src/db/database");
const S = __importStar(require("../../src/db/schema"));
const loadchecks_1 = require("../../src/db/loadchecks");
const CLEAN = process.env.CM_CLEAN_DATA || "", skip = !(CLEAN && fs.existsSync(path.join(CLEAN, "index.dat")));
const NEW = ["fa_cup_conf", "leinster_cup", "nation_rep", "euro_nations_max", "senior_short", "nick_long", "name_brackets"];
const get = (db, id, own = false) => (0, loadchecks_1.loadChecks)(db, CLEAN, { ownExe: own }).find(c => c.id === id);
const I = (c, o) => c * S.CLUB_SIZE + o;
(0, node_test_1.test)("2.9: the clean database has only the three names with a bracket", { skip }, () => {
    const db = new database_1.Database(CLEAN);
    strict_1.default.deepEqual((0, loadchecks_1.loadChecks)(db, CLEAN, {}).filter(c => NEW.includes(c.id)).map(c => c.items.length), [0, 0, 0, 0, 0, 0, 3]);
    strict_1.default.equal((0, loadchecks_1.leinsterClubs)(db), 12);
});
(0, node_test_1.test)("2.9: Conference, Leinster, nation reputation, Europe", { skip }, () => {
    const db = new database_1.Database(CLEAN), conf = db.comps.indexOf("English Conference"), eng = db.nations.indexOf("England");
    const free = [...Array(db.nDom).keys()].filter(c => db.cbuf.readInt32LE(I(c, S.C_NATION)) === eng && db.cbuf.readInt32LE(I(c, S.C_DIV)) !== conf).slice(-2);
    for (const c of free)
        db.cbuf.writeInt32LE(conf, I(c, S.C_DIV));
    strict_1.default.match(get(db, "fa_cup_conf").items[0], /24 clubs/);
    strict_1.default.equal(get(db, "fa_cup_conf").level, "stop");
    strict_1.default.equal(get(db, "fa_cup_conf", true).level, "warn");
    const div = ["Irish Premier Division", "Irish First Division"].map(n => db.comps.indexOf(n)), irish = [...Array(db.nDom).keys()].filter(c => div.includes(db.cbuf.readInt32LE(I(c, S.C_DIV))));
    // without its stadium a club of Leinster leaves the count: the ones that do not change it are the others
    const inside = irish.filter(c => { const st = db.cbuf.readInt32LE(I(c, 0x69)); db.cbuf.writeInt32LE(-1, I(c, 0x69)); const n = (0, loadchecks_1.leinsterClubs)(db); db.cbuf.writeInt32LE(st, I(c, 0x69)); return n === 11; });
    strict_1.default.equal(inside.length, 12);
    const out = irish.find(c => !inside.includes(c)), was0 = db.cbuf.readInt32LE(I(out, 0x69));
    db.cbuf.writeInt32LE(db.cbuf.readInt32LE(I(inside[0], 0x69)), I(out, 0x69));
    strict_1.default.match(get(db, "leinster_cup").items[0], /^13 clubs/);
    strict_1.default.equal(get(db, "leinster_cup").level, "stop");
    db.cbuf.writeInt32LE(was0, I(out, 0x69));
    db.cbuf.writeInt32LE(-1, I(inside[0], 0x69));
    strict_1.default.match(get(db, "leinster_cup").items[0], /^11 clubs/);
    strict_1.default.equal(get(db, "leinster_cup").level, "warn");
    const rep = eng * S.NATION_SIZE + 142, was = db.nbuf.readInt16LE(rep);
    strict_1.default.ok(was === 8000);
    db.nbuf.writeInt16LE(6400, rep);
    strict_1.default.deepEqual(get(db, "nation_rep").items, ["England: reputation 6400"]);
    db.nbuf.writeInt16LE(was, rep);
    const eu = db.nbuf.readInt32LE(eng * S.NATION_SIZE + 113);
    for (let n = 0; n < db.nations.length; n++)
        db.nbuf.writeInt32LE(eu, n * S.NATION_SIZE + 113);
    strict_1.default.equal(get(db, "euro_nations_max").items.length, 1);
});
(0, node_test_1.test)("2.9: senior side, long common name", { skip }, () => {
    const db = new database_1.Database(CLEAN), it = db.nations.indexOf("Italy"), other = db.nations.indexOf("Greece");
    let kept = 0;
    for (let s = 0; s < db.nStaff; s++) {
        const o = db.so(s) + S.S_NATION1, n = db.sbuf.readInt32LE(o);
        if (n === it && db.po(s) >= 0 && kept++ >= 14)
            db.sbuf.writeInt32LE(other, o);
        else if (n === other && db.po(s) < 0)
            db.sbuf.writeInt32LE(it, o);
    }
    strict_1.default.match(get(db, "senior_short").items.join("|"), /Italy: 1[0-4] players/);
    db.names.common.fill(0, S.NAME_SIZE, S.NAME_SIZE + 51);
    db.names.common.write("a".repeat(31), S.NAME_SIZE, "latin1");
    strict_1.default.equal((0, loadchecks_1.longCommonNameProblems)(db).length, 0);
    db.names.common.write("a".repeat(32), S.NAME_SIZE, "latin1");
    strict_1.default.equal((0, loadchecks_1.longCommonNameProblems)(db).length, 1);
});
