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
// The list of the hosts of the tournaments for starts after 2001 (Core 4.0): hosts.json is made by tools/hosts.py, which runs the original code beside ours.
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
// @ts-ignore
const sy = __importStar(require("../../src/exe/core/startyear"));
// @ts-ignore
const guard = __importStar(require("../../src/exe/core/guard"));
const WC = 0xf79c, EURO = 0xf7a4, US = 0xf4f8, MEXICO = 0xf3d0, GERMANY = 0xf314, EXE = process.env.CM0102_EXE;
(0, node_test_1.default)("every edition of the first years after the start is in the list, with its host decided", () => {
    for (let y = 2002; y <= 2100; y++) {
        const l = sy.hostRows(y);
        strict_1.default.equal(l.length, 57);
        for (const comp of [WC, EURO]) {
            const mine = l.filter(r => r[0] === comp), years = mine.map(r => r[1]).sort((a, b) => a - b), first = Math.ceil((y - (comp === WC ? 2 : 0)) / 4) * 4 + (comp === WC ? 2 : 0);
            strict_1.default.deepEqual(years, Array.from({ length: 8 }, (_, i) => first + 4 * i), `${y}`);
            for (const r of mine)
                if (r[1] <= y + 5)
                    strict_1.default.notEqual(r[3], 254, `${y}: ${r[1]} has no host`);
            for (const r of mine) {
                strict_1.default.equal(r[2][3], 0);
                strict_1.default.equal(r[2][5], 0);
            } // the game takes a second host only from the first candidate
        }
    }
});
(0, node_test_1.default)("the real hosts", () => {
    const host = (start, comp, y) => sy.hostRows(start).find(r => r[0] === comp && r[1] === y)[2].filter((x) => x);
    strict_1.default.deepEqual(host(2022, EURO, 2024), [GERMANY]);
    strict_1.default.deepEqual(host(2023, WC, 2026), [US, MEXICO]);
    strict_1.default.deepEqual(host(2025, WC, 2026), [US]);
    strict_1.default.equal(host(2026, WC, 2030).length, 2);
});
(0, node_test_1.default)("an exe goes there and back, also one of an older version", { skip: !EXE }, () => {
    const e = new Uint8Array(fs.readFileSync(EXE));
    for (const y of [2002, 2005, 2023, 2026, 2027]) {
        const a = sy.setStartYear(e, y).bytes;
        strict_1.default.ok(sy.inspect(a).hostsRight);
        strict_1.default.equal(Buffer.compare(Buffer.from(sy.setStartYear(a, 2001).bytes), Buffer.from(e)), 0);
        const old = Uint8Array.from(e);
        sy.writeYear(old, y);
        sy.writeLongAgo(old, y);
        sy.writeSeasons(old, y);
        for (const [o, h] of sy.FIRST_WORLD_CUP[y] ?? [])
            Buffer.from(h, "hex").forEach((v, i) => { old[o + i] = v; });
        sy.writeTitles(old, y);
        strict_1.default.equal(sy.inspect(old).hostsRight, false);
        strict_1.default.deepEqual(guard.foreign(old, sy.setStartYear(old, 2031).bytes), []);
        strict_1.default.equal(Buffer.compare(Buffer.from(sy.setStartYear(old, 2001).bytes), Buffer.from(e)), 0);
    }
});
