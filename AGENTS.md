# Atlas.OS

- Build the React, TypeScript, and Vite app in `pwa/`. Read `README.md` and `pwa/REFERENCE.md` for deployment and screen context. Treat the root `ui/`, `core/`, and `server/` as Atlas.OS Classic. Edit Classic only when asked.
- Preserve the phone-first monochrome design in both light and dark themes, hash routes, and offline behavior. Keep components focused and format JSX for easy review.
- Keep Demo and My Journal separate. Preserve the existing journal storage key and format until R1.3 backup and restore passes. Any later format change needs a migration and tests using a prior save.
- R1.3 must prove that a valid backup restores into a fresh browser profile and reproduces the original entries and totals. Test a corrupt backup and cancellation of a valid restore separately. In both cases, reload and verify that the current journal is untouched.
- Keep Alfred on-device and grounded in the active journal. Use synthetic records in tests. Keep secrets out of source and the public bundle. Atlas must never suggest calorie or macro targets.
- Before finishing a change, run `npm run lint && npm run typecheck && npm test && npm run build` in `pwa/` with Node 24. Run the React browser suite once R1.1 is in place. Use a branch for remote changes because pushes to `main` deploy to GitHub Pages.
