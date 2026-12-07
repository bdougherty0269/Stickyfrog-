# Development instructions

Read `workshop/RECOVERY-LOG.md`, `workshop/projects.json` and the relevant application checkpoint before editing. Preserve manual rewards, private account/member data, owner controls and the press-kit publication hold.

- Use a separate branch for each task; do not replace current main with an older checkout.
- Stickyfrog alone uses `stickyfrog-official` and Supabase `jwatfevnzgxovkxdeyvk`. Never reuse these credentials or production targets for RigWatch or Frantic Frog.
- Run local development with workshop offline preview or demo Firebase emulators. Serving the production HTML with an unrestricted local server can contact production.
- Run `python3 workshop/tools/workshop.py doctor stickyfrog`, the workshop safety checks, HTML syntax checks and all applicable existing tests. Do not run scripts named `live-*` as ordinary CI tests; inspect their effects first.
- Never run historical repair/publish workflows as a general deployment procedure. Require current production baseline, exact tested candidate, matching hash and concurrency control for backend publication.
- Use short-lived GitHub OIDC for Firebase. Never commit generated credentials, tokens, private account records, database exports or original unpublished family artwork. Public Firebase configuration/publishable keys are not administrator credentials.
- No new expenses, larger runners, paid backup/export plans, database branches, or billing changes without the user's approval. Do not expand IAM permissions to get past a diagnostic failure.
- Append verified milestones, commit/run IDs, test results and remaining gaps to the recovery log. Separate source restoration from backend data recovery. A saved script is not a passed test.

Stickyfrog main is protected by active ruleset 28928619. Every change, including documentation/checkpoints, must use a task branch, passing required checks and a PR. The connection cannot bypass the rule. Do not request a bypass, weaken the policy, or directly update main to avoid it.
