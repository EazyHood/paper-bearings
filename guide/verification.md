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
| Document integrity | Check the embedded script against its content policy, the fonts and notices, each PDF byte for byte, page counts and four static exports. Reports omit the file key and have no active script. |

These are generated cases and fictional examples. The counts measure test coverage. Educational outcomes remain to be studied.

## Repeat the interaction

1. In English, open **Try a note**. At the reader’s seat, select row 2, column 1. After the turn, the boat is in row 2, column 3 from the writer’s seat. The flag is in row 2, column 1. Try the row-only note, the relative left note and the crossing. Only the crossing leads to a new chart. Choose the pines’ row and the lighthouse’s column. The buoy and target coincide. The page retains your first rewrite.
2. On a new round in **Work in pairs**, pick a mooring and write a short note. Choose **Cover the screen**. Check that the private location and previous readings are absent before handing it over. The reader can return the note without a guess. Reopen it to confirm the writer can offer it again. The first and second choices must be different. Mark the last word of a phrase and then the first. Compare, revise, and check that the second reader sees only the revision. Mark prior knowledge to identify practice.
3. In a second tab, open `example-es/paper-note-aec10f02.json` from the kit. Mark row 2, column 3 first and row 2, column 1 second. Underline “Al lado de”, answer the prior-exposure question and save the reply. In the first tab open the journal ending in `aec10f02`. Try the reply ending in `bed21f02`. It should be rejected. Choose the reply you just saved. Its first choice should match with an alternative.
4. Repeat using the flat map and keyboard. Turn on reduced motion in the device’s accessibility settings if desired. Try both languages. In **Teacher’s kit**, download the printable pages and open the worked example. Switch back to your activity.

## Observations and limits

Development checks used Microsoft Edge on Windows, including narrow simulated viewports down to 320 CSS pixels, the keyboard, live file downloads, file selection, same-screen handoff and a second tab. Both PDF downloads matched the packaged files. The Spanish sample note, a reply entered through the controls and a completed journal matched their generated examples. Text containing HTML syntax displayed literally. Local print styles were checked with eleven examples in each language, including maximum-length strings. All ten pages of the fixed PDF kits were rendered for inspection.

A device preview does not establish compatibility with every phone, accessibility tool or printer. The browser can clear data on refresh or tab close. Save a file and check that the download succeeded. No physical printing, formal accessibility certification or learner study is claimed.
