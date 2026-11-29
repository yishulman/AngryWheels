# AngryWheels: גלגלי הבירה

A slingshot-physics promo game for **אופני הבירה / Habira Bike**, Bar Ilan 39, Jerusalem (https://www.habirabike.co.il/).
Characters, art, sounds, levels and code are all original.

| Folder | What's in it |
|---|---|
| [`habira-rush/`](habira-rush/) | The game: HTML5 + Matter.js, Hebrew right-to-left UI. Brand and promo settings are in `js/config.js` |
| [`habira-app/`](habira-app/) | Android wrapper (Capacitor) that turns the game into an APK |
| [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) | Builds the APK on GitHub |
| [`ANALYSIS.md`](ANALYSIS.md) | Notes from a static analysis of how the genre is built |

## Play
Serve `habira-rush/` with any static web server, for example `python3 -m http.server`, or turn on GitHub Pages.

## Get the APK
Go to **Actions → Build Android APK → Run workflow**. When the run finishes, download the `habira-rush-apk` artifact.
