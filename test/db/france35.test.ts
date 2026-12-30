// 3.5: the French League Cup needs clubs that came up from the CFA at every start but 2001 (fra_lge_cup..cpp 73): October 2026 has one.
import test from "node:test"; import assert from "node:assert"; import * as fs from "fs"; import * as os from "os"; import * as path from "path"; import { adaptApply } from "../../src/db/adapt"; import { Database } from "../../src/db/database";
const CLEAN = process.env.CM_CLEAN_DATA, SRC = (process.env.CM_IMPORT_TO ?? "").includes("October 2026") ? process.env.CM_IMPORT_TO! : "";
test("October 2026: 16 clubs of the French National count for the League Cup at any start", { skip: !CLEAN || !SRC }, () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "c35-")), "Data"), r: any = adaptApply(SRC, out, {}, { gameData: CLEAN!, dbExe: "", full: true }), db = new Database(r.dataDir ?? out), b = fs.readFileSync(path.join(r.dataDir ?? out, "club.dat"));
  const nat = db.comps.indexOf("French National"), cfa = db.comps.indexOf("French CFA"); let up = 0, stay = 0; assert.ok(nat >= 0 && cfa >= 0);
  for (let o = 0; o + 581 <= b.length; o += 581) if (b.readInt32LE(o + 87) === nat) { const l = b.readInt32LE(o + 91); if (l === cfa) up++; else if (l >= 0) stay++; }
  assert.ok(Math.min(stay, 14) + up >= 16, `${stay} ${up}`);
});
