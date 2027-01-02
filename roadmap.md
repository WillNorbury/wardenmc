# WardenBot /verify (2027-01-02)
- [x] Dashboard API module, /verify command and registration; registered on the production bot, live API checks pass (42 global commands, none lost), 595 tests pass.
- [ ] Test bot: waiting for DISCORD_TEST_APPLICATION_ID, DISCORD_TEST_BOT_TOKEN and DISCORD_TEST_PUBLIC_KEY (form closed without values); then set its interactions address and register /verify there.
- [ ] Try /verify in a real Discord server once the dashboard saves a role.
- [ ] Dashboard (bot.warden.rip, separate project) needs its Verify settings screen.

# Required Discord on applications (2027-01-02)
- [x] Require a Discord username on every application form, including DupeH staff; four regression checks, 31 related tests and the full suite (567 passed, 2 skipped) pass. Published changelog ed9815cf-ae29-45cf-b706-10df716029ec.
- [ ] Announce changelog ed9815cf-ae29-45cf-b706-10df716029ec on Discord — returned 401; requires staff sign-in.

# Email sender setup (2026-12-30)
- [x] Configure notify.wardenhq.xyz and deploy app-email preview, all shared senders, account emails and diagnostics; preserve message IDs, content options and changelog email restrictions. Full suite: 563 pass, 2 skipped.
- [ ] Sending awaits domain DNS verification; monitor More → Emails. No real email sent during setup.
- [ ] Announce changelog 564c3e0c-0926-48cd-9127-e7d32f55a76e on Discord — returned 401; requires staff sign-in.

# Official WardenHQ logo (2026-12-29)
- [x] Replace old website logos and browser/phone icons with the user-supplied crown WardenHQ logo; desktop/phone home, Forums, command directory and sign-in logo checks pass. Published changelog 7e601a95-0d7e-4d39-a072-f46ba64f963a.
- [ ] Announce logo changelog 7e601a95-0d7e-4d39-a072-f46ba64f963a on Discord — returned 401; requires staff sign-in.
- [x] Replace opening, ending and website captures in the New Year video with the official logo; revised 60-second video is on the preview homepage. Desktop/phone playback, pause/resume, ending seek and reduced-motion checks pass; existing logo changelog updated. Discord announcement still returns 401 and waits on staff sign-in. Profile picture/banner and server listing icon were substituted only in the video; their saved website images are unchanged.

# New-device verification email fix (2026-12-29)
- [x] Fix successful transactional email responses so new-device codes remain valid and post notifications report delivery correctly; regression test, full suite and four function deployments pass.
- [ ] Announce changelog 05fd7e02-1d91-4683-8b57-ec931b05d952 on Discord — returned 401; requires staff sign-in.

# New Year video remake (2026-12-29)
- [x] Replace the homepage New Year video with the WardenHQ version ending on wardenhq.xyz; desktop/phone playback, pause/resume, ending seek and reduced-motion checks pass. Published changelog 76c48f1d-16ce-4730-8ad7-fd85f1386555. Store scene is labelled Design preview; full uninterrupted watch-through not performed.
- [ ] Announce video-remake changelog 76c48f1d-16ce-4730-8ad7-fd85f1386555 on Discord — returned 401; requires staff sign-in.
- [x] Rename the WardenMC server directory listing to WardenHQ.

# Security fixes (2026-12-28)
- [x] Owner-only member email changes and owner-level roles; server-set dates on posts, plugins, releases, server listings, organizations and profiles; verified sign-in for plugin favorites. Checked live in a rolled-back database run; all tests pass.
- [ ] Announce changelog 4e3a8b71-2284-4b7f-9b73-6bee61e16063 on Discord — needs staff sign-in.
- [x] The "Lovable" account intentionally keeps its admin role (owner decision).

# Website domain links
- [x] Move public website, clip-sharing, sitemap, email and bot links to wardenhq.xyz; keep old origins accepted and operational game, Discord and email addresses unchanged. 97 focused tests and desktop browser checks pass; live functions deployed; custom domains await DNS.
- [ ] Announce domain-links changelog 4d0e0303-6f79-4b3f-97cc-166357942258 on Discord — returned 401; requires staff sign-in. Changelog emails remain disabled.

# Current announcement policy

Changelog emails are disabled, including all pending email retries below. Pending Discord announcements still require staff sign-in.

- [x] Disable changelog email announcements in Admin and both live sending paths; subscriber, test and direct template requests return no-send results. 18 tests pass; build OK.
- [ ] Announce Discord-only changelog 58b66d25-013b-4f08-8756-4c630220ca17 on Discord — returned 401; requires staff sign-in.

# DupeH Media application
- [x] Add /dupeh/media with a required channel or portfolio link, DupeH reviewer alerts, navigation and sitemap. 41 related tests and desktop/phone browser checks pass; both alert handlers deployed. No real application or reviewer alert was submitted.
- [ ] Announce DupeH Media changelog da80637c-38cb-45b8-b871-7bcecde8757d on Discord — returned 401; requires staff sign-in. Changelog emails remain disabled.

# Roadmap
- [ ] Announce news-delivery-status changelog 84ec69e4-9c86-48cc-9f72-b55f79db9a3c — Discord returned 401; requires staff sign-in.
- [x] Add DupeH Home, Support, Status and Applications to the sidebar; desktop and phone link/navigation checks and build pass.
- [ ] Announce DupeH sidebar changelog 807c63a9-bec7-4727-b29f-1de82214c8c2 — Discord and email returned 401; requires staff sign-in.
- [x] Remove Minecraft chat, SkywarsSMP (and its apply form), punishments and ban appeals; link appeals to https://appeals.warden.rip; skywars869's Staff card reads “DupeH Founder”; suggest what else to remove. Desktop/phone checks and build pass; saved records kept. 3 older test failures remain (Gmail-draft and device-verify test fixtures).
- [ ] Announce removals changelog 4d6fc28f-0f8a-4260-a5b5-66d56b2a42ee — requires staff sign-in.
- [x] Add profile-linked /watch Twitch player, live/broadcast links, Twitch chat and Warden comments/replies. Desktop/phone navigation, reload, invalid links and public broadcasts checked; 10 tests and typecheck pass; review clean. Temporary member comment/reply saves and cross-broadcast, impersonation and blank-comment denial verified and test rows removed. Twitch iframe playback itself not confirmed in headless browser.
- [ ] Announce Twitch-watch changelog 66a818fa-3c7f-4c5c-90df-a809f38dde06 — Discord and email refused 403 for test member; requires staff sign-in.
- [x] Clip share links now open the clips viewer at /clips?clip=<id> with comments, likes and replies; the published share page keeps its clip-specific Discord preview and redirects origin-relative, the in-app /clip-share route redirects too, and a clip outside the page's most recent load loads directly. 12 clip tests and build pass; desktop and phone checks confirm the redirect, intact preview metadata, the copied share address and a safe unavailable state for unknown ids.
- [ ] Announce clip-share-redirect changelog c780e754-9a37-4e07-8ff7-264df7298f34 — email and Discord returned 401; requires staff sign-in.
- [x] Copy link now copies the dedicated clip share address (https://warden.rip/clip-share/<id>.html) instead of the /clips?clip= viewer; static share pages regenerated for all listed clips and an in-app /clip-share/:clipId route covers clips whose page is not published yet. 21 clip tests and build pass; desktop and phone clipboard checks confirm the copied address, static page serves 200 with its clip marker, unknown id shows a safe unavailable state.
- [ ] Announce clip-share-link changelog 9d1761bb-34f1-4ec1-847e-cb59ec0da33c — email and Discord returned 401; requires staff sign-in.
- [x] Add Recently live to linked member profiles using recent public archived Twitch broadcasts, with thumbnails, dates and watch links. Real WillNorbury broadcast and desktop/phone tabs/display pass; linked channel without broadcasts, unknown/invalid channel denial and error/retry/empty states verified. All 16 related tests and build pass; review clean.
- [ ] Announce recent-broadcasts changelog 9775469e-f128-4e7d-9890-d7fcc6277b53 — email and Discord returned 401; requires staff sign-in.
- [x] Start opened clips automatically through the shared watch player; keep thumbnails paused and muted, retry muted when automatic sound is blocked, and preserve manual controls. All 16 related tests and build pass; real playable clip gallery and related-selection autoplay plus pause/resume verified on desktop and phone.
- [ ] Announce clip-autoplay changelog d4c4629b-b220-4a39-a800-afde2aae9b3c — email and Discord returned 401; requires staff sign-in.
- [x] Replace homepage video with approved silent 60-second New Year website tour: 1920×1080 H.264, 19 page areas, fireworks/confetti and 2027 ending. Sample frames reviewed; desktop/phone playback, seek to ending, pause/resume, 16:9 and reduced motion pass; tests and build pass. Store is labelled Design preview; full real-time watch-through not performed. Christmas decorations remain unchanged.
- [ ] Announce New Year tour changelog 8a323345-1173-4508-80a2-744a42db5689 — email and Discord returned 401; requires staff sign-in.
- [x] Replace the homepage Christmas video with the approved silent 15-second Home/Discover/Network/Clips tour and Warden Christmas ending; desktop/phone playback, pause/resume, 16:9 framing and reduced-motion checks pass.
- [ ] Announce longer-tour changelog c63d0166-c2d1-434f-81eb-c0546d5190c9 — email and Discord returned 401; requires staff sign-in.
- [ ] Announce Christmas-video changelog 4f015690-6153-42a5-b995-906f1019b835 — email and Discord returned 401; requires staff sign-in.
- [x] Fix device-verification recovery: signed claims plus explicit account token validation, clear expired-session message, visible loading and stale-error removal on sign-out. 10 tests and build pass; review clean; real preview rejects invalid session but recovery and Sign out verified.
- [ ] Complete a fresh real member sign-in after session rejection — existing preview session still returns 401; requires user sign-in, verification not bypassed.
- [ ] Announce sign-in recovery changelog 19eeac84-3b58-4cf2-be57-5cb168282cac — email and Discord require staff sign-in.
- [ ] Announce Christmas-theme changelog 70e8f337-d9e5-41fd-b979-dbaceeb65f1a — email and Discord returned 401; requires staff sign-in.
- [x] Add Christmas decorations with falling snow and “Merry xmas!”; desktop, phone, snow toggle, reduced motion and menu checks pass.
- [x] Create and place silent 8-second Christmas motion-graphics homepage video; real asset autoplay, muted loop, pause/resume, phone 16:9 framing and reduced-motion checks pass.
- [x] Correct update links to use visible numbers in website, email and Discord; browser list/detail/reload/homepage and UID compatibility checks pass, announcement tests pass and senders deployed.
- [ ] Announce numbered-link correction ebcf6261-8197-441a-8ae5-167df1e36414 — both senders returned 401; requires staff sign-in.
- [ ] Announce link-fix changelog aa8ff38e-f6d4-4278-8013-ae92f77a61b2 — Discord and email returned 401; requires staff sign-in. Previously delivered messages were not modified or resent.
- [x] Previous link update (superseded by numbered links above): Make Discord, email, homepage, list and adjacent update links open stable /changelog/<entry-id> details with published-only targeted lookup and numbered compatibility. Live entry/reload/number/list/homepage checks and 12 tests pass; build and review clean; both senders redeployed.
- [ ] Announce DupeH status changelog 35c14f90-4a24-43c3-8f01-8d1200e0f63b — announcement endpoints require staff sign-in; saved published entry, no duplicate attempts.
- [x] Add /dupeh/status with DupeH-only checks and outages, home links, reserved address and sitemap; monitor confirmed dupeh.minehut.gg using the existing uptime job. Desktop/phone and failed-lookup browser checks, 28 tests and build pass; review clean. Monitoring deployed; no first scheduled DupeH check observed yet.
- [x] Deliver checked Admin source ZIP with 136 files, resolved local dependencies, SHA-256 manifest and integration/data-export notes. No private records or secret files included; not a standalone portal.
- [ ] Export all Admin-accessible saved records without authentication/security credentials — full-database export must be started by the owner in Lovable and includes password hashes; a filtered export waits on specifically named tables/columns. No saved records exported or transferred.
- [x] Add clip comment replies and like/heart/laugh reactions with same-clip thread validation, own-reaction permissions and public totals. Build and 15 tests pass; live comment loading and fixture thread/reaction/phone checks pass.
- [ ] Verify real signed-in comment/reply/reaction saves — unit interaction tests pass; browser check used fixtures and signed-out live reads, not a real member write.
- [ ] Announce comment-interactions changelog 02170d65-1a7b-4906-8a03-a29d0007f8ae — Discord and subscriber senders returned 401; requires staff sign-in.
- [x] Restyle /clips gallery and inline watch view to match the supplied YouTube references; preserve uploads, comments, likes, deletion and sharing. Build and 12 upload/share tests pass. Real gallery loads; fixture-video browser checks cover playback, mute, speed, recommendations, direct-link reload, back, search and phone overflow.
- [ ] Verify signed-in clip uploads, deletion, likes and comments in the new layout — requires a member session; no real submissions or deletions made.
- [ ] Announce clip-layout changelog ffebb053-aaea-46d5-bd40-d3f89b4615b3 — Discord and subscriber senders returned 401; requires staff sign-in.
- [x] Apply the approved Netherite-style Discord changelog layout with Warden Network branding, category above linked title, readable bullets, full-update link and footer. Shared sender deployed in both functions; 11 tests and build pass; delivery safeguards unchanged.
- [ ] Verify a real Discord announcement and send changelog 9921d05b-c58c-4ffa-9681-d8745a6ca43e to Discord/subscribers — both endpoints returned 401 without a staff session. No delivered entries reposted.
- [x] Keep profile tabs at /@name; tab buttons and Home shelves switch in place, Staff affiliate links use the base profile, old tab addresses redirect. Browser tabs/redirect/reload checks and 24 related tests pass.
- [ ] Announce profile-address changelog 80f3ac88-7bae-4fac-aab8-4d83a3b06356 — Discord and subscriber senders returned 401; requires a signed-in staff session.
- [x] Channel-style member profiles with banner, Home/Clips/Posts tabs; public view checked on desktop and phone.
- [ ] Verify banner upload and Customize profile while signed in as a real member — not exercised (no member session).
- [ ] Confirm subscriber emails for changelog 1a4297ff-047e-4573-86ae-16ac441ce610 — request timed out after 150 seconds; do not retry before checking, to avoid duplicates. Discord delivery confirmed.
- [x] Add named closed-application messages and optional protected custom addresses in Admin; 44 related tests pass, real temporary-Admin saves and duplicate/reserved-address rejection verified, browser checks pass for DupeH, Staff, custom closed/open links and sign-in return. Review clean. Temporary application records removed.
- [ ] Confirm application-update subscriber emails for changelog 20b47624-8b66-4eb7-b33d-3409c6f61632 — notification request timed out after 150 seconds; delivery remains unconfirmed and must be checked before retrying to avoid duplicate emails. Discord delivery confirmed.
- [ ] Verify custom-address editing in the requester’s signed-in Admin screen — control tested in isolation and real Admin-authorized saves verified, but the full protected Admin screen was not exercised.
- [x] Combine full content into Information & Support, Network, Staff & Applications and Account & Store with selectable views. Browser checks cover legal and FAQ views, server joining/Lifesteal, staff/application directory, cart/checkout and the store sign-in gate; compatibility tests preserve ticket parameters and anchors.
- [ ] Verify signed-in profile saving, application submission, support submission and a real order through the combined views — requires a member session; no real submissions or purchases were made.
- [ ] Announce cleanup changelog ab3e2f5f-fd84-4417-84bd-50054f11b6eb — both Discord and email senders returned 401 and require a signed-in staff session.
- [x] Remove Hall of Fame, Famous Streamers and Creator Hub; combine Community/Yapin links into Discover and Team biographies into Staff. Old combined-page links forward, deleted pages show 404, navigation and sitemap are updated; phone and desktop browser checks and 48 related tests pass; latest build is OK. The full suite additionally found one unrelated Gmail-draft fixture failure (its isolated handler removes the optedOutUserIds import).
- [x] Remove disconnected Vote Links, Player Tiers, Seasons, Events, Site Pages and Features Admin editors; preserve records, useful operational tools and member-dashboard memberships. Menu and retired-link regression tests pass; real signed-in Admin menu remains unchecked because no requester preview account is available.
- [ ] Announce cleanup changelog 075e3265-533a-4e3b-9db5-969d11220c0d — Discord and email senders require a signed-in staff session.
- [x] Keep Terms and Privacy desktop contents visible while scrolling; browser checks confirm both lists stay at the top and section links work, with phone contents preserved. Build passes.
- [ ] Announce scrolling-contents changelog 29cc708a-23dc-4a81-956e-f376df66eb69 — Discord and email senders require a signed-in staff session.
- [x] Add WardenMC Terms at /terms and Privacy Policy at /privacy with aliases, footer/legal links and sitemap entries. Operator: WardenMC, Australia. Desktop/phone section and cross-link checks, 13 navigation tests and build pass.
- [ ] Announce legal-pages changelog 2c1a123a-905a-4e4a-a1bd-2703f3f18580 — Discord and email senders returned 401 and require a signed-in staff session. Legal content needs the operator’s professional review before reliance.
- [x] Match all 16 screenshot staff ranks on /staff and in Admin role choices; three regression tests, phone/desktop navigation checks and build pass. New ranks added without changing assignments or write protections.
- [ ] Verify role assignment in the real signed-in Admin and announce changelog 8fa26984-f300-41b9-8abc-553bc9703066 — no matching requester preview account; Discord and email senders need a staff session.
- [x] Restyle /staff after the Netherite reference with Warden staff, rank navigation, skin cards, and an application link; desktop and phone checks pass, build OK.
- [ ] Announce staff directory changelog e4973390-3759-4746-9655-1c59965348fe — Discord and email senders require a signed-in staff session.
- [x] Correct all three Admin changelog email result messages: lost responses are unconfirmed, partial sends are warnings, and confirmed refusals retain their reason. Four regression tests pass; sending logs confirm accepted emails followed by a limit. No emails retried.
- [ ] Verify corrected messages in the user's signed-in Admin; live email sending was deliberately not repeated. No new email announcement attempted while sends are limited.
- [x] Show the entire Admin panel in a pop-out over the homepage with a non-scrolling Menu/Close strip. Sample-content phone and desktop browser checks confirm menu selection, Close and Escape; five navigation tests pass. Real signed-in Admin remains unverified.
- [ ] Announce Admin window changelog 91165d73-618f-4081-a001-9d989c1a648b — both Discord and email senders need a signed-in staff session.
- [x] Add Back to website to the Admin heading and sidebar; navigation test confirms return home without signing out, build passes.
- [ ] Check Admin exit on the user's signed-in phone and announce changelog 9658940f-26a0-4b9e-9507-a5b49d6f58b0 — no matching preview account is available; Discord and email senders need a signed-in staff session.
- [x] Make the phone sidebar button clearly labelled Menu, with a solid background, larger touch target and safe-area placement; phone open/close/navigation/scroll and desktop sidebar checked in the browser.
- [ ] Announce phone-menu changelog 0efc920d-c658-4b60-acb5-39ffb77ccd1d on Discord and by email — both senders require a signed-in staff session; entry is published in Admin → Changelog.
- [x] Retire 4Dupe, RoxxMC and EclipseSMP routes and joining-directory links; retain SkywarsSMP and Lifesteal, check sitemap and route regression tests.
- [ ] Announce server-page retirement changelog 64c3b05b-f12b-4c32-9b8e-5a013cc6ceb8 on Discord and by email — both senders require a signed-in staff session; entry is published in Admin → Changelog.
- [x] Dedicated clip share pages with real thumbnail, video metadata, listed-only streaming playback and Copy link fallback; 12 tests pass and browser playback/copy verified. Generated before dev/build; publish required for the new public share pages.
- [ ] Deliver clip-sharing changelog 250d12ac-050d-4a82-9bd4-b17dce89b2bf to Discord and subscribers — both endpoints returned 401; requires an authorized staff session.
- [x] Fix both email delivery findings: post-reply notifications again default to on unless the member opted out, and staff contact/ban-appeal replies may reach guest addresses without reopening unrelated arbitrary-recipient templates. Five regression tests plus 27 related tests pass; both functions deployed and both findings resolved. Changelog 4f10ea34-772e-47ef-8a57-56c9b8b94283 posted to Discord and subscriber email sends confirmed.
- [x] Admin → Send Email "Single recipient" (Direct) now accepts any confirmed site account's address instead of only the sender's own; the same registered-account rule now covers BCC copies through one shared lookup. Five function tests pass, build OK; deployed function live check returned 400 "That address is not a confirmed site account" for an outside address and accepted the confirmed test account's address. Failed sends now report the service's own reason (live check returned "rate_limited" where it previously said only "Edge Function returned a non-2xx status code"). Temporary test account removed.
- [ ] Confirm the workspace email allowance — sends are being rate limited (rate_limited events at 03:30, 03:33, 03:35 and 03:56 UTC on 2026-12-08); retry a Direct send after the wait and confirm it reaches a member.
- [ ] Confirm this change's changelog email delivery — notify-changelog has timed out or returned 401 on earlier entries; do not resend without checking delivery.
- [x] Fix selected private staff-status lookup finding: applied scoped function; real staff self-check passes, ordinary-member and anonymous denial integration tests pass, build OK; marked only that finding fixed. Temporary roles removed. Changelog 99fa2def-c882-422f-87cc-944773ca25b2 delivered to Discord.
- [x] Two plugin-page external download findings fixed: outside links now need visitor confirmation showing the destination site. The related server finding (external link returned by the file lookup) stays open.
- [ ] Post changelog 73e7a496-9c0a-44d3-bfd6-15a2d72a04e7 to Discord and email — both senders refused without a staff session this turn.
- [x] Rebuilt /subscribe and /unsubscribe pages (signed-in, one click; sitemap updated). Signed-out view verified in browser; signed-in click not exercised (device verification).
- [ ] Post the subscribe-pages changelog entry to Discord and email — needs a staff session.
- [ ] Make the ~20 remaining screens show the real server error reason instead of the vague one.
- [ ] Fix selected arbitrary admin-email finding — awaiting approval to make custom emails to arbitrary recipients owner-only, retaining automatic transactional notifications.
- [ ] Confirm privacy-fix changelog 99fa2def-c882-422f-87cc-944773ca25b2 email delivery — notification timed out; do not resend without checking delivery.
- [x] Set SkywarsSMP address to skywarsmp.warden.rip in server directory and joining-guide default; saved guide already matched. Seven tests and build pass; both pages display it and copy button clipboard matches. Changelog de14441e-c730-4697-9a6b-07340ad135fc delivered to Discord; temporary access removed.
- [ ] Confirm server-address changelog de14441e-c730-4697-9a6b-07340ad135fc email delivery — notification request timed out; do not resend without checking delivery.
- [x] Add Admin → Users → Edit member manual verification switch using existing protected profile flag; 5 tests pass, build OK, real temporary admin saved true/false and ordinary member self-verification remained false. Test admin access removed. Changelog a2ba0610-7c69-4dca-9ec2-e88bdd45f87d published and Discord delivery confirmed.
- [ ] Verify Admin verification switch visually and confirm changelog a2ba0610-7c69-4dca-9ec2-e88bdd45f87d email delivery — device verification unavailable in test browser; notification request timed out. Do not resend without checking delivery.
- [x] Add PNG pointer upload, preview and default reset inside Profile Appearance, preserving the on/off switch and explicit saves. Verified real authenticated storage upload and 64×64 image read-back; removed test image. Pointer and preference tests pass; build OK. Published changelog 3a145a24-54e9-4116-a4a8-09099b83be0b.
- [ ] Verify PNG selection/save through Profile and confirm changelog notification 3a145a24-54e9-4116-a4a8-09099b83be0b — device verification blocks the Profile screen; notify-changelog request was canceled and delivery is unconfirmed. Do not resend without checking delivery.
- [x] Send published changelogs through the private Discord webhook as embeds; deployed sender and notification integration, added Admin save/publish delivery and per-entry claims. Backfilled all 188 missed entries oldest first; Discord confirmed message IDs and database read-back shows zero pending entries or claims. Five embed/rate-limit/error tests pass. Release 52bbd582-a574-4d95-b381-d01870ced149 posted via notify-changelog and emailed to 38 recipients with no failures; live repeat skipped without sending and anonymous caller denied 401. Frontend publication hook requires republishing; signed-in Admin remains blocked by device verification.
- [x] Add a saved custom mouse pointer toggle in Profile → Appearance, reusing private preferences and appearance preview/save/discard; tests cover default, disabled reload, unsaved restoration, account reset and native pointer behavior. Build OK. Published changelog 4225e961-97c6-43bf-9707-fc6253bbacd6.
- [ ] Verify the pointer toggle through signed-in Profile and email changelog 4225e961-97c6-43bf-9707-fc6253bbacd6 — preview sign-in verification blocks Profile; notification returned 401 because no staff session is available.
- [x] Rechecked approved SEO findings against cd23a3cc: all nine foundation checks are current and passing, with no failing findings to fix. Older full-review results remain stale; the two previously corrected homepage metadata findings await a full rescan.
- [x] Fix seven active security findings: owner-only permission writes, server-verified support sessions, fail-closed device verification, direct-byte restricted downloads, public-only pinned MySQL destinations and changed-destination credential protection. Deployed five functions; all 312 tests pass, production dependency scan reports no known vulnerabilities, basic security scan passes, and nine SEO foundation checks pass. Live temporary-account checks verified forbidden/allowed permission saves, hidden support data, denied self-verification, private plugin bytes, and immediate script withdrawal. Fixed the nonexistent Skript owner-column lookup. Punishment lookup now works for Notch; its old login-failure report was stale. Changelog a51276b9-ae0b-4726-a011-3a78d277a410 published; 39 notifications queued, none failed. Test files, records and roles removed.
- [ ] Verify a full emailed-code member sign-in and protected-page access — temporary test email cannot receive codes; requester must complete sign-in in the preview. Code and database denial checks pass; no real email-code confirmation was performed. Republish the app to activate frontend/dependency and generated MCP changes; backend protections are already deployed and manifest extraction passed.
- [x] Give skywars869 (Discord ID 1384337259108630598) SkywarsSMP application Discord alerts and application-management access. Existing account 4f65e079-e955-4cf4-b4ad-d117dc6f1b7e already has admin/manager roles and Admin → Applications access, so no roles changed. Added and deployed a SkywarsSMP-only extra Discord recipient with duplicate protection; three recipient tests and four route tests pass. Changelog d7958976-f116-4ce8-8385-1e562f3d1fb1 published and emailed to 38 subscribers with none failed. No test Discord DM or signed-in review action was performed.
- [x] Add /skywarssmp joining-information page and staff editing at /admin?tab=skywarssmp; play.warden.rip and /joinqueue SkywarsSMP are editable. Public copy controls, real staff save/public read-back/restoration and public content access verified; temporary staff role removed.
- [ ] Verify the SkywarsSMP Admin form visually and email changelog d62371a2-fdb1-4460-83aa-79dfc6463fe9 — Admin remains behind device verification; notification requires staff sign-in.
- [x] Add /skywarssmp/apply as a dedicated SkywarsSMP staff application, with its own category, sign-in return, application-card link and sitemap entry; four route tests pass, build OK, public route and custom link verified.
- [ ] Verify the signed-in SkywarsSMP form and email changelog c8781e94-b361-44e3-b270-02d02c024ff3 — the test member stopped at device verification; notification returned 401 and requires staff sign-in.
- [x] All Users now opens a Gmail draft with subject, message and BCC; deployed recipient preparation retains exact-owner access, confirmed-account and suppression checks, without sending or recording delivery. 30 tests passed, build OK; deployed anonymous call denied 401.
- [ ] Verify Gmail draft through the real owner Admin button and notify changelog 027a467b-63ef-4f1d-827d-ac493a417c61 — no owner session is available; preview redirects to sign-in, notification returned 401. Published changelog exists; nothing was sent.
- [ ] Email security restriction changelog 699b7127-a55f-4ba9-81a9-787323c73eee — notification returned 401; requires a valid staff session. Do not resend earlier changelog notifications without checking delivery.
- [x] Applied and deployed the four approved security restrictions: saved Discord announcement channel, caller-only auth test email, service-only verified paid-plugin approval with revocation, and server-resolved website download links. 25 tests pass, build OK; real temporary member denied before approval (403), downloaded approved file (200), denied after revocation (403); staff unsafe email rejected (403), malformed announcement rejected (400) without sending. All test records/roles removed; only the four selected findings marked fixed. Changelog 699b7127-a55f-4ba9-81a9-787323c73eee published. Admin buttons remain unverified behind device verification; paid approvals are manual through trusted backend tools, not automatic checkout.
- [x] Fix six of twelve selected security findings: authenticated uptime execution and replacement managed five-minute schedule (09:20 scheduled request 200, anonymous request 401), staff-only private webhook events, own-appeal recipient lookup, publication-filtered plugin/mod totals, and storage-uploader/plugin-bound staff file verification. Four functions deployed; 38 tests pass, build OK, ownership-verified live download 200; mismatched legacy uploader denied. Existing data unchanged. Two selected warnings ignored as intentional owner-only LiteBans query editor and deduplicated saved-reply notifications. Changelog 5b48ed36-9562-45d0-8c29-4586fff987db published; email attempt 401, delivery blocked by staff session.
- [x] User approved all four remaining selected restrictions; completed above. No existing buyer records were inferred or changed. Earlier live member appeal/forged-alert checks remain mocked-only; managed scheduled uptime execution verified 200.
- [x] Sweep Discord registration callers, guild setup, custom commands, rules publishing, dashboard reply/module APIs, bot invite/test, role sync, status maintenance and all three live Discord jobs. No public database function registers commands. Fixed combined guild/global failure isolation and per-guild network exception continuation; deployed, 80 tests pass, build OK, normal and unavailable-guild sync both return 200 with 41 global commands. Permissions, saved settings and sent records unchanged. Changelog 551063c5-8673-44e9-98e3-7276d1c653fd published; 36 notifications queued, none failed. Admin button verification and the earlier changelog email remain blocked/unverified as recorded below.
- [x] Separate normal Discord command sync from explicit guild /about registration; 35 tests pass, build OK, deployed authenticated sync returns 200 with 41 registered commands and no guild requests; changelog 1169fe1f-eb2b-418b-8cf5-c6d9f1982528 published. QA 6dfd779b-58fb-5ad7-8287-59bf88de680c fixed.
- [ ] Verify Discord sync button in Admin — signed-in preview stayed on its loading screen; deployed authenticated endpoint is verified. Confirm changelog 1169fe1f-eb2b-418b-8cf5-c6d9f1982528 email delivery — notification request timed out, delivery unverified; do not resend without checking for duplicates.
- [x] Sweep owner database editor/navigation, executor/parser, retired SQL migrations, separate LiteBans tools/health checks, console/dashboard imports and bridge service. Fixed both unsafe import-meta env casts; import crash no longer occurs, 24 tests pass, live owner read returns a row. Changelog 4844a6c1-6d96-4de8-a9ce-e060961b1080 emailed to 36 recipients, none failed. Permissions, saved settings and settled records unchanged.
- [x] Replace owner Database tool request with deployed exact-owner data-only executor; arbitrary SQL stays revoked. 24 tests and build pass; real owner read/insert/update/delete/read-back verified and temporary records removed. Changelog e61ba3f4-466b-4973-9703-df3edec5f0a3 published; 36 notifications queued, none failed.
- [ ] Verify owner Database tool displayed result and resolve QA d39f227c-dc5a-58c7-a66e-28ebc74c8771 — shared import crash fixed; the real owner session now reaches device verification and needs its emailed code. Deployed data operations verified; gate must not be bypassed.
- [x] Add owner-only /about and dashboard settings; deployed three functions, registered/read back in all four servers, 60 tests pass. Shared command execution verified against live Discord and deployed settings API: owner rejection, first-use selection, saved-channel reuse, channel changes, wrong-server rejection and mention suppression. Temporary private channels removed; original settings restored. Changelog 0d295b03-642d-4a99-a1cf-34f65c98f502 published.
- [ ] Confirm /about through an owner-triggered signed Discord interaction — no Discord user session is available in this sandbox; live bot REST execution is verified, not an actual slash-command click.
- [ ] Email /about changelog 0d295b03-642d-4a99-a1cf-34f65c98f502 — notify-changelog returned 401; needs staff sign-in.
- [x] Add Follow user to member/staff right-click menus using existing follows; 27 tests pass and build OK. Public member/staff menus verified with current-source browser checks; changelog b4a0760d-20b8-4e50-a5d0-b600a475c7ff published.
- [ ] Verify real signed-in right-click follow and profile read-back — restored preview session leaves the site shell blank; public profile lookup also did not render during the browser check. Changelog notification attempted but canceled; delivery unverified.
- [x] Sweep right-click behavior: read 56 routed screens, 26 pop-up consumers, shared controls, gates and media; fixed separate-root coverage, modal dismissal, image-preview Escape and nested fullscreen placement. Current-source browser checks and 28 tests pass, build OK. Private pop-ups remain code-reviewed only; preview cached old modules during validation. No permissions/settings/settled records changed. Changelog 7e67b17f-5ceb-4067-8746-d6fa5a175140 published.
- [ ] Email sweep changelog 7e67b17f-5ceb-4067-8746-d6fa5a175140 — notification returned 401; staff sign-in required.
- [x] Add a working site-wide right-click menu: page/link/selection copying, new-tab links, Go to destinations, Back/Forward/Reload and dismissal verified in the browser; native editing, Shift-right-click and touch fallback preserved; 23 tests pass, build OK. Changelog 554ba2ca-73a9-4dd3-9c83-f110314235da published.
- [ ] Email right-click menu changelog 554ba2ca-73a9-4dd3-9c83-f110314235da — notification returned 401; staff sign-in required.
- [x] Add blank Hall of Fame (/hall-of-fame) and Creator Hub (/creator-hub) pages; direct links, refresh, metadata and blank canvas verified, four route tests pass, sitemap updated, build OK; changelog 0c3ae3ae-b297-4400-88d0-11d10c2b45e4 published.
- [ ] Email blank-pages changelog — notification returned 401; staff sign-in required.
- [x] Replace sign-out-based switching with saved signed-in sessions, account-menu selection, Add account, identity validation and account remount/reload isolation; 14 tests pass, Add account desktop/phone verified, build OK, changelog 7a0c87db-f029-466d-b6be-d7722021b3d4 published.
- [ ] Verify switching between two real signed-in accounts — requester has no matching account for managed preview sign-in; needs preview sign-in. Changelog email returned 401 and needs staff sign-in.
- [x] Restore /ban-appeals with existing private appeal storage, staff inbox, legacy /appeal alias, navigation and sitemap; real anonymous submission and saved pending record verified, test appeal removed, desktop/phone checked, four route tests pass, build OK. Changelog bd7b5791-68e2-4f22-9bef-90e93569f9e2 published.
- [ ] Verify signed-in appeal history and email restored-page changelog — no matching requester account for preview session; notification returned 401, requires staff sign-in.
- [x] Add /forums with a readable "How to apply for staff" topic credited to Will Norbury, sidebar/community links and sitemap; browser opening and refresh verified, four route tests pass, build OK. Changelog 127b4623-ebdf-482b-9617-296ceae2a2fa published.
- [ ] Email Forums changelog — notification returned 401; staff sign-in required.
- [ ] Confirm preview-address fix changelog email 4a36676f-4817-45fe-b39a-050d8bb0b37b — corrected notification request canceled; delivery unverified.
- [x] Fix Twitch linking editor return-address rejection — exact observed preview origin added; regression fails before/pass after, six tests pass, deployed start request returns 200 with Twitch authorization URL. Real consent still requires the member.
- [x] Keep Google as the only social sign-in button; retain email/password.
- [x] Add member-owned Twitch linking to Profile — client linked with offline access, authenticated function deployed, encrypted storage created; eight tests and build pass; Google-only screen and safe callback verified, signed-out API rejected with 401.
- [ ] Verify real Profile Twitch link/reconnect/unlink — no auth account matches the requester for managed preview sign-in; needs member sign-in and Twitch consent. Ensure the Twitch application registers https://connector-gateway.lovable.dev/api/v1/app-users/oauth2/callback.
- [ ] Email Google/Twitch changelog 11066e5c-c04a-40b6-8ca8-7f8cc82034a7 — notification returned 401; staff sign-in required.
- [x] Permit Auronplay and Rubius lookups; ten tests pass including both pages' channel lists, deployed; Auronplay status and Rubius clips return 200, browser shows Auronplay offline with no 403. Changelog 3423b16f-c3d2-4f8c-badc-688a4430f028 published.
- [ ] Send Auronplay/Rubius changelog email — notification returned 401; staff sign-in required.
- [x] Fix Twitch status and clips rejection for Famous Streamers and the third Live channel; seven allowlist tests pass, deployed, Kai status and Ibai clips return 200, browser confirms Kai player mounts and Ninja offline state with no 403 requests. Actual embedded video playback not verified. Changelog 72e5e38d-1349-4c05-9ba3-323abf35ab84 published.
- [ ] Send streamer fix changelog email — notification returned 401; staff sign-in required.
- [x] Create blank FamousStreamers.tsx at /famous-streamers without sidebar/content; enable Apple, Microsoft and Lovable using existing profiles. Nine tests pass, desktop/phone buttons and blank route verified; all three providers enabled. Changelog e23f0124-ce6c-4954-ab51-0c5964a9d35d published.
- [ ] Send social sign-in changelog email — notification returned 401; requires staff sign-in.
- [x] Apply the uploaded ECLIPSE presentation to /auth, preserving authentication handlers; seven existing tests pass, build OK, desktop/phone form controls verified via a temporary latest-source preview because the running preview served cached Auth code. No live account signup or password-reset email was sent.
- [ ] Confirm auth-design changelog email delivery — notification returned 401; staff sign-in required. Published entry 8e70872b-ed04-451e-9aeb-6a1280ea819a.
- [x] Replace maintenance presentation with the uploaded template; existing controls preserved, desktop/mobile and light theme verified without enabling live maintenance. Published changelog bd840bed-ee48-4130-8493-4dac5407baf0.
- [ ] Confirm maintenance changelog email delivery — notification request was canceled; delivery unverified.
- [x] Add the uploaded welcome tour for new members: plays once on first visit after signing up, remembered per account in private preferences, skip/close/escape available, hidden on sign-in and Admin screens; five intro tests pass, build OK, signed-in desktop check confirmed playback, skip and no repeat after reload; changelog d8fdbbd7-c7d7-4bde-9a03-0eb0300ffe0e emailed to 33 subscribers, none failed. Supabase asset URLs are unusable in preview (they return the app HTML), so the clip lives in `public/`.
- [ ] Tell the user the tour file has no audio track, so it cannot play with sound as they chose; ask whether to keep it silent or re-export with music.
- [x] Refresh /clips with custom controls and a polished watch layout; sample-video play/pause/mute/speed and phone layout verified, five clip tests pass, build OK. Listed-only playback security reconfirmed and finding resolved; changelog ad3a1aed-a72c-4e61-8874-01f71317b0aa published. No real community clips available for playback verification.
- [ ] Confirm refreshed clip-player changelog email delivery — corrected notification request timed out; delivery unverified.
- [x] Restore signed-in /store with VIP ($9.99 USD), custom rank ($19.99 USD), prefix customization and currency estimates; cart/checkout connected, nine tests passed, signed-out desktop/phone gate verified, build OK; changelog de6e5a23-9d7a-43d7-b816-266632275233 published. Private /store intentionally excluded from sitemap.
- [ ] Verify signed-in store add-to-cart and real order submission — requester has no matching auth account for preview sign-in; tests cover prices, access and prefix order serialization.
- [ ] Send store changelog email — staff sign-in required.
- [x] Remove obsolete Wiki, Gallery and Quizzes Admin sections and unused files, preserving saved records and current tools; 20 tests passed, build OK; changelog 79647ad7-eaff-4d50-9655-04e730dc0fd0 published.
- [ ] Verify Admin cleanup signed in and email its changelog — requester has no matching auth account for preview sign-in; notification returned 401.
- [x] Restore /punishments and /punishments/:player with existing player lookup, navigation and sitemap; live Notch search, tabs and refresh verified, four route tests passed, build OK; changelog 1d0eb2fb-80ce-4cea-b975-d677447839f9 published.
- [ ] Email punishments changelog — notification returned 401; requires staff sign-in.
- [x] Restrict community clip playback to listed videos with matching uploader folders, preserving everyone's viewing access as requested; migration applied.
- [x] Add /clips with authenticated uploads, public gallery, built-in playback, navigation and sitemap; nine tests passed, build OK, public empty page and fixture video playback/shared link verified. Published changelog ab2e5ded-a9f6-4ada-9aef-027c1857d45b.
- [ ] Verify a real signed-in clip upload and deletion — requester has no matching auth account; sign in to the preview for the end-to-end check.
- [ ] Email clips changelog — notification returned 401; requires staff sign-in.
- [x] Restore organization directory, profiles, owner settings and navigation; signed-in creation, save, read-back, refresh and legacy alias verified; seven tests passed, build OK. Published changelog b578094b-095e-4bb5-9675-512e93163413.
- [ ] Confirm organization changelog email delivery — notification timed out; delivery remains unverified.
- [x] Add a site-wide Warden mouse pointer inspired by wardenmc.lovable.app; verified hover, click ripple, navigation, native text editing, touch fallback and reduced motion; build OK. Published changelog 1a2996b7-10d3-4677-bf25-d4a7ff85d0c4.
- [ ] Confirm mouse-pointer changelog email delivery — notification attempt timed out without a result; delivery remains unverified.
- [x] Correct successful /warn action classification and public visibility without treating warn permission/usage failures as successes; 26 tests passed, build OK, interactions deployed. Real Discord retry still needed.
- [ ] Email warning-log changelog bfc5e210-4f8d-4a69-9898-7984f3f6bd3b — attempted notification returned 401; staff sign-in required.
- [x] Restore handler-selected Discord reply visibility while retaining immediate private acknowledgements; 51 regression tests passed, build OK, discord-interactions deployed, unsigned requests still rejected.
- [ ] Confirm restored public and private replies in Discord — requires the user's real signed slash-command interaction; mock transport tests verify routing but not Discord rendering.
- [ ] Email public-replies changelog d73d8fed-f1f9-4e71-ab03-0465f6a7ff4c — notification attempted, returned 401; requires staff sign-in or Send in Admin → Changelog.
- [x] Move page content clear of the fixed top bar (server, partner, profile, plugin-settings pages) so the back link is clickable instead of hitting the logo; verified in a test browser that the link sits below the bar and opens /servers.
- [x] Publish and email the "Back link no longer hides under the top bar" changelog (entry 3a3dedeb-513b-44f4-9002-846f7f293a52); 25 subscribers queued, none failed.
- [x] Restore /dashboard as the signed-in member screen (profile, roles, streaks, Minecraft link, applications, uploads, servers); route, sidebar entry and guard tests in place; signed-in render verified in a test browser.
- [x] Send the "Member dashboard is back" changelog email (entry 7f3c1a92-4b6e-4d18-9a5f-2c8e6d0b4173); 25 of 26 subscribers queued, wardenmc@warden.rip rejected as before.
- [ ] Confirm /nick with a real signed Discord interaction — awaiting the user's retry in Discord; synthetic tests cannot generate Discord's signature.
- [x] Add /bot/commands and /community, navigation and sitemap; search, refresh, community links and desktop/phone views verified.
- [x] Publish this update's changelog (5234a5f9-f11a-450a-b6bb-9a791a473052); 25 subscriber notifications queued, none failed.
- [x] Per-server Welcome/Reaction Roles/AutoMod modules: settings table, discord-modules-api (x-dashboard-secret + Discord-verified Manage Server), native AutoMod sync on save, 14 model tests pass, wrong/missing secret returns 401, DB round-trip verified, changelog published (id f5e2c196-0e1a-4854-bf6c-c72abc2eb449).
- [ ] Send bot modules changelog email — blocked by missing staff session; notify-changelog needs Send in Admin → Changelog.
- [ ] Verify discord-modules-api happy path with a real guild — needs a real server ID + manager user ID from the dashboard project.
- [ ] Welcome/goodbye sending and reaction-role grant/remove need a live gateway connection (bot is REST-only); only AutoMod is enforced today, via Discord native AutoMod.
- [x] Per-server custom reply commands (/addcommand, /removecommand, /commands): 16 model tests pass, functions deployed, 41 commands registered with Discord, DB round-trip verified, changelog emailed to 24 subscribers (wardenmc@warden.rip rejected as before). Real in-Discord /addcommand run not exercised from chat.
- [x] Redesign /support as the Player Support Centre with four request options, existing private tickets and published FAQs; six support tests pass, desktop/phone public views checked without overflow or runtime errors.
- [ ] Verify redesigned Support Centre ticket submission signed in — blocked because the requester has no matching account for managed preview sign-in.
- [ ] Send Player Support Centre changelog email — blocked by missing staff session; published entry e2547ee3-b2a8-4222-9d7f-43466433fa83 is ready in Admin → Changelog.
- [x] Add an Admin live announcement draft editor with preview, browser saves, copy and download controls; 7 workflow/safety/navigation tests passed, build OK; no sending or automatic detection.
- [ ] Verify the live announcement editor in signed-in Admin — blocked because no preview session could be minted for the requester; sign in to the preview to complete the visual check.
- [x] Add WardenBot to the public status page as a tracked service; live check returned HTTP 200, page row and details panel verified.
- [x] Fix WardenBot ongoing issues lookup; deployed endpoint checked, outage/failure tests passed, submitted UI verified with fixtures (preview served previous source).
- [ ] Email ongoing issues fix announcement — blocked by missing staff session; notification returned 401, published entry is ready in Admin → Changelog.
- [x] Stop WardenBot’s excessive gateway connections; deployed REST-only refresh, authenticated refresh returned 200, 12 tests passed, public offline status verified, changelog published.
- [ ] Restore continuous WardenBot online presence — blocked by persistent external hosting; the currently saved token successfully authenticates with Discord, so replacement is not currently required.
- [ ] Email connection safety announcement — blocked by missing staff session; notification returned 401, published entry is ready in Admin → Changelog.
- [x] Add required IP to /status setup; real Discord panel creation, repeat setup, changed IP and refresh verified.
- [x] Add and register /status setup; real Discord create/read/repeat/refresh verified and temporary channel removed.
- [ ] Send Discord status setup announcement emails — blocked by missing staff session; published entry is ready for Send in Admin → Changelog.
- [x] Add Support page with stored questions, team replies, navigation, sitemap and end-to-end verification; owner notification send confirmed and test entries removed.
- [ ] Send personal theme creator announcement emails — notification attempted; email service rejected all 24 sends.
- [x] Add personal theme color editor and verify custom theme saving and reset.
- [x] Add profile theme presets, explicit saving, and unsaved preview reset; verify and announce.
- [x] Replace website rules and update the Discord /rules command
- [ ] Sync existing Discord rules message — blocked by the current account's admin-only permission; use Rules → Sync to Discord from an admin account
- [x] Changelog emails: let Founder / * ranks send them
- [x] Plugin downloads use real file storage (verified working)
- [x] WardenMC theme on main public pages (admin/dashboard pages later)
- [x] Live page channel picker is now a plain row of push buttons (name only, selected one highlighted); three buttons verified in a test browser, clicking switches the stream, phone layout wraps cleanly, build OK; changelog d4413dcd-8902-4c64-b114-c68f0557eeff emailed to 33 subscribers, none failed.
- [x] reCAPTCHA on sign-in/sign-up
- [x] Add an owner-only per-version plugin manifest editor; show the latest manifest on Plugin Detail. Owner saving, public read-back and anonymous version reads verified; 15 tests and build pass; changelog ec6b2440-94d5-483b-a2d1-c4765efb678b published.
- [ ] Click through the manifest editor with a verified owner session — the temporary test account was blocked by device verification; owner data saving and public display were verified separately.
- [ ] Email manifest changelog ec6b2440-94d5-483b-a2d1-c4765efb678b — notify-changelog returned 401 because no staff preview session was available.
- [x] Send the manifest changelog and two earlier missed entries through the existing private Discord webhook; three delivered, none remaining, no duplicates; temporary test access removed.
- [x] Retired the site top bar on every page: navigation, account (profile/admin/switch/add/sign out), language and cart now live in the side menu footer via AccountControls, phones open the menu from a corner button, page top padding tightened, Navbar.tsx deleted with its footer links moved; 4 new navigation tests plus 338 existing tests pass, build OK, live checks show no top bar and a working phone menu. Changelog 09d1ba15-8a6e-47d5-a039-553d8410e293 emailed to 41 subscribers and posted to Discord; two earlier missed entries backfilled.
- [ ] Minecraft Chat: owner adds Lifesteal/Lobby Discord channel IDs in Admin → Minecraft Chats, then test a real message both ways.
- [x] DupeH staff application at /dupeh/apply (shared staff form with SkywarsSMP, listed on /apply, in sitemap); route tests pass, card link and signed-out redirect checked in a test browser. Signed-in submission not tested.
- [ ] Announce changelog 9720665e-8be9-4c39-900b-971e9ad70ac3 (DupeH applications) on Discord and by email — needs a staff session; use Admin → Changelog.

- Changelog "Account and email security tightened" is saved; its Discord and email announcements need a signed-in staff account (Admin → Changelog). Signed-in password change with the new current-password field is unchecked in a real session.

- [x] Add /dupeh/support and DupeH Pages in Admin for /dupeh and subpages; 55 tests pass (including draft creation, publication and denied saves), desktop/phone routes checked, build OK. Admin saving tested with simulated responses, not a signed-in live Admin session.
- [ ] Send DupeH pages changelog 6915d77d-afc7-4af6-a7ab-009f90ef76d2 to Discord and subscribers — both returned 401; requires a signed-in staff session in Admin → Changelog.

- [x] Add dedicated DupeH Support Admin inbox at /admin/dupeh-support, durable network tagging, shared reply/close controls and scoped member ticket lists; 65 tests and build pass, public desktop/phone routes checked, deployed submission rejects unsigned requests, review clean. Live staff reply and close were not exercised; tests used simulated records.
- [ ] Announce DupeH Support inbox changelog dcee1ccc-6a3e-4edc-ace5-907aa08f3361 — Discord and subscriber functions returned 401; requires staff sign-in in Admin → Changelog.
- [ ] Announce security changelog f2a9a95f-e2b0-482b-8e3f-1bdf115c379c — not sent to Discord or subscribers; the senders require a signed-in staff session.
- [ ] Announce privacy and safety changelog 80219a7e-6c25-4352-87c7-15f88bde9756 on Discord — returned 401; requires staff sign-in.

## Rename WardenMC -> WardenHQ (2026-12-28)
- [x] Rename the 4 WardenMC profiles (display name + in-game name) to WardenHQ
- [x] Replace every WardenMC mention in site code, static files, email templates and edge functions (41 files; split WARDEN+MC markup in Footer and AppSidebar fixed too)
- [x] Replace WardenMC mentions in database content (23 changelog entries, 14 site pages, 5 site settings, 1 post, 1 news item, 1 application type, 4 profile bios, 3 email sender labels)
- [x] Change the main account's sign-in email to wardenhq@warden.rip
- [x] Regenerate sitemap + clip share pages, run full test suite (558 passed), deploy 9 affected functions
- [x] Publish changelog entry 62ef743c-4a64-408b-aed2-a78b52331111 + Discord announcement (message 1587070832734118031)
- Note: kept unchanged on purpose - yapin.gg/invite/wardenmc (third-party invite), wardenmc-sync gateway property, migration filenames/journal, old applied migrations
