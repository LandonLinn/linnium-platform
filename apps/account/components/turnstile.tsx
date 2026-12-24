"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render(
    element: HTMLElement,
    options: {
      sitekey: string;
      theme: "dark" | "light";
      appearance: "interaction-only";
      callback: (token: string) => void;
      "expired-callback": () => void;
    },
  ): string;
  remove(id: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Cloudflare's bot check (I-06). Usually invisible. Shows nothing at all until
 * a site key is set. A token works once, so change `key` after a failed try.
 */
export function Turnstile({
  theme = "dark",
  onToken,
}: {
  theme?: "dark" | "light";
  onToken: (token: string | undefined) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const api = window.turnstile;
    if (!siteKey || !ready || !api || !box.current) return;
    const id = api.render(box.current, {
      sitekey: siteKey,
      theme,
      appearance: "interaction-only",
      callback: onToken,
      "expired-callback": () => onToken(undefined),
    });
    return () => api.remove(id);
  }, [ready, theme, onToken]);

  if (!siteKey) return null;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <div ref={box} />
    </>
  );
}
