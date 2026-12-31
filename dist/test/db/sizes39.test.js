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
// Core 3.9: own numbers of clubs in 12 more nations, and the numbers of every season 1965-66 to 2000-01. Needs env CM_CLEAN_DATA (clean 3.9.68 Data) for the database part, CM_CLEAN_EXE (the original cm0102.exe) for the bytes; else skipped.
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const api = __importStar(require("../../src/db/api"));
const database_1 = require("../../src/db/database");
const S = __importStar(require("../../src/db/schema"));
const CLEAN = process.env.CM_CLEAN_DATA, skip = !CLEAN, EXE = process.env.CM_CLEAN_EXE;
const NEW = ["Germany", "Croatia", "Russia", "France", "Holland", "Belgium", "Scotland", "Northern Ireland", "Sweden", "Denmark", "Turkey", "Japan"], ALL = ["England", "Greece", "Spain", "Portugal", "Italy", ...NEW];
const copy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "cm39-")); fs.cpSync(CLEAN, d, { recursive: true }); return d; }, gone = (d) => fs.rmSync(d, { recursive: true, force: true });
const counts = (d) => { const db = new database_1.Database(d), m = new Map(); for (let c = 0; c < db.nDom; c++) {
    const n = db.comps[db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV)];
    m.set(n ?? "", (m.get(n ?? "") ?? 0) + 1);
} return m; };
const wait = (d, patches) => fs.writeFileSync(path.join(d, "builder_names.json"), JSON.stringify({ renames: [], patches }));
const fits = (b, place, sizes) => {
    const l = api.freeSizeBytes(place, sizes).slice().sort((x, y) => x.at - y.at);
    l.forEach((x, i) => { strict_1.default.equal(b.subarray(x.at, x.at + x.old.length / 2).toString("hex"), x.old, `${place} ${x.at.toString(16)}`); strict_1.default.equal(x.old.length, x.new.length); if (i)
        strict_1.default.ok(x.at >= l[i - 1].at + l[i - 1].old.length / 2, `${place} ${x.at.toString(16)} twice`); });
    return l;
};
(0, node_test_1.test)("3.9: the numbers of every season can be played, and fit the original exe", { skip: !EXE }, () => {
    const b = fs.readFileSync(EXE);
    let n = 0;
    for (const p of ALL)
        for (let y = api.SEASON_FIRST; y <= api.SEASON_LAST; y++) {
            const s = api.seasonSizes(p, y);
            if (!s)
                continue;
            strict_1.default.equal(api.freeProblem(p, s), "", `${p} ${y}`);
            fits(b, p, s);
            n++;
        }
    strict_1.default.ok(n > 400, String(n));
    strict_1.default.equal(api.seasonSizes("Northern Ireland", 1980), null);
    strict_1.default.equal(api.seasonSizes("Scotland", 1970), null);
    strict_1.default.equal(api.seasonSizes("England", 1964), null);
    strict_1.default.deepEqual(Object.values(api.seasonSizes("England", 1987)), [21, 23, 24, 24, 22]);
    strict_1.default.deepEqual(api.seasonSizes("Sweden", 1991), { "Swedish Premier Division": 10 });
});
(0, node_test_1.test)("3.9: own numbers in the new nations: the limits, and the cups follow", { skip: !EXE }, () => {
    const b = fs.readFileSync(EXE), has = (l, at, v) => strict_1.default.ok(l.some(x => x.at === at && x.new === v), at.toString(16));
    const F = (x, y) => ({ "French First Division": x, "French Second Division": y });
    strict_1.default.match(api.freeProblem("France", F(17, 20)), /18 to 20/);
    has(fits(b, "France", F(18, 18)), 0x1b92ed, "24");
    strict_1.default.ok(!fits(b, "France", F(20, 22)).some(x => x.at === 0x1b92ed)); // the league of the reserve sides stays at 72
    has(fits(b, "Holland", { "Dutch Premier Division": 18, "Dutch First Division": 20 }), 0x1f4a63 - 0, fits(b, "Holland", { "Dutch Premier Division": 18, "Dutch First Division": 20 }).find(x => x.at === 0x1f4a63).new);
    strict_1.default.match(api.freeProblem("Croatia", { "Croatian First Division": 12, "Croatian Second Division North": 14 }), /48 clubs together or more/);
    strict_1.default.match(api.freeProblem("Scotland", { "Scottish Premier Division": 11 }), /cannot change/);
    const N = (x, y) => ({ "Northern Irish League Premier Division": x, "Northern Irish League First Division": y });
    fits(b, "Northern Ireland", N(16, 16));
    fits(b, "Northern Ireland", N(8, 12));
    strict_1.default.match(api.freeProblem("Northern Ireland", N(8, 8)), /20 clubs together or more/);
    for (const p of NEW)
        strict_1.default.equal(api.freeSizeBytes(p, {}).length, 0, p);
});
for (const y of [1970, 1987, 1993, 1995])
    (0, node_test_1.test)(`3.9: the sizes of ${y} in every nation`, { skip }, () => {
        const d = copy();
        try {
            const was = counts(d), list = ALL.filter(p => api.seasonSizes(p, y)).map(place => ({ place, on: true, sizes: api.seasonSizes(place, y), season: y })), r = api.writeSizes(d, list).reports, now = counts(d);
            for (const [i, a] of list.entries())
                if (r[i].on)
                    for (const [n, k] of Object.entries(a.sizes))
                        strict_1.default.equal(now.get(n), k, n);
            strict_1.default.equal([...now.values()].reduce((a, b) => a + b, 0), [...was.values()].reduce((a, b) => a + b, 0));
            for (const x of r)
                if (x.on)
                    strict_1.default.equal(x.patch.season, y);
            wait(d, r.filter(x => x.on).map(x => x.patch));
            const c = api.sizeChoices(d);
            strict_1.default.equal(c.find(x => x.place === "Italy").free.season, r.find(x => x.place === "Italy").on ? y : null);
            const back = api.writeSizes(d, list.map(a => ({ place: a.place, on: false }))).reports;
            strict_1.default.ok(back.every(x => !x.on));
            const end = counts(d);
            for (const x of c)
                for (const v of x.divisions)
                    if (v.normal !== null)
                        strict_1.default.equal(end.get(v.name), v.normal, v.name);
        }
        finally {
            gone(d);
        }
    });
(0, node_test_1.test)("3.9: Scotland takes the leagues of its seasons whole", { skip }, () => {
    const d = copy();
    try {
        const s = api.seasonSizes("Scotland", 1980);
        strict_1.default.deepEqual(Object.values(s), [10, 14, 14, 10]);
        strict_1.default.match(api.freeProblem("Scotland", { ...s, "Scottish Third Division": 9 }), /cannot change/);
        const [r] = api.writeSizes(d, [{ place: "Scotland", on: true, sizes: s, season: 1980 }]).reports;
        strict_1.default.equal(counts(d).get("Scottish Premier Division"), 10);
        strict_1.default.match(r.patch.note, /Scottish Premier Division 10/);
        wait(d, [r.patch]);
        strict_1.default.equal(api.sizesNow([r.patch]).get("scottish premier division"), 10);
        strict_1.default.throws(() => api.previewSizes(d, [{ place: "Scotland", on: true, sizes: s }]), /already/);
        const f = api.sizeChoices(d).find(c => c.place === "Scotland").free;
        strict_1.default.equal(f.season, 1980);
        strict_1.default.equal(f.seasons.length, 36);
        strict_1.default.match(f.seasons[0].why, /too few Scottish clubs/);
    }
    finally {
        gone(d);
    }
});
