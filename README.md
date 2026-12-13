# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/shawnyoos/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/shawnyoos/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

LaunchScope is a token launch radar for the make.fun "Build the best token launch radar" bounty. It reads a sealed DefiLlama snapshot, finds protocols that have not issued a token yet (excluding wrapped/staked derivatives of already-traded protocols), and ranks 198 of them by implied launch value with a peer-multiple model (pmr-2): each protocol's category multiple is the median mcap/TVL of its live-token peers, capped at 1.25 before shrinking toward the global median (so a category priced by one outlier peer cannot price its members as if that evidence were solid), then adjusted for 7-day momentum and tracked age. Every row shows its multiple and peer count, a readiness score, and a 6-step farm plan with cost and time per step. The dashboard offers category and watchlist filters, a per-protocol detail drawer with the full multiple breakdown, and the multiples table behind the ranking. Output is deterministic: rerunning on the same snapshot produces byte-identical board and dossier files.

## Run it

```sh
# place the snapshot at /input/snapshot.json, then:
node main.ts
# writes /output/board.json, /output/dossier.json, the dashboard data,
# and copies dashboard/ and screenshots/ into /output
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
