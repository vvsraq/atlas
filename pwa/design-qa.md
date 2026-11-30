# Atlas v3 visual review

The approved black-and-lavender boards were compared with app-only Chromium screenshots at 390 × 844 CSS px. The generated panels were cropped and normalized to the same viewport. Smaller 375 px dark and larger 430 px light screenshots checked the shared layouts. All screenshots use the Demo journal with synthetic records. Screenshot boards depict the same viewport before and after. The predecessor includes the 2.6 features proposed in PR #20.

| Screen | Evidence and result |
| --- | --- |
| Home and Progress | The fixed five-tab bar, large values, selected dates, steps ring and coverage layout are visible. The chart and counts use finished journal entries. Home retains planned-day labels. |
| Nutrition, food search and Hydration | Moved the detailed energy breakdown below the diary so Meals starts in the first viewport. Camera placeholders fit the original thumbnail slots. Hydration's quick-add and log use the existing sheet entry points. |
| Workouts and Exercise Library | The logger keeps the existing resumable editor, with lavender selection and completion affordances. The two muscle figures remain legible in thumbnails. The exercise detail pairs the figures at equal scale, keeps instructions readable and pins its main action above the tabs. |
| Alfred | The comparison covers the header mark, real local context cards, quick replies and composer. The app draws the composer, while iOS owns the keyboard. |
| Onboarding, Settings and Profile | The mode choices sit above optional setup preferences. Existing settings and profile controls stay available. Ridgeline and the system type stack are consistent with the tab screens. |

The recheck used fresh captures after increasing the tab bar to its intended 64 px, giving Steps a larger panel, moving Meals above the detailed nutrition breakdown, and stacking the logger's optional field help below the inputs. Typography, spacing, color, imagery and copy were compared. The app keeps scrollable grouped meal sections, open exercise instructions, and existing modal entry points, which explains the remaining layout differences from the mockups. Chart shapes and values vary with the data.

Evidence: [before](docs/v3/before.webp), [after](docs/v3/after.webp), [exercise and logging](docs/v3/detail-and-logging.webp), and [search, hydration and onboarding](docs/v3/search-hydration-onboarding.webp).

The shared browser preview relay blocked the preview URL. The screenshots and comparisons above came from a separately launched Chromium connected to the local production build. The screenshot capture found no browser console errors. Physical iPhone camera, media picker and keyboard behavior are still to be checked.

final result: passed
