export const ALL_ROLES = [
  { value: "founder", label: "Founder", emoji: "🏆" },
  { value: "owner", label: "Owner", emoji: "👑" },
  { value: "director", label: "Director", emoji: "🛡️" },
  { value: "exec_manager", label: "Executive", emoji: "💼" },
  { value: "manager", label: "Manager", emoji: "📌" },
  { value: "staff_manager", label: "Staff Manager", emoji: "📌" },
  { value: "community_manager", label: "Community Manager", emoji: "💬" },
  { value: "media_manager", label: "Media Manager", emoji: "📰" },
  { value: "developer", label: "Developer", emoji: "🔧" },
  { value: "sr_admin", label: "Senior Admin", emoji: "🛡️" },
  { value: "admin", label: "Admin", emoji: "🛡️" },
  { value: "sr_mod", label: "Senior Moderator", emoji: "⚡" },
  { value: "mod", label: "Moderator", emoji: "🔨" },
  { value: "jr_mod", label: "Junior Moderator", emoji: "🔨" },
  { value: "helper", label: "Helper", emoji: "🟢" },
  { value: "trainee", label: "Trainee", emoji: "🌱" },
  { value: "star", label: "*", emoji: "✦" },
  { value: "management", label: "Management", emoji: "🗂️" },
  { value: "discord_manager", label: "Discord Manager", emoji: "💬" },
  { value: "sr_manager", label: "Sr Manager", emoji: "📌" },
  { value: "dev_team", label: "Dev Team", emoji: "🧑‍💻" },
  { value: "head_developer", label: "Head Developer", emoji: "🔧" },
  { value: "admins", label: "Admins", emoji: "🛡️" },
  { value: "mods", label: "Mods", emoji: "⚡" },
  { value: "helpers", label: "Helpers", emoji: "💚" },
  { value: "sr_helper", label: "Sr Helper", emoji: "💚" },
  { value: "builder", label: "Builder", emoji: "🛠️" },
  { value: "beta_tester", label: "Beta Tester", emoji: "🧪" },
  { value: "partner", label: "Partner", emoji: "🤝" },
  { value: "media", label: "Media", emoji: "📰" },
  { value: "vip", label: "VIP", emoji: "⭐" },
  { value: "ascendant", label: "Ascendant", emoji: "🌟" },
  { value: "warden", label: "Warden", emoji: "🛡️" },
  { value: "sentinel", label: "Sentinel", emoji: "⚔️" },
  { value: "guardian", label: "Guardian", emoji: "🔰" },
  { value: "default", label: "Member", emoji: "👤" },
] as const;


export type AppRole = typeof ALL_ROLES[number]["value"];

/** Only owners may give or take these; database policies enforce it. */
export const OWNER_LEVEL_ROLES = ["owner", "founder", "star"] as const;

/** Public directory hierarchy; legacy staff roles remain assignable separately. */
export const STAFF_DIRECTORY_ROLES = [
  "founder", "owner", "director", "exec_manager", "manager", "staff_manager",
  "community_manager", "media_manager", "developer", "sr_admin", "admin",
  "sr_mod", "mod", "jr_mod", "helper", "trainee",
] as const satisfies readonly AppRole[];

export const STAFF_ROLES: AppRole[] = [
  "director", "exec_manager", "staff_manager", "community_manager", "media_manager", "jr_mod",
  "founder",
  "star",
  "owner",
  "management",
  "discord_manager",
  "sr_manager",
  "manager",
  "dev_team",
  "head_developer",
  "developer",
  "admins",
  "sr_admin",
  "admin",
  "mods",
  "sr_mod",
  "mod",
  "helpers",
  "sr_helper",
  "helper",
  "trainee",
];

export const isStaffRole = (v: string) => STAFF_ROLES.includes(v as AppRole);

export const roleLabel = (v: string) => {
  const r = ALL_ROLES.find((x) => x.value === v);
  return r ? `${r.emoji} ${r.label}` : v;
};

export const roleEmoji = (v: string) =>
  ALL_ROLES.find((r) => r.value === v)?.emoji ?? "";

export const roleLabelWithEmoji = (v: string) => {
  const r = ALL_ROLES.find((x) => x.value === v);
  return r ? `${r.emoji} ${r.label}` : v;
};

/** Roles that earn a verified checkmark automatically (staff + media). */
export const isVerifiedRole = (v: string) => isStaffRole(v) || v === "media";
