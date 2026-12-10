# Stickyfrog temporary hold — December 10, 2026

Brian authorized a reversible hold until further notice. Stickyfrog is reorganizing, not disbanding. Scope is the Stickyfrog fan app and only the Printify T-shirt with Josh’s face. Brian clarified that the rest of the merchandise store must remain available; do not suspend the entire store. Do not pause Music Studio, JamBridge, RigWatch, Frantic Frog or any other project. Do not resume Stickyfrog without further authorization.

Original source and artwork remain at baseline `e5e34738e9029319544353c3641969e62df0d79a` in Git history and the existing files. No account, membership, order, database row, storage object, artwork or merchandise design is removed. Owner UID remains `2V2DxbSincUBocSmgZHndQIHXd82` with its existing owner membership. No new privilege, credential or paid service is requested.

## Controls and verification

- App hold: public routes/navigation and registrations closed; existing owner sign-in remains. Non-owner sign-ins do not register directory records or subscribe to content.
- Five Supabase functions: server wrapper checks the existing Firebase signature/UID/membership owner verifier before business logic. Non-owner requests return 503 / `on_hold:true`; live requests verified this for all five. Original core handlers unchanged. Versions booking/press/live/drop 2; Frogography 4.
- Additive restrictive policies `stickyfrog_temporary_hold` on photo metadata and the existing private `frogography` bucket. Original policies/rows/files remain; service-role owner handlers retain access.
- Firebase workflow: compares exact current release against retained baseline, tests exact candidate in isolated emulator, checks concurrency and publishes only tested owner-restricted rules. Original owner validation and default denial remain.
- Signup: attempts only `client.permissions.disabledUserSignup=true` on existing Firebase Auth config. Does not enable Identity Platform, change sign-in providers, modify accounts or expand IAM. If denied, records a provider-level registration blocker. UI closure alone does not prove provider-level suspension.
- Local verification: 66 application/parser/hold tests; 4 Workshop safety checks; exact hold-rule emulator tests for public/fan denial, retained records and owner access. Remote CI, Pages, Firebase receipts and authenticated owner acceptance are separate checks.
- Printify is awaiting authenticated owner access. Unpublish or hide only the T-shirt with Josh’s face; preserve its design and all existing orders. Leave all other products and store settings unchanged. No Printify change or suspension of this product is verified yet.

## Reopen only with further authorization

1. Capture current settings and compare hold receipts, preserving intervening changes.
2. Restore app and function entrypoints through a protected PR using the baseline as comparison, without resetting main. Redeploy verified original function files with the previous `verify_jwt:false` setting.
3. Remove only the two added policies named `stickyfrog_temporary_hold` from `public.frogography_photos` and `storage.objects`. Keep all original policies, rows and bucket settings.
4. Restore the previous Firestore ruleset named in `HOLD_FIREBASE_RECEIPT` after comparing the active release. Restore the previous signup flag only if that receipt confirms it changed. Keep all user records.
5. Remove the hold workflow trigger through the reviewed PR before future baseline work. Do not run historical repair workflows.
6. Restore only the Josh-face T-shirt visibility if changed during this hold, based on its retained pre-hold settings; keep orders and designs. Do not change any other merchandise.

## Live verification — December 10, 2026

PR #14 merged as `ff09868801af3ac3bed03b45f1faf6a1eacb5f58`. Pages run `48641770770` and Firestore hold run `48641774896` succeeded. Live app bytes match tested source. Browser displays the reorganization notice and retained owner login. Anonymous Firestore requests return 403; all five guarded endpoints return 503/on_hold:true. Exact-rule emulator confirms owner access and record preservation; authenticated live owner acceptance remains untested.

Original ruleset: `projects/stickyfrog-official/rulesets/bf6c0343-a5b0-4e41-a23c-4f96470bc147`. Active hold ruleset: `projects/stickyfrog-official/rulesets/9f48cf9b-f7b8-4267-afb8-085fc51d1af3`. Provider-level signup pause is **incomplete**: current credential received 403 reading Auth configuration; no signup setting change is confirmed. The app registration UI is closed and non-owner database/service access is denied.

Printify remains **incomplete**: Google sign-in was not completed. The Joshua Official Lead Singer T-Shirt, public product `35243703`, still displays Add to cart. No store setting, product visibility, order or design was changed. Only this shirt should be hidden after authorized owner access is available; leave all other merchandise available.

Detailed recovery receipt: `evidence/stickyfrog-temporary-hold-20261210.json`. Do not claim either full provider signup suspension or Joshua-shirt suspension until separately verified.
