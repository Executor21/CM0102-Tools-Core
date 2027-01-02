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
// The qualifiers for fewer nations of Europe and Asia (4.0.0): bytes against the untouched exe, and the size of the groups
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
const qualifiers_1 = require("../../src/db/qualifiers");
const schema_1 = require("../../src/db/schema");
const config_1 = require("../../src/db/config");
/** a database with so many nations in Europe and Asia */
function world(europe, asia) {
    const names = [...Array.from({ length: europe }, (_, i) => `Euro ${i}`), ...Array.from({ length: asia }, (_, i) => `Asia ${i}`), "Brazil"], nbuf = Buffer.alloc(names.length * schema_1.NATION_SIZE);
    names.forEach((_, i) => nbuf.writeInt32LE(i < europe ? 2 : i < europe + asia ? 1 : 5, i * schema_1.NATION_SIZE + 113));
    return { nbuf, nations: names, nationId: new Map(names.map((n, i) => [n.toLowerCase(), i])), dirty: new Set() };
}
(0, node_test_1.test)("51 nations in Europe and 45 in Asia need no change, 41 to 49 cannot be played", () => {
    strict_1.default.equal((0, qualifiers_1.qualifiersPatch)(world(51, 45)), null);
    for (const n of [49, 41, 29])
        strict_1.default.throws(() => (0, qualifiers_1.qualifiersPatch)(world(n, 45)), /cannot be played/);
    strict_1.default.throws(() => (0, qualifiers_1.qualifiersPatch)(world(51, 42)), /cannot be played/);
});
(0, node_test_1.test)("nations leave only Europe and Asia, and only once", () => {
    const db = world(52, 45);
    strict_1.default.deepEqual((0, qualifiers_1.hideNations)(db, ["Euro 3", "Asia 2", "Brazil", "Nobody"]), ["Euro 3", "Asia 2"]);
    strict_1.default.equal(db.nbuf.readInt32LE(3 * schema_1.NATION_SIZE + 113), -1);
    strict_1.default.ok(db.dirty.has("nation.dat"));
    strict_1.default.deepEqual((0, qualifiers_1.hideNations)(db, ["Euro 3"]), []);
    strict_1.default.equal((0, qualifiers_1.qualifiersPatch)(db), null);
});
(0, node_test_1.test)("the patch holds the bytes of the original exe", { skip: !process.env.CM0102_EXE }, () => {
    const exe = fs.readFileSync(process.env.CM0102_EXE);
    for (const [e, a] of [[38, 40], [37, 40], [35, 45], [50, 45]]) {
        const p = (0, qualifiers_1.qualifiersPatch)(world(e, a));
        let end = 0;
        strict_1.default.equal(p.zones.Europe, e);
        for (const b of p.bytes) {
            strict_1.default.ok(b.at >= end);
            strict_1.default.equal(b.old.length, b.new.length);
            end = b.at + b.old.length / 2;
            strict_1.default.equal(exe.subarray(b.at, end).toString("hex"), b.old, b.at.toString(16));
        }
    }
});
/** what the 45 bytes work out, for the groups from -1 on */
const sizes = (nations, groups, most) => Array.from({ length: groups }, (_, i) => Math.min(most, Math.floor(nations / groups) + (i < nations % groups ? 1 : 0)));
(0, node_test_1.test)("every nation has a place in the groups, or the last one or three stay out as in the old databases", () => {
    const sum = (l) => l.reduce((a, b) => a + b, 0);
    for (const n of [35, 36, 37, 38]) {
        strict_1.default.equal(sum(sizes(n - 2, 9, 4)), n - 2);
        strict_1.default.ok(n - 1 - sum(sizes(n - 1, 9, 4)) <= 1);
        for (const [out, g] of [[1, 9], [2, 9], [3, 8]]) {
            const s = sizes(n - out, g, 4);
            strict_1.default.ok(n - out - sum(s) <= 3);
            strict_1.default.ok(Math.min(...s) >= 3);
        }
    }
    for (const out of [1, 2]) {
        const s = sizes(50 - out, 9, 6);
        strict_1.default.equal(sum(s), 50 - out);
        strict_1.default.ok(Math.min(...s) >= 5);
    }
});
(0, node_test_1.test)("zoneNeed is the original number until an app says another", () => { strict_1.default.equal(config_1.CONFIG.zoneNeed("Europe", 51), 51); });
