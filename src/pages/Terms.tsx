import { Link } from "react-router-dom";
import { APPEALS_URL } from "@/lib/appeals";
import LegalPage, { type LegalDoc } from "@/components/site/LegalPage";

const doc: LegalDoc = {
  path: "/terms",
  eyebrow: "WardenMC · Legal",
  title: "Terms of",
  highlight: "Service",
  intro: "The terms for using WardenMC’s website, community features, Minecraft services and store.",
  seoDescription: "WardenMC Terms of Service covering accounts, community conduct, uploads, staff applications, digital purchases and support.",
  updated: "27 December 2026",
  sections: [
    { id: "about", heading: "1. About these terms", body: [
      "WardenMC (also branded Warden Network), ‘we’, ‘us’ and ‘our’, refers to the team operating this website and its community services. ‘You’ means the person using them. These terms cover wardenhq.xyz and the WardenMC services linked from it; independent third-party services have their own terms.",
      "The service operator is WardenMC, based in Australia. References to WardenMC describe the service operator and do not imply a particular company registration.",
      <>Please read these terms and our <Link to="/privacy">Privacy Policy</Link> before using the services. If you do not agree to these terms, do not use them. Nothing here removes rights that applicable law gives you.</>,
    ] },
    { id: "accounts", heading: "2. Accounts and eligibility", body: [
      "Some features require an account and a verified email address or device. Give accurate information, protect your password and verification codes, and do not share or sell your account. Contact support promptly if you suspect someone else has accessed it.",
      "You must be permitted to use the services under the laws that apply to you and meet the age requirements of any connected service you use. If you are not old enough to enter an agreement yourself, involve a parent or legal guardian before creating an account or making a purchase. Do not misrepresent your age.",
      "A linked Minecraft, Discord or Twitch account must be yours, or one you are authorised to manage. Linking an account does not grant staff privileges or ownership of another member’s identity.",
    ] },
    { id: "conduct", heading: "3. Community conduct", body: [
      <>Follow the published <Link to="/rules">community rules</Link> and any rules of the Minecraft server or Discord community you join. Do not harass others, publish private information, impersonate staff, post unlawful material, spam, distribute malicious files, or attempt to steal accounts.</>,
      "Do not bypass access controls, exploit the website or servers, manipulate reviews or followers, or use cheats where the relevant server rules prohibit them. Report security concerns privately to support rather than exploiting them or exposing other users’ data.",
    ] },
    { id: "content", heading: "4. Your content and uploads", body: [
      "You retain ownership of content you submit. Only upload material you own or have permission to share, including clips, images, plugins, posts and reviews. Obtain appropriate permission before sharing another person’s personal information, voice or image.",
      "By submitting content, you give us a non-exclusive permission to store, process, display and deliver it as needed to operate the features you use, including previews and share links for content you list publicly. This permission does not transfer ownership to us or authorise unrelated use of your content.",
      "Public content may be viewed, linked or copied by other people. Removing it from WardenMC may not remove copies, search results or previews held by others. We may restrict or remove content that breaks the rules, infringes rights or creates a safety risk.",
    ] },
    { id: "downloads", heading: "5. Plugins and external services", body: [
      "Plugins and other downloads may be provided by independent creators and are subject to their stated licences. Check compatibility, permissions and licensing before use, and back up your server before installing software. A listing is not a guarantee that a file is suitable, secure or error-free.",
      "External download destinations, Discord communities, Twitch streams, YouTube videos and other linked services are operated by third parties. Their terms and privacy practices apply when you use them. WardenMC is not responsible for changes those providers make to their own services.",
    ] },
    { id: "store", heading: "6. Store and digital purchases", body: [
      "Read the item description, base price and any stated conditions before ordering. Currency conversions are estimates; the product’s base currency remains the order currency. The current store uses a staff-assisted order request: placing an order ticket does not by itself confirm payment, acceptance or delivery.",
      "Do not send card numbers, banking credentials or passwords through tickets or chat. Staff should confirm the payment arrangements and delivery details before you pay. Digital ranks and benefits do not give you ownership of the network or permission to ignore its rules.",
      "If an item is missing, defective or not as described, contact support with the order details. Refund, cancellation and other consumer rights depend on applicable law and the purchase terms supplied before payment. These terms do not impose a blanket ‘no refunds’ rule or exclude mandatory consumer protections.",
    ] },
    { id: "applications", heading: "7. Staff applications and support", body: [
      "Submitting an application does not guarantee a position, payment or access to staff tools. Provide truthful answers and do not include information that is unnecessary for the application. Successful appointments and any separate working arrangements must be confirmed by the team.",
      "Applications and support requests may be shared with authorised reviewers, including through email and Discord notifications. They are not intended as public posts. Use the appropriate form and avoid submitting passwords, verification codes or sensitive documents unless the team has explained a necessary, secure way to provide them.",
    ] },
    { id: "moderation", heading: "8. Moderation and access restrictions", body: [
      "We may warn, restrict, suspend or remove accounts or content to enforce the rules, investigate misuse, protect others or comply with law. Where practical and appropriate, we will explain the restriction. We may act immediately where a safety or security risk requires it.",
      <>If you believe a moderation decision is wrong, use <a href={APPEALS_URL} target="_blank" rel="noopener noreferrer">Ban Appeals</a> or the <Link to="/support">Support Centre</Link>. A paid rank does not prevent moderation, and moderation does not remove any mandatory rights relating to a purchase.</>,
    ] },
    { id: "availability", heading: "9. Availability and changes", body: [
      "Services may be interrupted by maintenance, outages or third-party failures. Features, server worlds and community events may change. We do not promise uninterrupted access, permanent storage or a particular game outcome; keep your own copies of important uploads and files.",
      "We may update these terms when the services or legal requirements change. The date above identifies this version. Material changes should be brought to users’ attention; any additional notice or consent required by law still applies.",
    ] },
    { id: "liability", heading: "10. Responsibility and your legal rights", body: [
      "You are responsible for how you use the services and for the content you submit. To the extent permitted by law, we do not guarantee that community content or third-party software is accurate, compatible or free from faults.",
      <>Nothing in these terms excludes liability that cannot legally be excluded, including fraud and mandatory consumer protections. Where the Australian Consumer Law applies, your consumer guarantees cannot be excluded by these terms. See the <a href="https://www.accc.gov.au/consumers/buying-products-and-services/consumer-rights-and-guarantees" target="_blank" rel="noopener noreferrer">ACCC’s consumer rights guidance</a>. Any dispute is subject to the laws and courts that have authority under applicable law; these terms do not require you to give up statutory rights.</>,
    ] },
    { id: "minecraft", heading: "11. Minecraft affiliation", body: [
      "WardenMC is an independent community. It is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft. Minecraft and related names belong to their respective owners.",
    ] },
    { id: "contact", heading: "12. Questions and complaints", body: [
      <>For account help, purchase problems, content complaints or questions about these terms, contact the WardenMC team through the <Link to="/support">Support Centre</Link>. Include the relevant username, page or order reference, but never your password or verification codes.</>,
      <>If you cannot sign in to the Support Centre, you can contact the team through our <Link to="/discord">Discord community</Link>. Ask staff for a private conversation rather than posting personal information in a public channel.</>,
    ] },
  ],
};

export default function Terms() { return <LegalPage doc={doc} />; }