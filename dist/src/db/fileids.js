"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FilePairs = void 0;
// The numbers (club_id, nation1_id, staff_id ...) in an import file are those of the database it was exported from. In another database the same number is
// another club or another person, so a number is used only when it fits the name beside it. Export writes both, that is how we can tell.
const binary_1 = require("./binary");
/** the number and name pairs of one kind (clubs, nations, competitions) in a file */
class FilePairs {
    constructor(label, rows, cols, namesOf, lookup) {
        this.label = label;
        this.namesOf = namesOf;
        this.lookup = lookup;
        this.byId = new Map();
        this.byName = new Map();
        this.total = 0;
        this.agree = 0;
        /** rows where the number and the name did not agree: the name / the number was used */
        this.usedName = 0;
        this.usedId = 0;
        for (const r of rows)
            for (const c of cols) {
                const t = (r[c + "_id"] ?? "").trim(), n = (0, binary_1.norm)(r[c === "club_row" ? "long_name" : c] ?? "");
                if (!/^\d+$/.test(t) || !n)
                    continue;
                const id = parseInt(t, 10), a = this.byId.get(id), b = this.byName.get(n);
                if (a)
                    a.add(n);
                else
                    this.byId.set(id, new Set([n]));
                if (b)
                    b.add(id);
                else
                    this.byName.set(n, new Set([id]));
            }
        for (const [id, names] of this.byId) {
            this.total++;
            if ([...names].some(n => this.fits(id, n)))
                this.agree++;
        }
    }
    fits(id, name) { return this.namesOf(id).some(x => x !== "" && ((0, binary_1.norm)(x) === (0, binary_1.norm)(name) || ((0, binary_1.loose)(x) !== "" && (0, binary_1.loose)(x) === (0, binary_1.loose)(name)))); }
    /** a file of another database (enough pairs to say so) */
    get other() { return this.total >= 20 && this.agree < this.total * 0.98; }
    /** the number to use, or null: go by the name. `current` = the record's present number (an existing person or club) */
    pick(id, name, current) {
        if (id < 0 || !name.trim() || this.fits(id, name))
            return id;
        const n = (0, binary_1.norm)(name), target = this.lookup.get(n);
        // the file has this number with its right name in another row, or this name with its right number: it is a file of this database and the number was changed by hand
        if ([...this.byId.get(id) ?? []].some(x => this.fits(id, x)) || [...this.byName.get(n) ?? []].some(x => this.fits(x, name))) {
            this.usedId++;
            return id;
        }
        if (target === undefined) { // the name is not here: renamed since the export, or a file of another database
            if (this.total >= 20 && !this.other && this.namesOf(id).some(x => x)) {
                this.usedId++;
                return id;
            }
            this.usedName++;
            return null;
        }
        if (current === target && !this.other)
            throw new binary_1.CMError(`${this.label} is "${name}" but ${this.label}_id ${id} is ${this.namesOf(id)[0] ? `"${this.namesOf(id)[0]}"` : "nobody"} in this database: empty the one that is wrong`);
        this.usedName++;
        return null;
    }
    notes(what) {
        const out = [];
        if (this.usedName)
            out.push(`${this.usedName} rows: the ${what} number of the file belongs to another ${what} in this database, so the name was used.`);
        if (this.usedId)
            out.push(`${this.usedId} rows: the ${what} number and the ${what} name do not agree; the number was used.`);
        return out;
    }
}
exports.FilePairs = FilePairs;
