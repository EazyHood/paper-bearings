# How to check Paper Bearings

The workshop targets a specific question. Can the other person act on a sentence, and which words leave room for another choice? The tests below check the mechanics of that exchange. For the proposed classroom investigation, see [Two good guesses](lesson.md).

## Automated checks

Run `npm run verify` after `npm ci`. The test suite exercises the generated charts, file format, state changes, presentations to each seat, teaching guide and printable pages. The final audit checks the delivered HTML and embedded assets.

| Check | What it covers |
|---|---|
| Geometric consistency | A port assigns three distinct landmarks to different rows and columns. Six row permutations times six column permutations give 36 layouts. For each of six moorings, selecting its two landmarks identifies the same spot from either seat. |
| Boat model | Each of the six sail corners meets a lashing in the assembled 3D mesh, after both rotations. |
| Responses | 36 charts × 6 targets × 2 pieces × 6 first choices × 6 alternatives including no alternative gives 15,552 cases. Each case is run through the workshop and file logic. |
| Hidden information | Change only the secret destination through all six possibilities. Compare the complete reader presentation for both languages, including the covered and return screens. File exports are checked separately. |
| Local exchange | Read, revise, resend, save a history, reopen, combine the wrong pair, then retry correctly. Test malformed and oversized records, stale replies and the three-version limit. |
| Worked examples | Both languages have seven generated files each. Reopen the files and compare the guided discussion, the answers and the rendered reports. |
| Document integrity | Check the embedded script against its content policy, the fonts and notices, each PDF byte for byte, page counts and eight static exports. Reports omit file codes and have no active script. Both teacher entry pages are generated and inspected. |
| Reading table | Pass the same 15,552 choice combinations through a private journal and a paper entry. Compare the resulting class counts. Exercise 6,993 combinations of marks, experience and task checks, including repeated states under different eligibility settings. Exactly 480 combinations contribute to the paired matrix. |
| Case integrity | Check privacy of exports, the eight fictional writers, unknown and prior exposure, late replies, duplicate codes across phases and unused rounds, malformed backups, 80 full cases with 480 note codes and attempts to add another writer. |
| Transitions | Check each of 16 cell lookups, first-choice and full-detail totals, stacking and ribbon widths for 0–80 writers in both spread and highly uneven distributions. The printed question comes from the counts alone. |

These are generated cases and fictional examples. The counts measure test coverage. Educational outcomes remain to be studied.

## Repeat the interaction

1. In English, open **Try a note**. At the reader’s seat, select row 2, column 1. After the turn, the boat is in row 2, column 3 from the writer’s seat. The flag is in row 2, column 1. Try the row-only note, the relative left note and the crossing. Only the crossing leads to a new chart. Choose the pines’ row and the lighthouse’s column. The buoy and target coincide. The page retains your first rewrite.
2. On a new round in **Work in pairs**, pick a mooring and write a short note. Choose **Cover the screen**. Check that the private location and previous readings are absent before handing it over. The reader can return the note without a guess. Reopen it to confirm the writer can offer it again. The first and second choices must be different. Mark the last word of a phrase and then the first. Compare, revise, and check that the second reader sees only the revision. Mark prior knowledge to identify practice.
3. Save any work first. Open `example-es/paper-note-aec10f02.json` from the kit. Mark row 2, column 3 first and row 2, column 1 second. Underline “Al lado de”, answer the prior-exposure question and save the reply. In the same tab, open the journal ending in `aec10f02`. Try the reply ending in `bed21f02`. It should be rejected. Choose the reply you just saved. Its first choice should match with an alternative.
4. Repeat using the flat map and keyboard. Turn on reduced motion in the device’s accessibility settings if desired. Try both languages. In **Teacher’s kit**, download the printable pages and open the worked example. Switch back to your activity.

## Reproduce a teacher’s check

1. Extract the complete kit. Open **CLASS-EN.html → Open reading table**. You should see **Fictional example** and six paired readings from eight writers. Compare **First choice** (4/6 and 4/6) with **All marks** (2/6 and 3/6 without another mark). Choose the 2 in the second row of the paired matrix. The two fictional cases are 01 and 02. Tab to a nonzero count and activate it with Space.
2. Start an empty record. Enter the initial boat note as a hit with another mark and its rewrite as a hit without one. Set both readers to **First encounter**. Enter a buoy note with no reply. Keep the case. The table should show one paired reading. B has one missing reply and no denominator. Add another writer’s first note and mark the reader as having prior exposure. This adds a response but keeps the comparison at one pair.
3. Download the record. Close it, open it again and check both cases. Save the group summary separately. Reopen the static HTML. The counts should survive without case numbers, journal keys, controls, original sentences or a list of the writers.
4. To test file input, use a new, disposable journal from **Work in pairs**. Choose A for a boat journal. Readers who reported no earlier sight of the target still need independent confirmation in the editor. Try the same journal in a new case. The app should refuse it. For a later reply, update the original case and check exposure and B again. The kit’s worked examples are intentionally blocked from the class record.

## Observations and limits

Checks of the original workshop used Microsoft Edge on Windows, including narrow simulated viewports down to 320 CSS pixels, the keyboard, live file downloads, file selection, same-screen handoff and a second tab. Both PDF downloads matched the packaged files. The Spanish sample note, a reply entered through the controls and a completed journal matched their generated examples. Text containing HTML syntax displayed literally. Local print styles were checked with eleven examples in each language, including maximum-length strings. All ten pages of the fixed PDF kits were rendered for inspection.

Additional checks for 1.1.0 used local headless Chromium on Windows with synthetic records, one page at a time. They covered delayed file reads, replacements, cancellation, bilingual editing, private downloads, resuming, direct entry without a WebGL context, switching to a completed workshop, phone and desktop widths, and A4 and Letter PDF output. These browser checks are separate from the Node test suite.

A device preview does not establish compatibility with every phone, accessibility tool or printer. The browser can clear data on refresh or tab close. Save a file and check that the download succeeded. No physical printing, formal accessibility certification or learner study is claimed.
