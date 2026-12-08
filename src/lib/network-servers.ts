export type Pair = { title: string; text: string };
export type Gamemode = {
  slug: string;
  name: string;
  tagline: string;
  about: string;
  ip?: string;
  stats: { label: string; value: string }[];
  gameplay: Pair[];
  howToPlay: string[];
  features: Pair[];
  faq: { q: string; a: string }[];
};

const base = (name: string, slug: string) => ({
  stats: [
    { label: "To join", value: "Free" },
    { label: "Whitelist", value: "None" },
    { label: "Mods needed", value: "None" },
  ],
  faq: [
    { q: `What is the ${name} server address?`, a: `The address will be posted here soon. Open Minecraft, go to Multiplayer, click Add Server and paste it in.` },
    { q: `Is ${name} free?`, a: `Yes. ${name} is free to join with a legitimate Minecraft account and no whitelist.` },
    { q: "Do I need mods?", a: "No. Everything runs on the server, so you join with a normal Minecraft client." },
    { q: "Where can I get help?", a: "Join the Discord or open a ticket on the Support page and staff will help you out." },
  ],
});

/** Network servers. Add an `ip` once known to show the copy-address button. */
export const GAMEMODES: Gamemode[] = [
  {
    slug: "4dupe", name: "4Dupe", tagline: "Duplication-enabled survival.",
    about: "Survival where duplicating items is part of the game. Stack up, build big and outplay everyone else.",
    ...base("4Dupe", "4dupe"),
    gameplay: [
      { title: "Dupe your way up", text: "Duplicating items is allowed, so resources pile up fast and the real race is what you do with them." },
      { title: "Build without limits", text: "With materials everywhere, go big: mega bases, farms and builds that would take months elsewhere." },
      { title: "Fight for the top", text: "When everyone is geared, skill decides who wins every fight." },
    ],
    howToPlay: [
      "Join, grab some starter resources and learn the dupe methods that work on the server.",
      "Use your growing stockpile to gear up, build a base and team up with friends.",
    ],
    features: [
      { title: "Allowed duping", text: "Duplicating is part of the game, not a bannable exploit." },
      { title: "PvP", text: "Fully geared fights where skill matters." },
      { title: "Community", text: "Events and updates announced in the Discord." },
    ],
  },
  {
    slug: "skywarssmp", name: "SkywarsSMP", tagline: "Sky islands survival multiplayer.",
    about: "Survival multiplayer up in the sky.",
    ...base("SkywarsSMP", "skywarssmp"),
    ip: "skywarsmp.warden.rip",
    gameplay: [], howToPlay: [], features: [],
  },
  {
    slug: "lifesteal", name: "Lifesteal", tagline: "Hearts, clans, and PvP.",
    about: "Kill a player to steal a heart. Lose all of yours and you're out. Team up in clans and fight for the top.",
    ...base("Lifesteal", "lifesteal"),
    gameplay: [
      { title: "Every heart counts", text: "Each kill takes a heart from your opponent and adds it to you. Each death costs you one." },
      { title: "Out of hearts, out of the game", text: "Lose your last heart and you're eliminated for a while, so every fight matters." },
      { title: "Clans", text: "Team up with friends, protect each other and hunt down rival clans." },
    ],
    howToPlay: [
      "You start with a set number of hearts. Win fights to gain more, and play carefully so you don't lose them.",
      "Join a clan, gear up and take on the rest of the server.",
    ],
    features: [
      { title: "Heart stealing", text: "Win a fight to take your opponent's heart." },
      { title: "Clans", text: "Group up with friends and rivals." },
      { title: "PvP events", text: "Regular events announced in the Discord." },
    ],
  },
  {
    slug: "roxxmc", name: "RoxxMC", tagline: "The RoxxMC network server.",
    about: "The RoxxMC server, part of the Warden Network.",
    ...base("RoxxMC", "roxxmc"),
    gameplay: [
      { title: "Part of the network", text: "RoxxMC is part of the Warden Network, with the same community and support." },
      { title: "Play with friends", text: "Jump in together and make the server your own." },
      { title: "Always updating", text: "New content and changes are posted in the changelog and Discord." },
    ],
    howToPlay: ["Join the server, read the rules and get started."],
    features: [
      { title: "Free to join", text: "No whitelist or payment needed." },
      { title: "Staff support", text: "Help is available on Discord and the Support page." },
      { title: "Events", text: "Community events throughout the year." },
    ],
  },
  {
    slug: "eclipsesmp", name: "EclipseSMP", tagline: "Survival multiplayer under the eclipse.",
    about: "A community survival server. Build, trade and explore with friends.",
    ...base("EclipseSMP", "eclipsesmp"),
    gameplay: [
      { title: "Classic survival", text: "Gather, build and survive the way Minecraft was meant to be played." },
      { title: "Player economy", text: "Trade with other players and build up your wealth." },
      { title: "Community first", text: "A friendly survival world shared with the whole community." },
    ],
    howToPlay: ["Join, find a spot to settle and start building.", "Trade with neighbours, explore and grow your base."],
    features: [
      { title: "Survival SMP", text: "A shared long-term survival world." },
      { title: "Trading", text: "Buy and sell with other players." },
      { title: "Events", text: "Community events announced in the Discord." },
    ],
  },
];

export const getGamemode = (slug: string) => GAMEMODES.find((g) => g.slug === slug);
