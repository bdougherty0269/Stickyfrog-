# Stickyfrog recovery checkpoint — December 6, 2026, 10:56 AM EST

## Latest completed milestone — live inbox verified

Brian supplied an Android screenshot at 10:52 AM EST showing the signed-in private Suggestion Inbox successfully loading a stored suggestion. Category filter: Other. Result: `1 suggestions shown (latest 100)`. Suggestion message: `Test`; status: `new`; stored timestamp: December 6, 2026, 10:14:26 AM. Mark reviewed, Save idea, and Delete controls are visible. This verifies authenticated live owner inbox access and retrieval of a persisted suggestion after the owner ID correction. The timestamp shows this test suggestion had already been saved before the permission repair; it is not evidence of a new submission after the repair.

## Live moderation verified

Brian's Android screenshot at 10:53 AM EST shows the same Test suggestion with `Status: reviewed` after tapping Mark reviewed. The handler updates Firestore and reloads the inbox from the server before drawing this status. This verifies the live owner status update and subsequent retrieval. Category filter remains Other; the persisted suggestion timestamp remains December 6, 2026, 10:14:26 AM.

## Live save verified

Brian's Android screenshot at 10:54 AM EST shows the same Test suggestion with `Status: saved` after the requested Save idea/Refresh suggestions check. This verifies the live save status update and retrieval. The Other filter, suggestion text, and original stored timestamp are unchanged. Live inbox loading, Mark reviewed, and Save idea are now verified.

## Live delete verified — inbox checks complete

Brian supplied Android screenshots showing the permanent-delete confirmation at 10:55 AM EST, followed at 10:56 AM EST by the same private inbox with the Other category selected and `0 suggestions shown (latest 100)`. The previously displayed Test suggestion is gone. This verifies the live delete confirmation, removal, and subsequent inbox retrieval for that test record. Live owner inbox loading, Mark reviewed, Save idea, and Delete are all now verified.

## Published repair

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

## Remaining live verification

Owner inbox loading, Mark reviewed, Save idea, and Delete are all verified live from Brian's Android screenshots. The disposable Test record was removed. The earlier live submission is evidenced by the persisted Test record, originally created at 10:14:26 AM. A fresh submission after the owner correction and a live cooldown retry have not been observed; the atomic submission contract and cooldown passed automated emulator tests. Avoid describing these latter live interactions as observed.

The isolated test browser remains signed out. Use Brian's signed-in Android app for the live checks. The atomic submission contract and cooldown passed against the full corrected rules in the emulator for both fan and actual app owner identities.

## Earlier verified milestones

Inbox error diagnostics deployed successfully in Pages run `47666386596` at commit `6078cf886359c39fe2dd555b9834e68ffad73923`. Suggestion cooldown rules were published and tested in run `47624243996`; read-only run `47652743283` confirmed the live suggestion fragment matched exactly before this owner repair.
