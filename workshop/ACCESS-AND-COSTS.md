# Access, isolation and cost boundaries

## Verified permissions

| Surface | Verified ability | Limitation |
| --- | --- | --- |
| GitHub connector | Read all three repos including private Frantic Frog, create branches/commits/PRs, merge expected heads after checks, read CI/logs and public ruleset details | No discovered repository-creation or settings/protection write tool; account admin is broader than connector administration |
| Local Git / gh | Clone/fetch public source; Git bundle/restore | Push requires a credential; `gh` has no signed-in host. Do not copy tokens into the terminal |
| GitHub-to-Firebase OIDC | Fresh successful exchange and current rules read; permission query returns releases.get/update and rulesets.get/create | Tested database get/list/create/update/delete and Auth user get/create/update/delete permissions were not granted; provider inspection and billing metadata return 403 |
| Supabase connector | Read healthy project, free organization plan, function source/versions, migrations and advisor coverage | Mutation tools are exposed, but no production mutation was used as a permission probe. Full data/media restore not verified |
| Owner settings access | Brian created the private Frantic Frog repository and activated both public-app main rulesets; privacy/policies independently read back | Shared-browser touch handoff failed. The owner's session is separate; new repository creation still requires owner action |
| Saved documents | Existing Frantic Frog originals retrieved; named checkpoint/report files can be persisted | Frantic Frog now has private Git history; original saved files do not establish recovery of later browser-local changes |
| Sites | List returned no owned/editable sites | Does not establish hosting for these apps |
| Local test tools | Git, Python, Node, Java 21, jsdom, Firebase emulators; all new local tests executed | Logical isolation on one execution host, not separate virtual machines. CI pins Node 22 |

The Firebase permission query tested a specific permission list; it is not an exhaustive IAM audit. Read-only audit run: https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47798019448 . The exact release/source hash is in `evidence/firebase-audit.json`. No IAM grants were broadened.

## Project separation

- Separate repositories, task branches and registered backend targets keep code changes scoped. RigWatch and Frantic Frog have no configured production backend in audited source.
- Separate loopback ports 4311/4312/4313 create separate local browser origins. Preview CSP blocks external services; credential-free tests use mocks or `demo-` Firebase projects on distinct ports.
- Production Stickyfrog and RigWatch are both under `https://bdougherty0269.github.io`, in separate URL paths. They **share a browser origin**. Path separation alone is not a security boundary for browser storage. RigWatch uses `rigwatch`, `rw-offline-fuel` and `rw-federal-parking`; no direct localStorage use was found in Stickyfrog's index, though Firebase SDK persistence is separate library behavior. Neither audited index registers a service worker. Do not claim the production sites are fully sandboxed from each other.
- Future independent production hosting and backend identity for Frantic Frog require separate setup. Frantic Frog now has a verified private repository with unchanged original snapshots. Keep its artwork there; never move it into the public repos.

## Cost policy and remaining setup

No paid plans, new cloud projects, larger runners, hosted database branches, subscription products, managed backups or billing upgrades were enabled. New CI uses standard runners in existing public repositories and adds no cache or artifact storage. Existing artifact retention is finite and is not a permanent recovery plan.

Supabase's organization reports free. Firebase billing visibility is denied, so its current billing status is unknown; do not infer Spark/no-billing from successful rules access. A future export, new service or project needs a verified no-cost route before proceeding.

Both public-app main branches are protected: Stickyfrog ruleset 28928619 requires its two named GitHub Actions checks; RigWatch ruleset 28930072 requires RigWatch workshop. Both require PRs and up-to-date testing while disallowing bypass, deletion and force pushes. Normal protected checkpoint PRs verify the permitted merge path. Frantic Frog's separate private repository is created, connected and verified after its workshop PR merged. Its rulesets endpoint returns 403 with an upgrade requirement, and main remains unprotected. Private hosted usage/spending controls are unknown, so no active workflow is installed. Local checks and PRs are procedural; do not claim server-enforced gating or move private artwork into a public workflow. Full private Firestore/Auth/Supabase/media backups need separate credentials, no-cost/quota review and a restore drill. No new privilege is granted by documenting these steps.
