# Appendix E. Glossary of research labels

Each research label used in the report, its plain meaning, and where it is defined or first measured
("row N" is a row of the internal research log, "line N" a line of the internal decision log,
"dated line" with a date and time a line of that log keyed by the stamp at which it was filed,
"screening log, line N" a line of the internal screening log, a section number a place in this report).

## E.1 Measurement, keys and markers

| Label | Plain meaning | Key |
|---|---|---|
| 14.1 | Straight pool as solo runs; a run ends at the first miss, foul or give-up | row 81; section 2.2 |
| E[L], L | Expected run length in balls; L, the called balls legally pocketed in one run | row 81 |
| Plain (indicator) form | E[L] as exposure over deaths (capped constant-hazard MLE); P(L ≥ 45) as the share of games reaching 45 | rows 321, 323 |
| CMC, E[L]_CMC, P45_CMC | Conditional Monte Carlo: each logged stroke re-struck 128 times and its miss share used for the death; E[L]_CMC = 128 × balls / re-struck misses | row 510; section 3.3 |
| P(L ≥ 45) | Probability that a run reaches 45 balls | section 3.4 |
| Hard target | E[L] about 200 and P(L ≥ 45) ≥ 0.80 at 0.1x; CMC bars 2,000/9 ≈ 222.2 and 0.8^0.9 ≈ 0.818 | rows 510, 543 |
| σ\*200 | Largest noise level at which an agent is certified to hold the hard target with plausible play | row 388 |
| Certificate | Pre-registered group-sequential test at one noise level | row 388; appendix C |
| Tail games, efficacy exit | Games stopped at 45 balls that serve a certificate's tail clause; a registered look at which a certificate may stop with its word | rows 511, 611; appendix C |
| Counts as met in-envelope | The project lead's decision of 7 November 2026 on the v3 certificate, which read CERTIFIED at n 60 by its efficacy exit: under v3, at 0.1x, for the certificate's object only; the arm nominal, nothing adopted; printed with the break-plausibility share of row 613 beside it (54.75 % [v3] of the struck breaks outside the rubric, against a line of 1 in 20) | rows 611, 613, 614 |
| CRN, block | Common random numbers: paired arms share racks and noise draws; a block is the set of fresh pairs on which one comparison is read once | row 450 |
| Screen | Cheap exploratory paired test, information only, never a claim | row 175 |
| Power line | Probability of each decision word at the planned size, computed before registration | line 32 |
| SPRT | Sequential probability ratio test, the stopping rule of the 9-ball gates | row 24 |
| E[L] of record | The treatment arm's level on the block that adopted a step | row 451 |
| H, W | Summed miss hazard of the certified 0.10x games (H) and of row 580's boundary states (W); hazard shifts are stated in % of these | rows 556, 559, 580 |
| G, the plausibility gap | The mean, over struck breaks, of the rise in the break search's score h when its pick must come from candidates inside the break-plausibility rubric | row 615; section 7.7 |
| The map | A first-order projection from G to a run length; its figures are estimates and are not printed | rows 615, 624, 631 |
| Decision words | Outcomes registered before each experiment ran, exploratory readings excepted and marked as such, and printed as filed, for example CERTIFIED, FALSIFIED, ADOPT, IN-ENVELOPE-GAIN, OPEN, AGREE, SKILLED, FUTILE, UNRESOLVED, HELD, KILL | section 0 |
| † | A number not verified inside the actuation envelope: every 14.1 number before row 563 other than the hand-ladder read (row 562), and every 9-ball number | rows 39, 546, 556, 559 |
| ‡, (exploratory) | Marks a reading excepted from the registration statements of sections 0 and 4.1: filed as exploratory; from a fast-track screen, which the records file as unregistered even where a one-page pre-registration came first; with its registration order not on record; or with a word its registration does not contain. In tables ‡ follows the word, reading or key concerned; in prose a parenthesis follows the reading, such as (exploratory) or (an unregistered fast-track screen) | sections 0, 4.1, 6.4 |
| [v1], [v2], [v3] | An in-envelope number and the envelope version it was measured under | section 0 |
| Planner label | [planner at 0.1x, executed 0.16x] and the like: the noise the agent planned with beside the noise that executed its strokes | rows 609, 617 |
| Nominal-leave | Label on a read whose leave term scores the position a perfectly executed stroke would leave | rows 577, 585 |
| UNVERIFIED | A fact the records do not settle | section 0 |

## E.2 Noise, envelope and hands

| Label | Plain meaning | Key |
|---|---|---|
| icga-v1, r, 0.1x | Gaussian stroke errors of the ICGA computer-pool convention scaled by r; 0.1x (r = 0.1) is the unit of record | section 2.3 |
| Hand ladder, hand v1 | A human-shaped hand at five tiers, no tier named human; results printed only at the public tiers 0.25x and 0.40x, since the upper tiers were fitted on data we cannot redistribute; the research hand's speed term, a private research fit, does not ship | line 551; row 562 |
| MM, M | Hand-ladder arms: MM plans and plays at the hand; M plans at 0.1x and plays at the hand | row 562 |
| Fancy shot | A stroke whose make chance under the arm's own hand is below one half | row 562 |
| Actuation envelope v1 | Commanded cue speed v0 from 0.5 to 12.0 m/s; elevation from the cue-clearance floor + 0.5° to 89°; tip offset within half a ball radius; refuse, never clip | row 39 |
| Envelope v2 | As v1, but at a break shot v0 may reach 13.4 m/s | line 629 |
| Envelope v3 | As v2, but at a break shot the cue ball's launch speed by the kernel's strike law may not exceed 13.4112 m/s (30 mph) | lines 934-935; row 598 |
| Tip seat | An amendment that came with envelope v3: a commanded tip offset at most 1e-5 of a ball radius over the half-radius bound is seated on the bound before the stroke is judged | row 598 |
| Break-plausibility rubric; TIP, LAUNCH, ELEVATION, JUMP, BANK | Five flags on the commanded stroke of a struck break; a break is outside the rubric when any flag fires; the line is 1 break in 20, and AT OR ABOVE is the word at or over the line | row 613; section 2.6 |
| Cue-clearance floor | Least elevation at which a straight cue clears the cushion, the rail and every ball by 2 mm | row 556 |
| Validate-then-reseed | A stroke below the floor is raised to the floor + 0.5°, not removed | rows 26, 556 |
| E12 | The speed rule named for its 12 m/s cap on v0: re-cut break grid, clamped lattices, refusal before the kernel | row 563 |

## E.3 9-ball and the first 14.1 work

| Label | Plain meaning | Key |
|---|---|---|
| Phases 0-3 | 9-ball: planner floor; distilled networks; learned candidate ranker; expert iteration | rows 1-30 |
| Phase 4 | 9-ball per-noise frontier, the envelope law and the compliant break | rows 31-68 |
| p2rank-v6, p2rank-v3a | The 9-ball ranking network promoted by expert iteration, the one training-driven promotion; p2rank-v3a, the incumbent it replaced | row 25 |
| Step 2, rung 1 | A 0.25x specialist ranker (step 2) and three larger or different students (rung 1); none beat p2rank-v6 | rows 48, 50, 57 |
| Frontier batch | 9-ball tests of learning and scoring levers; no acceptance | rows 64-68 |
| The rebuild | The split into an executor that prices strokes by simulation and a strategist that picks among them | row 69 |
| EO1, EO2; EO3-EO11 | Executor exams: refinement beat re-drawing at equal compute; later adoption exams annulled, closed EXAM-INVALID or never started, with no usable verdict | rows 71, 76; 96-123 |
| Language-model ladder | Language-model strategist screens; no edge | rows 72-79 |
| Quoter networks | Networks trained to predict the executor's simulated prices (quotes) for candidate strokes | row 97 |
| 14.1 instrument, arm A | The run-length test bed that replaced binary rack exams; arm A, its rows of record | rows 81-88 |
| Leave surface (height map) | 2 cm grid valuing each cue-ball stop for the next shot; candidates refined to maximise expected pot × height, less a foul term | rows 87, 89; section 5.2 |
| Painter, brush | The closed-form code that paints a leave surface; the makeability field it paints with | section 5.2 |
| Height-map census | Count over stored decision logs, made for this report, of how often the leave surface sets the played stroke | section 5.2 |
| Deep-evaluation re-ranker | Re-ranks the top three options on 32 shared rollouts each | row 127 |

## E.4 The 14.1 agents

| Label | Plain meaning | Key |
|---|---|---|
| Window | The three most makeable live pots, plus bank and kick fills when few are live | section 5.1 |
| S1 | Make-first re-ranker, the first substrate | row 178 |
| S2 | Score = make share + live direct pots left (the liveness term) | row 178 |
| S3 | Adds one-cushion banks and kicks to thin windows | row 182 |
| S4, S4.1 | Sampled break search; S4.1 adds a crash fix | rows 186, 205 |
| S5 | Forced-shot (trigger) search when nothing in the window passes | row 205 |
| S6 | Deeper trigger search; reversed by its control | rows 212, 215 |
| S6-PRIME | S6's deepening paid for from the break search; first link of the 0.1x chain | row 217 |
| Declared-compute rule, reversal control | A step that adds compute must clear a compute-elasticity bound and pass a matched-compute control declared in advance | rows 186, 187 |
| C1, C1b | Learned make heads tried before C2 for ordering the search; failed or unresolved, not in play | row 227; screening log, lines 131, 132, 138 |
| C2 | A learned pre-filter whose chosen stroke is always simulated: five small networks ordering a 512-stroke search pool | row 252; section 5.6 |
| BREAK-F | Fold-selected break: 2,048 noise-free previews, the best eight struck 32 times | row 241 |
| S7 | S6-PRIME + C2-ordered search + BREAK-F | row 252 |
| Passer, make floor | A stroke that clears the make floor, 16 pots in 32 draws | rows 185-186, 297-319 |
| Make-rank, activate-at-one | Ties among passers broken by the lowest failure bound; a lone option priced on 32 draws, with search if it fails | rows 313, 316 |
| Coverage stack | S7 + ball-in-hand break + give-up coverage + make-rank + activate-at-one | row 318 |
| v2 | Coverage stack + wider break menu + in-rack search trigger + break-decision fix | row 345 |
| F1 UNION-32, v3 | A make-count pick over the union of candidate sets; v3 = v2 + F1 UNION-32 | row 409 |
| BREAK-SWEEP | A 189-point lattice of break strokes around the break winner | row 388 |
| F3-PRUNED | Full candidate grid struck 32 times per row; best 8 re-counted on 7 more blocks; most pots wins | rows 416, 450 |
| v4 | v2 + F3-PRUNED, the last 0.1x agent of record | row 451 |
| BREAK-GATE (BG) | A wider union of break candidates scored on the same draws | row 466 |
| NGO, NGO-F3P | No good option: give-up and one-option decisions; NGO-F3P runs F3-PRUNED there | rows 479, 486 |
| Exact exit | Skips F3-PRUNED's grid when the chosen stroke pots 256 of 256; decisions identical | row 511; line 251 |
| V | A learned leaf value used in the 2-ply: 300 gradient-boosted trees predicting a failed break shot | row 500 |
| VS-1, VS-2 | V's licence read; the V-scored 14th-ball 2-ply over up to 4 candidates | rows 500, 524 |
| B + NGO | v4 + BG + NGO-F3P + exact exit + VS-2, the certified arm | row 526 |
| A, B | Arm labels in a paired test (base and treatment); unrelated to B + NGO | section 3.5 |

## E.5 The in-envelope period

| Label | Plain meaning | Key |
|---|---|---|
| R1 | B + NGO with E12 and validate-then-reseed: the in-envelope agent | row 563 |
| ML | The give-up fix (MENU and LEAVE): at a give-up, search wider and pick by make chance × next-shot make at the nominal leave; not machine learning | row 585 |
| Nominal leave, realised leave | Where an exactly executed stroke leaves the cue ball; where noisy strokes do | row 577 |
| Break-ball leave lever | Picks the 14th-ball stroke by the next break's prospects | rows 568, 574 |
| Hazard model, hazard leaf | Learned boundary-hazard models, and a one-ply search using one of them | rows 569, 573, 580 |
| Drill benchmark | Nine drills judged by their own rules, report only | rows 528, 535 |
| Law at the hole, hole search | The drill's rules inside the give-up search; the hole search plays it first; adopted for drills only | rows 561, 578 |
| CEM(h) | The break search: at every break a cross-entropy search from R1's own plan, inside envelope v3, that plays the stroke with the least h | row 601; section 5.5 |
| h, b, m | The break search's score h = b + (1 − b) m: b is the stroke's own miss share, m a modelled miss hazard at the decision after it | rows 591, 601 |
| R1 + ML + CEM(h); nominal arm | R1 with the give-up fix and the break search, the arm of the v3 certificate. The records label it a nominal arm: it is built on R1 + ML, which keeps the nominal-leave label, and it has not been adopted | rows 601, 611 |
| Boundary search | A search at the 14th-ball shot and at the break that varies spin and speed and judges candidates at realised leaves | rows 583, 604 |
| Confined search, confined arm | The break search with the rubric's five flags inside it; the arm that plays it, with the rubric's allowance of 1 break in 20 spent where the gap is largest | rows 618, 624 |
| Direct-pot start | Starting the confined search from the direct pot, not from R1's plan | rows 627, 631 |
| THE MAP OPTIMISTIC, THE START MAP PESSIMISTIC | The registered words of the two played reads of the confined arm: play below the map's projection; play above the projection's edge | rows 624, 631 |
| H-MISMATCH | The registered word of the matched-planner test: the loss one rung up comes from planning at the wrong noise more than from the noise itself | row 617 |

## E.6 After the certificate: the human-likeness line

| Label | Plain meaning | Key |
|---|---|---|
| Dated line | A line of the internal decision log keyed by the date and time (UTC) at which it was filed; the key form of the work after 11 November 2026 | section 7A |
| Human-likeness line | The open question of section 7A: an arm that stays inside the rubric at the break, reaches the target and plays plausible strokes inside the rack as well. For the 14th-ball stroke its line is the break's own number: under 1 in 20 of the served strokes may fire a flag | dated line 2026-11-21T21:28:38Z; sections 2.7, 7A.3 |
| Five-flag filter; to fire | Five flags on the served stroke at the 14th ball of a rack: a bank or kick where no direct pot is live, the cut, a jump, the spin and the speed, each past a registered bound that this revision does not print. A stroke that trips at least one flag fires | sections 2.7, 7A.3 |
| The planner's own stroke | At a 14th-ball state, the stroke of the search's first candidate, which is the planner's own pick there | dated lines 2026-11-20T14:02:12Z, 2026-11-22T04:33:01Z; section 7A.2 |
| A capability reading | The label of one played read on 20 games, which is information alone and which its own line bars from use as a certificate, a paired gain or a headline; the read stands in section 7A.2 | dated line 2026-11-19T19:05:18Z |
| *e* | The run-length estimate that two played reads of section 7A print, their lines' own symbol, with a 95 % interval by resampling whole games; each read is on 20 games and is information alone (sections 7A.2, 7A.3) | dated lines 2026-11-19T19:05:18Z, 2026-11-21T15:57:03Z; section 3.8 |
| *s* | At stored 14th-ball states, the share of the search's gain over the planner's own stroke that remains when the pick must pass the five-flag filter; no figure of an arm as played | dated line 2026-11-20T14:02:12Z |
| INFORMATION, NO WORD; BESIDE, NEVER A WORD | A reading filed to inform, with no decision word; figures printed beside a registered word that are no part of it | section 7A |
| REACHES-R_s; REACHES | REACHES-R_s is the registered word for a gap at the 14th ball under the edge that the first-order map sets for the target. REACHES is a registered word that is printed, with its read and its size, in section 7A.2 alone | dated lines 2026-11-15T23:45:31Z, 2026-11-19T19:05:18Z |
| CUT; NOT BLIND, DISCLOSED | Words of the read on stored records of section 7A.2: CUT, its interval's top under the earlier run's gap; NOT BLIND, DISCLOSED, its line's own caution that the records were the fitted values' own picks | dated line 2026-11-15T17:37:00Z |
| UNDER; NEITHER | Words of a count against a line by marks fixed beforehand: UNDER, shown under the line; NEITHER, shown neither under nor over. In section 7A.4 they are words of counts from match video and no test of a difference in play | dated lines 2026-11-23T08:22:32Z, 2026-11-24T22:31:17Z |
| Split-half gain a start | At a served start, a pick made on one half of the draws and scored on the other half, less the planner's own act there; a mean over the starts read whole | dated lines 2026-11-27T09:45:40Z, 2026-11-28T02:22:17Z; section 7A.5 |
| IN-RACK-GAIN | The registered word of the read at 0.13x of an arm that also searches its other in-rack decisions; no certificate at that rung | dated line 2026-11-13T08:14:29Z |
| OVER-BUDGET | The word of a read whose struck breaks outside the rubric are at or over the allowance of 1 in 20 | dated line 2026-11-13T18:11:28Z |
| NOT SHOWN AT s; NOT MET; STOPPED | Words of the filter's work: the kept share not shown at *s*; a clause or a page's own test not met; the filter-inside form stopped at this stroke | dated lines 2026-11-20T14:10:12Z, 2026-11-19T19:05:18Z, 2026-11-21T15:57:03Z, 2026-11-21T16:01:22Z |
| The ball cap | The planner's terms for keeping pots live read zero from a run of 199 balls on, while games play on to 1,000; disclosed as a residual on every standing reading at 0.1x, its effect NOT SHOWN | dated line 2026-11-22T04:07:45Z |
| Replay; base arm, search arm | A rack served from a stored game part-way through and played on from that start. In the two measures of the wider search two arms play it on to the 14th ball from the same start: the base arm plays the planner's own strokes, the search arm searches. It plays no whole game and gives no run length | sections 2.7, 7A.5 |
| Without a pot; ending none | Two classes of a replayed rack's end at the 14th ball that the records keep apart: the measure's class, a rack without a pot there, and the class none. They are never joined as one count | dated line 2026-11-28T19:34:24Z |
| D, E (replay measures) | The first and the second measure of the wider search on replays: the base arm's share of racks without a pot at the 14th ball less the search arm's, each on its own racks. They are never pooled or summed, and neither is a cure rate or a whole game. Unrelated to the D of rows 607 and 612 | dated lines 2026-11-28T19:34:24Z, 2026-11-30T19:18:23Z |
| GAIN; DROP; DROP: THE MARK's SIZE HELD | Words of the replay reads. GAIN is the word of the first read, a split-half gain a start of the first act alone; the second read, an opening rule's gain a start, carries DROP. For the wider search's two measures DROP is filed when the interval's lower end is over zero, and THE MARK's SIZE HELD when its upper end reaches the size the page had marked beforehand; neither says that the drop is of that size | dated lines 2026-11-27T09:45:40Z, 2026-11-28T02:22:17Z, 2026-11-28T19:34:24Z, 2026-11-30T19:18:23Z; section 3.8 |
| Whole-game test; first step; NOT-OK | The test, registered on 28 November 2026, to be played once, measure only, with no read yet: the base arm and the search arm in whole fresh games. Each build must pass a first step on the real path before any game of the measure; NOT-OK is that step's word when it fails | dated lines 2026-11-28T22:17:21Z, 2026-11-29T19:46:39Z, 2026-11-30T21:09:42Z |
| Stop branch | A branch drafted on 30 November 2026 for the case that the whole-game test stops the search line: a store of search records from which a value could later be drawn; under one of the two kinds of stop its line owes another store; the page of its first check was registered before the test's measure had a game, its form not built | dated lines 2026-11-30T17:47:55Z, 2026-11-30T19:27:47Z |
| NOT SKILLED AT AN ASSUMED POWER | The form in which the refit hazard value's line binds its word for every citation: the gate before the read was met only at an assumed truth | dated line 2026-11-19T19:03:08Z |
| NO SKILL | The word of the three learners of section 7A.7, each on its own band of strokes; it shuts out a read skill of 0.10 on that band at the read's size, and not a smaller held one | dated lines 2026-11-25T03:26:03Z, 2026-11-25T10:24:36Z, 2026-11-26T19:00:03Z |
| Expert error work | A study of freely available match video, stroke by stroke, towards a model of expert execution error; INFORMATION, NO WORD, no figure reported, no level fitted; the footage is not shipped | dated line 2026-11-30T18:03:46Z |
