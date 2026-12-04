# Release: Google Play account setup and release checklist.

Status: **pending**, the only release 1 work left (3 Dec 2026). Not code; tick items off as they're done. Rules checked on 16 Nov 2026; re-check Google's pages before each step, they change. Holds the Play steps and the phone checks that need a Play-installed build, moved here from `release-1-test-checklist.md` (S1, $1–$5) on 3 Dec 2026.

## Goal
Vinaya 1.0 live on Google Play from a personal developer account.

## Order
The sections aren't in order; do them in this order:
1. Section 1, and section 4 alongside it (the AAB).
2. Section 5: create the app; check `com.vinaya` is free.
3. Section 6: upload to the internal track.
4. Section 3: add the upload and Play App Signing clients.
5. Section 5: in-app products (need the merchant profile and an uploaded build with BILLING).
6. Section 6: phone checks and test purchases.
7. Section 5: store listing and App content.
8. Section 7, then section 8.

## 1. Developer account (personal)
- [x] Create a Google account dedicated to publishing (recommended), with 2-Step Verification on.
- [x] Sign up at Play Console as **Personal**. US$25 one-time fee by credit/debit card (no prepaid cards). Must be 18+.
- [x] Identity verification: government ID and a card in your legal name. Wrong details forfeit the fee.
- [x] Verify the contact email and phone, and complete Android device verification from the Play Console mobile app if asked.
- [x] Choose the public developer name.
- [x] Payments profile set up as a **merchant** so you can sell the support products: bank account and tax details. Once you sell in-app products from a personal account, your legal name and address are shown on the store listing.
- [ ] Once document verification is done, verify the phone number and complete the account setup.

## 2. Websites you need (free: GitHub Pages works)
Done 3 Dec 2026: published from the public `ckappstudio/vinaya-sites` repo with GitHub Pages, developer name CkAppStudio, contact `ckappstudio26@gmail.com`. Update the pages (and their date) before any release that changes what data the app uses.
- [x] **Privacy policy**: what's stored on the phone, the optional Google sign-in, backup to the user's own Drive (`drive.appdata`), Play purchase handling, no ads, no analytics (update if that changes), contact email.
- [x] **Account deletion page**: in-app path and the no-app path (`google-drive-backup.md`, decision 10).
- [x] **Wire both pages into the app**: `PRIVACY_POLICY_URL` and `ACCOUNT_DELETION_URL` in `src/config/links.ts`, opened from Profile → About.

## 3. Google Cloud (for sign-in and Drive)
- [x] Project created; Drive API enabled.
- [x] OAuth consent screen: app name, support email, home page and privacy policy URL, scope `drive.appdata` (non-sensitive). No logo (a logo needs brand verification). Publishing status set to **In production**.
- [x] Android OAuth clients for the debug key, upload key and Play App Signing key SHA-1s. Debug and upload done. Play App Signing: add it after the first upload from Play Console → App integrity (Order step 4; the sign-in check in section 6 catches it if missed).

## 4. App build (`release-build-config.md`)
- [x] Upload key created and backed up in Drive (Play support can reset it if lost); `VINAYA_UPLOAD_*` set only for the build. Never commit the key or leave it in the repo. Play App Signing enrolled on first upload.
- [ ] `com.vinaya` is free on Play before the first upload.
- [x] App label "Vinaya" (done in the code, 2 Dec 2026).
- [x] Launcher icon is your own or licensed. Redrawn for Vinaya on 4 Dec 2026 (`docs/style-choices/app-icon/app-icon.md`).
- [x] Signed AAB from `bundleRelease`, target SDK 36, Billing Library 8+. Built 4 Dec 2026, signed with the upload key, Billing Library 9.1.0.
- [x] `versionCode` bumped for every upload; `versionName` set. First upload: 1 and 1.0.0.
- [x] Merged release manifest has only the INTERNET and BILLING permissions (plus any that libraries add). Libraries add ACCESS_NETWORK_STATE and the app-private receiver permission.

## 5. App in Play Console
- [ ] Create app: name, default language, App, Free.
- [ ] Store listing: short description (80 chars), full description (4,000 chars), 512×512 icon, 1024×500 feature graphic, at least 2 phone screenshots.
  - Drafts of the text, the feature graphic and the App content answers: `play-store-listing.md`.
- [ ] App content:
  - [ ] Privacy policy URL
  - [ ] Ads: no ads
  - [ ] App access: works without sign-in (say so; give instructions if reviewers need anything)
  - [ ] Content rating questionnaire (unrated apps aren't allowed)
  - [ ] Target audience: adults (18+ or 13+), not children, to stay out of the Families programme
  - [ ] Data safety: answer for Google sign-in (email/name used for sign-in), backup to the user's Drive, and purchases through Play. Check Google's Data safety guidance on what counts as "collected" when data goes to the user's own Drive and not to your servers.
  - [ ] Data deletion: account deletion URL
  - [ ] Health apps declaration (likely "no health features"; your call)
  - [ ] Financial features declaration: none
- [ ] In-app products `support_49`, `support_99`, `support_199`, `support_399` created as one-time consumables, priced in INR, and active (no other tiers).

## 6. Internal testing (no review, quick)
- [ ] Upload the AAB to the internal track; install on your phone from Play.
- [ ] Check Google sign-in works on the Play-installed build (catches a missing Play App Signing SHA-1).
- [ ] One pass through the main flows on the Play-installed release build (code shrinking on), not only debug (was S1).
- [ ] Add license testers; make test purchases for each tier (was $1–$5):
  - [ ] All 4 amounts show Play's prices; each can be bought and shows the thank-you
  - [ ] The same amount can be bought again
  - [ ] Cancel the purchase sheet: no extra message
  - [ ] Pending (slow test card or UPI): "Payment pending", then completed when it goes through
  - [ ] Kill the app mid-purchase and reopen: the purchase is completed at start-up
- [ ] Back up, uninstall, reinstall, sign in: data comes back.

## 7. Closed testing (required for new personal accounts)
- [ ] Create a closed testing track and an email list or Google Group of testers.
- [ ] At least **12 testers** opted in for **14 continuous days**, and actually using the app. Recruit 15–20 so drop-outs don't reset the clock.
- [ ] Testers: friends, family, colleagues, or free developer tester-swap groups. Each needs a Google account, the opt-in link, and to keep the app installed.
- [ ] Collect feedback; ship fixes to the closed track during the 14 days (updates don't reset the clock as long as testers stay opted in).

## 8. Production
- [ ] Apply for production access: answer the questions about the test, the app and its readiness. A decision usually takes a few days.
- [ ] Production release with a staged rollout (e.g. 20% → 100%).
- [ ] Watch Android vitals (crash and ANR rates) and reviews in the first week (the app has no crash reporting of its own).

## Acceptance criteria
- [ ] Vinaya is live on Google Play, installable by anyone
- [ ] Sign-in, backup, restore and support purchases work in the Play-installed build
