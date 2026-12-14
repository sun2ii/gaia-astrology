import type { Metadata } from "next";
import { NightSkyClient } from "@/components/NightSkyClient";

export const metadata: Metadata = {
  title: "Live Sky",
  description: "An interactive look-up chart of the sky from wherever you stand: stars, constellations, the planets, and the same sky read through astrology.",
};

export default function SkyPage() {
  return <NightSkyClient />;
}
