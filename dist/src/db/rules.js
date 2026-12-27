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
exports.CONFERENCE_MAX = exports.LEINSTER_CLUBS = void 0;
exports.isCodeName = isCodeName;
exports.isKeyName = isKeyName;
exports.withKeyRename = withKeyRename;
exports.renameProblem = renameProblem;
exports.assertRename = assertRename;
exports.minClubs = minClubs;
exports.cityInLeinster = cityInLeinster;
exports.divisionCounts = divisionCounts;
exports.divisionMoveProblem = divisionMoveProblem;
exports.divisionProblems = divisionProblems;
exports.codeNameProblems = codeNameProblems;
exports.gameRuleProblems = gameRuleProblems;
// What the game (cm0102.exe 3.9.68) does not accept, found in its code with the help of the CM 01/02 Bosman Edition source:
// - at every load set_key_ids (0x601a40) looks up some nations, competitions, clubs, awards, colours and continents by
//   their long name (case ignored); when no record holds any name of a key the game stops with
//   "Unable to find the ... index" (index.cpp 5809). Short names and three-letter codes are not looked up.
// - some league classes take a fixed number of clubs and stop a new game when their division has fewer.
const binary_1 = require("./binary");
const S = __importStar(require("./schema"));
const gamekeys_1 = require("./gamekeys");
const codekeys_1 = require("./codekeys");
const config_1 = require("./config");
const WHAT = { nation: "nation", comp: "competition", award: "award", club: "club", colour: "colour", continent: "continent" };
const low = (s) => String(s ?? "").trim().toLowerCase();
const SETS = Object.fromEntries(Object.entries(gamekeys_1.KEY_NAMES).map(([k, v]) => [k, new Set(v.map(low))]));
const CODE_SETS = {};
for (const [k, names] of codekeys_1.CODE_SLOTS) {
    const st = (CODE_SETS[k] ?? (CODE_SETS[k] = new Set()));
    for (const n of names)
        st.add(low(n));
}
/** the game's code (not its load) finds a record by this long name (the 17 "code" names of Bosman Edition) */
function isCodeName(kind, name) { return CODE_SETS[kind]?.has(low(name)) ?? false; }
/** the game looks this long name up */
function isKeyName(kind, name) { return SETS[kind]?.has(low(name)) ?? false; }
/** the error for a rename the game would not survive, or null */
let ALLOW = null;
/** Builder 1.6: a rename of a name the exe looks up is allowed while a new exe with the new name is made (`orig` = the name the original exe looks for) */
function withKeyRename(orig, fn) { const was = ALLOW; ALLOW = orig; try {
    return fn();
}
finally {
    ALLOW = was;
} }
function renameProblem(kind, oldName, newName) {
    if (low(oldName) === low(newName))
        return null;
    if (ALLOW === null && isKeyName(kind, oldName))
        return `"${String(oldName).trim()}" is a ${WHAT[kind]} name the game looks for at every start - renaming it stops the game ("Unable to find the ... index")`;
    if (isCodeName(kind, oldName))
        return `"${String(oldName).trim()}" is a ${WHAT[kind]} name that the game's code finds the record by - renaming it can make that code fail (Bosman Edition schema: needed_names "code")`;
    if (isCodeName(kind, newName))
        return `"${String(newName).trim()}" is a name that the game's code finds one of its own ${WHAT[kind]}s by - another ${WHAT[kind]} cannot take it`;
    if (isKeyName(kind, newName) && !(ALLOW !== null && low(ALLOW) === low(newName)))
        return `"${String(newName).trim()}" is a name the game uses to find one of its own ${WHAT[kind]}s - another ${WHAT[kind]} cannot take it`;
    return null;
}
function assertRename(kind, oldName, newName) { const p = renameProblem(kind, oldName, newName); if (p)
    throw new binary_1.CMError(p); }
/** fewest clubs a division must have (0: any number) */
function minClubs(divisionName) { const n = config_1.CONFIG.originalName("comp", String(divisionName ?? "").trim()), min = gamekeys_1.DIVISION_MIN_CLUBS[n] ?? 0; return min ? config_1.CONFIG.divisionClubs(n, min) : 0; }
/** the towns that count as Leinster for the game (0x6399c0): the stadium's city begins with "Dubl" or is one of these */
function cityInLeinster(name) { return /^Dubl/.test(name) || ["Bray", "Longford", "Dundalk", "Drogheda", "Athlone", "Kilkenny"].includes(name); }
/** Premier and First Division clubs of Leinster that the Leinster Senior Cup needs, no more and no less (0x636a80) */
exports.LEINSTER_CLUBS = 12;
function divisionCounts(db) {
    const m = new Map();
    for (let c = 0; c < db.nDom; c++) {
        const d = db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV);
        if (d >= 0)
            m.set(d, (m.get(d) ?? 0) + 1);
    }
    return m;
}
/** the error when a club leaves division `from` for `to`, or null. `counts` are the counts before the move. */
function divisionMoveProblem(db, club, from, to, counts = divisionCounts(db)) {
    if (from === to)
        return null;
    if (from >= 0) {
        const name = db.comps[from] ?? "", min = minClubs(name), now = counts.get(from) ?? 0;
        if (min && now <= min)
            return `${name} must keep at least ${min} clubs (the game cannot start a new game with fewer) - it has ${now}, so ${db.clubNames[club]} cannot leave it on its own. Use "Swap division" with a club of the other division`;
    }
    if (to >= 0 && config_1.CONFIG.originalName("comp", db.comps[to] ?? "") === "American Major League")
        return `the game knows only its own 12 clubs in the American Major League - ${db.clubNames[club]} cannot be put there`;
    return null;
}
/** What is wrong with the divisions after all of these moves together (club -> new division). Clubs that change places are fine.
 *  `clubs` = moves that can be left out to put it right. */
function divisionProblems(db, moves) {
    const before = divisionCounts(db), after = new Map(before), out = [], old = (c) => db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV);
    for (const [c, to] of moves) {
        const from = old(c);
        if (from === to)
            continue;
        if (from >= 0)
            after.set(from, (after.get(from) ?? 0) - 1);
        if (to >= 0)
            after.set(to, (after.get(to) ?? 0) + 1);
    }
    for (const id of new Set([...before.keys(), ...after.keys()])) {
        const name = db.comps[id] ?? "", min = minClubs(name), was = before.get(id) ?? 0, now = after.get(id) ?? 0, own = config_1.CONFIG.originalName("comp", name);
        if (min && now < min && now < was)
            out.push({ text: `${name} must keep at least ${min} clubs (the game cannot start a new game with fewer) - it would have ${now}`, clubs: [...moves].filter(([c, to]) => old(c) === id && to !== id).map(x => x[0]) });
        const into = [...moves].filter(([c, to]) => to === id && old(c) !== id).map(x => x[0]);
        if (own === "American Major League" && into.length)
            out.push({ text: `the game knows only its own 12 clubs in the American Major League - ${into.map(c => db.clubNames[c]).join(", ")} cannot be put there`, clubs: into });
        if (own === "English Conference" && now > exports.CONFERENCE_MAX && now > was)
            out.push({ text: `${name} can have at most ${exports.CONFERENCE_MAX} clubs (the game stops with more) - it would have ${now}`, clubs: into });
    }
    return out;
}
exports.CONFERENCE_MAX = 22;
/** the names of the "code" keys of Bosman Edition (found by name by the game's code, no box at the load) that no record holds */
function codeNameProblems(have) {
    const sets = Object.fromEntries(Object.entries(have).map(([k, v]) => [k, new Set(v.map(n => low(config_1.CONFIG.originalName(k, String(n ?? "").trim()))))]));
    const out = [];
    for (const [kind, names] of codekeys_1.CODE_SLOTS) {
        if (!have[kind]?.length)
            continue;
        if (!names.some(n => sets[kind].has(low(n))))
            out.push(`${WHAT[kind]} "${names.join('" or "')}"`);
    }
    return out;
}
/** keys that no record holds (the game would stop at its start) and divisions below their fixed count */
/** exeNames: for each key slot (by its index in KEY_SLOTS), the names that the database's own exe looks for there
 *  (lower case; empty = it does not look for that key), when the database comes with a changed exe */
function gameRuleProblems(db, have, exeNames) {
    const sets = Object.fromEntries(Object.entries(have).map(([k, v]) => [k, new Set(v.map(n => low(config_1.CONFIG.originalName(k, String(n ?? "").trim()))))]));
    const missing = [], notInExe = [];
    let renamed = 0;
    gamekeys_1.KEY_SLOTS.forEach(([kind, names], i) => {
        if (!have[kind]?.length)
            return; // file not there: nothing to say
        if (names.some(n => sets[kind].has(low(n))))
            return; // the original name is there: fine for every exe
        // the exe can only make a missing name fine: it no longer looks for the key, or it looks for a name the database has
        const want = exeNames ? exeNames[i] : null;
        if (want && !want.length) {
            notInExe.push(`${WHAT[kind]} "${names.join('" or "')}"`);
            return;
        }
        if (want && want.some(n => sets[kind].has(n))) {
            renamed++;
            return;
        }
        missing.push(`${WHAT[kind]} "${names.join('" or "')}"` + (want && want.some(n => !names.some(m => low(m) === n)) ? ` (its own exe looks for "${want.join('" or "')}")` : ""));
    });
    const counts = divisionCounts(db), short = [];
    db.comps.forEach((name, id) => { const min = minClubs(name), n = counts.get(id) ?? 0; if (min && n < min)
        short.push(`${name}: ${n} clubs, the game needs ${min}`); });
    return { missing, short, notInExe, renamed };
}
