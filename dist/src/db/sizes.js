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
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFreeSizePatch = exports.sizedPlaces = exports.isSizePatch = exports.SEASON_LAST = exports.SEASON_FIRST = void 0;
exports.seasonSizes = seasonSizes;
exports.changedSizes = changedSizes;
exports.sizesNow = sizesNow;
exports.freeProblem = freeProblem;
exports.freeSizeBytes = freeSizeBytes;
exports.freeSizesIn = freeSizesIn;
exports.sizeChoices = sizeChoices;
exports.previewSizes = previewSizes;
exports.writeSizes = writeSizes;
// League Sizes: the leagues of a nation with the numbers of clubs of 1980-81 (Germany: 1981-82, the first season with one Second Division, of 20 clubs).
//
// The league code of the exe holds the number of clubs, the number of rounds and the date of every round of a division. The changes of the exe are in
// sizesdata.json (file offsets of the original 3.9.68 exe, old and new bytes): the counts, the memory for them, the dates of the rounds, and the cups that
// take all the clubs of a division. Where a division gets more rounds, its long list of date calls is replaced, in its own place, by a short loop that reads
// the rounds from a table: no section is added and no empty space is used. Here the clubs are moved so that every division has exactly the clubs that the
// league code asks for: the best clubs of a division go up and the weakest go down, no more than needed.
//
// Seventeen nations also take own numbers of clubs (freesizes.json, `sizes` in SizeArgs), within what their cups can hold. A cup with a fixed number of places
// takes more or fewer clubs of the lower divisions then, so that every club of the leagues has its place in it.
//
// Every size here was checked for the seasons 1950 to 2060 (no two rounds on one day, no write past a memory block) and played for several seasons in the
// Game Test Harness. The tables, the loop and the dates are our own work. Credits: Cam F, bruebous and Saturn (champman0102 forum) showed that league sizes
// can be changed; maxevans60's function map (CC BY 4.0) and the Bosman Edition source for what the league code reads; Lucas Pacheco and contributors' CM0102 Rust (MIT).
const binary_1 = require("./binary");
const database_1 = require("./database");
const config_1 = require("./config");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const text_1 = require("./text");
const S = __importStar(require("./schema"));
const DATA = __importStar(require("./sizesdata.json"));
const FREE_DATA = __importStar(require("./freesizes.json"));
const SEASON_DATA = __importStar(require("./seasonsizes.json"));
const PLACES = (DATA.default ?? DATA);
const CO = 107, CLUB = S.CLUB_SIZE, ID = "league-size:";
const reserveSide = (s) => /(\s(b|ii|iii|2|3|c)|reserves?|\su-?\d\d|amateure?)$/i.test(s.trim());
const FREE = (FREE_DATA.default ?? FREE_DATA), FREE_ID = "free-size:";
const row = (d, n) => [d, n, n], groups = (d, l, n) => l.map(g => row(`${d} ${g}`, n));
const FREE_PLACES = {
    England: { exactly: 92, outside: ["English Conference"] }, Greece: { atMost: 44 }, Italy: {}, Germany: {}, Croatia: { atLeast: 48 }, Russia: { atLeast: 34 },
    Spain: { tiers: [[row("Spanish First Division", 20)], [row("Spanish Second Division", 22)], groups("Spanish Second Division", ["B1", "B2", "B3", "B4"], 20)], lower: ["Spanish Lower Division"] },
    Portugal: { tiers: [[row("Portuguese Premier League", 18)], [row("Portuguese Second League", 18)], groups("Portuguese Second Division B", ["North", "Central", "South"], 20)], lower: ["Portuguese Third Division"] },
    France: { tiers: [[row("French First Division", 18)], [row("French Second Division", 20)], [row("French National", 20)]], lower: ["French CFA"] },
    Holland: { tiers: [[row("Dutch Premier Division", 18)], [row("Dutch First Division", 18)]], lower: [] },
    Belgium: { tiers: [[row("Belgian First Division", 18)], [row("Belgian Second Division", 18)], groups("Belgian Third Division", ["A", "B"], 16)], lower: ["Belgian Fourth Division  A", "Belgian Fourth Division  B", "Belgian Fourth Division  C", "Belgian Fourth Division  D"] },
    Scotland: { atLeast: 30, atMost: 38, tiers: [[row("Scottish Premier Division", 12)], [row("Scottish First Division", 10)], [row("Scottish Second Division", 10)], [row("Scottish Third Division", 10)]], lower: [] },
    "Northern Ireland": { atLeast: 20, atMost: 32, tiers: [[row("Northern Irish League Premier Division", 10)], [row("Northern Irish League First Division", 10)]], lower: ["Northern Irish League Lower Division"] },
    Sweden: { tiers: [[row("Swedish Premier Division", 14)], [row("Swedish First Division", 16)], groups("Swedish Second Division", ["North", "West Svealand", "East Svealand", "West Gotaland", "East Gotaland", "South Gotaland"], 12)], lower: ["Swedish Lower Division"] },
    Denmark: { tiers: [[row("Danish Premier Division", 12)], [row("Danish First Division", 16)], [row("Danish Second Division", 16)]], lower: [] },
    Turkey: { atLeast: 34, tiers: [[row("Turkish Premier Division", 18)], [row("Turkish 2. Division Category A", 20)], groups("Turkish 2. Division Category B", ["G1", "G2", "G3", "G4", "G5"], 10)], lower: ["Turkish Lower Division"] },
    Japan: { tiers: [[row("Japanese J-League 1", 16)], [row("Japanese J-League 2", 12)]], lower: ["Japanese Football League"] },
};
const SEASONS = (SEASON_DATA.default ?? SEASON_DATA);
exports.SEASON_FIRST = 1965, exports.SEASON_LAST = 2000;
const setOf = (place, sizes) => (SEASONS.sets[place] ?? []).find(x => Object.entries(x.sizes).every(([d, n]) => sizes[d] === n));
/** "" = the numbers of this season can be played; else why not */
function seasonNote(place, year) {
    if (place === "Scotland" && year < 1975)
        return "18 and 20 clubs: the game has too few Scottish clubs for them";
    if (place === "Germany" && year < 1981)
        return "the Second Division had more than one group then";
    return "no numbers for this season here";
}
/** the numbers of clubs of a season (1980 = 1980-81) by the names the original exe looks for, null = none */
function seasonSizes(place, year) {
    const s = SEASONS.places[place], l = s?.seasons[year - exports.SEASON_FIRST];
    return l ? Object.fromEntries(s.divisions.map((d, i) => [d, l[i]])) : null;
}
const ALL = { ...PLACES };
for (const [n, f] of Object.entries(FREE_PLACES))
    if (f.tiers)
        ALL[n] = { tiers: f.tiers, lower: f.lower, bytes: [] };
const own = (p) => p.tiers.flat().map(([d]) => d).filter(d => FREE[d]), together = (place) => own(ALL[place]).filter(d => !FREE_PLACES[place].outside?.includes(d));
const hex = (v, n) => { const b = Buffer.alloc(4); b.writeInt32LE(v); return b.toString("hex", 0, n); };
/** how often two clubs meet in a season */
const meetings = (f, n) => (f.meets ? f.meets[n] ?? 2 : 2);
const rounds = (f, n) => meetings(f, n) * (n + (n % 2) - 1); // with an odd number one club rests in every round
/** true for the exe changes that belong to league sizes */
const isSizePatch = (id) => id.startsWith(ID);
exports.isSizePatch = isSizePatch;
/** the places whose sizes are changed, from the ids of the exe changes that wait */
const sizedPlaces = (ids) => ids.filter(exports.isSizePatch).map(i => i.slice(ID.length)).filter(p => PLACES[p]);
exports.sizedPlaces = sizedPlaces;
/** how many clubs the league code needs in each changed division, by the name the original exe looks for (for CONFIG.divisionClubs) */
function changedSizes(places) {
    const m = new Map();
    for (const p of places)
        for (const t of PLACES[p]?.tiers ?? [])
            for (const [d, n, s] of t)
                if (s !== null && s !== n)
                    m.set((0, binary_1.norm)(d), s);
    return m;
}
/** how many clubs the league code has in each changed division, from the exe changes that wait: the sizes of a season and own numbers */
function sizesNow(patches) {
    const m = changedSizes((0, exports.sizedPlaces)(patches.map(p => p.id)));
    for (const p of patches)
        if ((0, exports.isFreeSizePatch)(p.id))
            for (const [d, n] of Object.entries((p.data ?? {})))
                m.set((0, binary_1.norm)(d), n);
    return m;
}
function names(dir) { try {
    const j = JSON.parse(fs.readFileSync(path.join(dir, "builder_names.json"), "utf8"));
    return (Array.isArray(j.patches) ? j.patches : []).map((p) => ({ id: String(p?.id ?? ""), data: p?.data, season: p?.season }));
}
catch {
    return [];
} }
const isFreeSizePatch = (id) => id.startsWith(FREE_ID);
exports.isFreeSizePatch = isFreeSizePatch;
/** "" = these numbers can be played, else what is wrong with them */
function freeProblem(place, sizes) {
    const p = ALL[place], f = FREE_PLACES[place];
    if (!p || !f)
        return `${place} has no own numbers of clubs`;
    const l = own(p), t = together(place);
    let sum = 0;
    if (setOf(place, sizes) && Object.keys(sizes).length === p.tiers.flat().length)
        return "";
    for (const d of Object.keys(sizes))
        if (!l.includes(d) && !(sizes[d] === p.tiers.flat().find(([x]) => x === d)?.[1]))
            return `the number of clubs of ${d} cannot change`;
    for (const d of l) {
        const n = sizes[d] ?? FREE[d].clubs, { min, max } = FREE[d];
        if (!Number.isInteger(n) || n < min || n > max)
            return `${d} can have ${min} to ${max} clubs`;
        if (t.includes(d))
            sum += n;
    }
    if (f.exactly && sum !== f.exactly)
        return `the divisions of ${place} must have ${f.exactly} clubs together, and now have ${sum}`;
    if (f.atLeast && sum < f.atLeast)
        return `the divisions of ${place} must have ${f.atLeast} clubs together or more, and now have ${sum}`;
    if (f.atMost && sum > f.atMost)
        return `the divisions of ${place} can have ${f.atMost} clubs together, and now have ${sum}`;
    return "";
}
/** the two rows of one round for the loop: its number, day, month, year, weekday and how often it is asked for (midweek 2), then "no fixed days for the television" */
const rowHex = (i, t) => { const w = parseInt(t.slice(6, 8), 16); return hex(i, 1) + t + (w === 5 || w === 6 ? "01" : "02") + hex(0x40 | i, 1) + "00ffffff00"; };
/** the bytes of one division with n clubs; `any` = another number of the place changes */
function divisionBytes(d, n, any) {
    const f = FREE[d];
    if (n === f.clubs && !(f.always && any))
        return [];
    const r = rounds(f, n), t = f.dates[n], out = [];
    let rows = "";
    const put = (at, was, now, len) => { if (at)
        out.push({ at, old: hex(was, len), new: hex(now, len) }); };
    for (let i = 0; i < t.length; i += 8)
        rows += rowHex(i / 8, t.slice(i, i + 8));
    const loop = (l) => { const body = l.code + rows + "ff"; if (body.length > l.old.length || t.length !== r * 8)
        throw new binary_1.CMError(`the rounds of ${d} do not fit`); out.push({ at: l.at, old: l.old.slice(0, body.length), new: body }); };
    put(f.roundsMem, f.rounds * 65, r * 65, 4);
    put(f.roundsAt, f.rounds, r, 2);
    put(f.tableMem, f.clubs * 59, n * 59, 4);
    put(f.clubsAt, f.clubs, n, 2);
    for (const [at, k, was] of f.more ?? [])
        put(at, was, k === "r" ? r : n, 2);
    loop(f);
    if (f.also)
        loop(f.also);
    if (f.meetAt && meetings(f, n) !== f.meet)
        out.push({ at: f.meetAt.at, old: f.meetAt.old, new: f.meetAt.new.replace("NN", hex(meetings(f, n), 1)) });
    return out;
}
/** the FA Cup: where its code names the list behind the Conference clubs, and the byte there */
const FA_LIST = [...[0x16fd7e, 0x16fe62, 0x16fe69, 0x16fe78, 0x16fe9c, 0x16fea3, 0x16ff55, 0x16ff5c, 0x16ff6b, 0x16ff8f, 0x17000a].map(at => [at, 0x94]), [0x16ff96, 0x98], [0x16ffee, 0xa0]];
/** What the cups and the other code of a place need for these numbers of clubs. `n` = clubs of a division, `sum` = all that count together. Places with a fixed list of
 *  entrants take the rest from the lower divisions; the numbers were read out of the cups' code and played in the Game Test Harness. The German Cup is in comps.ts. */
const FITS = {
    // clubs that stay at the start; clubs of the lower divisions in the Greek Cup of 44; its loop always took one of them, so with none it is jumped over
    Greece: (n, sum, put, code) => { put(0x4283c1, 14, n("Greek National A Division"), 1); put(0x4283cf, 14, n("Greek National B Division"), 1); for (const at of [0x1e9b61, 0x1e9b88])
        put(at, 16, 44 - sum, 1); if (sum === 44)
        code(0x1e9b75, "8b8f", "eb14"); },
    Portugal: (_, sum, put) => { for (const at of [0x3ce2fa, 0x3ce3a8])
        put(at, 768, (164 - sum) * 6, 4); }, // the cup of 164
    // Italian Cup: with fewer clubs the next one of Serie C1; with more, those that stay in Serie A below the first 14 in the place of a club of C1. The real fixtures of 2001-02 are for 18 clubs. The
    // last two: where the table ends, for the play-offs of clubs that are level
    Italy: (n, _, put, code) => {
        const a = n("Italian Serie A");
        if (a === 18)
            return;
        put(0x242a70, 0x6a, 0xc3, 1);
        for (const at of [0x241b70, 0x2429a2])
            put(at, 0x29, 0x17 + a, 1);
        if (a < 18)
            put(0x23fb1a, 5, 6, 1);
        else {
            code(0x23fc0f, "8b1d74f59c00391a75188b5c24140fbfce466683fe2089448c1c0f8484000000eb748b5c2414", "8b123b1574f59c00743c3b1570f59c007434eb1290909090909090909090909090909090" + "9090");
            put(0x23fc90, 5, 0x7f, 1);
        }
    },
    // the FA Cup and the FA Trophy
    England: (n, _, put) => {
        const c = n("English Conference");
        put(0x16fae2, 22, c, 1);
        put(0x16fae7, 38, 60 - c, 1);
        put(0x16fe0d, 21, c - 1, 1);
        put(0x16feab, 37, 59 - c, 1);
        for (const at of [0x1713cb, 0x1713db])
            put(at, 10, 32 - c, 1);
        put(0x171429, 60, 6 * (32 - c), 1);
        // the FA Cup keeps the Conference in 22 places of the stack (0x56fab0): with 23 or 24 clubs the list behind it, which then has as many clubs fewer, begins 8 bytes later, or a club is drawn twice
        const up = c > 22 ? 8 : 0;
        for (const [at, was] of FA_LIST)
            put(at, was, was + up, 1);
    },
    Sweden: (n, _, put) => put(0x48dafa, 30, 16 + n("Swedish Premier Division"), 1), // the cup of 244
    Denmark: (_, sum, put) => put(0x15131d, 288, 6 * (92 - sum), 4), // the cup of 92
    Turkey: (_, sum, put, code) => {
        const low = 64 - sum;
        if (low === 26)
            return;
        put(0x4fcd72, 156, 6 * low, 4);
        // mov ecx,[esp+10]; push 4C0A40; push 4; lea edx,[esp+20]; push ecx; push edx; call sort; add esp,10; xor eax,eax; lea ecx,[esp+18+4*(low-1)]; push low; pop edx
        code(0x4fcd14, "0fbf4c241068400a4c006a048d5424205152e8088604008" + "3c41033c08d4c247cba1a000000", "8b4c241068400a4c006a048d5424205152e80986040083c41033c0" + "8d8c24" + hex(0x18 + 4 * (low - 1), 4) + "6a" + hex(low, 1) + "5a");
    },
    Holland: (n, sum, put) => {
        put(0x1f49e2, 50, 86 - sum, 4);
        put(0x1f4a63, 50, 86 - sum, 1);
        put(0x1f4a7d, 50, 86 - sum, 4);
        const r = rounds(FREE["Dutch First Division"], n("Dutch First Division")), x = Math.floor(r / 4), y = r - 3 * x, o = n("Dutch First Division") % 2; // with an odd number a club that rests in a period plays one game less in it, and a period ends when every club has its games
        put(0x1f65d0, 8, x, 1);
        put(0x1f65dc, 16, 2 * x, 1);
        put(0x1f65e8, 26, 2 * x + y, 1);
        put(0x1f6bda, 10, y - o, 1);
        put(0x1f6be6, 8, x - o, 1);
    },
    Belgium: (n, sum, put) => {
        put(0x1d9e5, 44, 80 - sum, 1);
        put(0x1d9f5, 44, 80 - sum, 4);
        put(0x1da44, 264, 6 * (80 - sum), 4);
        const r = rounds(FREE["Belgian Second Division"], n("Belgian Second Division")), y = Math.ceil(r / 3), x = r - 2 * y, o = n("Belgian Second Division") % 2;
        put(0x20130, 10, x, 1);
        put(0x2013c, 22, x + y, 1);
        put(0x205ba, 10, x - o, 1);
        put(0x205cc, 12, y - o, 1);
        put(0x23a82, 15 * 59, (n("Belgian Second Division") - 3) * 59, 4); // the club above the two that go down plays off with the best of the Third Division
    },
    France: (_, sum, put, code) => {
        const k = hex(222 - sum, 4);
        for (const at of [0x1bab83, 0x1bac2f])
            code(at, "6681ebd10766f7db1bdb83e3fe81c3b8000000", "bb" + k + "90".repeat(14));
        if (sum < 38)
            put(0x1b92ed, 34, 72 - sum, 1); // the reserve sides of the first two divisions play in a league of 72, with reserve sides of other clubs
        code(0x1bace5, "662dd10766f7d81bc024fe05b8000000", "b8" + k + "90".repeat(11));
        code(0x1bd237, "6681ead10766f7da1bd283e2fe83c210", "ba" + hex(54 - sum, 4) + "90".repeat(11));
        put(0x1bd2ae, 96, 6 * (54 - sum), 1);
    },
    Croatia: (n, sum, put, code) => {
        const g = n("Croatian Second Division North"), both = g + n("Croatian Second Division South");
        put(0x1151fe, 32, both, 1);
        put(0x115233, 16, g, 1);
        put(0x1152bd, 32, both, 1);
        if (sum !== 48)
            for (const b of PLACES.Croatia.bytes.filter(x => x.at >= 0x117c68 && x.at < 0x117cc3))
                code(b.at, b.old, b.new.replace("81feb4000000", "81fe" + hex(6 * (48 - n("Croatian First Division")), 4))); // the bytes of 1980-81 take 30
    },
    Russia: (n, _, put) => {
        const a = n("Russian First Division"), p = n("Russian Premier Division"), s = 48 - p, k = 6 * s + 5;
        put(0x3ea77f, 18, a, 1);
        for (const [at, was, now] of [[0x3e9bc3, 0x20, s], [0x3e9bdf, 0xc5, k], [0x3e9bee, 0xc4, k - 1], [0x3e9c04, 0xc4, k - 1], [0x3e9c32, 0x20, s], [0x3e9c47, 0x20, s], [0x3e9c65, 0xc5, k], [0x3e9c75, 14, s - a], [0x3e9c78, 0xc4, k - 1]])
            put(at, was, now, 1);
    },
    Scotland: (_, sum, put, code) => {
        const x = sum - 30;
        for (const at of [0x3edbfa, 0x3edc1a])
            put(at, 8, 8 - x, 1);
        put(0x3f0423, 42, 42 + x, 2);
        for (const at of [0x3efdf5, 0x3efe14, 0x3eff27])
            put(at, 20, 20 + 2 * x, 1);
        put(0x3efe04, 10, 10 + x, 1);
        put(0x3efefd, 22, 22 - x, 4);
        put(0x3efffa, 42, 42 + x, 4);
        // three clubs less start in the second round for every club that plays in Europe and starts in the third: with more clubs in the leagues fewer of them can wait that long
        if (x > 4)
            code(0x3f0751, "8a9eb20000008b8ea7000000fec347889eb20000008914088b8ea700000083c006c64408fe008b8ea7000000", "8b8ea7000000478a9eb200000080fb" + hex(Math.floor((22 - x) / 3), 1) + "80d300889eb200000089140883c006c64408fe009090909090909090");
    },
    "Northern Ireland": (_, sum, put, code) => {
        const l = 32 - sum;
        put(0x38ad9f, 0x42, 6 * l - 6, 1);
        put(0x38ada9, 0x47, 6 * l - 1, 1);
        put(0x38adb3, 0x46, 6 * l - 2, 1);
        put(0x38add5, 12, l, 1);
        put(0x38ae13, 72, 6 * l, 1);
        if (!l)
            code(0x38ade4, "33c0", "eb30");
    },
    Japan: (n, _, put, code) => {
        const j = n("Japanese J-League 2"), l = 59 - j;
        put(0x26268d, 47, l, 1);
        put(0x2626ba, 47, l, 1);
        put(0x262712, 47, l, 4);
        put(0x262741, 282, 6 * l, 4);
        put(0x262779, 294, 6 * (l + 2), 4);
        put(0x26278a, 52, l + 5, 4);
        put(0x2627cd, 312, 6 * (l + 5), 4);
        if (j > 12)
            for (const at of [0x265aba, 0x265ae5])
                code(at, "0fbf563e", "6a0c5a90");
    },
};
/** the whole change of the exe for own numbers of clubs (file offsets of the original 3.9.68 exe); no bytes = the numbers are those of the game */
function freeSizeBytes(place, sizes) {
    const why = freeProblem(place, sizes);
    if (why)
        throw new binary_1.CMError(why);
    const set = setOf(place, sizes);
    if (set)
        return set.bytes;
    const l = own(ALL[place]), n = (d) => sizes[d] ?? FREE[d].clubs;
    if (l.every(d => n(d) === FREE[d].clubs))
        return [];
    const out = l.flatMap(d => divisionBytes(d, n(d), true)), sum = together(place).reduce((a, d) => a + n(d), 0);
    FITS[place]?.(n, sum, (at, was, now, len) => { if (was !== now)
        out.push({ at, old: hex(was, len), new: hex(now, len) }); }, (at, old, now) => { if (old.length !== now.length)
        throw new binary_1.CMError(`the change at ${at.toString(16)} has another length`); out.push({ at, old, new: now }); });
    return out;
}
/** which own numbers of clubs a game exe holds, place by place: the exe says how many clubs a division has, and every byte that belongs to these numbers has to be there. `loose` = places in the file that may
 *  hold another value (the points for a win) */
function freeSizesIn(exe, loose = () => false) {
    const out = [], u16 = (o) => exe[o] | (exe[o + 1] << 8);
    const there = (l) => l.length > 0 && l.every(b => { for (let i = 0; i < b.new.length / 2; i++)
        if (exe[b.at + i] !== parseInt(b.new.slice(2 * i, 2 * i + 2), 16) && !loose(b.at + i) && !FA_LIST.some(x => x[0] === b.at && x[1] === exe[b.at]))
            return false; return true; }); // an exe made before 4.0 has the old bytes of the FA Cup
    for (const [place, f] of Object.entries(FREE_PLACES)) {
        const set = (SEASONS.sets[place] ?? []).find(x => there(x.bytes));
        if (set) {
            out.push({ place, sizes: set.sizes, bytes: set.bytes });
            continue;
        }
        const sizes = {};
        for (const d of own(ALL[place])) {
            const x = FREE[d], at = x.clubsAt || x.more?.find(m => m[1] === "n")?.[0] || 0;
            sizes[d] = u16(at);
        }
        if (!f || freeProblem(place, sizes))
            continue;
        const bytes = freeSizeBytes(place, sizes);
        if (there(bytes))
            out.push({ place, sizes, bytes });
    }
    return out;
}
function freePatch(place, nation, sizes, name, season) {
    const set = setOf(place, sizes), l = set ? Object.keys(set.sizes) : own(ALL[place]), full = set ? set.sizes : Object.fromEntries(l.map(d => [d, sizes[d] ?? FREE[d].clubs]));
    return { id: FREE_ID + place, note: `${nation}: ${l.map(d => `${name(d)} ${full[d]}`).join(", ")} clubs`, bytes: freeSizeBytes(place, full), sizes: full, data: full, ...(season ? { season } : {}) };
}
class Work {
    constructor(dir) {
        this.comps = new Map();
        this.count = new Map();
        this.free = new Map();
        this.season = new Map();
        const j = (0, database_1.readJournal)(dir);
        if (j)
            throw new binary_1.CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`);
        this.db = new database_1.Database(dir);
        if (this.db.problems.length)
            throw new binary_1.CMError("the database is damaged: " + this.db.problems.join("; "));
        const f = path.join(dir, "club_comp.dat");
        if (!fs.existsSync(f))
            throw new binary_1.CMError("club_comp.dat is not in the database folder");
        this.cc = fs.readFileSync(f);
        for (let i = 0; (i + 1) * CO <= this.cc.length; i++) {
            const n = (0, binary_1.norm)(config_1.CONFIG.originalName("comp", (0, text_1.decodeText)(this.cc, i * CO + 4, 51)));
            if (!this.comps.has(n))
                this.comps.set(n, i);
        }
        for (let c = 0; c < this.db.nDom; c++)
            this.count.set(this.div(c), (this.count.get(this.div(c)) ?? 0) + 1);
        const l = names(dir);
        this.on = new Set((0, exports.sizedPlaces)(l.map(p => p.id)));
        for (const p of l)
            if ((0, exports.isFreeSizePatch)(p.id) && p.data && ALL[p.id.slice(FREE_ID.length)]) {
                this.free.set(p.id.slice(FREE_ID.length), p.data);
                if (typeof p.season === "number")
                    this.season.set(p.id.slice(FREE_ID.length), p.season);
            }
    }
    div(c) { return this.db.cbuf.readInt32LE(c * CLUB + S.C_DIV); }
    nat(c) { return this.db.cbuf.readInt32LE(c * CLUB + S.C_NATION); }
    rep(c) { return this.db.cbuf.readInt16LE(c * CLUB + S.C_REP); }
    id(name) { return this.comps.get((0, binary_1.norm)(name)) ?? -1; }
    name(id) { return id < 0 ? "" : (0, text_1.decodeText)(this.cc, id * CO + 4, 51); }
    /** the nation that plays in this place, -1 = the database lacks a division */
    holder(p) { const ids = p.tiers.flat().map(([d]) => this.id(d)); if (ids.some(i => i < 0))
        return -1; const n = this.cc.readInt32LE(ids[0] * CO + 93); return ids.every(i => this.cc.readInt32LE(i * CO + 93) === n) ? n : -1; }
}
function seasonsOf(place) { const s = SEASONS.places[place]; return s ? s.seasons.map((sizes, i) => ({ year: exports.SEASON_FIRST + i, sizes, why: sizes ? "" : seasonNote(place, exports.SEASON_FIRST + i) })) : []; }
/** the nations whose league sizes can change */
function sizeChoices(dir) {
    const w = new Work(dir);
    return Object.entries(ALL).map(([place, p]) => {
        const n = w.holder(p), lost = p.tiers.flat().find(([d]) => w.id(d) < 0);
        const divisions = p.tiers.flat().filter(([, a]) => a !== null).map(([d, normal, size, game]) => ({ name: w.name(w.id(d)) || d, clubs: w.count.get(w.id(d)) ?? 0, normal, size, game: game ?? normal }));
        const f = FREE_PLACES[place], free = f ? { divisions: own(p).map(d => ({ key: d, name: w.name(w.id(d)) || d, game: FREE[d].clubs, min: FREE[d].min, max: FREE[d].max, meets: { ...(FREE[d].meets ?? {}) }, counts: together(place).includes(d) })), exactly: f.exactly ?? 0, atLeast: f.atLeast ?? 0, atMost: f.atMost ?? 0, now: w.free.get(place) ?? null, season: w.season.get(place) ?? null, seasonDivisions: (SEASONS.places[place]?.divisions ?? []).map(d => ({ key: d, name: w.name(w.id(d)) || d })), seasons: seasonsOf(place) } : null;
        return { place, nation: n < 0 ? place : w.db.nationName(n), season: PLACES[place] ? p.season ?? "1980-81" : "", divisions, free, on: w.on.has(place), why: n >= 0 ? "" : lost ? `the database does not have the competition "${lost[0]}"` : "its divisions belong to different nations" };
    });
}
/** clubs that a division has in the database: a Greek division of 14 clubs waits with the 16 of the original database when nothing changes */
const wanted = (place, on, free, d, normal, size) => (!on ? normal : !free ? size : (FREE[d] || free[d]) && freeSizeBytes(place, free).length ? free[d] ?? FREE[d].clubs : normal);
/** moves the clubs of one place, in memory */
function deal(w, { place, on, sizes: free, season }) {
    const p = ALL[place];
    if (!p)
        throw new binary_1.CMError(`the league sizes of "${place}" cannot change`);
    const nat = w.holder(p);
    if (nat < 0)
        throw new binary_1.CMError(`the database lacks a division of the league of ${place}: make the database fit the game first (Adapt To CM0102 in CM Database Tool)`);
    const nation = w.db.nationName(nat), all = Array.from({ length: w.db.nDom }, (_, c) => c), from = new Map(), before = new Map(w.count), known = new Set(p.tiers.flat().map(([d]) => w.id(d)));
    const side = (c) => reserveSide(w.db.clubNames[c]), at = (d) => w.count.get(d) ?? 0;
    const best = (l) => l.filter(c => !side(c)).sort((a, b) => w.rep(b) - w.rep(a) || a - b), inDiv = (d) => all.filter(c => w.div(c) === d);
    const move = (c, to) => { const f = w.div(c); if (!from.has(c))
        from.set(c, f); w.count.set(f, at(f) - 1); w.count.set(to, at(to) + 1); w.db.cbuf.writeInt32LE(to, c * CLUB + S.C_DIV); };
    const tiers = p.tiers.map(t => t.map(([d, normal, size]) => ({ id: w.id(d), want: wanted(place, on, free, d, normal, size) })));
    let lower = p.lower.map(d => w.id(d)).filter(d => d >= 0);
    if (!lower.length)
        lower = [w.id("A Lower Division")].filter(d => d >= 0);
    const below = (t) => tiers[t + 1] ?? lower.map(id => ({ id, want: null }));
    tiers.forEach((tier, t) => {
        for (const d of tier) {
            if (d.want === null)
                continue;
            while (at(d.id) > d.want) { // the weakest club goes to the division below that has most room
                const l = best(inDiv(d.id)), all0 = inDiv(d.id).filter(side), c = all0[all0.length - 1] ?? l[l.length - 1], to = below(t).slice().sort((a, b) => (at(a.id) - (a.want ?? 0)) - (at(b.id) - (b.want ?? 0)))[0];
                if (!to)
                    throw new binary_1.CMError(`there is no division below ${w.name(d.id)} for the clubs that leave it`);
                move(c, to.id);
            }
            while (at(d.id) < d.want) { // the best club of the division below comes up, from the one that has most clubs
                let l = [];
                for (const b of below(t).slice().sort((a, b) => (at(b.id) - (b.want ?? 0)) - (at(a.id) - (a.want ?? 0)))) {
                    l = best(inDiv(b.id));
                    if (l.length)
                        break;
                }
                if (!tiers[t + 1]) {
                    l = best(all.filter(c => w.nat(c) === nat && !known.has(w.div(c))));
                } // below the last tier: any other club of the nation
                for (let u = t + 2; !l.length && u <= tiers.length; u++)
                    l = tiers[u] ? best(tiers[u].flatMap(x => inDiv(x.id))) : best(all.filter(c => w.nat(c) === nat && !known.has(w.div(c))));
                if (!l.length)
                    throw new binary_1.CMError(`${nation} has too few clubs: ${w.name(d.id)} needs ${d.want} and has ${at(d.id)}`);
                move(l[0], d.id);
            }
        }
    });
    const divisions = tiers.flat().map(d => ({ name: w.name(d.id), before: before.get(d.id) ?? 0, after: at(d.id) })), fixed = p.tiers.flat().filter(([, a, b]) => a !== b);
    const moves = [...from].filter(([c, f]) => w.div(c) !== f).map(([c, f]) => ({ club: w.db.clubNames[c], from: w.name(f), to: w.name(w.div(c)) }));
    if (on && free) {
        const patch = freePatch(place, nation, free, d => w.name(w.id(d)), season);
        return { place, nation, on: patch.bytes.length > 0, divisions, moves, id: patch.id, patch, drop: ID + place };
    }
    return { place, nation, on, divisions, moves, id: ID + place, drop: FREE_ID + place, patch: { id: ID + place, note: `${nation}: ${fixed.map(([d, , s]) => `${w.name(w.id(d))} ${s}`).join(", ")} clubs`, bytes: p.bytes } };
}
function check(w, list) {
    if (!list.length)
        throw new binary_1.CMError("choose at least one nation");
    const seen = new Set();
    for (const a of list) {
        if (seen.has(a.place))
            throw new binary_1.CMError(`${a.place} is there twice`);
        seen.add(a.place);
        if (a.on && a.sizes) {
            const why = freeProblem(a.place, a.sizes), now = w.free.get(a.place);
            if (why)
                throw new binary_1.CMError(why);
            if (now && Object.keys({ ...now, ...a.sizes }).every(d => (a.sizes[d] ?? FREE[d]?.clubs) === now[d]))
                throw new binary_1.CMError(`${a.place} has these league sizes already`);
            continue;
        }
        if (a.on && ALL[a.place] && !PLACES[a.place])
            throw new binary_1.CMError(`${a.place} has no sizes of a season`);
        if (w.on.has(a.place) === a.on && a.on)
            throw new binary_1.CMError(`${a.place} has these league sizes already`);
    }
}
/** what would change; nothing is written */
function previewSizes(dir, list) { const w = new Work(dir); check(w, list); return list.map(a => deal(w, a)); }
/** Moves the clubs, in one write. The caller puts the changes of the exe (`patch`) with the others, or takes them out when `on` is false. */
function writeSizes(dir, list) {
    const w = new Work(dir);
    check(w, list);
    const reports = list.map(a => deal(w, a));
    let backup = "";
    if (reports.some(r => r.moves.length)) {
        w.db.dirty.add("club.dat");
        backup = w.db.save() ?? "";
    }
    const c = new Work(dir);
    for (const a of list)
        for (const [d, normal, size] of ALL[a.place].tiers.flat()) {
            const want = wanted(a.place, a.on, a.sizes, d, normal, size), n = c.count.get(c.id(d)) ?? 0;
            if (want !== null && n !== want)
                throw new binary_1.CMError(`verification failed (${c.name(c.id(d))} has ${n} clubs instead of ${want}) - restore the backup ${backup}!`);
        }
    return { reports, backup };
}
