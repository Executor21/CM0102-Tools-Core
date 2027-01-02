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
exports.World = exports.WORLD_KINDS = void 0;
exports.exportWorld = exportWorld;
exports.importWorld = importWorld;
// Excel / CSV export and import of the records that are not people or clubs, with every field: referees, cities, stadiums, club competitions,
// international competitions, nations. One kind per file. The import checks the whole file first; with one wrong row nothing is written.
// An empty cell leaves the old value; "-" empties a link (city, stadium, nation, rival).
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const binary_1 = require("./binary");
const database_1 = require("./database");
const dates_1 = require("./dates");
const text_1 = require("./text");
const rules_1 = require("./rules");
const progress_1 = require("./progress");
const tableio_1 = require("./tableio");
const extras_1 = require("./extras");
const S = __importStar(require("./schema"));
exports.WORLD_KINDS = ["referees", "cities", "stadiums", "club_competitions", "nation_competitions", "nations"];
const FILE = { referees: "officials.dat", cities: "city.dat", stadiums: "stadium.dat", club_competitions: "club_comp.dat", nation_competitions: "nation_comp.dat", nations: "nation.dat" };
const SIZE = { referees: 43, cities: 56, stadiums: 78, club_competitions: S.COMP_SIZE, nation_competitions: S.COMP_SIZE, nations: S.NATION_SIZE };
const ID = { referees: "official_id", cities: "city_id", stadiums: "stadium_id", club_competitions: "comp_id", nation_competitions: "comp_id", nations: "nation_id" };
const TABLE_OF = { referees: "officials.dat", cities: "city.dat", stadiums: "stadium.dat" };
/** names of rows of another table, for the cells that point to it. Two rows with one name get their number too: "Newport, Wales (#12)" */
class Labels {
    constructor(full, short, what) {
        this.what = what;
        this.by = new Map();
        this.short = new Map();
        const count = new Map();
        for (const t of full)
            count.set((0, binary_1.norm)(t), (count.get((0, binary_1.norm)(t)) ?? 0) + 1);
        this.text = full.map((t, i) => (count.get((0, binary_1.norm)(t)) > 1 ? `${t} (#${i})` : t));
        full.forEach((t, i) => this.put(this.by, (0, binary_1.norm)(t), i));
        short.forEach((t, i) => this.put(this.short, (0, binary_1.norm)(t), i));
    }
    put(m, k, i) { const l = m.get(k); if (l)
        l.push(i);
    else
        m.set(k, [i]); }
    label(i) { return i >= 0 && i < this.text.length ? this.text[i] : ""; }
    find(v) {
        const m = /^(.*?)\s*\(#(\d+)\)\s*$/.exec(v), name = (0, binary_1.norm)(m ? m[1] : v);
        const l = this.by.get(name) ?? this.short.get(name);
        if (m) {
            const id = Number(m[2]);
            if (l?.includes(id))
                return id;
        } // the number counts only when it fits the name: the file can come from another database
        if (!l)
            throw new binary_1.CMError(`${this.what} "${v}" is not in the database`);
        if (l.length > 1)
            throw new binary_1.CMError(`${this.what} "${v}" is there ${l.length} times: write ${l.slice(0, 4).map(i => `"${this.text[i]}"`).join(" or ")}`);
        return l[0];
    }
}
const NONE = (v) => v === "-";
const whole = (v, what, lo, hi) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi)
    throw new binary_1.CMError(`${what} must be a whole number ${lo}-${hi} (is "${v}")`); return n; };
const real = (v, what, lo, hi) => { const n = Number(v.replace(",", ".")); if (!Number.isFinite(n) || n < lo || n > hi)
    throw new binary_1.CMError(`${what} must be a number ${lo} to ${hi} (is "${v}")`); return n; };
const yes = (v, what) => { const k = v.toLowerCase(); if (["1", "yes", "true", "ναι"].includes(k))
    return 255; if (["0", "no", "false", "όχι", "οχι"].includes(k))
    return 0; throw new binary_1.CMError(`${what} must be yes or no (is "${v}")`); };
const dbl = (b, o) => Math.round(b.readDoubleLE(o) * 1e6) / 1e6;
class World {
    /** the values that a row of the database has now, for "is it different" and the checks */
    constructor(dir, kind) {
        this.dir = dir;
        this.kind = kind;
        this.files = new Map();
        this.db = new database_1.Database(dir);
        this.size = SIZE[kind];
        if (this.db.problems.length)
            throw new binary_1.CMError("the database is damaged: " + this.db.problems.join("; "));
        if (!this.buf().length)
            throw new binary_1.CMError(`${FILE[kind]} is not in the database folder`);
        this.cols = this.columns();
    }
    load(f) { let b = this.files.get(f); if (!b) {
        const p = path.join(this.dir, f);
        b = f === "nation.dat" ? this.db.nbuf : fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0);
        this.files.set(f, b);
    } return b; }
    buf() { return this.load(FILE[this.kind]); }
    count() { return Math.floor(this.buf().length / this.size); }
    cities() { if (!this._cities) {
        const c = this.load("city.dat"), n = Math.floor(c.length / 56), names = Array.from({ length: n }, (_, i) => (0, text_1.decodeText)(c, i * 56 + 4, 26));
        this._cities = new Labels(names.map((t, i) => { const nat = this.db.nationName(c.readInt32LE(i * 56 + 31)); return nat ? `${t}, ${nat}` : t; }), names, "city");
    } return this._cities; }
    stadiums() { if (!this._stadiums) {
        const s = this.load("stadium.dat"), c = this.load("city.dat"), n = Math.floor(s.length / 78), names = Array.from({ length: n }, (_, i) => (0, text_1.decodeText)(s, i * 78 + 4, 51)), city = (i) => (i >= 0 && i < c.length / 56 ? (0, text_1.decodeText)(c, i * 56 + 4, 26) : "?");
        this._stadiums = new Labels(names.map((t, i) => `${t}, ${city(s.readInt32LE(i * 78 + 56))}`), names, "stadium");
    } return this._stadiums; }
    nations() { return this._nations ?? (this._nations = new Labels(this.db.nations.slice(), this.db.nations.slice(), "nation")); }
    continents() { if (!this._conts) {
        const c = this.load("continent.dat"), l = Array.from({ length: Math.floor(c.length / 198) }, (_, i) => (0, text_1.decodeText)(c, i * 198 + 4, 27));
        this._conts = new Labels(l, l, "continent");
    } return this._conts; }
    text(name, off, len, help, o = {}) {
        return { name, help, allowed: `up to ${len - 1} letters`, get: i => (0, text_1.decodeText)(this.buf(), i * this.size + off, len), set: (i, v) => {
                if (NONE(v) && !o.need)
                    v = "";
                if (o.upper)
                    v = v.toUpperCase();
                if (v.length > len - 1)
                    throw new binary_1.CMError(`${name} is longer than ${len - 1} letters`);
                if (/[^\x20-\x7e\u00a0-\u00ff\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u2013\u2014\u2018-\u201e\u2020-\u2022\u2026\u2030\u2039\u203a\u20ac\u2122]/.test(v))
                    throw new binary_1.CMError(`${name}: only letters of the Western alphabet fit (the game's text is 8-bit)`);
                (0, text_1.encodeText)(v, len).copy(this.buf(), i * this.size + off);
            } };
    }
    int(name, off, type, lo, hi, help) {
        const at = (i) => i * this.size + off;
        return { name, help, allowed: `${lo} to ${hi}`, get: i => { const b = this.buf(); return type === "u8" ? b[at(i)] : type === "i8" ? b.readInt8(at(i)) : type === "i16" ? b.readInt16LE(at(i)) : b.readInt32LE(at(i)); },
            set: (i, v) => { const n = whole(v, name, lo, hi), b = this.buf(); if (type === "u8")
                b[at(i)] = n;
            else if (type === "i8")
                b.writeInt8(n, at(i));
            else if (type === "i16")
                b.writeInt16LE(n, at(i));
            else
                b.writeInt32LE(n, at(i)); } };
    }
    num(name, off, lo, hi, help) { return { name, help, allowed: `${lo} to ${hi}`, get: i => dbl(this.buf(), i * this.size + off), set: (i, v) => { this.buf().writeDoubleLE(real(v, name, lo, hi), i * this.size + off); } }; }
    /** a cell that names a row of another table. none: the number that stands for "nothing"; undefined = the cell cannot be emptied */
    link(name, off, of, help, allowed, none) {
        return { name, help, allowed: allowed + (none === undefined ? "" : ", - for none"), get: i => of().label(this.buf().readInt32LE(i * this.size + off)), set: (i, v) => {
                if (NONE(v)) {
                    if (none === undefined)
                        throw new binary_1.CMError(`${name} cannot be empty`);
                    this.buf().writeInt32LE(none, i * this.size + off);
                    return;
                }
                this.buf().writeInt32LE(of().find(v), i * this.size + off);
            } };
    }
    flag(name, off, help) { return { name, help, allowed: "yes or no", get: i => (this.buf()[i * this.size + off] ? "yes" : "no"), set: (i, v) => { this.buf()[i * this.size + off] = yes(v, name); } }; }
    info(name, get, help) { return { name, get, help, allowed: "only to read: a change here does nothing" }; }
    columns() {
        const db = this.db, NAT = "a nation of the database", CITY = "a city, as \"Name, Nation\"";
        switch (this.kind) {
            case "referees": {
                const nm = (name, kind, off) => ({ name, help: kind === "first" ? "First name" : "Second name", allowed: "up to 50 letters", get: i => { const t = db.nameText(kind, this.buf().readInt32LE(i * 43 + off)); return t === "?" ? "" : t; }, set: (i, v) => {
                        if (v.length > 50)
                            throw new binary_1.CMError(`${name} is longer than 50 letters`);
                        if (NONE(v))
                            throw new binary_1.CMError(`${name} cannot be empty`);
                        this.buf().writeInt32LE(db.getName(kind, v, this.buf().readInt32LE(i * 43 + 22)), i * 43 + off);
                    } });
                return [this.link("nation", 22, () => this.nations(), "Nation of the referee", NAT), nm("first_name", "first", 4), nm("second_name", "second", 8),
                    { name: "dob", help: "Date of birth", allowed: "DD/MM/YYYY", get: i => (0, dates_1.dateGet)(this.buf(), i * 43 + 12), set: (i, v) => { const d = (0, dates_1.parseDate)(v), y = Number(d.slice(0, 4)); if (y < 1901 || y > 2100)
                            throw new binary_1.CMError(`dob: the year must be 1901-2100 (is "${v}")`); (0, dates_1.dateSet)(this.buf(), i * 43 + 12, d); } },
                    this.link("city", 26, () => this.cities(), "City where he lives", CITY, -2),
                    this.int("ca", 30, "i16", 0, 200, "Current ability"), this.int("pa", 32, "i16", 0, 200, "Potential ability"), this.int("reputation", 34, "i16", 0, 200, "Reputation"),
                    ...extras_1.OF_ATTR.map(([k, off]) => this.int(k, off, "u8", 0, 20, REF_HELP[k]))];
            }
            case "cities": {
                const w = new Map((0, extras_1.edWeatherRegions)(this.dir).map(x => [x.id, x.name]));
                return [this.text("name", 4, 26, "Name of the city", { need: true }), this.link("nation", 31, () => this.nations(), "Nation of the city", NAT), this.num("latitude", 35, -90, 90, "Latitude, south is negative"), this.num("longitude", 43, -180, 180, "Longitude, west is negative"),
                    this.int("attraction", 51, "u8", 0, 20, "How much people want a job there"), this.int("weather", 52, "i32", -2, 9999, "Weather region: a number of weather.cfg, -2 for none"), this.info("weather_name", i => w.get(this.buf().readInt32LE(i * 56 + 52)) ?? "", "Name of the weather region")];
            }
            case "stadiums": {
                let users = null;
                const of = (i) => { if (!users) {
                    users = new Map();
                    for (let c = 0; c < db.nDom; c++) {
                        const s = db.cbuf.readInt32LE(c * S.CLUB_SIZE + 105);
                        if (s >= 0) {
                            const l = users.get(s);
                            if (l)
                                l.push(db.clubNames[c]);
                            else
                                users.set(s, [db.clubNames[c]]);
                        }
                    }
                } return users.get(i) ?? []; };
                return [this.text("name", 4, 51, "Name of the stadium", { need: true }), this.link("city", 56, () => this.cities(), "City of the stadium", CITY), this.int("capacity", 60, "i32", 0, 500000, "Places"), this.int("seating", 64, "i32", 0, 500000, "Seats, not more than the capacity"), this.int("expansion", 68, "i32", 0, 500000, "The most places that it can grow to, 0 when it cannot"),
                    this.link("nearby_stadium", 72, () => this.stadiums(), "A stadium close by: two clubs whose stadiums name each other do not play at home on the same day", "a stadium, as \"Name, City\"", -2), this.flag("roof", 76, "The roof closes"), this.flag("heating", 77, "Under-soil heating"), this.info("clubs", i => of(i).join(", "), "Clubs that play there")];
            }
            case "club_competitions":
            case "nation_competitions": {
                const club = this.kind === "club_competitions", counts = club ? (0, rules_1.divisionCounts)(db) : null;
                return [this.text("name", 4, 51, "Long name. The game looks many competitions up by it: those names change only inside the program", { need: true }), this.text("short_name", 56, 26, "Short name"), this.text("three_letter_name", 83, 4, "Three letters", { upper: true }),
                    this.link("nation", 93, () => this.nations(), "Nation, empty for a competition of many nations", NAT, -2), this.link("continent", 89, () => this.continents(), "Continent, empty for the whole world", "a continent of the database", -2), this.int("reputation", 105, "i16", 0, 20, "Reputation"),
                    ...(club ? [this.info("clubs", i => counts.get(i) ?? 0, "Clubs in this division now"), this.info("clubs_needed", i => (0, rules_1.minClubs)((0, text_1.decodeText)(this.buf(), i * S.COMP_SIZE + 4, 51)) || "", "Clubs that the game needs in this division")] : [])];
            }
            case "nations": {
                return [this.text("name", 4, 51, "Name. The game looks nations up by it: it changes only inside the program (Rename Nation)", { need: true }), this.text("short_name", 56, 26, "Short name"), this.text("three_letter_name", 83, 4, "Three letters", { upper: true }), this.text("nationality", 87, 26, "Nationality"),
                    this.link("continent", 113, () => this.continents(), "Continent", "a continent of the database"), this.int("reputation", 142, "i16", 0, 10000, "Reputation"), this.int("league_standard", 133, "u8", 0, 20, "Standard of the league"), this.int("importance", 132, "i8", 0, 4, "Importance in the game: 1 the greatest, 4 the smallest"),
                    this.int("region", 118, "i8", 0, 14, "Region (work permits; 14 = UK and Ireland)"), this.int("sub_region", 117, "i8", 0, 24, "Area (friendly games, tours, scouts)"), this.int("development", 126, "i8", 0, 3, "1 developed, 2 developing, 3 poor (values and wages)"), this.int("eu", 127, "i8", 0, 2, "2 member of the European Union, 1 not, 0 not set"),
                    this.link("capital", 122, () => this.cities(), "Capital city", CITY, -2), this.link("stadium", 128, () => this.stadiums(), "National stadium", "a stadium, as \"Name, City\"", -2), ...[1, 2, 3].map(k => this.int(`language_${k}`, 118 + k, "i8", 0, 127, "Language: a number, the game uses 0-64")),
                    this.num("fifa_points", 168, 0, 100000, "FIFA ranking points"), ...[1, 2, 3, 4, 5, 6].map(k => this.num(`uefa_${k}`, 216 + 8 * k, 0, 1000, "UEFA coefficient, oldest first")), ...[1, 2, 3].map(k => this.link(`rival_${k}`, 268 + 4 * k, () => this.nations(), "Rival nation", NAT, -2)),
                    this.info("clubs", i => this.buf().readInt16LE(i * this.size + S.N_CLUBS), "Clubs of the nation"), this.info("staff", i => this.buf().readInt32LE(i * this.size + S.N_STAFF), "People of the nation")];
            }
        }
    }
    row(i) { const r = { [ID[this.kind]]: i }; for (const c of this.cols)
        r[c.name] = c.get(i); return r; }
    title(i) { return this.kind === "referees" ? `${this.val("first_name", i)} ${this.val("second_name", i)}`.trim() : String(this.val("name", i)); }
    val(col, i) { return String(this.cols.find(c => c.name === col).get(i)); }
    /** what a row is called, to find it in another database */
    key(i) { return keyOf(this.kind, c => (this.cols.some(x => x.name === c) ? this.val(c, i) : "")); }
    /** a new row at the end, with the values that a record of the game has when nothing is said */
    add() {
        const b = this.buf(), i = this.count(), r = Buffer.alloc(this.size);
        r.writeInt32LE(i, 0);
        if (this.kind === "referees") {
            r.writeInt32LE(-1, 4);
            r.writeInt32LE(-1, 8);
            r.writeInt32LE(-1, 22);
            r.writeInt32LE(-2, 26);
            r.writeInt16LE(100, 30);
            r.writeInt16LE(120, 32);
            r.writeInt16LE(100, 34);
            r.fill(10, 36);
        }
        else if (this.kind === "cities") {
            r[30] = 0xff;
            r.writeInt32LE(-1, 31);
            r[51] = 10;
            r.writeInt32LE(-2, 52);
        }
        else if (this.kind === "stadiums") {
            r.writeInt32LE(-1, 56);
            r.writeInt32LE(10000, 60);
            r.writeInt32LE(10000, 64);
            r.writeInt32LE(-2, 72);
        }
        this.files.set(FILE[this.kind], Buffer.concat([b, r]));
        return i;
    }
}
exports.World = World;
const REF_HELP = { allowing_flow: "Lets the game flow", discipline: "Discipline: how fast he shows cards", important_matches: "Important Matches", pressure: "Pressure", refereeing: "Refereeing", running_line: "Running The Line", time_keeping: "Timekeeping" };
function keyOf(kind, get) {
    const n = (c) => (0, binary_1.norm)(get(c).replace(/\s*\(#\d+\)\s*$/, ""));
    if (kind === "referees") {
        let d = get("dob");
        try {
            d = d ? (0, dates_1.parseDate)(d) : "";
        }
        catch { /* the check of the row says it */ }
        return [n("first_name"), n("second_name"), n("nation"), d].join("|");
    }
    if (kind === "cities")
        return n("name") + "|" + n("nation");
    if (kind === "stadiums")
        return n("name") + "|" + n("city");
    return n("name");
}
/** kinds whose rows can be added by the import; nations and competitions need more than their own row (New Nations, New Competition) */
const CAN_ADD = new Set(["referees", "cities", "stadiums"]);
const NEEDS = { referees: ["first_name", "second_name", "nation"], cities: ["name", "nation"], stadiums: ["name", "city"] };
async function exportWorld(dir, kind, file, o = {}) {
    if (!exports.WORLD_KINDS.includes(kind))
        throw new binary_1.CMError(`unknown kind "${kind}"`);
    if (!/\.(xlsx|csv)$/i.test(file))
        throw new binary_1.CMError("the file must end with .xlsx or .csv");
    (0, progress_1.progress)("load", 0, 0, true);
    const w = new World(dir, kind), n = w.count(), want = o.ids ? new Set(o.ids) : null, nat = o.nation ? (0, binary_1.norm)(o.nation) : "", rows = [];
    const at = w.cols.find(c => c.name === (kind === "nations" ? "name" : "nation"));
    for (let i = 0; i < n; i++) {
        if (i % 200 === 0)
            (0, progress_1.progress)("collect", i, n);
        if (want && !want.has(i))
            continue;
        if (nat && !(at ? (0, binary_1.norm)(String(at.get(i))) === nat : (0, binary_1.norm)(String(w.val("city", i))).endsWith(", " + nat)))
            continue;
        rows.push(w.row(i));
    }
    (0, progress_1.progress)("write", 0, rows.length, true);
    const help = [{ column: ID[kind], meaning: "Number of the record. Leave it as it is; empty for a new one" + (CAN_ADD.has(kind) ? "" : " (this kind of record is added inside the program)"), allowed: "a number of this list" }, ...w.cols.map(c => ({ column: c.name, meaning: c.help, allowed: c.allowed }))];
    await (0, tableio_1.writeTable)(file, [ID[kind], ...w.cols.map(c => c.name)], rows, o.delimiter ?? ";", "Data", { sheets: [{ name: "Notes", cols: ["column", "meaning", "allowed"], rows: help }], onProgress: (d, t) => (0, progress_1.progress)("write", d, t) });
    (0, progress_1.progress)("write", rows.length, rows.length, true);
    return { rows: rows.length, file };
}
const SHOW = 200, same = (a, b) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-9 : String(a) === String(b));
/** apply = false: only the report. Both ways do the same work on copies in memory; only apply = true saves it. */
async function importWorld(dir, kind, file, o = {}, apply = false) {
    if (!exports.WORLD_KINDS.includes(kind))
        throw new binary_1.CMError(`unknown kind "${kind}"`);
    const j = (0, database_1.readJournal)(dir);
    if (j)
        throw new binary_1.CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`);
    (0, progress_1.progress)("read", 0, 0, true);
    const t = await (0, tableio_1.readTable)(file, n => (0, progress_1.progress)("read", n, 0)), w = new World(dir, kind), idc = ID[kind], total = t.rows.length, first = w.count();
    // the header names of people's files stand for other columns there (tableio): the old names are taken back
    const alias = { nation1: "nation", club_id: "", three: "three_letter_name", standard: "league_standard", timekeeping: "time_keeping", unknown_38: "important_matches", unknown_39: "pressure", unknown_42: "time_keeping", current_ability: "ca", potential_ability: "pa", date_of_birth: "dob", first: "first_name", second: "second_name", ...(kind === "referees" ? { referee_id: idc, id: idc, current_rep: "reputation" } : { id: idc, long_name: "name", home_rep: "reputation", current_rep: "reputation" }) };
    const names = new Set([idc, ...w.cols.map(c => c.name)]), map = new Map();
    for (const c of t.cols) {
        const k = names.has(c) ? c : alias[c] ?? "";
        if (k && names.has(k) && ![...map.values()].includes(k))
            map.set(c, k);
    }
    const rep = { ok: false, applied: false, kind, rowsRead: total, rowsToChange: 0, rowsToCreate: 0, fieldsToChange: 0, errors: [], notes: [], ignoredColumns: t.cols.filter(c => c && !map.has(c)), backup: "", changes: [], creates: [] };
    if (!total)
        throw new binary_1.CMError("there are no data rows in the file");
    const cells = (r) => { const out = {}; for (const [c, k] of map)
        out[k] = String(r[c] ?? "").trim(); return out; };
    const has = new Set(map.values()), keyCols = kind === "referees" ? ["first_name", "second_name"] : ["name"];
    if (!has.has(idc) && !keyCols.every(c => has.has(c)))
        throw new binary_1.CMError(`the file has no column ${idc} and no ${keyCols.join(" / ")}: export this kind first to see the columns (it has: ${t.cols.filter(Boolean).slice(0, 12).join(", ")})`);
    const rows = t.rows.map(cells);
    // whose numbers are these? A file of another database has other names beside its numbers: then a record is found by its name
    let asked = 0, fit = 0;
    const byKey = new Map(), byName = new Map(), nameOf = (i) => (0, binary_1.norm)(w.title(i)), put = (m, k, i) => { const l = m.get(k); if (l)
        l.push(i);
    else
        m.set(k, [i]); };
    for (let i = 0; i < first; i++) {
        put(byKey, w.key(i), i);
        put(byName, nameOf(i), i);
    }
    const rowName = (r) => (0, binary_1.norm)(kind === "referees" ? `${r.first_name ?? ""} ${r.second_name ?? ""}`.trim() : r.name ?? ""), rowId = (r) => (/^\d+$/.test(r[idc] ?? "") ? Number(r[idc]) : -1);
    for (const r of rows) {
        const id = rowId(r), n = rowName(r);
        if (id < 0 || !n)
            continue;
        asked++;
        if (id < first && nameOf(id) === n)
            fit++;
    }
    const other = asked >= 5 && fit < asked * 0.6;
    if (other)
        rep.notes.push(`The numbers of the file belong to another database (${fit} of ${asked} fit), so the records are found by their names.`);
    // referees of another database: a city that is not here is left empty, and a row that cannot be used is left out and told, it does not stop the others
    const easy = other && kind === "referees", out = [];
    let cellsLeft = 0;
    const taken = new Map();
    let missing = 0;
    const lost = [], created = [];
    const order = w.cols.filter(c => c.set && has.has(c.name));
    for (let k = 0; k < total; k++) {
        if (k % 100 === 0)
            (0, progress_1.progress)("check", k, total);
        const r = rows[k], line = k + 2, bad = (e) => { (easy ? out : rep.errors).push(`row ${line}: ${e?.message ?? e}`); }, id = other ? -1 : rowId(r), name = rowName(r);
        let i = -1;
        if (!other && (r[idc] ?? "") !== "" && id < 0) {
            bad(`${idc} must be a number (is "${r[idc]}")`);
            continue;
        }
        if (id >= first) {
            bad(`${idc} ${id} is not in the database (it has ${first}): leave the cell empty for a new record`);
            continue;
        }
        if (id >= 0)
            i = id;
        else if (name) {
            const l = byKey.get(keyOf(kind, c => r[c] ?? "")) ?? byName.get(name) ?? [];
            if (l.length === 1)
                i = l[0];
            else if (l.length > 1) {
                const free = l.find(x => !taken.has(x));
                if (byKey.get(keyOf(kind, c => r[c] ?? "")) && free !== undefined)
                    i = free;
                else {
                    bad(`"${kind === "referees" ? `${r.first_name} ${r.second_name}` : r.name}" is there ${l.length} times: write its ${idc} (${l.slice(0, 5).join(", ")})`);
                    continue;
                }
            }
            // the name is there, but it is somebody else: a referee of the same name with another nation or birth is a new one
            if (i >= 0 && l.length === 1 && !byKey.has(keyOf(kind, c => r[c] ?? "")) && CAN_ADD.has(kind) && differs(w, kind, i, r))
                i = -1;
        }
        else {
            bad(`the row has no ${idc} and no name`);
            continue;
        }
        let fresh = false;
        if (i < 0) {
            if (!CAN_ADD.has(kind) || !o.add) {
                missing++;
                if (lost.length < 8)
                    lost.push(kind === "referees" ? `${r.first_name} ${r.second_name}` : r.name);
                continue;
            }
            const need = NEEDS[kind].filter(c => !r[c] || r[c] === "-");
            if (need.length) {
                bad(`a new record needs ${need.join(", ")}`);
                continue;
            }
            if (easy)
                try {
                    w.nations().find(r.nation);
                }
                catch (e) {
                    bad(e);
                    continue;
                }
            i = w.add();
            fresh = true;
            created.push(i);
        }
        else if (taken.has(i)) {
            bad(`it is the same record as row ${taken.get(i)}`);
            continue;
        }
        taken.set(i, line);
        const title = fresh ? "" : w.title(i), fields = [];
        let wrong = false;
        for (const c of order) {
            const v = r[c.name];
            if (v === undefined || v === "")
                continue;
            const old = c.get(i);
            if (!fresh && (String(old).trim() === v || (NONE(v) && old === "") || (typeof old === "number" && v !== "" && Number(v.replace(",", ".")) === old)))
                continue;
            if (c.name === "dob" && old && (0, tableio_1.dmy)(String(old)) === v)
                continue;
            try {
                if (c.name === "name" && (kind === "club_competitions" || kind === "nation_competitions" || kind === "nations")) {
                    const p = (0, rules_1.renameProblem)(kind === "nations" ? "nation" : "comp", String(old), v);
                    if (p)
                        throw new binary_1.CMError(p);
                }
                c.set(i, v);
                const now = c.get(i);
                if (!same(old, now))
                    fields.push({ name: c.name, old: c.name === "dob" ? (0, tableio_1.dmy)(String(old)) : old, new: c.name === "dob" ? (0, tableio_1.dmy)(String(now)) : now });
            }
            catch (e) {
                if (easy) {
                    cellsLeft++;
                    continue;
                }
                bad(e);
                wrong = true;
            }
        }
        if (fresh && kind === "stadiums" && !r.seating && r.capacity)
            try {
                w.buf().writeInt32LE(w.buf().readInt32LE(i * 78 + 60), i * 78 + 64);
            }
            catch { /* the capacity was wrong: said above */ }
        if (fresh && kind === "referees" && r.ca && !r.pa)
            w.buf().writeInt16LE(Math.max(w.buf().readInt16LE(i * 43 + 30), w.buf().readInt16LE(i * 43 + 32)), i * 43 + 32);
        if (wrong)
            continue;
        for (const p of rowProblems(w, kind, i, fresh, new Set(fields.map(f => f.name))))
            bad(p);
        if (fresh) {
            rep.rowsToCreate++;
            if (rep.creates.length < SHOW)
                rep.creates.push({ row: line, title: w.title(i) });
        }
        else if (fields.length) {
            rep.rowsToChange++;
            rep.fieldsToChange += fields.length;
            if (rep.changes.length < SHOW)
                rep.changes.push({ row: line, id: i, title, fields });
        }
    }
    (0, progress_1.progress)("check", total, total, true);
    if (cellsLeft)
        rep.notes.push(`${cellsLeft} cells were left out: the city is not in the database, or the value does not fit.`);
    if (out.length)
        rep.notes.push(`${out.length} rows were left out: ${out.slice(0, 8).join("; ")}${out.length > 8 ? "..." : ""}`);
    if (missing)
        rep.notes.push(CAN_ADD.has(kind) ? `${missing} records of the file are not in the database and were left out: ${lost.join(", ")}${missing > lost.length ? "..." : ""}` : `${missing} rows are not in the database and were left out (new ones are added inside the program): ${lost.join(", ")}${missing > lost.length ? "..." : ""}`);
    // two records with one name: the game finds nations and competitions by name
    if (kind === "nations" || kind === "club_competitions" || kind === "nation_competitions") {
        const seen = new Map(), all = [w.buf(), ...(kind === "nations" ? [] : [w.load(kind === "club_competitions" ? "nation_comp.dat" : "club_comp.dat")])];
        all.forEach((b, f) => { for (let i = 0; i < Math.floor(b.length / w.size); i++) {
            const n = (0, binary_1.norm)((0, text_1.decodeText)(b, i * w.size + 4, 51)), at = f * 1e6 + i;
            if (!n)
                continue;
            if (seen.has(n)) {
                const line = taken.get(f ? seen.get(n) : i) ?? taken.get(seen.get(n));
                if (line && rep.rowsToChange)
                    rep.errors.push(`row ${line}: another ${kind === "nations" ? "nation" : "competition"} is already called "${(0, text_1.decodeText)(b, i * w.size + 4, 51)}"`);
            }
            else
                seen.set(n, at);
        } });
    }
    if (rep.errors.length > 500) {
        const more = rep.errors.length - 500;
        rep.errors = rep.errors.slice(0, 500);
        rep.errors.push(`... and ${more} more errors`);
    }
    if (rep.rowsToChange > SHOW)
        rep.notes.push(`Only the first ${SHOW} changed rows are listed.`);
    if (tableio_1.lastCsvEncoding !== "utf-8" && !/\.xlsx$/i.test(file))
        rep.notes.push(`The CSV file is not UTF-8; it was read as ${tableio_1.lastCsvEncoding.toUpperCase()}.`);
    rep.ok = rep.errors.length === 0;
    if (!apply || !rep.ok || !(rep.rowsToChange || rep.rowsToCreate))
        return rep;
    const f = FILE[kind], b = w.buf(), db = w.db;
    (0, progress_1.progress)("apply", 0, 0, true);
    if (kind === "nations")
        db.dirty.add(f);
    else
        db.extra.set(f, b);
    if (created.length) {
        const t2 = db.tables.find(x => x.name.toLowerCase() === (TABLE_OF[kind] ?? "").toLowerCase());
        if (!t2)
            throw new binary_1.CMError(`index.dat has no table ${f}`);
        db.setIndex(t2.tid, w.count());
    }
    rep.backup = db.save() ?? "";
    (0, progress_1.progress)("verify", 0, 0, true);
    if (!fs.readFileSync(path.join(dir, f)).equals(b) || new database_1.Database(dir).problems.length)
        throw new binary_1.CMError(`verification failed for ${f} - restore the backup ${rep.backup}!`);
    rep.applied = true;
    return rep;
}
/** a row of the file that has the name of record i, but another nation, city or date of birth */
function differs(w, kind, i, r) {
    const n = (v) => (0, binary_1.norm)(v.replace(/\s*\(#\d+\)\s*$/, ""));
    if (kind === "referees") {
        let d = r.dob ?? "";
        try {
            d = d ? (0, dates_1.parseDate)(d) : "";
        }
        catch {
            d = "";
        }
        const mine = w.val("dob", i);
        return (!!r.nation && n(r.nation) !== n(w.val("nation", i))) || (!!d && !!mine && d !== mine);
    }
    const c = kind === "cities" ? "nation" : "city";
    return !!r[c] && n(r[c]) !== n(w.val(c, i));
}
function rowProblems(w, kind, i, fresh, ch) {
    if (!fresh && !ch.size)
        return [];
    const b = w.buf(), o = i * w.size, out = [];
    if (kind === "stadiums") {
        if (b.readInt32LE(o + 64) > b.readInt32LE(o + 60))
            out.push(`the seating (${b.readInt32LE(o + 64)}) cannot be more than the capacity (${b.readInt32LE(o + 60)})`);
        if (b.readInt32LE(o + 72) === i)
            out.push("the nearby stadium cannot be the stadium itself");
    }
    if (kind === "nations")
        for (let k = 0; k < 3; k++)
            if (b.readInt32LE(o + 272 + 4 * k) === i)
                out.push("a nation cannot be its own rival");
    if (kind === "referees" && (fresh || ch.has("ca") || ch.has("pa")) && b.readInt16LE(o + 32) < b.readInt16LE(o + 30) && b.readInt16LE(o + 32) > 0)
        out.push(`the potential ability (${b.readInt16LE(o + 32)}) cannot be less than the current ability (${b.readInt16LE(o + 30)})`);
    if (kind !== "referees" && !(0, text_1.decodeText)(b, o + 4, kind === "cities" ? 26 : 51).trim())
        out.push("the name cannot be empty");
    return out;
}
