import type { SwapPatch } from "./swap";
export declare const SEASON_FIRST = 1965, SEASON_LAST = 2000;
/** the numbers of clubs of a season (1980 = 1980-81) by the names the original exe looks for, null = none */
export declare function seasonSizes(place: string, year: number): Record<string, number> | null;
export interface SizeFree {
    divisions: {
        key: string;
        name: string;
        game: number;
        min: number;
        max: number;
        meets: Record<string, number>;
        counts: boolean;
    }[]; /** the seasons from 1965-66 on, in order: the numbers in the order of `seasonDivisions` (null = none, `why` says it) */
    seasonDivisions: {
        key: string;
        name: string;
    }[];
    seasons: {
        year: number;
        sizes: number[] | null;
        why: string;
    }[]; /** the season whose numbers wait now */
    season: number | null; /** together exactly / at least / at most so many clubs, 0 = no rule */
    exactly: number;
    atLeast: number;
    atMost: number; /** the numbers that wait for the exe, null = none */
    now: Record<string, number> | null;
}
export interface SizeDivision {
    name: string;
    clubs: number; /** clubs that the game needs in the original exe / with the other size; null = no fixed number */
    normal: number | null;
    size: number | null; /** clubs that play in the original game */
    game: number | null;
}
export interface SizeChoice {
    place: string; /** the nation that plays in it now */
    nation: string; /** the season of the other sizes, "" = there are none */
    season: string;
    divisions: SizeDivision[]; /** the exe that waits has the other sizes */
    on: boolean; /** why it cannot be changed, "" = it can */
    why: string; /** null = no own numbers here */
    free: SizeFree | null;
}
export interface SizeArgs {
    place: string; /** true = sizes of 1980-81, false = sizes of the original game */
    on: boolean; /** own numbers of clubs (with `on`): division, by the name the original exe looks for -> clubs; the others keep those of the game */
    sizes?: Record<string, number>; /** the season that `sizes` come from, for the window */
    season?: number;
}
export interface SizeMove {
    club: string;
    from: string;
    to: string;
}
export interface SizeReport {
    place: string;
    nation: string;
    on: boolean;
    divisions: {
        name: string;
        before: number;
        after: number;
    }[];
    moves: SizeMove[];
    patch: SwapPatch & {
        sizes?: Record<string, number>;
        data?: unknown;
        season?: number;
    };
    id: string; /** the other kind of size change of this place, which has to go */
    drop: string;
}
/** true for the exe changes that belong to league sizes */
export declare const isSizePatch: (id: string) => boolean;
/** the places whose sizes are changed, from the ids of the exe changes that wait */
export declare const sizedPlaces: (ids: string[]) => string[];
/** how many clubs the league code needs in each changed division, by the name the original exe looks for (for CONFIG.divisionClubs) */
export declare function changedSizes(places: string[]): Map<string, number>;
/** how many clubs the league code has in each changed division, from the exe changes that wait: the sizes of a season and own numbers */
export declare function sizesNow(patches: {
    id: string;
    data?: unknown;
}[]): Map<string, number>;
export declare const isFreeSizePatch: (id: string) => boolean;
/** "" = these numbers can be played, else what is wrong with them */
export declare function freeProblem(place: string, sizes: Record<string, number>): string;
/** the whole change of the exe for own numbers of clubs (file offsets of the original 3.9.68 exe); no bytes = the numbers are those of the game */
export declare function freeSizeBytes(place: string, sizes: Record<string, number>): SwapPatch["bytes"];
/** which own numbers of clubs a game exe holds, place by place: the exe says how many clubs a division has, and every byte that belongs to these numbers has to be there. `loose` = places in the file that may
 *  hold another value (the points for a win) */
export declare function freeSizesIn(exe: Uint8Array, loose?: (at: number) => boolean): {
    place: string;
    sizes: Record<string, number>;
    bytes: SwapPatch["bytes"];
}[];
/** the nations whose league sizes can change */
export declare function sizeChoices(dir: string): SizeChoice[];
/** what would change; nothing is written */
export declare function previewSizes(dir: string, list: SizeArgs[]): SizeReport[];
/** Moves the clubs, in one write. The caller puts the changes of the exe (`patch`) with the others, or takes them out when `on` is false. */
export declare function writeSizes(dir: string, list: SizeArgs[]): {
    reports: SizeReport[];
    backup: string;
};
