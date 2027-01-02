"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUALIFIERS = void 0;
exports.hideNations = hideNations;
exports.qualifiersPatch = qualifiersPatch;
exports.qualifiersFor = qualifiersFor;
exports.qualifiersIn = qualifiersIn;
// The qualifiers of the World Cup and the European Championship when Europe (or Asia) has fewer nations, as before 1992: the nations that did not exist yet leave
// their continent and are not in any draw or list of the game. The exe stops with an error box under 51 nations in Europe and 44 in Asia, so its numbers change:
//  - 30 to 40 nations: groups of 3 and 4 with six match days, in place of 5 and 6 with ten. The idea and most places are those of the old databases 65-66, 77-78 and 84-85
//    (Cam F, bruebous, guidocimm, davdav, Nick+Co, Tapani); the size of a group is worked out by 45 bytes of our own, so any number of nations fits.
//  - 50 nations (1992): only the count and the size of the groups of the European Championship.
// The dates stay days that the game has for its own qualifiers. Knowledge file, sections 37 and 138.
const binary_1 = require("./binary");
const schema_1 = require("./schema");
const CONTINENT = 113, EUROPE = 2, ASIA = 1, NONE = -1;
exports.QUALIFIERS = "qualifiers";
const on = (db, c) => { let n = 0; for (let o = 0; o + schema_1.NATION_SIZE <= db.nbuf.length; o += schema_1.NATION_SIZE)
    if (db.nbuf.readInt32LE(o + CONTINENT) === c)
        n++; return n; };
/** nations that did not exist in the year of the database leave their continent; the rows stay, because the exe looks for the names. Gives back who left */
function hideNations(db, names) {
    const out = [];
    for (const n of names) {
        const i = db.nationId.get((0, binary_1.norm)(n));
        if (i === undefined)
            continue;
        const o = i * schema_1.NATION_SIZE + CONTINENT, c = db.nbuf.readInt32LE(o);
        if (c !== EUROPE && c !== ASIA)
            continue;
        db.nbuf.writeInt32LE(NONE, o);
        out.push(db.nations[i]);
    }
    if (out.length)
        db.dirty.add("nation.dat");
    return out;
}
const hex = (n, size = 1) => { const b = Buffer.alloc(size); b.writeUIntLE(n, 0, size); return b.toString("hex"); };
/** size of a group = nations / groups, one more for the first ones until nobody is left, never above `most` */
const size = (most) => `530fbe99ff00000083c3028b81f200000099f7fb0fbe5c24084339d37d014083f8${hex(most)}7e05b8${hex(most, 4)}5bc20400`;
const EURO_SIZE = { at: 0x17d9d0, old: "0fbe81f600000081ec00020000480f84970000004874708d4424008d8c240001000050516a006a006874469c00" }, CUP_SIZE = { at: 0x518dd0, old: "0fbe81f600000081ec0002000083f8037759ff2485ac8e91008a8424040200003c02741f3c04741b3c06eb0d8a" };
/** the numbers of the exe for the nations of this database; null = those of the game are right */
function qualifiersPatch(db) { return qualifiersFor(on(db, EUROPE), on(db, ASIA)); }
/** the same for so many nations of Europe and Asia */
function qualifiersFor(europe, asia) {
    const b = [], zones = {};
    if (europe < 51) {
        if (!(europe === 50 || (europe >= 30 && europe <= 40)))
            throw new binary_1.CMError(`the qualifiers cannot be played with ${europe} nations in Europe (51, 50, or 30 to 40)`);
        const few = europe <= 40;
        zones.Europe = europe;
        b.push({ at: 0x17f614, old: "33", new: hex(europe) }, { at: 0x17f770, old: "33", new: hex(europe) }, { at: EURO_SIZE.at, old: EURO_SIZE.old, new: size(few ? 4 : 6) });
        // the real draws and results of Euro 2000 and the World Cup 2002 have nations that are not there
        b.push({ at: 0x17dbbb, old: "0f85250b0000", new: "e9260b000090" }, { at: 0x51dbbe, old: "0f827e020000", new: "e97f02000090" });
        // the seeds of the UEFA in the summer of 2001 are those of the real list, with three nations by name: without them the game stops with "uefa_seeding..cpp 645". The list is made as in every other year
        b.push({ at: 0x503ef7, old: "0f8586000000", new: "e98700000090" });
        if (few) {
            b.push({ at: 0x519e47, old: "32", new: hex(europe) }, { at: 0x519f8a, old: "32", new: hex(europe) }, { at: CUP_SIZE.at, old: CUP_SIZE.old, new: size(4) });
            for (const at of [0x17fb88, 0x17fbee, 0x51a32e, 0x51a393])
                b.push({ at, old: "04", new: "03" }); // the table of the second places counts the first three of each group
            for (const o of [0, 0x39b430]) { // six match days: 2 September, October, 24 March, June, September, 7 October
                for (const [at, a, n] of [[0x17d1c9, "8a02", "8601"], [0x17d1e1, "0a", "06"], [0x17d25b, "08", "09"], [0x17d25d, "06", "0b"], [0x17d276, "668b4f4083", "e94f000000"], [0x17d2de, "04", "02"], [0x17d2ee, "04", "02"], [0x17d305, "02", "05"], [0x17d307, "1c", "06"],
                    [0x17d309, "05", "03"], [0x17d319, "05", "03"], [0x17d320, "668b574083", "e951000000"], [0x17d38a, "08", "04"], [0x17d39a, "08", "04"], [0x17d3b5, "09", "05"], [0x17d3c5, "09", "05"]])
                    b.push({ at: at + o, old: a, new: n });
            }
        }
    }
    if (asia < 44) {
        if (asia !== 40)
            throw new binary_1.CMError(`the qualifiers cannot be played with ${asia} nations in Asia (44 or 40)`);
        zones.Asia = asia;
        b.push({ at: 0x513f77, old: "2c", new: "28" }, { at: 0x5140ba, old: "2c", new: "28" });
    }
    if (!b.length)
        return null;
    return { id: exports.QUALIFIERS, note: `World Cup and European Championship qualifiers for ${[europe < 51 ? `${europe} nations of Europe` : "", asia < 44 ? `${asia} of Asia` : ""].filter(Boolean).join(" and ")}`, bytes: b.sort((x, y) => x.at - y.at), zones };
}
/** which numbers of these an exe has: nations of Europe and of Asia, with the bytes; null = those of the original game, or others */
function qualifiersIn(exe) {
    const europe = exe[0x17f614], asia = exe[0x513f77];
    let p = null;
    try {
        p = qualifiersFor(europe, asia);
    }
    catch {
        return null;
    }
    const runs = p?.bytes.map(x => [x.at, [...Buffer.from(x.new, "hex")]]);
    return runs?.every(([at, l]) => l.every((v, i) => exe[at + i] === v)) ? { europe, asia, runs } : null;
}
