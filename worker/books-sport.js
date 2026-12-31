/* Design: what books.js has to know about basketball. The numbers are SportyBet's own (Sportradar's), overtime counted unless it says otherwise:
     225 total    223 handicap    227, 228 points of the home and away team    68 total, 69 and 70 team points of the first half    90 total of the second half without overtime
     236 total of a quarter    292 winner and total: home and over, away and over, home and under, away and under    1193, 1195 points of the highest and the lowest quarter
     219 winner    756, 757 points of the home and away team in a quarter    964 the longest run of points without an answer
     303 handicap of a quarter    66, 88 handicap of the first and the second half    1199 any team wins all quarters (yes, no)    849 how much the winner wins by, whoever wins
     read from SportyBet's own menu on 31 Dec 2026, only SportyBet has them (Superbet has the assists too): 1174, 1178 handicap with total, whole game and first half    1175 winner and total of the first quarter, a draw
     loses    900961 total assists    900974 free throws made    900976, 900977 2-pointers made by the home and away team */
const OU = ["12", "13"], SIDES = ["1714", "1715"], BOTH = ["2035", "2036", "2037", "2038"], BOTH_W = ["Home & Over", "Home & Under", "Away & Over", "Away & Under"], WM = "sr:winning_margin_no_draw_any_team:31+";
/* the groups of market 849, in the order of its prices */
export const GROUPS = ["1-5", "6-10", "11-15", "16-20", "21-25", "26-30", "31+"];
export const PREFIX = "bb-books/v1/", SPORT = 2, PER_RUN = 8, BLOCKED = /simulated|\bsrl\b|virtual|e-?basketball|\b2k\d*\b/i;
/* how many hours ahead the timer reads, and after how many minutes a game that starts later than in 6 hours is read again. The page asks for a game that is opened, so the timer may take its time with those */
export const AHEAD_H = 24, FAR_MIN = 240;
export const MARKETS = {
  225: [OU, "total"], 68: [OU, "total"], 90: [OU, "total"], 227: [OU, "total"], 228: [OU, "total"], 69: [OU, "total"], 70: [OU, "total"], 236: [OU, "total", "quarternr"], 1193: [OU, "total"], 1195: [OU, "total"],
  223: [["1714", "1715"], "hcp"], 292: [["973", "974", "975", "976"], "total"],
  219: [["4", "5"], null], 756: [OU, "total", "quarternr"], 757: [OU, "total", "quarternr"], 964: [OU, "total"],
  303: [SIDES, "hcp", "quarternr"], 66: [SIDES, "hcp"], 88: [SIDES, "hcp"], 1199: [["74", "76"], null], 849: [[1295, 1296, 1297, 1298, 1299, 1300, 1301].map((n) => WM + ":" + n), null, null, { variant: WM }, GROUPS],
  1174: [BOTH, ["total", "hcp"], null, null, BOTH_W], 1178: [BOTH, ["total", "hcp"], null, null, BOTH_W], 1175: [["794", "796", "798", "800", "802", "804"], "total", null, null, ["Home & Under", "Home & Over", "Draw & Under", "Draw & Over", "Away & Under", "Away & Over"]],
  900961: [OU, "total"], 900974: [OU, "total"], 900976: [OU, "total"], 900977: [OU, "total"],
};
/* what the page is given, with the name of each market. H and A stand for the two teams, Q for "1st quarter" and so on */
export const NAMES = { 219: "Winner (incl. overtime)", 225: "Total (incl. overtime)", 223: "Handicap (incl. overtime)", 227: "H total (incl. overtime)", 228: "A total (incl. overtime)", 68: "1st half - total", 90: "2nd half - total", 69: "1st half - H total",
  70: "1st half - A total", 236: "Q - total", 756: "Q - H total", 757: "Q - A total", 1193: "Highest scoring quarter - total", 1195: "Lowest scoring quarter - total" };
/* the markets without a box of their own on the page (owner's order of 30 Dec 2026): their lines go along apart from the others, so nothing that looks for a line of the boxes can meet them */
export const MORE = { 292: "Winner & total (incl. overtime)", 303: "Q - handicap", 66: "1st half - handicap", 88: "2nd half - handicap", 1199: "Any team to win all quarters", 849: "Winning margin (any team)", 964: "Longest run of points",
  1174: "Handicap & total", 1178: "1st half - handicap & total", 1175: "1st quarter - winner & total", 900961: "Total assists", 900974: "Free throws made", 900976: "H 2-pointers made", 900977: "A 2-pointers made" };
export const SPORT_NAME = "Basketball", PART_WORD = "quarter";
/* a game with this many of the usual markets needs no second bookmaker; the markets only a few leagues have are not counted */
export const FULL = 8, FEW = ["1193", "1195", "292", "219", "756", "757", "964", "303", "66", "88", "1199", "849", "1174", "1178", "1175", "900961", "900974", "900976", "900977"];
export const SUPER = { sport: 4, markets: { 753: ["225", ""], 748: ["68", ""], 233404: ["90", ""], 758: ["227", ""], 776: ["228", ""], 200804: ["69", ""], 200797: ["70", ""], 768: ["223", ""], 788: ["236", "first"], 773: ["66", ""], 233405: ["88", ""], 774: ["303", "last"], 231812: ["900961", "name"] },
  /* the leagues Superbet is asked for although Bangbet shows enough: nobody else has their assists (NBA, by the number of the competition) */
  always: ["132"] };
