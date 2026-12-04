# Play Store listing and App content answers

Status: **draft for review** (4 Dec 2026). Text and answers to paste into Play Console for `play-store-release-checklist.md` section 5. Everything here must match the privacy policy (`ckappstudio/vinaya-sites`, `privacy.html`); change both together.

## 1. Store listing

### App details
- **App name** (30 chars max): `Vinaya`
- **Default language:** English (United States) – en-US
- **App or game:** App
- **Free or paid:** Free
- **Category:** Productivity
- **Contact email:** `ckappstudio26@gmail.com`
- **Website:** `https://ckappstudio.github.io/vinaya-sites/`
- **Privacy policy:** `https://ckappstudio.github.io/vinaya-sites/privacy.html`

### Short description (80 chars max, this is 76)
```
Track habits and habit groups with streaks, stars and gentle streak freezes.
```

### Full description (4,000 chars max, this is about 1,600)
```
Vinaya is a simple, calm habit tracker. Add the habits you want to build, mark them as you go, and watch your streaks grow.

HABITS YOUR WAY
• Daily, weekly, monthly or yearly habits, each with its own target
• Checkmark habits, or Hours habits that log time towards a daily target
• Streak freezes: allow a skip every few streaks so one missed day doesn't undo your progress

HABIT GROUPS
Put related habits together, like a morning routine, and track the group as one:
• All: every habit in the group must be done
• Any: any one habit completes the group
• Required: only the habits you mark as required must be done
• Hours: total hours across the group meet a target

SEE YOUR PROGRESS
• Five rating stars on every habit and group, with tips on how to earn them
• Streaks, best streak, completion rate and trend
• A heatmap and history for each habit and group
• Edit past days if you forgot to mark something

MADE FOR YOU
• List view or Group view
• Dark or light theme, and a week that starts on Monday or Sunday
• A short walkthrough and help topics in Profile → How to use

PRIVATE BY DESIGN
• Your habits stay on your phone. No ads, no analytics, no tracking.
• Signing in with Google is optional. It's used only to back up your data to a hidden app folder in your own Google Drive, about once a week or whenever you tap Back up now.
• Delete your backup at any time from Profile.

SUPPORT THE DEVELOPER
Vinaya is free, with every feature included. If you find it useful, you can leave an optional tip from Profile → Support the developer.

Journal and Level-Up are coming in a later version.
```

### Graphics
- **App icon** (512×512, 32-bit PNG): `android/app/src/main/res/playstore-icon.png`
- **Feature graphic** (1024×500): `play-store-listing/feature-graphic.png`, source `feature-graphic.svg` (the icon's leaf and colours, "Vinaya" in serif italic like the Habits title)
- **Phone screenshots** (2 to 8, owner takes them from a release build with real-looking habits): Habits list view, Group view, a habit's page, Profile

## 2. App content

### Ads
- Does your app contain ads? **No**

### App access
- **All functionality is available without any special access.** Sign-in is optional and uses the reviewer's own Google account; nothing is behind a login we provide.

### Content rating (IARC questionnaire)
- Category: **All other app types** (a productivity app)
- Violence, fear, sexuality, language, controlled substances, crude humour, gambling: **No** to all
- Users can interact or exchange content with each other: **No**
- Shares the user's location with other users: **No**
- Allows users to buy digital goods: **Yes** (the optional support tips)
- Expected rating: Everyone / PEGI 3 / IARC 3+

### Target audience and content
- Target age groups: **13–15, 16–17, 18 and over** (not under 13, matching the privacy policy)
- Could the app unintentionally appeal to children? **No**

### Data safety
Data that leaves the phone goes only to the user's own Google Drive or to Google Play; CkAppStudio has no server. Google's form still counts data the app sends off the phone as "collected", so this answers on the cautious side. Check Google's Data safety help page before submitting.

- Does your app collect or share any of the required user data types? **Yes**
- Is all collected data encrypted in transit? **Yes**
- Do you provide a way for users to request that their data is deleted? **Yes** (deletion page and Profile → Delete data)

| Data type | Collected | Shared | Optional | Purpose |
|---|---|---|---|---|
| Personal info → Name | Yes | No | Yes | Account management |
| Personal info → Email address | Yes | No | Yes | Account management |
| App activity → Other user-generated content (habits, groups, marks, hours) | Yes | No | Yes | App functionality (backup) |
| Device or other IDs (random phone ID in the backup) | Yes | No | Yes | App functionality (backup) |

Not collected:
- **Financial info → Purchase history:** purchases go through Google Play billing; the app only completes them on the phone and keeps no record.
- Location, contacts, photos, files, health, messages, audio, calendar, web history, app performance (no crash reporting), diagnostics.

"Optional" is Yes because all of it only happens if the user signs in to Google.

### Data deletion
- Account deletion URL: `https://ckappstudio.github.io/vinaya-sites/delete-account.html`
- Can users delete some data without deleting their account? **Yes**: deleting the backup in the app, or uninstalling, which removes the habits on the phone.

### Health apps declaration
- **My app does not have any health features.** Vinaya tracks any habit the user names; it has no health, fitness, medical or mental health features. Owner's call: if you'd rather declare it, the closest is "Habit tracking" under health and fitness, if Play lists it.

### Financial features declaration
- **My app doesn't provide any financial features.** The support tips are in-app purchases, not a financial service.

### Government apps, news apps
- Not a government app; not a news app.
