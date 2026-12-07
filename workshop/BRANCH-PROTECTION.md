# Branch protection and reusable rulesets

## Verified state — December 7, 2026

| Repository | Target | Required GitHub Actions checks | State |
| --- | --- | --- | --- |
| bdougherty0269/Stickyfrog- | main | Stickyfrog workshop; Stickyfrog Firebase rules | Active ruleset 28928619; full saved policy read back |
| bdougherty0269/RigWatch | main | RigWatch workshop | Active ruleset 28930072; full saved policy read back |
| bdougherty0269/Frantic-Frog (private) | main | Local checks only | Unprotected; private rulesets return 403 with a paid-upgrade requirement |

Both saved policies require PRs, current-branch testing and their exact named GitHub Actions checks (integration 15368). Both require 0 human approvals, block deletions and force pushes, have no bypass actors and report current_user_can_bypass=never. Main reports protected=true in both repositories. Stickyfrog's complete readback is in evidence/stickyfrog-main-protection.json; RigWatch's is in its own workshop/evidence/rigwatch-main-protection.json. GitHub settings writes remain owner actions.

## Reusing the prepared RigWatch template

The owner already completed RigWatch using the manual form. The following procedure is retained for reuse; do not import a second overlapping policy into the protected repository.

1. Download its prepared rigwatch-main-protection.json file from the RigWatch workshop templates. It starts disabled and contains no credentials.
2. In the owner's normal browser open RigWatch → Settings → Rulesets → Rulesets. Open the New ruleset dropdown and choose Import a ruleset, then select the file.
3. Review the imported form: name RigWatch main protection; target main only; bypass list empty; PR required with 0 approvals; GitHub Actions check RigWatch workshop; up-to-date testing required; deletions and force pushes blocked. Creation/update restrictions, deployment prerequisites and paid review tools are not enabled.
4. Change enforcement to Active and click Create. Complete any GitHub identity verification on GitHub itself.
5. Read back the saved rule and main's protected status before marking it complete. A prepared file or imported form alone does not enable protection.

For a new manual setup, create a branch ruleset with those same settings. Do not add overlapping rules to an already protected branch. A classic branch protection rule can enforce the equivalent requirements if needed.

## Private Frantic Frog boundary

The private workshop baseline is saved and locally checked, but the current plan rejects private rulesets with an upgrade requirement. No upgrade or visibility change is authorized. No active hosted workflow is installed because account usage/spending controls remain unverified. Use task branches, local checks and PR verification records; this is procedural and can be bypassed by a writer. Do not describe Frantic Frog as protected or send its artwork to public CI. Public-app enforcement below is unchanged.

## Normal work after protection

Use a separate task branch and PR for every change, including recovery checkpoints. Confirm required checks pass for the exact candidate and that the branch is current before merging. Do not add bypass actors, lower the rules, force-push or probe deletion to get a change through.

The named checks run on every PR/main push. Documentation-only PRs have verified that both Stickyfrog checks and the RigWatch check are emitted. Do not use CI-skip commit messages. A Pages deployment is not a pre-merge requirement; Pages publishes after main changes.

Source/configuration records are public; never put private data, secrets or unpublished family artwork in these repositories. No paid upgrade is authorized. Private-repository protection/CI needs its own cost and availability check before setup.

Primary references checked December 7, 2026:

- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository
- https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs
