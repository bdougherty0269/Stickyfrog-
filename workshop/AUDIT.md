# Initial development audit baseline — December 7, 2026

This records the starting state before improvements. See CURRENT-STATUS.md and the latest RECOVERY-LOG.md entry for the completed work and remaining blockers. Historical progress notes are not evidence of current access.

| Capability | Stickyfrog | RigWatch | Frantic Frog |
| --- | --- | --- | --- |
| Source | GitHub `bdougherty0269/Stickyfrog-`, main `2ae8527dad8aa79dbc8f2740246b3d1f45b98ea5` | GitHub `bdougherty0269/RigWatch`, main `e8643c6e4dbc9bc13a9781a9cd708144b35c156e` | Saved offline Joint Lab v1.2 and Motion Studio v0.9.4 prototypes retrieved |
| GitHub access | Read and branch creation verified; account reports admin | Read verified; account reports admin | No repository in the accessible inventory |
| Hosting | GitHub Pages; latest inspected run 47770490531 succeeded | GitHub Pages; latest inspected run 46097615821 succeeded | Offline HTML; no connected hosting found |
| Firebase | Source uses `stickyfrog-official`; GitHub OIDC workflows configured | No Firebase initialization in current source | No Firebase references in either retrieved prototype |
| Supabase | `jwatfevnzgxovkxdeyvk`, ACTIVE_HEALTHY; organization plan free | No Supabase backend in current source | No backend in retrieved prototypes |
| Existing automated tests | 62 handler/UI checks passed locally | None found | None found |
| Deployment | Pages publishes main; Firebase rules through separate OIDC workflows; Edge Functions through connected service | Pages publishes main without an application test gate | None connected |
| Branch protection | main unprotected; rulesets empty | main unprotected; rulesets empty | Not applicable |
| Recovery | Long progress log, SQL migrations, temporary Actions backups; no verified full data restore | Git history and saved v0.3.8 ZIP; browser-local state requires a separate export | Original HTML files already saved; no Git history connected |

## Verified services and limits

- GitHub connector supports source commits, branches, pull requests, merging and workflow results/logs. Repository creation, repository settings changes, arbitrary Actions dispatch and secrets/IAM administration are not exposed by the discovered connector. `gh` is installed locally but not signed in. Local Git clone works.
- The Supabase connector supports project inspection, SQL, migrations, logs and Edge Functions. One project is visible. Its five deployed functions are `frogography-auth` v3 and `booking-requests`, `press-kit-requests`, `frog-live`, `frog-drop` v1. Four have source in Git; Frogography source was missing from the initial checkout.
- Production migration timestamps differ from some Git filenames; the deployed Frogography grant migration has no matching initial Git file. Never replay the directory blindly as a verified clean rebuild.
- Firebase access is delegated to GitHub Actions using `stickyfrog-github-deploy@stickyfrog-official.iam.gserviceaccount.com`. Workflow configuration alone does not verify current IAM grants, provider restrictions, or billing. A fresh read-only inspection is required.
- No Sites projects were returned. No paid environments or branches were created.

## Security findings requiring evidence

1. Both main branches lack enforced review/test gates. Use isolated branches and verify checks before merging. Connector account admin is not proof the connector can administer protection.
2. Production-capable Firebase workflows need explicit main/repository guards. The old suggestion publish workflow checks out a historic commit and references a test file absent at current HEAD; treat it as a historical one-off, not the routine publishing path.
3. Supabase advisors completed security, performance and health checks. Two security warnings concern EXECUTE grants on `public.rls_auto_enable()`. Read-only catalog inspection shows it returns `event_trigger` and sets `search_path` to `pg_catalog`; the warning alone does not establish a callable data-exposure endpoint. Four per-row auth checks and overlapping Frogography SELECT policies are performance findings. No policy rewrite is justified by this tooling audit alone.
4. `verify_jwt=false` on Edge Functions is expected for Firebase-token authentication only if each function validates that Firebase token in code. It is not proof that authentication is disabled.
5. Source history and rules snapshots do not back up Firestore records, authentication users, Supabase records, uploaded images or phone localStorage. Full data recovery remains unverified. Managed backup/export features may require billing and are not enabled.

## Cost boundaries

New automated checks use standard runners in the existing public repositories, with no cache or artifact upload added. Public standard runner execution is free; cache/artifact storage has separate billing rules. No subscriptions, larger runners, hosted database branches, managed backup plans or Firebase billing upgrades are enabled.

Primary references checked December 7, 2026:

- https://docs.github.com/en/billing/concepts/product-billing/github-actions
- https://firebase.google.com/docs/emulator-suite/connect_firestore — use `demo-` projects to prevent accidental production use.
- https://github.com/google-github-actions/auth — short-lived OIDC and provider restrictions.
- https://supabase.com/changelog.md — no SDK upgrade is part of this audit.

## Completion standard

Test code locally, then verify the exact remote commit and CI result. Compare live application bytes after a merge. Run a source restore drill. Keep open access, billing and data-backup gaps explicit rather than marking them completed.
