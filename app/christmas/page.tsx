import type { Metadata } from "next";
import ChristmasExperience from "@/components/christmas/ChristmasExperience";
export const metadata: Metadata = {
  referrer: "no-referrer",
  title: "Christmas Family & Santa Photography in North Vancouver · 2026",
  description: "Christmas photos with Santa for families with kids in North Vancouver. $150 plus GST ($157.50 total), 60 minutes, three Christmas sets and at least 10 edited digital photos. December 18–20, 2026 only. Friday 3–5 pm; Saturday and Sunday 12–6 pm. Choose a one-hour appointment and pay in full at booking. Optional printed albums available.",
  alternates: { canonical: "/christmas" },
  openGraph: { title: "Christmas photos with Santa · North Vancouver | Arman Arai", description: "For families with kids. 60 minutes, three Christmas sets and at least 10 edited digital photos. $150 + GST ($157.50 total). December 18–20 only. Friday 3–5 pm; Saturday & Sunday 12–6 pm. Select your hour and pay in full.", url: "/christmas", images: [{ url: "https://cdn.armanarai.ca/christmas/2026/real-sessions-dec10/family-christmas-1600.webp", width: 1600, height: 1064, alt: "A family gathered around a plush reindeer in the Christmas studio" }] },
};
export default function ChristmasPage() { return <ChristmasExperience simple />; }
