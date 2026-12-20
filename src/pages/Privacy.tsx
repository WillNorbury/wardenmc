import { Link } from "react-router-dom";
import LegalPage, { type LegalDoc } from "@/components/site/LegalPage";

const doc: LegalDoc = {
  path: "/privacy",
  eyebrow: "WardenMC · Legal",
  title: "Privacy",
  highlight: "Policy",
  intro: "What WardenMC collects, what is public, why we use information and how to contact us about your privacy.",
  seoDescription: "WardenMC Privacy Policy explaining account data, public content, applications, cookies, visitor analytics and connected services.",
  updated: "20 December 2026",
  sections: [
    { id: "scope", heading: "1. Who this policy covers", body: [
      "This policy describes the WardenMC website and related community features, also branded Warden Network. WardenMC’s operating team is responsible for the information it collects through these features. Independent Minecraft servers, plugin creators and external websites may have their own policies.",
      "The service operator is WardenMC, based in Australia. References to WardenMC do not imply a particular company registration. This policy describes our practices; it is not a certification of compliance with every privacy law.",
      <>For privacy questions or requests, contact the team through the <Link to="/support">Support Centre</Link>. Our <Link to="/terms">Terms of Service</Link> explain the rules for using the services.</>,
    ] },
    { id: "information", heading: "2. Information you provide", body: [
      "Account information includes your email address, authentication details, account identifier and profile information you choose to add, such as your display name, photo, Minecraft username, bio and linked social accounts. When you use Google sign-in, we receive the account information needed for sign-in and may use your Google name and photo to fill an otherwise empty profile.",
      "Community information includes posts, comments, reviews, follows, reactions, clips, uploaded files, organisation memberships and other content or interactions you create. Public-facing features display the relevant profile and content information to other visitors.",
      "Private submissions include staff applications, support tickets, appeals, replies and staff-assisted order details. These can include your contact information, answers, evidence and purchase selections. Do not include passwords, banking credentials or unnecessary sensitive information.",
    ] },
    { id: "technical", heading: "3. Security and service records", body: [
      "We use account and device records to verify sign-ins, recognise trusted devices and protect restricted features. These include a browser device identifier, user-agent information, verification records and session information. Service and moderation records may also contain account identifiers, action details, timestamps and request information needed to investigate errors or misuse.",
      "The sign-up screen records sign-up views and completions in WardenMC’s own service records with a session identifier held in session storage. This is separate from Lovable’s visitor analytics described below.",
      "Email delivery records can contain recipient addresses, template details and delivery or failure status so the team can manage notifications and investigate delivery problems.",
    ] },
    { id: "purposes", heading: "4. Why we use information", body: [
      "We use information to create and secure accounts, display the content you publish, operate community and Minecraft-linked features, process applications and requests, coordinate orders, send relevant messages, moderate misuse and troubleshoot the service.",
      "Where applicable data-protection law requires a legal basis, the relevant basis depends on the purpose: providing a service you request, legitimate interests in security and running the community, complying with legal obligations, or consent where required. You may withdraw consent for optional activities without affecting processing that already occurred lawfully.",
    ] },
    { id: "public", heading: "5. Public content and private requests", body: [
      "Public profiles, staff listings, posts, reviews, published listings, organisation pages and listed clips can be viewed by visitors and may appear in search engines or shared-link previews. Only publish information you are comfortable sharing publicly. Other people may keep copies even if the original is removed.",
      "Applications, support conversations, order tickets and appeals are intended for you and authorised staff or reviewers, not the public. Application information is sent in staff email and Discord alerts. DupeH applications are also emailed to the designated WillNorbury and skywars869 accounts and sent by Discord DM to the designated reviewers. Do not assume information submitted to an application remains only on the website.",
      "Minecraft Chat retrieves messages from configured Discord channels and sends messages you submit to the corresponding channel. Your messages and associated identity can therefore be visible to participants on both services.",
    ] },
    { id: "analytics", heading: "6. Visitor analytics", body: [
      "Our published site uses Lovable’s visitor analytics. It uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. It records pages visited, where visitors came from, country, browser, operating system and device type, time on page, page loading speed, errors, and clicks on buttons and links.",
      "We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn’t identify you.",
      "Detailed data is kept for 90 days and daily summaries for a year. The editor preview is not counted. This cookie-free analytics does not mean the rest of the site stores no account data or browser information.",
      <>Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable’s privacy policy</a> explains how it handles it.</>,
    ] },
    { id: "storage", heading: "7. Cookies and browser storage", body: [
      "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
      "The site also uses browser storage for sign-in sessions and saved account switching, trusted-device identification, cart items and discount selections, appearance and pointer preferences, language choices and recently viewed items. Some preferences are also saved to your account. These records are separate from visitor analytics and can include personal or account-related information.",
      "Google Translate uses a language cookie and the site stores your language choice. Connected services and embedded media may use their own cookies or storage. You can manage browser cookies and site data in your browser settings; clearing them may sign you out, empty your cart or reset preferences. Shared-device users should sign out and remove saved accounts when finished.",
    ] },
    { id: "providers", heading: "8. Hosting and connected services", body: [
      <>Lovable Cloud provides the site’s account services, stored records, uploaded files and server functions. Lovable’s managed email service receives recipient addresses and message content to deliver account, application, support and subscription messages. See <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable’s privacy policy</a>.</>,
      <>Google services used here include Google sign-in, reCAPTCHA on authentication forms, hosted fonts, Google Translate and YouTube embeds where shown. Your browser connects to Google for these features. Google’s documentation explains that partner sites and embeds can send the page URL and IP address and that Google may set or read cookies. See <a href="https://policies.google.com/privacy?hl=en-US" target="_blank" rel="noopener noreferrer">Google’s Privacy Policy</a> and its <a href="https://policies.google.com/technologies/partner-sites?hl=en-US" target="_blank" rel="noopener noreferrer">partner-sites explanation</a>.</>,
      <>Discord receives information sent through bot interactions, linked-account features, channel messages and reviewer notifications. The site also loads a Discord-link overlay script from leave-to-discord.vercel.app; loading it connects your browser to that host. Its separate data practices have not been verified. Discord’s handling of information is described in its <a href="https://discord.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</>,
      <>Twitch players, chat and clip embeds connect your browser to Twitch. Optional profile linking stores the account connection information needed to show your linked Twitch identity and maintain that connection; Twitch is not used as a website sign-in method. Twitch explains its cookies and browser storage in its <a href="https://legal.twitch.com/en/legal/cookie-notice" target="_blank" rel="noopener noreferrer">Cookie Notice</a>.</>,
      "External plugin downloads, profile images and Minecraft skin images may be served by third-party hosts. Your browser contacts those hosts when their resources load or you open an external link. Their own policies apply; we have not verified every external provider’s data practices. Providers may process information outside your country; this policy does not promise a specific storage country for all services.",
    ] },
    { id: "sharing", heading: "9. Other disclosures", body: [
      "Information is available to the people who need it to operate the relevant service, including authorised staff and designated reviewers. Public information is shared through the public features you use. Service providers receive information needed to provide hosting, sign-in, communications and connected functionality.",
      "We may need to disclose relevant information to comply with a lawful request, protect people’s safety, investigate abuse or establish or defend legal claims. This policy does not grant permission to make private submissions public for unrelated purposes.",
    ] },
    { id: "retention", heading: "10. Retention and security", body: [
      "Retention depends on the record and its purpose. Account information, uploads, applications, support and moderation records are kept as needed to operate the service, resolve requests and meet legitimate security or legal needs. Apart from the visitor analytics periods above, this policy does not promise a fixed deletion schedule that has not been established.",
      "We use sign-in checks, verification and access restrictions to protect information, but no online service can guarantee absolute security. Deletion requests may require removal from multiple systems, and lawful retention, delivery logs, backups or copies held by other users or external services may limit immediate erasure.",
    ] },
    { id: "choices", heading: "11. Your choices and privacy requests", body: [
      <>You can edit available profile settings and email preferences in your account. Use <Link to="/unsubscribe">Unsubscribe</Link> to stop optional update emails. Essential account, security or request-related messages may still be sent where needed. Optional Twitch linking can be managed in Profile.</>,
      <>Depending on applicable law, you may have rights to access, correct, delete or receive a copy of your information, object to or restrict certain uses, or withdraw consent. Request help through the <Link to="/support">Support Centre</Link> and state what you need. We may need to verify your identity without asking for your password. You may also contact the relevant privacy regulator where local law provides that right.</>,
      <>If you cannot sign in to make a request, contact staff through our <Link to="/discord">Discord community</Link> and ask for a private conversation. Do not post personal information in a public channel. Browser privacy controls can limit third-party cookies or block external embeds, although some features may stop working.</>,
    ] },
    { id: "children", heading: "12. Young people and policy changes", body: [
      "Young users should involve a parent or guardian where local law or a connected service requires it, and avoid sharing unnecessary personal information publicly. A parent or guardian concerned about a child’s information can contact the team through support.",
      "We may update this policy when features, providers or practices change. The date above identifies this version. Material changes should be brought to users’ attention, with additional notice or consent where required by law.",
    ] },
  ],
};

export default function Privacy() { return <LegalPage doc={doc} />; }