# Appendix F. What does not ship, and why

The release ships the generic framework, the 14.1 configuration, the two learned files with their model
cards, the training code with its data generators, small fresh fixtures, and this report (section 11).
Everything else stays private. The table gives each excluded class and the reason, in general terms.
The revision that carried the report to research log row 631 ships text only: no code and no model
came with it. The revision that adds section 7A ships text only as well.

| What stays private | Why |
|---|---|
| Data we cannot redistribute, and everything fitted on it: for example the upper tiers of the hand ladder, the plausibility audit's reference, the human-level estimates | Fitted on data we cannot redistribute. Results that depend on such data are described in words only; hand-ladder results are printed at the public tiers 0.25x and 0.40x only (appendix D.1) |
| Third-party datasets and tables transcribed from third-party sources | Their redistribution terms are not ours to grant. Sources may be cited; the data do not ship |
| The research hand's speed term, a private research fit | It stays private as a research result; public runs use the hand-noise-law example's published prior instead (section 2.4) |
| Held-out, sealed and reserved seed sets: seed windows, held-out state lists, sealed fields of read files | They keep future reads honest. Publishing a window that is still in use or reserved would end the blind reads that depend on it. Public fixtures use fresh constants |
| The stores of self-play and teacher games, and their samples | They are the private research's working data. Training fixtures are regenerated with the shipped data generators instead |
| The research records: the internal research log, the screening log, the decision log, pre-registration and read pages, audits, internal model cards, plans and design records | They carry internal identifiers and process detail. The report is written fresh from them and cites them by key; the map from each key to its record stays private, for audit |
| Learned files that no current agent uses: retired networks, and two heads that load at start-up but never decide | They are report material, not play inputs. The 9-ball ranker p2rank-v6 is not shipped: its training data stay private with the other self-play and teacher stores, nothing in the released code runs it, and it was built on an older kernel |
| The in-envelope agents R1 + ML and R1 + ML + CEM(h), and what plays and judges them: envelope v3 with its tip seat, the give-up fix, the break search CEM(h) with its miss-hazard model, the certificate's driver with its tail games, and the break-plausibility rubric with its noise-free replay | Report material in this release: the methods are described (sections 2.5, 2.6 and 5.5, appendix C), and a later release would need these parts for a reader to play the in-envelope rows. The miss-hazard model's labels came partly from hand levels fitted on data we cannot redistribute (section 7.3) |
| The arms and stores of section 7A: the fitted leave values at the 14th-ball pick, the five-flag filter with its bounds, the searches inside the rack, the replay stores with their racks, the builds of the whole-game test, and the learners of section 7A.7 | Report material in this revision, measured and not adopted: the methods are described in words (sections 2.7, 5.5 and 7A), the filter's bounds are not printed, and nothing of the whole-game test's plays is reported, because it has no read |
| Match video and what was read from it: the footage, the picture readers' labels and sheets, and the expert error work | The footage is freely available video and is not shipped. Its counts are printed as counts of a filmed pool, with no match, event, table, date or player named (section 7A.4); the expert error work is described in words alone, and no figure of it is reported (section 7A.8) |
| Work running on 30 November 2026 or begun since: the third build of the whole-game test and whatever it reads, the pages registered beside it, and the expert error work | Not reported yet: by the report's own rule its reads belong in a revision under the same review (sections 7.9, 7A.9) |
| The research code as written: frozen experiment packages and their wiring, operations tooling, run guards | It is bound to the private research environment and pinned to its builds. The release rewrites the methods as plain code instead of copying them |
| The local kernel build and interpreter that produced the records | Unpublished builds. Public users build the public kernel; numbers are not expected to replay bit for bit (section 10) |
| Labels authored by language models in an early data experiment | Not needed by anything that ships |
| Internal identifiers: paths, machine and account names, issue references | They mean nothing outside and are removed |

Three consequences follow for readers. First, some results in sections 6 to 8 are stated in words without
numbers, because their numbers depend on data in the first two rows; the projections of section 7.7 are
in words too, because they are estimates; the seven fit screens, the read on stored records beside
them and the expert error work of section 7A are in words as well. Second, the numbers that do appear
are checked against the private records by an independent recount before release; readers can rerun the
methods with the shipped code, but they cannot replay the recorded games (section 10). Third, the
in-envelope rows cannot be played from the release: their agents do not ship, and neither do the arms
of section 7A.
