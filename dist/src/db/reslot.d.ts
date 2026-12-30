export interface ReslotCtx {
    F: Record<string, Buffer>;
    gameData: string;
    report: string[];
    changed: Set<string>;
    nationName: string[];
    playable: (nation: string) => boolean;
    addNewClubs: (list: {
        name: string;
        nation?: string;
    }[]) => number;
    /** nations that keep the earlier steps of Adapt (Brazil: state leagues, USA: the twelve MLS clubs, Japan keeps its shared-league logic) */
    skip: Set<string>;
    /** gives clubs of the CM0102 database for the places that stay free; without it they get a made name */
    real?: (nation: string, league: string, state?: string) => {
        name: string;
        put: (club: Buffer, row: number) => void;
    } | undefined;
    /** the database folder (stadium.dat and city.dat: where a club plays) */
    dir?: string;
}
export interface ReslotResult {
    nations: number;
    assigned: number;
    fillers: number;
    cleared: number;
}
export declare function reslot(c: ReslotCtx): ReslotResult;
/** For a finished database folder: every league place of the clean exe (for the nations the database plays) with its club count against what the clean database has. */
export declare function slotReport(outDir: string, gameData: string, nations: string[]): {
    nation: string;
    league: string;
    have: number;
    want: number;
}[];
