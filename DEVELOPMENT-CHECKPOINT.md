# Stickyfrog recovery checkpoint — December 6, 2026, 10:49 AM EST

## Latest completed milestone

Published and verified the Firebase owner ID correction. The rules had digit `5` where the application owner's UID contains capital `S`:

- Previous rules owner: `2V2Dxb5incUBocSmgZHndQIHXd82`
- Correct application/rules owner: `2V2DxbSincUBocSmgZHndQIHXd82`

This mismatch caused the production rules to reject the intended owner's private inbox query. The earlier emulator tests replaced the owner UID with a synthetic test name and therefore missed the identity mismatch.

## Evidence

- Repair implementation commit: `41b09ff35e20b8c48d6e2a08768c9509c1bb07b0`.
- Source comparison correction commit: `312986f61f2252ab32e7dca6dd44a691d5ea65b0`.
- Successful verification/publication run: `47669156539`, job `146143975170`, https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47669156539.
- At 15:49:07 UTC, the emulator reproduced denial for the exact application UID under the original production rules.
- At 15:49:08 UTC, the candidate passed owner inbox query/moderation, denied anonymous/fan/misspelled-owner reads, fan and owner atomic submissions, 60-second cooldown, invalid field rejection, and existing Bathroom Wall/member/Frog Watch/Frog Pit permissions.
- At 15:49:11 UTC, the workflow published the exact tested candidate and confirmed the active release points to it.
- Published ruleset: `projects/stickyfrog-official/rulesets/060e9e57-c98d-4514-b671-498f35b0f079`.
- Candidate SHA256: `937eb15f6bd17570721e8b9e02f159b71df505f78f4af699c3a7b9a369f7c31a`.
- Prior ruleset: `projects/stickyfrog-official/rulesets/c870220a-ab16-4858-a9c5-f8a4097a3659`; SHA256 `6fbb07c306772b178d9f001899fc3231556056fcd401447ba3d308b22978a9b9`.
- Production backup artifact: `15995549625`; verification artifact: `15996355434`. Retrieved verification artifact and independently confirmed that reverting the one owner UID character exactly restores the prior rules hash.

No application UI, Frogography code, production data, or suggestion privacy/cooldown rules changed. No paid services added.

## Remaining live test

The isolated browser is signed out, so authenticated end-to-end testing is not complete. Brian should open his signed-in Stickyfrog app, open Owner Control Center → Private Suggestion Inbox, and tap Refresh suggestions. Record whether it loads, then send one test suggestion and confirm it appears in the private inbox. If it fails, capture the exact visible Firebase error code; do not assume a cooldown or permissions cause without evidence.

The submission code uses an atomic batch that creates `suggestions/{autoId}` and updates `suggestionCooldowns/{uid}`. It passed with the current full rules in the emulator for both fans and the exact owner UID. A successful authenticated live submission has not yet been observed in this session.

## Earlier verified milestones

Inbox error diagnostics deployed successfully in Pages run `47666386596` at commit `6078cf886359c39fe2dd555b9834e68ffad73923`. Suggestion cooldown rules were published and tested in run `47624243996`; read-only run `47652743283` confirmed the live suggestion fragment matched exactly before this owner repair.
