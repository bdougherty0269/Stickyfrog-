# Frog Drop live test — Brian reports success, December 7, 2026

After the screenshot-confirmed private draft save and instructions to issue the intended reward from Reward tracker, confirm, and have Evan refresh My rewards, Brian replied: "Woohoo it worked". Record this as Brian's acceptance that this Frog Drop test worked. The earlier save rejection was resolved by using the ordinary reward flow without requiring a show. Do not restart the silent-save or missing-show diagnosis without a new failure.

Evidence boundaries: the screenshot independently showed the app's private-draft success notice; the latest outcome is Brian's success report. His reply does not separately specify issuance, recipient viewing, claiming or physical handover, and no database inspection or assistant reward action was performed in this milestone. Do not invent those individual outcomes or mark a reward handed over.

No product code, production settings, account records or rewards were changed by the assistant. Preserve private identities, manual issue/claim/handover controls, working features, the press-kit hold and no additional costs.

---

# Frog Drop private draft save confirmed — December 7, 2026

Brian supplied Android screenshot 1000011136.png after the instruction to uncheck the in-person stage reward option. The screen explicitly shows "Private draft saved. Find it in Reward tracker and select Issue drop to send it." This confirms the authenticated owner save request succeeded and its success feedback is visible. The previous stage-reward validation rejection has a working path for an ordinary reward without a show.

The screenshot does not show the saved tracker card, reward title or recipient, and does not establish issuance or fan visibility. Brian's intended recipient in this ongoing test is Evan. Next: scroll to Reward tracker, verify the intended reward and recipient, tap Issue drop and confirm. Then have Evan open Frog Drop and Refresh my rewards to verify the issued reward is visible; claiming and manual handover are separate actions. Do not create, issue, claim or fulfill a real reward on Brian's behalf.

No code, backend, rules, permissions, account records or rewards were changed by the assistant during this milestone. The saved draft resulted from Brian's action. Preserve private identities, manual reward controls, all working features, the press-kit hold and no additional costs. This supersedes the unresolved real owner save step below; owner issuance and fan receipt remain unconfirmed.

---

# Frog Drop save rejection identified — December 7, 2026

Brian supplied screenshot 1000011135.png after the feedback update. It shows the exact message "Choose a show for an in-person stage reward." above Save private draft and in Reward tracker. He reports no show is available to select. This establishes the new feedback is visible on his device and this save attempt was rejected by stage-reward validation; it is no longer a silent failure.

Repository validation in supabase/functions/frog-drop/core.mjs requires an event when stageOnly is true. The frontend sends stageOnly from the in-person stage reward checkbox as a boolean. Ordinary merchandise/experience/other rewards can be saved without a show when that checkbox is unchecked. The screenshot does not show the checkbox itself or establish the total number of configured shows.

Next: Brian scrolls up and unchecks "In-person stage reward — require a show check-in and my attendance confirmation.", then taps Save private draft once for Evan's ordinary reward. Verify the successful draft card before the separate manually confirmed Issue drop action. If Brian intends a stage reward, create/select the actual show first and keep attendance requirements. Do not issue a reward on Brian's behalf or claim a successful real save/issue until observed or confirmed.

No product code, backend, rules, permissions, account records or rewards changed during this diagnostic step. Preserve manual rewards, private identities, existing working features, the press-kit hold and no additional costs. This supersedes the unknown rejection cause recorded below.

---

# Frog Drop save feedback — live publication verified, December 7, 2026

Recovered after Brian reported another chat reset. The feedback update was already merged through PR #5 as commit `54509dbc0b0568f957984a0b591262cdd6573a0a`; no duplicate product edit or deployment was necessary.

Verified completed workflows for that exact commit: Pages `47766430815`, Frog Drop `47766432086`, Frog Live `47766432066`, and Account discovery and membership controls `47766432068` all succeeded. Independently fetched both live files over HTTPS (HTTP 200). Live index.html is 2,527,345 bytes, Git blob `f8a3d8fc82b09ae4aa64590011f33578af33298e`, SHA256 `4129991da6dcdfa09ecbab56580f7ab8360b279a75e0ba37d2874b65a008b018`; it requests `frog-drop.js?v=20261207-save-feedback`. Live frog-drop.js is 18,987 bytes, Git blob `b92115027dee331310814a4a7b58717eec8477e0`, SHA256 `b8e906becc36c012c6c532c522595f4202f95eb972fe66213247567a3e3042ad`. Both live Git blobs exactly match the retrieved main-branch files. The script contains the persistent status beside Save, validation and error feedback, and successful-save selection of Private drafts.

Next real-account step: Brian refreshes the app, selects Evan, enters his intended reward name, and taps Save private draft once. Obtain the exact new message directly above the button. If save succeeds, verify the draft appears before the separate manually confirmed Issue drop step. The actual cause of Brian's silent Save and successful real owner save/issue remain unresolved; do not claim this diagnostic update fixes the underlying failure. Do not create or issue a reward on his behalf during diagnosis.

No backend, Firebase rules, permissions, account records or rewards changed during this recovery. Preserve working features, private identities, manual rewards, the press-kit hold and no additional costs. This supersedes the pending publication step below.

---

# Frog Drop save feedback — prepared December 7, 2026

Brian supplied screenshot 1000011134.png showing All rewards selected, 0 rewards, and the Save private draft button. He confirmed tapping Save causes no visible change and that he DID type a Reward name. Do not attribute this real-account failure to an empty name. The earlier read-only database check returned no reward records; no saved/issued reward is established.

Reproduced two ways the old UI could appear silent without establishing Brian's specific cause: browser validation prevented a request while the tracker stayed at 0; and a synchronous preparation exception escaped before saving. A fully populated synthetic owner form did reach Save in local tests. Added a persistent status immediately above Save for native validation (named field), request progress/errors, success, and sanitized synchronous preparation failures. Form values and the same draft reference survive a failed request. Successful Save selects the first Private drafts page so the saved draft is visible; Issue drop remains a separate explicitly confirmed action. Updated the script version URL so refreshed clients fetch the change.

Three new regression groups failed against the old behavior, then passed after the change. All 62 local account-directory/actual-app, booking, press-kit, Frog Live and Frog Drop handler/UI checks pass. The optional Chromium mobile smoke run could not launch (exit 127); it supplies no browser verification. No real reward was created, issued, claimed or fulfilled, and no backend, permissions or Firebase rule changed.

Next: publish the frontend feedback update, verify CI/Pages/live bytes, then have Brian refresh and tap Save once. Obtain the new message directly above the green button. The underlying cause on his phone and successful real owner Save/Issue remain unresolved. Preserve private identities, manual rewards, existing working features, the press-kit hold and no additional costs.

---

# Frog Drop reward save — reported failure under investigation, December 7, 2026

Brian reports he chose Evan and saved a reward, but Evan could not see it. Do not mark Frog Drop owner live acceptance complete. The previously confirmed VIP/Pit repair stays closed.

Read-only production inspection: project jwatfevnzgxovkxdeyvk is ACTIVE_HEALTHY; querying public.frog_drops for the latest records returned zero rows. No real reward or private draft currently exists in this table. Therefore a saved-but-unissued draft has not been established; do not tell Brian merely to issue an existing reward or create/issue one on his behalf. The current source requires explicit Save private draft followed by Issue drop; successful save should show its notice and tracker card. Owner identity checks match Frog Live in repository source. The actual save failure and feedback are not yet established.

Asked Brian what appeared after tapping Save private draft: no visible change, an error, or Private draft saved. Await the result before choosing the dependent repair. No code, memberships, rewards, production rules, permissions or functions were changed during investigation. Do not create or issue real rewards while diagnosing.

Project checks completed; findings concern existing public.rls_auto_enable() grants and Frogography policies, with no Frog Drop finding. Attempts to inspect logs failed because query field names were unavailable and wildcard results were restricted; those attempts supply no evidence of a save request or backend response. Repository source and existing UI/handler tests were read, not rerun or modified. Preserve privacy, manual issue/claim/handover behavior, all working features, the press-kit hold and no additional costs.

---

# Frog Pit sending — Brian confirms success, December 7, 2026

After the verified live display-name repair and instructions to save Evan's membership Display name while retaining VIP, Brian replied: "It worked". Record this as user acceptance that Evan can now send in Frog Pit; his entry/read access was already confirmed. The real-account sending issue is closed. Do not restart password recovery, account discovery, membership upgrade or missing-name diagnosis without a new failure.

This confirmation is Brian's report, not an independently observed message or database inspection. No code, security rules, IAM permissions or real account records were changed in this checkpoint update. Preserve existing functionality, private identities, Stickyfrog wording, the press-kit hold and no additional costs.

---

# Frog Pit sending — publication verified, December 7, 2026

Recovered after Brian reported another chat reset. The frontend repair was already committed as `1469142aaa7e8c4516aec29fccc68139651000ab`; no duplicate product edit or Firebase publication was necessary.

Verified completed workflows for that exact commit: Pages `47760681585`, Account discovery and membership controls `47760682765`, Frog Live `47760682779`, and Frog Drop `47760682761` all succeeded. Independently fetched the live app over HTTPS: HTTP 200, 2527342 bytes, Git blob `c939598994801ea5d2cb7710c6a3f4fcb7016a32`, SHA256 `a67a88b3d74ad01a70ecfc285aaccee15d2c8c1a852178748909724ed06430ba`. This matches the main-branch index.html blob exactly, including the VIP/Band save validation and explicit missing-name chat feedback.

Brian's report establishes that Evan's VIP access permits entry to Frog Pit; he also confirmed the membership Display name is blank. Next real-account step: Brian opens Manage VIP & Members → Evan → Edit membership, enters Display name Evan, retains VIP, saves and confirms. Evan then reopens Frog Pit and sends a test message. Actual membership editing and successful real message sending have not been observed or performed in this recovery; do not claim those steps completed until Brian confirms.

No production membership record, authentication setting, Firebase rule, IAM permission, server function or paid service changed. Preserve all existing functionality, private identities, Stickyfrog wording and the press-kit hold. This supersedes the pending publication step below.

---

# Frog Pit sending — blank member name confirmed, December 7, 2026

Brian reports Evan can enter/read Frog Pit after the VIP upgrade, but screenshot 1000011128.jpg shows Send failed. Brian confirmed Evan's saved membership Display name is blank. This is a distinct send issue; the access upgrade is accepted as working. The published-rules artifact from directory publication 47718512156 has SHA256 e3ad9f8f9f707bed39c16353e2b98e5e1eb8aedfe521745f9b31368c70cb073a and requires non-owner Pit names to equal a nonempty saved membership displayName. The app instead generated a fallback when that name was empty. This explains readable VIP chat with rejected messages.

Prepared frontend correction: administrator saves for VIP/Band require a trimmed nonempty display name (maximum 80); Free/Revoked still permit blank names. The label explains the requirement. Existing VIP/Band accounts without a valid saved name can still read but receive an explicit request to have Stickyfrog add their name before sending; their send controls are disabled and the handler also rejects programmatic submission. Named members continue to send their exact stored name; the administrator continues to post as Stickyfrog. Send failures now expose only a sanitized code and actionable feedback. No Firebase rules or real membership records were changed.

Regression tests first failed against the previous behavior, then passed after the fix. All 28 local account-directory/import-boundary/actual-app/Frog Live/Frog Drop UI checks pass, including named VIP save, blank VIP/Band rejection, missing-name Pit feedback and sending after the record is named. Existing signed-out/fan authorization checks remain passing. Next: publish, verify CI/Pages/live bytes, then record the milestone. Brian has been instructed to set Evan's Display name to Evan, keep VIP, save, and have Evan reopen Frog Pit/send Hello. Do not claim that real message succeeded until Brian confirms. Preserve all other working features, private identities, Stickyfrog wording, the press-kit hold and no additional costs.

---

# Membership save feedback — live publication verified, December 7, 2026

Recovered after Brian reported another chat reset. The repair was already committed as `0e16cd17105994ca4264d684910516f73ea7a00b`; no duplicate product edit or Firebase deployment was necessary.

Verified the exact commit's completed workflows: Pages `47759216135`, Account discovery and membership controls `47759217553`, Frog Live `47759217501`, and Frog Drop `47759217648` all succeeded. Independently fetched the live app over HTTPS: HTTP 200, 2526493 bytes, Git blob `cd1a308b3ca8a44dadd942447452f8b116541914`, SHA256 `a6d2f5e1a6c6c8899e780dc9368cdd96c73b1c2beba957d56b43a479c40f9630`. This exactly matches index.html in the committed tree. The live handler keeps the chosen account/role and reports the saved role explicitly.

Next real-account acceptance: Brian opens the updated app, goes to Manage VIP & Members, selects Refresh accounts and inspects Evan's Access value. If it is VIP, the earlier Free Fan dropdown was misleading reset feedback. If it is Free Fan, Edit membership → VIP → Save membership, confirm, then verify the refreshed card says Access: VIP. Evan's actual persisted record has not been read or changed during this recovery; do not claim his upgrade is complete. Do not restart password recovery, which Brian already confirmed works.

No production account, membership, Firebase rule, IAM permission, server function, or paid service changed. Preserve all working features, private identities, Stickyfrog wording, and the press-kit hold. This supersedes the pending publication step below.

---

# Membership save feedback — form reset identified and repaired, December 7, 2026

Brian supplied screenshot 1000011127.png reporting the app only allows saving Free Fan. The screenshot shows Membership saved with cleared UID/display-name fields and the dropdown back at Free Fan. Source inspection confirms the successful administrator save handler writes the selected role, then calls form.reset(), which clears the account and returns the dropdown to Free Fan. That screenshot does not establish Evan's persisted role or a Firebase permission failure.

Removed that reset and changed the success message to name the saved role (and display name when present). The edited account and chosen role stay visible, and the existing server-refreshed account list continues to display persisted Access. All role options, administrator checks, confirmation and existing writes remain intact.

Strengthened the existing real-app integration test: it verifies a VIP record is saved, the account and VIP selection stay visible, the success message names VIP and the refreshed account card shows Access: VIP. This regression check failed against the old reset behavior. All 26 account-directory/import-boundary/actual-app/Frog Live/Frog Drop UI checks then passed with the fix; all three inline scripts parse and git diff --check passes.

Next: verify CI/Pages/live publication, then have Brian refresh the administrator account list and inspect Evan's Access value. Do not claim Evan has VIP until his actual saved record is shown or Brian confirms. No real membership, Firebase rule, IAM permission, server function or production account data changed during this repair. Preserve all working features, private identities, Stickyfrog wording, the press-kit hold and no additional costs.

---

# Evan recovery — Brian reports success, December 7, 2026

After receiving the verified updated sign-in link and password-recovery instructions, Brian said, "It worked 😁🤘". Record this as user acceptance that the recovery/sign-in step worked. No additional credential, screenshot or backend inspection was supplied in this turn.

Next: Brian opens Manage VIP & Members in his administrator account, selects Refresh accounts and searches Evan's previously supplied email. If Evan appears, Edit membership → VIP → Save membership. Do not claim Evan is already listed or has VIP access until Brian confirms those separate steps. If absent, use Evan's private Your account → Refresh account listing result and displayed safe error code. Do not restart password recovery or repeat sign-out instructions without a new failure.

No code, Firebase rules, membership role or production account record changed in this checkpoint update. Preserve working features, private identities, Stickyfrog wording, the press-kit hold and no additional costs.

---

# Evan password recovery — publication verified December 7, 2026

Recovered after Brian reported another chat reset. Frontend update `62b2f761af4cb757927d7ca6a2210a601b52d13b` is already published; no duplicate app implementation or Firebase deployment was needed.

GitHub Pages run `47756866682` succeeded for that exact commit. Account discovery/membership CI `47756867950`, Frog Live CI `47756867865`, and Frog Drop CI `47756867903` all succeeded. Independently downloaded the live index.html over HTTPS: HTTP 200, 2526388 bytes, Git blob `17c812bbed421ec9b86597fe45bb081f7400a669`, SHA256 `ff04eca108979459f4abe861ba844421b18a41ff0ecf31e3e3acea60fc5f9c4d`. The live blob exactly matches main.

Cloud browser verified https://bdougherty0269.github.io/Stickyfrog-/?v=62b2f76#login visibly displays Sign In, Email, Password, Sign in, Forgot password? Send reset email, and Create free account. Marked the verified page as a deliverable. No credential was entered, no recovery email was sent, and no account, membership, security rule, IAM permission, or database record was changed during verification.

Next: Evan opens that updated sign-in link, enters his own account email, and taps Forgot password? Send reset email if recovery is needed. He completes the email link himself and signs in. Do not request or store his password. Then verify his Your account registration status and Brian's refreshed Manage VIP & Members list. Successful real-account sign-in, recovery delivery and Evan appearing in the list remain unverified. Keep all working features, Stickyfrog identity wording, the press-kit hold and no additional costs.

This supersedes the pending publication step below.

---

# Evan sign-in failure — recovery update tested December 7, 2026

Brian supplied screenshot 1000011124.jpg showing Stickyfrog Sign In with Evan's previously supplied email and the message "Sign in failed. Check your credentials or connection." The app is now visibly reachable; the current blocker is Firebase sign-in. The generic handler hides the underlying error, so a rejected password, missing account, rate limit, network issue, or configuration issue has not yet been distinguished. This supersedes the earlier GitHub 404 as the immediate failure to investigate.

Prepared an explicit Forgot password? Send reset email button on the signed-out Sign In screen using Firebase's supported sendPasswordResetEmail API. It validates the email only, requires the user to click, prevents overlapping login/reset requests, and provides a neutral response that does not reveal whether an account exists. No actual reset email was sent during development or testing. No account is created or upgraded by recovery. Errors distinguish rejected credentials, connection failure and rate limiting; unknown errors expose a sanitized code without the raw backend message. Email input is trimmed while passwords remain exact. Successful sign-in clears the password field.

All 26 local account-directory, actual-app integration, import-boundary, Frog Live and Frog Drop UI tests passed, including recovery validation, duplicate-click protection, account-existence privacy, meaningful sign-in errors, signed-in controls, and existing authorization behavior. All inline app scripts parse. No Firebase rules, IAM grants, member roles, database records, server functions, or paid services were changed.

Next: publish this frontend update, verify CI/Pages/live bytes and the visible recovery control, then have Evan request recovery from the updated Sign In screen and complete the link in his own email. Do not ask for or store his password. No real credential was tested and successful sign-in/listing has not been established. After his successful sign-in, verify identity registration and Brian's refreshed Manage VIP & Members list before claiming the membership issue is fixed. Preserve all existing features, Stickyfrog identity wording and the press-kit hold.

---

# Evan cannot reach sign-in — GitHub 404 identified December 7, 2026

Brian clarified Evan cannot sign in, then supplied the exact failure: "error 404 no GitHub page". This changes the immediate diagnosis: Evan is failing to reach the app, and no rejected password or Firebase sign-in error has been established. Do not assume successful Evan sign-in, a bad password, or directory-write denial from the earlier missing account.

Verified in the cloud browser that https://bdougherty0269.github.io/Stickyfrog-/?v=signin-dec7#login loads "Stickyfrog Official" and visibly shows Sign In, Email, Password, Sign in, and Create free account. Marked this working tab as a deliverable. Give Brian this exact verified link to pass to Evan. Next: confirm Evan can reach these fields and sign in with his existing account; then check identity registration and Brian's refreshed VIP/member list. If he still gets a 404, obtain the exact failing address or a screenshot with the address visible. Do not request or store his password.

Code inspection also found a generic authentication error handler and no password-reset option. Before edits, Brian's concrete 404 answer redirected the work to the page URL. No sign-in code, recovery email, role, rules, IAM permission, or database record was changed. Local branch signin-recovery-dec7 was prepared from main at 994a5dede1f9f374fb4a7a886cdba7e5c0fe2986 but contains no product changes. Earlier read-only targeted lookup of the supplied email in private press-kit requests returned no UID; no data was changed.

Preserve all existing features, the private directory, Stickyfrog identity wording, the press-kit hold, and no additional costs.

---

# Missing free account — diagnostics live and verified December 6, 2026

Recovered after another chat reset. Update `7bed45046ab382ee2e248bf6229bf1a975b456ed` is already published; no duplicate implementation or rule publication was needed. GitHub Pages run `47724442796` succeeded for that exact commit. Account discovery/membership run `47724444487`, Frog Live run `47724444404`, and Frog Drop run `47724444476` all completed successfully.

Independently fetched the live index.html and account-directory.mjs over HTTPS with fresh version queries: both HTTP 200 and exact byte matches with the published update. index.html: 2523847 bytes, Git blob `837f2eff11592f55214c97dac311c5af00ab1d57`, SHA256 `f0db058bef563b823f3737003f45e10b75299e1a5cc4fd81e89c918ae2dfb5ab`. The Your account panel and Refresh account listing handler are present in the live source.

Read-only inspection run `47724444548`, job `146319339254`, succeeded. It confirms the active private account-directory rules exactly include the expected fragment and the administrator identity matches. Live rules SHA256: `e3ad9f8f9f707bed39c16353e2b98e5e1eb8aedfe521745f9b31368c70cb073a`. The deployment service has none of the checked Firebase Authentication read or Firestore entity read/create/update/delete IAM permissions; its directory probe returned HTTP 403. This explains the blocked service-side import/testing route but does not establish the cause of Evan's signed-in directory failure. Inspection made zero production writes. No IAM grant, account import, membership change, or additional rules deployment was performed.

Next required real-account check: Evan opens https://bdougherty0269.github.io/Stickyfrog-/?v=7bed450#membership while signed in and taps Refresh account listing under Your account. Ask Brian for the exact resulting message. If listing succeeds, Brian refreshes Manage VIP & Members and searches Evan's already-supplied email. If it fails, use the displayed read/write error code; the current user's own account ID is available privately on that screen for the existing administrator form. Do not repeat blind sign-out instructions. Evan's actual account has not been inspected, listed, or upgraded in this verification. Preserve private identities, Stickyfrog identity wording, all existing functionality, the press-kit hold, and no additional costs.

This publication verification supersedes the pending publish step below.

---

# Missing free account — private diagnostics prepared December 6, 2026

Recovered after Brian reported another chat reset. Evan was still missing after sign-out/sign-in; do not treat the earlier publication checkpoint as successful account discovery. Current recovered main: `7d7aa1790a1ea89e56732a88f96dbc8f25c7264d`.

Verified Pages deployment `47722653100` succeeded, but existing-account import `47722431314` failed with INSUFFICIENT_PERMISSION, then an API-key referer restriction on its fallback. The synthetic sign-in workflow `47722653637` stopped at its cleanup preflight, before creating any test account; its generic assertion did not expose the actual HTTP response. The redundant directory publication run `47722431326` stopped at its baseline hash guard before any rule deployment. No real account was inspected, imported, or upgraded during recovery.

Prepared a private Your account panel on signed-in Membership, Account / Sign in, and registration screens. It reports whether identity-only registration completed, displays a safe read/write error code when it fails, offers Refresh account listing without sign-out, and exposes only the current user's own account ID for the existing administrator membership form. Account changes discard stale results; no membership role is granted by registration or retry. Account-list errors now show a safe code too. No real email address or UID was added to public source.

All 18 local account-directory, actual-app integration, Frog Live and Frog Drop UI tests passed. Coverage includes retry after permission denial, no self-promotion, sign-out privacy, and account switching during a delayed sync. All three inline app scripts parse. Added a read-only workflow inspection of the active directory rule fragment, exact administrator identity, and existing service permissions; it does not create users, publish rules, grant IAM access, or write production data. Explicit datastore OAuth scope is requested without changing IAM grants.

Next: publish these prepared diagnostics, verify CI/Pages/live bytes, inspect the read-only workflow result, and update this checkpoint. Then Evan opens Membership in the updated app while signed in and selects Refresh account listing. If listing succeeds, Brian refreshes Manage VIP & Members. Otherwise the visible read/write code and account ID identify the next step without another blind sign-out loop. Do not claim Evan is listed or upgraded until verified. Keep the directory private, preserve Stickyfrog identity and all existing features, and keep press-kit creation/release on hold. No paid service added.

---

# Free account discovery — publication verified December 6, 2026

Recovered after Brian's chat restarted. His previous “Publish the repair” authorization remained in effect. The frontend repair was already on main at `7ba24ffadb26e9a7a5866f1684c8073ddf24c30b`; no duplicate implementation or security deployment was needed.

Verified GitHub Pages run `47720582346` completed successfully for that exact commit. Account discovery/membership CI `47720583364`, Frog Live CI `47720583446` and Frog Drop CI `47720583361` also completed successfully for the same commit. Independently fetched both live assets over HTTPS with a fresh revision query: HTTP 200 and exact Git blob matches to the committed tree. index.html: 2521396 bytes, blob `ea7d789bbcb5f8bcce814b3283cd95701deebb2a`; account-directory.mjs: 3464 bytes, blob `31cfa9e53f8efe0bb540b7fc13ce078b457e9b01`. This confirms the frontend repair is published. Existing passing tests were not repeated without a new code change.

Also verified the completed private-directory publication workflow `47718512156` includes successful privacy/existing-feature tests and “Publish exact tested rules.” Its optional import step was nonblocking; the prior checkpoint records HTTP 400 and zero imported, so existing Authentication users must not be claimed imported.

Next user step: Evan opens the updated app at https://bdougherty0269.github.io/Stickyfrog-/?v=7ba24ff and signs out/back in with his existing account once. Brian opens Manage VIP & Members → Refresh accounts, searches the previously supplied email, selects Edit membership → VIP → Save membership. No real account was inspected or upgraded during this recovery. The signed-in Android account registration/list/save path still needs Brian and Evan's user acceptance; do not claim it was exercised against their real accounts.

This milestone supersedes the pending publication step below. Preserve Stickyfrog's displayed identity, the private directory, existing features and the press-kit hold. No paid service or outgoing message was introduced.

---

# Free account discovery — frontend connected December 6, 2026

Brian could not find his son Evan in Manage VIP & Members. The previous live list queried only /members, so an existing free Authentication account without a membership document was absent. The supplied email was used as task context only and was not stored in public source or logs. Evan's actual Authentication record has not been inspected or upgraded in this session.

The private identity-directory rules prepared at `94af1f104375baa9c3a2e5a9e74504e937c68cb1` were successfully tested, published and verified in workflow run `47718512156`, job `146300387771`. Logs confirm identity validation, self/administrator privacy, denied self-promotion and existing member/Pit/Wall/Watch/suggestion/cooldown behavior. The optional existing-account import returned HTTP 400 with zero imported; do not claim existing Authentication users were imported. No IAM change was made.

Connected account-directory.mjs to the actual Firebase module. Every fresh signed-in session syncs only its own token-backed email, verification status and display name into /fanAccounts; this does not create or change a membership role. Directory failure does not block sign-in or existing access. The administrator list merges those identities with existing /members records, supports email/name/account-ID search, and fills the existing membership form. An explicit confirmed Save membership remains necessary to grant VIP or Band Member access. The protected administrator stays Stickyfrog. Request generation and authorization checks discard stale list responses.

Local verification: all six account-discovery/unit/actual-app-module integration tests passed, including free sign-in registration, directory failure, email selection, explicit VIP save and denied fan list/save. The ten existing Frog Live/Frog Drop DOM checks passed, and all inline scripts parse. Added separate frontend CI so the already-published rules do not need re-publication.

Next: verify Pages publication and live asset bytes for this frontend update. Then Evan must open the updated app and sign out/back in once using his existing account. Brian can select Refresh accounts, search Evan's supplied email, Edit membership, choose VIP and Save membership. Do not claim that Evan's real record or Brian's authenticated save was tested. Preserve the press-kit hold and all existing features; no paid service added.

---

# VIP and member management shortcuts — published December 6, 2026

Recovered Brian's latest request after a chat reset: a button leading to the controls for upgrading an existing free account to VIP or Band Member. Implementation was already committed on main as `4266afb7f24c496282f16b46ce24db473f39453f` (Add administrator shortcuts to VIP and member management); no duplicate app edit was needed.

The administrator-only “👑 Manage VIP & Members” button mounts on Home and Membership, and appears at the top of Stickyfrog Control Center. It navigates to the existing management heading, scrolls it into view and focuses it. Existing authorization checks protect the shortcut and controls. Membership changes still use the existing confirmed Save membership action. No person's role was changed during recovery verification.

GitHub Pages run `47717185082` completed successfully for the implementation commit. Frog Live check-in privacy/validation run `47717185649` and Frog Drop privacy/reward lifecycle run `47717185589` also succeeded. Independent HTTP fetch of the live app returned 200 with the new shortcut function and button text present (2520921 bytes; SHA256 `9ba0bdda6c8efaa61290bc7c9351acda90f5efac6c9510f79d6cf72669a4fed2`). Cloud browser verified Home and Membership render normally while signed out and the administrator-only shortcut is absent there.

Remaining user acceptance check: Brian's signed-in Android app should show Manage VIP & Members on Home and Membership. Tap it, choose an existing membership record → Edit membership → VIP or Band Member → Save membership. Free accounts without a membership record still require their Firebase Authentication UID in the existing form. The isolated browser did not use Brian's account or perform a live role change; do not claim that authenticated click/save path was exercised. Preserve Stickyfrog identity wording and press-kit release hold. No security rules, production member data, paid services or app source changed during this recovery check.

---

# Stickyfrog identity and administration wording — December 6, 2026

Brian clarified: "I don't want to be listed as the owner of Stickyfrog, Stickyfrog is the owner." Use Stickyfrog as the app and band identity in fan-facing rewards, booking, press-kit requests, show check-ins, suggestions, gallery moderation and activity consent. The private hub is Stickyfrog Control Center. Its protected account displays Stickyfrog and the role Administrator; public posts no longer append Owner. Preserve Brian's musician identity wherever it is part of band content.

This is a display and wording change. The existing protected UID, internal owner role values, Firebase/Supabase access checks, database records and manual reward controls remain unchanged. All app scripts parse and the ten existing Frog Live/Frog Drop DOM checks passed. No new tests or backend deployment needed for this wording change. Published as commit `a42273a5c9275fc4bdc0e970bd46d3c98447a3a1`. GitHub Pages run `47709413530` succeeded; all four booking, press-kit, Frog Live and Frog Drop check workflows succeeded for that commit. Independently fetched live index.html, booking.js, press-kit.js, frog-live.js and frog-drop.js: all HTTP 200, all exact byte matches with the prepared update, and no remaining “Stickyfrog’s owner”/“Stickyfrog's owner” wording in those files. Re-ran the ten existing Frog Live/Frog Drop DOM checks successfully after recovery. Brian’s signed-in Android management screen remains a user acceptance check; this session did not use his sign-in. Press-kit release remains on hold.

---

# Frog Drop — published and verified December 6, 2026

Frog Drop is live. PR #4 merged as `0001878fc0d5a4e3548e9c663839cd9905973587`: https://github.com/bdougherty0269/Stickyfrog-/pull/4. GitHub Pages deployment `47708378978`, Frog Drop CI `47708379910` and Frog Live CI `47708379847` all completed successfully for that exact commit. The final pre-merge Frog Drop CI `47708304988` also passed.

Independently fetched the published index.html and frog-drop.js: HTTP 200 and exact byte matches with the tested implementation. SHA256: index `21163e3fc7350208097ab7b2c897cd3daac67df43e889380a82ad892cc83f7be`; Frog Drop script `5b6c5e49a41ca8754c7c54014979a8ef4380dd668e3a7f6a8587a2633394a6d8`. Deployed backend core.mjs/index.ts also exactly match the reviewed source. Cloud browser verified Frog Drop — My Rewards renders the private-rewards explanation and signed-out Sign in/Create free account gate; opening the menu and selecting Frog Drop returns to that screen.

Verified live URL: https://bdougherty0269.github.io/Stickyfrog-/?v=0001878#drop. Owner workflow: Owner Control Center → Frog Drop — Manual Rewards. Choose a recipient, save a private draft, then explicitly issue it. Fans only see their own issued rewards; claiming remains separate from Brian marking a reward handed over. Claim lengths support minutes, hours, days, months or an exact deadline. Stage rewards require show check-in and owner confirmation of physical attendance. Admission reward types remain unavailable until inventory is connected.

All automated, database and live fan API checks described below are complete, and the temporary accounts/profiles/rewards were cleaned up. No real fan reward has been issued. Remaining user acceptance check: Brian should refresh his signed-in Android app and verify the owner panel and reward controls. His owner session was not used in the isolated browser; do not claim a live owner draft/issue/handover UI test was performed. Owner actions have handler/DOM/database coverage and exact-owner-identity enforcement.

The public press-kit PDF still returns HTTP 404. Press-kit creation/release remain on hold. No paid services, automatic giveaways, outgoing messages or Firebase rule changes were introduced. The security advisor found only the already-recorded public.rls_auto_enable() warnings, with no Frog Drop finding. This completed-publication checkpoint supersedes pending deployment notes below; do not restart completed backend setup or tests without a new failure.

---

# Frog Drop — live fan privacy and claims verified December 6, 2026

Recovered the intact development branch `frog-drop-dec6` at `2d4e2abc8876c18662d94ef8c944fb1d72129d65`; its GitHub privacy/lifecycle CI run `47707535212` passed. Independently confirmed the existing schema migration and ACTIVE function v1; no duplicate migration or server deployment was needed.

Live HTTP checks passed with two temporary ordinary Firebase accounts: all signed-out actions returned 401, all fan attempts at management returned 403, drafts and other recipients' rewards stayed private, spoofed body identity was ignored, the intended recipient could claim, and an identical retry returned the same claim receipt without marking it handed over. Voluntary directory consent, token-derived profile identity, tampered-token rejection and denied direct REST table reads also passed. Temporary accounts and profiles were deleted, and the exact synthetic rewards from both interrupted and current checks were removed. Final database counts: zero rewards and zero reward profiles. No real reward was issued.

Re-ran the rolled-back database lifecycle/privacy/pagination checks successfully. All 41 local handler/DOM checks passed, and all three inline app scripts parse. Fixed hidden deadline inputs participating in form validation and refreshed recipient choices after saving a draft; targeted DOM checks cover both behaviors.

Next: publish the verified frontend through main/Pages and verify the published bytes and fan sign-in gate. Brian's actual signed-in owner UI remains a user acceptance check; do not claim that isolated-browser testing exercised his owner session. Rewards remain manual, admission types remain unavailable until ticket inventory is connected, and the press-kit hold remains in force. No paid services or Firebase rule changes introduced.

---

# Frog Drop — backend deployed December 6, 2026

New migration `frog_drop_private_manual_rewards` applied to the existing project. Rolled-back SQL integration checks passed for draft privacy (including cancelled unissued drafts), owner guards, recipient-only/idempotent claims, scheduled and expired windows, manual handover, stage attendance, exact counts/pagination and denied direct client grants. Test data was rolled back.

The new `frog-drop` function v1 is ACTIVE (`3d97d252-6e9a-4977-8cd1-fed7ff951520`), SHA256 `d7f10d94925e73617906fd005350a83cd0a7f411567bf428f392dea3a02c736d`. It verifies Firebase RS256 JWTs itself and checks the exact owner UID plus live owner membership for management. Both reward tables have RLS and service-only grants. All four RPCs are SECURITY INVOKER with service-role-only EXECUTE.

All 41 local handler/DOM groups passed, and inline app scripts parse. Next: remote CI, real signed-in fan API/security checks, then merge/Pages/browser verification. Frontend is not yet published at this checkpoint. No real reward has been issued and no existing app feature or Firebase rule was changed. Press-kit hold remains in force.

---

# Frog Drop — implementation prepared December 6, 2026

Brian approved building manual fan rewards. Prepared on `frog-drop-dec6`: private owner drafts, explicit manual issue, chosen recipient, relative or exact claim windows, recipient-only claims, manual handover/cancellation, private reward-list opt-in, membership and Frog Live fan choices, and stage attendance requirements. Admission reward types are disabled until ticket inventory is connected. No automatic giveaways, emails, spending or rewards are introduced.

All 41 local handler and DOM groups passed, including existing booking, press-kit and Frog Live checks. All inline app scripts parse. Prepared service-only RLS tables and atomic lifecycle RPCs, with row locks and server-clock enforcement. Nothing is published yet at this prepared milestone. Next: apply/verify the new schema, deploy the authenticated function, run live API checks, then merge and verify Pages. Press-kit hold stays in force.

---

# Frog Live — Brian reports working December 6, 2026

Brian reported: "Frog live features seem to be working good." This follows the request to check Owner Control Center → Frog Live — Shows & Check-ins in his signed-in Android app. Record this as user acceptance of the current Frog Live features and close the remaining owner-app acceptance check. No screenshots or individual action results accompanied this message; do not infer that every publish, cancel, delete, pagination or check-in branch was independently demonstrated.

Frog Live is published and accepted as working, supported by Brian's report and the existing deployment, live public-page, API, database, handler and DOM evidence below. No repair blocker is open. Do not restart routine testing or Firebase setup without a reported failure.

Checkpoint-only update: no application code, database records or security settings changed. No new feature has been selected in this exchange. Preserve the current app, voluntary private check-ins and manual rewards. Press-kit creation and release remain on hold pending song samples, updated photos and Brian resuming that work.

---

# Frog Live — publication verified December 6, 2026

This is the latest checkpoint and supersedes the earlier pending-publication notes below. On recovery, main already contained the Frog Live implementation; the earlier conversational recap that it was unimplemented was stale. No application behavior was changed during this verification.

## Verified in this session

- Main implementation: `20107a5184a3d2f92c35256559b70d99eb0334a7` (Publish Frog Live show management and private check-ins).
- GitHub Pages run `47684645159` completed successfully for that exact commit: https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47684645159.
- Frog Live privacy/validation CI run `47684646129` completed successfully for the same commit: https://github.com/bdougherty0269/Stickyfrog-/actions/runs/47684646129. This covers the handler/security tests, existing booking/press-kit tests and Frog Live DOM tests. Existing successful tests were not rerun without a code change.
- Independently fetched published `index.html` and `frog-live.js`: HTTP 200 and byte-for-byte matches with main. SHA256 respectively `76e8e2ac714cee177302fe21d808666cbe163357428e12c68d79f90f6ab6c176` and `1812d6a406971060ef31fa4b8dcdfa80978ef3a6be5bc768725624f147753467`.
- Cloud browser loaded https://bdougherty0269.github.io/Stickyfrog-/?v=20107a5#live and displayed Frog Live — Show Check-in, the private-sharing explanation, Sign in to check in, Create free account and Refresh shows. Initial load and a manual Refresh shows both completed with “No shows have been announced yet. Check back soon.” Controls were re-enabled after loading.
- Public `Stickyfrog-Press-Kit.pdf` still returns HTTP 404; the press-kit hold remains in force.
- No test events, check-ins, accounts or other production records were created or removed during this verification.

## Current feature and next check

Frog Live is published, including owner show drafts/publishing, enabled check-in windows, voluntary signed-in fan check-in/undo and private owner counts/fan lists. Earlier backend deployment, database and signed-in fan API evidence is retained below. One account counts once per show. Rewards remain manual; check-in does not prove admission.

Remaining live UI check: in Brian's signed-in Android app, open Owner Control Center → Frog Live — Shows & Check-ins and verify the private show form/list loads. His owner session is not available in the isolated browser, so no live owner UI interaction is claimed in this session. Owner rendering, draft creation and attendance display have DOM coverage; server ownership and storage have the existing handler/database coverage. Do not restart Firebase access setup or repeat completed backend tests without a new failure.

No new event details were supplied, so no real show was announced. Press-kit creation/release remain on hold pending song samples, updated photos and Brian resuming that work. No new paid services or automatic rewards were introduced.

---

# Frog Live deployment checkpoint — December 6, 2026

Verified recovery in this session: branch `frog-live-dec6` at `cd91efc91688953ae9d28fb97b866c60f06e63eb`; matching remote CI run `47680349707` succeeded. The earlier migration was already applied as `20261206173839_frog_live_private_checkins`; no existing events or check-ins were present. Both tables have RLS, no anon/authenticated grants, and service-role CRUD. All four RPCs are security invoker, callable only by service_role.

All 27 local handler/DOM tests passed again. Corrected a persistent "Loading shows…" placeholder and added coverage. Applied a follow-up migration that evaluates the server clock after obtaining the event lock so waiting requests cannot reuse an old check-in window. Rolled-back SQL integration checks passed for private drafts, publish/enable, duplicate-safe check-ins, consent, exact 101 attendance count, 100+1 pagination, owner count, close/end-time/cancel blocking and cascade deletion. No synthetic rows remain from these checks.

Deployed `frog-live` Edge Function v1 (`0462181f-64a8-4b0c-9b25-6eff5394a451`), active. It validates Firebase RS256 tokens itself, rejects anonymous providers, and requires the exact owner UID plus a live owner membership read for private controls. Function SHA256: `6aff8b88811796c95b3ab9cf297ee7c74641408ed89f3cfb5fadd89157ace975`.

Live HTTP verification passed using a temporary ordinary Firebase email/password account: public shows expose no attendee data or counts; every personal/owner action rejects signed-out requests; a signed-in fan cannot manage shows/read attendance; consent is mandatory; identity comes from the token despite a spoofed body UID; successful check-in and identical retry return the same receipt and one personal record; a tampered token is rejected; undo removes only the caller's check-in; direct REST reads are denied. The account and check-in were removed in cleanup. Synthetic event `57d9ac02-6c29-4d23-aacf-7316f5951ec4` was then removed; database counts returned to zero events/zero check-ins.

Remote implementation checkpoint: `a37080fc7479d26d471ced0ccc4582ae342e8782`, CI `47684406898` passed. PR #3: https://github.com/bdougherty0269/Stickyfrog-/pull/3. Follow-up clock migration applied as `20261206181530_frog_live_checkin_clock_after_lock`. Local Playwright cannot launch because the Chromium executable is missing behind its installed wrapper; use the cloud browser to verify the published page.

Still pending: publication to main/Pages, published-byte and browser verification. Signed-in owner UI has DOM/database coverage and exact-owner-UID verification, but Brian's actual owner session is not available in the isolated browser. No paid services or automatic rewards introduced; press kit stays on hold.

## Earlier prepared milestone

Brian authorized building signed-in show check-ins with an owner-only count and fan list. Rewards remain manually chosen and fulfilled. Press-kit creation and release remain on hold pending song samples, updated photos and Brian resuming that work.

Prepared on branch `frog-live-dec6`: owner show drafts/publishing and enable/close/cancel controls, public show list, signed-in voluntary check-in/undo, private paginated owner fan list and exact counts, duplicate-safe server check-in RPC and service-only tables. Check-in opens two hours before the show and closes at the owner's chosen time, only while enabled. One account counts once per show; no GPS, ticket inventory, automated reward or public fan list is added. Check-ins are self-reported and are not proof of paid admission.

All 27 local test groups pass: 10 Frog Live handler/security groups, five DOM interaction groups, and the 12 existing booking/press-kit groups. All app scripts parse. Database migration, function deployment, live API checks and Pages publication are still pending at this milestone. Main app behavior is unchanged until the tested feature is published.

# Press kit requests — deployed and verified December 6, 2026

Brian requests that Book the Band stay open without an account, while press kit requests require sign-in and are fulfilled only at his discretion. The kit itself remains on hold pending collaborative development and explicit release approval.

## Brian deferred press-kit creation — December 6, 2026

Brian said: "We can hold off on that for now, I want to have song samples and updated pictures and stuff." Do not start drafting or release the kit now. Wait for Brian to provide or choose song samples, updated photographs and other material, and to resume the creative work. The signed-in request button and private owner inbox stay available. Requests do not grant download access or trigger delivery. The choice of one combined Stickyfrog/Bare Bones kit versus separate kits remains undecided.

## Current published behavior

- Home, menu and booking page link to Request a Press Kit. Signed-out visitors see Sign in and Create free account; the request form requires an authenticated account.
- Signed-in requests use the account email and capture name, optional organization, reason and contact consent. Identity and email come from verified Firebase tokens on the server.
- Owner Control Center includes Private Press Kit Requests, status filtering, Mark reviewed, Mark sent manually, Decline, Archive, Reopen, Reply by email and confirmed Delete. Mark sent manually only changes a status; it requires confirmation and does not send or release a kit.
- Private records and rate limits have RLS enabled and no anon/authenticated table grants. Owner actions require the exact application owner UID and a live owner membership check. No Firebase rules changed for this feature.
- The PDF and all public download links remain withdrawn. No automatic fulfillment, emails, new paid services or charges were added.

## Verified evidence

- Feature commit on remote main: `0da1f8f809493d545a03f72fb68c0e3f55e802cd`.
- Pages deployment `47675999291`: completed successfully. Press-kit authentication/privacy CI `47676000158`: completed successfully. All 12 local booking and press-kit handler test groups passed.
- Published index.html and press-kit.js bytes match the committed implementation. Public Stickyfrog-Press-Kit.pdf returns HTTP 404.
- Supabase press-kit-requests function version 1 is active. Migration `20261206164904_private_press_kit_requests` is applied. Both private tables have RLS; SQL confirmed anon and authenticated roles cannot SELECT.
- Live HTTP verification created an ordinary synthetic email/password Firebase account, submitted a request and received its receipt. Identical replay returned the same reference; SQL independently found exactly one correct-user row with status new and consent true.
- Every signed-out action returned 401. The ordinary signed-in account received 403 for list/status/delete. An immediate second request returned 429 with server cooldown feedback; a tampered JWT returned 401.
- Verification request `ea587d26-206d-4e7d-b336-26387fe1dbcd`, its per-user rate key and the newly created Firebase account were removed after testing. Earlier synthetic request `d6c9774c-ebeb-4b57-999f-d102d4de7173` (APP TEST - signed-in API) remains available for Brian's owner inbox check.
- Live browser verified the signed-out press-kit gate, the free registration screen, home and booking links, and the account-free booking form with its submit button enabled. An initially cached older page showed the home screen at #press; the fresh revision URL loaded the correct screen. Do not treat that cache observation as a Firebase or permissions failure.
- Verified live request-page URL: https://bdougherty0269.github.io/Stickyfrog-/?v=press-request-1796576445#press

## Android owner inbox retrieval verified — December 6, 2026, 12:13–12:15 PM EST

Brian supplied seven Android screenshots showing the Owner Control Center shortcuts, the press-kit status menu, and successful private inbox retrieval in his signed-in app.

- Private Press Kit Requests loaded one request (latest 100): APP TEST - signed-in API, reference `d6c9774c-ebeb-4b57-999f-d102d4de7173`, status new. Its synthetic contact, organization, reason and received timestamp are visible. Mark reviewed, Mark sent manually, Decline and Archive controls are visible. The open status menu contains All requests, New, Reviewed, Sent manually, Declined and Archived.
- Private Booking Inbox loaded one request (latest 100): APP TEST - no event, reference `76b0c50e-2ab3-4a9e-82c8-51f5e04250e6`, status new, event date June 12, 2027. Reply by email, Mark contacted, Archive and Delete controls are visible.
- This verifies live authenticated owner list retrieval and rendering for both inboxes. The screenshots do not show any status change, filtered result, outgoing email or deletion. Do not mark those checks complete yet.
- Keep both synthetic records available for the next owner moderation checks. Nothing in these screenshots authorizes press-kit release or automatic sending.

## Android booking status updates verified — December 6, 2026, 12:18–12:19 PM EST

Brian supplied screenshots of the same synthetic booking reference `76b0c50e-2ab3-4a9e-82c8-51f5e04250e6` changing from new (12:15 PM) to contacted (12:18 PM), then archived (12:19 PM). This verifies live owner Mark contacted and Archive updates and their displayed results. The record retains the same synthetic contact and original received timestamp. Reopen and Delete are visible but were not demonstrated. These are booking screenshots; they do not verify press-kit Mark reviewed or any other press-kit moderation action. No outgoing email or actual booking is shown.

## Android press-kit moderation verified; Brian reports working — December 6, 2026, 12:21 PM EST

Brian said "Everything seems to be working" and supplied screenshots showing the retained press-kit test reference `d6c9774c-ebeb-4b57-999f-d102d4de7173` with Status: reviewed and then Status: archived. This verifies live owner Mark reviewed and Archive actions and their displayed results, following the earlier successful inbox retrieval. The same synthetic organization, reason and received timestamp remain visible.

A screenshot also shows the Mark sent manually confirmation: "Have you already sent the press kit yourself? This only marks the request as sent; it does not send or release anything." This verifies the prompt is displayed; no screenshot establishes a persisted sent status. Reopen, Decline and Delete controls are visible, but those actions and filtered results are not demonstrated. Brian's general report of success is recorded as user acceptance, not independent evidence for each unseen action.

Core booking and press-kit request flows are working based on live API/security tests, owner inbox retrieval, tested moderation actions and Brian's acceptance. No repair blocker is open. Do not restart testing or require repeated demonstrations of every control without a new failure. The unobserved UI branches below are optional follow-ups. Leave the retained synthetic records archived unless Brian requests cleanup.

The kit remains unreleased pending collaborative development and Brian's explicit release approval. The manual-sent prompt is not release authorization. No real kit delivery or outgoing email is shown.

## Optional checks not yet demonstrated

Verified on Brian's Android app: both private inboxes load; booking Mark contacted and Archive work; press-kit Mark reviewed and Archive work; the manual-sent confirmation appears. Not demonstrated in the supplied screenshots: a full signed-in press-kit form submission, persisted sent or declined status, filtered results, Reopen and Delete. API submission/privacy and handler validation/moderation tests already passed. These are optional additional UI checks, not an open repair or a reason to request Firebase access again. The current user-visible setup is accepted as working; the next creative step can be developing the kit together while keeping it unpublished.

The optional local Playwright smoke script could not launch because the installed browser executable was missing; cloud-browser checks and the independent live API test above supplied the stated verification. The smoke script's cleanup now supplies the same approved app Origin/Referer headers used by successful API cleanup.

# Stickyfrog recovery checkpoint — booking live; press kit on hold

## Brian's current instruction — December 6, 2026

Brian said: "Don't release a press kit yet, I would like to work on that together." The press kit must remain unpublished until Brian and the assistant develop it together and Brian explicitly approves its release. General app deployment authorization does not override this specific hold.

Withdrawal deployed: the old public press-kit download route, home PDF link, booking-form PDF link, PDF file and press-kit generator source were removed. The new press route accepts requests only. Book the Band, the private booking inbox, and all other working features are preserved. Draft material remains recoverable from prior revisions for collaborative work; no repository history rewrite is performed.

Withdrawal deployment `47674377933` succeeded. The later request-only deployment and HTTP 404 check above independently confirm the PDF remains withdrawn.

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

## Earlier signed-in owner UI checklist — retrieval now verified above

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
