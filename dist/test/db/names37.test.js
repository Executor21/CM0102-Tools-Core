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
// 3.7: a "?" in place of a name that nobody knows ("Davlakos, ?" in the game) is found and repaired.
const node_test_1 = __importDefault(require("node:test"));
const node_assert_1 = __importDefault(require("node:assert"));
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const database_1 = require("../../src/db/database");
const S = __importStar(require("../../src/db/schema"));
const loadchecks_1 = require("../../src/db/loadchecks");
const CLEAN = process.env.CM_CLEAN_DATA;
(0, node_test_1.default)("names_question: found, repaired as in the databases of SI", { skip: !CLEAN }, () => {
    const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "nm37-")), "Data");
    fs.cpSync(CLEAN, d, { recursive: true });
    const db = new database_1.Database(d), o = db.so(500), g = db.nations.indexOf("Greece");
    node_assert_1.default.equal((0, loadchecks_1.questionNames)(db).length, 0);
    db.sbuf.writeInt32LE(db.getName("first", "?", g), o + S.S_FIRST);
    db.sbuf.writeInt32LE(db.getName("second", "Davlakos", g), o + S.S_SECOND);
    db.sbuf.writeInt32LE(-1, o + S.S_COMMON);
    node_assert_1.default.deepEqual((0, loadchecks_1.questionNames)(db), [500]);
    node_assert_1.default.equal((0, loadchecks_1.fixQuestionNames)(db), 1);
    node_assert_1.default.equal((0, loadchecks_1.questionNames)(db).length, 0);
    node_assert_1.default.equal(db.fullName(500), "Davlakos");
    fs.rmSync(path.dirname(d), { recursive: true, force: true });
});
