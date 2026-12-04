# 10. Limitations

Keys and markers are as in section 0.

## 10.1 What the met target does and does not say

The hard target counts as met in-envelope, under envelope v3 at 0.1x, by the project lead's word, on a
certificate read CERTIFIED at n 60 by its efficacy exit: R1 + ML + CEM(h) at E[L]_CMC 373.69 [v3] and
P45_CMC 0.897 [v3] (internal research log, rows 611, 614). The break-plausibility rubric stands beside
it: 1,135 of the certificate's 2,073 struck breaks, 54.75 % [v3], are outside the rubric, against a
line of 1 in 20 (row 613). Its limits:

- **The exit.** The certificate stopped at 60 of its planned 120 full games, by an efficacy exit that
  an amendment added before the look at 60. The 20 complete games past the 60 were not read for the
  word, and the read at 120 was not taken. Its error budget, at most 0.0020242 for a false CERTIFIED,
  is a union bound (row 611).
- **The object.** The word covers R1 + ML + CEM(h) as built, under v3 at 0.1x, and nothing else: no
  other rung, envelope or composition (row 614). The arm is nominal, its give-up fix keeps the
  nominal-leave label, and none of the in-envelope arms has been adopted as the agent of record (rows
  598, 601, 611).
- **The envelope.** Envelope
  v3 caps the cue ball's launch speed at the break-speed FAQ's 30 mph at a break only; every other stroke
  keeps the v2 caps, under which the cue ball can leave faster (sections 2.5, 7.4).
- **Plausible play.** More than half of the certified arm's breaks are outside the rubric, most of
  them by its bank flag (row 613). Played with its breaks confined to the rubric the arm read 82.68
  [v3] and, with a better start for its search, 144.58 [v3], both under the target (rows 624, 631).
  The screens read UNMET, FAILS, FAILS and G-SAME, and the projection from each of the first three
  and, for the lower noise, the map's zero-noise foot stood under the target (rows 615, 618, 622,
  623). The rubric is
  five declared flags on the break stroke alone; it does not judge the strokes inside a rack.
- **The human-likeness line.** It is open on 30 November 2026, and no arm has passed it (section
  7A). The project lead's line for the stroke at the 14th ball of a rack is the break's own number:
  under 1 in 20 of served strokes may fire a flag (internal decision log, dated line
  2026-11-21T21:28:38Z). One played read of the period, on 20 games, is information alone, not
  a certificate, a paired gain or a headline, and stands in section 7A.2. By a second reading of
  that arm's logged strokes, a read of its own line, 418 of its 477 14th-ball picks that leave
  the planner's own stroke, 0.876 [0.842, 0.911], fire a flag (dated line 2026-11-22T04:33:01Z). On
  replayed positions a wider search was measured against a base arm, in the share of racks without
  a pot at the 14th ball. Its first measure read a drop of 0.1340, 90 % interval 0.0855 to 0.1825,
  over 194 racks (dated line 2026-11-28T19:34:24Z). Its second measure read a drop of 0.1150, 90 %
  interval 0.0727 to 0.1573, over 200 fresh racks (dated line
  2026-11-30T19:18:23Z). The two are never pooled. Each is a difference of two arms on served
  racks: no cure rate and no whole game. The route from such a share to the line rests on several
  assumed terms that no measure has held. One of them is of another class of rack ends, the racks
  ending none, which are not the racks without a pot: that the share of racks ending none stands
  for the line's own share is assumed, and a second look left it so (dated line
  2026-11-28T18:13:01Z). The whole-game test, whose build order asks its record to keep both the
  line's own share and the none share, failed its own checks twice at its first step and has no read (dated
  lines 2026-11-29T19:46:39Z, 2026-11-30T21:09:42Z).
- **Reads on 20 games.** The two played reads of section 7A that print *e* stand on 20 games each, one of them
  where its page had planned 30. Both are information alone, neither is paired to another arm as a
  registered gain, and they stand in sections 7A.2 and 7A.3 (dated
  lines 2026-11-19T19:05:18Z, 2026-11-21T15:57:03Z).
- **The ball cap.** The planner's terms for keeping pots live read zero from a run of 199 balls on,
  while games play on to 1,000. In the certificate's closed games the run-ending hazard past that
  cap over the hazard under it was 1.25 [1.04, 1.53]; that the cap causes the step is NOT SHOWN,
  and the finding is post hoc. It is a disclosed residual on every standing reading at 0.1x (dated
  line 2026-11-22T04:07:45Z).
- **Above 0.1x.** No in-envelope certificate exists above 0.1x. At 0.16x the arm as built read 98.87
  [v3] [planner at 0.1x], and 213.33 [v3] with the planner matched to the executed noise, on unpaired
  screens that certify nothing (rows 609, 617). A read at 0.13x of a search inside the rack carries
  the word IN-RACK-GAIN and is no certificate at that rung (section 7A.2; dated line
  2026-11-13T08:14:29Z).
- **Earlier readings.** The two R1 baselines, 150.01 [v2] and 128.73
  [v1], come from 12-game falsifier looks: they bound the agent from above and are not certified
  estimates, and P(L ≥ 45) was not read at their stops (rows 563, 571). The certified 263.8† at 0.10x
  (row 543) and every other † number stand beside the in-envelope numbers, never in their place.
- **Still running.** Work read or running after 30 November 2026 (dated line 2026-11-30T21:48:52Z)
  is not in this report (section 7A.9).

## 10.2 One build per number

Every number from 23 July 2026 on comes from one kernel build, 0.1.0+64e9e7a3 of 22 July 2026. The
14.1 runs selected its cluster and rail models explicitly (internal research code, kernel pin module);
from 3 August every measuring entry asserted that build and refused on drift (rows 78, 463; decision
log, line 483), and the late reads that print no version (rows 543, 563, 571, 585, 598) are UNVERIFIED as a
per-run stamp. The other rows from 591 to 631, added in this revision, print no kernel version either
and are UNVERIFIED in the same way. The dated lines of section 7A were not read for a per-run stamp
and are UNVERIFIED in the same way. The
earlier 9-ball numbers came from older builds. The public kernel has moved on since that
build, with unmeasured effect on these
numbers. The release also ships fresh public constants, so public games are not the
recorded games, and no number is expected to reproduce bit for bit.

## 10.3 The interpreter

The records ran on CPython 3.12: 3.12.15 (row 563), then 3.12.16 from 29 October (row 585). Identity
checks compared only the builds the records ran on; after each of the two binary swaps, 85 of 85
recorded units re-ran bit for bit (row 566; decision log, line 790). Identity on any other CPython
3.12 build is not verified. Decisions depend
on floating-point details: a recount under an older interpreter had to emulate Python 3.12's
compensated float sum to match bit for bit (row 524), and near-tied candidates can swap under a
different evaluation order.

## 10.4 Kernel changes are not bit-exact

Any change to the kernel's numerics, such as its polynomial root solver, can return slightly different
approximations of the same event times; long multi-ball shots and breaks amplify such differences. No
recorded game is expected to replay across such a change, and no E[L] carries over by identity.
Breaks are the most exposed part of play: for the certified agent they were 7.0 %† of strokes but
54.4 %† of the summed miss hazard (row 546). The learned files take geometric inputs and evaluate
unchanged, but were fitted on outcomes of the build of record; a kernel change would call for
re-measuring them.

## 10.5 One table, one ball set, one game

Every 14.1 result uses one table geometry (one playing-surface size and one set of pocket positions),
one ball set and cloth model, and a subset of the 14.1 rules. The leave surface was drawn for that
table; the public version takes table geometry as a parameter. Other games, tables and equipment are
unmeasured for these agents.

## 10.6 How far 0.1x is from human execution, and the open human level

The noise level 0.1x is a machine-precision setting kept as the unit of record, and no tier is named
human (decision log, line 551). An early audit suggested that top players' errors are several times
larger, and the external review relabelled that suggestion a hypothesis range, a direction rather than
a calibration (rows 83, 86); its inputs are data we cannot redistribute. The unit's noise law is
independent and Gaussian per stroke, and the agent plans with the same law that executes its strokes,
which no player can. The hand ladder's results are printed only at its public tiers, 0.25x and 0.40x
(appendix D.1): its three upper tiers were fitted on data we cannot redistribute and are neither named
nor printed. The research hand's speed term, which acts at every tier, is a private research fit, and
it does not ship. Attempts to anchor
a human level on outside data either fell short of the needed quality or rested on data we cannot
redistribute (rows 503, 554). The break-plausibility rubric is no anchor of a human level either: it
flags five properties of a commanded break stroke (section 2.6). A study of expert execution error
on freely available match video exists; it has fitted no level, and no figure of it is reported
(section 7A.8; dated line 2026-11-30T18:03:46Z). The counts read from match video in section 7A.4
are eye labels on a filmed pool of matches: they speak of no player and anchor no level. Nothing in this report is a claim
about human play.

## 10.7 Other limits

- **Screens** on recorded positions or short blocks over-predict whole-game effects (section 9,
  lesson 2).
- **The leave surface's** value in balls has not been re-measured since row 89; the census of section
  5.2 shows it still sets most played strokes, but not what that is worth.
- **Compute** is heavy: about 22 to 24 CPU-seconds per decision for the compliant agent under v1 and v2
  (rows 563, 571, 585), and about 51† for coverage stack v4 (row 450).
- **The records stay private** (appendix F); the numbers are checked against them by an independent
  recount before release, but readers cannot inspect them.
