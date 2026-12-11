# Preservation ledger for integration

Audit source: `FLOWZONE-REDESIGN-AUDIT.md` P01–P35. **Observed** means a read-only local/demo or deployed surface was seen in mission 01; it does not verify writes or backend behavior. **Source retained** means 01 did not edit the owning implementation. The listed owner must execute the scenario during its mission, and 07 repeats preservation checks on the combined branch. Evidence for 01's observations is in `VALIDATION-01.md` and `evidence/`.

| ID  | Owner               | Manual scenario for owner / 07                                 | Mission 01 result                                                              |
| --- | ------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| P01 | 01 UI / 02 security | Demo entry, private route rejection, sign-out and account menu | Demo entry observed; auth security pending 02                                  |
| P02 | 01                  | Navigate all five routes, deep link, back, skip link           | Five routes observed; shell retained                                           |
| P03 | 01 UI / 02 parse    | Open capture each route; parse, correct, save and retry        | One-click review observed; no save                                             |
| P04 | 02                  | Offline capture owner isolation, replay, retry, discard        | Source retained; pending 02                                                    |
| P05 | 02 / 01 icons       | Cached Today, install metadata, cache clearing, icons          | Cached Today observed after service failure; icons hash-matched; pending 02    |
| P06 | 04                  | Inbox list, pagination and unprojected item                    | List observed; writes pending 04                                               |
| P07 | 04                  | Edit every task field and reload                               | Detail read-only observed; pending 04                                          |
| P08 | 04                  | Complete, reopen, in-progress, state labels                    | Labels observed; writes pending 04                                             |
| P09 | 04                  | Add one-level subtask, order steps                             | Source retained; pending 04                                                    |
| P10 | 04 UI / 02 logic    | Each recurrence mode, pause, skip, occurrence records          | Source retained; pending 02/04                                                 |
| P11 | 04                  | Project create/rename/remove and retained tasks                | Home project observed; writes pending 04                                       |
| P12 | 04                  | Energy, rule suggestions, edit plan, ten-item cap              | Today order observed; writes pending 04                                        |
| P13 | 04 / 03             | Water/List, reorder, remove, focus route                       | Hero leaf focus route observed; plan mutations pending 04                      |
| P14 | 04                  | Each fresh-look reason and action                              | Read-only list observed; writes pending 04                                     |
| P15 | 04 / 02             | Three-skip suggestion, no duplicate recurrence                 | Source retained; pending 02/04                                                 |
| P16 | 03                  | Focus task/step, complete/reopen, next                         | Focus route observed; writes pending 03                                        |
| P17 | 03                  | Timer off default, controls, estimate/default                  | Timer-off view observed; timing pending 03                                     |
| P18 | 03 / 06             | Park thought as linked note; permitted AI help                 | Source retained; pending 03/06                                                 |
| P19 | 05                  | Note and journal CRUD plus links                               | Saved note read-only observed; writes pending 05                               |
| P20 | 05                  | Notes/Journal/All filters and saved navigation                 | Notes observed; filters pending 05                                             |
| P21 | 04 / 05             | Task-linked note and prefilled deep link                       | Source retained; pending 04/05                                                 |
| P22 | 04 / 06             | Reflection skip and one invitation/day                         | Source retained; pending 04/06                                                 |
| P23 | 06                  | Assistant history, stream, failure, draft, clear               | Source retained; pending 06                                                    |
| P24 | 06                  | Consent-gated AI feature help                                  | Source retained; pending 06                                                    |
| P25 | 02 / 06             | Risk tier, pending expiry, confirm/reject/undo                 | Source retained; pending 02/06                                                 |
| P26 | 02 / 06             | Four independent switches, server enforcement                  | Demo switches observed only; pending 02/06                                     |
| P27 | 06                  | Manual memory and accepted AI proposal                         | Source retained; pending 06                                                    |
| P28 | 02 / 06             | Quota/error/manual fallback, demo simulation                   | Source retained; pending 02/06                                                 |
| P29 | 06 / 02             | Connect/status/disconnect distinct from sign-in                | Settings surface observed; protocol pending 02/06                              |
| P30 | 06 / 02             | Zone, quiet hours, device notifications                        | Settings surface observed; permissions pending 02/06                           |
| P31 | 06 / 02             | Cap, quiet hours, dedup, mute/snooze/test                      | Source retained; pending 02/06                                                 |
| P32 | 01                  | Text size, Lexend, less motion, theme                          | 320px largest/Lexend observed; dim tokens tested; final hero motion pending 07 |
| P33 | 02 / 06             | ZIP data and exact account deletion/isolation                  | Surface observed; destructive check only on disposable fixture by 02/07        |
| P34 | 02 / 01             | Search scoped task/entry, prefix, empty/error/abort            | Grouping/empty observed; stale-result unit test passes; backend pending 02     |
| P35 | 01                  | About links, arrival, error/loading and home                   | About/arrival observed; auth/error variants pending 07                         |

All new account preference, focus/progress, companion and renderer scenarios are specified in `CONTRACTS.md`; owners must report their own validation rather than treating this ledger as their result.
