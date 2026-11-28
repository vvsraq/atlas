# Atlas.OS reference inventory

All six original JPEGs were opened at 590 × 1280. The app uses a roughly 393 × 853 CSS-pixel phone viewport at 1.5×. Coordinates below are original image pixels. QA reserves the OS top and bottom areas outside app content. Real installs use safe-area insets.

| # | Reference and route | Main bounds (y) | Controls and destinations |
|---|---|---|---|
| 1 | Home `#/` | Date strip 232–299; training 318–511; Steps/Calories 529–641; macros 656–761; overview 782–1081 | Week selects date. Training opens Workouts, Start Workout opens editor. Steps/Calories open detail screens. Macros/Nutrition open Nutrition. Overview opens Progress. Sleep/Hydration open editors. |
| 2 | Nutrition `#/nutrition` | Date strip 221–283; intake 301–417; macros 431–525; meals 539–837; overview 851–1069 | Week selects date; intake opens Calories; macro cards and overview open totals; Meals chevron opens meal journal with Log Meal; meal rows open detail/edit/delete. |
| 3 | Steps `#/steps` | Title 149; date 198; 282-pixel ring centered at 294,335; tiles 494–586; chart 607–864; insights 885–1090 | Back opens Home; Goal opens goal editing; Completed opens manual entry; Remaining and insights open explanations. |
| 4 | Calories `#/calories` | Title/date 147–197; hero 216–603; chart 622–898; breakdown 916–1106 | Back opens Home. Date arrows navigate. Chart and BMR information open sheets. Chart shows the selected sample point. |
| 5 | Profile `#/profile` | Title 145; avatar 197–325; stats 340–436; goals 453–743; settings 759–1082 | Avatar camera opens photo picker. Edit Profile/Goals open editors. Settings afford notifications, goals, preferences, sleep, integrations and privacy. Profile replaces Alfred as active final tab in this state. |
| 6 | Alfred `#/alfred` | Heading 129; orb centered at 295,258; shortcuts 425–534; prompts 549–763; chats 778–988; composer 1037–1130 | Shortcuts/prompts fill input. Recent rows open a conversation, View All opens history. Send uses a local summary, plus opens shortcuts, microphone explains availability. |

Shared shell uses the light, lowercase `atlas.os` wordmark, bell and gear buttons, black canvas, dark textured-looking panels with thin borders, white headings, cool gray captions and outlined icons. Most panels span x25–565, wider detail and Alfred panels x21–570. Bottom navigation starts around y1143 with centered icons and captions and an active filled icon. Alfred header sits 13 px higher. Lavender rings and bars use real values and the detailed calorie plot is an area chart. Real Home and Nutrition totals are date-scoped. Demo calorie consumption and demonstration burn are separate, even when their sample numbers coincide. Photo assets are isolated crops from the submitted images. Workouts, Progress, manual editors and sheets have no original reference and inherit the same shell.

Build order: meal journal and local storage, capture-ready reference views, connecting flows, independent review and fixes, then production Pages verification.
