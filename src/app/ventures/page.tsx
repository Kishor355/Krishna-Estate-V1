import type { Metadata } from "next";
import { CatalogueBrowser } from "@/components/CatalogueBrowser";

export const metadata: Metadata = {
  title: "All layouts — Krishna Estates",
  description: "Search and explore every published Krishna Estates layout through interactive Plans, 3D views and original sources.",
};

export default function VenturesPage() {
  return <CatalogueBrowser />;
}
