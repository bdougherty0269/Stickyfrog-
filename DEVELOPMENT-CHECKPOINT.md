# Stickyfrog recovery checkpoint — December 6, 2026

## Verified evidence

- Main before this repair: `6078cf886359c39fe2dd555b9834e68ffad73923`.
- Inbox diagnostics were deployed successfully by Pages run `47666386596`.
- Suggestion rules publication passed in run `47624243996`, including emulator security checks and release verification.
- Read-only run `47652743283` confirmed the live suggestion fragment exactly matches the tested fragment. Full live rules SHA256: `6fbb07c306772b178d9f001899fc3231556056fcd401447ba3d308b22978a9b9`.
- The prepublication backup contains owner UID `2V2Dxb5incUBocSmgZHndQIHXd82`; the application authenticates its owner using `2V2DxbSincUBocSmgZHndQIHXd82`. The differing character is digit 5 versus capital S.
- Earlier emulator checks replaced the owner UID with a synthetic test owner, so they did not validate this production identity mismatch.
- The live owner page loads, but the isolated test browser has no signed-in owner session. Authenticated end-to-end testing remains outstanding.

## Current repair

Added a guarded workflow that retrieves current production rules, requires the verified baseline hash, backs up the entire ruleset, and prepares exactly one character of change to align the rules owner with the application owner. It reproduces the original inbox denial using the actual application UID, then tests owner query and moderation, rejected fan/anonymous/misspelled-owner access, fan and owner atomic submissions, cooldown enforcement, and existing Bathroom Wall, members, Frog Watch, and Frog Pit permissions. Publication occurs only after all checks pass and after confirming production has not changed during testing.

## Security test result

Run `47669018521`, job `146143533554`, reproduced the original owner inbox denial and passed the full candidate test suite, using the exact app owner UID without substitution. Fan and owner submissions, cooldown, validation, owner moderation, private inbox access, and existing wall/member/Frog Watch/Frog Pit checks passed. Production baseline verification and backup succeeded. Publication stopped before changing the live release because the source comparison incorrectly depended on JSON property order. The comparator now compares each source file's exact name and content, including file count; the full guarded workflow will rerun.

## Pending verification

Do not claim the correction is published until its publication step succeeds. After publication, record its run, verify the stored rules match the tested candidate, and ask Brian to refresh the inbox and test a suggestion from his signed-in app. The owner mismatch explains an owner read denial; the previously reported submission failure still requires an authenticated live retest.

No app UI changes, paid services, or production data edits are part of this repair. Existing Frogography work is preserved.
