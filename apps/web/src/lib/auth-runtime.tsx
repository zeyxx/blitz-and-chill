"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { isPrivyEnabled } from "@/lib/auth-availability";

type SessionStatus = "loading" | "authenticated" | "unauthenticated";

type AppSession = {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  expires: string;
};

type AuthRuntime = {
  enabled: boolean;
  authenticated: boolean;
  data: AppSession | null;
  isPending: boolean;
  status: SessionStatus;
  login: () => void;
  logout: () => void;
};

const disabledAuthRuntime: AuthRuntime = {
  enabled: false,
  authenticated: false,
  data: null,
  isPending: false,
  status: "unauthenticated",
  login: () => undefined,
  logout: () => undefined,
};

const AuthRuntimeContext = createContext<AuthRuntime>(disabledAuthRuntime);

function PrivyRuntimeBridge({ children }: { children: ReactNode }) {
  const { authenticated, user, ready, login, logout } = usePrivy();

  const value = useMemo<AuthRuntime>(() => {
    if (!ready) {
      return {
        enabled: true,
        authenticated: false,
        data: null,
        isPending: true,
        status: "loading",
        login,
        logout,
      };
    }

    if (!authenticated || !user) {
      return {
        enabled: true,
        authenticated: false,
        data: null,
        isPending: false,
        status: "unauthenticated",
        login,
        logout,
      };
    }

    return {
      enabled: true,
      authenticated: true,
      data: {
        user: {
          id: user.id,
          name:
            (user.google as { name?: string } | undefined)?.name ||
            (user.discord as { username?: string } | undefined)?.username ||
            user.wallet?.address ||
            "User",
          email:
            user.email?.address ||
            (user.google as { email?: string } | undefined)?.email ||
            "",
          image: (user.google as { picture?: string } | undefined)?.picture || null,
        },
        expires: "",
      },
      isPending: false,
      status: "authenticated",
      login,
      logout,
    };
  }, [authenticated, login, logout, ready, user]);

  return (
    <AuthRuntimeContext.Provider value={value}>
      {children}
    </AuthRuntimeContext.Provider>
  );
}

export function AuthRuntimeProvider({ children }: { children: ReactNode }) {
  if (!isPrivyEnabled) {
    return (
      <AuthRuntimeContext.Provider value={disabledAuthRuntime}>
        {children}
      </AuthRuntimeContext.Provider>
    );
  }

  return <PrivyRuntimeBridge>{children}</PrivyRuntimeBridge>;
}

export function useAuthRuntime() {
  return useContext(AuthRuntimeContext);
}
