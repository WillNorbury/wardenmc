import { supabase } from "@/integrations/supabase/client";

// Presentation only: database policies and protect_profile_verified enforce access.
export const canManageMemberVerification = (roles: readonly string[]) =>
  roles.includes("admin") || roles.includes("owner");

export async function saveAdminMemberProfile(
  id: string,
  form: { display_name: string; mc_username: string; verified: boolean },
  verificationEnabled: boolean,
) {
  const { data, error } = await supabase.from("profiles").update({
    display_name: form.display_name.trim() || null,
    mc_username: form.mc_username.trim() || null,
    ...(verificationEnabled ? { verified: form.verified } : {}),
  }).eq("id", id).select("id, verified").single();
  if (error) throw error;
  if (!data || (verificationEnabled && data.verified !== form.verified)) {
    throw new Error("Verification was not saved. Only an owner or admin can change it.");
  }
}