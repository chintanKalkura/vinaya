# Release 1 test checklist

Every check from the v2 review (27 Nov 2026): the phone tests, the review issues, and the Play Store steps. One row per check, with an ID to refer to it by.

Status: Covered filled on 2 Dec 2026. Phone checks marked by the owner on 3 Dec 2026.

## Summary (3 Dec 2026)
- **Jest only (31 rows):** done.
- **Phone checks done (28 rows, 3 Dec 2026):** S2, H5, H9, G4, G6, D1–D3, P1, P5, C1, C2, B1, B2, B4, B7, B10, B11, B13, A1, A2, N1–N5, X1, X2. N4 crashed on return; marked done with the `MainActivity.kt` fix, to re-open if it crashes again.
- **Phone checks left (6 rows):**
  - S1: needs a build installed from the internal track (L22).
  - $1–$5: Support the developer; needs the products in Play Console (L16) and a build from Play.
- **Play Store (L1–L26):** none done.
- **Review issues:** R1–R3 and R5–R10 fixed; R4 after release 1.

## Decisions (owner, 2 Dec 2026)
1. No Maestro or emulator CI for release 1. Rows that suggest E2E are tested by hand.
2. R4 (one AsyncStorage value per collection) is fixed after release 1.
3. The launcher label becomes "Vinaya" (R10).
4. Orientation stays unlocked (N3).
5. The delete confirmation stays "Are you sure?"; it doesn't name the item (H8).

## How to use this file (for Claude Code)

1. **Find what's already covered.** For each row, search the Jest tests (`src/**/*.test.ts(x)`, `__tests__/`) and the specs' acceptance criteria in this folder. Fill **Covered** with a short status, so the tables stay narrow enough for Android Studio's preview:
   - `Jest` when an automated test already checks it,
   - `Jest + Manual` when a test checks the logic and a phone check is still needed,
   - `Manual` when it needs a phone; the owner adds the date once tested, e.g. `Manual: 3 Dec 2026` (don't guess),
   - `Partly` when a test covers some of it and the rest needs a phone,
   - `No`.

   Under each table, **Tests:** lists each row's tests as `<file> › <test name>`, and what's left to check by hand.
2. **Don't repeat work.** Rows marked covered by Jest are done. Rows tested manually only need a re-test if the code they touch has changed since.
3. **Plan automation.** **Can automate with** is a suggestion, not a decision:
   - `Jest`: service, storage or component test with fakes (fake clock, fake `AppState`, fake `BackupStore`/Drive `fetch`, fake billing client).
   - `E2E`: not used for release 1 (decision 1); test these by hand.
   - `Manual`: needs real Google services, a Play-installed build, or a human judgement.
4. **Report** a short summary: rows covered, rows that need a test written, rows left manual.

Review issues (R1–R10) are in the last section; some rows test them.

## 1. Set-up

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| S1 | Test the release build with R8 on (`bundleRelease`, installed from the internal track), not only debug | Manual | Manual |
| S2 | One pass with the dev seed (many habits, long history) and one on a fresh install | Manual | Manual: 3 Dec 2026 |

## 2. First launch and empty state (`how-to-use.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| F1 | Fresh install shows the walkthrough once; Skip and Finish both stop it showing after a restart | Jest + Manual | Jest |
| F2 | Not-signed-in line in the walkthrough and in Profile | Jest | Jest |
| F3 | Empty Habits screen points to the ＋ | Jest | Jest |
| F4 | Profile → How to use opens the help page; "Show the walkthrough again" works | Jest | Jest |

Tests:
- **F1**: Jest: `__tests__/App.test.tsx` › shows the walkthrough on first launch and not after Skip, does not show the walkthrough again after Get started; `onboardingStorage.test.ts` › should be seen once marked
- **F2**: Jest: `WalkthroughScreen.test.tsx` › should mention both habit types, configurable freezes and the cloud; `AccountSection.test.tsx` › should show the not-signed-in message
- **F3**: Jest: `HabitsScreen.test.tsx` › should point to the + when there are no habits or groups
- **F4**: Jest: `__tests__/App.test.tsx` › replays the walkthrough from Profile → How to use; `HelpScreen.test.tsx` › should show the walkthrough again

## 3. Habits: create, mark, edit, delete

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| H1 | Create a Checkmark habit for each cadence; target limits 6 / 20 / 100; Day shows the read-only line | Jest | Jest |
| H2 | Create Hours habits; Daily Target Hours 1–24 | Jest | Jest |
| H3 | Only the check circle marks; tapping name, streak or empty space opens the detail page and marks nothing; same for pills (`usability-fixes.md`) | Jest | Jest |
| H4 | Hours: only the bar opens the Hours modal; 0 clears; 24 works | Jest | Jest |
| H5 | Tap 5 habits as fast as possible, force-stop, reopen: all 5 saved (`storage-write-safety.md`) | Jest + Manual | Jest + Manual: 3 Dec 2026 |
| H6 | Fast double tap on the same check (R8) | Jest | Jest |
| H7 | Edit habit: values load; Save disabled until a change; type locked; no group row; streaks kept | Jest | Jest |
| H8 | Delete from banner ⋮ and edit-form ⋮; confirmation asks first (decision 5) | Jest | Jest |
| H9 | Star burst plays on marking, skipped with Remove animations on | Jest + Manual look | Jest + Manual: 3 Dec 2026 |

Tests:
- **H1**: Jest: `cadence.test.ts` › should cap %s at %i; `NewHabitForm.test.tsx` › should show the read-only target block for Day, should clamp the target when switching from Year to Week
- **H2**: Jest: `newHabit.test.ts` › should store target hours only for Hours, clamped to 1-24; `NewHabitForm.test.tsx` › should show Daily Target Hours only for Hours
- **H3**: Jest: `HabitListRow.test.tsx` › should open the page from the banner, and only mark from the check, should not mark when the banner body is pressed; `HabitPill.test.tsx` › should not mark when the pill body is pressed; `GroupCard.test.tsx` › should open the group from the card and a habit from its pill or cell
- **H4**: Jest: `HabitListRow.test.tsx` › should not open the Hours modal when the banner outside the bar is pressed; `habitService.test.ts` › should remove today's entry when 0 hours are logged, should cap logged hours at 24; `HoursEntryModal.test.tsx` › should not go above 24 with +
- **H5**: Partly: Jest `habitService.test.ts` › should save both marks when two habits are marked at once; `habitStorage.test.ts` › should run operations one at a time in order. Manual: force-stop and reopen
- **H6**: Jest: `habitService.test.ts` › should leave a habit unmarked after a fast double tap; `HabitsScreen.test.tsx` › leaves a habit unmarked after a fast double tap
- **H7**: Jest: `NewHabitForm.test.tsx` › should show Edit Habit with the saved values and a Save button, should enable Save only while something has changed, should lock the type and hide the group row; `habitService.test.ts` › updates the fields and keeps the log and freezes held
- **H8**: Jest: `BannerMenu.test.tsx` › should ask for confirmation, then delete; `HabitDetailScreen.test.tsx` › should delete from the edit form menu, then leave the page
- **H9**: Jest: `StarBurst.test.tsx` › should play when a habit becomes done, should not play with the phone's Remove animations setting on. Manual: look

## 4. Groups (`hours-habits-in-any-group.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| G1 | Create each type: Required, Any, All, Hours; Hours habits can join Required/Any/All; Checkmark greyed for Hours groups | Jest | Jest |
| G2 | Mixed Any group completes when an Hours member hits its target; All group with an Hours member below target doesn't | Jest | Jest |
| G3 | "+ Create Group" from the habit form and "Create Habit" from the group form return with the new item selected | Jest | Jest |
| G4 | Keyboard doesn't open on return from Create Habit to the group form (bug closed 3 Dec 2026: didn't reproduce) | Manual | Manual: 3 Dec 2026 |
| G5 | Deleting a group keeps its habits; deleting a habit removes it from all groups | Jest | Jest |
| G6 | Group status icon doesn't look tappable | Jest + Manual look | Jest + Manual: 3 Dec 2026 |

Tests:
- **G1**: Jest: `NewHabitGroupForm.test.tsx` › should submit every field, should grey out only Checkmark habits, and only for Hours groups; `habitService.test.ts` › lets an Hours habit join an All group; `habitGroupService.test.ts` › rejects a habit the group type cannot take
- **G2**: Jest: `groupCompletion.test.ts` › should complete an Any group when its only Hours habit meets its target, should not complete an All group with a marked Checkmark and an Hours habit below target
- **G3**: Jest: `NewHabitForm.test.tsx` › should select a group made with + Create Group when it returns; `HabitsScreen.test.tsx` › returns from Create Habit with the new habit assigned
- **G5**: Jest: `habitGroupService.test.ts` › removes only the group and keeps its habits; `habitService.test.ts` › removes it from every group and required list
- **G6**: Jest: `GroupCard.test.tsx` › should not make the status icon a control. Manual: look

## 5. Streaks, freezes, cadence

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| K1 | Earn a freeze, skip a day: icy look, "n freezes left", streak kept | Jest (fake clock) | Jest |
| K2 | Week habit stays complete across its 7-day window; streak survives until a week after the last mark | Jest (fake clock) | Jest |

Tests:
- **K1**: Jest: `HabitsScreen.test.tsx` › uses a freeze on load for a habit that missed yesterday; `HabitListRow.test.tsx` › shows "n freezes left" on a banner frozen today, keeps the streak and shows the Snowflake on a frozen banner
- **K2**: Jest: `cadence.test.ts` › should be complete on day %i, should stay alive through the day one window after the latest mark

## 6. Date rollover (`date-rollover.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| D1 | App open overnight, mark in the morning: saved to the morning's date | Jest + Manual once | Jest + Manual: 3 Dec 2026 |
| D2 | App in background overnight, resume: yesterday's marks show unmarked today; freezes applied | Jest + Manual | Jest + Manual: 3 Dec 2026 |
| D3 | Change time zone or clock in Android settings, resume: day updates | Manual | Jest + Manual: 3 Dec 2026 |

Tests:
- **D1**: Jest: `useToday.test.ts` › should update at midnight while the app is open; `HabitsScreen.test.tsx` › saves Done to the new day and keeps the old day. Manual: once
- **D2**: Jest: `HabitsScreen.test.tsx` › shows yesterday's mark as unmarked after resuming on a new day, and a tap marks the new day, uses a freeze for the new day when the day changes. Manual: overnight
- **D3**: Partly: Jest `useToday.test.ts` › should update when the app becomes active on a new day. Manual: change the setting

## 7. Detail page and Edit past days (`habit-group-detail-page.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| P1 | Habit and group pages: streaks (current, best, previous), completion rate, trend graph, heatmap, history ranges, hours per day, members on group page, rating stars and How to earn | Jest (values) + Manual look | Jest + Manual: 3 Dec 2026 |
| P2 | Edit past days: range per cadence (7/15/60/180), nothing on creation day, Save/Discard, Hours stepper | Jest | Jest |
| P3 | After editing past days, the group's results on those dates and its freezes update | Jest | Jest |
| P4 | Delete an item while its page is open: back to Habits | Jest | Jest |
| P5 | Back keeps the Habits view, filters and scroll position | Jest + Manual | Jest + Manual: 3 Dec 2026 |

Tests:
- **P1**: Jest: `pageStats.test.ts`, `history.test.ts`, `sections.test.tsx`, `HabitDetailScreen.test.tsx` › should show the stats sections…, should list a group's members, opening their pages. Manual: look
- **P2**: Jest: `pastDays.test.ts` › should use n = 7, 15, 60 and 180; `EditPastDaysSheet.test.tsx` › should show nothing on the creation day, should drop changes on Discard and on a tap outside, should set an Hours day with the stepper
- **P3**: Jest: `habitService.test.ts` › should re-check each of the habit's groups on the changed days, should rebuild the group's freezes from its new log
- **P4**: Jest: `HabitDetailScreen.test.tsx` › should delete after confirming, then leave the page, should leave when the item no longer exists
- **P5**: Jest: `__tests__/App.test.tsx` › keeps the group view and returns to it from a group page, keeps the cadence filter and sort after returning from a page. Manual: scroll position

## 8. Sort, filter, views (`display-settings.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| V1 | Each sort option and Completed work in both views; cadence filter works | Jest | Jest |
| V2 | Default view setting is used when Habits opens | Jest | Jest |

Tests:
- **V1**: Jest: `sortFilter.test.ts`; `HabitsScreen.test.tsx` › applies Recent from the sheet, applies A–Z ignoring case, applies Streak, highest first and ties oldest first, applies a sort to the group cards in group view, shows only completed groups in group view, cadence filter tests
- **V2**: Jest: `HabitsScreen.test.tsx` › should open in the saved default view

## 9. Colours and themes (`banner-colours.md`, `display-settings.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| C1 | Each completion colour on border, card tint, streak, check, bar, icons; frozen and not-complete unchanged | Jest + Manual look | Jest + Manual: 3 Dec 2026 |
| C2 | Light, dark, system themes; switching the phone theme with the app open; status and nav bar icons readable | Manual | Jest + Manual: 3 Dec 2026 |
| C3 | Week start changes detail-page calendars and Edit past days | Jest | Jest |

Tests:
- **C1**: Jest: `colorRules.test.ts` › should use the colour for every complete element of a banner, should leave not complete and frozen unchanged. Manual: look
- **C2**: Partly: Jest `SettingsProvider.test.tsx` › should follow the phone when set to System. Manual: switching with the app open, bar icons
- **C3**: Jest: `sections.test.tsx` › should title the month and order the weekday letters by the week start; `history.test.ts` › should follow the week start; `EditPastDaysSheet.test.tsx` › should order the weekdays by the week start

## 10. Backup and restore (`google-drive-backup.md`)

Jest rows use a fake `BackupStore` or a fake Drive `fetch`. Manual rows need a Play-installed build (Play App Signing key) and a real Google account.

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| B1 | Sign in, cancel at each step (account picker, Drive permission): nothing breaks, stays signed out | Jest + Manual | Jest + Manual: 3 Dec 2026 |
| B2 | "Back up now" updates the last backup time | Jest + Manual | Jest + Manual: 3 Dec 2026 |
| B3 | Automatic backup at 7+ days (not at 6) | Jest (fake clock) | Jest |
| B4 | Repeated app switches during the first backup plus "Back up now" leave one backup file (R1) | Jest + Manual check of Drive files | Jest + Manual: 3 Dec 2026 |
| B5 | Corrupt current backup file falls back to `.prev` and doesn't block backups (R2) | Jest (fake Drive) | Jest |
| B6 | Upload fails when only `.prev` exists: a backup is still in Drive (R3) | Jest (fake Drive) | Jest |
| B7 | New phone, or uninstall → reinstall → sign in: all habits, groups, logs, streaks, freezes, colours back; "Added n habits and n groups" correct | Jest (merge) + Manual | Jest + Manual: 3 Dec 2026 |
| B8 | Merge: habit created before sign-in kept alongside the backup; phone wins | Jest | Jest |
| B9 | Deleted habit doesn't come back from an older backup on another phone | Jest | Jest |
| B10 | Airplane mode + "Back up now": clear error; next open retries | Jest + Manual | Jest + Manual: 3 Dec 2026 |
| B11 | Access removed in Google Account → "Sign in again" message | Jest + Manual | Jest + Manual: 3 Dec 2026 |
| B12 | Sign out keeps the phone's data | Jest | Jest |
| B13 | "Delete backup and sign out": backup gone (Drive → Manage apps shows no hidden app data); phone data kept | Jest + Manual (Drive check) | Jest + Manual: 3 Dec 2026 |

Tests:
- **B1**: Jest: `googleAccount.test.ts` › should return null when the user cancels the account picker, should sign out and return null when the user declines Drive access; `account.test.ts` › should return null and stay signed out when cancelled. Manual
- **B2**: Jest: `AccountSection.test.tsx` › should back up when Back up now is pressed; `backupService.test.ts` › should record the backup time and clear an old error. Manual
- **B3**: Jest: `backupService.test.ts` › should back up when the last backup was 7 days ago, should not back up when the last backup was 6 days ago
- **B4**: Jest: `backupService.test.ts` › should run one backup and give both callers its result; `driveBackupStore.test.ts` › should keep the newest current as previous and remove the extra copies. Manual: Drive files
- **B5**: Jest: `driveBackupStore.test.ts` › should fall back to the previous backup when the current one is broken, should read as no backup when every file is broken
- **B6**: Jest: `driveBackupStore.test.ts` › should still have the previous backup when that upload fails
- **B7**: Jest: `mergeBackup.test.ts` › should bring a backup-only item's full log, should count the habits and groups added from the backup; `backupService.test.ts` › should merge the backup and count what was added. Manual
- **B8**: Jest: `mergeBackup.test.ts` › should keep an item that is only on the phone, should keep the phone's fields for an item in both
- **B9**: Jest: `mergeBackup.test.ts` › should not add a backup item deleted on the phone, should remove a phone item deleted in the backup
- **B10**: Jest: `driveBackupStore.test.ts` › should report no network as offline; `AccountSection.test.tsx` › should show the last backup error in place of the date; `backupService.test.ts` › should not record a backup time when the upload fails. Manual
- **B11**: Jest: `driveBackupStore.test.ts` › should report revoked access when the new token is rejected too; `backupService.test.ts` › should explain revoked access. Manual
- **B12**: Jest: `account.test.ts` › should forget the account and keep the phone data
- **B13**: Jest: `account.test.ts` › should delete both files, revoke access and sign out, should keep the phone data. Manual: Drive check

## 11. Support the developer (`support-the-developer.md`)

Manual rows need the internal track and a license tester account.

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| $1 | All 4 amounts show Play's prices; each can be bought | Jest + Manual | Jest + Manual |
| $2 | The same amount can be bought again (consumed) | Jest + Manual | Jest + Manual |
| $3 | Cancel the purchase sheet: no extra message | Jest + Manual | Jest + Manual |
| $4 | Pending (slow test card): "Payment pending", consumed when it completes | Jest + Manual | Jest + Manual |
| $5 | Kill the app mid-purchase, reopen: consumed at start-up | Jest + Manual | Jest + Manual |
| $6 | Billing unavailable or offline: "not available" text | Jest | Jest |

Tests:
- **$1**: Jest: `playBillingClient.test.ts` › should load products with Play prices; `SupportScreen.test.tsx` › should show why support helps and the four amounts in order. Manual
- **$2**: Jest: `SupportScreen.test.tsx` › should buy, consume and say thank you, and allow buying again. Manual
- **$3**: Jest: `SupportScreen.test.tsx` › should show nothing more when the purchase is cancelled. Manual
- **$4**: Jest: `SupportScreen.test.tsx` › should show Payment pending for a pending purchase; `support.test.ts` › should report a pending purchase without consuming it, should consume a completed purchase and thank the user. Manual
- **$5**: Jest: `support.test.ts` › should consume completed purchases left from last time. Manual
- **$6**: Jest: `SupportScreen.test.tsx` › should say support is unavailable when Play billing is not, should say support is unavailable when Play takes too long

## 12. Accessibility (`accessibility-fixes.md`)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| A1 | TalkBack reads each habit with name, state, streak, hours; group cards with type and state; decorative icons skipped | Jest (labels, roles) + Manual listen | Jest + Manual: 3 Dec 2026 |
| A2 | Largest font size + largest display size: no clipping on banners, forms, sheets, bottom menu, detail page | Manual look | Manual: 3 Dec 2026 |
| A3 | Remove animations on: motion reduced | Jest | Jest |

Tests:
- **A1**: Jest: `a11yLabels.test.ts`; `HabitListRow.test.tsx` › should hide the name, group and streak text from TalkBack; `GroupCard.test.tsx` › should label the header with name, type, completion and streak. Manual: listen
- **A3**: Jest: `StarBurst.test.tsx` › should not play with the phone's Remove animations setting on

## 13. Android behaviour

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| N1 | Gesture and 3-button navigation: bottom menu clears both; FAB doesn't overlap | Manual look | Manual: 3 Dec 2026 |
| N2 | Back on every screen, sheet, modal, form; Back on another tab → Habits; Back on Habits leaves | Manual | Manual: 3 Dec 2026 |
| N3 | Rotation and split-screen (orientation stays unlocked, decision 4) | Manual | Manual: 3 Dec 2026 |
| N4 | "Don't keep activities": leave and return, no crash, open forms handled | Manual | Manual: 3 Dec 2026 (after the `MainActivity.kt` fix) |
| N5 | Battery saver and low storage: saves work or a save error shows | Manual | Manual: 3 Dec 2026 |

Tests:
- **N1**: Jest checks the inset maths: `BottomMenu.test.tsx` › pads the bottom by the bottom inset
- **N2**: Jest: `__tests__/App.test.tsx` › returns to Habits on Android back

## 14. Performance (R5)

| ID | Check | Can automate with | Covered |
|---|---|---|---|
| X1 | ~30 habits with a few years of history: scroll, mark, switch views, no lag after taps | Jest (time budget for `ratingOf` + `getCadenceStatus`) + Manual feel | Jest + Manual: 3 Dec 2026 |
| X2 | Cold start time with the same data | Manual | Manual: 3 Dec 2026 |

Tests:
- **X1**: Jest: `rating.test.ts` › should rate 30 daily habits with 3 years of history quickly; `keepUnchanged.test.ts`. Manual: feel

## 15. Play Store (`play-store-release-checklist.md`)

One-off steps, all manual. Track as done / not done. None done as of 2 Dec 2026.

| ID | Step | Done |
|---|---|---|
| L1 | Play Console personal account: US$25, ID, card in your name, email, phone, device verification | No |
| L2 | Payments profile as merchant (bank, tax); legal name and address show on the listing | No |
| L3 | Privacy policy page published | No |
| L4 | Account deletion page published (in-app path and no-app path) | No |
| L5 | Both URLs set in `src/config/links.ts` (currently `null`) | No |
| L6 | OAuth consent screen: branding, support email, privacy URL, `drive.appdata`, **In production** | No |
| L7 | Android OAuth clients: debug, upload and Play App Signing SHA-1s | No |
| L8 | Upload keystore created, backed up in two places, `VINAYA_UPLOAD_*` set | No |
| L9 | `com.vinaya` free on Play before first upload | No |
| L10 | App label "Vinaya" (decision 3, done in the code); `versionCode` / `versionName` | No |
| L11 | Launcher icon is your own or licensed | No |
| L12 | `bundleRelease`; Play App Signing enrolled on first upload | No |
| L13 | Merged release manifest: Play Billing Library 8+, only INTERNET and BILLING (plus library additions) | No |
| L14 | App created: name, language, App, Free | No |
| L15 | Store listing: short and full description, 512×512 icon, 1024×500 feature graphic, 2–8 screenshots, category | No |
| L16 | In-app products `support_49/99/199/399`, consumable, INR, active; license testers added | No |
| L17 | App content: privacy URL, ads (none), app access (sign-in optional), content rating, target audience (not children) | No |
| L18 | Data safety form (sign-in email/name, data in user's Drive, Play purchases, deletion) | No |
| L19 | Data deletion URL | No |
| L20 | Health apps declaration (likely "no health features"; owner's call) | No |
| L21 | Financial features declaration: none | No |
| L22 | Internal track: install from Play; sign-in, backup/restore, test purchases on the Play-signed build | No |
| L23 | Closed track: 15–20 testers so 12+ stay opted in for 14 continuous days and use the app | No |
| L24 | Apply for production access | No |
| L25 | Staged rollout 20% → 100% | No |
| L26 | Watch Android vitals and reviews in week one (no crash reporting in the app) | No |

## Review issues (v2 review, 27 Nov 2026)

All ten confirmed in the code on 2 Dec 2026.

| ID | Issue | Where | Severity | Plan |
|---|---|---|---|---|
| R1 | Backups can run at once (auto backup on every foreground, no single-flight) and leave duplicate `vinaya-backup.json` files; `list()` may read the older one | `useAutoBackup.ts`, `backupService.ts`, `driveBackupStore.ts` | Medium | Done: backup safety PR |
| R2 | A corrupt current backup file blocks every backup and restore; no fallback to `.prev` | `driveBackupStore.ts` `read()` | Medium | Done: backup safety PR |
| R3 | `write()` deletes `.prev` before uploading; if only `.prev` existed and the upload fails, Drive has no backup | `driveBackupStore.ts` `write()` | Medium | Done: backup safety PR |
| R4 | All habits in one AsyncStorage value; Android can't read a value over ~2 MB (about 30 daily habits × 3 years); then "Couldn't load" with no way out | `habitStorage.ts` | Medium (long-term) | After release 1 (decision 2) |
| R5 | `ratingOf` + `getCadenceStatus` recomputed over full history for every banner on every render (87 ms for 30 habits × 3 years in Node) | `HabitListRow.tsx`, `GroupCard.tsx`, `useHabitVisual.ts` | Medium | Done: performance PR (note below) |
| R6 | Three `HabitsScreen.test.tsx` tests fail on a 2-CPU machine at the default 1 s `waitFor`; pass at 5 s | `HabitsScreen.test.tsx` | Low | Done: `asyncUtilTimeout` 5 s in `jest.setup.js` |
| R7 | Release build falls back to the debug key when the upload key isn't set | `android/app/build.gradle` | Low | Done: `bundleRelease` stops without the upload key; `assembleRelease` still builds a debug-signed APK |
| R8 | Fast double tap uses stale state: mark then unmark leaves it marked | `HabitsData.tsx` `toggleHabit` | Low | Done: marking safety PR |
| R9 | Habits and groups saved as two writes; a kill between them leaves the group stale until the next re-check | `habitStorage.ts` | Low | Done: marking safety PR |
| R10 | Launcher label is lowercase "vinaya" | `strings.xml` | Low | Done: "Vinaya" (decision 3) |

R5 note: measured 2 Dec 2026 in Node, 30 habits × 3 years: the rating took 32 ms (mostly `streakRuns`), now 15 ms; status 3 ms. After a save, reload keeps the objects of unchanged habits and groups, so only the changed ones recompute.
