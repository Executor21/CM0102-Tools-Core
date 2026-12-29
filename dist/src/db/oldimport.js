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
exports.importOldPeople = importOldPeople;
exports.dropOldImport = dropOldImport;
exports.importOldClubs = importOldClubs;
// People of another game or database (CM3 98/99, CM 99/00, CM 00/01, an older 3.9.68 ...) into the open one, from the Excel or CSV file that `exportTable` wrote.
// The attributes, ability and reputation have the same scale in all four games, so they go in as they are. What differs between two databases is the rest:
// every number (person, club, nation), clubs that are not here, people who changed role, and more people than a club has places for. None of that stops the import.
const binary_1 = require("./binary");
const database_1 = require("./database");
const dates_1 = require("./dates");
const importer_1 = require("./importer");
const api_1 = require("./api");
const tableio_1 = require("./tableio");
const progress_1 = require("./progress");
const S = __importStar(require("./schema"));
const LIST = 300;
const int = (v) => { const t = String(v ?? "").trim(); return /^[+-]?\d+(\.0+)?$/.test(t) ? parseInt(t, 10) : NaN; };
const iso = (v) => { try {
    return (0, dates_1.parseDate)(v ?? "") || "";
}
catch {
    return "";
} };
const names = (r) => [...new Set([(0, binary_1.norm)(`${r.first_name ?? ""} ${r.second_name ?? ""}`), (0, binary_1.norm)(r.common_name ?? "")])].filter(Boolean);
const shift = (d, years) => { const y = parseInt(d.slice(0, 4), 10) + years, md = d.slice(5); return `${y}-${md === "02-29" && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? "02-28" : md}`; };
/** In the databases of the game 0 means "not known", and the game makes up a value: such a 0 does not replace what is known here. In these fields it is a real number. */
const ZERO = new Set(["caps", "goals", "squad_number"]);
/** the job of somebody who has no player data: a player-manager is a manager, a player with coach data a coach */
const STAFF_JOB = { 11: 8, 12: 5, 13: 6, 14: 7, 15: 8 };
async function importOldPeople(dir, kind, file, opt, apply) {
    if (opt.mode !== "missing" && opt.mode !== "merge")
        throw new binary_1.CMError(`unknown mode ${opt.mode}`);
    const years = opt.contractYears ?? 0;
    if (!Number.isInteger(years) || Math.abs(years) > 100)
        throw new binary_1.CMError("the years must be a whole number from -100 to 100");
    const sig = JSON.stringify([(0, api_1.importSignature)(dir, kind, file, opt)]);
    if (!apply || last?.sig !== sig) {
        last = null;
        last = { sig, ...await plan(dir, kind, file, opt, years) };
    }
    const { db, p, rep } = last;
    if (!apply) {
        if (!rep.ok)
            last = null;
        return rep;
    }
    last = null;
    if (!rep.ok || (!rep.rowsToChange && !rep.rowsToCreate)) {
        if (rep.ok)
            rep.notes.push("Nothing to do: the file matches the database.");
        return rep;
    }
    (0, api_1.applyAndVerify)(dir, kind, db, p, rep);
    return rep;
}
let last = null;
function dropOldImport() { last = null; }
async function plan(dir, kind, file, opt, years) {
    {
        const j = (0, database_1.readJournal)(dir);
        if (j)
            throw new binary_1.CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`);
    }
    (0, progress_1.progress)("read", 0, 0, true);
    const { cols, rows: raw } = await (0, tableio_1.readTable)(file, n => (0, progress_1.progress)("read", n, 0));
    if (!raw.length)
        throw new binary_1.CMError("there are no data rows in the file");
    const known = new Set(kind === "players" ? S.PLAYER_COLS : S.NONPLAYER_COLS);
    if (!cols.includes("first_name") && !cols.includes("common_name"))
        throw new binary_1.CMError("the file has no names of people: export players or non-players");
    if (kind === "players" ? !cols.includes("acceleration") : !cols.includes("coaching"))
        throw new binary_1.CMError(kind === "players" ? "this is not a file of players" : "this is not a file of non-players");
    const db = new database_1.Database(dir);
    if (db.problems.length)
        throw new binary_1.CMError("the database is damaged: " + db.problems.join("; "));
    // everybody who is here, by name
    const byName = new Map(), dobOf = (s) => (0, dates_1.dateGet)(db.sbuf, db.so(s) + S.S_DOB) || "", nationOf = (s) => db.sbuf.readInt32LE(db.so(s) + S.S_NATION1);
    for (let s = 0; s < db.nStaff; s++) {
        const o = db.so(s), t = (k, off) => db.nameText(k, db.sbuf.readInt32LE(o + off));
        for (const k of new Set([(0, binary_1.norm)(`${t("first", S.S_FIRST)} ${t("second", S.S_SECOND)}`), (0, binary_1.norm)(t("common", S.S_COMMON))]))
            if (k) {
                const a = byName.get(k);
                if (a)
                    a.push(s);
                else
                    byName.set(k, [s]);
            }
    }
    const mine = (s) => kind === "players" ? db.po(s) >= 0 : db.hasNp(s);
    const unknown = new Map(), clubs = new Map(), nations = new Map();
    const club = (name, nation, row) => {
        if (!name || ["-", "(none)", "none", "free agent"].includes(name.toLowerCase()))
            return -1;
        const key = (0, binary_1.norm)(name), use = opt.aliases?.[`club|${key}`] ?? name;
        if (use === "-")
            return -1; // "No club" was chosen for this name
        const ck = `${key}|${nation}`;
        let v = clubs.get(ck);
        if (v === undefined) {
            const same = db.clubsNamed(use);
            if (same.length > 1) {
                const real = same.filter(c => (0, importer_1.clubNation)(db, c) >= 0), own = real.filter(c => (0, importer_1.clubNation)(db, c) === nation);
                v = real.length === 1 ? real[0] : own.length === 1 ? own[0] : -1;
            } // several clubs with this name: the one with a nation, or the one of the person's nation
            else
                v = (0, importer_1.findByName)(db.clubId, use, false) ?? -1;
            if (v >= 0 && !((0, importer_1.clubNation)(db, v) >= 0))
                v = -1; // an old club that is kept only for the histories: it does not play
            clubs.set(ck, v);
        }
        if (v < 0) {
            const u = unknown.get(`club|${key}`) ?? { label: "club", value: name, rows: [] };
            u.rows.push(row);
            unknown.set(`club|${key}`, u);
        }
        return v;
    };
    const nation = (name) => { if (!name)
        return -1; let v = nations.get(name); if (v === undefined) {
        v = (0, importer_1.findByName)(db.nationId, name, false) ?? -1;
        nations.set(name, v);
    } return v; };
    const fields = new Map([...S.STAFF_FIELDS, ...(kind === "players" ? S.PLAYER_FIELDS : S.NONPLAYER_FIELDS)].map(f => [f.name, f]));
    const rows = [], rowNo = [], attach = [], used = new Set(), twice = new Set();
    let here = 0, otherRole = 0, noClub = 0, similarCount = 0, repeated = 0;
    const similar = [], skipped = [];
    // two people can share a common name and a date of birth: whoever has the same first and second name goes first
    const full = (r) => r.first_name && r.second_name ? (0, binary_1.norm)(`${r.first_name} ${r.second_name}`) : "", kept = new Map();
    raw.forEach((r, i) => { const f = full(r), d = f ? iso(r.dob) : ""; if (d)
        for (const s of byName.get(f) ?? [])
            if (dobOf(s) === d && !kept.has(s))
                kept.set(s, i); });
    raw.forEach((src, i) => {
        const n = i + 2, r = { ...src };
        if (i % 5000 === 0)
            (0, progress_1.progress)("plan", i, raw.length);
        const dob = iso(r.dob), who = names(r), label = (r.common_name || `${r.first_name ?? ""} ${r.second_name ?? ""}`).trim();
        if (!who.length) {
            skipped.push(`row ${n}: no name`);
            return;
        }
        const nat = nation(r.nation1 ?? ""), nat2 = nation(r.nation2 ?? "");
        // who is it here?
        const all = [...new Set(who.flatMap(k => byName.get(k) ?? []))], fits = (s) => nat < 0 || nationOf(s) < 0 || nationOf(s) === nat;
        const same = all.filter(s => dobOf(s) === dob && (dob || fits(s)) && !used.has(s) && (kept.get(s) ?? i) === i), own = same.filter(mine), pick = own.find(fits) ?? own[0];
        let sid = -1;
        if (pick !== undefined) {
            sid = pick;
            here++;
            if (opt.mode === "missing") {
                used.add(sid);
                return;
            }
        }
        else if (same.length) { // here with the other role
            otherRole++;
            if (opt.mode === "missing") {
                used.add(same[0]);
                return;
            }
            sid = same[0];
            if (kind === "players")
                attach.push(sid);
        }
        else {
            const key = `${who[0]}|${dob}|${nat}`;
            if (twice.has(key)) {
                repeated++;
                return;
            }
            twice.add(key);
            if (!opt.addSimilar) {
                const y = dob ? parseInt(dob, 10) : int(r.year_of_birth) || 0;
                const like = all.find(s => { if (!fits(s))
                    return false; const d = dobOf(s), z = d ? parseInt(d, 10) : db.sbuf.readInt16LE(db.so(s) + S.S_YOB); return y < 1900 || z < 1900 || Math.abs(y - z) <= 1; });
                if (like !== undefined) {
                    similarCount++;
                    if (similar.length < LIST)
                        similar.push({ row: n, name: label, dob, here: dobOf(like), id: like });
                    return;
                }
            }
        }
        if (sid >= 0)
            used.add(sid);
        r.staff_id = sid >= 0 ? String(sid) : "";
        if (sid >= 0)
            for (const k of S.READONLY_STAFF)
                r[k] = ""; // he keeps the name he has here: the awards know him by it
        // club, job, nation
        const c = club((r.club ?? "").trim(), nat, n), job = int(r.club_job), named = !!(r.club ?? "").trim() && int(r.club_id) !== -1;
        let j = kind === "players" ? (job >= 11 && job <= 15 ? job : S.JOB_PLAYER) : job;
        if (kind === "nonplayers" && STAFF_JOB[j] && (sid < 0 || db.po(sid) < 0))
            j = STAFF_JOB[j];
        if (c >= 0 && j >= 1 && j <= 17) {
            r.club_id = String(c);
            r.club_job = String(j);
        }
        else if (named && sid >= 0) {
            noClub++;
            for (const k of ["club_id", "club_job", "contract_start", "contract_end", "wage", "squad_number"])
                r[k] = "";
        } // his club is not here: he stays where he is
        else {
            if (named)
                noClub++;
            r.club_id = "-1";
            r.club_job = sid >= 0 ? "" : kind === "players" ? String(S.JOB_PLAYER) : "";
        }
        r.club = "";
        r.nation1_id = nat >= 0 ? String(nat) : "";
        r.nation1 = "";
        r.nation2_id = nat2 >= 0 ? String(nat2) : sid >= 0 ? "" : "-2";
        r.nation2 = "";
        if (sid < 0 && nat < 0 && !(c >= 0 && (0, importer_1.clubNation)(db, c) >= 0)) {
            skipped.push(`row ${n}: ${label}: ${src.nation1 ? `the nation "${src.nation1}" is not in the database` : "no nation, and the game needs one"}`);
            return;
        }
        // dates and values that the game does not have
        if (r.dob && !dob)
            r.dob = "";
        const yob = int(r.year_of_birth);
        if (sid >= 0 || dob || !(yob >= 1920 && yob <= 2020))
            r.year_of_birth = "";
        for (const k of ["contract_start", "contract_end"])
            if (r[k]) {
                const d = iso(r[k]);
                const y = d ? parseInt(d, 10) + years : 0;
                r[k] = d.slice(0, 4) > "1900" && y > 1900 && y < 2100 ? shift(d, years) : "";
            } // 3.9.68 and 98/99 have a few years like 3004
        for (const [k, f] of fields) {
            const v = int(r[k]);
            if ((r[k] ?? "") !== "" && (!(v >= f.lo && v <= f.hi) || (v === 0 && sid >= 0 && !ZERO.has(k))))
                r[k] = "";
        }
        rows.push(r);
        rowNo.push(n);
    });
    (0, importer_1.attachPlayers)(db, attach);
    const p = (0, importer_1.planPeople)(db, kind, rows, { allowCreate: true, matchByName: false, deriveFromValue: false, autoFix: true, skipInvalid: true, otherNumbers: true, noPlace: "free", skipRows: [], defaultDob: kind === "players" ? "1975-01-01" : "1955-01-01" });
    // the rows of the plan are those of the short list: give them the numbers of the file
    const real = (n) => rowNo[n - 2] ?? n;
    for (const x of [...p.changes, ...p.creates, ...p.noPlace ?? []])
        x.row = real(x.row);
    p.skipped = [...skipped, ...p.skipped.map(s => s.replace(/^row (\d+)/, (_m, d) => `row ${real(Number(d))}`))];
    p.unknown = unknown;
    p.duplicates = [];
    const base = (0, api_1.buildReport)(db, kind, p, raw.length);
    for (const u of base.unknown)
        u.suggestions = u.suggestions.filter(x => db.clubsNamed(x).some(c => (0, importer_1.clubNation)(db, c) >= 0)); // an old club without a nation is no answer
    const np = p.noPlace ?? [];
    const rep = { ...base, dupSkipped: repeated, here, otherRole, similar, similarCount, noClub, noPlace: np.slice(0, LIST), noPlaceCount: np.length, ignoredColumns: cols.filter(c => c && !known.has(c)) };
    rep.notes.push(`${raw.length} rows: ${here} people are here already${opt.mode === "merge" ? " and take the values of the file" : " and stay as they are"}, ${rep.rowsToCreate} are added.`);
    if (otherRole)
        rep.notes.push(kind === "players" ? `${otherRole} players of the file are staff here${opt.mode === "merge" ? ": they get player data too" : " and stay as they are"}.` : `${otherRole} staff of the file are players here${opt.mode === "merge" ? ": they get staff data too" : " and stay as they are"}.`);
    if (similarCount)
        rep.notes.push(`${similarCount} people were left out: somebody with the same name and nation is here, with no date of birth or one at most a year apart.`);
    if (noClub)
        rep.notes.push(`${noClub} people: their club is not in this database (${unknown.size} names). New people come without a club, the others stay where they are.`);
    if (np.length)
        rep.notes.push(`${np.length} people found no free place in their club. New people come without a club, the others stay where they are.`);
    return { db, p, rep };
}
/** Clubs of another game or database: cash, attendances, reputation and the other values of clubs that are here. The divisions stay, because the leagues of the game have fixed sizes. */
async function importOldClubs(dir, file, apply) {
    const { cols, rows: raw } = await (0, tableio_1.readTable)(file);
    if (!raw.length)
        throw new binary_1.CMError("there are no data rows in the file");
    if (!cols.includes("long_name") || !cols.includes("attendance"))
        throw new binary_1.CMError("this is not a file of clubs");
    const db = new database_1.Database(dir);
    if (db.problems.length)
        throw new binary_1.CMError("the database is damaged: " + db.problems.join("; "));
    const rows = [], rowNo = [], seen = new Set(), unknown = new Map(), ranges = new Map(S.CLUB_FIELDS.map(f => [f.name, f]));
    raw.forEach((src, i) => {
        const name = (src.long_name ?? "").trim(), nat = (0, importer_1.findByName)(db.nationId, src.nation ?? "", false) ?? -1, same = db.clubsNamed(name).filter(c => c < db.nDom);
        let c = same.length > 1 ? (same.filter(x => (0, importer_1.clubNation)(db, x) === nat).length === 1 ? same.find(x => (0, importer_1.clubNation)(db, x) === nat) : -1) : (0, importer_1.findByName)(db.clubId, name, false) ?? -1;
        if (c >= db.nDom || seen.has(c))
            c = -1;
        if (c < 0) {
            if (name)
                unknown.set(`club|${(0, binary_1.norm)(name)}`, { label: "club", value: name, rows: [i + 2] });
            return;
        }
        seen.add(c);
        const r = { club_id: String(c), long_name: db.clubName(c) };
        for (const [k, f] of ranges) {
            const v = int(src[k]);
            if (v !== 0 && v >= f.lo && v <= f.hi)
                r[k] = String(v);
        } // 0 = not known
        const rep = int(src.reputation);
        if (rep > 0 && rep <= 20)
            r.reputation = String(rep);
        rows.push(r);
        rowNo.push(i + 2);
    });
    const p = (0, importer_1.planClubs)(db, rows);
    for (const e of p.clubEdits)
        e.row = rowNo[e.row - 2] ?? e.row;
    p.unknown = unknown;
    const rep = { ...(0, api_1.buildReport)(db, "clubs", p, raw.length), notHere: raw.length - rows.length };
    rep.notes.push(`${rep.notHere} clubs of the file are not in this database. The divisions of the file were not used: the leagues of the game have fixed sizes.`);
    if (!apply || !rep.ok || !rep.rowsToChange)
        return rep;
    (0, api_1.applyAndVerify)(dir, "clubs", db, p, rep);
    return rep;
}
