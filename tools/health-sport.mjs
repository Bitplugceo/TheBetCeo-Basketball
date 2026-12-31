/* What the health table looks at in this engine: a name in plain words, the file in the storage, where its time stands, and how old it usually gets (hours). Basketball. */
import { SS_PREFIX } from "./season-store.mjs"; import { createRequire } from "module"; const J = createRequire(import.meta.url)("./evidence-job.js"), me = () => "evidence/v1/" + J.engineUser() + "/";
export const HEALTH_KEY = "health/v1/basketball.json", REPORT = () => me() + "latest.json";
export const SOURCES = [
  { what: "Prices from Bangbet", key: "bb-books/v1/meta.json", at: (x) => x.bangbet && x.bangbet.okAt, usual: 0.5, say: "No fresh lines from Bangbet: games without another price say NO PLAY." },
  { what: "Prices from Superbet", key: "bb-books/v1/meta.json", at: (x) => x.superbet && x.superbet.okAt, usual: 1.5, say: "No fresh lines from Superbet; the other two go on." },
  { what: "Prices from SportyBet", key: "bb-sb-snapshot/v1/meta.json", at: (x) => x.lastOkAt, usual: 3, say: "SportyBet does not answer. Lines come from the other two." },
  { what: "Team ratings", key: SS_PREFIX + "next.json.gz", at: (x) => x.at, usual: 26, say: "The number falls back to the last five games." },
  { what: "Past games and results", key: SS_PREFIX + "index.json", at: (x) => x.at, usual: 26, say: "New results do not come in: the ratings and the learner stand still." },
  { what: "Who plays tonight", key: SS_PREFIX + "players-play.json.gz", at: (x) => x.at, usual: 2, say: "Missing players are not counted; everything else goes on." },
  { what: "The learner and its nightly exam", key: () => me() + "promotions.json", at: (x) => x.exam && x.exam.atMs || x.updatedAtMs, usual: 7, say: "The chances are not checked against new results." },
];
