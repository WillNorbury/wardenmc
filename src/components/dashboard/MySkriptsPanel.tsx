import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { FileCode, Upload, Loader2, Trash2, ExternalLink, Eye, EyeOff, Download, Image as ImageIcon, X, Pencil, Save } from "lucide-react";
import { confirm } from "@/lib/confirm";

type Skript = {
  id: string;
  name: string;
  description: string | null;
  filename: string;
  storage_path: string;
  size_bytes: number | null;
  version: string | null;
  tags: string[];
  downloads: number;
  published: boolean;
  icon_url: string | null;
  created_at: string;
};

const fmtBytes = (n: number | null) => {
  if (!n) return "—";
  const kb = n / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
};

const MySkriptsPanel = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<Skript[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [version, setVersion] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [iconUploading, setIconUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const iconRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("user_skripts" as any)
      .select("*")
      .eq("uploaded_by", user.id)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setItems(((data as unknown) ?? []) as Skript[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  const reset = () => {
    setName(""); setDescription(""); setVersion(""); setTagsInput(""); setFile(null); setIconUrl(""); setEditingId(null);
    if (fileRef.current) fileRef.current.value = "";
    if (iconRef.current) iconRef.current.value = "";
  };

  const startEdit = (sk: Skript) => {
    setEditingId(sk.id);
    setName(sk.name);
    setDescription(sk.description ?? "");
    setVersion(sk.version ?? "");
    setTagsInput((sk.tags ?? []).join(", "));
    setIconUrl(sk.icon_url ?? "");
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
    document.getElementById("skripts")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const uploadIcon = async (f: File) => {
    if (!user) return;
    setIconUploading(true);
    try {
      const safe = f.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
      const path = `${user.id}/skript-icons/${Date.now()}-${safe}`;
      const up = await supabase.storage.from("plugin-screenshots").upload(path, f, {
        contentType: f.type || "image/png",
        upsert: false,
      });
      if (up.error) throw up.error;
      const { data: pub } = supabase.storage.from("plugin-screenshots").getPublicUrl(path);
      setIconUrl(pub.publicUrl);
    } catch (e: any) {
      toast.error(e.message ?? "Icon upload failed");
    } finally {
      setIconUploading(false);
      if (iconRef.current) iconRef.current.value = "";
    }
  };

  const upload = async () => {
    if (!user) return;
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (!editingId && !file) {
      toast.error("Name and file are required");
      return;
    }
    setUploading(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      let fileFields: Record<string, any> = {};
      if (file) {
        const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
        const path = `${user.id}/${Date.now()}-${safe}`;
        const up = await supabase.storage.from("user-skripts").upload(path, file, {
          contentType: file.type || "text/plain",
          upsert: false,
        });
        if (up.error) throw up.error;
        fileFields = { filename: file.name, storage_path: path, size_bytes: file.size };
      }

      const base = {
        name: name.trim(),
        description: description.trim() || null,
        version: version.trim() || null,
        tags,
        icon_url: iconUrl.trim() || null,
        ...fileFields,
      };

      if (editingId) {
        const upd = await supabase.from("user_skripts" as any).update(base as any).eq("id", editingId);
        if (upd.error) throw upd.error;
        toast.success("Skript updated");
      } else {
        const ins = await supabase.from("user_skripts" as any).insert({ ...base, uploaded_by: user.id } as any);
        if (ins.error) throw ins.error;
        toast.success("Skript uploaded");
      }
      reset();
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  };


  const togglePublished = async (sk: Skript) => {
    const { error } = await supabase
      .from("user_skripts" as any)
      .update({ published: !sk.published })
      .eq("id", sk.id);
    if (error) return toast.error(error.message);
    setItems((prev) => prev.map((s) => (s.id === sk.id ? { ...s, published: !s.published } : s)));
  };

  const remove = async (sk: Skript) => {
    if (!(await confirm(`Delete "${sk.name}"? This cannot be undone.`))) return;
    const del = await supabase.from("user_skripts" as any).delete().eq("id", sk.id);
    if (del.error) return toast.error(del.error.message);
    await supabase.storage.from("user-skripts").remove([sk.storage_path]);
    toast.success("Deleted");
    setItems((prev) => prev.filter((s) => s.id !== sk.id));
  };

  const download = async (sk: Skript) => {
    const { data, error } = await supabase.storage
      .from("user-skripts")
      .download(sk.storage_path);
    if (error || !data) return toast.error(error?.message ?? "Download failed");
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = sk.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <Card id="skripts" className="p-6 scroll-mt-24">
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div>
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <FileCode className="h-5 w-5 text-orange-400" /> My Skripts
          </h2>
          <p className="text-sm text-muted-foreground">Share .sk files with the community.</p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link to="/skripts"><ExternalLink className="h-4 w-4 mr-1" /> Browse /skripts</Link>
        </Button>
      </div>

      <div className="rounded-lg border border-border/70 bg-background/40 p-4 mb-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sk-name">Name</Label>
            <Input id="sk-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Anti-AFK" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sk-ver">Version (optional)</Label>
            <Input id="sk-ver" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0.0" />
          </div>
        </div>
        <div className="space-y-1.5 mt-3">
          <Label htmlFor="sk-desc">Description (optional)</Label>
          <Textarea id="sk-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </div>
        <div className="grid gap-3 md:grid-cols-2 mt-3">
          <div className="space-y-1.5">
            <Label htmlFor="sk-tags">Tags (comma separated)</Label>
            <Input id="sk-tags" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="utility, anti-afk" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sk-file">{editingId ? "Replace file (.sk, optional)" : "Skript file (.sk)"}</Label>
            <Input
              id="sk-file"
              ref={fileRef}
              type="file"
              accept=".sk,text/plain"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <Label>Icon (optional)</Label>
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 rounded-md border border-border/70 bg-background/60 flex items-center justify-center overflow-hidden shrink-0">
              {iconUrl ? (
                <img src={iconUrl} alt="Skript icon" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <Input
              ref={iconRef}
              type="file"
              accept="image/*"
              disabled={iconUploading}
              onChange={(e) => e.target.files?.[0] && uploadIcon(e.target.files[0])}
              className="flex-1"
            />
            {iconUrl && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setIconUrl("")}>
                <X className="h-4 w-4" />
              </Button>
            )}
            {iconUploading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button onClick={upload} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : editingId ? <Save className="h-4 w-4 mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
            {editingId ? "Save changes" : "Upload Skript"}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={reset} disabled={uploading}>Cancel edit</Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">You haven't uploaded any skripts yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-lg border border-border/70 p-3">
              {s.icon_url ? (
                <img src={s.icon_url} alt="" className="h-10 w-10 rounded-md object-cover border border-border/70 shrink-0" />
              ) : (
                <div className="h-10 w-10 rounded-md bg-orange-500/10 border border-orange-500/30 flex items-center justify-center shrink-0">
                  <FileCode className="h-5 w-5 text-orange-400" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium truncate">{s.name}</span>
                  {s.version && <Badge variant="secondary" className="text-[10px]">v{s.version}</Badge>}
                  <Badge variant="outline" className="text-[10px]">{fmtBytes(s.size_bytes)}</Badge>
                  {!s.published && <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-500/40">Hidden</Badge>}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {s.filename} · {s.downloads} downloads · {new Date(s.created_at).toLocaleDateString()}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => startEdit(s)} title="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => download(s)} title="Download">
                <Download className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => togglePublished(s)} title={s.published ? "Hide" : "Publish"}>
                {s.published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => remove(s)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export default MySkriptsPanel;
