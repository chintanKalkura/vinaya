# App icon

Drawn for Vinaya on 4 Dec 2026, replacing a leaf photo of unknown licence. The source is `leaf.svg` in this folder.

## Look
- A flat peepal leaf with a drip tip, pointing up, stem at the bottom.
- Leaf: deep leaf green `#2E6B30`.
- Background and veins: the app's orange `#f5821f` made lighter and duller, `#E3A36F`.

## Files
- Adaptive icon (Android 8+): `res/drawable/ic_launcher_foreground.xml` (leaf) and `res/drawable/ic_launcher_background.xml` (orange), used by `res/mipmap-anydpi-v26/ic_launcher.xml` and `ic_launcher_round.xml`.
- Older launchers (Android 7): `res/mipmap-*/ic_launcher.png` (rounded square) and `ic_launcher_round.png` (circle), 48 to 192 px.
- Play Store icon: `res/playstore-icon.png`, 512×512, 32-bit PNG.

## Changing it
Edit `leaf.svg`, copy the paths and colours into the two drawables, and re-render the PNGs from it at the sizes above.
