# TheBetCeo Basketball 🏀

<!-- FILES START: written by node tools/audit.mjs --write -->

## 📂 The code, in small files

Every subject stands alone in its own folder. Tap a folder to open it, or tap a file below.

| | Subject | Folder | Files |
|---|---|---|---|
| 01 | **Start of the page: first safety, addresses, storage, buttons** | [`parts/01-start`](parts/01-start) | 9 |
| 02 | **PIN lock** | [`parts/02-pin-lock`](parts/02-pin-lock) | 2 |
| 03 | **Leagues and teams** | [`parts/03-leagues-and-teams`](parts/03-leagues-and-teams) | 36 |
| 04 | **Where games, results and statistics come from** | [`parts/04-data-sources`](parts/04-data-sources) | 53 |
| 05 | **Games of the day and betting lines** | [`parts/05-games-and-lines`](parts/05-games-and-lines) | 23 |
| 06 | **Last matches (form) and head to head** | [`parts/06-form-and-meetings`](parts/06-form-and-meetings) | 40 |
| 07 | **Injuries and rest days** | [`parts/07-injuries-and-rest`](parts/07-injuries-and-rest) | 5 |
| 08 | **The engine: the numbers behind a prediction** | [`parts/08-engine`](parts/08-engine) | 36 |
| 09 | **Predict page: from the numbers to the pick** | [`parts/09-predict`](parts/09-predict) | 28 |
| 10 | **Tracked Picks page** | [`parts/10-tracked-picks`](parts/10-tracked-picks) | 35 |
| 11 | **Settling picks: win, loss, push** | [`parts/11-settle-picks`](parts/11-settle-picks) | 10 |
| 12 | **Learner** | [`parts/12-learner`](parts/12-learner) | 71 |
| 13 | **Brain that works in the background** | [`parts/13-background-brain`](parts/13-background-brain) | 29 |
| 14 | **Auto Parlay** | [`parts/14-auto-parlay`](parts/14-auto-parlay) | 18 |
| 15 | **Results by match and reports** | [`parts/15-results-and-reports`](parts/15-results-and-reports) | 1 |
| 16 | **Debug** | [`parts/16-debug`](parts/16-debug) | 16 |
| 17 | **Phone app: messages, storage, refresh, cloud copy** | [`parts/17-phone-app`](parts/17-phone-app) | 10 |
| 18 | **Look: colours, sizes, places** | [`parts/18-look`](parts/18-look) | 12 |
| 19 | **Server** | [`parts/19-server`](parts/19-server) | 27 |
| 20 | **Files that all six engines share** | [`shared`](shared) | 23 |
| 21 | **Server: its other files** | [`worker`](worker) | 7 |
| 22 | **App: service worker and small pages** | [`american-football`](american-football), [`baseball`](baseball), [`football`](football), [`functions`](functions), [`functions/american-football`](functions/american-football), [`functions/baseball`](functions/baseball), [`functions/football`](functions/football), [`functions/ice-hockey`](functions/ice-hockey), [`functions/tennis`](functions/tennis), [`ice-hockey`](ice-hockey), [`tennis`](tennis) | 12 |
| 23 | **Jobs and tools that run on GitHub** | [`tools`](tools) | 74 |
| 24 | **Timers on GitHub** | [`.github/workflows`](.github/workflows) | 14 |

### Every file

<details>
<summary><b>01. Start of the page: first safety, addresses, storage, buttons</b> (9)</summary>

- [parts/ORDER-index.html](parts/ORDER-index.html)
- [parts/01-start/01-rate-429.js](parts/01-start/01-rate-429.js)
- [parts/01-start/02-addresses-and-first-safety.js](parts/01-start/02-addresses-and-first-safety.js)
- [parts/01-start/03-ios-no-focus-zoom.js](parts/01-start/03-ios-no-focus-zoom.js)
- [parts/01-start/04-free-storage.js](parts/01-start/04-free-storage.js)
- [parts/01-start/05-boot-errors.js](parts/01-start/05-boot-errors.js)
- [parts/01-start/06-write-async-storage.js](parts/01-start/06-write-async-storage.js)
- [parts/01-start/07-app-state.js](parts/01-start/07-app-state.js)
- [parts/01-start/08-page-is-ready.js](parts/01-start/08-page-is-ready.js)

</details>

<details>
<summary><b>02. PIN lock</b> (2)</summary>

- [parts/02-pin-lock/01-pin-lock.js](parts/02-pin-lock/01-pin-lock.js)
- [parts/02-pin-lock/02-lock-message-stays.js](parts/02-pin-lock/02-lock-message-stays.js)

</details>

<details>
<summary><b>03. Leagues and teams</b> (36)</summary>

- [parts/03-leagues-and-teams/01-bb-league-group.js](parts/03-leagues-and-teams/01-bb-league-group.js)
- [parts/03-leagues-and-teams/02-loose-team-name-match.js](parts/03-leagues-and-teams/02-loose-team-name-match.js)
- [parts/03-leagues-and-teams/03-retired-no-history-leagues.js](parts/03-leagues-and-teams/03-retired-no-history-leagues.js)
- [parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard.js](parts/03-leagues-and-teams/04-edge-points-of-leagues-1-australia-nbl1-wildcard.js)
- [parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie.js](parts/03-leagues-and-teams/05-edge-points-of-leagues-2-belgium-beker-van-belgie.js)
- [parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1.js](parts/03-leagues-and-teams/06-edge-points-of-leagues-3-brazil-paulista-divisao-especial-a-1.js)
- [parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar.js](parts/03-leagues-and-teams/07-edge-points-of-leagues-4-czech-republic-cesky-pohar.js)
- [parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup.js](parts/03-leagues-and-teams/08-edge-points-of-leagues-5-fiba-intercontinental-cup.js)
- [parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27.js](parts/03-leagues-and-teams/09-edge-points-of-leagues-6-germany-bbl-pokal-26-27.js)
- [parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification.js](parts/03-leagues-and-teams/10-edge-points-of-leagues-7-international-asia-cup-qualification.js)
- [parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league.js](parts/03-leagues-and-teams/11-edge-points-of-leagues-8-international-european-north-basketball-league.js)
- [parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament.js](parts/03-leagues-and-teams/12-edge-points-of-leagues-9-international-u18-next-generation-tournament.js)
- [parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean.js](parts/03-leagues-and-teams/13-edge-points-of-leagues-10-international-u20-central-american-and-caribbean.js)
- [parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one.js](parts/03-leagues-and-teams/14-edge-points-of-leagues-11-japan-b-league-one.js)
- [parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup.js](parts/03-leagues-and-teams/15-edge-points-of-leagues-12-netherlands-basketball-netherlands-super-cup.js)
- [parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league.js](parts/03-leagues-and-teams/16-edge-points-of-leagues-13-netherlands-bnxt-dutch-league.js)
- [parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup.js](parts/03-leagues-and-teams/17-edge-points-of-leagues-14-republic-of-korea-kbl-cup.js)
- [parts/03-leagues-and-teams/18-edge-points-of-leagues-15-spain-copa-del-rey-2026.js](parts/03-leagues-and-teams/18-edge-points-of-leagues-15-spain-copa-del-rey-2026.js)
- [parts/03-leagues-and-teams/19-edge-points-of-leagues-16-switzerland-swiss-cup.js](parts/03-leagues-and-teams/19-edge-points-of-leagues-16-switzerland-swiss-cup.js)
- [parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown.js](parts/03-leagues-and-teams/20-edge-points-of-leagues-17-usa-college-basketball-crown.js)
- [parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship.js](parts/03-leagues-and-teams/21-edge-points-of-leagues-18-usa-ncaa-division-i-national-championship.js)
- [parts/03-leagues-and-teams/22-league-bases.js](parts/03-leagues-and-teams/22-league-bases.js)
- [parts/03-leagues-and-teams/23-league-regulation-minutes.js](parts/03-leagues-and-teams/23-league-regulation-minutes.js)
- [parts/03-leagues-and-teams/24-update-league-vol-cache.js](parts/03-leagues-and-teams/24-update-league-vol-cache.js)
- [parts/03-leagues-and-teams/25-league-fetch-rules.js](parts/03-leagues-and-teams/25-league-fetch-rules.js)
- [parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1.js](parts/03-leagues-and-teams/26-league-formats-1-brazil-paulista-divisao-especial-a-1.js)
- [parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league.js](parts/03-leagues-and-teams/27-league-formats-2-international-european-north-basketball-league.js)
- [parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean.js](parts/03-leagues-and-teams/28-league-formats-3-international-u20-central-american-and-caribbean.js)
- [parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship.js](parts/03-leagues-and-teams/29-league-formats-4-usa-ncaa-division-i-national-championship.js)
- [parts/03-leagues-and-teams/30-ncaa-team-map.js](parts/03-leagues-and-teams/30-ncaa-team-map.js)
- [parts/03-leagues-and-teams/31-search-team-from-api.js](parts/03-leagues-and-teams/31-search-team-from-api.js)
- [parts/03-leagues-and-teams/32-classify-injury-status.js](parts/03-leagues-and-teams/32-classify-injury-status.js)
- [parts/03-leagues-and-teams/33-resolve-market-line-for-display.js](parts/03-leagues-and-teams/33-resolve-market-line-for-display.js)
- [parts/03-leagues-and-teams/34-on-league-change.js](parts/03-leagues-and-teams/34-on-league-change.js)
- [parts/03-leagues-and-teams/35-league-picker.js](parts/03-leagues-and-teams/35-league-picker.js)
- [parts/03-leagues-and-teams/36-new-leagues.js](parts/03-leagues-and-teams/36-new-leagues.js)

</details>

<details>
<summary><b>04. Where games, results and statistics come from</b> (53)</summary>

- [parts/04-data-sources/01-ss-sofa-normalize-event.js](parts/04-data-sources/01-ss-sofa-normalize-event.js)
- [parts/04-data-sources/02-sofa-league-match.js](parts/04-data-sources/02-sofa-league-match.js)
- [parts/04-data-sources/03-espn-league-aliases.js](parts/04-data-sources/03-espn-league-aliases.js)
- [parts/04-data-sources/04-default-massacre-fetch-context.js](parts/04-data-sources/04-default-massacre-fetch-context.js)
- [parts/04-data-sources/05-read-box-stat.js](parts/04-data-sources/05-read-box-stat.js)
- [parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays.js](parts/04-data-sources/06-espn-reconstruct-period-boxscores-from-plays.js)
- [parts/04-data-sources/07-build-compact-fetch-status.js](parts/04-data-sources/07-build-compact-fetch-status.js)
- [parts/04-data-sources/08-p3-resolve-competition-id.js](parts/04-data-sources/08-p3-resolve-competition-id.js)
- [parts/04-data-sources/09-get-current-competition-identity.js](parts/04-data-sources/09-get-current-competition-identity.js)
- [parts/04-data-sources/10-bb-h2h-verify-incrowd-euro-feed.js](parts/04-data-sources/10-bb-h2h-verify-incrowd-euro-feed.js)
- [parts/04-data-sources/11-fetch-t.js](parts/04-data-sources/11-fetch-t.js)
- [parts/04-data-sources/12-rd-proxy-fetch-net.js](parts/04-data-sources/12-rd-proxy-fetch-net.js)
- [parts/04-data-sources/13-prime-from-worker.js](parts/04-data-sources/13-prime-from-worker.js)
- [parts/04-data-sources/14-pack-ingest.js](parts/04-data-sources/14-pack-ingest.js)
- [parts/04-data-sources/15-fetch-schedule-core-1-unique-all.js](parts/04-data-sources/15-fetch-schedule-core-1-unique-all.js)
- [parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref.js](parts/04-data-sources/16-fetch-schedule-core-2-summarize-ref.js)
- [parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row.js](parts/04-data-sources/17-fetch-schedule-core-3-map-summary-to-ledger-row.js)
- [parts/04-data-sources/18-fetch-schedule-core-4-ft-ledger-aligned.js](parts/04-data-sources/18-fetch-schedule-core-4-ft-ledger-aligned.js)
- [parts/04-data-sources/19-fetch-schedule-core-5-season-ledger.js](parts/04-data-sources/19-fetch-schedule-core-5-season-ledger.js)
- [parts/04-data-sources/20-fetch-schedule-core-6-order-check.js](parts/04-data-sources/20-fetch-schedule-core-6-order-check.js)
- [parts/04-data-sources/21-fetch-h2h-core.js](parts/04-data-sources/21-fetch-h2h-core.js)
- [parts/04-data-sources/22-incrowd-game-to-espn-competition.js](parts/04-data-sources/22-incrowd-game-to-espn-competition.js)
- [parts/04-data-sources/23-euro-extract-game-stats.js](parts/04-data-sources/23-euro-extract-game-stats.js)
- [parts/04-data-sources/24-euro-apply-history-boxscore.js](parts/04-data-sources/24-euro-apply-history-boxscore.js)
- [parts/04-data-sources/25-poll-incrowd-euro-live-for-league.js](parts/04-data-sources/25-poll-incrowd-euro-live-for-league.js)
- [parts/04-data-sources/26-build-euroleague-team-stats-1-played.js](parts/04-data-sources/26-build-euroleague-team-stats-1-played.js)
- [parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5.js](parts/04-data-sources/27-build-euroleague-team-stats-2-overall-game-rows5.js)
- [parts/04-data-sources/28-load-fixtures-euroleague.js](parts/04-data-sources/28-load-fixtures-euroleague.js)
- [parts/04-data-sources/29-euro-build-target-fixture-meta.js](parts/04-data-sources/29-euro-build-target-fixture-meta.js)
- [parts/04-data-sources/30-fetch-euroleague-core.js](parts/04-data-sources/30-fetch-euroleague-core.js)
- [parts/04-data-sources/31-kbl-game-to-espn-competition.js](parts/04-data-sources/31-kbl-game-to-espn-competition.js)
- [parts/04-data-sources/32-enrich-kbl-games-with-details.js](parts/04-data-sources/32-enrich-kbl-games-with-details.js)
- [parts/04-data-sources/33-build-kbl-team-stats.js](parts/04-data-sources/33-build-kbl-team-stats.js)
- [parts/04-data-sources/34-build-kbl-h2h.js](parts/04-data-sources/34-build-kbl-h2h.js)
- [parts/04-data-sources/35-fetch-kbl-core.js](parts/04-data-sources/35-fetch-kbl-core.js)
- [parts/04-data-sources/36-fetch-sportradar-core.js](parts/04-data-sources/36-fetch-sportradar-core.js)
- [parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean.js](parts/04-data-sources/37-sr-leagues-1-international-u20-central-american-and-caribbean.js)
- [parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship.js](parts/04-data-sources/38-sr-leagues-2-usa-ncaa-division-i-national-championship.js)
- [parts/04-data-sources/39-sr-leagues-3-taipei-tpbl.js](parts/04-data-sources/39-sr-leagues-3-taipei-tpbl.js)
- [parts/04-data-sources/40-sr-match-to-espn-competition.js](parts/04-data-sources/40-sr-match-to-espn-competition.js)
- [parts/04-data-sources/41-sr-normalize-match.js](parts/04-data-sources/41-sr-normalize-match.js)
- [parts/04-data-sources/42-sr-season-matches.js](parts/04-data-sources/42-sr-season-matches.js)
- [parts/04-data-sources/43-sr-enrich-quarters.js](parts/04-data-sources/43-sr-enrich-quarters.js)
- [parts/04-data-sources/44-sr-load-games-for-stats.js](parts/04-data-sources/44-sr-load-games-for-stats.js)
- [parts/04-data-sources/45-sr-build-h2h.js](parts/04-data-sources/45-sr-build-h2h.js)
- [parts/04-data-sources/46-load-fixtures-espn.js](parts/04-data-sources/46-load-fixtures-espn.js)
- [parts/04-data-sources/47-fetch-espn-core.js](parts/04-data-sources/47-fetch-espn-core.js)
- [parts/04-data-sources/48-persist-l5-window-espn.js](parts/04-data-sources/48-persist-l5-window-espn.js)
- [parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p.js](parts/04-data-sources/49-fetch-espn-core-1-h2h-early-p.js)
- [parts/04-data-sources/50-fetch-espn-core-2-app-state-context-data.js](parts/04-data-sources/50-fetch-espn-core-2-app-state-context-data.js)
- [parts/04-data-sources/51-fetch-espn-core-3-bind-p3-side-identity.js](parts/04-data-sources/51-fetch-espn-core-3-bind-p3-side-identity.js)
- [parts/04-data-sources/52-tm-backfill-game-scores.js](parts/04-data-sources/52-tm-backfill-game-scores.js)
- [parts/04-data-sources/53-ctx-carry-pack.js](parts/04-data-sources/53-ctx-carry-pack.js)

</details>

<details>
<summary><b>05. Games of the day and betting lines</b> (23)</summary>

- [parts/05-games-and-lines/01-last5-fixture-series.js](parts/05-games-and-lines/01-last5-fixture-series.js)
- [parts/05-games-and-lines/02-sporty-phrases.js](parts/05-games-and-lines/02-sporty-phrases.js)
- [parts/05-games-and-lines/03-sporty-match-event.js](parts/05-games-and-lines/03-sporty-match-event.js)
- [parts/05-games-and-lines/04-sporty-main-line.js](parts/05-games-and-lines/04-sporty-main-line.js)
- [parts/05-games-and-lines/05-sporty-desc-match.js](parts/05-games-and-lines/05-sporty-desc-match.js)
- [parts/05-games-and-lines/06-sporty-resolve-handicap-line.js](parts/05-games-and-lines/06-sporty-resolve-handicap-line.js)
- [parts/05-games-and-lines/07-sporty-flatten-events.js](parts/05-games-and-lines/07-sporty-flatten-events.js)
- [parts/05-games-and-lines/08-parse-market-range-meta.js](parts/05-games-and-lines/08-parse-market-range-meta.js)
- [parts/05-games-and-lines/09-get-current-fixture-meta.js](parts/05-games-and-lines/09-get-current-fixture-meta.js)
- [parts/05-games-and-lines/10-get-line-move-against-side.js](parts/05-games-and-lines/10-get-line-move-against-side.js)
- [parts/05-games-and-lines/11-sporty-json.js](parts/05-games-and-lines/11-sporty-json.js)
- [parts/05-games-and-lines/12-sporty-get-list.js](parts/05-games-and-lines/12-sporty-get-list.js)
- [parts/05-games-and-lines/13-sporty-fetch-event.js](parts/05-games-and-lines/13-sporty-fetch-event.js)
- [parts/05-games-and-lines/14-fetch-nba-summer-game-refs-via.js](parts/05-games-and-lines/14-fetch-nba-summer-game-refs-via.js)
- [parts/05-games-and-lines/15-append-book-fixtures.js](parts/05-games-and-lines/15-append-book-fixtures.js)
- [parts/05-games-and-lines/16-auto-resolve-sporty-event.js](parts/05-games-and-lines/16-auto-resolve-sporty-event.js)
- [parts/05-games-and-lines/17-apply-main-lines.js](parts/05-games-and-lines/17-apply-main-lines.js)
- [parts/05-games-and-lines/17b-extra-prices.js](parts/05-games-and-lines/17b-extra-prices.js)
- [parts/05-games-and-lines/18-auto-apply-event.js](parts/05-games-and-lines/18-auto-apply-event.js)
- [parts/05-games-and-lines/19-auto-parse-diag.js](parts/05-games-and-lines/19-auto-parse-diag.js)
- [parts/05-games-and-lines/20-auto-fetch-lines.js](parts/05-games-and-lines/20-auto-fetch-lines.js)
- [parts/05-games-and-lines/21-resolve-auto-fetch-event-meta.js](parts/05-games-and-lines/21-resolve-auto-fetch-event-meta.js)
- [parts/05-games-and-lines/22-get-fixture-side-role.js](parts/05-games-and-lines/22-get-fixture-side-role.js)

</details>

<details>
<summary><b>06. Last matches (form) and head to head</b> (40)</summary>

- [parts/06-form-and-meetings/01-last5-h2h-team-ids.js](parts/06-form-and-meetings/01-last5-h2h-team-ids.js)
- [parts/06-form-and-meetings/02-last5-series.js](parts/06-form-and-meetings/02-last5-series.js)
- [parts/06-form-and-meetings/03-last5-h2h.js](parts/06-form-and-meetings/03-last5-h2h.js)
- [parts/06-form-and-meetings/04-last5-h2h-margins.js](parts/06-form-and-meetings/04-last5-h2h-margins.js)
- [parts/06-form-and-meetings/05-last5-h2h-qualification.js](parts/06-form-and-meetings/05-last5-h2h-qualification.js)
- [parts/06-form-and-meetings/06-bb-h2h-final-evaluate.js](parts/06-form-and-meetings/06-bb-h2h-final-evaluate.js)
- [parts/06-form-and-meetings/07-build-opponent-period-context.js](parts/06-form-and-meetings/07-build-opponent-period-context.js)
- [parts/06-form-and-meetings/08-qx-league-sample.js](parts/06-form-and-meetings/08-qx-league-sample.js)
- [parts/06-form-and-meetings/09-qx-team-scoring-shape.js](parts/06-form-and-meetings/09-qx-team-scoring-shape.js)
- [parts/06-form-and-meetings/10-qx-model.js](parts/06-form-and-meetings/10-qx-model.js)
- [parts/06-form-and-meetings/11-qx-store-save.js](parts/06-form-and-meetings/11-qx-store-save.js)
- [parts/06-form-and-meetings/12-qx-reg-only-record.js](parts/06-form-and-meetings/12-qx-reg-only-record.js)
- [parts/06-form-and-meetings/13-qx-ingest-rows.js](parts/06-form-and-meetings/13-qx-ingest-rows.js)
- [parts/06-form-and-meetings/14-qx-index-build.js](parts/06-form-and-meetings/14-qx-index-build.js)
- [parts/06-form-and-meetings/15-qx-team-ids.js](parts/06-form-and-meetings/15-qx-team-ids.js)
- [parts/06-form-and-meetings/16-persist-provider-l5-window.js](parts/06-form-and-meetings/16-persist-provider-l5-window.js)
- [parts/06-form-and-meetings/17-show-games-used.js](parts/06-form-and-meetings/17-show-games-used.js)
- [parts/06-form-and-meetings/18-period-collapse.js](parts/06-form-and-meetings/18-period-collapse.js)
- [parts/06-form-and-meetings/19-resolve-history-provider.js](parts/06-form-and-meetings/19-resolve-history-provider.js)
- [parts/06-form-and-meetings/20-extract-team-box-stat-map-from.js](parts/06-form-and-meetings/20-extract-team-box-stat-map-from.js)
- [parts/06-form-and-meetings/21-bb-h2h-evidence.js](parts/06-form-and-meetings/21-bb-h2h-evidence.js)
- [parts/06-form-and-meetings/22-apply-l5-completeness-gate.js](parts/06-form-and-meetings/22-apply-l5-completeness-gate.js)
- [parts/06-form-and-meetings/23-validate-last5-series-inputs.js](parts/06-form-and-meetings/23-validate-last5-series-inputs.js)
- [parts/06-form-and-meetings/24-p3-select-validated-history.js](parts/06-form-and-meetings/24-p3-select-validated-history.js)
- [parts/06-form-and-meetings/25-bb-h2h-target-pair.js](parts/06-form-and-meetings/25-bb-h2h-target-pair.js)
- [parts/06-form-and-meetings/26-select-auto-h2h-window.js](parts/06-form-and-meetings/26-select-auto-h2h-window.js)
- [parts/06-form-and-meetings/27-get-period-advanced-series.js](parts/06-form-and-meetings/27-get-period-advanced-series.js)
- [parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection.js](parts/06-form-and-meetings/28-compute-pace-adjusted-matchup-projection.js)
- [parts/06-form-and-meetings/29-select-ncaa-season-pool.js](parts/06-form-and-meetings/29-select-ncaa-season-pool.js)
- [parts/06-form-and-meetings/30-ensure-h2h-loaded.js](parts/06-form-and-meetings/30-ensure-h2h-loaded.js)
- [parts/06-form-and-meetings/31-p3-select-canonical-ledger-series.js](parts/06-form-and-meetings/31-p3-select-canonical-ledger-series.js)
- [parts/06-form-and-meetings/32-get-massacre-h2h-series.js](parts/06-form-and-meetings/32-get-massacre-h2h-series.js)
- [parts/06-form-and-meetings/33-ncaa-second-half-series-for-side.js](parts/06-form-and-meetings/33-ncaa-second-half-series-for-side.js)
- [parts/06-form-and-meetings/34-ledger-feed-scope-matches-league.js](parts/06-form-and-meetings/34-ledger-feed-scope-matches-league.js)
- [parts/06-form-and-meetings/35-qx-fill-quarter-inputs.js](parts/06-form-and-meetings/35-qx-fill-quarter-inputs.js)
- [parts/06-form-and-meetings/36-regulation-only.js](parts/06-form-and-meetings/36-regulation-only.js)
- [parts/06-form-and-meetings/37-canonicalize-1-ms-of.js](parts/06-form-and-meetings/37-canonicalize-1-ms-of.js)
- [parts/06-form-and-meetings/38-canonicalize-2-output.js](parts/06-form-and-meetings/38-canonicalize-2-output.js)
- [parts/06-form-and-meetings/39-canonical-history-4-10-canonicalize-side.js](parts/06-form-and-meetings/39-canonical-history-4-10-canonicalize-side.js)
- [parts/06-form-and-meetings/40-hist-ledger-step3.js](parts/06-form-and-meetings/40-hist-ledger-step3.js)

</details>

<details>
<summary><b>07. Injuries and rest days</b> (5)</summary>

- [parts/07-injuries-and-rest/01-rest-fatigue.js](parts/07-injuries-and-rest/01-rest-fatigue.js)
- [parts/07-injuries-and-rest/02-fetch-injury-meta.js](parts/07-injuries-and-rest/02-fetch-injury-meta.js)
- [parts/07-injuries-and-rest/03-label-restore.js](parts/07-injuries-and-rest/03-label-restore.js)
- [parts/07-injuries-and-rest/04-home-court-side-adjustment.js](parts/07-injuries-and-rest/04-home-court-side-adjustment.js)
- [parts/07-injuries-and-rest/05-refresh-home-venue-readouts.js](parts/07-injuries-and-rest/05-refresh-home-venue-readouts.js)

</details>

<details>
<summary><b>08. The engine: the numbers behind a prediction</b> (36)</summary>

- [parts/08-engine/01-wnba-family-and-math.js](parts/08-engine/01-wnba-family-and-math.js)
- [parts/08-engine/02-signal-model-params.js](parts/08-engine/02-signal-model-params.js)
- [parts/08-engine/03-last5-cutoff-ms.js](parts/08-engine/03-last5-cutoff-ms.js)
- [parts/08-engine/04-last5-gate-rows-from-games.js](parts/08-engine/04-last5-gate-rows-from-games.js)
- [parts/08-engine/05-last5-box-fallback.js](parts/08-engine/05-last5-box-fallback.js)
- [parts/08-engine/06-last5-margin-qualification.js](parts/08-engine/06-last5-margin-qualification.js)
- [parts/08-engine/07-last5-apply-gate.js](parts/08-engine/07-last5-apply-gate.js)
- [parts/08-engine/08-eval-for-pick.js](parts/08-engine/08-eval-for-pick.js)
- [parts/08-engine/09-per-val.js](parts/08-engine/09-per-val.js)
- [parts/08-engine/10-fixture-start-ms.js](parts/08-engine/10-fixture-start-ms.js)
- [parts/08-engine/11-unified-sim-joint-wou.js](parts/08-engine/11-unified-sim-joint-wou.js)
- [parts/08-engine/12-build-unified-full-market-simulation-1-samples.js](parts/08-engine/12-build-unified-full-market-simulation-1-samples.js)
- [parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs.js](parts/08-engine/13-build-unified-full-market-simulation-2-forecast-error-market-inputs.js)
- [parts/08-engine/14-build-unified-full-market-simulation-3-meta.js](parts/08-engine/14-build-unified-full-market-simulation-3-meta.js)
- [parts/08-engine/15-apply-unified-simulation-to-pick.js](parts/08-engine/15-apply-unified-simulation-to-pick.js)
- [parts/08-engine/16-unified-sim-sync-margin-pick-projection.js](parts/08-engine/16-unified-sim-sync-margin-pick-projection.js)
- [parts/08-engine/17-other-competition-games.js](parts/08-engine/17-other-competition-games.js)
- [parts/08-engine/18-apply-grade-gate.js](parts/08-engine/18-apply-grade-gate.js)
- [parts/08-engine/19-bb-protected-edge-policy.js](parts/08-engine/19-bb-protected-edge-policy.js)
- [parts/08-engine/20-calculate-advanced-metrics.js](parts/08-engine/20-calculate-advanced-metrics.js)
- [parts/08-engine/21-apply-sibling-market-contradiction-gate.js](parts/08-engine/21-apply-sibling-market-contradiction-gate.js)
- [parts/08-engine/22-trap-sample.js](parts/08-engine/22-trap-sample.js)
- [parts/08-engine/23-apply-bb-market-gate.js](parts/08-engine/23-apply-bb-market-gate.js)
- [parts/08-engine/24-p3-legacy-equal-weight-average.js](parts/08-engine/24-p3-legacy-equal-weight-average.js)
- [parts/08-engine/25-resolve-q1-team-total-projection.js](parts/08-engine/25-resolve-q1-team-total-projection.js)
- [parts/08-engine/26-get-pick.js](parts/08-engine/26-get-pick.js)
- [parts/08-engine/27-select-lock.js](parts/08-engine/27-select-lock.js)
- [parts/08-engine/28-get-confidence-grade-raw.js](parts/08-engine/28-get-confidence-grade-raw.js)
- [parts/08-engine/29-compute-ft-projection.js](parts/08-engine/29-compute-ft-projection.js)
- [parts/08-engine/30-compute-1-h-projection.js](parts/08-engine/30-compute-1-h-projection.js)
- [parts/08-engine/31-compute-second-half-projection.js](parts/08-engine/31-compute-second-half-projection.js)
- [parts/08-engine/32-enforce-grade-nan.js](parts/08-engine/32-enforce-grade-nan.js)
- [parts/08-engine/33-mm-wou-pick.js](parts/08-engine/33-mm-wou-pick.js)
- [parts/08-engine/34-team-ratings.js](parts/08-engine/34-team-ratings.js)
- [parts/08-engine/35-one-pick.js](parts/08-engine/35-one-pick.js)
- [parts/08-engine/36-more-markets.js](parts/08-engine/36-more-markets.js)

</details>

<details>
<summary><b>09. Predict page: from the numbers to the pick</b> (28)</summary>

- [parts/09-predict/01-page-league-section.html](parts/09-predict/01-page-league-section.html)
- [parts/09-predict/02-page-espn-section.html](parts/09-predict/02-page-espn-section.html)
- [parts/09-predict/03-page-a-2-h-section.html](parts/09-predict/03-page-a-2-h-section.html)
- [parts/09-predict/04-page-h2h-section.html](parts/09-predict/04-page-h2h-section.html)
- [parts/09-predict/05-validate-fetch-section.js](parts/09-predict/05-validate-fetch-section.js)
- [parts/09-predict/06-wipe-match-state.js](parts/09-predict/06-wipe-match-state.js)
- [parts/09-predict/07-get-pick-explanation-factors.js](parts/09-predict/07-get-pick-explanation-factors.js)
- [parts/09-predict/08-validate-required-prediction-data.js](parts/09-predict/08-validate-required-prediction-data.js)
- [parts/09-predict/09-build-result-rows.js](parts/09-predict/09-build-result-rows.js)
- [parts/09-predict/10-extract-inputs.js](parts/09-predict/10-extract-inputs.js)
- [parts/09-predict/11-validate-input-integrity-for-run.js](parts/09-predict/11-validate-input-integrity-for-run.js)
- [parts/09-predict/12-run-engine.js](parts/09-predict/12-run-engine.js)
- [parts/09-predict/13-run-engine-1-typo.js](parts/09-predict/13-run-engine-1-typo.js)
- [parts/09-predict/14-run-engine-1-policy-no-play-reason.js](parts/09-predict/14-run-engine-1-policy-no-play-reason.js)
- [parts/09-predict/15-run-engine-2.js](parts/09-predict/15-run-engine-2.js)
- [parts/09-predict/16-run-engine-3-qx-row.js](parts/09-predict/16-run-engine-3-qx-row.js)
- [parts/09-predict/17-run-engine-4-q1-team-market.js](parts/09-predict/17-run-engine-4-q1-team-market.js)
- [parts/09-predict/18-run-engine-5-p10-push.js](parts/09-predict/18-run-engine-5-p10-push.js)
- [parts/09-predict/19-run-engine-6-refresh-final-pick.js](parts/09-predict/19-run-engine-6-refresh-final-pick.js)
- [parts/09-predict/20-run-engine-7-q1-team-grade.js](parts/09-predict/20-run-engine-7-q1-team-grade.js)
- [parts/09-predict/21-run-engine-8-picks.js](parts/09-predict/21-run-engine-8-picks.js)
- [parts/09-predict/22-run-engine-9-final-picks-for-display.js](parts/09-predict/22-run-engine-9-final-picks-for-display.js)
- [parts/09-predict/23-run-engine-10-validate-final-prediction-integrity.js](parts/09-predict/23-run-engine-10-validate-final-prediction-integrity.js)
- [parts/09-predict/24-run-engine-11-lock-idx.js](parts/09-predict/24-run-engine-11-lock-idx.js)
- [parts/09-predict/25-run-engine-12-tracked-to-save.js](parts/09-predict/25-run-engine-12-tracked-to-save.js)
- [parts/09-predict/26-run-engine-13-actionable-picks.js](parts/09-predict/26-run-engine-13-actionable-picks.js)
- [parts/09-predict/27-run-engine-14.js](parts/09-predict/27-run-engine-14.js)
- [parts/09-predict/28-clear-all.js](parts/09-predict/28-clear-all.js)

</details>

<details>
<summary><b>10. Tracked Picks page</b> (35)</summary>

- [parts/10-tracked-picks/01-page-tracker-analytics-panel.html](parts/10-tracked-picks/01-page-tracker-analytics-panel.html)
- [parts/10-tracked-picks/02-get-tracker-state-local-score.js](parts/10-tracked-picks/02-get-tracker-state-local-score.js)
- [parts/10-tracked-picks/03-load-tracker-state-from-local.js](parts/10-tracked-picks/03-load-tracker-state-from-local.js)
- [parts/10-tracked-picks/04-default-tracker-derived-state.js](parts/10-tracked-picks/04-default-tracker-derived-state.js)
- [parts/10-tracked-picks/05-tracker-ledger-entry-for.js](parts/10-tracked-picks/05-tracker-ledger-entry-for.js)
- [parts/10-tracked-picks/06-resolve-tracked-pick-core.js](parts/10-tracked-picks/06-resolve-tracked-pick-core.js)
- [parts/10-tracked-picks/07-rd-build-tracker-derived-state-from.js](parts/10-tracked-picks/07-rd-build-tracker-derived-state-from.js)
- [parts/10-tracked-picks/08-ensure-tracked-pick-keys.js](parts/10-tracked-picks/08-ensure-tracked-pick-keys.js)
- [parts/10-tracked-picks/09-normalize-tracker-state.js](parts/10-tracked-picks/09-normalize-tracker-state.js)
- [parts/10-tracked-picks/10-push-tracker-state-to-server.js](parts/10-tracked-picks/10-push-tracker-state-to-server.js)
- [parts/10-tracked-picks/11-tk3-cache-read.js](parts/10-tracked-picks/11-tk3-cache-read.js)
- [parts/10-tracked-picks/12-tk3-load-missing-snapshots.js](parts/10-tracked-picks/12-tk3-load-missing-snapshots.js)
- [parts/10-tracked-picks/13-refresh-tracker-in-background.js](parts/10-tracked-picks/13-refresh-tracker-in-background.js)
- [parts/10-tracked-picks/14-poll-live-game-clocks-impl.js](parts/10-tracked-picks/14-poll-live-game-clocks-impl.js)
- [parts/10-tracked-picks/15-hydrate-tracked-picks.js](parts/10-tracked-picks/15-hydrate-tracked-picks.js)
- [parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts.js](parts/10-tracked-picks/16-reconcile-tracker-bucket-conflicts.js)
- [parts/10-tracked-picks/17-tracker-repair-sweep.js](parts/10-tracked-picks/17-tracker-repair-sweep.js)
- [parts/10-tracked-picks/18-sort-tracked-picks-by-status-and.js](parts/10-tracked-picks/18-sort-tracked-picks-by-status-and.js)
- [parts/10-tracked-picks/19-render-tracked-picks.js](parts/10-tracked-picks/19-render-tracked-picks.js)
- [parts/10-tracked-picks/20-tracker-look.js](parts/10-tracked-picks/20-tracker-look.js)
- [parts/10-tracked-picks/21-render-tracker-analytics-1-market-label.js](parts/10-tracked-picks/21-render-tracker-analytics-1-market-label.js)
- [parts/10-tracked-picks/22-render-tracker-analytics-2-report-body-html.js](parts/10-tracked-picks/22-render-tracker-analytics-2-report-body-html.js)
- [parts/10-tracked-picks/23-refresh-tracker-signal-snapshot.js](parts/10-tracked-picks/23-refresh-tracker-signal-snapshot.js)
- [parts/10-tracked-picks/24-handle-tracked-picks-action-click.js](parts/10-tracked-picks/24-handle-tracked-picks-action-click.js)
- [parts/10-tracked-picks/25-competition-matches-tracked-pick.js](parts/10-tracked-picks/25-competition-matches-tracked-pick.js)
- [parts/10-tracked-picks/26-archive-pull.js](parts/10-tracked-picks/26-archive-pull.js)
- [parts/10-tracked-picks/27-archive-flush-samples.js](parts/10-tracked-picks/27-archive-flush-samples.js)
- [parts/10-tracked-picks/28-add-tracked-picks.js](parts/10-tracked-picks/28-add-tracked-picks.js)
- [parts/10-tracked-picks/29-tk3-fetch-server-state-inner.js](parts/10-tracked-picks/29-tk3-fetch-server-state-inner.js)
- [parts/10-tracked-picks/30-tk3-push-delta-inner.js](parts/10-tracked-picks/30-tk3-push-delta-inner.js)
- [parts/10-tracked-picks/31-live-fetch-json.js](parts/10-tracked-picks/31-live-fetch-json.js)
- [parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot.js](parts/10-tracked-picks/32-build-tracked-pick-payload-1-snapshot.js)
- [parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload.js](parts/10-tracked-picks/33-build-tracked-pick-payload-2-payload.js)
- [parts/10-tracked-picks/34-auto-picks.js](parts/10-tracked-picks/34-auto-picks.js)
- [parts/10-tracked-picks/35-tracker-fullscreen.js](parts/10-tracked-picks/35-tracker-fullscreen.js)

</details>

<details>
<summary><b>11. Settling picks: win, loss, push</b> (10)</summary>

- [parts/11-settle-picks/01-shadow-settle-from-competition.js](parts/11-settle-picks/01-shadow-settle-from-competition.js)
- [parts/11-settle-picks/02-validate-manual-settlement-score.js](parts/11-settle-picks/02-validate-manual-settlement-score.js)
- [parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick.js](parts/11-settle-picks/03-apply-manual-settlement-to-tracked-pick.js)
- [parts/11-settle-picks/04-is-pick-period-complete.js](parts/11-settle-picks/04-is-pick-period-complete.js)
- [parts/11-settle-picks/05-apply-auto-settle-status.js](parts/11-settle-picks/05-apply-auto-settle-status.js)
- [parts/11-settle-picks/06-settle-pending-picks-from-competition.js](parts/11-settle-picks/06-settle-pending-picks-from-competition.js)
- [parts/11-settle-picks/07-settle-gate.js](parts/11-settle-picks/07-settle-gate.js)
- [parts/11-settle-picks/08-settle-tracked-pick-from-competition-core.js](parts/11-settle-picks/08-settle-tracked-pick-from-competition-core.js)
- [parts/11-settle-picks/09-record-settled-results-now.js](parts/11-settle-picks/09-record-settled-results-now.js)
- [parts/11-settle-picks/10-refresh-tracked-pick-results.js](parts/11-settle-picks/10-refresh-tracked-pick-results.js)

</details>

<details>
<summary><b>12. Learner</b> (71)</summary>

- [parts/12-learner/01-learners-are-fully-automatic.js](parts/12-learner/01-learners-are-fully-automatic.js)
- [parts/12-learner/02-get-market-calibration-correction.js](parts/12-learner/02-get-market-calibration-correction.js)
- [parts/12-learner/03-tunable-param-registry.js](parts/12-learner/03-tunable-param-registry.js)
- [parts/12-learner/04-set-tunable-param.js](parts/12-learner/04-set-tunable-param.js)
- [parts/12-learner/05-mark-tuner-proposal-freshness.js](parts/12-learner/05-mark-tuner-proposal-freshness.js)
- [parts/12-learner/06-apply-tuner-proposal.js](parts/12-learner/06-apply-tuner-proposal.js)
- [parts/12-learner/07-refresh-all-market-ece-from-tracker.js](parts/12-learner/07-refresh-all-market-ece-from-tracker.js)
- [parts/12-learner/08-edge-mining.js](parts/12-learner/08-edge-mining.js)
- [parts/12-learner/09-start-finish-tendency.js](parts/12-learner/09-start-finish-tendency.js)
- [parts/12-learner/10-evaluate-pick-with-params.js](parts/12-learner/10-evaluate-pick-with-params.js)
- [parts/12-learner/11-run-coordinate-ascent-tuner.js](parts/12-learner/11-run-coordinate-ascent-tuner.js)
- [parts/12-learner/12-observed-league-margin-threshold.js](parts/12-learner/12-observed-league-margin-threshold.js)
- [parts/12-learner/13-get-live-config-fingerprint.js](parts/12-learner/13-get-live-config-fingerprint.js)
- [parts/12-learner/14-get-bucket-reliability-score.js](parts/12-learner/14-get-bucket-reliability-score.js)
- [parts/12-learner/15-collapse-picks-to-event-observations.js](parts/12-learner/15-collapse-picks-to-event-observations.js)
- [parts/12-learner/16-line-score.js](parts/12-learner/16-line-score.js)
- [parts/12-learner/17-learner-1-al-safe-clone.js](parts/12-learner/17-learner-1-al-safe-clone.js)
- [parts/12-learner/18-learner-2-al-vault-flush-run.js](parts/12-learner/18-learner-2-al-vault-flush-run.js)
- [parts/12-learner/19-learner-3-al-vault-restore.js](parts/12-learner/19-learner-3-al-vault-restore.js)
- [parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot.js](parts/12-learner/20-learner-4-al-seal-original-prediction-snapshot.js)
- [parts/12-learner/21-learner-5-al-put-batch.js](parts/12-learner/21-learner-5-al-put-batch.js)
- [parts/12-learner/22-learner-6-ir-repair-market.js](parts/12-learner/22-learner-6-ir-repair-market.js)
- [parts/12-learner/23-learner-7-input-repair-run.js](parts/12-learner/23-learner-7-input-repair-run.js)
- [parts/12-learner/24-learner-8-al-purge-unsettled-records.js](parts/12-learner/24-learner-8-al-purge-unsettled-records.js)
- [parts/12-learner/25-learner-9-al-init.js](parts/12-learner/25-learner-9-al-init.js)
- [parts/12-learner/26-learner-10-al-legacy-actual-value.js](parts/12-learner/26-learner-10-al-legacy-actual-value.js)
- [parts/12-learner/27-learner-11-al-capture-prediction-batch.js](parts/12-learner/27-learner-11-al-capture-prediction-batch.js)
- [parts/12-learner/28-learner-12-al-competition-scores.js](parts/12-learner/28-learner-12-al-competition-scores.js)
- [parts/12-learner/29-learner-13-al-settle-from-competition.js](parts/12-learner/29-learner-13-al-settle-from-competition.js)
- [parts/12-learner/30-learner-14-al-settle-from-qx-store.js](parts/12-learner/30-learner-14-al-settle-from-qx-store.js)
- [parts/12-learner/31-learner-15-al-forecast-error-profile.js](parts/12-learner/31-learner-15-al-forecast-error-profile.js)
- [parts/12-learner/32-learner-16-al-analyze-threshold-bucket.js](parts/12-learner/32-learner-16-al-analyze-threshold-bucket.js)
- [parts/12-learner/33-learner-17-al-fit-bias-with-validation.js](parts/12-learner/33-learner-17-al-fit-bias-with-validation.js)
- [parts/12-learner/34-learner-18-al-train-all.js](parts/12-learner/34-learner-18-al-train-all.js)
- [parts/12-learner/35-learner-19-al-import-file.js](parts/12-learner/35-learner-19-al-import-file.js)
- [parts/12-learner/36-al-render-page-1-recent-html.js](parts/12-learner/36-al-render-page-1-recent-html.js)
- [parts/12-learner/37-al-render-page-2.js](parts/12-learner/37-al-render-page-2.js)
- [parts/12-learner/38-learner-23-bbo-snapshot-estimator.js](parts/12-learner/38-learner-23-bbo-snapshot-estimator.js)
- [parts/12-learner/39-learner-24-bbo-backtest.js](parts/12-learner/39-learner-24-bbo-backtest.js)
- [parts/12-learner/40-learner-25-br-run.js](parts/12-learner/40-learner-25-br-run.js)
- [parts/12-learner/41-learner-26-br-render.js](parts/12-learner/41-learner-26-br-render.js)
- [parts/12-learner/42-omega-1-boot-ci.js](parts/12-learner/42-omega-1-boot-ci.js)
- [parts/12-learner/43-omega-2-hist-event-row.js](parts/12-learner/43-omega-2-hist-event-row.js)
- [parts/12-learner/44-omega-3-recover-historical-ledger.js](parts/12-learner/44-omega-3-recover-historical-ledger.js)
- [parts/12-learner/45-omega-4-load-facts.js](parts/12-learner/45-omega-4-load-facts.js)
- [parts/12-learner/46-omega-5-build-facts.js](parts/12-learner/46-omega-5-build-facts.js)
- [parts/12-learner/47-omega-6-mem-predict.js](parts/12-learner/47-omega-6-mem-predict.js)
- [parts/12-learner/48-omega-7-run-lab.js](parts/12-learner/48-omega-7-run-lab.js)
- [parts/12-learner/49-omega-8-core-proj.js](parts/12-learner/49-omega-8-core-proj.js)
- [parts/12-learner/50-omega-9-run-core-lab.js](parts/12-learner/50-omega-9-run-core-lab.js)
- [parts/12-learner/51-omega-10-core-canary.js](parts/12-learner/51-omega-10-core-canary.js)
- [parts/12-learner/52-omega-11-catch-up-settle.js](parts/12-learner/52-omega-11-catch-up-settle.js)
- [parts/12-learner/53-omega-12-settle-pull.js](parts/12-learner/53-omega-12-settle-pull.js)
- [parts/12-learner/54-omega-13-watchdog.js](parts/12-learner/54-omega-13-watchdog.js)
- [parts/12-learner/55-omega-14-learner-change-report.js](parts/12-learner/55-omega-14-learner-change-report.js)
- [parts/12-learner/56-omega-15-css.js](parts/12-learner/56-omega-15-css.js)
- [parts/12-learner/57-omega-16-info.js](parts/12-learner/57-omega-16-info.js)
- [parts/12-learner/58-omega-17-learning-hub-html.js](parts/12-learner/58-omega-17-learning-hub-html.js)
- [parts/12-learner/59-omega-18-render.js](parts/12-learner/59-omega-18-render.js)
- [parts/12-learner/60-omega-19.js](parts/12-learner/60-omega-19.js)
- [parts/12-learner/61-learner-copy.js](parts/12-learner/61-learner-copy.js)
- [parts/12-learner/62-learner-mode-at-start.js](parts/12-learner/62-learner-mode-at-start.js)
- [parts/12-learner/63-edge-lab-1-ledger-rows.js](parts/12-learner/63-edge-lab-1-ledger-rows.js)
- [parts/12-learner/64-edge-lab-2-replay-scope.js](parts/12-learner/64-edge-lab-2-replay-scope.js)
- [parts/12-learner/65-edge-lab-3-calibration.js](parts/12-learner/65-edge-lab-3-calibration.js)
- [parts/12-learner/66-edge-lab-4-render-pause.js](parts/12-learner/66-edge-lab-4-render-pause.js)
- [parts/12-learner/67-edge-lab-5.js](parts/12-learner/67-edge-lab-5.js)
- [parts/12-learner/68-edge-lab-two-1-w.js](parts/12-learner/68-edge-lab-two-1-w.js)
- [parts/12-learner/69-edge-lab-two-2-line-watch-tick.js](parts/12-learner/69-edge-lab-two-2-line-watch-tick.js)
- [parts/12-learner/70-edge-lab-two-3-render-tools.js](parts/12-learner/70-edge-lab-two-3-render-tools.js)
- [parts/12-learner/71-learn-tidy.js](parts/12-learner/71-learn-tidy.js)

</details>

<details>
<summary><b>13. Brain that works in the background</b> (29)</summary>

- [parts/ORDER-shared-bb-evidence-engine.js](parts/ORDER-shared-bb-evidence-engine.js)
- [parts/13-background-brain/01-shadow-slate-guard.js](parts/13-background-brain/01-shadow-slate-guard.js)
- [parts/13-background-brain/02-last5-shadow-log-veto.js](parts/13-background-brain/02-last5-shadow-log-veto.js)
- [parts/13-background-brain/03-resolve-team-venue-is-home.js](parts/13-background-brain/03-resolve-team-venue-is-home.js)
- [parts/13-background-brain/04-shadow-veto-lab.js](parts/13-background-brain/04-shadow-veto-lab.js)
- [parts/13-background-brain/05-point-in-time-window.js](parts/13-background-brain/05-point-in-time-window.js)
- [parts/13-background-brain/06-flatten.js](parts/13-background-brain/06-flatten.js)
- [parts/13-background-brain/07-coverage-matrix.js](parts/13-background-brain/07-coverage-matrix.js)
- [parts/13-background-brain/08-complete-games.js](parts/13-background-brain/08-complete-games.js)
- [parts/13-background-brain/09-projection-experiment.js](parts/13-background-brain/09-projection-experiment.js)
- [parts/13-background-brain/10-threshold-experiment.js](parts/13-background-brain/10-threshold-experiment.js)
- [parts/13-background-brain/11-canary-monitor.js](parts/13-background-brain/11-canary-monitor.js)
- [parts/13-background-brain/12-advance-promotions.js](parts/13-background-brain/12-advance-promotions.js)
- [parts/13-background-brain/13-honest-walk.js](parts/13-background-brain/13-honest-walk.js)
- [parts/13-background-brain/14-rated-report.js](parts/13-background-brain/14-rated-report.js)
- [parts/13-background-brain/14a-centre.js](parts/13-background-brain/14a-centre.js)
- [parts/13-background-brain/14b-exam.js](parts/13-background-brain/14b-exam.js)
- [parts/13-background-brain/15-run-all.js](parts/13-background-brain/15-run-all.js)
- [parts/13-background-brain/16-evidence-runner-1-live-changes-html.js](parts/13-background-brain/16-evidence-runner-1-live-changes-html.js)
- [parts/13-background-brain/16b-exam-html.js](parts/13-background-brain/16b-exam-html.js)
- [parts/13-background-brain/16c-centre-html.js](parts/13-background-brain/16c-centre-html.js)
- [parts/13-background-brain/16d-health-html.js](parts/13-background-brain/16d-health-html.js)
- [parts/13-background-brain/17-evidence-runner-2-card-html.js](parts/13-background-brain/17-evidence-runner-2-card-html.js)
- [parts/13-background-brain/18-evidence-promotion.js](parts/13-background-brain/18-evidence-promotion.js)
- [parts/13-background-brain/19-specials.js](parts/13-background-brain/19-specials.js)
- [parts/13-background-brain/20-fast-repredict.js](parts/13-background-brain/20-fast-repredict.js)
- [parts/13-background-brain/21-ready.js](parts/13-background-brain/21-ready.js)
- [parts/13-background-brain/22-shadow-slate-1-book-plan.js](parts/13-background-brain/22-shadow-slate-1-book-plan.js)
- [parts/13-background-brain/23-shadow-slate-2-main.js](parts/13-background-brain/23-shadow-slate-2-main.js)

</details>

<details>
<summary><b>14. Auto Parlay</b> (18)</summary>

- [parts/14-auto-parlay/01-page-ap-modal.html](parts/14-auto-parlay/01-page-ap-modal.html)
- [parts/14-auto-parlay/02-load.js](parts/14-auto-parlay/02-load.js)
- [parts/14-auto-parlay/03-ap-attach-sporty-book.js](parts/14-auto-parlay/03-ap-attach-sporty-book.js)
- [parts/14-auto-parlay/04-ap-resolve-sporty-book-async.js](parts/14-auto-parlay/04-ap-resolve-sporty-book-async.js)
- [parts/14-auto-parlay/05-select-parlay-ex.js](parts/14-auto-parlay/05-select-parlay-ex.js)
- [parts/14-auto-parlay/06-draw-leagues-all.js](parts/14-auto-parlay/06-draw-leagues-all.js)
- [parts/14-auto-parlay/07-predict-one-now.js](parts/14-auto-parlay/07-predict-one-now.js)
- [parts/14-auto-parlay/08-ap-tracked-picks-for.js](parts/14-auto-parlay/08-ap-tracked-picks-for.js)
- [parts/14-auto-parlay/09-ap-shadow-slate-picks-for.js](parts/14-auto-parlay/09-ap-shadow-slate-picks-for.js)
- [parts/14-auto-parlay/10-run-loop.js](parts/14-auto-parlay/10-run-loop.js)
- [parts/14-auto-parlay/11-render-all-games.js](parts/14-auto-parlay/11-render-all-games.js)
- [parts/14-auto-parlay/12-sporty-validate-live-selection.js](parts/14-auto-parlay/12-sporty-validate-live-selection.js)
- [parts/14-auto-parlay/13-book-slip-now.js](parts/14-auto-parlay/13-book-slip-now.js)
- [parts/14-auto-parlay/14-run-split.js](parts/14-auto-parlay/14-run-split.js)
- [parts/14-auto-parlay/15-bind.js](parts/14-auto-parlay/15-bind.js)
- [parts/14-auto-parlay/16-bb-auto-parlay.js](parts/14-auto-parlay/16-bb-auto-parlay.js)
- [parts/14-auto-parlay/17-ticket-book.js](parts/14-auto-parlay/17-ticket-book.js)
- [parts/14-auto-parlay/18-lock-rank.js](parts/14-auto-parlay/18-lock-rank.js)

</details>

<details>
<summary><b>15. Results by match and reports</b> (1)</summary>

- [parts/15-results-and-reports/01-results-by-match.js](parts/15-results-and-reports/01-results-by-match.js)

</details>

<details>
<summary><b>16. Debug</b> (16)</summary>

- [parts/16-debug/01-cloudflare-count.js](parts/16-debug/01-cloudflare-count.js)
- [parts/16-debug/02-early-debug.js](parts/16-debug/02-early-debug.js)
- [parts/16-debug/03-last5-build-form-window-diagnostics.js](parts/16-debug/03-last5-build-form-window-diagnostics.js)
- [parts/16-debug/04-classify-engine-diagnostic.js](parts/16-debug/04-classify-engine-diagnostic.js)
- [parts/16-debug/05-loss-forensics.js](parts/16-debug/05-loss-forensics.js)
- [parts/16-debug/06-tracker-debug.js](parts/16-debug/06-tracker-debug.js)
- [parts/16-debug/07-debug-panel.js](parts/16-debug/07-debug-panel.js)
- [parts/16-debug/08-trigger-tracker-military-raid.js](parts/16-debug/08-trigger-tracker-military-raid.js)
- [parts/16-debug/09-copy-tracker-data.js](parts/16-debug/09-copy-tracker-data.js)
- [parts/16-debug/10-render-header-error-state.js](parts/16-debug/10-render-header-error-state.js)
- [parts/16-debug/11-build-fetch-audit-issues.js](parts/16-debug/11-build-fetch-audit-issues.js)
- [parts/16-debug/12-pace-audit-read-inputs.js](parts/16-debug/12-pace-audit-read-inputs.js)
- [parts/16-debug/13-build-pace-audit-observation.js](parts/16-debug/13-build-pace-audit-observation.js)
- [parts/16-debug/14-render-health-dashboard-panel.js](parts/16-debug/14-render-health-dashboard-panel.js)
- [parts/16-debug/15-pace-audit-self-derived-period-reconciliation.js](parts/16-debug/15-pace-audit-self-derived-period-reconciliation.js)
- [parts/16-debug/16-compute-model-health-from-picks.js](parts/16-debug/16-compute-model-health-from-picks.js)

</details>

<details>
<summary><b>17. Phone app: messages, storage, refresh, cloud copy</b> (10)</summary>

- [parts/17-phone-app/01-durable-storage-1-open-db.js](parts/17-phone-app/01-durable-storage-1-open-db.js)
- [parts/17-phone-app/02-durable-storage-2-merge-stores.js](parts/17-phone-app/02-durable-storage-2-merge-stores.js)
- [parts/17-phone-app/03-durable-storage-3-sync-ledger.js](parts/17-phone-app/03-durable-storage-3-sync-ledger.js)
- [parts/17-phone-app/04-durable-storage-4-drain-main-ledger.js](parts/17-phone-app/04-durable-storage-4-drain-main-ledger.js)
- [parts/17-phone-app/05-durable-storage-5-restore-from-input.js](parts/17-phone-app/05-durable-storage-5-restore-from-input.js)
- [parts/17-phone-app/06-no-last-visit.js](parts/17-phone-app/06-no-last-visit.js)
- [parts/17-phone-app/09-refresh-fab.js](parts/17-phone-app/09-refresh-fab.js)
- [parts/17-phone-app/10-app-notify.js](parts/17-phone-app/10-app-notify.js)
- [parts/17-phone-app/11-app-fullbleed.js](parts/17-phone-app/11-app-fullbleed.js)
- [parts/17-phone-app/12-refresh-on-open.js](parts/17-phone-app/12-refresh-on-open.js)

</details>

<details>
<summary><b>18. Look: colours, sizes, places</b> (12)</summary>

- [parts/18-look/01-engine-1-dark-mode-section.css](parts/18-look/01-engine-1-dark-mode-section.css)
- [parts/18-look/02-engine-2-autocomplete-list-fetch-status.css](parts/18-look/02-engine-2-autocomplete-list-fetch-status.css)
- [parts/18-look/03-engine-3-tracked-picks-table-dark-mode.css](parts/18-look/03-engine-3-tracked-picks-table-dark-mode.css)
- [parts/18-look/04-engine-4-engine-alert-tracker-kpi-card.css](parts/18-look/04-engine-4-engine-alert-tracker-kpi-card.css)
- [parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css](parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css)
- [parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table.css](parts/18-look/06-engine-6-bb-edge-lab-tracked-picks-table.css)
- [parts/18-look/07-theme.js](parts/18-look/07-theme.js)
- [parts/18-look/08-league-picker.css](parts/18-look/08-league-picker.css)
- [parts/18-look/09-auto-parlay.css](parts/18-look/09-auto-parlay.css)
- [parts/18-look/10-copy-confirm.js](parts/18-look/10-copy-confirm.js)
- [parts/18-look/11-tracker-fullscreen.css](parts/18-look/11-tracker-fullscreen.css)
- [parts/18-look/12-touch-area.css](parts/18-look/12-touch-area.css)

</details>

<details>
<summary><b>19. Server</b> (27)</summary>

- [parts/ORDER-new-worker.js](parts/ORDER-new-worker.js)
- [parts/19-server/01-sb-settle-batch-candidate.js](parts/19-server/01-sb-settle-batch-candidate.js)
- [parts/19-server/02-sporty-bet-gate-1-fetch-locked.js](parts/19-server/02-sporty-bet-gate-1-fetch-locked.js)
- [parts/19-server/03-sporty-bet-gate-2-repair-tick.js](parts/19-server/03-sporty-bet-gate-2-repair-tick.js)
- [parts/19-server/04-sporty-bet-gate-3-settle-scan-step.js](parts/19-server/04-sporty-bet-gate-3-settle-scan-step.js)
- [parts/19-server/05-sb-gate-fetch.js](parts/19-server/05-sb-gate-fetch.js)
- [parts/19-server/06-sporty-book-route.js](parts/19-server/06-sporty-book-route.js)
- [parts/19-server/07-sporty-booking-route.js](parts/19-server/07-sporty-booking-route.js)
- [parts/19-server/09-game-numbers.js](parts/19-server/09-game-numbers.js)
- [parts/19-server/10-srm-team-score.js](parts/19-server/10-srm-team-score.js)
- [parts/19-server/10a-sporty-menu.js](parts/19-server/10a-sporty-menu.js)
- [parts/19-server/11-book-translate.js](parts/19-server/11-book-translate.js)
- [parts/19-server/12-book-games.js](parts/19-server/12-book-games.js)
- [parts/19-server/12-sporty-route.js](parts/19-server/12-sporty-route.js)
- [parts/19-server/13-write-tracker-state.js](parts/19-server/13-write-tracker-state.js)
- [parts/19-server/14-tk3-delta-attempt.js](parts/19-server/14-tk3-delta-attempt.js)
- [parts/19-server/15-evidence-route.js](parts/19-server/15-evidence-route.js)
- [parts/19-server/16-ratings-route.js](parts/19-server/16-ratings-route.js)
- [parts/19-server/17-hist-handle-chunk-put.js](parts/19-server/17-hist-handle-chunk-put.js)
- [parts/19-server/18-inventory-route.js](parts/19-server/18-inventory-route.js)
- [parts/19-server/19-lock-route.js](parts/19-server/19-lock-route.js)
- [parts/19-server/20-learn-handle-get.js](parts/19-server/20-learn-handle-get.js)
- [parts/19-server/21-learn-handle-post.js](parts/19-server/21-learn-handle-post.js)
- [parts/19-server/22-worker-v3-default.js](parts/19-server/22-worker-v3-default.js)
- [parts/19-server/23-extra-prices.js](parts/19-server/23-extra-prices.js)
- [parts/19-server/23-push-watch-tick.js](parts/19-server/23-push-watch-tick.js)
- [parts/19-server/24-push-route.js](parts/19-server/24-push-route.js)

</details>

<details>
<summary><b>20. Files that all six engines share</b> (23)</summary>

- [shared/absences.js](shared/absences.js)
- [shared/bb-compact.js](shared/bb-compact.js)
- [shared/bb-teams.js](shared/bb-teams.js)
- [shared/brain-watch.js](shared/brain-watch.js)
- [shared/data-quality.js](shared/data-quality.js)
- [shared/decided.js](shared/decided.js)
- [shared/games-used.js](shared/games-used.js)
- [shared/learner-honest.js](shared/learner-honest.js)
- [shared/line-watch.js](shared/line-watch.js)
- [shared/look.css](shared/look.css)
- [shared/look.js](shared/look.js)
- [shared/match-list.js](shared/match-list.js)
- [shared/match-open.js](shared/match-open.js)
- [shared/more-markets.js](shared/more-markets.js)
- [shared/one-rule.js](shared/one-rule.js)
- [shared/price-rule.js](shared/price-rule.js)
- [shared/push-all.js](shared/push-all.js)
- [shared/raid.js](shared/raid.js)
- [shared/slip-bangbet.js](shared/slip-bangbet.js)
- [shared/slip-book.js](shared/slip-book.js)
- [shared/slip-mix.js](shared/slip-mix.js)
- [shared/switches.js](shared/switches.js)
- [shared/table-view.js](shared/table-view.js)

</details>

<details>
<summary><b>21. Server: its other files</b> (7)</summary>

- [worker/bb-line-history.js](worker/bb-line-history.js)
- [worker/bb-snapshot.js](worker/bb-snapshot.js)
- [worker/book-lines.js](worker/book-lines.js)
- [worker/book-log.js](worker/book-log.js)
- [worker/books-sport.js](worker/books-sport.js)
- [worker/books.js](worker/books.js)
- [worker/usage.js](worker/usage.js)

</details>

<details>
<summary><b>22. App: service worker and small pages</b> (12)</summary>

- [american-football/index.html](american-football/index.html)
- [baseball/index.html](baseball/index.html)
- [football/index.html](football/index.html)
- [functions/_side.js](functions/_side.js)
- [functions/american-football/[[path]].js](functions/american-football/%5B%5Bpath%5D%5D.js)
- [functions/baseball/[[path]].js](functions/baseball/%5B%5Bpath%5D%5D.js)
- [functions/football/[[path]].js](functions/football/%5B%5Bpath%5D%5D.js)
- [functions/ice-hockey/[[path]].js](functions/ice-hockey/%5B%5Bpath%5D%5D.js)
- [functions/tennis/[[path]].js](functions/tennis/%5B%5Bpath%5D%5D.js)
- [ice-hockey/index.html](ice-hockey/index.html)
- [sw-app.js](sw-app.js)
- [tennis/index.html](tennis/index.html)

</details>

<details>
<summary><b>23. Jobs and tools that run on GitHub</b> (74)</summary>

- [tools/audit.mjs](tools/audit.mjs)
- [tools/autopause-sim.js](tools/autopause-sim.js)
- [tools/backtest-core.mjs](tools/backtest-core.mjs)
- [tools/backtest-job.mjs](tools/backtest-job.mjs)
- [tools/book-check.mjs](tools/book-check.mjs)
- [tools/books-core.mjs](tools/books-core.mjs)
- [tools/box-core.mjs](tools/box-core.mjs)
- [tools/brain-open.mjs](tools/brain-open.mjs)
- [tools/build.mjs](tools/build.mjs)
- [tools/cf-usage.py](tools/cf-usage.py)
- [tools/clock.mjs](tools/clock.mjs)
- [tools/door-core.mjs](tools/door-core.mjs)
- [tools/early-core.mjs](tools/early-core.mjs)
- [tools/ev-lab.mjs](tools/ev-lab.mjs)
- [tools/every-ten.mjs](tools/every-ten.mjs)
- [tools/evidence-job.js](tools/evidence-job.js)
- [tools/example-job.mjs](tools/example-job.mjs)
- [tools/facts-core.mjs](tools/facts-core.mjs)
- [tools/games-core.mjs](tools/games-core.mjs)
- [tools/games-job.mjs](tools/games-job.mjs)
- [tools/health-job.mjs](tools/health-job.mjs)
- [tools/health-sport.mjs](tools/health-sport.mjs)
- [tools/home-job.mjs](tools/home-job.mjs)
- [tools/honest-lab.js](tools/honest-lab.js)
- [tools/learner-sim.js](tools/learner-sim.js)
- [tools/line-history-job.mjs](tools/line-history-job.mjs)
- [tools/lines-lab.mjs](tools/lines-lab.mjs)
- [tools/lock-inputs.mjs](tools/lock-inputs.mjs)
- [tools/locked-notes.mjs](tools/locked-notes.mjs)
- [tools/meetings-job.mjs](tools/meetings-job.mjs)
- [tools/mismatch-core.mjs](tools/mismatch-core.mjs)
- [tools/money-core.mjs](tools/money-core.mjs)
- [tools/overtime-job.mjs](tools/overtime-job.mjs)
- [tools/past-lines-ask.mjs](tools/past-lines-ask.mjs)
- [tools/past-lines-job.mjs](tools/past-lines-job.mjs)
- [tools/past-lines.mjs](tools/past-lines.mjs)
- [tools/picks-job.mjs](tools/picks-job.mjs)
- [tools/players-core.mjs](tools/players-core.mjs)
- [tools/players-job.mjs](tools/players-job.mjs)
- [tools/players-read.mjs](tools/players-read.mjs)
- [tools/players-sport.mjs](tools/players-sport.mjs)
- [tools/players-value.mjs](tools/players-value.mjs)
- [tools/pool-core.mjs](tools/pool-core.mjs)
- [tools/pool-job.mjs](tools/pool-job.mjs)
- [tools/pooling-sim.js](tools/pooling-sim.js)
- [tools/r2-cleanup.py](tools/r2-cleanup.py)
- [tools/r2-sizes.py](tools/r2-sizes.py)
- [tools/r2-store.mjs](tools/r2-store.mjs)
- [tools/ratings-bench.mjs](tools/ratings-bench.mjs)
- [tools/ratings-core.mjs](tools/ratings-core.mjs)
- [tools/ratings-job.mjs](tools/ratings-job.mjs)
- [tools/ready-job.mjs](tools/ready-job.mjs)
- [tools/record-job.mjs](tools/record-job.mjs)
- [tools/record-pack.js](tools/record-pack.js)
- [tools/ref-job.mjs](tools/ref-job.mjs)
- [tools/rules-core.mjs](tools/rules-core.mjs)
- [tools/rules-job.mjs](tools/rules-job.mjs)
- [tools/run-end.js](tools/run-end.js)
- [tools/season-store.mjs](tools/season-store.mjs)
- [tools/settings-core.mjs](tools/settings-core.mjs)
- [tools/settings-job.mjs](tools/settings-job.mjs)
- [tools/settings-run.mjs](tools/settings-run.mjs)
- [tools/shadow-slate-job.js](tools/shadow-slate-job.js)
- [tools/signals-core.mjs](tools/signals-core.mjs)
- [tools/signals-job.mjs](tools/signals-job.mjs)
- [tools/slate-report.mjs](tools/slate-report.mjs)
- [tools/specials-core.mjs](tools/specials-core.mjs)
- [tools/specials-job.mjs](tools/specials-job.mjs)
- [tools/stakes-core.mjs](tools/stakes-core.mjs)
- [tools/switches-sport.mjs](tools/switches-sport.mjs)
- [tools/switches.mjs](tools/switches.mjs)
- [tools/waiting-games.mjs](tools/waiting-games.mjs)
- [tools/window-job.mjs](tools/window-job.mjs)
- [tools/worker-lock.js](tools/worker-lock.js)

</details>

<details>
<summary><b>24. Timers on GitHub</b> (14)</summary>

- [.github/workflows/backtest.yml](.github/workflows/backtest.yml)
- [.github/workflows/brain.yml](.github/workflows/brain.yml)
- [.github/workflows/cf-usage.yml](.github/workflows/cf-usage.yml)
- [.github/workflows/clock.yml](.github/workflows/clock.yml)
- [.github/workflows/deploy-worker.yml](.github/workflows/deploy-worker.yml)
- [.github/workflows/evidence-engine.yml](.github/workflows/evidence-engine.yml)
- [.github/workflows/line-history.yml](.github/workflows/line-history.yml)
- [.github/workflows/locked-inputs.yml](.github/workflows/locked-inputs.yml)
- [.github/workflows/page-tests.yml](.github/workflows/page-tests.yml)
- [.github/workflows/r2-cleanup.yml](.github/workflows/r2-cleanup.yml)
- [.github/workflows/seal.yml](.github/workflows/seal.yml)
- [.github/workflows/shadow-slate.yml](.github/workflows/shadow-slate.yml)
- [.github/workflows/slate-report.yml](.github/workflows/slate-report.yml)
- [.github/workflows/switches.yml](.github/workflows/switches.yml)

</details>

`index.html`, `new-worker.js`, `shared/bb-evidence-engine.js` do not stand here: they are joined from these small files by `node tools/build.mjs` when the engine is published, because the phone and the server ask for one file.

<!-- FILES END -->

## Notes

- [LOCKED-NOTES.md](LOCKED-NOTES.md): what the owner chose
- [AUDIT-PROMPT.md](AUDIT-PROMPT.md): how an audit goes
- [MAP.md](MAP.md): every file, what stands in it and which files it works with
