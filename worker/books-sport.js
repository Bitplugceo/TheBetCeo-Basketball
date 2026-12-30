/* Design: what books.js has to know about basketball. The numbers are SportyBet's own (Sportradar's), overtime counted unless it says otherwise:
     225 total    223 handicap    227, 228 points of the home and away team    68 total, 69 and 70 team points of the first half    90 total of the second half without overtime
     236 total of a quarter    292 winner and total: home and over, away and over, home and under, away and under    1193, 1195 points of the highest and the lowest quarter
     219 winner    756, 757 points of the home and away team in a quarter    964 the longest run of points without an answer */
const OU = ["12", "13"];
export const PREFIX = "bb-books/v1/", SPORT = 2, PER_RUN = 8, BLOCKED = /simulated|\bsrl\b|virtual|e-?basketball|\b2k\d*\b/i;
/* how many hours ahead the timer reads, and after how many minutes a game that starts later than in 6 hours is read again. The page asks for a game that is opened, so the timer may take its time with those */
export const AHEAD_H = 24, FAR_MIN = 240;
export const MARKETS = {
  225: [OU, "total"], 68: [OU, "total"], 90: [OU, "total"], 227: [OU, "total"], 228: [OU, "total"], 69: [OU, "total"], 70: [OU, "total"], 236: [OU, "total", "quarternr"], 1193: [OU, "total"], 1195: [OU, "total"],
  223: [["1714", "1715"], "hcp"], 292: [["973", "974", "975", "976"], "total"],
  219: [["4", "5"], null], 756: [OU, "total", "quarternr"], 757: [OU, "total", "quarternr"], 964: [OU, "total"],
};
/* what the page is given, with the name of each market. H and A stand for the two teams, Q for "1st quarter" and so on */
export const NAMES = { 219: "Winner (incl. overtime)", 225: "Total (incl. overtime)", 223: "Handicap (incl. overtime)", 227: "H total (incl. overtime)", 228: "A total (incl. overtime)", 68: "1st half - total", 90: "2nd half - total", 69: "1st half - H total",
  70: "1st half - A total", 236: "Q - total", 756: "Q - H total", 757: "Q - A total", 1193: "Highest scoring quarter - total", 1195: "Lowest scoring quarter - total" };
export const SPORT_NAME = "Basketball", PART_WORD = "quarter";
/* a game with this many of the usual markets needs no second bookmaker; the markets only a few leagues have are not counted */
export const FULL = 8, FEW = ["1193", "1195", "292", "219", "756", "757", "964"];
export const SUPER = { sport: 4, markets: { 753: ["225", ""], 748: ["68", ""], 233404: ["90", ""], 758: ["227", ""], 776: ["228", ""], 200804: ["69", ""], 200797: ["70", ""], 768: ["223", ""], 788: ["236", "first"] } };
