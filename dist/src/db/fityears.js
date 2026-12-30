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
exports.HISTORY_TIDS = void 0;
exports.moveWinners = moveWinners;
exports.dropLaterWinners = dropLaterWinners;
// Winners that do not belong to the season in which the game starts. Two kinds of database have them:
// - an exe that moves the dates while the game loads (CM0102Patcher; the Saturn patches) comes with winners in real years (2016) next to people whose
//   dates are those of 2001. With another exe the winners have to go back by the same number of years.
// - a database of an older season that still holds the winners of later ones (CM 97-98 as published: those of 2001). The game takes the newest row as last
//   season's winner, so the clubs of the European cups and of the Super Cup would be those of 2001.
const adapt_1 = require("./adapt");
const text_1 = require("./text");
const S = __importStar(require("./schema"));
const CH = 26, SH = 58, COMP = S.COMP_SIZE, CLUB = S.CLUB_SIZE;
exports.HISTORY_TIDS = [["club_comp_history.dat", 19, CH], ["nation_comp_history.dat", 20, CH], ["staff_comp_history.dat", 18, SH]];
const plain = (s) => s.trim().toLowerCase();
/** the years of the winners of competitions go back or forward */
function moveWinners(F, years) {
    let n = 0;
    for (const [f, , size] of exports.HISTORY_TIDS.slice(0, 2))
        for (let i = 0; i + size <= F[f].length; i += size) {
            const y = F[f].readInt16LE(i + 8);
            if (y > 1800 && y < 2200) {
                F[f].writeInt16LE(y + years, i + 8);
                n++;
            }
        }
    return n;
}
/** winner of each year by competition name; clubs by name, because the numbers of two databases differ */
function champions(F) {
    const out = new Map(), cc = F["club_comp.dat"], cl = F["club.dat"], h = F["club_comp_history.dat"];
    for (let i = 0; i + CH <= h.length; i += CH) {
        const c = h.readInt32LE(i + 4), w = h.readInt32LE(i + 10);
        if (c < 0 || (c + 1) * COMP > cc.length || w < 0 || (w + 1) * CLUB > cl.length)
            continue;
        const k = plain((0, text_1.decodeText)(cc, c * COMP + 4, 51)), n = (0, text_1.decodeText)(cl, w * CLUB + 4, 51);
        if (!out.has(k))
            out.set(k, new Map());
        out.get(k).set(h.readInt16LE(i + 8), (0, adapt_1.clubCore)(n) || plain(n));
    }
    return out;
}
/** Takes out the winners after the start in July of `year`. In CM0102 the season 1993-94 is the year 1994; some databases write 1993: a competition whose
 *  winners fit the CM0102 database one year lower ends one year earlier. A national competition or award that has only later rows keeps the oldest, as last year's:
 *  without any holder the game stops (fifa_confed..cpp 881). A club competition gets its winners from the CM0102 database afterwards. Returns the rows taken out, by table. */
function dropLaterWinners(F, year, clean) {
    const out = new Map(), mine = champions(F), ref = champions(clean), cc = F["club_comp.dat"], n0 = Math.floor(F["club_comp_history.dat"].length / CH);
    let clubRows = n0;
    const early = (c) => {
        if (c < 0 || (c + 1) * COMP > cc.length)
            return false;
        const k = plain((0, text_1.decodeText)(cc, c * COMP + 4, 51)), a = mine.get(k), b = ref.get(k);
        if (!a || !b)
            return false;
        let same = 0, lower = 0;
        for (const [y, w] of a) {
            if (b.get(y) === w)
                same++;
            if (b.get(y + 1) === w)
                lower++;
        }
        return lower >= 3 && lower > same;
    };
    for (const [f, tid, size] of exports.HISTORY_TIDS) {
        const b = F[f], n = Math.floor(b.length / size), rows = Array.from({ length: n }, (_, i) => Buffer.from(b.subarray(i * size, (i + 1) * size))), last = new Map();
        const cap = (c) => { let v = last.get(c); if (v === undefined)
            last.set(c, (v = tid === 19 && early(c) ? year - 1 : year)); return v; };
        const comp = (r) => r.readInt32LE(4), at = (r) => r.readInt16LE(8), late = (r) => at(r) > cap(comp(r)) && at(r) < 2200;
        const good = new Set(rows.filter(r => !late(r)).map(comp)), oldest = new Map();
        if (tid !== 19)
            for (const r of rows)
                if (late(r) && !good.has(comp(r)) && !(at(oldest.get(comp(r)) ?? r) < at(r)))
                    oldest.set(comp(r), r);
        const keep = rows.filter(r => !late(r) || oldest.get(comp(r)) === r);
        if (!keep.length)
            continue;
        for (const r of oldest.values())
            r.writeInt16LE(year - 1, 8);
        // the numbers of the rows go on from the clubs' table into the nations' one
        const first = n ? rows[0].readInt32LE(0) : 0, moved = tid === 20 ? n0 - clubRows : 0;
        if (keep.length === n && !moved && !oldest.size)
            continue;
        if (keep.length !== n || moved)
            keep.forEach((r, i) => r.writeInt32LE(first - moved + i, 0));
        F[f] = Buffer.concat([...keep, b.subarray(n * size)]);
        if (tid === 19)
            clubRows = keep.length;
        out.set(tid, n - keep.length);
    }
    return out;
}
