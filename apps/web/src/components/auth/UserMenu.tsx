"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/hooks/useSession";
import { authClient } from "@/lib/auth-client";

export default function UserMenu() {
  const t = useTranslations("auth");
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <div className="w-8 h-8 rounded-full bg-card-border animate-pulse" />
    );
  }

  if (!session) {
    return (
      <Link
        href="/login"
        className="text-sm text-muted hover:text-foreground transition-colors"
      >
        {t("signIn")}
      </Link>
    );
  }

  const handleSignOut = () => {
    authClient.signOut({ fetchOptions: { onSuccess: () => window.location.reload() } });
  };

  return (
    <div className="relative group">
      <button className="flex items-center gap-2">
        {session.user.image ? (
          <img
            src={session.user.image}
            alt={session.user.name}
            className="w-8 h-8 rounded-full border border-card-border"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-xs font-bold text-white">
            {session.user.name.charAt(0).toUpperCase()}
          </div>
        )}
      </button>

      <div className="absolute right-0 top-full mt-1 w-48 bg-card border border-card-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
        <div className="px-3 py-2 border-b border-card-border">
          <p className="text-sm font-medium truncate">{session.user.name}</p>
          <p className="text-xs text-muted truncate">{session.user.email}</p>
        </div>
        <div className="py-1">
          <Link
            href="/profile"
            className="block px-3 py-2 text-sm text-muted hover:text-foreground hover:bg-card-border/50 transition-colors"
          >
            {t("profile")}
          </Link>
          <Link
            href="/games"
            className="block px-3 py-2 text-sm text-muted hover:text-foreground hover:bg-card-border/50 transition-colors"
          >
            {t("myGames")}
          </Link>
          <button
            onClick={handleSignOut}
            className="block w-full text-left px-3 py-2 text-sm text-muted hover:text-foreground hover:bg-card-border/50 transition-colors"
          >
            {t("signOut")}
          </button>
        </div>
      </div>
    </div>
  );
}
