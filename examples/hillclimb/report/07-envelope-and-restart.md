# 7. The envelope finding and the in-envelope restart

On 24 October 2026 the noise ladder reached 0.10x and the project lead declared the hard target
achieved (internal research log, row 545). This section reports what a census of the certified games
then found, how the target was re-opened, and what the agent reads when the actuation envelope is
enforced on every counted stroke, up to the certificate under envelope v3 and the plausibility of its
breaks.

**Reading notes.** Markers are as in section 0. Several screens state hazard shifts in units of a
population's summed miss hazard (the sum over its logged strokes of each stroke's miss share): H for the
certified 0.10x games, W for the boundary states of row 580. The decision to re-open the target, the
envelope v2 registration and one adoption are dated lines of the internal decision log. From section
7.5 on, h is the break search's score, b + (1 − b) m: b is the share of a stroke's noisy draws that
miss, and m a modelled miss hazard at the decision after it. G, the plausibility gap, is defined in
section 7.7. A planner label such as [planner at 0.1x, executed 0.16x] names the noise the agent
planned with beside the noise that executed its strokes.

## 7.1 What the census found (24-26 October)

The project lead asked how often showpiece strokes occur in a long 0.1x run. A census of the closed
0.10x store (240 games, about 69 thousand strokes) answered that: kicks, banks, combinations, thin
cuts, break-pace strokes and strokes the agent's own noise misses at least one time in ten made up
10.3-12.5 %† of a typical run of about 300 balls. It also found something larger (row 546). The speed
law of row 39 had never been enforced in the counted 14.1 path: that path clipped speed only at the
simulator's validity limit of 15.0 m/s, the break search's speed grid ran to 15.0, and the certified
agent had commanded more than 12 m/s on 1,329 strokes (1.93 %†), including 20.9 %† of its break shots
(row 546).

The second channel was worse. The certified agent sat below the cue-clearance floor on 91.7 %† of its
strokes; its elevation was zero on about 54 %† of strokes and never above 5° (row 556). Raising only the
elevation to the floor plus 0.5°, with nothing re-planned, would have multiplied the summed miss hazard
about 41-fold, +4,033 %† [3,708, 4,364] of H (row 556). Re-planned with validate-then-reseed in force at
1,200 sampled sub-floor positions, the agent recovered most of that cost, yet its summed miss hazard
still rose by +108.8 %† [67.1, 159.8] of H, against the 18.71 % rise at which the certificate's E[L]
would fall below the 222.2 bar: the hard target fails under the envelope at this screen (row 559). The
certificate stands as filed for its object, but its agent broke both envelope channels, so every 14.1
number before row 563 other than the hand-ladder read (row 562) carries †, including B + NGO's 263.8
at 0.10x (row 543) and VS-2's 241.26 (row 524).

## 7.2 The compliant agent misses the target (26-28 October)

R1 is the certified arm made compliant: B + NGO with the E12 speed rule and validate-then-reseed in
force (section 5.5). Played in whole games at 0.1x and scored in the certificate's CMC form, R1 ran
E[L]_CMC 128.73 [v1] over its first 12 complete games, about half of 263.8†; its upper bound at level
0.995, 181.78 [v1], was under the 222.2 bar, so the claim that the compliant agent reaches the hard
target was falsified at the first look. No counted stroke sat below the floor and no commanded speed
left the box (row 563).

Of the two options, keeping the declaration with a label beside it or re-opening the target (row 563),
the project lead chose to re-open it: the hard target is not met in-envelope, and the goal is again an
in-envelope σ\*200 of at least 0.1x; the declaration of row 545 stays on file as filed (internal
decision log, line 624). The project lead also allowed a faster break, and
envelope v2 was registered the same night: at a break the commanded cue speed v0 may reach 13.4 m/s,
while everything else stays as in v1 (decision log, line 629). The cap was taken from the top of the
25-30 mph range of cue-ball break speeds in D. G. Alciatore's break-speed FAQ, but it bounds the cue
speed v0, not the cue ball's speed: on the public kernel a centre-hit break at the cap sends the cue
ball off at about 46 mph (section 2.5; decision log, line 902).
The next morning the interpreter build was replaced; 85 of 85 recorded units replayed or re-planned
identically on the new build (row 566).

Re-measured under v2, R1 ran E[L]_CMC 150.01 [v2] over 12 complete games, its upper bound 210.46 [v2]
still under 222.2: falsified again, and this is the in-envelope baseline (row 571). R1 used the faster
break at only 3 of its 110 break decisions, and because the two runs played different games, the gap
between 128.73 and 150.01 is not a paired estimate (row 571).

## 7.3 Climbing inside the envelope (27-30 October)

Under the plan of record, climb steps are now paired on the compliant agent at a human-level hand, and
a lever that gains only at the 0.1x unit is an execution route (rows 556, 568, 585); the project lead
set the order as fewer showpiece strokes and a more practical, human strategy first, then match play
(row 550). The 0.1x routes read before the first cut-off of 31 October follow.

**The break-ball leave lever.** At 162 recorded 14th-ball positions from the 0.10x store, re-planned by
R1 under v2, re-scoring the candidates by the miss share of the break each leave sets up cut the
boundary hazard by 59.3 % of H [v2] (row 568). In whole games it did not carry: −7.83 [−38.08, +23.38]
[v2] over 30 pairs, OPEN, stopped by its futility look (row 574). A diagnosis found why: the screen had
planned the break at the nominal leave, the position a perfectly executed stroke would leave. At the
leaves the agent's own noise really produces, the cut fell to 7.77 % [−11.16, +30.83] of H [v2], while
the nominal screen on in-envelope game positions still showed 54.76 % [40.50, 71.48] [v2]. The
nominal-leave assumption was named, not the positions, and scoring by expectation over the agent's own
execution noise became the form for later levers (row 577).

**Learned hazard models.** Two boundary hazard models fitted offline on recorded positions read SKILLED
on their held-out thirds, the second mostly by predicting give-ups (rows 569, 573); their skill numbers
are not printed, because their labels were drawn partly at hand levels fitted on data we cannot
redistribute. A one-ply hazard leaf built on the second model was futile at both the 14th-ball and the
break states, cutting 1.00 % [−3.98, +6.77] and 6.85 % [2.96, 11.06] of W [v2]; their one-sided 90 %
upper bounds, 4.84 % and 9.47 %, both fell under the bar of 13.04 % of W, so the hazard leaf at the
boundary closed (row 580).

**Drills.** A nine-cell drill benchmark, report only, first measured its own adapter rather than play;
after one repair build for its two adapter defects, the planner cleared 403† of 900 attempts against
275† before, and 488 of its 497 deaths came at a forced option below the make floor of 16 makes in 32
noisy tries (rows 528, 535). The
law-at-the-hole experiment then showed that at 286 of those 488 forced holes (58.6 %) a give-up search
restricted to the drill's legal targets, with no stroke above 12 m/s, found a passing stroke the menu
lacked (row 561; whether it also enforced the clearance floor is not stated, UNVERIFIED). Played first
at a forced give-up under v2, this hole search cleared
261 of 398 held-out pairs where the agent alone cleared 151 (discordant pairs 124 against 14; exact
one-sided McNemar p ≈ 1.7 × 10⁻²³), with no harm on the control cells: ADOPT, and it was adopted for
drills only the same day (row 578; decision log, line 830).

**The give-up fix in whole games.** A screen of the fix at stored states was too thin to read, 22 states
against the 25 needed (row 572), so the fix went straight to a whole-game arm. On 60 whole-game pairs at
0.1x, on fresh pre-reserved games with the same noise streams in both arms, R1 read E[L]_CMC 148.59 [v2]
and R1 + ML 178.36 [v2], a paired gain of +29.77 [+13.07, +50.92] whose pre-set lower bound, +13.00,
cleared zero: IN-ENVELOPE-GAIN (row 585). The gain sits in the 11 games where R1 died at a give-up; there
the fix found and played a passing stroke all 13 times it was called, and the other 49 games were
identical in both arms. Games reaching 45 balls rose from 39 to 43 of 60 [v2]. The read is labelled
nominal-leave, nothing was adopted, and R1 + ML sits at about 80 % of the 222.2 bar (row 585).

**Two reads at the boundary.** A hard break search inside v2 removed most of the break stroke's own
misses at recorded positions, but at the cost of the position after the break, so it named no usable
break (row 582). A wider boundary search that varies spin and speed and judges candidates at realised
leaves cut the recorded boundary risk by 56.0 % [39.3, 76.6] [v2] against a need of 37.5 % (row 583).
The whole-game stage this route fed had started, and had not yet read, at the first cut-off (row 585);
its read is in section 7.8 (row 604).

## 7.4 The cap replay and the re-measure under envelope v3 (1-3 November)

**The cap replay.** In the read behind 178.36 [v2] (row 585, 60 whole games
in each arm), the agent struck 172 strokes whose cue-ball launch speed by the kernel's strike law
exceeded 13.4112 m/s, the 30 mph top of the break-speed FAQ's range (section 2.5): 137 breaks and 35
others. At their recorded speed all 172 reproduced exactly as recorded; each was then replayed with its
cue speed alone lowered to give a 30 mph launch, and the figures that follow describe these capped
replays. Of the 172, 130 change their scored miss share (section 3.3), 97 missing more often and 33
less often, and 42 are unchanged; on the realised draws, 30 go from keeping the table to losing it and
6 the other way. Holding every other stroke as recorded, a first-order rescore of E[L]_CMC gives about
128.53 for R1 + ML and about 114.62 for R1, a gap of about +13.91, against 178.36 [v2], 148.59 [v2] and
+29.77 as measured. This is an estimate, not a re-measure, since an agent playing under a 30 mph cap
would choose other strokes (decision log, line 927). The project lead asked for a re-measure of both
arms under a 30 mph break cap, whose figure would then be the presented result (decision log, lines
934-935). The replay lowered breaks and other strokes alike, while the re-measure's cap applies to
breaks.

**The re-measure under envelope v3.** Envelope v3 differs from v2 in one place: at a
break, the cue ball's launch speed by the kernel's strike law may not exceed 13.4112 m/s; every other
stroke is as under v2. Under v3 the arms of row 585, R1 and R1 + ML, played 60 whole-game
pairs at 0.1x on fresh games, with the same noise streams in both arms. R1 + ML read E[L]_CMC
193.00 [v3] and R1 138.50 [v3], a paired gain of +54.50 [+31.65, +80.12] [v3] whose lower end is above
zero: IN-ENVELOPE-GAIN (row 598; decision log, lines 1032, 1034). All 60 pairs were read and none was
void. The gain sits in the 16 games where R1 died at a give-up; there the fix played a passing stroke
all 16 times it was called, and the other 44 games were identical in both arms [v3]. Games reaching 45
balls rose from 41 to 44 of 60 [v3]. No game is shared with row 585, so neither row 585 nor the replay
is paired with these figures; results under different versions are compared only side by side. The
read is labelled nominal-leave, and nothing was adopted (row 598).

## 7.5 The break search inside envelope v3 (31 October to 7 November)

Three reads at recorded states came before a search was put into whole games.

**Two learned routes closed.** A value of the break position, swept over 3,840 placed break states and
fitted offline, predicted its label better than an earlier leaf form refit on the same folds (skill
bound 0.0590 against a bar of 1/50), but not better than a fit of the break stroke's own miss share
with the leave held at its mean (skill 0.0110, bound 0.0009, under 1/50): NOT-SKILLED, so it was not
shown to read how the leave moves with the break position [v2] (row 591). A learned tie-break among the
leave surface's sure pots never reached a stroke: at R1 + ML's 5,303 recorded next decisions in the 60
games of row 585, the second hazard model predicted the misses worse than their plain miss share by
kind and ball count (skill −0.0375, bound −0.1224 against 1/50), and its gate read SHUT [v2] (row 593).

**The ceiling at recorded breaks.** Re-run inside v3's box at the 287 recorded free breaks of row 582
(38 games), the cross-entropy break search cut the break stroke's own misses by 91.58 % [82.08, 100]
[v3] of the break hazard, against a bar of 49.79 %, a bar set from a first-order image of R1's games
and not a measured figure: CEILING-CLEARS. As in row 582 the word names no
usable break: at the 124 states where the search switched, R1's break left a live next shot after 682
of 957 made draws and the searched pick after 302 of 992 (row 595).

**A search triggered by hazard, not run.** A search at the non-break states where the second hazard
model's state term is highest could not have paid for a whole-game stage: the 435 triggered states
among R1 + ML's 8,691 recorded non-break states held too small a share of its misses for any search
there to reach the needed gain. The bar, set from a first-order image of R1 + ML's games and not a
measured figure, came to a cut of 1.0405 times the triggered states' own recorded misses, more than
all of them. The read was BAR-OUT-OF-REACH before any search stroke, and no search was run [v3] (row
596).

**The search in whole games.** R1 + ML + CEM(h) is R1 + ML with that search at every break (section
5.5). From R1's own break plan it draws a diagonal Gaussian over the stroke, 6 iterations of 64 samples
on one draw block, the 8 best refitting it each time; every sample is clamped into v3's box, and a
stroke that v3 puts out is masked before it is previewed or struck. The pick is the candidate with the
least h. At the one interim look, on its 30 pairs, the arm read E[L]_CMC 373.79 [v3] against 193.18
[v3] for R1 + ML on the same games, a paired gain of +180.60 [+98.58, +267.33] [v3] whose bound at the
look's level a_1, +55.56, cleared zero: the look stopped for efficacy and the read gave IN-ENVELOPE-GAIN
AT a_1 (row 601). The arm searched at 804 breaks and switched away from R1's plan at 694; 62 samples
were masked by v3. Games reaching 45 balls were 28 of 30 against 26 of 30, and one arm game was still
alive at the 1,000-ball cap. The control games are R1 + ML games of row 598, so the two reads are not
independent and make no joint claim; the arm is nominal, its control keeps the nominal-leave label, and
nothing was adopted (row 601).

**Two reads beside it.** A proposal prior distilled from the search's own accepted elites, meant to
start the search warm, failed its held-out test at the 804 searched breaks: its top proposal scored
worse than R1's plan on the search's own draws, D −0.6022 [−0.6228, −0.5824] [v3], and in all five
folds: NOT-SKILLED, and it was not built (row 607). The same kind of search aimed at 1,435 recorded
non-break states of R1 + ML cut the non-break hazard there by D 0.6574 [0.5373, 0.7567] [v3] against a
bar of 0.1751, set from a first-order image and not a measured figure: CLEARS, a ceiling at recorded
states and no whole-game gain (row 612). The in-rack
search arm it called for is not reported here; a search inside the rack that was read later, at
0.13x, is in section 7A.2.

## 7.6 The v3 certificate and the project lead's word (4-7 November)

The certificate was registered for R1 + ML + CEM(h) as built, under v3 at 0.1x, in the CMC form and
with the 10 % margin of the 0.10x certificate (row 543): fresh full games with looks at 12, 30 and 60
of a planned 120, and 220 tail games stopped at 45 balls for the tail clause (appendix C.9). The looks
at 12, 30 and 60 read CONTINUE. An amendment to the registration, filed before the look at 60, had
added an efficacy exit at 60 games on a one-sided bound at z 3.29, and priced it by the union bound:
the chance of a false CERTIFIED is at most 0.0020242. That exit read STOP-EFFICACY, and the
certificate's one read gave CERTIFIED AT n 60 (row 611):

- **E[L].** E[L]_CMC 373.69 [v3] over the 60 full games, of which 55 died and 5 were alive at the
  1,000-ball cap, with a bootstrap SD of 20.02. Its bound at z 3.29, 307.82, and the lower end of its
  95 % interval, 335.39, both clear 222.2; the plain point, 380.8, clears 200.
- **Tail.** P45_CMC 0.897 [v3] over exactly 280 games, the 60 and the 220 tail games. The lower end of
  its 95 % interval, 0.882, and its bound, 0.873, both clear 0.818. By the plain count 245 of the 280
  games reached 45 balls.
- **Plausible play and instrument.** The certificate's own shot audit read PLAUSIBLE over the 60 games.
  The CMC instrument was clean over the 280, with no fault in 4,075,904 share draws, and no game was
  void for the envelope. One full game was void and was passed over by the registered prefix rule.
- **What was not read.** The 20 complete full games past the 60 were not read for the word, and the
  read at 120 was not taken.

The point repeats on fresh games the 373.79 [v3] of the 30-game look (row 601). The arm is nominal and
nothing was adopted (row 611).

**The rubric on the certificate's breaks.** The break-plausibility rubric (section 2.6) had been
registered blind to the certificate's games. On the 2,073 breaks struck in the certificate's 280 read
games, 1,135 were outside it, 54.75 % [v3], against its line of 1 in 20: AT OR ABOVE (row 613). One
flag fired at 1,033 breaks, two at 97, three or more at 5; by flag, BANK 1,067, TIP 109, JUMP 40,
LAUNCH 16 and ELEVATION 11. By these counts the bank reads as coming from R1's own plan more than from
the search, which is the row's reading and an estimate: R1's own break stroke, replayed without
noise, fell under BANK at 1,193 of the 2,073 breaks, and at the 1,800 breaks where the search
switched, R1's stroke banked at 999 and the pick at 873. The rubric is five declared flags, with 30
degrees and two ball radii as declared bounds; it measures nothing else about human-likeness.

**The project lead's word.** The project lead was asked whether the hard target counts as met by the v3
certificate, or only once the breaks are plausible too, and on 7 November answered that it counts as
met: under envelope v3, at 0.1x, by the certificate's one read and for its object only, R1 + ML +
CEM(h) as built (row 614). Nothing was adopted beyond that. The arm stays nominal, the declaration of
row 545 and the re-opening (decision log, line 624) stand as filed, and the rubric's word stands beside
every report of the met target: 54.75 % [v3] of the certificate's struck breaks outside the rubric,
against a line of 1 in 20 (rows 613, 614). The question as it was put carried the rubric's count before
its replay, a floor of 135 of the 2,073 breaks, and called the rubric a layer added later; and as put
it recommended the option that was chosen. The exact share,
and the correction that few jump shots, banks, kicks and extreme angles is the project lead's own route
order of September, were sent to the project lead in a separate note about an hour before the answer;
they were not on the question itself (row 614). No claim about human play is made.

## 7.7 Plausible breaks: the search confined to the rubric (7-11 November)

The next question was what the target costs when the break must stay inside the rubric. Its measure is
the gap G: the mean, over struck breaks, of the rise in the search's score h when the pick must come
from candidates inside the rubric; a break with no candidate inside counts as a certain miss. The
screens projected a run length from G by a first-order map. Those projections are estimates and are
given here in words only.

**The census.** Over the certificate's 2,073 struck breaks, with every logged candidate outside the
rubric refused (previews only, no game), G was 0.1463 [v3]. R1's own plan was refused at 1,212 breaks,
and at 45 no candidate was left inside. The projection from that gap fell far under the bar set for a
certificate attempt at the 0.11x rung [planner at 0.1x]: UNMET (row 615).

**Confining the search itself.** With all five flags inside the search, so that refused candidates are
masked before any strike and the search refits on inside samples only, the gap at a stratified 190 of
the 2,073 breaks, drawn in the main from the 518 breaks that carried 96.9 % of the census's gap, was
G 0.1536 [0.1307, 0.1764] [v3], not below the census's: FAILS (row 618).

**The leave at the 14th ball.** Letting the 14th-ball pick score the break it sets up by a fitted value
of a plausible break gave G 0.1140 [0.0800, 0.1460] [v3] at 190 14th-ball states, read on realised
leaves: a cut of 0.0395 as the row files it (the two gaps beside it are printed to four places), where the
registered edge asked for about half of the gap: FAILS (row 622). The
value had passed its own gate (skill 0.1942, bound 0.1645 against 1/50) and still mispredicted where it
chose: over the 374 realised leaves its mean prediction was 0.0837 against a realised 0.1193. Refit
with those 374 leaves, it kept the gate (skill 0.1741, bound 0.1464) but left the held-out error at the
leaves at 0.0281, over the bar of 0.0178: FAILS on its second clause, and no second leave lever was
built (row 628).

**Halving the execution noise did not shrink it.** With the deep break strokes executed at 0.05x
[planner at 0.1x, executed 0.05x], the gap on the same 190 breaks was 0.1510 [0.1332, 0.1689] [v3]
against 0.1536, a
difference of −0.0025 [−0.0219, +0.0168]: G-SAME (row 623).

**Where the search starts.** Starting the confined search from the direct pot, not from R1's plan, cut
the gap on the same 190 breaks to 0.1095 [0.0851, 0.1338] [v3], a difference of −0.0441 [−0.0708,
−0.0174]: G-LOWER (row 627). The cut sits in the 100 breaks where the start moved; at 71 there was no
direct-pot start.

**Played.** Two arms confined to the rubric were played in whole games at 0.1x, 30 games each, with the
rubric's allowance of 1 break in 20 spent where the gap is largest. Without the new start the arm read
E[L]_CMC 82.68 [69.44, 96.08] [v3], with 6 of its 198 struck breaks outside the rubric and a played gap
of 0.1157 [0.0904, 0.1468]; play fell below the map's projection, and the word is THE MAP OPTIMISTIC
(row 624). With the direct-pot start it read 144.58 [111.17, 177.99] [v3], with 11 of its 301 struck
breaks outside the rubric and a played gap of 0.0655 [0.0478, 0.0923], and play stood above the
projection's edge: THE START MAP PESSIMISTIC (row 631). Filed beside that word and never as it, on the
28 games that pair with the first arm, the difference was +67.33 [+34.43, +100.25]. Both arms keep the
rubric's line and both are under the target: neither interval reaches 200, games reaching 45 balls
were 21 and 23 of 30, and nothing was adopted (rows 624, 631).

## 7.8 Beside the main line

**The boundary search in whole games, under v2.** The whole-game stage of the wide boundary search (row
583) was read on 5 November. R1 with the wide search at the 14th-ball shot and at the break read
E[L]_CMC 184.85 [v2] against 124.17 [v2] for R1 on the same 30 pairs, a gain of +60.68 [+9.87, +119.00]
[v2] whose bound at the level a_2, +9.62, cleared zero: IN-ENVELOPE-GAIN AT a_2 (row 604). The look at
30 pairs had read CONTINUE. The second half was then closed, because the stage ran under v2 and no v3
decision may use a v2 game: 34 of R1's 318 break strokes and 43 of the arm's 376 had been launched
above v3's cap. The read was taken on the look's 30 pairs. Twenty-two of the arm's games had been
voided by a bookkeeping counter clause alone and were judged exact under a rule filed before the
look. Games reaching 45 balls were 25 of 30 against 19 of 30. Play realised a ratio of 1.49 between the
arms, under the screen's first-order image, and the registered calibration falsifier did not fire. The
arm's point is under 222.2, it was not adopted, and a replay check that it owed had not yet been run
(row 604).

**Above 0.1x.** A screen of the certified arm as built at 0.16x [planner at 0.1x], 30 whole games, read
E[L]_CMC 98.87 [87.66, 109.71] [v3] against a bar of 251.54, the level at which a certificate at that
rung would have had even odds by the design's oracle, a bar set from a projection and not a measured
figure: SHORT; 20 of its 30 games reached 45 balls (row 609). The same arm with its planner moved to
the executed noise [planner at 0.16x, executed 0.16x], on 30 other games, read 213.33 [185.47,
240.58] [v3], with 26 of 30 games at 45 balls. Its lower end is
above the first screen's upper end, and its upper end is not under the test's second,
projection-derived mark: H-MISMATCH, the registered word for a loss that comes from planning at the
wrong noise more than from the noise itself (row 617). The two reads are unpaired, and the test held
the miss model m at 0.1x. No in-envelope certificate above 0.1x is reported.

## 7.9 Where the record stands

The hard target **counts as met in-envelope, under envelope v3 at 0.1x, by the project lead's word**
(row 614). The evidence is the v3 certificate, CERTIFIED at n 60 by its efficacy exit: R1 + ML +
CEM(h) at E[L]_CMC 373.69 [v3] and P45_CMC 0.897 [v3], with 95 % lower ends of 335.39 and 0.882 against
222.2 and 0.818 (row 611). The word covers the certificate's object only; the arm is nominal and
nothing was adopted. Beside it stands the break-plausibility rubric: 1,135 of the certificate's 2,073
struck breaks, 54.75 % [v3], are outside it, against a line of 1 in 20 (row 613). Played with its
breaks confined to the rubric the arm read 144.58 [v3] at best in the records to 11 November 2026,
under the target (row 631). No claim
about human play is made.

Before the certificate, R1 + ML read 193.00 [v3] against 138.50 [v3] for R1 (row 598), and 178.36 [v2]
under the v2 caps (row 585); the in-envelope baseline is R1 at 150.01 [v2] (row 571), and 128.73 [v1]
under v1 (row 563). The certified 263.8† (row 543), VS-2's 241.26† (row 524) and v4's 142.52† (row 451)
stand beside these, never as the hard target. The declaration of row 545 and the re-opening (decision
log, line 624) stay on file as filed.

**After 11 November.** Sections 7.1 to 7.8 cover the records to 11 November 2026 (row 631). The work
read from then to 30 November 2026 is reported in section 7A: a played read on 20 games, which is
information alone and stands in section 7A.2; the human-likeness line,
still open, with no arm past it; search experiments read on replayed positions, measure only, with
nothing adopted; and a whole-game test that was registered, to be played once, measure only,
whose first step failed its own checks twice and which has no read yet. A certificate run at a rung above 0.1x that was started is parked. Work
running on 30 November or begun since is not reported; its reads belong in a revision under the
same review.

**Table 7.1. The envelope finding and the chain after it.** Kinds as in Table 6.1. % of H and % of W are
hazard shifts (reading notes); McNemar b and c are the discordant drill pairs; G is the plausibility
gap of section 7.7.

| Key | Date | Kind | Composition or change | σ | Paired Δ [95 % interval] | Level or word | n | Env. |
|---|---|---|---|---|---|---|---|---|
| row 545 | 2026-10-24 | declaration | the project lead declares the hard target achieved on row 543 | 0.1x | — | declared; stays on file as filed | — | † (its object) |
| row 546 | 2026-10-24 | census | the closed 0.10x store: commanded speeds | 0.1x | — | above 12 m/s on 1.93 % of strokes and 20.9 % of break shots | 240 games | † |
| row 556 | 2026-10-25 | census | the same store: elevation against the cue-clearance floor; elevation-only re-strike | 0.1x | +4,033 % of H [3,708, 4,364] | 91.7 % of strokes below the floor | 5,574 pairs | † |
| row 559 | 2026-10-26 | screen | re-planned with validate-then-reseed at sub-floor positions | 0.1x | +108.8 % of H [67.1, 159.8] against a bar of 18.71 % | the hard target fails under the envelope | 1,200 positions | † (positions) |
| row 563 | 2026-10-26 | reading | R1 = B + NGO + E12 + validate-then-reseed, whole games | 0.1x | — | E[L]_CMC 128.73; upper bound 181.78 < 222.2: FALSIFIED | 12 games | v1 |
| decision log, line 624 | 2026-10-26 | decision | the project lead re-opens the hard target as not met in-envelope | — | — | open | — | — |
| decision log, line 629 | 2026-10-26 | law | actuation envelope v2: the commanded cue speed v0 up to 13.4 m/s at a break | — | — | registered | — | — |
| row 571 | 2026-10-28 | reading | R1 under v2 | 0.1x | — | E[L]_CMC 150.01; upper bound 210.46 < 222.2: FALSIFIED; the in-envelope baseline | 12 games | v2 |
| rows 568, 574 | 2026-10-27 to 10-28 | KILL | break-ball leave lever: screen, then whole games | 0.1x | screen cut 59.3 % of H; games −7.83 [−38.08, +23.38] | OPEN; stopped by its futility look | 162 positions; 30 pairs | v2 (screen positions from the 0.10x store) |
| row 577 | 2026-10-29 | diagnosis | nominal leave against realised leaves | 0.1x | realised 7.77 % of H [−11.16, +30.83]; nominal 54.76 % [40.50, 71.48] | the nominal leave named | 162; 440 positions | v2 (the 162 screen positions from the 0.10x store) |
| rows 569, 573 | 2026-10-27 to 10-28 | step | boundary hazard models fitted offline | — | withheld (labels partly at hand levels fitted on data we cannot redistribute) | SKILLED; mostly give-ups | held-out thirds | v1 labels |
| row 580 | 2026-10-29 | KILL | one-ply hazard leaf at 14th-ball and break states | 0.1x | 1.00 % of W [−3.98, +6.77]; 6.85 % [2.96, 11.06]; 90 % bounds 4.84 % and 9.47 % against 13.04 % | FUTILE on both legs; closed | 440; 437 positions | v2 |
| rows 528, 535 | 2026-10-21 to 10-22 | instrument | nine-cell drill benchmark, then one repair build for its two adapter defects | 0x and 0.1x | — | planner clears 275 → 403 of 900; 488 of 497 deaths at a forced option | 1,800 attempts | † |
| row 561 | 2026-10-26 | step | law at the hole: drill-legal give-up search at the forced holes | 0x and 0.1x | — | 286 of 488 holes (58.6 %) with a new passer | 488 positions | speed cap only; clearance UNVERIFIED |
| row 578 | 2026-10-29 | ADOPT (drills) | the hole search played first at a forced give-up | 0x and 0.1x | McNemar b 124, c 14; p ≈ 1.7 × 10⁻²³ | clears 151 → 261 of 398; no harm; adopted for drills (decision log, line 830) | 398 pairs | v2 |
| row 572 | 2026-10-28 | screen | the give-up fix at stored states | 0.1x | — | too thin: 22 states against 25 | 22 states | v2 |
| row 585 | 2026-10-30 | in-envelope gain | R1 + ML: give-up fix, menu and leave | 0.1x | +29.77 [+13.07, +50.92] | 148.59 → 178.36; nominal-leave; not adopted | 60 pairs | v2 |
| row 598 | 2026-11-03 | in-envelope gain | row 585's arms re-measured under v3, on fresh games | 0.1x | +54.50 [+31.65, +80.12] | 138.50 → 193.00; nominal-leave; not adopted | 60 pairs | v3 |
| row 591 | 2026-11-02 | step | swept break-position value fitted offline | 0.1x | skill bounds 0.0590 and 0.0009 against a bar of 1/50 | NOT-SKILLED | 3,840 placements | v2 |
| row 593 | 2026-11-02 | KILL | learned leave tie-break among sure pots: its gate | 0.1x | skill −0.0375, bound −0.1224 against a bar of 1/50 | SHUT; nothing struck | 5,303 labels | v2 |
| row 595 | 2026-11-03 | screen | cross-entropy break search at recorded breaks | 0.1x | cut 91.58 % [82.08, 100] of break hazard against a bar of 49.79 % (set from a first-order image) | CEILING-CLEARS; names no usable break | 287 breaks | v3 |
| row 596 | 2026-11-03 | screen | hazard-triggered search at non-break states | 0.1x | a bar of 1.0405 times the triggered states' own misses (set from a first-order image) | BAR-OUT-OF-REACH; no search run | 8,691 states; 435 triggered | v3 |
| row 601 | 2026-11-04 | in-envelope gain | R1 + ML + CEM(h): the break search at every break | 0.1x | +180.60 [+98.58, +267.33] | 193.18 → 373.79; IN-ENVELOPE-GAIN AT a_1; nominal arm; not adopted | 30 pairs | v3 |
| row 604 | 2026-11-05 | in-envelope gain | R1 with the wide boundary search | 0.1x | +60.68 [+9.87, +119.00] | 124.17 → 184.85; IN-ENVELOPE-GAIN AT a_2; not adopted | 30 pairs | v2 |
| row 607 | 2026-11-06 | step | break-proposal prior distilled from the search's elites | 0.1x | D −0.6022 [−0.6228, −0.5824] | NOT-SKILLED; not built | 804 breaks | v3 |
| row 609 | 2026-11-07 | screen | the certified arm at 0.16x, planner at 0.1x | 0.16x | — | E[L]_CMC 98.87 [87.66, 109.71] against a bar of 251.54 (set from the design's oracle): SHORT | 30 games | v3 |
| row 611 | 2026-11-07 | certificates | R1 + ML + CEM(h) | 0.1x | — | E[L]_CMC 373.69, lower end 335.39; P45_CMC 0.897, lower end 0.882: CERTIFIED AT n 60 by the efficacy exit; nominal arm; not adopted; row 613's share stands beside it | 60 full + 220 tail games | v3 |
| row 612 | 2026-11-07 | screen | the search at recorded non-break states | 0.1x | D 0.6574 [0.5373, 0.7567] against a bar of 0.1751 (set from a first-order image) | CLEARS; no whole-game gain | 1,435 states | v3 |
| row 613 | 2026-11-07 | census | break-plausibility rubric on the certificate's struck breaks | 0.1x | — | 1,135 of 2,073 outside (54.75 %) against a line of 1 in 20: AT OR ABOVE | 2,073 breaks | v3 |
| row 614 | 2026-11-07 | decision | the project lead counts the hard target as met in-envelope by the v3 certificate | 0.1x | — | counts as met in-envelope; the certificate's object only; nothing adopted; row 613's share stands beside it | — | v3 |
| row 615 | 2026-11-08 | census | every candidate outside the rubric refused, previews only | 0.1x | — | G 0.1463: UNMET | 2,073 breaks | v3 |
| row 617 | 2026-11-08 | reading | the certified arm at 0.16x, planner at 0.16x | 0.16x | — | E[L]_CMC 213.33 [185.47, 240.58]: H-MISMATCH | 30 games | v3 |
| row 618 | 2026-11-08 | KILL | the search confined to the rubric | 0.1x | — | G 0.1536 [0.1307, 0.1764]: FAILS | 190 breaks | v3 |
| row 622 | 2026-11-09 | KILL | leave lever at the 14th ball, on realised leaves | 0.1x | — | G 0.1140 [0.0800, 0.1460]: FAILS | 190 states | v3 |
| row 623 | 2026-11-09 | reading | the gap with the deep strokes executed at 0.05x, planner at 0.1x | 0.05x | −0.0025 [−0.0219, +0.0168] in G | G-SAME | 190 breaks | v3 |
| row 624 | 2026-11-09 | reading | the arm confined to the rubric, played | 0.1x | — | E[L]_CMC 82.68 [69.44, 96.08]: THE MAP OPTIMISTIC | 30 games | v3 |
| row 627 | 2026-11-10 | step | the confined search started from the direct pot | 0.1x | −0.0441 [−0.0708, −0.0174] in G | G 0.1095: G-LOWER | 190 breaks | v3 |
| row 628 | 2026-11-11 | KILL | leave value refit on harvested leaves | 0.1x | — | held-out error 0.0281 over a bar of 0.0178: FAILS on its second clause | 374 leaves | v3 |
| row 631 | 2026-11-11 | reading | the arm confined to the rubric with the direct-pot start, played | 0.1x | beside, not the row's word: +67.33 [+34.43, +100.25] over row 624's arm (28 pairs) | E[L]_CMC 144.58 [111.17, 177.99]: THE START MAP PESSIMISTIC | 30 games | v3 |
