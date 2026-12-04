# Release 1 readiness

Specs for getting Vinaya v2 onto Google Play. Source: the v2 review (16 Nov 2026) and the Testing Observations doc. Same format as `../habits-section/`.

Work them in this order. Within a step, any order.

| Step | Spec | Status |
|---|---|---|
| 1. Data integrity | `storage-write-safety.md` | done |
| | `date-rollover.md` | done |
| 2. Keeping data | `google-drive-backup.md` | done (web deletion page published 3 Dec 2026; Play setup outside the code) |
| 3. Small UI fixes | `accessibility-fixes.md` | done |
| | `usability-fixes.md` | done; the keyboard bug closed on 3 Dec 2026 (didn't reproduce) |
| 4. Release config and cleanup | `release-build-config.md` | done in the code (Play Console steps outside) |
| | `tech-debt-cleanup.md` | done |
| 5. Features | `bottom-tab-navigation.md` | done |
| | `profile-tab.md` | done; About links open the privacy and deletion pages (3 Dec 2026) |
| | `display-settings.md` | done (week start shown since the detail page) |
| | `how-to-use.md` | done |
| | `support-the-developer.md` | done in app (blank amounts fixed: shows "not available" when Play can't find the products); Play Console products and test purchases in `play-store-release-checklist.md` |
| | `hours-habits-in-any-group.md` | done |
| | `banner-colours.md` | done |
| | `habit-group-detail-page.md` | done |
| 6. Ship | `play-store-release-checklist.md` | **pending**: the only release 1 work left (Play steps, and the checks that need a Play-installed build) |
| | `play-store-listing.md` | draft for review (4 Dec 2026): store listing text, feature graphic and App content answers for section 5 of `play-store-release-checklist.md` |
| | `release-1-test-checklist.md` | done (3 Dec 2026): review fixes R1–R3 and R5–R10, the Jest gaps and the phone checks (fixed then: blank Support amounts, crash on return after Android recreates the app). S1, $1–$5 and the Play steps moved to `play-store-release-checklist.md` |
| 7. After release 1 | `habit-group-detail-page.md`, decision 8 (Rating) | done: five goal-based stars on the page (with How to earn), banners and group cards, and a star burst on marking |
| | `release-1-test-checklist.md`, R4 (all habits in one AsyncStorage value, ~2 MB read limit) | not started |

Notes:
- `google-drive-backup.md` depends on `storage-write-safety.md` (write queue) and adds tombstones that delete flows must write.
- `profile-tab.md` depends on `bottom-tab-navigation.md`.
- Wherever a spec says "design decision required", "to be designed" or "TBD", ask the owner; don't invent.
