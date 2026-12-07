# Digital Workshop — December 7, 2026

The first workshop foundation is implemented and verified. This is the current handoff; the initial audit describes the starting state.

| Priority | Implemented and verified | Still open |
| --- | --- | --- |
| Independent development | Project registry, repository/backend checks, distinct loopback preview origins, external-service blocking, unique demo emulator profiles | Logical isolation on one host; live Pages apps share a browser origin. Frantic Frog remains private and has no deployed backend |
| GitHub/Firebase integration | All three repositories accept commits/PRs; Frantic Frog is verified private; live Firebase OIDC/rules audit succeeded with four tested rules permissions | Frantic Frog private rulesets require an upgrade; Firebase provider/billing metadata denied |
| Automated testing | Public main branches require named CI checks and PRs; Frantic Frog source/tool checks passed locally; 62 Stickyfrog application checks, 3 RigWatch UI tests, 4 toolkit safety/restore tests, syntax parser test; six Firebase rules regression groups | Frantic Frog has no enforced branch rule or hosted CI; private usage/spending controls are unknown |
| Deployment | Existing Pages deployment verified for both; tooling changes merged after exact-SHA checks; legacy Firebase repairs made manual-only and main-scoped | No new unattended backend deployment. Review/test current rule baseline before publishing |
| Diagnostics | Project doctor, known privileged-key pattern checks, actual workflow logs/results, read-only Firebase audit, function-source comparison, dependency audit gate | Pattern scan is not a complete security/history audit; 14 moderate development dependency advisories remain |
| Recovery | Full Git source restore drills passed for both public repositories; Frantic Frog local source snapshot restore passed; recovery branches and scoped receipts committed | Full database/Auth/media/phone-data recovery and independent durable source archive not established |
| Reuse and continuity | Versioned toolkit, runbook, change/incident/new-project templates, AGENTS.md and append-only recovery logs | Private hosted CI/protection and full data recovery remain separate access/cost boundaries |

## Verified milestones

- Stickyfrog foundation PR [#6](https://github.com/bdougherty0269/Stickyfrog-/pull/6) and rules/dependency PR [#7](https://github.com/bdougherty0269/Stickyfrog-/pull/7) are merged. Latest substantive merge: `c7cf351b4538edf77f3f67688906f221e5fc2a82`.
- Its main [application/tool checks](https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47799413633), [Firebase emulator/dependency checks](https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47799413790), and [Pages deployment](https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47799411932) succeeded.
- RigWatch PR [#1](https://github.com/bdougherty0269/RigWatch/pull/1) is merged. Checkpoint `97c7ea86b221a2368aaa4f30b771588d5e54fdbe` has successful [CI](https://github.com/bdougherty0269/RigWatch/actions/runs/47799316730) and [Pages deployment](https://github.com/bdougherty0269/RigWatch/actions/runs/47799315075).
- Both apps' registered public application files matched their original source byte for byte after the workshop changes. Live static checking does not replace authenticated human acceptance.
- Rules snapshot SHA256: `e3ad9f8f9f707bed39c16353e2b98e5e1eb8aedfe521745f9b31368c70cb073a`. No production rules were published.
- Development dependency audit improved from 1 critical / 11 high / 14 moderate to 0 critical / 0 high / 14 moderate. The final locked tooling passed locally and in Node 22 CI. Production browser imports are unchanged.

## Frantic Frog

The separate [private repository](https://github.com/bdougherty0269/Frantic-Frog) is connected and its workshop baseline merged through [PR #1](https://github.com/bdougherty0269/Frantic-Frog/pull/1). Both existing offline prototypes and their embedded artwork are preserved byte for byte in that repository. They remain separate experiments, not a verified integrated production release. No private artwork or original source was copied into either public application repository.

Local source integrity, known credential/project checks, 4 toolkit safety/restore tests, the parser regression and both HTML syntax checks passed. A local snapshot containing the prototypes restored through a fresh mirror with fsck/ref verification; this does not establish remote-history or browser-local data recovery. Exact private evidence, recovery entries F001–F003, the candidate/tree/merge record and same-provider recovery branch are retained in Frantic Frog.

Use its local check command and isolated preview on 4313. Demo emulator configuration remains separate on 8183/9193. No production backend or public site was added. GitHub returns a paid-upgrade requirement for private rulesets; main is unprotected. Hosted usage/spending controls are unknown, so no active workflow is installed. Use local checks and procedural PRs; do not make the repository public or purchase an upgrade to get past the restriction.

## Required checks are enforced for the public apps

Both saved rulesets have been independently read back and main reports protected=true in each repository:

| Repository | Active ruleset | Required GitHub Actions checks |
| --- | --- | --- |
| Stickyfrog- | [28928619](https://github.com/bdougherty0269/Stickyfrog-/rules/28928619) | Stickyfrog workshop; Stickyfrog Firebase rules |
| RigWatch | [28930072](https://github.com/bdougherty0269/RigWatch/rules/28930072) | RigWatch workshop |

Both policies target exactly main, require a PR and up-to-date testing, block deletion/force pushes, require 0 human approvals and have no bypass actors. The connected app cannot bypass them. All changes, including recovery checkpoints, must follow this path. Disabled templates are reusable examples, not the live policy. See [BRANCH-PROTECTION.md](BRANCH-PROTECTION.md) and each repository's saved policy evidence.

Stickyfrog's first normal protected checkpoint merged through [PR #10](https://github.com/bdougherty0269/Stickyfrog-/pull/10), after both required jobs passed. RigWatch's corresponding verification is recorded in [PR #5](https://github.com/bdougherty0269/RigWatch/pull/5).

## Next work at the access boundary

The next priority is actual app-data recovery and an independent durable source copy. [BACKUP-PLAN.md](BACKUP-PLAN.md) records the coverage, cost/access boundaries, existing phone-project save paths and the restore checks still required. It is a plan, not a completed data backup.

1. Frantic Frog's private repository setup is complete. Enforced private rulesets are blocked by a paid-plan requirement, and hosted automation awaits verified usage/spending controls. Keep local verification and procedural PRs; no upgrade, public artwork workaround or metered runner is authorized.
2. Establish private data/media/auth backups and real restore tests, respecting current data-access restrictions and checking quota/billing first. Do not enable managed exports or paid backups under the no-cost instruction.
3. Put source bundles in an independent durable destination and verify a later restore from that copy. Temporary drill bundles and same-account recovery branches alone do not provide that protection.

No new paid services, cloud projects, paid runners, cache/artifact storage, or wider IAM grants were enabled. Firebase billing status could not be inspected and is not assumed to be free.

Use [RUNBOOK.md](RUNBOOK.md) for commands and [RECOVERY-LOG.md](RECOVERY-LOG.md) for the full verified history. The matching RigWatch log is [here](https://github.com/bdougherty0269/RigWatch/blob/main/workshop/RECOVERY-LOG.md).
