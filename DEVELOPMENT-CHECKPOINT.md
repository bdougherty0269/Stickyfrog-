# Press kit request implementation — December 6, 2026

Brian requests that Book the Band stay open without an account, while press kit requests require sign-in and are fulfilled only at his discretion. The kit itself remains on hold pending collaborative development and explicit release approval.

Milestone: private press-kit request tables and atomic intake RPC applied. Rolled-back service-role SQL checks passed insert, idempotent replay, cross-user reference conflict, 60-second cooldown, review and deletion. Six new handler test groups and all six existing booking test groups pass. Server verifies Firebase JWT signatures, issuer, audience and expiry; owner actions additionally require the exact owner UID and live owner membership. No kit or download link is exposed. Live anonymous/forged-token calls for all actions and direct table reads are denied. New free account registration is connected so visitors can obtain a sign-in for requests; membership privileges remain owner-managed. UI publication and live authenticated request verification are pending.

# Stickyfrog recovery checkpoint — booking live; press kit on hold

## Brian's current instruction — December 6, 2026

Brian said: "Don't release a press kit yet, I would like to work on that together." The press kit must remain unpublished until Brian and the assistant develop it together and Brian explicitly approves its release. General app deployment authorization does not override this specific hold.

Removal prepared: public press kit route/menu/tile, home PDF link, booking-form PDF link, published PDF file and press-kit generator source are removed from the current website tree. Book the Band, the private booking inbox, and all other working features are preserved. Draft material remains recoverable from prior revisions for collaborative work; no repository history rewrite is performed.

Deployment and live removal verification are pending at this checkpoint. Do not state the kit has been fully withdrawn until the removal deployment succeeds and the public PDF URL is checked.

## Earlier implementation history (press kit publication superseded by the hold above)

# Stickyfrog recovery checkpoint — Book the Band and press kit published

## Published feature — December 6, 2026

Book the Band is implemented with account-free private request submission, full-band/Bare Bones selection, preferred date/time, venue/location, budget/details and contact consent. The owner-only Booking Inbox supports status filters, Mark contacted, Archive, Reopen, Reply by email (opens the owner's email app; no automatic sending), and confirmed Delete. A downloadable one-page PDF press kit contains official app artwork, the current stage lineup, band overview, both performance formats, and a booking link/QR code.

Storage uses the existing healthy Stickyfrog-Frogography Supabase project `jwatfevnzgxovkxdeyvk`. No Firebase rules were modified. New tables `booking_requests` and `booking_rate_limits` have RLS enabled, no public or signed-in client grants, and service-role-only access. The atomic submission RPC is SECURITY INVOKER and executable only by service_role. Edge function `booking-requests` version 1 handles public validated intake and verifies Firebase RS256 JWTs, the exact owner UID `2V2DxbSincUBocSmgZHndQIHXd82`, and owner membership before all list/status/delete actions. It also enforces size limits, a signed form challenge, a honeypot, bounded server-side email/IP/global rate limits, and idempotent retry references. Rate identity values are HMAC hashes; raw IPs are not stored.

## Verification so far

- Six local Node test groups passed: strict fields/contact/date validation, unauthorized private actions, public RPC submission, challenge and honeypot rejection, bounded owner queries/status actions, cross-origin and oversized request denial.
- Rolled-back service-role SQL checks passed: successful insert, identical replay, cooldown rejection and exactly one stored row.
- Verified anon/authenticated cannot read the private table, public cannot execute the intake RPC, and table RLS is enabled.
- Live HTTP checks passed: public submission, identical retry without duplication, server cooldown, private action denial, forged owner token rejection, and denied direct REST table reads.
- The initial API-only synthetic request `d917aacb-6e23-430a-8b78-1da541c7edbf` was removed after verification. The subsequent UI test below is retained for Brian's owner inbox check.
- All inline application scripts parse. PDF rendered and visually inspected after font embedding and image optimization.

## Published and verified evidence

- Feature commit: `a6596d62544070a4a300d0a11a06399caba47bd3`.
- GitHub Pages deployment run `47672813216`: success.
- Booking validation/privacy CI run `47672813939`: success.
- Supabase migration: `20261206161852_private_booking_requests_and_atomic_limits`; booking function version 1 is active.
- Browser verified the published public form and submitted it without an account. It displayed `Booking request received!` with reference `76b0c50e-2ab3-4a9e-82c8-51f5e04250e6`. SQL independently confirmed that exact request is saved as new.
- Retained owner test: venue `APP TEST - no event`, contact `APP TEST - safe to delete`, email `booking-ui-check@example.invalid`, event date June 12, 2027. This is synthetic; no actual booking or outgoing email.
- Live public form: https://bdougherty0269.github.io/Stickyfrog-/?v=a6596d6#booking
- Live press page: https://bdougherty0269.github.io/Stickyfrog-/?v=a6596d6#press
- Live PDF: https://bdougherty0269.github.io/Stickyfrog-/Stickyfrog-Press-Kit.pdf. HTTP 200, 646510 bytes; downloaded bytes match the visually checked source SHA256 `a69e0b9adccd54afe5304233c1ac260a80203401059e19a6b98f6dac6e4cdde8`.
- Existing Firebase module was compared against the previous main source: identical apart from booking mount hooks and the owner inbox shortcut. Existing Suggestion Box, Frogography and analytics logic is preserved.
- Post-change advisor findings: expected informational notices for the two server-only tables having RLS and no client policies; pre-existing warnings for public.rls_auto_enable() remain unchanged. Reference: https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable. No new security-definer function was created.

## Remaining signed-in owner UI check

Public form submission and backend privacy checks are verified. The isolated browser is signed out; do not claim a live authenticated owner booking list/status/delete interaction until Brian confirms it. In Brian's signed-in Android app: refresh the app, open Owner Control Center → Private Booking Inbox → Refresh booking requests. It should show `APP TEST - no event`. Then verify Mark contacted, Archive/Reopen and confirmed Delete using that synthetic record. The same owner identity and membership verification pattern as working Frogography is used, with an additional exact-owner-UID check. No new Firebase access setup is required.

No paid services, automatic emails, booking confirmations or charges were introduced. Booking requests do not reserve dates.

## Completed Suggestion Box checkpoint (retained)

### December 6, 2026, 11:02 AM EST

## Latest completed milestone — Suggestion Box submission and owner management verified

At 11:02 AM EST, Brian supplied an Android screenshot showing All categories selected, `3 suggestions shown (latest 100)`, and the new Other-category suggestion `Test 1`, status `new`, created December 6, 2026, 10:59:46 AM. This confirms a fresh post-repair submission persisted and reached the authenticated owner's private inbox. The other two suggestion contents are not visible; do not infer their categories or treat the count as duplicate submissions.

Completed live checks: existing inbox retrieval, Mark reviewed, Save idea, confirmed Delete, fresh submission reaching the inbox, and the cooldown warning on an immediate second attempt. Automated full-rules tests also verify fan and owner atomic submissions, cooldown enforcement, validation, and denied unauthorized inbox access. No further routine tests are required to close this repair. A separate fan-account live run was not performed; fan permissions were verified in the emulator.

## Initial live inbox verification

Brian supplied an Android screenshot at 10:52 AM EST showing the signed-in private Suggestion Inbox successfully loading a stored suggestion. Category filter: Other. Result: `1 suggestions shown (latest 100)`. Suggestion message: `Test`; status: `new`; stored timestamp: December 6, 2026, 10:14:26 AM. Mark reviewed, Save idea, and Delete controls are visible. This verifies authenticated live owner inbox access and retrieval of a persisted suggestion after the owner ID correction. The timestamp shows this test suggestion had already been saved before the permission repair; it is not evidence of a new submission after the repair.

## Live moderation verified

Brian's Android screenshot at 10:53 AM EST shows the same Test suggestion with `Status: reviewed` after tapping Mark reviewed. The handler updates Firestore and reloads the inbox from the server before drawing this status. This verifies the live owner status update and subsequent retrieval. Category filter remains Other; the persisted suggestion timestamp remains December 6, 2026, 10:14:26 AM.

## Live save verified

Brian's Android screenshot at 10:54 AM EST shows the same Test suggestion with `Status: saved` after the requested Save idea/Refresh suggestions check. This verifies the live save status update and retrieval. The Other filter, suggestion text, and original stored timestamp are unchanged. Live inbox loading, Mark reviewed, and Save idea are now verified.

## Live delete verified — inbox checks complete

Brian supplied Android screenshots showing the permanent-delete confirmation at 10:55 AM EST, followed at 10:56 AM EST by the same private inbox with the Other category selected and `0 suggestions shown (latest 100)`. The previously displayed Test suggestion is gone. This verifies the live delete confirmation, removal, and subsequent inbox retrieval for that test record. Live owner inbox loading, Mark reviewed, Save idea, and Delete are all now verified.

## Live cooldown feedback verified

Brian's Android screenshot at 11:00 AM EST shows the Suggestion Box with category Other, message Test 2, and `Please wait about 49 seconds before retrying.` after the requested immediate second submission attempt. This verifies the live cooldown warning with a remaining-time value. The form handler obtains that value from the signed-in user's server cooldown record after a permission denial. Automated tests already verify server enforcement and atomic writes. The screenshot does not show the first new submission's success message or its inbox entry; confirm that entry next before declaring the new post-repair submission flow verified end to end.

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

## Completion status

The Suggestion Box repair is complete. Brian's Android screenshots verify a new post-repair suggestion reaching the owner inbox plus review, save, delete, and cooldown feedback. The underlying security and atomic write behavior passed emulator tests against the exact corrected production rules. Owner identity remains restricted to the intended application UID. All seven submission categories remain implemented. No UI, Frogography, or unrelated application code changes were needed for this repair, and no paid services were added.

The previously used isolated browser is signed out. Do not restart diagnosis or request Firebase access again without a new failure. Keep existing suggestion records unless Brian requests removal. Preserve all earlier rule backup and workflow evidence recorded below.

## Earlier verified milestones

Inbox error diagnostics deployed successfully in Pages run `47666386596` at commit `6078cf886359c39fe2dd555b9834e68ffad73923`. Suggestion cooldown rules were published and tested in run `47624243996`; read-only run `47652743283` confirmed the live suggestion fragment matched exactly before this owner repair.

