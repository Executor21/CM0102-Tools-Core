// 3.7: a "?" in place of a name that nobody knows ("Davlakos, ?" in the game) is found and repaired.
import test from "node:test"; import assert from "node:assert"; import * as fs from "fs"; import * as os from "os"; import * as path from "path";
import { Database } from "../../src/db/database"; import * as S from "../../src/db/schema"; import { questionNames, fixQuestionNames } from "../../src/db/loadchecks";
const CLEAN = process.env.CM_CLEAN_DATA;
test("names_question: found, repaired as in the databases of SI", { skip: !CLEAN }, () => {
  const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "nm37-")), "Data"); fs.cpSync(CLEAN!, d, { recursive: true });
  const db = new Database(d), o = db.so(500), g = db.nations.indexOf("Greece"); assert.equal(questionNames(db).length, 0);
  db.sbuf.writeInt32LE(db.getName("first", "?", g), o + S.S_FIRST); db.sbuf.writeInt32LE(db.getName("second", "Davlakos", g), o + S.S_SECOND); db.sbuf.writeInt32LE(-1, o + S.S_COMMON);
  assert.deepEqual(questionNames(db), [500]); assert.equal(fixQuestionNames(db), 1); assert.equal(questionNames(db).length, 0); assert.equal(db.fullName(500), "Davlakos");
  fs.rmSync(path.dirname(d), { recursive: true, force: true });
});
