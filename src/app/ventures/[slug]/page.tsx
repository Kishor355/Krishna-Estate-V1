import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VentureView } from "@/components/VentureView";
import { ALL_VENTURES, getVenture } from "@/lib/plans";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import type { Venture } from "@/lib/types";

export function generateStaticParams() {
  return ALL_VENTURES.map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const venture = getVenture(slug);
  if (!venture) return { title: HOSTED_BETA ? "Shared layout — Krishna Estates" : "Layout not found" };
  return { title: `${venture.name} — Krishna Estates`, description: `${venture.tagline}. ${venture.location}, ${venture.city}.` };
}

function hostedPlaceholder(slug: string): Venture {
  return {
    slug, name: "Loading layout…", location: "", city: "", kind: "land",
    tagline: "Interactive Plan & 3D", description: "", planW: 1200, planH: 900,
    surveyNo: "To be confirmed", approval: "To be confirmed", totalArea: "To be confirmed",
    plots: [], updatedDaysAgo: 0, manualOverlayOnly: true,
  };
}

export default async function VenturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const venture = getVenture(slug);
  if (!venture && !HOSTED_BETA) notFound();
  return <VentureView venture={venture ?? hostedPlaceholder(slug)} />;
}
