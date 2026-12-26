import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { confirm } from "@/lib/confirm";
import { dupeHSections, dupeHSlugError } from "@/lib/dupeh-pages";
import type { Tables } from "@/integrations/supabase/types";

type Page = Tables<"site_pages">;

function PageEditor({ row, onSave, onDelete, busy }: { row: Page; onSave: (row: Page) => void; onDelete: () => void; busy: boolean }) {
  const [draft, setDraft] = useState(row);
  const sections = dupeHSections(draft.sections);
  const update = (patch: Partial<Page>) => setDraft(previous => ({ ...previous, ...patch }));
  return <Card className="p-5 space-y-5">
    <div className="flex flex-wrap justify-between gap-3"><h3 className="font-semibold">/{row.slug} {row.published ? "· Published" : "· Draft"}</h3><Button asChild variant="outline" size="sm"><Link to={`/${row.slug}`}>View page</Link></Button></div>
    <div className="grid sm:grid-cols-2 gap-4">{([ ["slug", "Page address (without leading slash)"], ["title", "Page title"], ["highlight", "Highlighted word"], ["updated_label", "Last updated label"] ] as const).map(([field, label]) => <div key={field} className="space-y-2"><Label htmlFor={`${row.id}-${field}`}>{label}</Label><Input id={`${row.id}-${field}`} value={draft[field]} onChange={e => update({ [field]: e.target.value })} /></div>)}</div>
    <Label htmlFor={`${row.id}-intro`}>Introduction</Label><Textarea id={`${row.id}-intro`} value={draft.intro} onChange={e => update({ intro: e.target.value })} />
    <Label htmlFor={`${row.id}-description`}>Search description</Label><Textarea id={`${row.id}-description`} value={draft.seo_description} onChange={e => update({ seo_description: e.target.value })} />
    {sections.map((section, index) => <div key={index} className="border border-border rounded-lg p-4 space-y-3"><Label htmlFor={`${row.id}-heading-${index}`}>Section {index + 1} heading</Label><Input id={`${row.id}-heading-${index}`} value={section.heading} onChange={e => update({ sections: sections.map((s, i) => i === index ? { ...s, heading: e.target.value } : s) })} /><Label htmlFor={`${row.id}-body-${index}`}>Paragraphs (one per line)</Label><Textarea id={`${row.id}-body-${index}`} rows={5} value={section.body.join("\n")} onChange={e => update({ sections: sections.map((s, i) => i === index ? { ...s, body: e.target.value.split("\n") } : s) })} /><Button variant="ghost" onClick={() => update({ sections: sections.filter((_, i) => i !== index) })}>Remove section</Button></div>)}
    <Button variant="outline" onClick={() => update({ sections: [...sections, { id: `section-${crypto.randomUUID()}`, heading: "New section", body: [""] }] })}>Add section</Button>
    <div className="flex flex-wrap items-center gap-4"><Switch id={`${row.id}-published`} checked={draft.published} onCheckedChange={published => update({ published })} /><Label htmlFor={`${row.id}-published`}>Published</Label><Button disabled={busy} onClick={() => onSave(draft)}>Save page</Button><Button disabled={busy} variant="destructive" onClick={onDelete}>Delete page</Button></div>
  </Card>;
}

export default function DupeHAdminSection() {
  const [slug, setSlug] = useState("dupeh");
  const cache = useQueryClient();
  const pages = useQuery({ queryKey: ["dupeh-admin-pages"], queryFn: async () => {
    const { data, error } = await supabase.from("site_pages").select("*").or("slug.eq.dupeh,slug.like.dupeh/%").order("sort_order").order("slug").limit(100);
    if (error) throw error;
    return data;
  }});
  const write = useMutation({ mutationFn: async ({ action, row }: { action: "create" | "save" | "delete"; row?: Page }) => {
    const address = (action === "create" ? slug : row!.slug).trim().replace(/^\//, "");
    const validation = dupeHSlugError(address);
    if (validation) throw new Error(validation);
    if (action === "delete") {
      const { error, data } = await supabase.from("site_pages").delete().eq("id", row!.id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("The page could not be deleted. Check your Admin access.");
    } else {
      if (action === "save" && !row!.title.trim()) throw new Error("Enter a page title.");
      const result = action === "create"
        ? await supabase.from("site_pages").insert({ slug: address, title: address === "dupeh" ? "DupeH" : address.split("/")[1].replace(/-/g, " "), eyebrow: "DupeH", published: false }).select("id").single()
        : await supabase.from("site_pages").update({ slug: address, title: row!.title.trim(), highlight: row!.highlight, intro: row!.intro, seo_description: row!.seo_description, updated_label: row!.updated_label, sections: row!.sections, published: row!.published }).eq("id", row!.id).select("id").single();
      if (result.error) throw result.error;
    }
  }, onSuccess: async (_, { action }) => {
    await Promise.all([cache.invalidateQueries({ queryKey: ["dupeh-admin-pages"] }), cache.invalidateQueries({ queryKey: ["dupeh-public-pages"] })]);
    toast.success(action === "create" ? "Draft page created" : action === "save" ? "Page saved" : "Page deleted");
  }, onError: (error: Error) => toast.error(error.message) });
  return <div className="space-y-6">
    <p className="text-muted-foreground">Create the main /dupeh page and additional pages such as /dupeh/rules. Pages start as drafts; turn on Published and save to make them visible. Support and applications keep their existing forms.</p>
    <div className="flex flex-wrap gap-3"><Button asChild variant="outline"><Link to="/dupeh">Open DupeH</Link></Button><Button asChild variant="outline"><Link to="/dupeh/support">Open support</Link></Button><Button asChild variant="outline"><Link to="/admin/dupeh-support">DupeH support inbox</Link></Button><Button asChild variant="outline"><Link to="/admin?tab=apply">Application settings</Link></Button></div>
    <Card className="p-5 space-y-3"><Label htmlFor="dupeh-new-address">New page address</Label><Input id="dupeh-new-address" value={slug} onChange={e => setSlug(e.target.value)} placeholder="dupeh/rules" /><Button disabled={write.isPending || pages.isPending || pages.isError} onClick={() => write.mutate({ action: "create" })}>Create DupeH page</Button></Card>
    {pages.isPending ? <p role="status">Loading DupeH pages…</p> : pages.isError ? <div role="alert">Pages couldn’t load. <Button onClick={() => pages.refetch()}>Try again</Button></div> : !pages.data.length ? <p>No custom pages yet. Create /dupeh to start editing your main page.</p> : pages.data.map(row => <PageEditor key={`${row.id}-${row.updated_at}`} row={row} busy={write.isPending} onSave={row => write.mutate({ action: "save", row })} onDelete={async () => { if (await confirm({ title: `Delete /${row.slug}?`, description: "This permanently deletes this custom page." })) write.mutate({ action: "delete", row }); }} />)}
  </div>;
}