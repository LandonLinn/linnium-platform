"use client";

import { useToast } from "@linnium/ui";
import { useState } from "react";

/** Ends the session, then loads sign-in fresh so nothing stays in memory. */
export function useSignOut() {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error(`Sign out failed: ${response.status}`);
      const { redirectTo } = (await response.json()) as { redirectTo: string };
      window.location.assign(redirectTo);
    } catch {
      setPending(false);
      toast({
        tone: "error",
        title: "Couldn’t sign out",
        detail: "Nothing was changed. Check your connection and try again.",
      });
    }
  }
  return { signOut: () => void signOut(), pending };
}
