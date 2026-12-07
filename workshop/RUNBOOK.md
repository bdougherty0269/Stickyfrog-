# Working in the workshop

Run from the relevant project checkout with Node 22, Python 3.11+ and Git. Firebase emulation also needs Java 21 and the locked dependencies under `firebase/ci`.

## Daily work

1. Read the latest recovery entry. Fetch current main, confirm a clean checkout, create a task branch. Record its baseline SHA.
2. Run `python3 workshop/tools/workshop.py doctor stickyfrog` (use `rigwatch` or `frantic-frog` for its checkout). Resolve wrong-repository, wrong-backend or privileged-key findings before work.
3. Use `python3 workshop/tools/workshop.py preview stickyfrog` for an offline preview. Stickyfrog uses 127.0.0.1:4311, RigWatch :4312, Frantic Frog :4313. Separate origins keep their browser storage apart. CSP blocks remote services, analytics, workers, frames and form submission. Auth/map/network features intentionally require mocks or emulators and will not work here. Do not use an unrestricted static server for Stickyfrog development.
4. Run `node workshop/tools/check-html.mjs index.html`, `python3 workshop/tools/test-workshop.py`, and application tests. Stickyfrog: `npm ci --prefix tests/dom --ignore-scripts --no-audit --no-fund`, then `node --test tests/*.test.mjs tests/*.test.cjs`. Tests use synthetic identities/mocks; no real rewards or accounts.
5. Open a PR, verify checks for the exact candidate SHA and review changed files. Merge using an expected-head guard. Stickyfrog and RigWatch main are protected: all changes, including documentation/checkpoints, require their named GitHub Actions checks and a PR with up-to-date testing. The connection cannot bypass protection. Frantic Frog uses local checks and procedural PRs; its private rulesets are unavailable under the current plan.
6. Check Pages deployment completion, then `python3 workshop/tools/workshop.py verify-live stickyfrog`. This compares all registered public files, not logged-in functionality. Record human acceptance separately.

## Local Firebase isolation

`python3 workshop/tools/workshop.py profile PROJECT` prints a `demo-` project and unique loopback emulator ports. Ready-made profiles are in `environments/`. Run Firebase CLI from the selected profile directory with `--project demo-PROJECT-workshop --config firebase.json`. These profiles start with deny-all rules and no production credential. They are isolation scaffolds, not a complete app integration. Never set GOOGLE_APPLICATION_CREDENTIALS or ACCESS_TOKEN for ordinary local tests. Synthetic emulator data is disposable.

Existing `firebase/ci/*repair*`, `owner-*` and `account-directory-*` scripts are historical migration/diagnosis tests, not a reusable current security suite. Some require generated files from their original workflow. The routine workshop CI runs all current handler/UI tests without cloud credentials. The recurring credential-free rules suite uses `firebase/baseline/firestore.rules`, captured from the verified live release. Install the lockfile, then run `firebase/ci/node_modules/.bin/firebase emulators:exec --project demo-stickyfrog-workshop --config firebase/workshop.firebase.json --only firestore 'node --test firebase/ci/workshop-rules.test.mjs'`. It checks six privacy/behavior groups. Recapture and compare a current production snapshot before a future rule publication; the saved snapshot alone cannot detect later Console edits.

## Backup and recovery

After committing, run `python3 workshop/tools/workshop.py backup PROJECT --output /absolute/path/to/NEW-backup-directory`. The destination must be outside the checkout and new. It creates a Git bundle and hash receipt, restores into a fresh temporary mirror, runs `git fsck --full` and compares all refs. Dirty working trees are rejected. Copy the bundle and receipt to a private, durable destination you control; scratch and temporary CI logs are not permanent backup destinations.

Recovery: verify the bundle SHA256 against its receipt, run `git clone source.bundle restored-project`, inspect the recorded baseline and run tests before any deployment. Never force-push or replace main to perform a drill. Recovery branches on GitHub protect earlier source but share the same account/provider failure risk.

Use [BACKUP-PLAN.md](BACKUP-PLAN.md) for the coverage matrix, data-export boundaries and restore criteria. Source recovery excludes Firestore data, Firebase Auth users, Supabase rows, uploaded media, service secrets and phone localStorage. Those require separate private backup and restore procedures. Do not publish database exports or artwork to either public repository. Do not activate managed exports/PITR or billing upgrades under the no-cost instruction. RigWatch browser data needs an app-supported export and a tested reimport before clearing phone data; this audit does not add a product feature.

## Diagnosing failure

- Start with commit, project, time, failed action and exact error code. Redact emails, tokens, private text and media links.
- Separate source, CI, hosting, Firebase rules, function authentication, database grants, RLS and client cache. Never infer a permission problem is a cooldown or fix it by opening access.
- Read the exact workflow job logs and the function/security checks. Verify plan/status before provisioning anything. Supabase function `verify_jwt=false` is compatible with explicit Firebase JWT verification in code.
- Do not replay an older successful repair against current production. Capture the live baseline, test the narrow candidate with synthetic data and verify its deployed hash.

## Current access gaps

All three repositories are connected. The owner created private Frantic Frog and activated the two public-app rulesets; settings writes and new repository/project creation are still not exposed through the discovered connector. Private Frantic Frog rulesets return an upgrade requirement; no upgrade is authorized. Firebase project creation and broader IAM administration are unavailable. `gh` has no signed-in CLI credential. Never grant wider rights as a workaround. Full data backup/restore and independent off-provider source storage remain open until an authorized, no-cost route is verified.

## Development dependency security

The original Firebase test dependencies had 1 critical and 11 high npm audit findings. Development-only dependencies were updated to Firebase CLI 15.38.1, Firebase SDK 13.4.0 and rules-unit-testing 6.0.0. Exact overrides pin grpc-js 1.14.7 and tar 8.1.4 to remove remaining high findings. A fresh audit reports 0 critical, 0 high and 14 moderate findings. Six rules regression groups pass with these versions; CI verifies Node 22 compatibility and blocks future high/critical findings. The tar override crosses a major version, so validate the specific CLI command before adding other uses. Production browser SDK imports and app assets were not upgraded.

References: https://firebase.google.com/support/release-notes/cli ; https://firebase.google.com/support/release-notes/js ; https://github.com/grpc/grpc-node/releases ; https://github.com/isaacs/node-tar/releases .
