# Backup and recovery plan — December 7, 2026

This plan separates existing source checkpoints from recovery of actual app data. It introduces no export job, billing change, new credential, production read/write or backup service. A written procedure is not a completed backup.

## Current coverage

| Area | Already verified | Required next |
| --- | --- | --- |
| Stickyfrog source | Git checkpoints and full source-only bundle restoration; public main requires PRs and both checks | Independent durable copy and restore from that copy |
| RigWatch source | Git checkpoints and full source-only bundle restoration; public main requires PR and its check | Independent durable copy and restore from that copy |
| Frantic Frog source | Originals/artwork preserved privately; local snapshot restoration passed; private recovery branch | Full remote-history restoration and independent durable copy; keep artwork private |
| Stickyfrog Firestore | Exact deployed rules snapshot and synthetic emulator regressions | Private document/subcollection inventory, authorized export method, quota/cost check and off-production restore |
| Stickyfrog sign-in accounts | Current rule-management connection lacks tested Auth user-data permissions | Owner-controlled account export/recovery path; protect password hashes and hash parameters separately |
| Stickyfrog photo service | Function source/configuration and migration evidence inspected | Supabase database schema/rows/roles/policies plus actual storage files and settings; verify complete private restore |
| RigWatch phone state | Source shows browser-local profile/state, imported fuel and parking data | Complete export/reimport for the actual browser/device; a fuel import alone is not a full backup |
| Frantic Frog user projects | Motion prototype has project save/open handlers in source | Test a saved project with synthetic edits and artwork in the same version; Joint Lab export/reimport is not verified |

Some legacy features may use additional collections/functions. The saved Firestore rules snapshot is not an exhaustive live database inventory. Account restore and content restore must preserve identity references. Do not replay rewards, attendance actions or moderation writes during a drill.

## Boundaries that must be resolved before data export

1. Choose an existing private, durable destination controlled by Brian. Availability, access, capacity and an independent recovery copy are not yet verified. A destination must not be a public repository, CI log/artifact, temporary workspace or a public download link.
2. Verify an owner-controlled export route with enough scope for the intended data. Existing Firebase OIDC can manage rules, but the tested database/Auth user permissions were denied. Do not widen IAM or request administrator tokens to get around that result.
3. Verify current plan, reads/egress/storage usage and spending controls before any production export. A manual script is not automatically free. Firebase billing visibility is unavailable.
4. Keep Auth password hashes/hash parameters and any recovery credentials in protected owner-controlled storage, separately from ordinary source. Never paste them into chat or commit them to any project repository.
5. Identify a restore target that cannot contact production. Start with synthetic data and loopback/demo profiles; do not create a billable cloud project or Supabase branch. Define failure handling before importing real records.

A full private export is blocked until destination, access and no-cost behavior are verified. No data export or new grant was attempted for this plan.

## Provider-specific findings

Firestore's managed export/import requires billing and can incur document-operation and storage charges. It is excluded under the current no-added-cost instruction. This does not prove that every possible owner-run export method is billable; alternatives still require permission, quota and correctness review.

Firebase Auth has a separate account export/import path. Hashes, salts and project hash parameters can be sensitive, and export/import limitations vary by account password algorithm. A list of user emails is not a recoverable sign-in backup. Verify algorithm/identity preservation before claiming passwords or memberships can be recovered.

Supabase's free-plan guidance recommends manual database exports. Database backups do not include Storage object bytes. A usable Frogography recovery set must account for database content/security, photo binaries, function source and separately documented configuration. Do not enable paid daily backups, PITR or a hosted restore branch here.

## Phone-local work

RigWatch writes its profile/state under rigwatch, imported fuel under rw-offline-fuel, and cached parking under rw-federal-parking, with additional map cache behavior. These are source observations, not a complete device-data inventory. Different browsers, devices and installed app containers may have different data. Do not clear browser storage or reinstall before a tested export exists. Adding an app-wide export/reimport feature would be a separate application change.

The saved Frantic Frog motion prototype includes a project JSON save handler with version, story, actors, steps and background, and a corresponding open handler. Those paths have not been round-trip tested in this audit. The Joint Lab and motion studio remain separate experiments. Preserve the original HTML files and the exact program version used with each project; an exported picture/video is not an editable-project backup.

## Verification required for each recovery set

- Record source/format versions, capture time, scope, omissions and file hashes. Compare expected record/media counts without exposing private contents in logs.
- Keep source, sign-in accounts, application records, media and browser-local work distinct. Capture related identities and references consistently.
- Restore into an isolated target; verify representative records, identity links, access denials and media hashes. Do not write into the live app to test recovery.
- Verify a download from the independent durable copy, not only the original local export. Record the actual restore outcome and elapsed time.
- Retain the prior working recovery set until its replacement passes. Keep sensitive exports encrypted with owner-controlled key recovery. No deletion/retention automation is enabled.

Planned checkpoints once a route is established: before production changes, after accepted releases, and after important new content. No periodic backup schedule, recovery-time promise or data-loss target is established yet.

## Next concrete decisions

First establish the private destination and owner-controlled data-export route. Meanwhile, the existing source-only restore command and local synthetic tests remain usable. Do not purchase services or expose private code/data to obtain backup automation.

Primary references checked December 7, 2026:

- https://firebase.google.com/docs/firestore/manage-data/export-import
- https://firebase.google.com/docs/auth/import-export-users-cli
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
