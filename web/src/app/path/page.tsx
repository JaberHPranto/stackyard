import type { Metadata } from "next";
import { loadLab } from "@/features/lab/load";
import { PathScreen } from "@/features/map/path-screen";

export const metadata: Metadata = { title: "Course list" };

export default async function PathPage() {
  return <PathScreen lab={await loadLab()} />;
}
