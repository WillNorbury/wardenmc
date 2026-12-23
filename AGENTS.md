# Project architecture
<!-- LOVABLE:BEGIN -->
- Ban appeals reuse the existing ban_appeals table and Admin inbox; /appeal redirects to /ban-appeals so existing notifications stay valid.
<!-- LOVABLE:END -->
- MaintenanceScreen is presentation only; MaintenanceGate keeps config/bypass checks.
- Community clip playback uses ClipPlayer with browser video playback and shared design-system controls; gallery previews stay muted and lightweight so watch controls never appear on every thumbnail.
- The signed-in store reuses store_items and the existing staff-assisted cart checkout; rank prefixes stay on distinct cart lines and are included in order tickets, while currency conversion is display-only and checkout retains the product's base currency.
- Retired Admin sections must be removed from the section type, registry, navigation and renderer together; old tab links fall back to the dashboard without deleting saved records.
- Public punishment pages use only the existing GET player lookup; bulk records and mutation actions remain admin-only to preserve current access boundaries.
- Community clips use a private video bucket; playback links come only from the clip-playback-urls function for listed clips in the uploader folder, and direct storage access stays uploader-only.
- Mount the custom pointer once at app level through a body portal, with theme-token effects and native fallbacks for touch and text editing, so it cannot block clicks or disappear behind dialogs.
- Warning execution passes an explicit outcome to the shared log/visibility classifier, because the warning success symbol is also used for usage errors and cannot determine success alone.
- The public bot directory and moderation registration consume the browser-safe Discord command catalog, so command names, options and permission metadata stay consistent without exposing server credentials.
- Slash commands defer privately; public results post a follow-up and delete the private original (ephemeral state is fixed).
- Live announcement drafts are client-only Admin tools with per-account explicit browser saves and escaped HTML exports; never route them through app email sending because stream announcements are marketing.
- Discord status panels are service-only per-channel records; signed Manage Server interactions configure a validated Minecraft address, fetched only via the fixed mcsrvstat provider and refreshed by the authenticated presence keepalive without a new polling job; NULL addresses preserve legacy website panels.
- Support uses the existing private ticket and message tables and Admin ticket inbox; a dedicated authenticated submission function validates, saves and sends one fixed owner notification, while database triggers validate and rate-limit all insert paths.
- The Support Centre request cards prefill the existing supported ticket topics and subjects; published FAQ content is reused, so the presentation does not introduce parallel report or appeal storage.
- Profile appearance previews never write browser storage; only successful preference saves commit them, and profile exit restores saved appearance. Palette tokens live in global CSS and are hydrated from private account preferences on sign-in.
- Personal themes store validated hex colors in private preferences; the theme color module converts them into root CSS tokens and computes contrasting foregrounds, never accepting user CSS.
- Discord rules messages and slash-command replies share one formatter and read published website rule sections, so both channels stay consistent.

- Profile photo uploads use the existing public `plugin-screenshots` media bucket under each authenticated user ID; storage ownership rules already restrict writes to that folder, and public profile images need public URLs.
- WebM profile photos become a still PNG frame before upload (photos render as images).
- Organization membership management policies use `is_org_owner(org_id)` rather than directly reading `organizations`, so ownership checks remain valid when organization table permissions are restricted.
- Organization directory, profiles and owner settings reuse `organizations` and `organization_members`; canonical links use `/organization/:slug` with `/org/:slug` aliases, so existing project and member links remain valid without parallel storage.
- Server-side notifiers call `send-app-email` with the project's own key, and that function trusts an exact match of it as well as a `service_role` JWT claim, because newer API keys are not JWTs and the JWT-only check silently rejected every bulk send.
- `discord-presence-keepalive` is REST-only; never open a gateway session there (per-minute Identify exhausts Discord's limit). Real presence needs one persistent external client.
- Images the site displays are imported from `src/assets` as real files, not Lovable CDN pointer JSON, because the preview server answers `/__l5e/assets-v1/...` with the app HTML instead of the image.
- Public WardenBot status reads ongoing issues through `get_public_active_uptime_incidents` and fails closed on lookup errors, so missing outage data cannot become an operational result.
- WardenBot is a monitored service on the public status page: the uptime checker treats it as up only while Discord accepts the bot's stored credentials, because a serverless heartbeat cannot prove gateway presence, and skips the service instead of recording an outage when no token is saved.
- Per-server custom reply commands live in `discord_custom_commands` (service-role only) and are registered as Discord guild commands by REST at creation time; the interactions handler answers them only as a fallback after every built-in and admin-configured command, so a custom command can never shadow WardenBot's own commands.
- External dashboards edit a server's reply texts only through the `discord-reply-texts-api` edge function, which requires the caller's own Discord OAuth token and verifies with Discord that they own or manage that exact guild before any read or write; never accept a client-supplied user or guild claim without that check.
- Per-server Welcome/Reaction Roles/AutoMod settings live in `discord_guild_module_settings` (service-role only, keyed by guild_id + module) and are edited by external dashboards only through the `discord-modules-api` edge function, which requires the `x-dashboard-secret` shared secret and verifies with Discord (bot token) that the given user ID owns or manages the given guild; AutoMod saves also sync Discord's native Auto Moderation rules so enforcement works without a gateway session.
- The signed-in member dashboard at `/dashboard` reuses the existing profile, applications, tickets, streaks and upload panels rather than adding parallel storage; `src/test/removed-routes.test.ts` lists only routes that are absent from `src/App.tsx`, so restoring a route means removing it from that list.
- The site has no top bar: navigation, account, language and cart live in `AppSidebar`, whose footer renders `AccountControls`; `App.tsx` supplies the mobile-only `SidebarTrigger`, so pages use modest top padding (`pt-8`–`pt-12`) and must not reintroduce a fixed header.
- The welcome intro video mounts inside the site shell below the device-verification gate, so it can never cover the sign-in screens or the Admin console; its watched flag lives in the member's private preferences merged over their saved object, because the preference writer replaces the whole object.
- Profiles use `/@name` via `/:handle` routes (Router can't match `@` mid-segment); UserProfile 404s non-`@` handles; `/user/:slug` redirects.
- Admin verification reuses profiles.verified and its protected trigger; save reads back the flag so denied changes cannot appear successful.
- External plugin download links open only via `openExternalPluginLink` (http(s) + visitor confirmation) so pages never silently send downloaders offsite.

- Clip share pages are capped static HTML generated from public listed clips before dev/build; video metadata uses the listed-only streaming GET mode of clip-playback-urls (never expiring signed URLs in HTML), and Copy link falls back for clips not yet published.
- Application aliases use application_types.custom_path with unique, local, unreserved addresses; preserve existing routes and server forms to avoid replacing pages.
- Profile banners are optional https image links in `profiles.banner_url`, uploaded to the same per-member public media folder as profile photos; profile clip shelves link to the existing `/clips?clip=` viewer rather than embedding a second player.
