import { Database } from "./database";
export type LoadLevel = "stop" | "warn" | "info";
export interface LoadCheck {
    id: string;
    title: string;
    items: string[];
    fix: string | null;
    info: string;
    level: LoadLevel;
}
export interface LoadContext {
    /** the database comes with its own (changed) game exe: the checks that depend on the original exe become warnings */
    ownExe?: boolean;
    exeNames?: string;
    /** number of keys the database renamed that its own exe looks for under the new name */
    renamedKeys?: number;
}
/** the ids that stop a new game and that the Builder runs before every save */
export declare const LOAD_CHECKS_BEFORE_SAVE: string[];
export declare function historyKeyProblems(db: Database): string[];
export declare function historyMoreProblems(db: Database): string[];
/** gives every competition that lacks a winner one history row (the same rule as Adapt's HISTORY step: the clubs of highest reputation of its division, nation or continent) */
export declare function fixHistoryWinners(db: Database, which: "hist_key" | "hist_more", /** year of the new rows (Import History: before the start of the game) */ year?: number): {
    added: number;
};
export declare function euroCfgClubProblems(db: Database, cfg: Buffer | null): string[];
export declare function nationalTeamProblems(db: Database): string[];
export declare function nationNoClubsProblems(db: Database): string[];
export declare function coachSlotProblems(db: Database): string[];
export declare function brazilStateProblems(db: Database): string[];
export declare function mlsProblems(db: Database): string[];
export declare function japanCupProblems(db: Database): string[];
export declare function sizeOpenNotes(db: Database): string[];
export declare function englishRepProblems(db: Database): string[];
/** raises those clubs to 1000, the reputation that Adapt gives its English fillers */
export declare function fixEnglishRep(db: Database): number;
export declare function neutralRefProblems(db: Database): string[];
/** nations with more than 500 people (the game makes up no players for them, 0x90dae0) and fewer than 15 players for the senior side */
export declare function seniorShortProblems(db: Database): string[];
export declare function conferenceProblems(db: Database): string[];
/** the game looks at the low byte of the reputation only and then prints the number as a text (0x536295) */
export declare function nationReputationProblems(db: Database): string[];
/** the Leinster Senior Cup takes exactly 12 Premier and First Division clubs of Leinster (0x636a80); null: the leagues are not there */
export declare function leinsterClubs(db: Database): number | null;
export declare function leinsterProblems(db: Database): string[];
export declare function europeTooManyProblems(db: Database): string[];
/** "[" and "{" start a grammar mark in the English game (0x66f981) */
export declare function bracketNameProblems(db: Database): string[];
export declare function longCommonNameProblems(db: Database): string[];
/** people whose first or second name is the text "?" (written by the Time Machine of older versions for a name that nobody knows): the game shows "Davlakos, ?" */
export declare function questionNames(db: Database): number[];
/** Writes the names of a person of whom only one name is known the way the databases of SI do ("Carlita": no first name, second name and common name the same).
 * The game shows a common name alone; without one it writes "second, first". The common name gets no nation, so no new player is given it. */
export declare function writeNames(db: Database, rec: Buffer, at: number, x: {
    first: string;
    second: string;
    common: string;
}, nation: number): void;
/** the people of questionNames are shown with the name that is known; the "?" itself is given to no new player */
export declare function fixQuestionNames(db: Database): number;
/** all the load checks of the guide, in the order of the guide's table */
export declare function loadChecks(db: Database, dir: string, ctx?: LoadContext): LoadCheck[];
