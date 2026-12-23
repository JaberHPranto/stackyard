"use client";

import { useEffect, useState } from "react";
import type { CoachReply, CoachRequest } from "./messages";

/** Null until the server has said whether Chip can reply. */
export function useCoachConnected() {
  const [connected, setConnected] = useState<boolean | null>(null);
  useEffect(() => {
    let current = true;
    fetch("/api/coach")
      .then((response) => response.json())
      .then((body: { connected: boolean }) => body.connected)
      .catch(() => false)
      .then((value) => {
        if (current) setConnected(value);
      });
    return () => {
      current = false;
    };
  }, []);
  return connected;
}

export async function askChip(request: CoachRequest): Promise<CoachReply> {
  try {
    const response = await fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    return await response.json();
  } catch {
    return { problem: "The app didn't answer. Check that it's still running." };
  }
}
