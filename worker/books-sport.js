/* Design: what books.js has to know about basketball. The numbers are SportyBet's own (Sportradar's), overtime counted unless it says otherwise:
     225 total    223 handicap    227, 228 points of the home and away team    68 total, 69 and 70 team points of the first half    90 total of the second half without overtime
     236 total of a quarter    292 winner and total: home and over, away and over, home and under, away and under    1193, 1195 points of the highest and the lowest quarter */
const OU = ["12", "13"];
export const PREFIX = "bb-books/v1/", SPORT = 2, PER_RUN = 6, BLOCKED = /simulated|\bsrl\b|virtual|e-?basketball|\b2k\d*\b/i;
export const MARKETS = {
  225: [OU, "total"], 68: [OU, "total"], 90: [OU, "total"], 227: [OU, "total"], 228: [OU, "total"], 69: [OU, "total"], 70: [OU, "total"], 236: [OU, "total", "quarternr"], 1193: [OU, "total"], 1195: [OU, "total"],
  223: [["1714", "1715"], "hcp"], 292: [["973", "974", "975", "976"], "total"],
};
/* a game with this many of the usual markets needs no second bookmaker; the markets only a few leagues have are not counted */
export const FULL = 8, FEW = ["1193", "1195", "292"];
export const SUPER = { sport: 4, markets: { 753: ["225", ""], 748: ["68", ""], 233404: ["90", ""], 758: ["227", ""], 776: ["228", ""], 200804: ["69", ""], 200797: ["70", ""], 768: ["223", ""], 788: ["236", "first"] } };
