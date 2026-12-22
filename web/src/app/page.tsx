import { loadLab } from "@/features/lab/load";
import { MapScreen } from "@/features/map/map-screen";

export default async function MapPage() {
  return <MapScreen lab={await loadLab()} />;
}
