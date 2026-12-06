import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { listSavedAccounts, rememberAccount, removeSavedAccount, type SavedAccount } from "@/lib/saved-accounts";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import logo from "@/assets/warden-network-icon.png";
import { Link } from "react-router-dom";
import { SEO } from "@/components/site/SEO";
import { Recaptcha, type RecaptchaHandle } from "@/components/site/Recaptcha";
import { isValidSignupVerificationCode, SIGNUP_VERIFICATION_CODE_LENGTH } from "@/lib/signup-verification";

import {
  Mail,
  Loader2,
  ShieldCheck,
  KeyRound,
  User,
  Briefcase,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  X,
} from "lucide-react";
import { trackFunnelEvent } from "@/lib/funnel";
import { ADD_ACCOUNT_KEY, forgetAccountSession, hasAccountSession, restoreAccountSession } from "@/lib/account-sessions";

const schema = z.object({
  email: z.string().email("Invalid email").max(255),
  password: z.string().min(8, "Min 8 characters").max(72),
  displayName: z.string().trim().min(2).max(40).optional(),
});

type Mode = "signin" | "signup" | "verify" | "mfa";
type SocialProvider = "google";

const Auth = () => {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const addingAccount = searchParams.get("add") === "1";
  const previousAccountId = sessionStorage.getItem(ADD_ACCOUNT_KEY);
  const nextParam = searchParams.get("next") ?? "";
  // Only accept same-origin relative paths (e.g. "/.lovable/oauth/consent?...").
  const safeNext = useMemo(
    () => (nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.includes("\\") && !/[\u0000-\u001f]/.test(nextParam) ? nextParam : "/"),
    [nextParam],
  );
  const goNext = () => {
    if (addingAccount) {
      sessionStorage.removeItem(ADD_ACCOUNT_KEY);
      window.location.assign("/dashboard");
      return;
    }
    if (safeNext === "/") nav("/");
    else window.location.href = safeNext;
  };
  const { user } = useAuth();

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [accountType, setAccountType] = useState<"personal" | "business">("personal");
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<RecaptchaHandle>(null);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaVerifying, setMfaVerifying] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() => listSavedAccounts());

  // Funnel: record each time a visitor lands on the sign-up form.
  useEffect(() => {
    if (mode === "signup") trackFunnelEvent("signup_view");
  }, [mode]);

  useEffect(() => {
    if (!user) return;
    if (addingAccount && user.id === previousAccountId) return;
    if (mode === "mfa") return;
    // Remember this account on the device so it appears in the switch list.
    if (user.email) {
      rememberAccount({
        email: user.email,
        displayName: (user.user_metadata?.display_name as string | undefined) ?? undefined,
        avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? undefined,
      });
    }
    let cancelled = false;
    (async () => {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (cancelled) return;
      const viaOAuth = aal?.currentAuthenticationMethods?.some((m) => m.method === "oauth");
      if (!viaOAuth && aal?.currentLevel === "aal1" && aal.nextLevel === "aal2") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totp = factors?.totp?.find((f) => f.status === "verified");
        if (totp) {
          setMfaFactorId(totp.id);
          setMode("mfa");
          return;
        }
      }
      goNext();
    })();
    return () => {
      cancelled = true;
    };
  }, [user, nav, mode, addingAccount, previousAccountId]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // After a successful password sign-in, check if the user has a verified
  // TOTP factor and the session needs to be elevated to AAL2.
  const checkMfaAfterSignIn = async (): Promise<boolean> => {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal1" && aal.nextLevel === "aal2") {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totp = factors?.totp?.find((f) => f.status === "verified");
      if (totp) {
        setMfaFactorId(totp.id);
        setMode("mfa");
        return true;
      }
    }
    return false;
  };

  async function offerToSavePassword(id: string, password: string) {
    // Hands the sign-in to the browser's own password manager; the site never stores passwords.
    try {
      const W = window as any;
      if (W.PasswordCredential && navigator.credentials?.store) {
        await navigator.credentials.store(new W.PasswordCredential({ id, password }));
      }
    } catch {
      /* browser declined or unsupported */
    }
  }

  const readFnError = async (error: any) => {
    try { const b = await error?.context?.json(); if (b?.error) return b.error; } catch { /* ignore */ }
    return error?.message ?? "Authentication failed";
  };

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password, displayName: mode === "signup" ? displayName : undefined });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your sign-in details.");
      return;
    }
    if (!captchaToken) {
      toast.error("Please tick the \"I'm not a robot\" box");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.functions.invoke("recaptcha-auth", {
          body: { action: "signup", token: captchaToken, email, password, displayName, accountType, redirectTo: `${window.location.origin}${safeNext}` },
        });
        if (error || data?.error) throw new Error(data?.error ?? (await readFnError(error)));
        trackFunnelEvent("signup_complete");
        setOtp("");
        setMode("verify");
      } else {
        const { data, error } = await supabase.functions.invoke("recaptcha-auth", {
          body: { action: "signin", token: captchaToken, email, password },
        });
        if (error || data?.error) throw new Error(data?.error ?? (await readFnError(error)));
        const { error: sessionError } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
        if (sessionError) throw sessionError;
        rememberAccount({ email });
        await offerToSavePassword(email, password);
        const needsMfa = await checkMfaAfterSignIn();
        if (!needsMfa) {
          toast.success("Welcome back");
          goNext();
        }
      }
    } catch (err: any) {
      toast.error(err.message ?? "Authentication failed");
      captchaRef.current?.reset();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!isValidSignupVerificationCode(otp)) {
      toast.error("Enter the 6-digit code from your email");
      return;
    }
    setVerifying(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "signup",
      });
      if (error) throw error;
      toast.success("Email verified — welcome!");
      goNext();
    } catch (err: any) {
      toast.error(err.message ?? "Invalid or expired code");
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyMfa = async () => {
    if (!mfaFactorId || mfaCode.length !== 6) {
      toast.error("Enter the 6-digit code from your authenticator app");
      return;
    }
    setMfaVerifying(true);
    try {
      const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({ factorId: mfaFactorId });
      if (cErr) throw cErr;
      const { error: vErr } = await supabase.auth.mfa.verify({
        factorId: mfaFactorId,
        challengeId: challenge.id,
        code: mfaCode,
      });
      if (vErr) throw vErr;
      toast.success("Welcome back");
      goNext();
    } catch (err: any) {
      toast.error(err.message ?? "Invalid authenticator code");
    } finally {
      setMfaVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || !email) return;
    setResendLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}${safeNext}` },
      });
      if (error) throw error;
      toast.success("Verification code resent — check your inbox");
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err.message ?? "Failed to resend email");
    } finally {
      setResendLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().email().max(255).safeParse(forgotEmail);
    if (!parsed.success) {
      toast.error("Enter a valid email address");
      return;
    }
    setForgotLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setForgotSent(true);
      toast.success("Reset link sent — check your inbox");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to send reset email");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSocialSignIn = async (provider: SocialProvider) => {
    if (socialLoading) return;
    setSocialLoading(provider);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth?${addingAccount ? "add=1&" : ""}next=${encodeURIComponent(safeNext)}`,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      // The existing auth listener handles navigation once the session is ready.
      setSocialLoading(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `${provider} sign-in failed`);
      setSocialLoading(null);
    }
  };

  return (
    <div className="eclipse-auth min-h-screen flex items-center justify-center px-3 py-8 sm:px-6">
      <SEO
        title="Sign in — Warden Network"
        description="Sign in or create your Warden Network account to apply for staff, vote, manage your profile, and access the dashboard."
        path="/auth"
      />
      <main className="eclipse-auth-panel w-full max-w-[480px] p-6 sm:p-10">
        <Link to="/" className="flex items-center gap-3 mb-9 w-fit">
          <img src={logo} alt="" className="h-9 w-9 object-contain" />
          <span className="font-semibold text-xl">Warden Network</span>
        </Link>

        {forgotOpen ? (
          <div>
            <KeyRound className="h-7 w-7 mb-5 text-muted-foreground" />
            <h1 className="eclipse-auth-heading">{forgotSent ? "Check your inbox" : "Forgot password?"}</h1>
            <p className="eclipse-auth-subtitle" role={forgotSent ? "status" : undefined}>
              {forgotSent
                ? "If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder."
                : "Enter your email and we’ll send you a link to reset your password."}
            </p>
            {!forgotSent && (
              <form onSubmit={handleForgotPassword} className="space-y-6">
                <div className="space-y-3">
                  <Label htmlFor="fpw-email">Email</Label>
                  <Input
                    id="fpw-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <Button type="submit" className="eclipse-auth-submit w-full" disabled={forgotLoading}>
                  {forgotLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="mr-2 h-4 w-4" />
                  )}{" "}
                  Send reset link
                </Button>
              </form>
            )}
            <Button
              variant="ghost"
              className="w-full mt-5"
              onClick={() => {
                setForgotOpen(false);
                setForgotSent(false);
              }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to sign in
            </Button>
          </div>
        ) : mode === "verify" ? (
          <div className="text-center space-y-6">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Mail className="w-7 h-7 text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Enter your verification code</h2>
              <p className="text-sm text-muted-foreground">
                We sent a 6-digit code to <span className="text-foreground font-medium">{email}</span>.
              </p>
              <p className="text-xs text-muted-foreground">
                Look for the email titled “Confirm your signup”. An 8-digit “Confirm this sign-in” code is for a different screen and won't work here.
              </p>
            </div>
            <div className="flex justify-center">
              <InputOTP maxLength={SIGNUP_VERIFICATION_CODE_LENGTH} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {Array.from({ length: SIGNUP_VERIFICATION_CODE_LENGTH }, (_, i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <div className="space-y-3">
              <Button className="w-full" onClick={handleVerifyOtp} disabled={verifying || !isValidSignupVerificationCode(otp)}>
                {verifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Verify email
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={handleResend}
                disabled={resendLoading || resendCooldown > 0}
              >
                {resendLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setMode("signin")}>
                Back to sign in
              </Button>
            </div>
          </div>
        ) : mode === "mfa" ? (
          <div className="text-center space-y-6">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Two-factor authentication</h2>
              <p className="text-sm text-muted-foreground">Enter the 6-digit code from your authenticator app.</p>
<p className="text-xs text-muted-foreground">This code comes from your authenticator app, not from an email.</p>
            </div>
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={mfaCode} onChange={setMfaCode}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button className="w-full" onClick={handleVerifyMfa} disabled={mfaVerifying || mfaCode.length !== 6}>
              {mfaVerifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Verify
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={async () => {
                await supabase.auth.signOut();
                setMode("signin");
                setMfaCode("");
                setMfaFactorId(null);
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as Mode);
              setShowPassword(false);
            }}
          >
            <h1 className="eclipse-auth-heading">{mode === "signup" ? "Create an account" : addingAccount ? "Add account" : "Welcome back"}</h1>
            <p className="eclipse-auth-subtitle">
              {mode === "signup" ? "Join the Warden Network community" : "Sign in to continue to your account"}
            </p>
            <TabsList className="eclipse-auth-tabs grid grid-cols-2 w-full mb-6">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            {mode === "signin" && savedAccounts.length > 0 && (
              <div className="mb-6 space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Switch account
                </p>
                {savedAccounts.map((account) => (
                  <div
                    key={account.email}
                    className="flex items-center gap-2 rounded-lg border border-border p-2"
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={loading}
                      className="flex h-auto min-w-0 flex-1 justify-start items-center gap-3 rounded-md p-1 text-left"
                      onClick={async () => {
                        if (hasAccountSession(account.email)) {
                          setLoading(true);
                          try {
                            await restoreAccountSession(account.email);
                            window.location.assign("/dashboard");
                            return;
                          } catch (error) {
                            toast.error(error instanceof Error ? error.message : "Please sign in again.");
                          } finally { setLoading(false); }
                        }
                        setEmail(account.email);
                        setPassword("");
                      }}
                    >
                      <Avatar className="h-8 w-8 shrink-0">
                        {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" />}
                        <AvatarFallback>
                          {(account.displayName ?? account.email).charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {account.displayName ?? account.email}
                        </span>
                        {account.displayName && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {account.email}
                          </span>
                        )}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground"
                      aria-label={`Remove ${account.email} from this device`}
                      onClick={() => {
                        forgetAccountSession(account.email);
                        removeSavedAccount(account.email);
                        setSavedAccounts(listSavedAccounts());
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-3 mb-6">
              <Button
                type="button"
                variant="outline"
                className="auth-social-button w-full"
                disabled={socialLoading !== null}
                onClick={() => handleSocialSignIn("google")}
              >
                {socialLoading === "google" && <Loader2 className="h-4 w-4 animate-spin" />}
                Continue with Google
              </Button>
            </div>
            <form onSubmit={handle} className="space-y-4" method="post" action="#" autoComplete="on">
              <TabsContent value="signup" className="space-y-4 mt-0">
                <div>
                  <Label htmlFor="dn">Display name</Label>
                  <Input
                    id="dn"
                    autoComplete="nickname"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                  />
                </div>
                <div>
                  <Label>Account type</Label>
                  <div className="grid grid-cols-2 gap-2 mt-1.5">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setAccountType("personal")}
                      aria-pressed={accountType === "personal"}
                      className={`h-auto flex flex-col items-start whitespace-normal rounded-lg border p-3 text-left transition-colors ${accountType === "personal" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                    >
                      <User className="h-4 w-4 mb-1 text-primary" />
                      <div className="text-sm font-medium">Personal</div>
                      <div className="text-xs text-muted-foreground">For players and community members</div>
                    </Button>
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setAccountType("business")}
                      aria-pressed={accountType === "business"}
                      className={`h-auto flex flex-col items-start whitespace-normal rounded-lg border p-3 text-left transition-colors ${accountType === "business" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                    >
                      <Briefcase className="h-4 w-4 mb-1 text-primary" />
                      <div className="text-sm font-medium">Business</div>
                      <div className="text-xs text-muted-foreground">For brands, servers and creators</div>
                    </Button>
                  </div>
                </div>
              </TabsContent>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="username"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="pw">Password</Label>
                  {mode === "signin" && (
                    <Button
                      variant="link"
                      type="button"
                      onClick={() => {
                        setForgotEmail(email);
                        setForgotSent(false);
                        setForgotOpen(true);
                      }}
                      className="h-auto p-0 text-xs text-muted-foreground"
                    >
                      Forgot password?
                    </Button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="pw"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder={mode === "signup" ? "Create a password" : "Enter your password"}
                    className="pr-14"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((shown) => !shown)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </Button>
                </div>
              </div>
              <Recaptcha ref={captchaRef} onChange={setCaptchaToken} />
              <Button type="submit" className="eclipse-auth-submit w-full" disabled={loading || !captchaToken}>
                {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}
                {loading ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>
          </Tabs>
        )}
        <div className="mt-7 pt-5 border-t border-border flex items-center justify-center gap-5 text-sm text-muted-foreground">
          {addingAccount && previousAccountId && user?.id === previousAccountId && (
            <Button variant="ghost" onClick={() => { sessionStorage.removeItem(ADD_ACCOUNT_KEY); window.location.assign("/dashboard"); }}>Cancel</Button>
          )}
          <Link to="/" className="hover:text-foreground transition-colors">
            Back to website
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/support" className="hover:text-foreground transition-colors">
            Need help?
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Auth;
