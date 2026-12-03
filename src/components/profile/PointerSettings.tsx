import { useState } from "react";
import { ImagePlus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { preparePointerImage } from "@/lib/pointer-image";
import wardenIcon from "@/assets/warden-network-icon.png";
import { toast } from "sonner";

export default function PointerSettings({ enabled, image, disabled, onToggle, onImage }: { enabled: boolean; image: string; disabled: boolean; onToggle: (enabled: boolean) => void; onImage: (file: File | null, preview: string) => void }) {
  const [busy, setBusy] = useState(false);
  return <div className="mt-6 border-t border-border pt-5 space-y-4">
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor="custom-pointer" className="text-sm font-medium">Custom mouse pointer</Label>
      <Switch id="custom-pointer" checked={enabled} onCheckedChange={onToggle} disabled={disabled || busy} />
    </div>
    <div className="flex items-center gap-4 flex-wrap">
      <div className="h-16 w-16 shrink-0 border border-border rounded-md bg-muted flex items-center justify-center">
        <img src={image || wardenIcon} alt="Pointer preview" className="h-10 w-10 object-contain" />
      </div>
      <Button type="button" variant="outline" asChild disabled={disabled || busy}>
        <label className="cursor-pointer"><ImagePlus className="h-4 w-4 mr-2" />{busy ? "Preparing…" : "Upload PNG"}
          <input aria-label="Upload pointer PNG" type="file" accept="image/png" className="sr-only" disabled={disabled || busy} onChange={async event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setBusy(true);
            try { const ready = await preparePointerImage(file); onImage(ready, URL.createObjectURL(ready)); }
            catch (error) { toast.error(error instanceof Error ? error.message : "Could not read this image."); }
            finally { setBusy(false); }
          }} />
        </label>
      </Button>
      {image && <Button type="button" variant="ghost" disabled={disabled || busy} onClick={() => onImage(null, "")}><RotateCcw className="h-4 w-4 mr-2" />Use default</Button>}
    </div>
  </div>;
}