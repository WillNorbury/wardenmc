import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { customApplicationPathError } from "@/lib/application-paths";
import Apply from "./Apply";
import ServerStaffApply from "@/components/site/ServerStaffApply";
import { Loader2 } from "lucide-react";

/** Only unreserved addresses may resolve to an application; preserve the normal fallback. */
export default function CustomApplicationRoute({ fallback }: { fallback: React.ReactNode }) {
  const { pathname } = useLocation();
  const eligible = !customApplicationPathError(pathname);
  const { data: type, isLoading, error } = useQuery({
    queryKey: ["application-custom-path", pathname],
    enabled: eligible,
    queryFn: async () => {
      const { data, error } = await supabase.from("application_types").select("slug").eq("custom_path", pathname).eq("enabled", true).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (!eligible) return <>{fallback}</>;
  if (isLoading) return <div className="p-12"><Loader2 aria-label="Loading application" className="mx-auto animate-spin" /></div>;
  if (error) return <p className="p-12 text-center text-destructive">Unable to load this page. Please try again.</p>;
  if (!type) return <>{fallback}</>;
  if (type.slug === "dupeh" || type.slug === "skywarssmp")
    return <ServerStaffApply key={pathname} category={type.slug} server={type.slug === "dupeh" ? "DupeH" : "SkywarsSMP"} path={pathname} />;
  return <Apply key={pathname} fixedSlug={type.slug} applicationPath={pathname} />;
}