export type Gamemode = { slug: string; name: string; tagline: string; about: string; ip?: string };

/** Network servers. Add an `ip` once known to show a copy-address button. */
export const GAMEMODES: Gamemode[] = [
  { slug: "4dupe", name: "4Dupe", tagline: "Duplication-enabled survival.", about: "Survival where duplicating items is part of the game. Stack up, build big and outplay everyone else." },
  { slug: "skywarssmp", name: "SkywarsSMP", tagline: "Sky islands survival multiplayer.", about: "Survival multiplayer up in the sky." },
  { slug: "lifesteal", name: "Lifesteal", tagline: "Hearts, clans, and PvP.", about: "Kill a player to steal a heart. Lose all of yours and you're out. Team up in clans and fight for the top." },
  { slug: "roxxmc", name: "RoxxMC", tagline: "The RoxxMC network server.", about: "The RoxxMC server, part of the Warden Network." },
  { slug: "eclipsesmp", name: "EclipseSMP", tagline: "Survival multiplayer under the eclipse.", about: "A community survival server. Build, trade and explore with friends." },
];

export const getGamemode = (slug: string) => GAMEMODES.find((g) => g.slug === slug);
