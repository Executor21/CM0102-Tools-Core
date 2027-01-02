# Changelog — cm0102-core

## 4.0.0
- **Fix, start years from 2026 on: the next World Cups have a host.** The exe keeps a list of 57 editions of the tournaments (World Cups 1998 to 2026 and so on), and an edition moves on by 32 years only on a 1 January that is played. A game that started in 2026 made the World Cup of 2030 without a host, one place stayed empty and the game stopped in November 2029 (`world_cup..cpp 1110`, found by Lucas Pacheco in Competition Hub). The list begins at the start year now, for every tournament in it.
- **The real hosts** of the World Cups 2006 to 2034 and the European Championships 2004 to 2032, in every game that starts after 2001. The game takes one or two hosts: 2026 United States and Mexico, 2030 Spain and Portugal, 2028 England and the Republic of Ireland; 2020 is in England, where its final was. A start in 2025 has the United States alone.
- `exe/data/hosts.json` and `tools/hosts.py` (new): the code that reads the list, and the list of the original exe. The tool runs the original code beside ours: with the original list both give the same table.
- `hostsRight`, `writeHosts`, `hostRows`, `yearBytes` in `startyear.js`; `inspect` has `hostsRight`, so a program can give an exe of an older version the new list.
- **Qualifiers for the nations of an older year** (`db/qualifiers.ts`): `hideNations` takes nations that did not exist yet out of Europe and Asia, and `qualifiersPatch` gives the exe the numbers that fit. 30 to 40 nations of Europe play in groups of 3 and 4 with six match days, 50 (1992) in groups of 5 and 6, and Asia can have 40. The method is that of the old databases 65-66, 77-78 and 84-85 (Cam F, bruebous, guidocimm, davdav, Nick+Co, Tapani); the size of each group is worked out by our own 45 bytes, so any of these numbers fits. `CONFIG.zoneNeed` tells the checks.
- `hostBytes(2001)` gives the list with the real hosts for a game that starts in 2001 too, for a program that offers it as a patch. A start year of 2001 itself stays as it was.
- Qualifiers for fewer nations in Europe: a career from such a year stopped in June 2001 with `uefa_seeding..cpp 645`, because the seeds of 2001 have three nations by name. They are made as in every other year now.
- `createBlank`: `keepStaff` takes only the players out (`keepPlayers` takes only the staff out), `eraseCareers` and `eraseOfficials` empty those tables also when the people stay.
- Adapt: the code that hides closed leagues on the start screen stands at another place of the exe. Before, `Enable Coloured Attributes` and `Enable Idle Sensitivity` of CM0102Patcher could not go into such an exe, because they use the same bytes.
- League sizes, English Conference with 23 or 24 clubs: the FA Cup kept room for 22 of them and could draw a club twice. Its next list begins 8 bytes later now.
- Adapt, original games with `fillLeagues`: a competition that is decided after July (American and Swedish leagues, European Super Cup, Intercontinental Cup) gets winners only up to the year before the start. Before, the start year could stand twice in its history.
- `qualifiersFor(europe, asia)` gives the same bytes without a database, and `qualifiersIn(exe)` says which numbers an exe has. The class `World` of `db/worldio.ts` is exported, for programs that want the columns of a kind.
- **No made-up winners for competitions that the game never asks about** (Recopa, African Super Cup, leagues of nations that cannot be played and so on, 110 in all). `fixHistoryWinners` and Import History gave each of them a holder from the year before the start, also when the competition began later. The check `hist_more` does not ask for them any more.
- **Start years 1994 and 1995: the Asian qualifiers for the World Cup are played in the same years as the others.** They began in the start year itself, and the play-off against a European nation in 1999 had no opponent (`Database..cpp 13126`).
- Tests: `test/db/hosts40.test.ts`, `test/db/qualifiers40.test.ts`.

## 3.9.0
- **League Sizes: own numbers of clubs in 12 more nations, 17 in all.** New: Germany (16 to 20 and 14 to 24), France (18 to 20 and 18 to 22), Holland (14 to 20 and 14 to 22), Belgium (14 to 20 twice), Turkey (14 to 20 and 16 to 20), Russia (14 to 20 and 16 to 24, 34 together or more), Croatia (12 to 18, groups of 14 to 18, 48 together or more), Scotland (First, Second and Third Division 8 to 14, 30 to 38 together), Northern Ireland (8 to 16 twice, 20 to 32 together), Sweden (10 to 18), Denmark (8 to 16, 12 to 18, 12 to 18), Japan (Second Division 12 to 22). Italy goes up to 20 clubs, the Spanish Second Division takes 18 to 22 and the English Conference 20 to 24.
- **The numbers of every season from 1965-66 to 2000-01** (`db/seasonsizes.json`, `seasonSizes(place, year)`), for 15 nations. They are written like own numbers; `SizeChoice.free.seasons` lists them, and says why a season has none. `SizeArgs.season` is kept with the change of the exe. Scotland gets the leagues of its seasons whole, with the Premier Division of 10 clubs.
- The cups follow in every nation: the fixed places for clubs of the lower divisions, the Italian Cup with more than 18 clubs in Serie A, the Scottish League Cup, the periods of the Dutch and Belgian Second Divisions (with an odd number of clubs one game less counts for a period, else the season never ends), the two groups of Croatia that are divided anew every summer, the Belgian play-off of the third last club, the league of reserve sides in France.
- In Denmark, Northern Ireland, Scotland, Japan and Croatia the clubs meet two, three or four times, by the number of clubs (`free.divisions[].meets`).
- `sizesNow(patches)`: how many clubs every changed division has now; `cupChoices` and `germanCupFilling` take it, so the German Cup fits own numbers too. A list of places works as before.
- `freeSizesIn(exe)`: which own numbers a game exe holds.
- Tests: `test/db/sizes39.test.ts`.

## 3.8.0
- **League Sizes: own numbers of clubs** in Greece (10 to 24 in both divisions, 44 together), England (20 to 24 in four divisions, 92 together), Portugal (10 to 24 in the first two), Spain (10 to 22 in the first) and Italy (14 to 18 in Serie A). `SizeArgs.sizes` holds the numbers by the name that the original exe looks for, `SizeChoice.free` says what is possible, and the change of the exe has the id `free-size:<Place>`. `freeProblem` and `freeSizeBytes` are there for programs that only read an exe. A report says with `drop` which other size change of the place has to go: a season and own numbers write the same places.
- `db/freesizes.json` (new): for each division the places in the exe, the loop that reads the rounds from a table, and the dates of the rounds for each number of clubs. Made and checked by `genfree.py` of our Game Test Harness for the start years 1950 to 2060: right number of rounds, no write past the memory block, three days or more between two rounds (two in England, where the original has two as well).
- The cups follow: the clubs of the lower divisions in the Greek Cup and the Portuguese Cup (with 44 clubs in the two Greek divisions its loop, which always took one lower club, is jumped over), and the Italian Cup takes the next club of Serie C1 when Serie A is smaller.
- `sizeChoices` lists Spain and Portugal too; their `season` is empty, because only own numbers exist there. Programs that show only the sizes of a season must leave out places without one.
- Tests: `test/db/sizes38.test.ts`.

## 3.7.0
- **Fix, start years 2005, 2009, 2013, 2017, 2021 and 2025: the guard knows the bytes of the first World Cup** (`exe/data/pristine.json`). Since 3.5.0 `setStartYear` also writes the nations of that World Cup, but the list of the original bytes did not have those places. Every program that asks the guard first (CM Start Year, the patch pages) took them for the code of somebody else and left the whole start year out.
- **People of whom only one name is known** (`writeNames`): the known name is also their common name, as in the databases of SI, so the game shows "Davlakos" and not "Davlakos, ?". New check `names_question` with a repair for databases that have the "?" already.
- Tests: `test/db/names37.test.ts`; `test/db/guard37.test.ts` writes every start year on the original exe and on an exe of an older version and asks the guard.

## 3.6.0
- **Import History, `told`**: how the original database counts the years of a competition, for those with too few rows to find it out (Hong Kong Junior Challenge Shield has two). A database whose years are all moved is noticed by its other competitions.
- **Start years before 1970: the made-up last holder of the English FA Trophy and the Conference Cup is a club of the Conference**, not the best club of England (`fixHistoryWinners`, `adaptApply`). With Manchester United there the FA Cup had that club twice, and with an English club in the Club World Championship `eng_fa_cup.cpp` wrote one club past its 152 (season 1969-70).
- Import History: an award without any winner takes the newest year of the file too. Before, that year was always kept for a last winner, and there was none.

## 3.5.0
Found by taking the databases of Nick, Saturn and Tapani to their real seasons (2008 to 2026).
- **`player_setup.cfg`: the last year that the game reads is nine years after its start** (`setupYears`), not always 2010. The exe of another start year has its own number at all seven places (0x7a3d62, 0x7a3fcf, 0x7a4222, 0x7a4842, 0x7a4cb2, 0x7a4f66, 0x7a4f9e); the first year stays 1980. Before, a database with the start year 2020 lost thousands of good loans and future transfers as "lines that the game skips".
- **Start year 2005, 2009, 2013, 2017, 2021 and 2025: the first World Cup has its 32 real nations**, the real holder and the real host (`data/firstworldcup.json`, `tools/firstworldcup.py`). The game makes the running qualifiers up at the start and they do not fill the list: it stopped at `world_cup..cpp 1438`, had some nations twice and took the rest from the start of the alphabet. In 2026 there were 48 nations: the game has the 32 of the knockout stage, with Iran and South Korea for Cape Verde and Congo DR.
- **`adaptApply`: the French League Cup finds its clubs at every start year.** At a start in 2001 it takes 16 clubs that stay in the National, at any other start 14 and two that came up. October 2026 has only one of these, and stopped at `fra_lge_cup..cpp 73` when it started in 2026. Before, this was looked at only for old seasons.
- `edHistoryDelete`, only bad years: counts from the start year too (at 2001 nothing changes: before 1950 and after 2001).
- Test: "loans and future transfers of a game that starts in 2020" in `test/db/startyear25.test.ts`.

## 3.4.0
Found by Tasos in a game of Saturn v7: the Confederations Cup was played by the clubs of a Belgian and Northern Irish group.
- **`adaptApply`: a competition of national teams never takes a row of the club competitions.** The exes of Saturn v4 to v9 look for "Northern Irish Group C" where CM0102 looks for "Confederations Cup". Adapt believed the exe, gave that name to the club competition, and the game stopped at `fifa_confed..cpp 881` or showed clubs under Competitions, International. Now the row of the national competitions gets the name.
- Saturn v5 to v9 use the CONCACAF Gold Cup as the Asian Games. The renamed row had the American winners of the Gold Cup; it gets the winners of the CM0102 database.
- Rows of `nation_comp_history.dat` are numbered after those of the clubs again whenever they change (Saturn v7 had numbers twice), and `index.dat` has their new count.
- Test: "Saturn v7: the Confederations Cup is one of national teams" in `test/db/fityears.test.ts`.

## 3.3.0
Found by taking the 38 databases of the patches and of the older seasons to a new game.
- **`adaptApply`, options `startYear` and `winnersBy`** (`db/fityears.ts`, new: `moveWinners`, `dropLaterWinners`). `winnersBy` moves the winners of competitions by so many years: the exe of the Saturn patches moves the dates while the game loads, so its winners are in real years next to people of 2001. `startYear` takes out winners, national winners and awards after the start. A competition whose winners fit the CM0102 database one year lower (1993 for 1993-94) ends one year earlier. A national competition or award that has only later rows keeps its oldest, because without any holder the game stops (`fifa_confed..cpp 881`).
- Made winners never go past `startYear`: one stray row of 2001 gave every competition of an old database made winners up to 2001.
- "Netherlands" becomes Holland before a missing nation is added. The Saturn databases got a second, empty Holland, and the game stopped at `hol_prm..cpp 74`.
- "NIFL Championship 1" is known as a new name of the Northern Irish League First Division (`nir_first..cpp 80`).
- Old databases: clubs of the American league beyond the twelve MLS places go to the American A-League, and as many of its weakest clubs leave it, so CM 77-78 passes `mls_clubs`.
- Some databases (Saturn v3, v4, v5, v8, v9, October 2024) have a byte or two after the last whole row of the winners. They are left out; before, all new winners came one byte too late and were nonsense.
- With `startYear` before 1992 the Confederations Cup gets a holder (its first winner, as the year before the start), else the game stops at `fifa_confed..cpp 881` (CM 65-66, 70-71, 77-78, 84-85).
- With `startYear` two clubs of the French National count as promoted when nobody came up: the French League Cup finds only 52 of its 54 clubs otherwise (`fra_lge_cup..cpp 73`, the same four databases).
- With `startYear` the last CONCACAF Champions Cup gets a runner-up when it has none (1970): the World Club Championship takes both (`comp_stats..cpp 1664` in CM 70-71 with the United States).
- `playOld` without an exe: the clubs of the Soviet Union stay in `euro.cfg` (header "*Soviet Union" becomes "*Russia").
- `addYouth`: born 16 to 20 years before the start year of the game, not always 1981 to 1985.
- Tests: `test/db/fityears.test.ts`. `test/db/adapt.test.ts` takes its folders from `CM_OLD_GAMES` and `CM_CLEAN_DATA`.

## 3.2.0
- **`adaptApply`, option `fillLeagues`:** CM 98/99, 99/00 and 00/01 for a clean exe with all its leagues. The leagues that the old game did not play (98/99: Finland, Greece, Poland, Turkey, Russia, Croatia, Ireland, Wales, Australia, South Korea) and the Brazilian state leagues are made, so the checks `division_size`, `zone_nations`, `bra_states` and `mls_clubs` pass. The clubs of the database come first, by strength; the free places get clubs of the CM0102 database (name, short name, reputation, no people). Leagues that the old game played stay as they are.
- Competitions without winners get those that the CM0102 database has up to that year, when the clubs are here. Only the rest get one made row, as old databases did.
- A short league takes the strongest clubs of the league below it before it gets empty clubs. Every league of the CM0102 database that is missing is added. Two Swedish second levels become one (16 clubs), one Croatian second level becomes the two groups that the exe plays (32 clubs).
- Competitions whose winners stop years before the others (the Asian cups) get the later ones. The Confederations Cup and the Oceania Nations Cup are national competitions, and the first one has its real winners (without one a start before 2001 stops: `fifa_confed..cpp 881`).
- A club that is only a name in the winners gets the nation of the competition that it won. Without a nation the game cannot give it players (`virtual_staff..cpp 195`).
- Continents with too few nations get the ones that only the CM0102 database has.
- San Jose Clash becomes San Jose Earthquakes when the database has no club of that name, in `player_setup.cfg` and `euro.cfg` too.
- A nation that gets its continent back keeps its city and stadium. Their numbers came from the CM0102 database before and meant other places.
- `setup.ts`: loans and future transfers are judged by the start year of the game, not always by 2001.

## 3.1.0
- **`db/historyio.ts`, new:** `exportHistory` and `importHistoryRows` for the competition, award and career histories, one row of the file for each row of the table. "add" adds and changes, "replace" gives each competition, award or person of the file exactly its rows. Numbers of another database go by name, a file that was not changed writes nothing, and a last winner without a nation is refused. `historyFileKind` tells such a file from a list of real winners for `importHistory`.
- **`db/worldio.ts`, new** (written for CM0102 Nexus): `exportWorld` and `importWorld` for referees, cities, stadiums, club and national competitions and nations, with every field. Referees of another database: a city that is not here stays empty, a row that cannot be used is left out and told.
- **`db/oldimport.ts`, new:** `importOldPeople` and `importOldClubs` bring the Excel or CSV export of CM3 98/99, CM 99/00, CM 00/01 or any other database into the open one. "missing" adds only the people who are not here, "merge" also gives the people who are here the values of the file. People go by name and date of birth, clubs and nations by name (`aliases` for clubs with another name). Somebody with an unknown club or no free place comes without a club, or stays where he is. People who are probably here under another date of birth are left out and listed. `contractYears` moves the contracts. Clubs keep their divisions. A 0 in the file means "not known" and never replaces a value that is known here.
- `db/importer.ts`: option `noPlace: "free"`, `findByName`, `attachPlayers`.
- **CM 98/99 opens.** Its staff.dat has a table of its own (number 8, 20 empty rows) between the people and the non-players. `Database` keeps it apart (`mid`) and writes it back.
- `JOB_NAMES` has every job of the game: 2 Managing Director, 3 General Manager, 4 Director of Football, 7 Reserve Team Manager, 16 Retired Player, 17 Media Pundit are new. `ALL_JOBS` uses the same names (it called 2 Director, 3 Managing Director and 17 Journalist / media) and leaves out 16.
- New check `player_staff`: people with the job Player who have only a coach's data (107 on 3.9.68). `fixPlayerStaff` makes them coaches; those younger than 29 get player data, because the game changes the date of birth of staff of that age. `job_records` does not list them any more. The pure staff export leaves them out.
- `dataFolder` finds the Data folder of a game folder, `dbInfo` says which game it is.
- Tests: `test/db/histories31.test.ts`, `test/db/worldio.test.ts`, `test/db/oldimport31.test.ts`.

## 3.0.0
- **`db/fileids.ts`, new (`FilePairs`):** a number in an import file (club_id, nation1_id, division_id) is used only when it fits the name beside it. The numbers of another database go by the name. Before, people from another database came into the wrong clubs.
- `db/importer.ts`: a staff_id that belongs to somebody else here is not used (`staffIdsOfAnother`), the preferred players of managers are left out when their numbers are those of another database, several clubs with one name need the club_id, a new link never starts from an old number past the last person, a job needs its player or staff data, and the divisions are judged after all rows.
- `db/tools.ts`: `applyCompare` gives new people the club, nation and preferred players of the current database; a club that is not there is reported.
- `db/tablemerge.ts`: all division moves are looked at together (`divisionProblems` in `db/rules.ts`), clubs with the same name are paired by nation.
- `edMerge`, `edMergeMany`: favourite and disliked people, preferred players and awards follow the person who stays. A loan and a transfer in one season both stay.
- Tests: `test/db/links30.test.ts` compares every link before and after on whole databases.

## 2.9.0
- **`db/loadchecks.ts`: seven new checks** from the crash causes that CM0102 Rust 2.2 explains: `fa_cup_conf` (English Conference above 22 clubs), `leinster_cup` (exactly 12 Irish clubs of Leinster), `nation_rep` (reputation that is a multiple of 256), `euro_nations_max` (more than 60 nations in Europe), `senior_short` (senior side of a nation with more than 500 people), `nick_long` (common names of 32 letters or more), `name_brackets` (names with [ or {). `edValidate` shows them too. They have no automatic fix.
- `db/rules.ts`: `cityInLeinster` and `LEINSTER_CLUBS`, used by the check and by `db/reslot.ts`.
- Tests: `test/db/crash29.test.ts`.

## 2.8.0
- **`exe/core/startyear.js`, fix for start years before 1980:** the game leaves out the fixtures of every season before 1980 (0x5ac3da), so no league match was played. The number is now the start year. New: `FIXTURES_FROM`.
- **Fix for start years before 2001:** the first World Cup qualifiers of Europe, South America and Asia (`QUALIFIERS`) move to the first campaign from the start year on, where CM0102Patcher leaves 2004.
- `seasonSites` gives the numbers for a year, `writeSeasons` writes them, `writeOldYears` writes them together with those of `writeLongAgo`. `inspect` returns `seasonsRight`. `undoYear`, `guard.js`, `original.json` and `pristine.json` know them. `writeYear` still writes exactly what CM0102Patcher writes, and years from 2001 on give the same bytes as before.

## 2.7.0
- **`db/links.ts`: the one map of the links.** Every place of every file that holds the number of another record, staff.dat too, checked against schema/schema.json by a test. `moveAllLinks` gives the links to a stadium, city, club or competition their new numbers in the whole database, with `rowsAdded` for an insert and `rowsRemoved` for a delete. `countLinks` says how many point to a record. `db/linkcheck.ts`, `db/adapt.ts` and `db/swap.ts` use it and have no lists of their own.
- **`db/deletes.ts`, new:** `planDelete` says what a delete of clubs, stadiums or cities does and why it cannot be done, without writing. `deleteRows` does it, one or many rows with one backup. A stadium or city in use needs another one in its place (`to`), the people of a club stay without a club (`people: "free"`). Moved here from CM Database Builder, with more reasons to refuse: divisions and cups that would have too few clubs. euro.cfg and player_setup.cfg are in the same backup.
- **Fixed, `db/swap.ts`:** when a swap made new clubs, the rivals of the national teams, the favourite and disliked clubs of people and the club history kept the old numbers of the national teams.
- **`db/onoff.ts`: `brazilCupClosed`.** The Brazilian Champions Cup switched off while Brazil can be chosen closes the game. Adapt writes a warning in its report, and the check has a new finding, `brazil_cup`.
- Tests: `test/db/deletes27.test.ts` compares every link before and after on whole databases, `test/db/brazil27.test.ts`.

## 2.6.0
- **`db/comps.ts` and `db/compsdata.json`, new:** promotion and relegation of 20 nations, and 51 cups. `placeChoices`, `placeOn`, `placePatch` for the first, `cupChoices`, `cupStates`, `cupPatch` for the second. They read who plays where and return the bytes of the exe; no database file changes. For a cup, the function that makes its rounds is written again in its own place as a short loop with a table of 49 bytes a round. No new section, no empty space of the exe is used. Only values that the game was seen to play come out, the rest is refused with a reason.
- `germanCupFilling`: how many clubs of the lower divisions the German Cup takes, from the size of its two divisions and of the cup.
- `db/sizesdata.json`: Germany (Second Division with 20 clubs, season 1981-82). `SizeChoice.season`.
- Tests: `test/db/comps26.test.ts`.

## 2.5.0
- **`db/config.ts`: `startYear`** (2001). The checks (dates of birth, career years, under-21 players), the fixes and the editor count from it, so a database that starts in 1980 is judged as one of 1980. `U21_FIRST_YEAR` is now the function `u21FirstYear()`, `GAME_YEAR` is gone.
- `db/historyimport.ts`: `importHistoryData` takes the rows from memory (`FileData`), for programs that bring their own winners. A competition whose rows begin after the last one of the file is no longer left out. With a start year, a competition between nations that began later keeps one row with the year before the start (the game asks for it: "fifa_confed 881").
- Tests: `test/db/startyear25.test.ts`.

## 2.4.0
- **`db/linkcheck.ts`, new:** `linkChecks` goes through every link of the database files (the places of `db/links.ts` and all others, compared with schema/schema.json by a test) and returns each wrong one with file, record, field, place in the file, value, size of the table, confidence and what the game does with it: past the end of a table (split into links that the game follows, ignores or answers with an error box), award history, clubs and national teams in each other's place, people in the list of a club that is not theirs. `fixLinks` sets the ones that a record can do without to "none".
- **Links that a deletion moved** (Database Builder up to 2.9: city of referees, second stadium, third place of the club competitions): `findShift` recognises them from the nations of all such links together. No false alarm in 57 databases. It cannot say which single link is wrong.
- **Award lines written over each other**, found in the community updates from April 2017 on: the third place holds the start of the next line. Found and cleared.
- `db/validate.ts`: the link checks are part of `edValidate` and `edValidateFix` (one backup with the other fixes). `Check.items` has every finding, not only 25; the link checks also give `links`, `shifts` and `sideEffects`. When a person's player or staff data does not exist, the check says so (`links_box`) instead of stopping with an error.
- **`db/checkreport.ts`, new:** `edCheckReport` writes the result as xlsx or csv, one line for each finding.
- Tests: `test/db/linkcheck24.test.ts`.

## 2.3.0
- **`db/sizes.ts` and `db/sizesdata.json`, new:** league sizes of 1980-81 for England, Greece, Italy, Russia and Croatia. `sizeChoices` says what a database has, `previewSizes` what would move, `writeSizes` moves the clubs (best up, weakest down, no more than needed) and returns the bytes of the exe. The bytes: counts, memory, dates of the rounds (a short loop with a table in the place of the old date calls), Greek, Russian and Croatian Cup, Coppa Italia, no real fixtures of 2001-02 for a Serie A of 16.
- `db/config.ts`: `divisionClubs`, the clubs that a division needs now. `db/rules.ts` (`minClubs`) and `db/swap.ts` (places of a swap) ask it.
- **`db/links.ts`, new:** every place outside staff.dat that holds the number of a stadium, a city or a club, checked against schema/schema.json by a test, and `moveLinks`, which gives them their new numbers after a delete.
- Tests: `test/db/sizes23.test.ts`, `test/db/links23.test.ts`.

## 2.2.0
- **`db/oldnations.ts`, new:** `oldNationChoices` says which old nations a database can bring back, `writeOldNation` does it: change of names with the switched-off row, titles of the national teams by year, clubs, people, cities, officials and competitions of the nations of today, names of competitions and awards, counters, euro.cfg. `takeCompetitions` moves the competitions of a nation after its place has changed hands. East Germany is made from the German clubs of its cities.
- **`db/europlaces.ts`, new:** the exe hands out the places in the European cups by the rank of 51 nations. `europeanPlaces` counts what each round gets, `euroPlacesPatch` gives the numbers of the exe that a database with fewer nations needs. A short round stops the new game with "comp_stats..cpp 1664".
- **`db/oldclubs.ts`, new:** `clubsWithoutNation` lists the clubs without a nation with the nation that fits, `wakeClubs` gives it to them. Import History uses the same code, so the counter of the nation and the reputation of the club follow there too.
- `db/swap.ts`: option `order` (which clubs go to which division), `placeOfNation`, `orderWith`, `redealLeague` (deals the divisions of a nation again without a swap). `db/places.ts`: `placeFor`. `db/database.ts`: `copyNationNames`.
- `db/eurocfg.ts`: "Slovakia" is found inside "Czechoslovakia" only when the capitals fit, as the game does.
- Tests: `test/db/oldnations22.test.ts`.

## 2.1.0
- **`db/historyimport.ts`, new:** `previewHistory` and `importHistory` put winners, second and third places and awards of an xlsx or csv file into the history files. Without `start` the newest row of every competition stays and only earlier seasons are filled in; with `start` the history is cut at the last season before the game. The shift between real and stored years is found for every competition by comparing winners (Greece: 1981 for 1981-82). `readSeason` reads "1981-82". Award winners who are not in the database become name rows without a nation. Clubs without a nation that become the last holders get the nation of the competition: the game stops with "virtual_staff..cpp 195" when it takes one without a nation into a cup.
- **`db/historytemplate.ts`, new:** `historyTemplate` writes the file to fill in, with a guide in English or Greek.
- **`db/movedates.ts`, new:** `previewMoveDates` and `moveDates` move the years of competitions, awards, births, contracts and careers. 1900 in a person's record means "no date" and never moves.
- `fixHistoryWinners` takes the year for the holders that it adds.
- `dist/src/exe/core/check.js` and `hookfalse.json` were missing from dist. README names the two packages that the Excel part needs.
- Tests: `test/db/history21.test.ts`.

## 2.0.0
- **Fix, start years before 2001 (`exe/core/startyear.js`):** the fixed date 1 January 1997 in the shopping lists of the computer clubs moves with the start year (1980: 1976), at 0x43ce77 and 0x439bbc. Before, in a game that starts before 1997 the lists were never cleaned, coaches got into the places of the players and the game stopped with "transfer_manager..cpp 10691". `writeYear` still writes exactly what CM0102Patcher writes; the addition is `writeLongAgo`. `inspect` returns `longAgoRight`. From 2001 on nothing changes.

## 1.9.0
- **`db/places.ts`, new, and the option `places` of `adaptApply`:** nations of old databases that have clubs with players but no league in the clean exe take the place of nations that are not needed: Yugoslavia (Croatia), Czechoslovakia (South Korea), Hungary (Japan), East Germany (Finland), Bulgaria (Northern Ireland). `adaptPlan` returns `places` with the squads of both nations. Only with an exe. The divisions are filled in the order of the original database, the competitions of the nation keep their row and history, and names, awards and the nations asked for in the league and cup code follow. Works with `keepNames`, `hideLeagues` and changed files only. Without the option the result is the same as in 1.8.
- **`db/swap.ts` + `db/swapdata.json`:** the nation swap of CM Database Builder is in the core now, with an entry for Adapt (`NationSwapArgs.adapt`). The Builder still uses its own copy.
- Tests: `test/db/reslot.test.ts`.

## 1.8.0
- **Adapt, option `playOld` (`db/adapt.ts`, replaces `keepAlias`):** in CM 65-66, 70-71, 77-78 and 84-85 the rows "West Germany" and "Soviet Union" hold the clubs, and "Germany" and "Russia" are empty. The two rows exchange their texts while Adapt works, so the leagues and cups of Germany and Russia get the clubs of the old nations. At the end the database has its own names again and the two nation keys of the exe look for the other name (without an exe the nations are called Germany and Russia). `adaptPlan` returns `oldNations`; `findOldNations` finds them (at least 12 squads, none in the present nation). Off by default: the result without it is the same as in 1.7.
- **`db/reslot.ts`:** the clubs that are left over go to the nation's own lower division also when the database gives it another name ("Soviet Lower Division").
- Tests: `test/db/reslot.test.ts`.

## 1.7.0
- **Fix, new names (`db/database.ts`):** the game keeps one run of rows per nation in the name tables, the last one, for the names of the new players. `getName` wrote a new name at the end of the table with the nation of the person, so that nation was left with one name (Poland: 1,727 second names became 1) and its new players got names of other nations. A new row now has no nation (-1, as 72 rows of the original database) unless it is the nation's first name or the table ends with its names. Fault found by [maxevans60, CM 01/02 Bosman Edition](https://github.com/maxevans60/cm0102-bosman-edition).
- `reserveNames`: many people of a new nation in one import get their names in one run. `setNameNation`: another nation for a name row never splits the names of a nation.
- **Check `name_runs` and its fix (`repairNames`):** nations whose names are in several places. The longest run stays, the other rows lose the nation; no row moves and nobody's name changes. Found in 4 of 72 databases: Summer 2004, Summer 2006, CM 70-71 v3, CM 91-92 (one nation).
- Tests: `test/db/fixes17.test.ts`.

## 1.6.0
- **Fix, names in the exe (`exe/data/names.json`, `db/keysites.ts`, `data/keysites.ts`):** 16 addresses only looked like the pointer of a name and are out of the lists. 15 are in the table of random numbers (harmless). One, 0x4c61dd, is code of `ConmebolSeeding::update_for_new_season`: a new name for the award "French Second Division Team of the Week" changed four bytes of it. `pristine.json` keeps the original bytes of all 16 places, so an exe that was changed by an earlier version is still put right.

## 1.5.0
- **Scout, random potentials:** the search range of the potential ability is 0 - 200 again. The random potentials of a database are chosen with `negativePotential: { minus2, minus1 }`: ticked ones are found alone, or next to the players of the range when the range was changed too. A saved game has none (the game gives every player a number at the start), so there the choice does nothing.

## 1.4.0
- **Fix, Re-slot (Republic Of Ireland crash in old databases):** when new clubs were added, the last step (exactly 12 Premier and First Division clubs in Leinster) was written to the old copy of club.dat and lost. With 13 the game wrote past the table of the Leinster Senior Cup and closed without a message.
- **Fix, Adapt (Brazilian Cup error 974 in 77-78):** enough clubs of the National First Division are in the state championships.
- **Fix, Adapt:** when clubs or nations are added the national teams move to higher ids; the staff and players of the national teams, their history, favourite clubs, rivals and the winners of all competitions now follow them. `AdaptResult.dataDir` is the Data folder that was written.
- **Fix, deleting or merging people:** the favourite and disliked people, and the preferred players of a manager, get their new numbers (both layouts of the people). `Database.prefsOff(sid)` gives the place of the preferences.
- **Fix, bulk edit:** adding to or taking from a value leaves the random codes (PA -1, -2, attribute 0) as they are and never makes one.
- **Fix, merge of many pairs:** pairs that share a person become one person.
- **Fix, saving a club or a competition:** a rival or a winner that was not changed keeps its id when two teams have the same name; the under-21 competitions get under-21 teams.
- **Fix, names in the exe (`exe/core/dbnames.js`):** a new name for a competition no longer renames another one whose name is its second spelling (Belgian Third Division, Swedish Second Division, Portuguese Second Division B).
- Fixes: impossible dates in player_setup.cfg are refused; a new non-player has no preferred players (-1, was person 0); the csv delimiter is found when a quoted text holds another one; Restore leaves `index.dat.before_history` alone; a new blank database does not copy the journal; no temporary file stays after a failed backup.
- **Scout:** the search default for the potential ability starts from -2, so the random potentials (-1, -2) are found; January and February dates of leap years were one day early; csv texts with `;` or quotes are quoted.
- `CONFIG.originalName` (Database Builder): the checks and fixed league sizes can go by the original name of a renamed record.
- `scripts/vendor.mjs` works in folders with spaces in their names. New tests `test/db/fixes14.test.ts`; the reslot tests also count Leinster and Brazil from the files.

## 1.3.0
- **Patch check in the library:** `src/exe/core/check.js` (with `src/exe/data/hookfalse.json`) is now here once; CM Start Year and CM Patch Manager carried two identical copies. Both apps already took the patcher, guard, start-year and database-names code from here (`src/cm0102-core/exe`); every patched exe they make is byte-identical to before (SHA-256 of 575 / 668 exes compared with the baseline of the old code).
- **One `titlecase.js`:** `ui/titlecase.js` (capital letter at the start of every word of the short labels) was twelve identical copies in the apps (and four in CM3 Series Suite). `node scripts/vendor.mjs <app> titlecase [folders]` copies it into an app.
- **One model of the database records:** the offsets, sizes and signs that `src/db/schema.ts` uses (staff, player, non-player, club) are tested against `schema.json` with the overlay of `src/schema.ts` (`test/db/model.test.ts`): a field cannot move in one and not in the other.
- **Text and dates:** `src/db/text.ts` has no table of its own any more (it reads and writes with `src/text.ts`); `src/db/dates.ts` is built on `src/calc/dates.ts`. Same results (every byte, every day of every year 1895-9005 compared with the earlier code).
- **Adapt To CM0102 and Re-slot count the clubs from index.dat**, like the database model since 1.2: the 1-3 extra rows after the clubs of October 2003, October 2004 (2004T), Summer 2004 and September 2005 are left out of the result (they are not clubs) and the report says so. The output for the other 67 databases is identical.

## 1.2.0
- **Database fields with CM Database Tool's names and signs** (`recordLayout(schema, name, { dbNames: true })`, used by `Database` for database files only; saves and plain layouts are unchanged): `squad_number`, `formation_preferred`, `last_position`, `professional_status`, `training`, `plc` are read as signed bytes (255 = -1); staff `caps`, `goals`, `squad_type`, `class`, `valuation` and `year_of_birth` (schema.json calls it `age`; in a database it holds the year); the 21 non-player attributes (`attacking` ... `youngsters`); club `cash`, `attendance`, `min_attendance`, `max_attendance`. The old schema names stay usable as aliases (same bytes). `test/overlay.test.ts`.
- `save.ts`: the rating fields of a save's player table are retyped without losing the other names of a field (aliases).
- **DB Tool club row count fixed:** `src/db/database.ts` takes the number of clubs from index.dat, not from the length of club.dat. October 2003, October 2004 (2004T), Summer 2004 and September 2005 have 1-3 extra rows after the clubs, which moved the national teams (nat_club ids) of those databases by 1-3. (Adapt To CM0102 and Re-slot still count rows from the file; they are not used on those databases.)
- Checked: CM Scout, CM3 Series Suite (98/99, 99/00, 00/01 saves) and CM Save Editor give identical output to 1.1 (every cell of every column; 25 Save Editor tests), PA -1/-2 shown as before.

## 1.1.0
- **Scout code in the library** (`src/scout`, plain JavaScript, compiled to `dist/src/scout`): `scoutWeights`, `roleRating`, `search`, `scout`, `columnDefs`, `cmfunctions`, `pls`, `plsTrailer`, `inmatch`, `writers`: the ten files that CM Scout 4.4 and CM3 Series Suite 2.1 carried as identical copies. `inmatch.setRelative(list)` gives it the app's names of the relative attribute fields (it used to read them from the app's `format.js`).
- `scripts/vendor.mjs` has two new parts: `save` (the save and database reader as TypeScript source into `src/cm0102-core/`, for CM Save Editor) and `lib` (the compiled reader and the scout parts into `lib/cm0102-core/`, for CM Scout and CM3 Series Suite).
- The reader of saves and databases is unchanged from 1.0 (the CA to shown-attributes rule, `calc/ratings`, was already here: CM Scout, CM3 Series Suite and CM Save Editor now all use it from here).
- Checked: CM Scout and CM3 Series Suite show every cell of every column identically before and after (a CM 01/02 save, a 3.9.68 database folder, the 98/99, 99/00 and 00/01 saves); CM Save Editor's 25 tests pass with the same bytes written.

## 1.0.0
- **One library for the apps.** The code that CM Database Tool and CM Database Builder both carried (about 30 identical files and 10 that had drifted apart) now lives here once:
  - `src/db/` (Node only; Buffer and fs): the database model (`Database`, schema constants, Windows-1252 text, dates), rows, the editor / world / extras / tools API, xlsx / csv import and export, compare and merge, Check and Fix (`validate`, `fixers`, `fixers2`, `fixers3`), the load checks (`loadchecks`, `loaddata`), Adapt To CM0102 and Re-slot (`adapt`, `reslot`), the Big On-Off Switch, euro.cfg (`eurocfg`), exe key names (`exenames`, `gameexe`, `gamekeys`, `keysites`), blank databases (`blank`, `blank_template.json`).
  - `src/exe/`: the exe patcher of CM Start Year and CM Patch Manager (`patcher`, `guard`, `startyear`, `dbnames`) with their data files.
  - The save/database reader of 0.2 (renderer-safe, schema.json driven) is unchanged.
- Where the two apps differed on purpose there is one switch in `src/db/config.ts` (default = CM Database Tool): `blankKeepsLastSeason` (the Builder keeps the latest season of every competition history in a blank database and recomputes wrong counters) and `dbnames.setRoomAbove(n)` (the Builder leaves 16 KB of empty room above the new names in the exe).
- The Builder's additions are in for both apps: `importPeople` (merge by name and date of birth), club filters by condition, continent in the nation record, `withKeyRename`, write hooks `Database.guard` / `Database.after`.
- `node scripts/vendor.mjs <app folder> [db,exe]` copies the shared source into `<app>/src/cm0102-core/` (the apps bundle it with esbuild; the copy is never edited by hand).
- Tests: the 140 tests of CM Database Tool 6.1 moved to `test/db/` (they need `CM_CLEAN_DATA`, the Data folder of a clean CM0102, for 13 of them), plus the 63 of 0.2. `npm test`.
- No behaviour change for any app; checked by running the same operations (load, save, Check, Fix, Adapt, export) on 71 databases with the old and the new code.
- Known, not changed here: CM Database Tool counts club rows from the file length instead of index.dat in four databases (October 2003, 2004T, Summer 2004, September 2005), which shifts the three national-team places of those; the schema-driven `Database` of 0.2 is right.

## 0.2.0
- Game profiles: `detectGame` recognises Championship Manager 01/02 and the Bosman Edition (version, exe, schema, databases, saves folders, rules).
- Database profiles: `databaseProfile` (name from the SHA-256 of club.dat and staff.dat, season, date year, staff format, own exe, ok/warn/no per game).
- Names the game looks for (needed names, ~1,260) checked with the Bosman 0.8.10 `needed_names` and with the names a changed exe asks for.
- schema.json is now the Bosman 0.8.10 one (database_formats, staff format 2, more field names; old names still work).
- Tested on 73 database folders and 4 saves (see "test-report 73 databases.md"). 63 tests.

## 0.1.1
- Text is Windows-1252 only (the old Czech map was wrong).

## 0.1.0
- First version: reads and writes saves (.sav, stored and compressed; the RLE encoder gives the game's bytes) and Data/*.dat with field names from schema.json; shared calculations (1-20 ratings with the player's own CA, ages, dates, positions, text); safe writes (temp file, verify, backup, atomic rename).
