"use client";

import { useEffect, useState } from "react";

export function useDeferredRender(delayMs: number = 1000) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const schedule = (cb: () => void) => {
      const idleWindow = window as Window & {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      };
      if (typeof idleWindow.requestIdleCallback === "function") {
        idleWindow.requestIdleCallback(cb, { timeout: delayMs });
      } else {
        setTimeout(cb, delayMs);
      }
    };

    schedule(() => setReady(true));
  }, [delayMs]);

  return ready;
}
