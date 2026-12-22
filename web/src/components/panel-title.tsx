import type { ReactNode } from "react";

export function PanelTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-pixel text-[30px] leading-8">{children}</h2>;
}
