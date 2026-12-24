"use client";

import { readConsent } from "@linnium/config/consent";
import { useEffect } from "react";

let started = false;

/**
 * Loads PostHog only when the consent cookie from linnium.com allows analytics
 * (AC-07). It is only on signed-in pages, so invite links are never recorded.
 */
export function Analytics() {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
    const allowed =
      readConsent(document.cookie)?.analytics ||
      (process.env.NODE_ENV === "development" &&
        process.env.NEXT_PUBLIC_POSTHOG_DEV_CONSENT === "true");
    if (started || !allowed || !key || !host) return;
    started = true;
    void import("posthog-js").then(({ default: posthog }) =>
      posthog.init(key, {
        api_host: host,
        capture_pageview: "history_change",
        person_profiles: "identified_only",
        // Screens show names, emails and invoices, so page contents stay out.
        autocapture: false,
        disable_session_recording: true,
        disable_surveys: true,
      }),
    );
  }, []);
  return null;
}
