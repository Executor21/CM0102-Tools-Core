import { Database } from "./database";
export type KeyKind = "nation" | "comp" | "award" | "club" | "colour" | "continent";
/** the game's code (not its load) finds a record by this long name (the 17 "code" names of Bosman Edition) */
export declare function isCodeName(kind: KeyKind, name: string): boolean;
/** the game looks this long name up */
export declare function isKeyName(kind: KeyKind, name: string): boolean;
/** Builder 1.6: a rename of a name the exe looks up is allowed while a new exe with the new name is made (`orig` = the name the original exe looks for) */
export declare function withKeyRename<T>(orig: string, fn: () => T): T;
export declare function renameProblem(kind: KeyKind, oldName: string, newName: string): string | null;
export declare function assertRename(kind: KeyKind, oldName: string, newName: string): void;
/** fewest clubs a division must have (0: any number) */
export declare function minClubs(divisionName: string): number;
/** the towns that count as Leinster for the game (0x6399c0): the stadium's city begins with "Dubl" or is one of these */
export declare function cityInLeinster(name: string): boolean;
/** Premier and First Division clubs of Leinster that the Leinster Senior Cup needs, no more and no less (0x636a80) */
export declare const LEINSTER_CLUBS = 12;
export declare function divisionCounts(db: Database): Map<number, number>;
/** the error when a club leaves division `from` for `to`, or null. `counts` are the counts before the move. */
export declare function divisionMoveProblem(db: Database, club: number, from: number, to: number, counts?: Map<number, number>): string | null;
/** What is wrong with the divisions after all of these moves together (club -> new division). Clubs that change places are fine.
 *  `clubs` = moves that can be left out to put it right. */
export declare function divisionProblems(db: Database, moves: Map<number, number>): {
    text: string;
    clubs: number[];
}[];
export declare const CONFERENCE_MAX = 22;
/** the names of the "code" keys of Bosman Edition (found by name by the game's code, no box at the load) that no record holds */
export declare function codeNameProblems(have: NameSources): string[];
export interface NameSources {
    nation: string[];
    comp: string[];
    club: string[];
    award: string[];
    colour: string[];
    continent: string[];
}
/** keys that no record holds (the game would stop at its start) and divisions below their fixed count */
/** exeNames: for each key slot (by its index in KEY_SLOTS), the names that the database's own exe looks for there
 *  (lower case; empty = it does not look for that key), when the database comes with a changed exe */
export declare function gameRuleProblems(db: Database, have: NameSources, exeNames?: string[][] | null): {
    missing: string[];
    short: string[];
    notInExe: string[];
    renamed: number;
};
