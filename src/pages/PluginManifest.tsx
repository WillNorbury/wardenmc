import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, FileCog, Loader2, Save, Upload } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import Footer from "@/components/site/Footer";
import Navbar from "@/components/site/Navbar";
import PageLoader from "@/components/site/PageLoader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  getManifestForm,
  parseManifestAuthors,
  type PluginManifestVersion,
} from "@/lib/plugin-manifest";

type Plugin = {
  id: string;
  short_id: string;
  slug: string | null;
  name: string;
  description: string | null;
  author: string | null;
  version: string | null;
  user_id: string | null;
};

type VersionRow = PluginManifestVersion & {
  plugin_id: string;
  jar_filename: string | null;
  created_at: string;
};

type ManifestForm = {
  name: string;
  description: string;
  authors: string;
  version: string;
};

const EMPTY_FORM: ManifestForm = {
  name: "",
  description: "",
  authors: "",
  version: "",
};

const PluginManifest = () => {
  const { slug: key } = useParams();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [plugin, setPlugin] = useState<Plugin | null>(null);
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [form, setForm] = useState<ManifestForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!key) return;

    (async () => {
      setLoading(true);
      const fields = "id, short_id, slug, name, description, author, version, user_id";
      let { data } = await supabase.from("plugins").select(fields).eq("slug", key).maybeSingle();
      if (!data) {
        const fallback = await supabase.from("plugins").select(fields).eq("short_id", key).maybeSingle();
        data = fallback.data;
      }

      if (data) {
        const project = data as Plugin;
        setPlugin(project);
        document.title = `${project.name} — Manifest — Warden Network`;

        const { data: versionData, error } = await supabase
          .from("plugin_versions")
          .select("id, plugin_id, name, description, authors, version, jar_filename, created_at")
          .eq("plugin_id", project.id)
          .order("created_at", { ascending: false });

        if (error) {
          toast.error(error.message);
        } else {
          const rows = (versionData ?? []) as VersionRow[];
          setVersions(rows);
          if (rows[0]) {
            setSelectedVersionId(rows[0].id);
            setForm(getManifestForm(project, rows[0]));
          } else {
            setSelectedVersionId("");
            setForm(EMPTY_FORM);
          }
        }
      } else {
        setPlugin(null);
        setVersions([]);
      }
      setLoading(false);
    })();
  }, [key, user?.id]);

  if (authLoading || loading) return <PageLoader loading={true} label="Loading manifest" />;

  if (!plugin) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <main className="container max-w-3xl pb-20 pt-28 text-center">
          <h1 className="font-display text-2xl font-bold">Plugin not found</h1>
          <p className="mt-2 text-muted-foreground">This plugin does not exist or is not available to your account.</p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/plugins">Browse plugins</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const isOwner = !!user && (plugin.user_id === user.id || isAdmin);
  const pluginPath = `/plugin/${plugin.slug ?? plugin.short_id}`;

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <main className="container max-w-3xl pb-20 pt-28 text-center">
          <h1 className="font-display text-2xl font-bold">Access denied</h1>
          <p className="mt-2 text-muted-foreground">Only the plugin owner or staff administrators can edit its manifest.</p>
          <Button asChild variant="outline" className="mt-5">
            <Link to={pluginPath}>Back to plugin</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const selectedVersion = versions.find((version) => version.id === selectedVersionId);

  const chooseVersion = (id: string) => {
    const version = versions.find((item) => item.id === id);
    if (!version) return;
    setSelectedVersionId(id);
    setForm(getManifestForm(plugin, version));
  };

  const saveManifest = async () => {
    if (!selectedVersion) return;
    if (!form.name.trim()) {
      toast.error("Plugin name is required");
      return;
    }
    if (!form.version.trim()) {
      toast.error("Version is required");
      return;
    }

    setSaving(true);
    const patch = {
      name: form.name.trim(),
      description: form.description.trim(),
      authors: parseManifestAuthors(form.authors),
      version: form.version.trim(),
    };
    const { error } = await supabase
      .from("plugin_versions")
      .update(patch)
      .eq("id", selectedVersion.id)
      .eq("plugin_id", plugin.id);

    if (error) {
      setSaving(false);
      toast.error(error.message);
      return;
    }

    const updatedVersion = { ...selectedVersion, ...patch };
    setVersions((current) => current.map((version) => version.id === updatedVersion.id ? updatedVersion : version));
    setForm({
      name: patch.name,
      description: patch.description,
      authors: patch.authors.join(", "),
      version: patch.version,
    });

    if (versions[0]?.id === selectedVersion.id) {
      const pluginPatch = {
        name: patch.name,
        description: patch.description || null,
        author: patch.authors.join(", ") || null,
        version: patch.version,
      };
      const { error: pluginError } = await supabase.from("plugins").update(pluginPatch).eq("id", plugin.id);
      if (pluginError) {
        setSaving(false);
        toast.error(`Manifest saved, but the main plugin details could not be updated: ${pluginError.message}`);
        return;
      }
      setPlugin((current) => current ? { ...current, ...pluginPatch } : current);
    }

    setSaving(false);
    toast.success(`Manifest saved for version ${patch.version}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="container max-w-4xl pb-20 pt-28">
        <Button asChild variant="ghost" size="sm" className="mb-5 -ml-3">
          <Link to={pluginPath}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to plugin
          </Link>
        </Button>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <FileCog className="h-4 w-4" /> Plugin manifest
            </div>
            <h1 className="font-display text-3xl font-black tracking-tight">{plugin.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Edit the public details for each uploaded version. Plugin Detail shows the latest version's manifest.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to={pluginPath}>
              <ExternalLink className="mr-1.5 h-4 w-4" /> View Plugin Detail
            </Link>
          </Button>
        </div>

        {versions.length === 0 ? (
          <Card className="p-8 text-center">
            <Upload className="mx-auto h-9 w-9 text-muted-foreground" />
            <h2 className="mt-4 font-display text-xl font-bold">Upload a version first</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              A manifest belongs to an uploaded version. Add one in Settings → Versions, then return here to edit its details.
            </p>
            <Button asChild className="mt-5">
              <Link to={`${pluginPath}/settings`}>Open plugin settings</Link>
            </Button>
          </Card>
        ) : (
          <Card className="p-6 md:p-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="manifest-version-select">Uploaded version</Label>
                <Select value={selectedVersionId} onValueChange={chooseVersion}>
                  <SelectTrigger id="manifest-version-select">
                    <SelectValue placeholder="Choose a version" />
                  </SelectTrigger>
                  <SelectContent>
                    {versions.map((version, index) => (
                      <SelectItem key={version.id} value={version.id}>
                        v{version.version} · {version.jar_filename ?? "External download"}{index === 0 ? " · Latest" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedVersion && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {versions[0]?.id === selectedVersion.id && <Badge>Shown on Plugin Detail</Badge>}
                    <span>Uploaded {new Date(selectedVersion.created_at).toLocaleDateString()}</span>
                    {selectedVersion.jar_filename && <span className="font-mono">· {selectedVersion.jar_filename}</span>}
                  </div>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="manifest-name">Plugin name</Label>
                  <Input
                    id="manifest-name"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    maxLength={120}
                    placeholder="My plugin"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manifest-version">Version</Label>
                  <Input
                    id="manifest-version"
                    value={form.version}
                    onChange={(event) => setForm({ ...form, version: event.target.value })}
                    maxLength={32}
                    placeholder="1.0.0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="manifest-description">Description</Label>
                <Textarea
                  id="manifest-description"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  rows={5}
                  maxLength={2000}
                  placeholder="What does this version of your plugin do?"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manifest-authors">Authors</Label>
                <Input
                  id="manifest-authors"
                  value={form.authors}
                  onChange={(event) => setForm({ ...form, authors: event.target.value })}
                  maxLength={500}
                  placeholder="Alex, Sam, Taylor"
                />
                <p className="text-xs text-muted-foreground">Separate multiple authors with commas.</p>
              </div>

              <div className="flex justify-end border-t border-border pt-5">
                <Button onClick={saveManifest} disabled={saving || !selectedVersion}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save manifest
                </Button>
              </div>
            </div>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default PluginManifest;
