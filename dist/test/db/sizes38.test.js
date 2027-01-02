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
// Core 3.8: own numbers of clubs in Greece, England, Spain, Portugal and Italy. Needs env CM_CLEAN_DATA (clean 3.9.68 Data) for the database part, CM_CLEAN_EXE (the original cm0102.exe) for the bytes; else skipped.
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const api = __importStar(require("../../src/db/api"));
const database_1 = require("../../src/db/database");
const FREE_DATA = __importStar(require("../../src/db/freesizes.json"));
const S = __importStar(require("../../src/db/schema"));
const CLEAN = process.env.CM_CLEAN_DATA, skip = !CLEAN, EXE = process.env.CM_CLEAN_EXE, FREE = FREE_DATA.default ?? FREE_DATA;
const copy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "cm38-")); fs.cpSync(CLEAN, d, { recursive: true }); return d; };
const counts = (d) => { const db = new database_1.Database(d), m = new Map(); for (let c = 0; c < db.nDom; c++) {
    const n = db.comps[db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV)];
    if (n)
        m.set(n, (m.get(n) ?? 0) + 1);
} return m; };
const wait = (d, patches) => fs.writeFileSync(path.join(d, "builder_names.json"), JSON.stringify({ renames: [], patches }));
const E = (a, b, c, e) => ({ "English Premier Division": a, "English First Division": b, "English Second Division": c, "English Third Division": e }), G = (a, b) => ({ "Greek National A Division": a, "Greek National B Division": b });
const P = (a, b) => ({ "Portuguese Premier League": a, "Portuguese Second League": b });
(0, node_test_1.test)("3.8: every number of clubs fits the original exe, and nothing touches", { skip: !EXE }, () => {
    const b = fs.readFileSync(EXE);
    let sets = 0;
    const one = (place, sizes) => {
        if (api.freeProblem(place, sizes))
            return;
        sets++;
        const l = api.freeSizeBytes(place, sizes).slice().sort((x, y) => x.at - y.at);
        l.forEach((x, i) => { strict_1.default.equal(b.subarray(x.at, x.at + x.old.length / 2).toString("hex"), x.old, `${place} ${x.at}`); strict_1.default.equal(x.old.length, x.new.length); if (i)
            strict_1.default.ok(x.at >= l[i - 1].at + l[i - 1].old.length / 2); });
    };
    for (let x = 10; x <= 24; x++) {
        for (let y = 10; y <= 24; y++) {
            one("Greece", G(x, y));
            one("Portugal", P(x, y));
        }
        one("Spain", { "Spanish First Division": x });
        one("Italy", { "Italian Serie A": x });
    }
    for (let a = 20; a <= 24; a++)
        for (let c = 20; c <= 24; c++)
            for (let e = 20; e <= 24; e++)
                one("England", E(a, c, e, 92 - a - c - e));
    strict_1.default.ok(sets > 400);
    strict_1.default.ok(Object.keys(FREE).length >= 10);
    for (const f of Object.values(FREE))
        for (const [n, t] of Object.entries(f.dates))
            strict_1.default.equal(t.length, 8 * (f.meets?.[n] ?? 2) * (Number(n) + (Number(n) % 2) - 1));
});
(0, node_test_1.test)("3.8: what the cups cannot hold is refused", () => {
    strict_1.default.equal(api.freeProblem("Greece", G(24, 20)), "");
    strict_1.default.match(api.freeProblem("Greece", G(24, 21)), /44 clubs together, and now have 45/);
    strict_1.default.match(api.freeProblem("Greece", G(9, 14)), /10 to 24/);
    strict_1.default.match(api.freeProblem("Greece", G(14.5, 14)), /10 to 24/);
    // the FA Cup with 23 or 24 clubs in the Conference: its next list begins 8 bytes later, all 13 places or none
    const fa = (c) => api.freeSizeBytes("England", { ...E(20, 24, 24, 24), "English Conference": c }).filter(b => b.at >= 0x16fd7e && b.at <= 0x17000a && ![0x16fe0d, 0x16feab].includes(b.at)).map(b => parseInt(b.new, 16) - parseInt(b.old, 16));
    strict_1.default.deepEqual([fa(22).length, fa(20).length, fa(23), fa(24)], [0, 0, Array(13).fill(8), Array(13).fill(8)]);
    strict_1.default.equal(api.freeProblem("England", E(24, 24, 20, 24)), "");
    strict_1.default.match(api.freeProblem("England", E(20, 20, 24, 24)), /must have 92/);
    strict_1.default.match(api.freeProblem("Italy", { "Italian Serie A": 21 }), /14 to 20/);
    strict_1.default.match(api.freeProblem("Italy", { "Italian Serie B": 18 }), /cannot change/);
    strict_1.default.match(api.freeProblem("Wales", {}), /no own numbers/);
    // the Greek Cup of 44 has no club of the lower divisions when the two take all its places: the loop that always took one is jumped over
    strict_1.default.ok(api.freeSizeBytes("Greece", G(24, 20)).some(x => x.at === 0x1e9b75 && x.new === "eb14"));
    strict_1.default.ok(!api.freeSizeBytes("Greece", G(23, 20)).some(x => x.at === 0x1e9b75));
    strict_1.default.equal(api.freeSizeBytes("Greece", G(14, 14)).length, 0);
    strict_1.default.equal(api.freeSizeBytes("England", {}).length, 0);
});
(0, node_test_1.test)("3.8: every division gets its clubs, the groups below stay full, and the way back", { skip }, () => {
    const d = copy(), was = counts(d), list = [{ place: "England", on: true, sizes: E(24, 24, 20, 24) }, { place: "Greece", on: true, sizes: G(24, 20) }, { place: "Spain", on: true, sizes: { "Spanish First Division": 10 } }, { place: "Portugal", on: true, sizes: P(24, 10) }, { place: "Italy", on: true, sizes: { "Italian Serie A": 14 } }];
    const p = api.previewSizes(d, list);
    strict_1.default.deepEqual([...counts(d)], [...was]);
    const r = api.writeSizes(d, list).reports, now = counts(d);
    strict_1.default.deepEqual(r, p);
    for (const a of list)
        for (const [n, k] of Object.entries(a.sizes))
            strict_1.default.equal(now.get(n), k, n);
    for (const [n, k] of [["English Conference", 22], ["Spanish Second Division", 22], ["Spanish Second Division B1", 20], ["Spanish Second Division B4", 20], ["Portuguese Second Division B North", 20], ["Portuguese Second Division B South", 20], ["Italian Serie B", 20], ["Italian Serie C1/A", 18], ["Italian Serie C2/C", 18]])
        strict_1.default.equal(now.get(n), k, n);
    strict_1.default.equal([...now.values()].reduce((a, b) => a + b, 0), [...was.values()].reduce((a, b) => a + b, 0));
    strict_1.default.deepEqual(r.map(x => [x.id, x.drop, x.on]), ["England", "Greece", "Spain", "Portugal", "Italy"].map(n => ["free-size:" + n, "league-size:" + n, true]));
    strict_1.default.match(r[1].patch.note, /Greek National A Division 24, Greek National B Division 20 clubs/);
    wait(d, r.map(x => x.patch));
    strict_1.default.deepEqual(api.sizeChoices(d).find(c => c.place === "Greece").free.now, G(24, 20));
    strict_1.default.throws(() => api.previewSizes(d, [list[1]]), /already/);
    const back = api.writeSizes(d, [{ place: "Greece", on: true, sizes: G(14, 14) }, { place: "Spain", on: false }]).reports;
    strict_1.default.equal(back[0].on, false);
    strict_1.default.equal(counts(d).get("Greek National A Division"), 16);
    strict_1.default.equal(counts(d).get("Spanish First Division"), 20);
});
(0, node_test_1.test)("3.8: the window knows where own numbers are possible", { skip }, () => {
    const l = api.sizeChoices(copy()), of = (n) => l.find(c => c.place === n);
    for (const n of ["England", "Greece", "Italy", "Portugal", "Spain"])
        strict_1.default.ok(of(n).free, n);
    strict_1.default.equal(of("Spain").season, "");
    strict_1.default.equal(of("England").season, "1980-81");
    strict_1.default.equal(of("England").free.exactly, 92);
    strict_1.default.equal(of("Greece").free.atMost, 44);
    strict_1.default.equal(of("England").free.divisions.filter(x => x.counts).length, 4);
    strict_1.default.equal(of("Portugal").free.now, null);
    strict_1.default.throws(() => api.previewSizes(copy(), [{ place: "Spain", on: true }]), /no sizes of a season/);
});
