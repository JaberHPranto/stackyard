"use client";

import dynamic from "next/dynamic";

/** CodeMirror needs a browser, so it never renders on the server. */
export const LazySqlEditor = dynamic(() => import("./sql-editor"), {
  ssr: false,
  loading: () => (
    <p className="min-h-[420px] px-6 py-5 text-muted">Opening the editor…</p>
  ),
});
