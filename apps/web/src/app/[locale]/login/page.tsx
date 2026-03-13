"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSession } from "@/hooks/useSession";
import LoginButtons from "@/components/auth/LoginButtons";
import { useEffect } from "react";

export default function LoginPage() {
  const t = useTranslations("auth");
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session && !isPending) {
      router.replace("/");
    }
  }, [session, isPending, router]);

  if (isPending) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (session) return null;

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-2xl font-bold mb-2">{t("signIn")}</h1>
        <p className="text-sm text-muted mb-8">{t("signInDescription")}</p>
        <div className="flex justify-center">
          <LoginButtons />
        </div>
      </div>
    </div>
  );
}
