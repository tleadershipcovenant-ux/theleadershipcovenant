"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { MdArrowForward } from "react-icons/md";
import type {
  SummitCustomSection,
  SummitCustomSectionPlacement,
} from "@/content/summit";

interface SummitCustomSectionsRendererProps {
  sections?: SummitCustomSection[];
  placement: SummitCustomSectionPlacement;
}

export default function SummitCustomSectionsRenderer({
  sections = [],
  placement,
}: SummitCustomSectionsRendererProps) {
  const activeSections = sections.filter(
    (s) => s && s.visible !== false && s.placement === placement
  );

  if (activeSections.length === 0) return null;

  return (
    <>
      {activeSections.map((section) => {
        const isNavy = section.theme === "navy";
        const isMint = section.theme === "mint";

        const sectionBg = isNavy
          ? "bg-gradient-to-br from-[#001B33] via-[#0B2540] to-[#001B33] text-white"
          : isMint
          ? "bg-[#EFFBF8]/75 text-[#102E4D]"
          : "bg-white text-[#102E4D]";

        const headingColor = isNavy ? "text-white" : "text-[#102E4D]";
        const bodyColor = isNavy ? "text-slate-300" : "text-slate-600";
        const eyebrowColor = isNavy ? "text-[#FFC400]" : "text-[#FF7900]";
        const eyebrowLine = isNavy ? "bg-[#FFC400]" : "bg-[#FF7900]";

        return (
          <section
            key={section.id}
            id={section.id}
            className={`w-full py-10 sm:py-14 lg:py-16 relative overflow-hidden scroll-mt-20 md:scroll-mt-28 ${sectionBg}`}
          >
            {/* Subtle top divider */}
            <div
              className={`absolute top-0 left-0 right-0 h-[1px] ${
                isNavy ? "bg-white/10" : "bg-[#D7F5EF]"
              }`}
            />

            {!isNavy && (
              <>
                <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-[#D7F5EF]/50 blur-3xl pointer-events-none transform-gpu" />
                <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-[#DDEFF7]/50 blur-3xl pointer-events-none transform-gpu" />
              </>
            )}

            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              {/* LAYOUT 1: CENTERED BANNER */}
              {section.layout === "centered_banner" && (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative overflow-hidden rounded-3xl p-8 sm:p-12 lg:p-14 shadow-xl border text-center max-w-5xl mx-auto ${
                    isNavy
                      ? "bg-white/5 border-white/15"
                      : isMint
                      ? "bg-white border-[#C8EFE6]"
                      : "bg-[#FAFCFB] border-[#D7F5EF]"
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#102E4D] via-[#FFC400] to-[#FF7900]" />
                  {section.eyebrow && (
                    <div
                      className={`inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-widest mb-2.5 ${eyebrowColor}`}
                    >
                      <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                      <span>{section.eyebrow}</span>
                      <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                    </div>
                  )}
                  <h2
                    className={`font-serif font-extrabold text-2xl sm:text-4xl lg:text-5xl tracking-tight leading-tight ${headingColor}`}
                  >
                    {section.heading}
                  </h2>
                  <div className="w-20 h-1 bg-[#FFC400] mx-auto mt-3.5 rounded-full" />
                  {section.body && (
                    <p
                      className={`text-sm sm:text-base leading-relaxed max-w-3xl mx-auto mt-5 whitespace-pre-line ${bodyColor}`}
                    >
                      {section.body}
                    </p>
                  )}
                  {section.image && (
                    <div className="mt-7 rounded-2xl overflow-hidden border border-[#D7F5EF]/50 max-w-3xl mx-auto shadow-md">
                      <img
                        src={section.image}
                        alt={section.heading}
                        className="w-full h-auto max-h-[420px] object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  {section.ctaLabel && section.ctaHref && (
                    <div className="mt-7">
                      <Link
                        href={section.ctaHref}
                        className="h-11 px-7 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition-all"
                      >
                        <span>{section.ctaLabel}</span>
                        <MdArrowForward className="text-base" />
                      </Link>
                    </div>
                  )}
                </motion.div>
              )}

              {/* LAYOUT 2: TEXT + IMAGE SPLIT */}
              {section.layout === "text_image" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center max-w-6xl mx-auto">
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5 }}
                    className={`${
                      section.image ? "lg:col-span-6" : "lg:col-span-12 text-center max-w-3xl mx-auto"
                    } ${section.imagePosition === "left" ? "lg:order-2" : "lg:order-1"}`}
                  >
                    {section.eyebrow && (
                      <div
                        className={`inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-widest mb-2.5 ${eyebrowColor}`}
                      >
                        <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                        <span>{section.eyebrow}</span>
                      </div>
                    )}
                    <h2
                      className={`font-serif font-extrabold text-2xl sm:text-4xl lg:text-[42px] tracking-tight leading-tight ${headingColor}`}
                    >
                      {section.heading}
                    </h2>
                    <div
                      className={`w-20 h-1 bg-[#FFC400] mt-3.5 rounded-full ${
                        section.image ? "" : "mx-auto"
                      }`}
                    />
                    {section.body && (
                      <p
                        className={`text-sm sm:text-[15.5px] leading-relaxed mt-5 whitespace-pre-line ${bodyColor}`}
                      >
                        {section.body}
                      </p>
                    )}
                    {section.ctaLabel && section.ctaHref && (
                      <div className="mt-6">
                        <Link
                          href={section.ctaHref}
                          className="h-11 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition-all"
                        >
                          <span>{section.ctaLabel}</span>
                          <MdArrowForward className="text-base" />
                        </Link>
                      </div>
                    )}
                  </motion.div>

                  {section.image && (
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{ duration: 0.5, delay: 0.08 }}
                      className={`lg:col-span-6 ${
                        section.imagePosition === "left" ? "lg:order-1" : "lg:order-2"
                      }`}
                    >
                      <div
                        className={`rounded-3xl overflow-hidden shadow-xl border ${
                          isNavy ? "border-white/15 bg-white/5" : "border-[#D7F5EF] bg-white"
                        }`}
                      >
                        <img
                          src={section.image}
                          alt={section.heading}
                          className="w-full h-auto max-h-[460px] object-cover"
                          loading="lazy"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* LAYOUT 3: CARDS GRID */}
              {section.layout === "cards_grid" && (
                <div>
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5 }}
                    className="text-center max-w-3xl mx-auto mb-10 sm:mb-12"
                  >
                    {section.eyebrow && (
                      <div
                        className={`inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-widest mb-2.5 ${eyebrowColor}`}
                      >
                        <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                        <span>{section.eyebrow}</span>
                        <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                      </div>
                    )}
                    <h2
                      className={`font-serif font-extrabold text-2xl sm:text-4xl lg:text-5xl tracking-tight leading-tight ${headingColor}`}
                    >
                      {section.heading}
                    </h2>
                    <div className="w-20 h-1 bg-[#FFC400] mx-auto mt-3.5 rounded-full" />
                    {section.body && (
                      <p
                        className={`text-xs sm:text-[15px] leading-relaxed mt-4 whitespace-pre-line ${bodyColor}`}
                      >
                        {section.body}
                      </p>
                    )}
                  </motion.div>

                  {section.cards && section.cards.length > 0 && (
                    <div
                      className={`grid grid-cols-1 ${
                        section.cards.length === 1
                          ? "max-w-xl mx-auto"
                          : section.cards.length === 2
                          ? "md:grid-cols-2 max-w-4xl mx-auto"
                          : section.cards.length === 4
                          ? "sm:grid-cols-2 lg:grid-cols-4"
                          : "md:grid-cols-3 max-w-6xl mx-auto"
                      } gap-5 sm:gap-6 items-stretch`}
                    >
                      {section.cards.map((card, cIdx) => (
                        <motion.div
                          key={card.id || cIdx}
                          initial={{ opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, margin: "-30px" }}
                          transition={{ duration: 0.45, delay: 0.06 * cIdx }}
                          className={`rounded-2xl border overflow-hidden flex flex-col shadow-sm hover:shadow-lg transition-all duration-200 relative ${
                            isNavy
                              ? "bg-white/10 border-white/15 text-white"
                              : "bg-white border-[#D7F5EF] hover:border-[#FFC400]"
                          }`}
                        >
                          <div className="h-1 w-full bg-gradient-to-r from-[#102E4D] via-[#FFC400] to-[#FF7900]" />
                          {card.image && (
                            <div className="aspect-video w-full overflow-hidden bg-slate-900">
                              <img
                                src={card.image}
                                alt={card.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="p-5 sm:p-6 flex flex-col flex-1">
                            {card.badge && (
                              <span className="self-start text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FF7900]/15 text-[#FF7900] border border-[#FF7900]/25 mb-2.5">
                                {card.badge}
                              </span>
                            )}
                            <h3
                              className={`font-serif font-extrabold text-lg sm:text-xl leading-snug mb-2 ${headingColor}`}
                            >
                              {card.title}
                            </h3>
                            <p
                              className={`text-xs sm:text-[13.5px] leading-relaxed whitespace-pre-line ${bodyColor}`}
                            >
                              {card.description}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {section.ctaLabel && section.ctaHref && (
                    <div className="mt-8 text-center">
                      <Link
                        href={section.ctaHref}
                        className="h-11 px-7 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition-all"
                      >
                        <span>{section.ctaLabel}</span>
                        <MdArrowForward className="text-base" />
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* LAYOUT 4: GALLERY STRIP */}
              {section.layout === "gallery_strip" && (
                <div>
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5 }}
                    className="text-center max-w-3xl mx-auto mb-10 sm:mb-12"
                  >
                    {section.eyebrow && (
                      <div
                        className={`inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-widest mb-2.5 ${eyebrowColor}`}
                      >
                        <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                        <span>{section.eyebrow}</span>
                        <span className={`w-5 h-[2px] inline-block ${eyebrowLine}`} />
                      </div>
                    )}
                    <h2
                      className={`font-serif font-extrabold text-2xl sm:text-4xl lg:text-5xl tracking-tight leading-tight ${headingColor}`}
                    >
                      {section.heading}
                    </h2>
                    <div className="w-20 h-1 bg-[#FFC400] mx-auto mt-3.5 rounded-full" />
                    {section.body && (
                      <p
                        className={`text-xs sm:text-[15px] leading-relaxed mt-4 whitespace-pre-line ${bodyColor}`}
                      >
                        {section.body}
                      </p>
                    )}
                  </motion.div>

                  {section.cards && section.cards.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
                      {section.cards.map((card, cIdx) => (
                        <div
                          key={card.id || cIdx}
                          className={`rounded-2xl overflow-hidden border shadow-sm hover:shadow-lg transition-all group ${
                            isNavy
                              ? "bg-white/5 border-white/15"
                              : "bg-white border-[#D7F5EF]"
                          }`}
                        >
                          {card.image && (
                            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                              <img
                                src={card.image}
                                alt={card.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                loading="lazy"
                              />
                            </div>
                          )}
                          {(card.title || card.description) && (
                            <div className="p-4">
                              {card.title && (
                                <h4
                                  className={`font-serif font-bold text-base ${headingColor}`}
                                >
                                  {card.title}
                                </h4>
                              )}
                              {card.description && (
                                <p className={`text-xs mt-1 ${bodyColor}`}>
                                  {card.description}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
