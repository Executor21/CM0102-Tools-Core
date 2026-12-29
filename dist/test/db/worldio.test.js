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
// Excel / CSV of referees, cities, stadiums, competitions and nations, on the original database (CM_DATA, or it is skipped).
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const worldio_1 = require("../../src/db/worldio");
const tableio_1 = require("../../src/db/tableio");
const database_1 = require("../../src/db/database");
const extras_1 = require("../../src/db/extras");
const world_1 = require("../../src/db/world");
const DATA = process.env.CM_DATA ?? "", skip = !DATA || !fs.existsSync(path.join(DATA, "index.dat"));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "world-"));
const copy = () => { const d = tmp(); for (const f of fs.readdirSync(DATA))
    if (/\.(dat|cfg)$/i.test(f))
        fs.copyFileSync(path.join(DATA, f), path.join(d, f)); return d; };
const bytes = (d) => fs.readdirSync(d).filter(f => /\.dat$/i.test(f)).sort().map(f => fs.readFileSync(path.join(d, f)).toString("base64")).join();
(0, node_test_1.test)("every kind goes out and comes back without a change (xlsx and csv)", { skip }, async () => {
    const d = copy(), was = bytes(d);
    for (const k of worldio_1.WORLD_KINDS)
        for (const ext of ["xlsx", "csv"]) {
            const f = path.join(tmp(), k + "." + ext), r = await (0, worldio_1.exportWorld)(d, k, f);
            strict_1.default.ok(r.rows > 0, k);
            const i = await (0, worldio_1.importWorld)(d, k, f, { add: true }, true);
            strict_1.default.deepEqual([i.errors.slice(0, 5), i.rowsToChange, i.rowsToCreate, i.rowsRead, i.ignoredColumns], [[], 0, 0, r.rows, []], k + ext + JSON.stringify(i.changes.slice(0, 2)));
        }
    strict_1.default.equal(bytes(d), was);
});
const edit = async (d, k, fn, ext = "xlsx") => { const f = path.join(tmp(), "a." + ext), g = path.join(tmp(), "b." + ext); await (0, worldio_1.exportWorld)(d, k, f); const t = await (0, tableio_1.readTable)(f); const rows = t.rows.map(r => ({ ...r })), out = fn(rows, t.cols) ?? rows; await (0, tableio_1.writeTable)(g, t.cols, out); return g; };
(0, node_test_1.test)("changes and new records of referees", { skip }, async () => {
    const d = copy(), n = fs.readFileSync(path.join(d, "officials.dat")).length / 43;
    const g = await edit(d, "referees", r => { Object.assign(r[3], { ca: "150", pa: "160", important_matches: "17", pressure: "3", time_keeping: "20", dob: "05/07/1960", city: "Athens, Greece" }); r.push({ official_id: "", first_name: "Nikos", second_name: "Testidis", nation: "Greece", dob: "01/02/1965", ca: "140" }); });
    const p = await (0, worldio_1.importWorld)(d, "referees", g, { add: true }, false);
    strict_1.default.deepEqual([p.errors, p.rowsToChange, p.rowsToCreate, p.applied], [[], 1, 1, false]);
    const a = await (0, worldio_1.importWorld)(d, "referees", g, { add: true }, true);
    strict_1.default.ok(a.applied && a.backup);
    const x = (0, extras_1.edOfficialGet)(d, 3);
    strict_1.default.deepEqual([x.ca, x.pa, x.important_matches, x.pressure, x.time_keeping, x.dob], [150, 160, 17, 3, 20, "1960-07-05"]);
    strict_1.default.match(x.city, /^Athens, Greece/);
    const y = (0, extras_1.edOfficialGet)(d, n);
    strict_1.default.deepEqual([y.first_name, y.second_name, y.nation, y.ca, y.pa, y.refereeing], ["Nikos", "Testidis", "Greece", 140, 140, 10]);
    const db = new database_1.Database(d);
    strict_1.default.deepEqual(db.problems, []);
    strict_1.default.equal(db.tables.find(t => t.name === "officials.dat").count, n + 1);
    const l = await (0, worldio_1.importWorld)(d, "referees", g, { add: true }, false);
    strict_1.default.deepEqual([l.rowsToChange, l.rowsToCreate], [0, 0]); // the same file again changes nothing
});
(0, node_test_1.test)("cities and stadiums: changes, new ones, wrong rows", { skip }, async () => {
    const d = copy();
    let g = await edit(d, "cities", r => { r[0].attraction = "3"; r.push({ name: "Nexusville", nation: "Greece", latitude: "38.5", longitude: "23" }); });
    let a = await (0, worldio_1.importWorld)(d, "cities", g, { add: true }, true);
    strict_1.default.deepEqual([a.errors, a.rowsToChange, a.rowsToCreate], [[], 1, 1]);
    strict_1.default.equal((0, extras_1.edCityList)(d).filter(c => c.name === "Nexusville")[0].nation, "Greece");
    g = await edit(d, "stadiums", r => { r[5].capacity = "90000"; r[5].roof = "yes"; r.push({ name: "Nexus Park", city: "Nexusville, Greece", capacity: "12000" }); }, "csv");
    a = await (0, worldio_1.importWorld)(d, "stadiums", g, { add: true }, true);
    strict_1.default.deepEqual([a.errors, a.rowsToChange, a.rowsToCreate], [[], 1, 1]);
    const s = (0, extras_1.edStadiumList)(d).find(x => x.name === "Nexus Park");
    strict_1.default.deepEqual([s.city, s.capacity, s.seating], ["Nexusville, Greece", 12000, 12000]);
    const was = bytes(d);
    g = await edit(d, "stadiums", r => { r[1].seating = "999999"; r[2].city = "Nowhere"; r[3].roof = "maybe"; r[4].capacity = "10"; r[4].seating = "20"; });
    a = await (0, worldio_1.importWorld)(d, "stadiums", g, {}, true);
    strict_1.default.equal(a.errors.length, 4);
    strict_1.default.equal(a.applied, false);
    strict_1.default.equal(bytes(d), was);
});
(0, node_test_1.test)("nations and competitions: fields, names the exe looks for", { skip }, async () => {
    const d = copy();
    let g = await edit(d, "nations", r => { const x = r.find(q => q.name === "Greece"); Object.assign(x, { reputation: "7777", uefa_1: "12.5", rival_1: "Turkey", rival_2: "-", language_1: "9" }); });
    let a = await (0, worldio_1.importWorld)(d, "nations", g, {}, true);
    strict_1.default.deepEqual([a.errors, a.rowsToChange], [[], 1]);
    const id = a.changes[0].id, n = (0, world_1.edNationGet)(d, id);
    strict_1.default.deepEqual([n.reputation, n.uefa_1, n.rival_1, n.rival_2], [7777, "12.5", "Turkey", ""]);
    g = await edit(d, "nations", r => { r.find(q => q.name === "Greece").name = "Hellas"; });
    a = await (0, worldio_1.importWorld)(d, "nations", g, {}, true);
    strict_1.default.equal(a.applied, false);
    strict_1.default.equal(a.errors.length, 1);
    g = await edit(d, "club_competitions", r => { r[0].reputation = "15"; r[0].short_name = "Nexus Cup"; });
    a = await (0, worldio_1.importWorld)(d, "club_competitions", g, {}, true);
    strict_1.default.deepEqual([a.errors, a.rowsToChange, a.fieldsToChange], [[], 1, 2]);
    strict_1.default.equal((0, world_1.edCompGet)(d, "club", 0).reputation, 15);
});
(0, node_test_1.test)("a file of another database is read by names; unknown records are left out or added", { skip }, async () => {
    const d = copy();
    const g = await edit(d, "referees", r => { const l = r.slice(100, 400); l.forEach((x, i) => { x.official_id = String(i); x.ca = String(Math.min(200, Number(x.ca) + 1)); if (Number(x.pa) < Number(x.ca))
        x.pa = x.ca; }); l.push({ official_id: "300", first_name: "Zz", second_name: "Unknownx", nation: "Greece" }); return l; });
    const a = await (0, worldio_1.importWorld)(d, "referees", g, { add: false }, false);
    strict_1.default.deepEqual(a.errors.slice(0, 3), []);
    strict_1.default.ok(a.rowsToChange >= 295, String(a.rowsToChange));
    strict_1.default.match(a.notes.join(), /another database/);
    strict_1.default.match(a.notes.join(), /left out/);
    strict_1.default.ok(a.changes.every(c => c.id >= 100 && c.id < 400));
});
