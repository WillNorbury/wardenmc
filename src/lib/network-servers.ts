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

];

export const getGamemode = (slug: string) => GAMEMODES.find((g) => g.slug === slug);
