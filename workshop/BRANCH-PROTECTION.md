# Branch protection: owner setup

Status: prepared settings; enforcement is not yet verified. The connected app cannot administer repository settings, and the shared-browser handoff did not accept Brian's touch input. Use the owner's normal phone browser to apply these settings directly. Signing in there does not sign the agent browser in.

## Before applying

The named checks must have succeeded recently and must run on every pull request. The Firebase workflow's path filters have been removed for that reason. A skipped required workflow can leave an unrelated PR waiting indefinitely. Do not use CI-skip commit messages for protected changes.

| Repository | Branch | Required successful checks |
| --- | --- | --- |
| bdougherty0269/Stickyfrog- | main | Stickyfrog workshop; Stickyfrog Firebase rules |
| bdougherty0269/RigWatch | main | RigWatch workshop |

## Apply on each repository

1. In the owner's browser open the repository, then Settings → Branches. Under branch protection choose **Add classic branch protection rule**. If an existing rule already targets main, inspect/edit it rather than adding overlapping rules.
2. Set the branch-name pattern to `main`.
3. Require pull requests. Leave the separate approvals requirement off so the sole owner is not waiting for another reviewer.
4. Require successful status checks, select the exact names above from **GitHub Actions**, and require the branch to be current with main before merging.
5. Disallow bypassing these requirements, including by administrators.
6. Leave branch locking, force pushes and branch deletion off. Do not require a Pages deployment before merging: this deployment starts after main changes.
7. Save/Create. A password or account verification may be requested by GitHub; enter it only on GitHub.

Public-repository branch protection is available on GitHub Free. No paid upgrade is part of this procedure. Stop if an upgrade or charge is requested.

## Verify before calling it complete

- Inspect the saved rule: main, exact named checks with GitHub Actions as their source, current-branch testing, mandatory PR, no required human approval, and no admin bypass.
- Re-read main metadata through the connection and confirm it is protected. That flag alone does not verify every setting; retain owner confirmation or a screenshot of the saved fields.
- Open a documentation-only PR. Confirm the named checks actually appear and finish successfully. Its merge must respect the gate. Do not probe by pushing to protected main or bypassing the rule.
- Append the actual rule/result and PR/run IDs to the recovery log. Until that happens, enforcement remains unverified.

References checked December 7, 2026:

- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule
- https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs
