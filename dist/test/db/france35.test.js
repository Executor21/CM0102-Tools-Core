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
// 3.5: the French League Cup needs clubs that came up from the CFA at every start but 2001 (fra_lge_cup..cpp 73): October 2026 has one.
const node_test_1 = __importDefault(require("node:test"));
const node_assert_1 = __importDefault(require("node:assert"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const adapt_1 = require("../../src/db/adapt");
const database_1 = require("../../src/db/database");
const CLEAN = process.env.CM_CLEAN_DATA, SRC = (process.env.CM_IMPORT_TO ?? "").includes("October 2026") ? process.env.CM_IMPORT_TO : "";
(0, node_test_1.default)("October 2026: 16 clubs of the French National count for the League Cup at any start", { skip: !CLEAN || !SRC }, () => {
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "c35-")), "Data"), r = (0, adapt_1.adaptApply)(SRC, out, {}, { gameData: CLEAN, dbExe: "", full: true }), db = new database_1.Database(r.dataDir ?? out), b = fs.readFileSync(path.join(r.dataDir ?? out, "club.dat"));
    const nat = db.comps.indexOf("French National"), cfa = db.comps.indexOf("French CFA");
    let up = 0, stay = 0;
    node_assert_1.default.ok(nat >= 0 && cfa >= 0);
    for (let o = 0; o + 581 <= b.length; o += 581)
        if (b.readInt32LE(o + 87) === nat) {
            const l = b.readInt32LE(o + 91);
            if (l === cfa)
                up++;
            else if (l >= 0)
                stay++;
        }
    node_assert_1.default.ok(Math.min(stay, 14) + up >= 16, `${stay} ${up}`);
});
