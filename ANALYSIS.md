# Angry Birds Classic 8.0.3: static analysis (Craft Anything)

**Target:** `angry-birds-classic-8-0-3.apk`, sha256 `0d533148…5b75d`, 103 MB
**Method:** static analysis only, in Craft Anything Deep mode. The app was never run. Encrypted game assets were **not** decrypted. Everything below is observed or derived from the manifest, the archive listing and the native-library strings.
**Purpose:** learn how the genre is built, as input for an original promo game (`habira-rush/`). No Rovio art, audio, levels, characters or code were reused.

## 1. Package structure (finding fnd_1: observed)
| Item | Value |
|---|---|
| Package / version | `com.rovio.angrybirds` 8.0.3 (code 22680302), minSdk 16, targetSdk 26 |
| Java layer | 1 DEX with 8,580 classes. Mostly SDKs plus a single exported activity, `com.rovio.fusion.App` |
| Native engine | `libAngryBirdsClassic.so`: 11.2 MB (armeabi-v7a), 14.3 MB (x86). Also `libjs.so` and `libadcolony.so` |
| Content | `assets/data/`: 2,058 `.lua` files (levels 1,082, scripts 810, blocks 18, vehicles 144), 1,015 PNG + 57 PVR images (77 MB), 490 OGG sounds, 43 fonts |
| Level folders | About 23 episode folders, such as `0_Tutorial`, `1_PoachedEggs`, `2_MightyHoax`, `3_DangerAbove` … `22_Dino` |

Evidence: `ev_265ea6d8…` (package), `ev_7ffa2f4c…` (archive listing)

## 2. Engine and physics (fnd_2: derived)
- **Box2D is statically linked** into the native library. The `b2World::Dump` format strings are present (`bd.type = b2BodyType(%d)`, `m_world->CreateBody(&bd)`, `jd.frequencyHz`, `fd.friction`, `fd.restitution`).
- The engine exposes physics to scripts: `setWorldGravity`, `setFriction`, `setRestitution`, `setDensity`, `physicsSpeedFactor`, `applyForcesAtPhysicsStep`, and world↔physics↔screen transforms.
- Gameplay physics hooks are scripts: `gamefeatures/physics/CollisionCallbacks.lua`, `Explosions.lua`, `PhysicsQueries.lua`.

Evidence: `ev_59e3e47b…`, `ev_d27c728e…`

## 3. Game logic, damage and scoring (fnd_3: observed)
- A **Lua 5.1** VM is driven by a C++ `LuaManager`. Levels, birds, blocks and menus are all Lua data or script.
- Damage model: each material has `strength` (hit points) and `defence` (impact absorbed). The values live in `blocks/materials.lua` and `damageFactors.lua` (per-projectile multipliers). There are block categories for birds, hero birds, block bases, ground and reactive items.
- Scoring: `scores` and `scoresToPass` (star thresholds). Scores are checked server-side ("Score didn't match the evidence").

Evidence: `ev_e541147d…`, `ev_97de91b1…`

## 4. Monetisation and promotion (fnd_4: observed)
- **CloudAds placement system** in native code (`addPlacement`, `addNativePlacement`, `addOfferPlacement`, reward results). It is driven from Lua: `subsystems/ads/AdPlacementManager.lua`, `AdPlacement.lua`, `RewardVideoPlacement.lua`.
- **Promo campaigns**: `campaigns/PromoCampaign*.lua`, cross-promo episode screens, the `RovioShelf` cross-promotion shelf, and **special offers** downloaded remotely (`shop_offers.zip`).
- Ad SDKs in the manifest: Facebook Audience Network, Vungle, AdColony, Unity Ads. Also Google Play Billing, Firebase Messaging and HockeyApp.

Evidence: `ev_e2bbab1e…`, `ev_265ea6d8…`

## 5. Open unknowns
- Exact level layouts, material values and star thresholds. All `.lua` assets are **encrypted**: entropy is 7.8 to 7.96 bits per byte and every size is a multiple of 16, which points to a block cipher. Decrypting them was deliberately left out of scope, so the new game uses its own tuning (`unk_929679d8…`).

## 6. How this shaped the original game
| What the APK does | What `habira-rush` does (original) |
|---|---|
| Box2D rigid bodies | Matter.js rigid bodies with 2× substeps per frame |
| Lua data for materials, damage factors and levels | `world.js` data: wood, glass and steel with `hp` and `defence`; per-wheel material multipliers; levels built from code |
| Special birds with tap abilities | Original wheel heroes: Turbo (boost), Triple (split), Pumpy (inflate) |
| Score plus star thresholds | Points for damage and kills, a bonus per unused wheel, and star thresholds computed from each level's contents |
| Ad placements, reward videos, cross-promo, special offers | Shop billboard, rotating promo cards, a rewarded *shop promo* for an extra wheel, and an unlockable in-store coupon |
