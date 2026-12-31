// League Sizes: the leagues of a nation with the numbers of clubs of 1980-81 (Germany: 1981-82, the first season with one Second Division, of 20 clubs).
//
// The league code of the exe holds the number of clubs, the number of rounds and the date of every round of a division. The changes of the exe are in
// sizesdata.json (file offsets of the original 3.9.68 exe, old and new bytes): the counts, the memory for them, the dates of the rounds, and the cups that
// take all the clubs of a division. Where a division gets more rounds, its long list of date calls is replaced, in its own place, by a short loop that reads
// the rounds from a table: no section is added and no empty space is used. Here the clubs are moved so that every division has exactly the clubs that the
// league code asks for: the best clubs of a division go up and the weakest go down, no more than needed.
//
// Greece, England, Spain, Portugal and Italy also take own numbers of clubs (freesizes.json, `sizes` in SizeArgs), within what their cups can hold.
//
// Every size here was checked for the seasons 1950 to 2060 (no two rounds on one day, no write past a memory block) and played for several seasons in the
// Game Test Harness. The tables, the loop and the dates are our own work. Credits: Cam F, bruebous and Saturn (champman0102 forum) showed that league sizes
// can be changed; maxevans60's function map (CC BY 4.0) and the Bosman Edition source for what the league code reads; Lucas Pacheco and contributors' CM0102 Rust (MIT).
import { CMError, norm } from "./binary";
import { Database, readJournal } from "./database";
import { CONFIG } from "./config";
import * as fs from "fs";
import * as path from "path";
import { decodeText } from "./text";
import * as S from "./schema";
import type { SwapPatch } from "./swap";
import * as DATA from "./sizesdata.json";
import * as FREE_DATA from "./freesizes.json";

/** division (the name the original exe looks for), clubs in the original database (null = no fixed number), clubs with the sizes of 1980-81, clubs that
 *  play in the original game when it sends some away at the start (Greece: 14 of 16) */
type Row = [string, number | null, number | null, number?];
interface Place { /** the season of these sizes, 1980-81 when it is not said */ season?: string; tiers: Row[][]; lower: string[]; bytes: { at: number; old: string; new: string }[] }
const PLACES = ((DATA as any).default ?? DATA) as Record<string, Place>;
const CO = 107, CLUB = S.CLUB_SIZE, ID = "league-size:";
const reserveSide = (s: string) => /(\s(b|ii|iii|2|3|c)|reserves?|\su-?\d\d|amateure?)$/i.test(s.trim());

/** Own numbers of clubs, not only those of a season. One loop reads the rounds of any number of clubs; freesizes.json (made by genfree.py of our Game Test Harness) has the places of each
 *  division in the exe, the loop, and the dates of the rounds for each number of clubs. Every one of them was checked for the start years 1950 to 2060: right number of
 *  rounds, no write past the memory block, three days or more between two rounds (two in England, where the game itself has two). */
interface FreeDivision { clubs: number; min: number; max: number; roundsMem: number; roundsAt: number; tableMem: number; clubsAt: number; at: number; code: string; old: string; rounds: number; /** clubs -> 4 bytes for each round: day, month from 0, year from 2002, weekday from Monday */ dates: Record<string, string> }
const FREE = ((FREE_DATA as any).default ?? FREE_DATA) as Record<string, FreeDivision>, FREE_ID = "free-size:";
/** what the cups allow: together exactly / at most so many clubs; tiers only where League Sizes has no season for the place */
interface FreePlace { exactly?: number; atMost?: number; tiers?: Row[][]; lower?: string[] }
const FREE_PLACES: Record<string, FreePlace> = {
  England: { exactly: 92 }, Greece: { atMost: 44 }, Italy: {},
  Spain: { tiers: [[["Spanish First Division", 20, 20]], [["Spanish Second Division", 22, 22]], [1, 2, 3, 4].map((n): Row => [`Spanish Second Division B${n}`, 20, 20])], lower: ["Spanish Lower Division"] },
  Portugal: { tiers: [[["Portuguese Premier League", 18, 18]], [["Portuguese Second League", 18, 18]], ["North", "Central", "South"].map((n): Row => [`Portuguese Second Division B ${n}`, 20, 20])], lower: ["Portuguese Third Division"] },
};
const ALL: Record<string, Place> = { ...PLACES }; for (const [n, f] of Object.entries(FREE_PLACES)) if (f.tiers) ALL[n] = { tiers: f.tiers, lower: f.lower!, bytes: [] };
const own = (p: Place) => p.tiers.flat().map(([d]) => d).filter(d => FREE[d]);
const hex = (v: number, n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b.toString("hex", 0, n); };
const rounds = (n: number) => 2 * (n + (n % 2) - 1);   // with an odd number one club rests in every round

export interface SizeFree { /** divisions with an own number: the name the original exe looks for, the one it has now, its clubs in the game, the fewest and the most */ divisions: { key: string; name: string; game: number; min: number; max: number }[]; /** together exactly / at most so many clubs, 0 = no rule */ exactly: number; atMost: number; /** the numbers that wait for the exe, null = none */ now: Record<string, number> | null }
export interface SizeDivision { name: string; clubs: number; /** clubs that the game needs in the original exe / with the other size; null = no fixed number */ normal: number | null; size: number | null; /** clubs that play in the original game */ game: number | null }
export interface SizeChoice { /** whose league system it is in the original game */ place: string; /** the nation that plays in it now */ nation: string; /** the season of the other sizes, "" = there are none */ season: string; divisions: SizeDivision[]; /** the exe that waits has the other sizes */ on: boolean; /** why it cannot be changed, "" = it can */ why: string; /** null = no own numbers here */ free: SizeFree | null }
export interface SizeArgs { place: string; /** true = sizes of 1980-81, false = sizes of the original game */ on: boolean; /** own numbers of clubs (with `on`): division, by the name the original exe looks for -> clubs; the others keep those of the game */ sizes?: Record<string, number> }
export interface SizeMove { club: string; from: string; to: string }
export interface SizeReport { place: string; nation: string; on: boolean; divisions: { name: string; before: number; after: number }[]; moves: SizeMove[]; patch: SwapPatch & { sizes?: Record<string, number>; data?: unknown }; id: string; /** the other kind of size change of this place, which has to go */ drop: string }

/** true for the exe changes that belong to league sizes */
export const isSizePatch = (id: string): boolean => id.startsWith(ID);
/** the places whose sizes are changed, from the ids of the exe changes that wait */
export const sizedPlaces = (ids: string[]): string[] => ids.filter(isSizePatch).map(i => i.slice(ID.length)).filter(p => PLACES[p]);
/** how many clubs the league code needs in each changed division, by the name the original exe looks for (for CONFIG.divisionClubs) */
export function changedSizes(places: string[]): Map<string, number> {
  const m = new Map<string, number>(); for (const p of places) for (const t of PLACES[p]?.tiers ?? []) for (const [d, n, s] of t) if (s !== null && s !== n) m.set(norm(d), s);
  return m;
}
function names(dir: string): { id: string; data?: any }[] { try { const j = JSON.parse(fs.readFileSync(path.join(dir, "builder_names.json"), "utf8")); return (Array.isArray(j.patches) ? j.patches : []).map((p: any) => ({ id: String(p?.id ?? ""), data: p?.data })); } catch { return []; } }

export const isFreeSizePatch = (id: string): boolean => id.startsWith(FREE_ID);
/** "" = these numbers can be played, else what is wrong with them */
export function freeProblem(place: string, sizes: Record<string, number>): string {
  const p = ALL[place], f = FREE_PLACES[place]; if (!p || !f) return `${place} has no own numbers of clubs`; const l = own(p); let sum = 0;
  for (const d of Object.keys(sizes)) if (!l.includes(d)) return `the number of clubs of ${d} cannot change`;
  for (const d of l) { const n = sizes[d] ?? FREE[d].clubs, { min, max } = FREE[d]; if (!Number.isInteger(n) || n < min || n > max) return `${d} can have ${min} to ${max} clubs`; sum += n; }
  if (f.exactly && sum !== f.exactly) return `the divisions of ${place} must have ${f.exactly} clubs together, and now have ${sum}`;
  if (f.atMost && sum > f.atMost) return `the divisions of ${place} can have ${f.atMost} clubs together, and now have ${sum}`; return "";
}
/** the two rows of one round for the loop: its number, day, month, year, weekday and how often it is asked for (midweek 2), then "no fixed days for the television" */
const rowHex = (i: number, t: string) => { const w = parseInt(t.slice(6, 8), 16); return hex(i, 1) + t + (w === 5 || w === 6 ? "01" : "02") + hex(0x40 | i, 1) + "00ffffff00"; };
/** the bytes of one division with n clubs */
function divisionBytes(d: string, n: number): SwapPatch["bytes"] {
  const f = FREE[d]; if (n === f.clubs) return []; const r = rounds(n), t = f.dates[n]; let rows = "";
  for (let i = 0; i < t.length; i += 8) rows += rowHex(i / 8, t.slice(i, i + 8));
  const body = f.code + rows + "ff"; if (body.length > f.old.length || t.length !== r * 8) throw new CMError(`the rounds of ${d} do not fit`);
  return [{ at: f.roundsMem, old: hex(f.rounds * 65, 4), new: hex(r * 65, 4) }, { at: f.roundsAt, old: hex(f.rounds, 2), new: hex(r, 2) }, { at: f.tableMem, old: hex(f.clubs * 59, 4), new: hex(n * 59, 4) }, { at: f.clubsAt, old: hex(f.clubs, 2), new: hex(n, 2) }, { at: f.at, old: f.old.slice(0, body.length), new: body }];
}
/** the whole change of the exe for own numbers of clubs (file offsets of the original 3.9.68 exe); no bytes = the numbers are those of the game */
export function freeSizeBytes(place: string, sizes: Record<string, number>): SwapPatch["bytes"] {
  const why = freeProblem(place, sizes); if (why) throw new CMError(why); const l = own(ALL[place]), n = (d: string) => sizes[d] ?? FREE[d].clubs, out = l.flatMap(d => divisionBytes(d, n(d))); if (!out.length) return out;
  const sum = l.reduce((a, d) => a + n(d), 0), put = (at: number, was: number, now: number, len: number) => { if (was !== now) out.push({ at, old: hex(was, len), new: hex(now, len) }); };
  if (place === "Greece") { l.forEach((d, i) => put([0x4283c1, 0x4283cf][i], 14, n(d), 1)); for (const at of [0x1e9b61, 0x1e9b88]) put(at, 16, 44 - sum, 1); if (sum === 44) out.push({ at: 0x1e9b75, old: "8b8f", new: "eb14" }); }   // clubs that stay at the start; clubs of the lower divisions in the Greek Cup of 44; its loop always took one of them, so with none it is jumped over
  if (place === "Portugal") for (const at of [0x3ce2fa, 0x3ce3a8]) put(at, 768, (164 - sum) * 6, 4);   // the cup of 164
  if (place === "Italy") { put(0x23fb1a, 5, 6, 1); put(0x242a70, 0x6a, 0xc3, 1); }   // Italian Cup: the next club of Serie C1; the real fixtures of 2001-02 are for 18 clubs
  return out;
}
function freePatch(place: string, nation: string, sizes: Record<string, number>, name: (d: string) => string) {
  const l = own(ALL[place]), full = Object.fromEntries(l.map(d => [d, sizes[d] ?? FREE[d].clubs])); return { id: FREE_ID + place, note: `${nation}: ${l.map(d => `${name(d)} ${full[d]}`).join(", ")} clubs`, bytes: freeSizeBytes(place, full), sizes: full, data: full };
}

class Work {
  db: Database; cc: Buffer; /** the name the exe looks for -> row */ comps = new Map<string, number>(); count = new Map<number, number>(); on: Set<string>; free = new Map<string, Record<string, number>>();
  constructor(dir: string) {
    const j = readJournal(dir); if (j) throw new CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`);
    this.db = new Database(dir); if (this.db.problems.length) throw new CMError("the database is damaged: " + this.db.problems.join("; "));
    const f = path.join(dir, "club_comp.dat"); if (!fs.existsSync(f)) throw new CMError("club_comp.dat is not in the database folder"); this.cc = fs.readFileSync(f);
    for (let i = 0; (i + 1) * CO <= this.cc.length; i++) { const n = norm(CONFIG.originalName("comp", decodeText(this.cc, i * CO + 4, 51))); if (!this.comps.has(n)) this.comps.set(n, i); }
    for (let c = 0; c < this.db.nDom; c++) this.count.set(this.div(c), (this.count.get(this.div(c)) ?? 0) + 1);
    const l = names(dir); this.on = new Set(sizedPlaces(l.map(p => p.id)));
    for (const p of l) if (isFreeSizePatch(p.id) && p.data && ALL[p.id.slice(FREE_ID.length)]) this.free.set(p.id.slice(FREE_ID.length), p.data);
  }
  div(c: number): number { return this.db.cbuf.readInt32LE(c * CLUB + S.C_DIV); }
  nat(c: number): number { return this.db.cbuf.readInt32LE(c * CLUB + S.C_NATION); }
  rep(c: number): number { return this.db.cbuf.readInt16LE(c * CLUB + S.C_REP); }
  id(name: string): number { return this.comps.get(norm(name)) ?? -1; }
  name(id: number): string { return id < 0 ? "" : decodeText(this.cc, id * CO + 4, 51); }
  /** the nation that plays in this place, -1 = the database lacks a division */
  holder(p: Place): number { const ids = p.tiers.flat().map(([d]) => this.id(d)); if (ids.some(i => i < 0)) return -1; const n = this.cc.readInt32LE(ids[0] * CO + 93); return ids.every(i => this.cc.readInt32LE(i * CO + 93) === n) ? n : -1; }
}
/** the nations whose league sizes can change */
export function sizeChoices(dir: string): SizeChoice[] {
  const w = new Work(dir);
  return Object.entries(ALL).map(([place, p]) => {
    const n = w.holder(p), lost = p.tiers.flat().find(([d]) => w.id(d) < 0);
    const divisions = p.tiers.flat().filter(([, a]) => a !== null).map(([d, normal, size, game]) => ({ name: w.name(w.id(d)) || d, clubs: w.count.get(w.id(d)) ?? 0, normal, size, game: game ?? normal }));
    const f = FREE_PLACES[place], free = f ? { divisions: own(p).map(d => ({ key: d, name: w.name(w.id(d)) || d, game: FREE[d].clubs, min: FREE[d].min, max: FREE[d].max })), exactly: f.exactly ?? 0, atMost: f.atMost ?? 0, now: w.free.get(place) ?? null } : null;
    return { place, nation: n < 0 ? place : w.db.nationName(n), season: PLACES[place] ? p.season ?? "1980-81" : "", divisions, free, on: w.on.has(place), why: n >= 0 ? "" : lost ? `the database does not have the competition "${lost[0]}"` : "its divisions belong to different nations" };
  });
}

/** clubs that a division has in the database: a Greek division of 14 clubs waits with the 16 of the original database when nothing changes */
const wanted = (place: string, on: boolean, free: Record<string, number> | undefined, d: string, normal: number | null, size: number | null): number | null => (!on ? normal : !free ? size : FREE[d] && freeSizeBytes(place, free).length ? free[d] ?? FREE[d].clubs : normal);
/** moves the clubs of one place, in memory */
function deal(w: Work, { place, on, sizes: free }: SizeArgs): SizeReport {
  const p = ALL[place]; if (!p) throw new CMError(`the league sizes of "${place}" cannot change`);
  const nat = w.holder(p); if (nat < 0) throw new CMError(`the database lacks a division of the league of ${place}: make the database fit the game first (Adapt To CM0102 in CM Database Tool)`);
  const nation = w.db.nationName(nat), all = Array.from({ length: w.db.nDom }, (_, c) => c), from = new Map<number, number>(), before = new Map(w.count), known = new Set(p.tiers.flat().map(([d]) => w.id(d)));
  const side = (c: number) => reserveSide(w.db.clubNames[c]), at = (d: number) => w.count.get(d) ?? 0;
  const best = (l: number[]) => l.filter(c => !side(c)).sort((a, b) => w.rep(b) - w.rep(a) || a - b), inDiv = (d: number) => all.filter(c => w.div(c) === d);
  const move = (c: number, to: number) => { const f = w.div(c); if (!from.has(c)) from.set(c, f); w.count.set(f, at(f) - 1); w.count.set(to, at(to) + 1); w.db.cbuf.writeInt32LE(to, c * CLUB + S.C_DIV); };
  const tiers = p.tiers.map(t => t.map(([d, normal, size]) => ({ id: w.id(d), want: wanted(place, on, free, d, normal, size) })));
  let lower = p.lower.map(d => w.id(d)).filter(d => d >= 0); if (!lower.length) lower = [w.id("A Lower Division")].filter(d => d >= 0);
  const below = (t: number) => tiers[t + 1] ?? lower.map(id => ({ id, want: null as number | null }));
  tiers.forEach((tier, t) => {
    for (const d of tier) {
      if (d.want === null) continue;
      while (at(d.id) > d.want) {   // the weakest club goes to the division below that has most room
        const l = best(inDiv(d.id)), all0 = inDiv(d.id).filter(side), c = all0[all0.length - 1] ?? l[l.length - 1], to = below(t).slice().sort((a, b) => (at(a.id) - (a.want ?? 0)) - (at(b.id) - (b.want ?? 0)))[0];
        if (!to) throw new CMError(`there is no division below ${w.name(d.id)} for the clubs that leave it`); move(c, to.id);
      }
      while (at(d.id) < d.want) {   // the best club of the division below comes up, from the one that has most clubs
        let l: number[] = []; for (const b of below(t).slice().sort((a, b) => (at(b.id) - (b.want ?? 0)) - (at(a.id) - (a.want ?? 0)))) { l = best(inDiv(b.id)); if (l.length) break; }
        if (!tiers[t + 1]) { l = best(all.filter(c => w.nat(c) === nat && !known.has(w.div(c)))); }   // below the last tier: any other club of the nation
        for (let u = t + 2; !l.length && u <= tiers.length; u++) l = tiers[u] ? best(tiers[u].flatMap(x => inDiv(x.id))) : best(all.filter(c => w.nat(c) === nat && !known.has(w.div(c))));
        if (!l.length) throw new CMError(`${nation} has too few clubs: ${w.name(d.id)} needs ${d.want} and has ${at(d.id)}`); move(l[0], d.id);
      }
    }
  });
  const divisions = tiers.flat().map(d => ({ name: w.name(d.id), before: before.get(d.id) ?? 0, after: at(d.id) })), fixed = p.tiers.flat().filter(([, a, b]) => a !== b);
  const moves = [...from].filter(([c, f]) => w.div(c) !== f).map(([c, f]) => ({ club: w.db.clubNames[c], from: w.name(f), to: w.name(w.div(c)) }));
  if (on && free) { const patch = freePatch(place, nation, free, d => w.name(w.id(d))); return { place, nation, on: patch.bytes.length > 0, divisions, moves, id: patch.id, patch, drop: ID + place }; }
  return { place, nation, on, divisions, moves, id: ID + place, drop: FREE_ID + place, patch: { id: ID + place, note: `${nation}: ${fixed.map(([d, , s]) => `${w.name(w.id(d))} ${s}`).join(", ")} clubs`, bytes: p.bytes } };
}
function check(w: Work, list: SizeArgs[]): void {
  if (!list.length) throw new CMError("choose at least one nation"); const seen = new Set<string>();
  for (const a of list) { if (seen.has(a.place)) throw new CMError(`${a.place} is there twice`); seen.add(a.place);
    if (a.on && a.sizes) { const why = freeProblem(a.place, a.sizes), now = w.free.get(a.place); if (why) throw new CMError(why); if (now && own(ALL[a.place]).every(d => (a.sizes![d] ?? FREE[d].clubs) === now[d])) throw new CMError(`${a.place} has these league sizes already`); continue; }
    if (a.on && ALL[a.place] && !PLACES[a.place]) throw new CMError(`${a.place} has no sizes of a season`); if (w.on.has(a.place) === a.on && a.on) throw new CMError(`${a.place} has these league sizes already`); }
}
/** what would change; nothing is written */
export function previewSizes(dir: string, list: SizeArgs[]): SizeReport[] { const w = new Work(dir); check(w, list); return list.map(a => deal(w, a)); }
/** Moves the clubs, in one write. The caller puts the changes of the exe (`patch`) with the others, or takes them out when `on` is false. */
export function writeSizes(dir: string, list: SizeArgs[]): { reports: SizeReport[]; backup: string } {
  const w = new Work(dir); check(w, list); const reports = list.map(a => deal(w, a)); let backup = "";
  if (reports.some(r => r.moves.length)) { w.db.dirty.add("club.dat"); backup = w.db.save() ?? ""; }
  const c = new Work(dir);
  for (const a of list) for (const [d, normal, size] of ALL[a.place].tiers.flat()) { const want = wanted(a.place, a.on, a.sizes, d, normal, size), n = c.count.get(c.id(d)) ?? 0; if (want !== null && n !== want) throw new CMError(`verification failed (${c.name(c.id(d))} has ${n} clubs instead of ${want}) - restore the backup ${backup}!`); }
  return { reports, backup };
}
