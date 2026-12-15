import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_PREFS, normalizeCustomPointer, normalizePalette, normalizeTheme, saveAppearance, type UserPreferences } from "@/lib/preferences";
import { normalizeCustomTheme } from "@/lib/theme-colors";
import { forgetAccountSession, saveAccountSession } from "@/lib/account-sessions";
import { useQueryClient } from "@tanstack/react-query";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  session: null, user: null, isAdmin: false, loading: true, signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let currentUid: string | undefined;
    let currentEmail: string | undefined;
    // For OAuth sign-ins (e.g. Google), backfill the profile's display name
    // and photo from the provider when they aren't set yet.
    const syncProviderProfile = async (u: User | undefined) => {
      if (!u) return;
      const meta = u.user_metadata ?? {};
      const name = meta.full_name ?? meta.name ?? meta.display_name;
      const avatar = meta.avatar_url ?? meta.picture;
      if (!name && !avatar) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", u.id)
        .maybeSingle();
      if (!profile) return;
      const patch: { display_name?: string; avatar_url?: string } = {};
      if (!profile.display_name && name) patch.display_name = name;
      if (!profile.avatar_url && avatar) patch.avatar_url = avatar;
      if (Object.keys(patch).length > 0) {
        await supabase.from("profiles").update(patch).eq("id", u.id);
      }
    };

    const checkRole = async (uid: string | undefined, ctx: string) => {
      if (!uid) { setIsAdmin(false); return; }
      const { data, error } = await supabase.rpc("check_is_admin_logged", {
        _context: ctx,
        _user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
      });
      if (error) console.error("[auth] admin check failed:", error);
      console.log("[auth] admin check", { uid, ctx, isAdmin: data });
      if (currentUid === uid) setIsAdmin(!!data);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_OUT" && currentEmail) forgetAccountSession(currentEmail);
      if (currentUid !== s?.user.id) {
        setIsAdmin(false);
        queryClient.clear();
        saveAppearance(DEFAULT_PREFS.theme, DEFAULT_PREFS.palette);
      }
      currentUid = s?.user.id;
      currentEmail = s?.user.email;
      if (s) { try { saveAccountSession(s); } catch { /* Normal sign-in works without account storage. */ } }
      setSession(s);
      setTimeout(() => {
        checkRole(s?.user?.id, `auth-event:${e}`);
        if (e === "SIGNED_IN") syncProviderProfile(s?.user);
      }, 0);
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      currentUid = session?.user.id;
      currentEmail = session?.user.email;
      if (session) { try { saveAccountSession(session); } catch { /* Normal sign-in works without account storage. */ } }
      setSession(session);
      await checkRole(session?.user?.id, "init");
      await syncProviderProfile(session?.user);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  useEffect(() => {
    if (loading) return;
    let active = true;
    const uid = session?.user.id;
    if (!uid) {
      saveAppearance(DEFAULT_PREFS.theme, DEFAULT_PREFS.palette);
      return;
    }
    // Private settings are only returned once this device is verified, so load them after the gate passes.
    const load = () => supabase.rpc("get_my_private_profile").then(({ data, error }) => {
      if (!active || error) return;
      const row = Array.isArray(data) ? data[0] : null;
      if (!row) return;
      const prefs = row.preferences as UserPreferences | undefined;
      saveAppearance(normalizeTheme(prefs?.theme), normalizePalette(prefs?.palette), normalizeCustomTheme(prefs?.custom_theme), normalizeCustomPointer(prefs?.custom_pointer), prefs?.pointer_image);
    });
    load();
    window.addEventListener("device-verified", load);
    return () => { active = false; window.removeEventListener("device-verified", load); };
  }, [session?.user.id, loading]);

  return (
    <Ctx.Provider
      value={{
        session,
        user: session?.user ?? null,
        isAdmin,
        loading,
        signOut: async () => {
          if (session?.user.email) forgetAccountSession(session.user.email);
          const { error } = await supabase.auth.signOut({ scope: "local" });
          if (error) throw error;
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => useContext(Ctx);
