"use client";

import { useEffect, useState } from "react";

// The current time, kept fresh enough for a countdown in minutes. It also
// catches up the moment a tab that's been in the background is looked at.
export function useNow(every = 20_000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [every]);

  return now;
}
