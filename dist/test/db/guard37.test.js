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
// 3.7: every byte that a start year writes is known to the guard. Needs CM0102_EXE, the untouched cm0102.exe 3.9.68.
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("fs"));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sy = require("../../src/exe/core/startyear"), guard = require("../../src/exe/core/guard");
const EXE = process.env.CM0102_EXE;
(0, node_test_1.test)("every start year goes into the original exe, with and without the date-shift code, and from there to another one", { skip: !EXE }, () => {
    const orig = new Uint8Array(fs.readFileSync(EXE));
    let before = orig;
    for (let y = sy.MIN_YEAR; y <= sy.MAX_YEAR; y++) {
        const next = sy.setStartYear(orig, y, { titles: true }).bytes;
        strict_1.default.deepEqual(guard.foreign(orig, next), [], String(y));
        strict_1.default.deepEqual(guard.foreign(before, sy.setStartYear(before, y, { titles: true }).bytes), [], "to " + y);
        before = next;
        if (y > 2001)
            strict_1.default.deepEqual(guard.foreign(orig, sy.setStartYear(orig, y, { dateShift: true }).bytes), [], y + " with the date-shift code");
    }
});
(0, node_test_1.test)("an exe that an older version made gets the nations of its first World Cup", { skip: !EXE }, () => {
    const orig = new Uint8Array(fs.readFileSync(EXE));
    for (const y of Object.keys(sy.FIRST_WORLD_CUP).map(Number)) {
        const right = sy.setStartYear(orig, y).bytes, old = Uint8Array.from(right);
        for (const [o, h] of sy.FIRST_WORLD_CUP[y])
            for (let i = 0; i < h.length / 2; i++)
                old[o + i] = orig[o + i];
        strict_1.default.equal(sy.inspect(old).firstWorldCupRight, false);
        const next = Uint8Array.from(old);
        sy.writeFirstWorldCup(next, y);
        sy.writeHosts(next, y);
        strict_1.default.deepEqual(guard.foreign(old, next), [], String(y));
        strict_1.default.ok(Buffer.from(next).equals(Buffer.from(right)));
    }
});
