import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { getDeviceId } from "@/lib/deviceId";
import { requestDeviceVerification } from "@/lib/device-verification-request";
import { deviceVerificationFailureMessage, readFailureBody } from "@/lib/device-verification-message";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

type Status = "idle" | "checking" | "required" | "mfa" | "ok" | "error";

export const DeviceVerificationGate = ({ children }: { children: ReactNode }) => {
  const { session, loading } = useAuth();
  const uid = session?.user?.id ?? null;

  const [status, setStatus] = useState<Status>("idle");
  const [reason, setReason] = useState<"new_device" | "new_network" | null>(null);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const checkedFor = useRef<string | null>(null);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [failure, setFailure] = useState(deviceVerificationFailureMessage(null));

  const request = useCallback(async (body: Record<string, unknown>) => {
    if (!uid) throw new Error("Please sign in again.");
    return requestDeviceVerification<{ required?: boolean; reason?: "new_device" | "new_network"; email?: string; ok?: boolean; error?: string; remembered?: boolean }>(body, uid, {
      getSession: () => supabase.auth.getSession(),
      refreshSession: () => supabase.auth.refreshSession(),
      invoke: (payload, token) => supabase.functions.invoke("device-verify", {
        body: payload, headers: { Authorization: `Bearer ${token}` },
      }),
    });
  }, [uid]);

  const runCheck = useCallback(
    async (action: "check" | "resend"): Promise<boolean> => {
      let result;
      try {
        result = await request({ action, device_id: getDeviceId() });
      } catch (error) {
        setFailure(deviceVerificationFailureMessage(error instanceof Error && error.message === "Please sign in again." ? { error: "session_expired" } : null));
        setStatus("error");
        return false;
      }
      const { data, error } = result;
      if (error) {
        console.warn("[device-verify]", error);
        setFailure(deviceVerificationFailureMessage(await readFailureBody(error)));
        setStatus("error");
        return false;
      }
      if (data?.required) {
        setReason(data.reason ?? null);
        setMaskedEmail(data.email ?? null);
        setStatus("required");
        return true;
      } else if (data?.required === false) {
        setStatus("ok"); window.dispatchEvent(new Event("device-verified"));
        return true;
      }
      setFailure(deviceVerificationFailureMessage(null));
      setStatus("error");
      return false;
    },
    [uid, request],
  );

  useEffect(() => {
    if (loading) return;
    if (!uid) {
      setStatus("idle");
      checkedFor.current = null;
      setCode("");
      return;
    }
    if (checkedFor.current === uid) return;
    checkedFor.current = uid;

    setStatus("checking");

    // Members with 2FA must enter their authenticator code before anything unlocks.
    void (async () => {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === "aal2") {
        await runCheck("check");
        return;
      }
      // Google sign-ins skip the authenticator code (Google already verified them).
      const viaOAuth = aal?.currentAuthenticationMethods?.some((m) => m.method === "oauth");
      if (!viaOAuth && aal?.nextLevel === "aal2") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const f = factors?.totp?.find((x) => x.status === "verified");
        if (f) {
          setMfaFactorId(f.id);
          setStatus("mfa");
          return;
        }
      }
      runCheck("check");
    })().catch(() => setStatus("error"));
  }, [uid, loading, runCheck]);

  const verifyMfa = async () => {
    if (!mfaFactorId || mfaCode.length !== 6) return;
    setSubmitting(true);
    const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({ factorId: mfaFactorId });
    const { error: vErr } = cErr
      ? { error: cErr }
      : challenge
        ? await supabase.auth.mfa.verify({ factorId: mfaFactorId, challengeId: challenge.id, code: mfaCode })
        : { error: new Error("Could not start verification") };
    setSubmitting(false);
    if (vErr) {
      toast.error("Incorrect code. Try again.");
      setMfaCode("");
      return;
    }
    toast.success("Welcome back");
    setStatus("checking");
    await runCheck("check");
  };

  const confirm = async () => {
    if (code.length !== 8) return;
    setSubmitting(true);
    const { data, error } = await request({ action: "confirm", device_id: getDeviceId(), code, remember })
      .catch(() => ({ data: null, error: new Error("Please sign in again.") }));
    setSubmitting(false);
    if (error || !data?.ok) {
      const err = (data as any)?.error;
      toast.error(
        err === "expired"
          ? "That code expired — request a new one."
          : err === "too_many_attempts"
            ? "Too many attempts. Request a new code."
            : err === "no_pending_code"
              ? "No active code. Request a new one."
              : "Incorrect code. Try again.",
      );
      setCode("");
      return;
    }
    toast.success(
      data.remembered
        ? "Device verified — you'll stay signed in here for 30 days."
        : "Device verified.",
    );
    setStatus("ok"); window.dispatchEvent(new Event("device-verified"));
  };

  const resend = async () => {
    setResending(true);
    const sent = await runCheck("resend");
    setResending(false);
    setCode("");
    if (sent) toast.success("A new code is on its way.");
  };

  if (loading || (uid && (status === "idle" || status === "checking"))) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div role="status" className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
          <span>Checking your sign-in…</span>
        </div>
      </div>
    );
  }

  if (!uid) return <>{children}</>;

  if (status === "error") return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Sign-in could not be verified</CardTitle></CardHeader>
        <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground" role="alert">{failure}</p>
          <Button className="w-full" onClick={() => { setStatus("checking"); void runCheck("check"); }}>Try again</Button>
          <Button variant="outline" className="w-full" onClick={() => supabase.auth.signOut({ scope: "local" })}>Sign out</Button>
        </CardContent>
      </Card>
    </div>
  );

  if (status === "mfa") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-primary/20 bg-card/80 backdrop-blur">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-xl">Two-factor authentication</CardTitle>
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit code from your authenticator app to finish signing in.
            </p>
<p className="text-xs text-muted-foreground">This code comes from your authenticator app, not from an email.</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={mfaCode} onChange={setMfaCode}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button className="w-full" onClick={verifyMfa} disabled={submitting || mfaCode.length !== 6}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify and sign in"}
            </Button>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
            >
              Sign out
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status !== "required") return <>{children}</>;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-primary/20 bg-card/80 backdrop-blur">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-xl">Verify this sign-in</CardTitle>
          <p className="text-sm text-muted-foreground">
            {reason === "new_network"
              ? "You're signing in from a new network."
              : "You're signing in from a new device."}{" "}
            We emailed an 8-digit code
            {maskedEmail ? <> to <span className="font-medium">{maskedEmail}</span></> : null}.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex justify-center">
            <InputOTP maxLength={8} value={code} onChange={setCode}>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-border/60 p-3 text-sm cursor-pointer">
            <Checkbox
              checked={remember}
              onCheckedChange={(v) => setRemember(v === true)}
              className="mt-0.5"
            />
            <span>
              Keep me signed in on this device for 30 days
              <span className="block text-xs text-muted-foreground">
                We won't ask again on this device unless your network changes.
              </span>
            </span>
          </label>

          <Button className="w-full" onClick={confirm} disabled={submitting || code.length !== 8}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify and continue"}
          </Button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={resend}
              disabled={resending}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              <MailCheck className="h-3.5 w-3.5" /> Resend code
            </button>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="text-muted-foreground hover:text-foreground"
            >
              Sign out
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
