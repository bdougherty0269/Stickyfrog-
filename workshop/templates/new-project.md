# New project setup

1. Preserve original source and record SHA256 before import. Choose a separate repository and default private for unpublished family artwork. Creating a repository does not grant the existing connector access automatically.
2. Copy the workshop tools and add a unique registry entry with separate preview/emulator ports and a `demo-` project. Set production services to null until independently provisioned and verified.
3. Add deny-all Firestore rules, project-specific tests, a lockfile and .gitignore. Never copy Stickyfrog production IDs/credentials as a working backend.
4. Use local tests first. Enable cloud CI only after verifying its cost policy; public repositories expose all their source and assets. Standard public runners are free, while private usage has quotas and possible charges.
5. If a backend is needed later, provision a separate no-billing Firebase project with its own credentials and rules. Do not create a Supabase branch/project without checking cost and project limits.
6. Establish the initial clean baseline, a verified source restore drill, a private data-backup plan and a recovery entry before product development.

Frantic Frog currently has saved offline prototypes and no connected repository/backend. Its original art should not be imported into the public Stickyfrog or RigWatch repository. The workshop tooling can inspect/preview its saved HTML directly with `--root /path/to/prototypes`.
