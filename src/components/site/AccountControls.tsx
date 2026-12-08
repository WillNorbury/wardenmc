import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Check,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Repeat,
  Shield,
  ShoppingCart,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { listSavedAccounts, type SavedAccount } from "@/lib/saved-accounts";
import { ADD_ACCOUNT_KEY, hasAccountSession, restoreAccountSession, saveAccountSession } from "@/lib/account-sessions";

/**
 * Account, language and cart controls. These used to live in the retired top
 * bar; the side menu footer is now their only home, so every signed-in member
 * can still switch accounts, add one, sign out, change language and reach the
 * cart from any page.
 */
const AccountControls = ({ collapsed = false }: { collapsed?: boolean }) => {
  const { user, session, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  const accounts: SavedAccount[] = session ? listSavedAccounts() : [];
  const switching = false;

  const addAccount = (email?: string) => {
    if (!session) return;
    try {
      saveAccountSession(session);
      sessionStorage.setItem(ADD_ACCOUNT_KEY, session.user.id);
      nav(`/auth?add=1${email ? `&email=${encodeURIComponent(email)}` : ""}`);
    } catch {
      toast.error("Allow browser storage to add another account.");
    }
  };

  const switchAccount = async (email: string) => {
    if (email === user?.email?.toLowerCase()) return;
    if (!hasAccountSession(email)) {
      addAccount(email);
      return;
    }
    try {
      if (session) saveAccountSession(session);
      await restoreAccountSession(email);
      window.location.assign(window.location.pathname + window.location.search);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not switch account.");
      addAccount(email);
    }
  };

  return (
    <div className="flex w-full flex-col gap-2">
      <div className={collapsed ? "flex flex-col items-center gap-2" : "flex items-center gap-2"}>
        <LanguageSwitcher className={collapsed ? "w-full justify-center px-0" : undefined} />
        <Button asChild variant="outline" size="sm" className={collapsed ? "w-full justify-center px-0" : "flex-1 justify-start"}>
          <Link to="/cart">
            <span className="relative">
              <ShoppingCart className="h-4 w-4" />
              {count > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-primary px-1 text-[10px] font-bold leading-3 text-primary-foreground">
                  {count}
                </span>
              )}
            </span>
            {!collapsed && <span className="ml-1">Cart</span>}
          </Link>
        </Button>
      </div>

      {user ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className={collapsed ? "w-full justify-center px-0" : "w-full justify-start"}>
              <UserIcon className="h-4 w-4" />
              {!collapsed && <span className="ml-1 truncate">Account</span>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 max-w-[calc(100vw-2rem)]">
            <DropdownMenuItem onSelect={() => nav("/profile")}>
              <UserIcon className="mr-2 h-4 w-4" /> Profile
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem onSelect={() => nav("/admin")}>
                <Shield className="mr-2 h-4 w-4" /> Admin
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Repeat className="mr-2 h-4 w-4" /> Switch account
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-64 max-w-[calc(100vw-2rem)]">
                {accounts.map((account) => (
                  <DropdownMenuItem
                    key={account.email}
                    disabled={switching}
                    className="gap-3 py-3"
                    onSelect={() => void switchAccount(account.email)}
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarImage src={account.avatarUrl} alt="" />
                      <AvatarFallback>
                        {(account.displayName ?? account.email).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{account.displayName ?? account.email}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {account.displayName
                          ? account.email
                          : hasAccountSession(account.email)
                            ? "Signed in"
                            : "Sign-in required"}
                      </span>
                    </span>
                    {account.email === user.email?.toLowerCase() && (
                      <Check className="h-4 w-4 shrink-0 text-primary" aria-label="Current account" />
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => addAccount()}>
                  <Plus className="mr-2 h-4 w-4" /> Add account
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onSelect={() => addAccount()}>
              <Plus className="mr-2 h-4 w-4" /> Add account
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={async () => {
                await signOut();
                nav("/");
              }}
            >
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button asChild size="sm" className={collapsed ? "w-full justify-center px-0" : "w-full justify-start"}>
          <Link to="/auth">
            <LogIn className="h-4 w-4" />
            {!collapsed && <span className="ml-1">Sign in</span>}
          </Link>
        </Button>
      )}
    </div>
  );
};

export default AccountControls;
