# 0. Abstract and reading guide

## Abstract

From July to October 2026 we worked to make a billiards agent as strong as possible inside the
openbilliards physics kernel, an event-driven analytic simulator. Most of the work used straight pool
(14.1) as solo runs: the agent calls a ball and a pocket before every shot, the kernel plays the
commanded stroke with seeded execution noise, and the run ends at the first miss, foul or give-up. The
measure is the expected run length E[L] in balls at one tenth of a published computer-pool noise
convention, written 0.1x. The project's hard target is E[L] about 200 with
at least 80 % of runs reaching 45 balls, P(L ≥ 45) ≥ 0.80, at 0.1x (internal research plan, line 4).

Learning without search failed first, in 9-ball, where widening the set of candidates that the
simulator checked beat retraining the network that proposed them (internal research log, rows 3-7,
17). The agent that climbed in 14.1 is a search agent: it lists candidate strokes from the table
geometry, refines each against a hand-built map of good cue-ball positions (the leave surface, also
called the height map), simulates candidates many times under the noise that will execute
them, and adds a rule layer for each way it was seen to lose runs. Two learned files work inside the
search and ship: C2, a learned pre-filter whose chosen stroke is always simulated, and V, a learned
leaf value used in the 2-ply at the last ball of each rack. The certified in-envelope arm adds a third
learned part inside its break search, a miss-hazard model that plays in that arm only and does not
ship (sections 5.5, 8.3). Experiments were registered before they ran,
exploratory readings excepted and marked as such; every experiment was read once and logged, negative
results included, and the later reads were filed only after an equal recount: by an independent
verifier in the first edition, and for most of the rows from 591 on by a writer's own code that
imports nothing from the experiment (section 3.7). Some September reads were filed with the verifier
pending.

At 0.1x the agent of record rose from 30.3† balls (an unregistered fast-track screen; row 217) to
142.5† (row 451) across five adopted compositions, each priced on its own paired block of games.
Sequential certificates raised the
largest noise level at which the agent holds the target from 0.005x† (row 337) to 0.10x† (row 543), and
the project lead declared the target achieved (row 545). A census of the commanded strokes then showed
that these numbers rested on strokes outside the actuation envelope, its bounds on the commanded cue
speed (the game's own power range) and the cue elevation, which the counted 14.1 path had never
enforced (rows 546, 556, 559). The project lead re-opened the target as not met in-envelope
(internal decision log, line 624), and the climb restarted inside the envelope.

Inside the envelope the climb restarted from R1, the certified agent made to obey the envelope. By
11 November 2026 two layers had been added to it: a fix for the decisions where R1 gives up (ML) and
a search over the break stroke at every break (CEM(h)). Under envelope v3 that arm, a nominal arm,
read CERTIFIED at n 60 by its certificate's efficacy exit at 0.1x (row 611), and the project lead
counted the hard target as met in-envelope on it, for the certificate's object only; nothing was
adopted (row 614). A rubric of five flags, read on the same games, put 54.75 % [v3] of the arm's
struck breaks outside the rubric, against a line of 1 in 20 (row 613). Played with its breaks confined
to the rubric the arm read under the target (rows 624, 631); the screens read UNMET, FAILS, FAILS and
G-SAME, and the projection from each of the first three and, for the lower noise, the map's
zero-noise foot stood under the target (rows 615, 618, 622, 623; section 7.7).

From 11 to 30 November 2026 the work asked whether an arm can stay inside the rubric at the break,
reach the target and play plausible strokes inside the rack as well: the human-likeness line. On
30 November that line was open, and no arm had passed it (section 7A). The project lead set the
line for the stroke at the 14th ball of a rack at the break's own number, under 1 in 20 (internal
decision log, dated line 2026-11-21T21:28:38Z). On replayed positions a wider
search was measured against a base arm, in the share of racks without a pot at the 14th ball. Its
first measure read a drop of 0.1340, 90 % interval 0.0855 to 0.1825, over 194 racks (dated line
2026-11-28T19:34:24Z). Its second measure read a drop of 0.1150, 90 % interval 0.0727 to 0.1573,
over 200 fresh racks (dated line 2026-11-30T19:18:23Z). The two are
never pooled. Each is a difference of two arms on served racks, no cure rate and no whole game,
and the route from such a share to the line rests on several assumed terms that no measure has
held; one of them was looked at a second time and left as assumed (dated line
2026-11-28T18:13:01Z). A whole-game test, whose build order asks its record to keep both the
line's own share and the share assumed to stand for it, failed its own checks twice at its first
step and has
no read (dated lines 2026-11-29T19:46:39Z, 2026-11-30T21:09:42Z). A stop branch is drafted, and
the page of its first check is registered with its form not built (dated lines
2026-11-30T17:47:55Z, 2026-11-30T19:27:47Z). Of the learning attempts of the period one read NOT
SKILLED AT AN ASSUMED POWER and three read NO SKILL, a word that shuts out a read skill of 0.10
on its own band of strokes at its size, and not a smaller one (section 7A.7).

**Status.** The hard target counts as met in-envelope, under envelope v3 at 0.1x, by the project
lead's word. R1 + ML + CEM(h), a nominal arm, was CERTIFIED at n 60 by its certificate's efficacy
exit: E[L]_CMC 373.69 [v3] with a 95 % lower end of 335.39 against the bar 222.2, and P45_CMC 0.897
[v3] with a 95 % lower end of 0.882 against 0.818 over 280 games (row 611). On that certificate the
project lead counted the target as met in-envelope, under v3 at 0.1x and for the certificate's object
only; nothing was adopted (row 614). Beside it stands the break-plausibility rubric on the same games:
1,135 of the arm's 2,073 struck breaks, 54.75 % [v3], are outside the rubric, against a line of 1 in
20 (row 613). Played with its breaks confined to the rubric, the arm read 144.58 [v3] at best in the
records to 11 November 2026, under the target (row 631). The human-likeness line is open on
30 November 2026: no arm has passed the line of 1 in 20 at its 14th-ball stroke, the replay measures
are no cure rate and no whole game, and the whole-game test has no read (section 7A). Nothing in this report is a claim about human play. Every number measured before
the envelope was enforced carries the marker †, the certified 263.8† at 0.10x (row 543) included.

## Key results

Labels (appendix E): **v4** is the fourth coverage-stack composition; its last layer, F3-PRUNED,
re-scores a full grid of candidate strokes by simulation. **B + NGO** adds BREAK-GATE (a gated break
menu), NGO-F3P (the same re-scoring where v4 has no good option: a give-up or a single option), an
exact early exit from the re-scoring, and VS-2, the V-scored 2-ply at the 14th ball of each rack.
**R1** is B + NGO made to obey the envelope. **ML** is a fix for decisions where R1 would give up.
**CEM(h)** is a search over the break stroke at every break (section 5.5).
**MM** and **M** are hand-ladder arms: MM plans and plays at the hand, M plans at 0.1x and plays at the
hand (section 2.4).

**Table 0.1. Key results, in-envelope first.** E[L] is in the CMC form of section 3.3, except for the
VS-2 and v4 rows, which use the plain form, and the two rows keyed to dated lines, which print
replay measures as their lines print them (section 7A.5); the played read on 20 games of that
period is no key result and stands in section 7A.2.

| Agent or comparison | Env. | Noise | n | E[L] [95 % interval] or paired Δ | Word as filed | Key |
|---|---|---|---|---|---|---|
| R1 + ML + CEM(h), certificate | v3 | 0.1x | 60 full + 220 tail games | 373.69, 95 % lower end 335.39; P45_CMC 0.897, 95 % lower end 0.882 | CERTIFIED AT n 60 (CMC form, 10 % margin, efficacy exit); counted as met in-envelope by the project lead, for the certificate's object only; nominal arm, not adopted; 54.75 % of its struck breaks outside the rubric, against a line of 1 in 20 | rows 611, 613, 614 |
| Break-plausibility rubric on the certificate's struck breaks | v3 | 0.1x | 2,073 breaks | 1,135 outside the rubric, 54.75 %, against a line of 1 in 20 | AT OR ABOVE | row 613 |
| R1 + ML + CEM(h) against R1 + ML, same games | v3 | 0.1x | 30 pairs | 373.79 against 193.18; Δ +180.60 [+98.58, +267.33] | IN-ENVELOPE-GAIN AT a_1 (interim look); nominal arm, not adopted | row 601 |
| The arm with its breaks confined to the rubric, played | v3 | 0.1x | 30 games each | 144.58 [111.17, 177.99] with the direct-pot start; 82.68 [69.44, 96.08] without | THE START MAP PESSIMISTIC; THE MAP OPTIMISTIC; nothing adopted | rows 631, 624 |
| Replay, first measure: a wider search against a base arm, the share of racks without a pot at the 14th ball | v3 | 0.1x | 194 racks | D 0.1340, 90 % interval [0.0855, 0.1825] | DROP: THE MARK's SIZE HELD; no cure rate, no whole game | dated line 2026-11-28T19:34:24Z |
| Replay, second measure: the same search on fresh racks | v3 | 0.1x | 200 racks | E 0.1150, 90 % interval [0.0727, 0.1573] | DROP: THE MARK's SIZE HELD; never pooled with the first measure | dated line 2026-11-30T19:18:23Z |
| R1 + ML against R1, same games | v3 | 0.1x | 60 pairs | 193.00 against 138.50; Δ +54.50 [+31.65, +80.12] | IN-ENVELOPE-GAIN; nominal-leave; not adopted | row 598 |
| R1 + ML against R1, same games | v2 | 0.1x | 60 pairs | 178.36 against 148.59; Δ +29.77 [+13.07, +50.92] | IN-ENVELOPE-GAIN; nominal-leave; not adopted | row 585 |
| R1 | v2 | 0.1x | 12 games | 150.01; upper bound 210.46, under 222.2 | FALSIFIED at the first look | row 571 |
| R1 | v1 | 0.1x | 12 games | 128.73; upper bound 181.78, under 222.2 | FALSIFIED at the first look | row 563 |
| Planning at the hand: MM against M | v1 | hand ladder | 115 pairs at the public 0.40x check | Δ +10.02 [+8.28, +11.89]; fancy share Δ −5.53 points [−7.58, −3.66] | IMPROVED + REGULATED; MM longer runs and fewer fancy shots | row 562 |
| B + NGO, certificate | † | 0.10x | 240 full + 220 tail games | 263.80 [251.36, 276.30]; P(L ≥ 45) 0.859 [0.846, 0.872] | CERTIFIED (CMC form, 10 % margin); declared achieved, then re-opened | rows 543, 545; decision log, line 624 |
| VS-2 arm against its base | † | 0.1x | 321 pairs | 241.26 against 182.79; Δ +58.47 [+32.69, +84.77] | ADOPT; no record moved | row 524 |
| v4 | † | 0.1x | 300 pairs | 142.52 [127.68, 158.79]; P(L ≥ 45) 0.727 | ADOPTED as the agent of record | rows 450, 451 |
| Noise ladder | † | 0.005x to 0.10x | nine certificates | Table 6.2 | CERTIFIED at each rung ‡ | rows 337-543 |

‡ Two rungs, 0.01x and 0.02x, are filed as exploratory (Table 6.2; appendix E).

Upper bounds are one-sided at level 0.995 (rows 563, 571). The v3 certificate's lower ends are those
of its 95 % bootstrap intervals; its deciding bounds, one-sided at z 3.29, are in appendix C.9 (row
611). *The break-plausibility rubric* is five declared flags on a struck break's commanded stroke
(section 2.6); it stands beside the certificate wherever the met target is reported (row 614), and it
measures nothing about human-likeness beyond its flags. *Nominal-leave:* ML's leave term scores the
position a perfectly executed stroke would leave, which can overstate a gain (row 577). Envelope v1 caps
the commanded cue speed v0 at 12 m/s; v2 raises the cap to 13.4 m/s at a break shot (section 2.5); v3
keeps v2 and caps the cue ball's launch speed at a break shot at 13.4112 m/s, 30 mph (section 7.4). The
hand-ladder row prices what planning for the hand buys this agent, not human play. Its numbers are
printed only at the public tiers 0.25x and 0.40x (appendix D.1); the three upper tiers are neither named
nor printed, because they were fitted on data we cannot redistribute. The research hand's speed term,
which acts at every tier, is a private research fit; it
does not ship (section 2.4). *The rows keyed to dated lines* are from the period after the
certificate (section 7A): a replay measure is the base
arm's share of racks without a pot at the 14th ball less the search arm's, on racks served from
stored games (section 7A.5).

## Reading guide

- **Structure.** Sections 1-4 set out the goal, testbed, measurement and method; 5 describes the agent;
  6 and 7 tell the climb and the in-envelope restart, and 7A the human-likeness line after the
  certificate; 8 to 10 give what worked, the lessons and the
  limits; 11 shows how to climb your own target. Appendices: C certificates and the CMC estimator, D the
  noise and hand ladders, E research labels, F what does not ship.
- **Keys.** Every number carries a key: "(internal research log, row N)", shortened to "(row N)" after
  its first use in a section, or "(internal decision log, line N)", shortened to "(decision log, line
  N)". From 11 November 2026 the key is a dated line of the decision log, written by its date and
  time stamp (section 7A). The records stay private; the map from keys to records is kept for audit (README).
- **Markers.** [v1], [v2] or [v3] names the envelope version of an in-envelope number. † marks a number not
  verified inside the envelope: every 14.1 number before the in-envelope restart (row 563) other than
  the hand-ladder read (row 562), and every 9-ball number. Such numbers stand beside the in-envelope
  ones and never argue for adoption (row 39).
- **Words and notation.** Decision words (CERTIFIED, FALSIFIED, ADOPT and so on) were registered before
  each experiment ran, exploratory readings excepted and marked as such, and are printed as filed; a
  word holds for one composition at one noise level.
  Compositions are never pooled and the gains of successive steps are never summed. Brackets give a 95 %
  interval unless named otherwise; Δ is a paired difference on common random numbers.
- **Build and cut-off.** Kernel build 0.1.0+64e9e7a3 under CPython 3.12 (section 10.3); the public
  kernel differs, so the numbers are not expected to reproduce bit for bit (section 10). The report
  covers the records to 11 November 2026 (research log row 631); its first edition closed on 31 October 2026 (research log row 586, decision log line 877). Section 7A carries the dated lines of the decision log to 30 November 2026 (dated line 2026-11-30T21:48:52Z), with one disclosure from a later line of the same day (section 7A.8). Work still running then is not reported (section 7A.9).
