export declare const HISTORY_TIDS: [string, number, number][];
type Tables = Record<string, Buffer>;
/** the years of the winners of competitions go back or forward */
export declare function moveWinners(F: Tables, years: number): number;
/** Takes out the winners after the start in July of `year`. In CM0102 the season 1993-94 is the year 1994; some databases write 1993: a competition whose
 *  winners fit the CM0102 database one year lower ends one year earlier. A national competition or award that has only later rows keeps the oldest, as last year's:
 *  without any holder the game stops (fifa_confed..cpp 881). A club competition gets its winners from the CM0102 database afterwards. Returns the rows taken out, by table. */
export declare function dropLaterWinners(F: Tables, year: number, clean: Tables): Map<number, number>;
export {};
