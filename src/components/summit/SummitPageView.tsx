"use client";

import React from "react";
import Link from "next/link";
import { MdArrowForward, MdKeyboardArrowDown } from "react-icons/md";
import { useSummitPageContent } from "@/lib/cms-client";
import type { SummitPageContent } from "@/content/summit";
import SummitObjectivesAndAudience from "@/components/summit/SummitObjectivesAndAudience";
import SummitInteractiveSections from "@/components/summit/SummitInteractiveSections";
import SummitCustomSectionsRenderer from "@/components/summit/SummitCustomSectionsRenderer";

export default function SummitPageView({
  initialContent,
}: {
  initialContent?: SummitPageContent;
} = {}) {
  const content = useSummitPageContent(initialContent);
  const hero = content.hero;
  const vis = content.sectionVisibility;
  const customSections = content.customSections || [];

  const rawDesktop = (hero.desktopImage || "").trim();
  const rawMobile = (hero.mobileImage || "").trim();

  const isDefaultDesktop =
    !rawDesktop ||
    rawDesktop === "/Submit/Hero.png" ||
    rawDesktop === "/Submit/Hero.webp";
  const isDefaultMobile =
    !rawMobile ||
    rawDesktop === "" && !rawMobile ||
    rawMobile === "/Submit/Mobile%20devices%20hero%20section.png" ||
    rawMobile === "/Submit/Mobile devices hero section.png" ||
    rawMobile === "/Submit/Mobile%20devices%20hero%20section.webp" ||
    rawMobile === "/Submit/Mobile devices hero section.webp";

  const desktopSrc = isDefaultDesktop ? "/Submit/Hero.png" : rawDesktop;
  const mobileSrc = isDefaultMobile
    ? "/Submit/Mobile%20devices%20hero%20section.png"
    : rawMobile;

  return (
    <main className="w-full pt-[68px] md:pt-[112px]">
      {/* 1. Summit Hero Banner Section */}
      {vis.hero !== false && (
        <section className="relative w-full overflow-hidden bg-[#001B33] border-b border-[#D7F5EF] flex items-center justify-center shadow-xs">
          {/* Top Signature Accent Bar */}
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400] z-20" />

          {/* Bottom Signature Accent Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400] z-20 shadow-xs" />

          <div className="w-full max-w-[1920px] mx-auto flex items-center justify-center relative">
            {/* Responsive Hero Picture: Mobile Devices (<640px) use mobile hero, Tablet/Desktop (>=640px) use wide hero */}
            <picture
              key={`${desktopSrc}|${mobileSrc}`}
              className="w-full flex items-center justify-center"
            >
              {/* Mobile WebP (<640px) — only when using the default built-in mobile image or an explicit .webp */}
              {(isDefaultMobile || mobileSrc.toLowerCase().endsWith(".webp")) && (
                <source
                  type="image/webp"
                  media="(max-width: 639px)"
                  srcSet={
                    isDefaultMobile
                      ? "/Submit/Mobile%20devices%20hero%20section.webp"
                      : mobileSrc
                  }
                />
              )}
              {/* Mobile Image (<640px) */}
              <source media="(max-width: 639px)" srcSet={mobileSrc} />

              {/* Desktop WebP (>=640px) — only when using the default built-in desktop image or an explicit .webp */}
              {(isDefaultDesktop || desktopSrc.toLowerCase().endsWith(".webp")) && (
                <source
                  type="image/webp"
                  media="(min-width: 640px)"
                  srcSet={isDefaultDesktop ? "/Submit/Hero.webp" : desktopSrc}
                />
              )}
              {/* Desktop Image (>=640px) */}
              <source media="(min-width: 640px)" srcSet={desktopSrc} />

              <img
                key={desktopSrc}
                src={desktopSrc}
                alt={
                  hero.imageAlt ||
                  "The School Impact Summit 2026 - Educational Leadership Conference"
                }
                className="w-full h-auto max-h-[85vh] object-contain sm:object-cover object-center select-none"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                width={1920}
                height={1080}
              />
            </picture>

            {/* Minimal Elegant Scroll-Down Icon */}
            <a
              href={hero.scrollTarget || "#objective"}
              aria-label="Scroll to Objectives"
              className="hidden sm:flex absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 flex-col items-center gap-1 group text-white/90 hover:text-[#FFC400] transition-all p-2 rounded-full focus:outline-none focus:ring-2 focus:ring-[#FFC400]/50"
            >
              <div className="w-6 h-10 rounded-full border-2 border-white/60 group-hover:border-[#FFC400] flex items-start justify-center p-1.5 transition-colors shadow-md bg-black/20 backdrop-blur-xs">
                <span className="w-1.5 h-2.5 rounded-full bg-[#FFC400] animate-bounce" />
              </div>
              <MdKeyboardArrowDown className="text-white/80 group-hover:text-[#FFC400] text-sm -mt-0.5 transition-colors" />
            </a>

            {/* Register Now CTA Button (Right Bottom, Scaled Responsively for Mobile & Desktop) */}
            <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 lg:bottom-8 lg:right-8 z-30">
              <Link
                href={hero.registerCtaHref || "/apply?activity=school-impact-summit-2026#apply-form"}
                className="px-3.5 py-2 sm:px-6 sm:py-3.5 rounded-lg sm:rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white font-extrabold text-[11px] sm:text-sm uppercase tracking-wider shadow-xl shadow-black/40 hover:shadow-2xl hover:-translate-y-0.5 active:scale-95 transition-all inline-flex items-center gap-1.5 sm:gap-2 group ring-1 sm:ring-2 ring-white/25"
              >
                <span>{hero.registerCtaLabel || "Register Now"}</span>
                <MdArrowForward className="text-sm sm:text-base group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Custom Sections Placed After Hero */}
      <SummitCustomSectionsRenderer
        sections={customSections}
        placement="after_hero"
      />

      {/* 2 & 3. Objectives & Target Audience Sections */}
      <SummitObjectivesAndAudience
        objectives={content.objectives}
        audience={content.audience}
        sectionVisibility={vis}
        customSections={customSections}
      />

      {/* 5, 6, 9. Interactive Animated Sections (Speakers, Panel Discussion, Participating Schools, Video Slider, CTA) */}
      <SummitInteractiveSections
        speakers={content.speakers}
        panelDiscussion={content.panelDiscussion}
        participatingSchools={content.participatingSchools}
        videos={content.videos}
        registration={content.registration}
        sectionVisibility={vis}
        customSections={customSections}
      />
    </main>
  );
}

