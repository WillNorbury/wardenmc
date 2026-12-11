import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";

type Chat = { id: string; slug: string; name: string; discord_channel_id: string; enabled: boolean; sort_order: number };

export function MinecraftChatsAdminSection() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("");
  const load = async () => {
    const { data, error } = await supabase.from("minecraft_chat_channels").select("*").order("sort_order");
    if (error) return toast.error(error.message);
    setChats((data ?? []) as Chat[]);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    if (!slug || !/^\d{15,22}$/.test(channel.trim())) return toast.error("Enter a name and a Discord channel ID (numbers only).");
    const { error } = await supabase.from("minecraft_chat_channels").insert({ name: name.trim(), slug, discord_channel_id: channel.trim(), sort_order: chats.length });
    if (error) return toast.error(error.message);
    setName(""); setChannel(""); toast.success("Chat added"); load();
  };
  const update = async (id: string, patch: Partial<Chat>) => {
    const { error } = await supabase.from("minecraft_chat_channels").update(patch).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("minecraft_chat_channels").delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Minecraft chats</h2>
        <p className="text-sm text-muted-foreground">Link each website chat to the Discord channel your server's chat bridge uses. WardenBot needs permission to view, read history and send messages there, and the bridge must be allowed to relay bot messages into the game.</p>
      </div>
      <Card className="flex flex-col gap-3 p-4 sm:flex-row">
        <Input placeholder="Chat name, e.g. Lifesteal Chat" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <Input placeholder="Discord channel ID" value={channel} onChange={(e) => setChannel(e.target.value)} inputMode="numeric" />
        <Button onClick={add}><Plus className="mr-1 h-4 w-4" />Add</Button>
      </Card>
      <div className="space-y-2">
        {chats.length === 0 && <p className="text-sm text-muted-foreground">No chats yet.</p>}
        {chats.map((c) => (
          <Card key={c.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1"><div className="font-semibold">{c.name}</div><div className="text-xs text-muted-foreground">/chat/{c.slug} · channel {c.discord_channel_id}</div></div>
            <label className="flex items-center gap-2 text-sm">Shown <Switch checked={c.enabled} onCheckedChange={(v) => update(c.id, { enabled: v })} /></label>
            <Button variant="ghost" size="icon" aria-label={`Remove ${c.name}`} onClick={() => remove(c.id)}><Trash2 className="h-4 w-4" /></Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
