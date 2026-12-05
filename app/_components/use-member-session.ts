"use client";

import { useEffect, useState } from "react";

let pending: Promise<boolean> | undefined;

// The CDN checks only the presence of the existing HttpOnly cookie. The API
// still authenticates every member request. Concurrent readers share one HEAD.
function readPresence() {
  pending ??= fetch("/member-session.txt", { method: "HEAD", cache: "no-store" })
    .then((response) => !response.ok || response.headers.get("x-atlas-has-session") === "1")
    .catch(() => true)
    .finally(() => { pending = undefined; });
  return pending;
}

export function useMemberSession(enabled = true) {
  const [present, setPresent] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    function refresh() {
      void readPresence().then((value) => { if (active) setPresent(value); });
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [enabled]);
  return enabled ? present : undefined;
}
