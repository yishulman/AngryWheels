# גלגלי הבירה (Habira Rush)

A slingshot-physics promo game for **אופני הבירה / Habira Bike**, Bar Ilan 39, Jerusalem (https://www.habirabike.co.il/).

All characters, art, sounds, levels and code are original. Nothing in this game comes from the Angry Birds APK. The APK was only studied to learn how the genre is built (see `../ANALYSIS.md`).

## Running it
Any static web server works:
```bash
cd habira-rush && python3 -m http.server 8765
# open http://localhost:8765
```
Hosting: upload the folder to any static host (Netlify, Cloudflare Pages, GitHub Pages, or the shop's Wix site as an embed or iframe).

## Editing the promotions: `js/config.js`
| Setting | What it controls |
|---|---|
| `brand.*` | Name, slogan, phone, address, website, Waze link, optional `logoUrl` |
| `promos[]` | Promo cards shown on the level-select, result and "extra wheel" screens. CTA types: `call`, `site`, `waze`, `url` |
| `reward.*` | Coupon unlocked after `starsRequired` stars (default 24 of 36). **The benefit text and code are placeholders. Set the real offer before you publish.** |
| `onEvent` | Analytics hook. Events are also pushed to `window.dataLayer` (GTM) as `habira_*` |

Events tracked: `play`, `level_start`, `launch`, `level_complete`, `level_fail`, `promo_impression`, `promo_click`, `rewarded_promo_start`, `rewarded_promo_complete`, `reward_view`.

## Where the promotions appear
1. **Billboard inside every level** with the shop name, slogan and phone.
2. **Promo cards** on the level-select and result screens. They rotate and each has a call, site or Waze button.
3. **Rewarded promo break**: after losing a level, the player can watch a 4-second shop promo to get an extra wheel.
4. **Unlockable coupon** after collecting stars. The player shows the screen in the store.

## Gameplay
- Drag the wheel back on the bicycle-fork launcher and release it. Dots show the start of the flight path.
- Tap the screen while a wheel is in the air to use its power:
  - **Spoky** (classic): no power.
  - **Turbo**: electric boost. Strong against wood.
  - **Triple**: splits into three. Strong against glass.
  - **Pumpy**: inflates to a huge size. Strong against steel.
- Red **CO₂ cartridges** (tyre-inflator cartridges) burst when hit. They damage and push everything nearby and can set off other cartridges in a chain reaction.
- Defeat every rust gremlin (החלודונים). Each unused wheel adds 10,000 points. You get 1 to 3 stars per level.
- There are 12 levels. Each one unlocks after you finish the one before.
- **Every level can be won with a single wheel.** A headless solver that uses the game's own rules (`js/rules.js`) checks this.

## Code layout
```
index.html            screens and HUD (Hebrew, RTL)
css/style.css         UI styling in the brand colours (#2b5672, #7cbac2, #e03939)
js/config.js          brand and promotion settings (edit this file)
js/world.js           materials, wheels, levels and level builder (also runs headless in Node)
js/rules.js           damage, explosions, abilities and launching, shared with the headless solver
js/render.js          all art, drawn in code
js/audio.js           WebAudio sound effects, no audio files
js/game.js            game loop, input, damage rules, scoring, screens and promos
vendor/matter.min.js  Matter.js 0.19 physics (MIT)
```

## Making an Android APK
Wrap the folder with Capacitor:
```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init "גלגלי הבירה" il.co.habirabike.game --web-dir habira-rush
npx cap add android && npx cap open android   # build or sign in Android Studio
```
