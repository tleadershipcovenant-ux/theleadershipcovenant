import React from "react";
import ReactDOM from "react-dom";
import type { Metadata } from "next";
import SummitPageView from "@/components/summit/SummitPageView";
import { SITE_URL } from "@/config/site";
import { SummitStructuredData } from "@/components/seo/StructuredData";
import { getCmsPage } from "@/lib/firebase-cms";
import { normalizeSummitCms } from "@/content/summit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "The School Impact Summit 2026 - The Leadership Covenant",
  description:
    "The School Impact Summit 2026: 28 November 2026, Islamabad. Objectives, who should attend, speakers, panel discussion, participating schools, past highlights and testimonials. Register online in minutes.",
  keywords: [
    "The School Impact Summit 2026",
    "School Impact Summit Islamabad",
    "Educational Leadership Summit Pakistan",
    "Fazal Niazi FranklinCovey",
    "Ubaid ur Rehman Summit",
    "Principal Conference Islamabad 2026",
  ],
  alternates: {
    canonical: "/event",
  },
  openGraph: {
    title: "The School Impact Summit 2026 - The Leadership Covenant",
    description:
      "The School Impact Summit 2026: 28 November 2026, Islamabad. Objectives, who should attend, speakers, panel discussion, participating schools, past highlights and testimonials. Register online in minutes.",
    url: `${SITE_URL}/event`,
    siteName: "The Leadership Covenant",
    images: [
      {
        url: "/OG_Image.png",
        width: 1672,
        height: 941,
        alt: "The School Impact Summit 2026 - The Leadership Covenant",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The School Impact Summit 2026 - The Leadership Covenant",
    description:
      "The School Impact Summit 2026: 28 November 2026, Islamabad. Objectives, who should attend, speakers, panel discussion, participating schools, past highlights and testimonials. Register online in minutes.",
    images: ["/OG_Image.png"],
  },
};

export default async function EventPage() {
  const cmsRecord = await getCmsPage("summit");
  const initialContent = normalizeSummitCms(cmsRecord?.content);

  const rawDesktop = (initialContent.hero.desktopImage || "").trim();
  const rawMobile = (initialContent.hero.mobileImage || "").trim();

  const isDefaultDesktop =
    !rawDesktop ||
    rawDesktop === "/Submit/Hero.png" ||
    rawDesktop === "/Submit/Hero.webp";
  const isDefaultMobile =
    !rawMobile ||
    rawMobile === "/Submit/Mobile%20devices%20hero%20section.png" ||
    rawMobile === "/Submit/Mobile devices hero section.png" ||
    rawMobile === "/Submit/Mobile%20devices%20hero%20section.webp" ||
    rawMobile === "/Submit/Mobile devices hero section.webp";

  const preloadDesktop = isDefaultDesktop ? "/Submit/Hero.webp" : rawDesktop;
  const preloadMobile = isDefaultMobile
    ? "/Submit/Mobile%20devices%20hero%20section.webp"
    : rawMobile;

  ReactDOM.preload(preloadDesktop, {
    as: "image",
    fetchPriority: "high",
  });
  ReactDOM.preload(preloadMobile, {
    as: "image",
    fetchPriority: "high",
  });

  return (
    <>
      <SummitStructuredData />
      <SummitPageView initialContent={initialContent} />
    </>
  );
}
