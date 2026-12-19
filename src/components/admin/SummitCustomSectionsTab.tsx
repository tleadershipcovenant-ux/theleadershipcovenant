"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutGrid,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  SummitCustomSection,
  SummitCustomSectionCard,
  SummitCustomSectionLayout,
  SummitCustomSectionPlacement,
  SummitSectionKey,
  SummitSectionVisibility,
} from "@/content/summit";
import { cmsInputClass } from "@/components/admin/cms-fields";

export const BUILTIN_SECTIONS_META: Array<{
  key: SummitSectionKey;
  num: string;
  label: string;
  description: string;
}> = [
  {
    key: "hero",
    num: "01",
    label: "Hero Photographic Banner",
    description: "Top desktop & mobile event hero banner with Register CTA.",
  },
  {
    key: "objectives",
    num: "02",
    label: "Summit Objectives",
    description: '"What this summit is for ?" narrative & pillar cards.',
  },
  {
    key: "audience",
    num: "03",
    label: "Target Audience Roles",
    description: '"Who Should Attend ?" pull quote & leadership role cards.',
  },
  {
    key: "speakers",
    num: "04",
    label: "Speakers & Facilitators",
    description: "Distinguished speaker profiles with portraits & biographies.",
  },
  {
    key: "panel",
    num: "05",
    label: "Panel Discussion",
    description: "Moderator left frame & unified Panelists main card.",
  },
  {
    key: "schools",
    num: "06",
    label: "Participating Schools",
    description: "Full-width continuous marquee slider of partner school logos.",
  },
  {
    key: "videos",
    num: "07",
    label: "Watch & Relive Videos",
    description: "Interactive 3D highlight video slider from previous events.",
  },
  {
    key: "cta",
    num: "08",
    label: "Reserve Your Seat CTA",
    description: "Bottom dark-navy conversion banner with Apply & Contact buttons.",
  },
];

export const PLACEMENT_LABELS: Record<SummitCustomSectionPlacement, string> = {
  after_hero: "After 01 · Hero Banner",
  after_objectives: "After 02 · Summit Objectives",
  after_audience: "After 03 · Target Audience",
  after_speakers: "After 04 · Speakers & Facilitators",
  after_panel: "After 05 · Panel Discussion",
  after_schools: "After 06 · Participating Schools",
  after_videos: "After 07 · Watch & Relive Videos",
  after_cta: "After 08 · Reserve Seat CTA (Bottom)",
};

export const LAYOUT_LABELS: Record<SummitCustomSectionLayout, string> = {
  text_image: "Image & Text Split",
  cards_grid: "Feature / Agenda Cards Grid",
  centered_banner: "Executive Highlight Banner",
  gallery_strip: "Photo Showcase Gallery",
};

interface SummitCustomSectionsTabProps {
  sectionVisibility: SummitSectionVisibility;
  customSections: SummitCustomSection[];
  onToggleBuiltinSection: (key: SummitSectionKey) => void;
  onJumpToBuiltinTab: (key: SummitSectionKey) => void;
  onUpdateCustomSections: (
    nextSections: SummitCustomSection[],
    message: string
  ) => void;
  triggerImageUpload: (onUploaded: (url: string) => void) => void;
  isUploading: boolean;
}

export default function SummitCustomSectionsTab({
  sectionVisibility,
  customSections,
  onToggleBuiltinSection,
  onJumpToBuiltinTab,
  onUpdateCustomSections,
  triggerImageUpload,
  isUploading,
}: SummitCustomSectionsTabProps) {
  const [modalData, setModalData] = useState<SummitCustomSection | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  const visibleBuiltinCount = BUILTIN_SECTIONS_META.filter(
    (s) => sectionVisibility[s.key] !== false
  ).length;
  const visibleCustomCount = customSections.filter(
    (s) => s.visible !== false
  ).length;

  const handleOpenCreate = () => {
    setModalData({
      id: `custom-sec-${Date.now()}`,
      visible: true,
      placement: "after_panel",
      layout: "cards_grid",
      theme: "light",
      eyebrow: "Event Spotlight",
      heading: "Event Schedule & Key Sessions",
      body: "Explore key moments, breakout sessions, and leadership experiences designed for all participants.",
      image: "",
      imagePosition: "right",
      ctaLabel: "",
      ctaHref: "",
      cards: [
        {
          id: `card-${Date.now()}-1`,
          badge: "Session 01",
          title: "Opening Keynote & Leadership Vision",
          description:
            "Setting the stage for whole-school leadership culture and intentional impact.",
          image: "",
        },
        {
          id: `card-${Date.now()}-2`,
          badge: "Session 02",
          title: "Interactive Coaching Roundtables",
          description:
            "Peer collaboration and practical frameworks tailored for school leaders.",
          image: "",
        },
      ],
    });
    setEditingIndex(null);
  };

  const handleOpenEdit = (index: number) => {
    const target = customSections[index];
    if (!target) return;
    setModalData({
      ...target,
      cards: (target.cards || []).map((c) => ({ ...c })),
    });
    setEditingIndex(index);
  };

  const handleSaveModal = () => {
    if (!modalData || !modalData.heading.trim()) {
      alert("Please enter a heading for this section.");
      return;
    }
    const cleanSection: SummitCustomSection = {
      ...modalData,
      eyebrow: modalData.eyebrow.trim(),
      heading: modalData.heading.trim(),
      body: modalData.body.trim(),
      image: modalData.image?.trim() || "",
      ctaLabel: modalData.ctaLabel?.trim() || "",
      ctaHref: modalData.ctaHref?.trim() || "",
      cards: (modalData.cards || []).map((c, idx) => ({
        ...c,
        id: c.id || `card-${Date.now()}-${idx}`,
        badge: c.badge?.trim() || "",
        title: c.title.trim() || `Item ${idx + 1}`,
        description: c.description.trim(),
        image: c.image?.trim() || "",
      })),
    };

    const nextList = [...customSections];
    if (editingIndex !== null) {
      nextList[editingIndex] = cleanSection;
      onUpdateCustomSections(
        nextList,
        `Updated custom section "${cleanSection.heading}" and published live to /event.`
      );
    } else {
      nextList.push(cleanSection);
      onUpdateCustomSections(
        nextList,
        `Created new section "${cleanSection.heading}" and published live to /event.`
      );
    }
    setModalData(null);
    setEditingIndex(null);
  };

  const handleToggleCustomVisibility = (index: number) => {
    const target = customSections[index];
    if (!target) return;
    const nextVisible = target.visible === false ? true : false;
    const nextList = customSections.map((item, idx) =>
      idx === index ? { ...item, visible: nextVisible } : item
    );
    onUpdateCustomSections(
      nextList,
      `Section "${target.heading}" is now ${
        nextVisible ? "Visible" : "Hidden"
      } on /event.`
    );
  };

  const handleMoveCustomSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= customSections.length) return;
    const nextList = [...customSections];
    const temp = nextList[index];
    nextList[index] = nextList[target];
    nextList[target] = temp;
    onUpdateCustomSections(nextList, "Updated custom sections order.");
  };

  const handleConfirmDelete = () => {
    if (deleteIndex === null) return;
    const target = customSections[deleteIndex];
    const nextList = customSections.filter((_, i) => i !== deleteIndex);
    setDeleteIndex(null);
    onUpdateCustomSections(
      nextList,
      `Deleted custom section "${target?.heading || "Section"}" from /event.`
    );
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* CARD 1: BUILT-IN SECTIONS VISIBILITY CONTROLLER (SHOW / HIDE ANY)   */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
              Event Page Layout Control
            </span>
            <h2 className="text-xl font-serif font-black text-[#102E4D]">
              Show or Hide Any Event Page Section
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Instantly hide any section from the public <code>/event</code> page
              without losing its content. Changes publish live immediately.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
              {visibleBuiltinCount} / {BUILTIN_SECTIONS_META.length} Built-in Shown
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BUILTIN_SECTIONS_META.map((sec) => {
            const isShown = sectionVisibility[sec.key] !== false;
            return (
              <div
                key={sec.key}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 transition-all ${
                  isShown
                    ? "border-emerald-200 bg-white shadow-2xs"
                    : "border-dashed border-slate-300 bg-slate-50/90"
                }`}
              >
                <div className={isShown ? "opacity-100" : "opacity-55"}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#FF7900]">
                      Section {sec.num}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider ${
                        isShown
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {isShown ? "Shown" : "Hidden"}
                    </span>
                  </div>
                  <h3 className="font-serif font-extrabold text-sm text-[#102E4D] leading-snug">
                    {sec.label}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {sec.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onToggleBuiltinSection(sec.key)}
                    className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isShown
                        ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                    }`}
                  >
                    {isShown ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide Section</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Show Section</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToBuiltinTab(sec.key)}
                    className="py-1.5 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-[#102E4D] text-[11px] font-bold cursor-pointer"
                    title={`Edit ${sec.label}`}
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* CARD 2: CUSTOM SECTIONS BUILDER (+ CREATE NEW SECTIONS ON /event)   */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
              Custom Page Builder
            </span>
            <h2 className="text-xl font-serif font-black text-[#102E4D] flex items-center gap-2">
              <span>Custom Event Sections</span>
              <span className="text-xs font-sans font-extrabold px-2.5 py-0.5 rounded-full bg-[#102E4D]/10 text-[#102E4D]">
                {visibleCustomCount} Live / {customSections.length} Total
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Create brand-new sections (Agenda, Schedule, Sponsors, Photo Gallery,
              Special Announcements, etc.) and place them anywhere on the{" "}
              <code>/event</code> page.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Section</span>
          </button>
        </div>

        {customSections.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#102E4D]/10 text-[#102E4D] flex items-center justify-center mx-auto">
              <LayoutGrid className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-extrabold text-base text-[#102E4D]">
              No Custom Sections Added Yet
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Click <strong>Create New Section</strong> to add an Agenda, Sponsors
              Grid, Venue Details, Special Announcement Banner, or Photo Gallery
              anywhere on the Event page.
            </p>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#102E4D] hover:bg-[#001B33] text-[#FFC400] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Custom Section</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {customSections.map((sec, idx) => {
              const isShown = sec.visible !== false;
              return (
                <div
                  key={sec.id || idx}
                  className={`rounded-2xl border-2 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all ${
                    isShown
                      ? "border-[#D7F5EF] bg-white shadow-xs hover:shadow-md"
                      : "border-dashed border-slate-300 bg-slate-50/90"
                  }`}
                >
                  <div
                    className={`space-y-2 flex-1 min-w-0 ${
                      isShown ? "opacity-100" : "opacity-55"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#102E4D] text-[#FFC400]">
                        Custom #{idx + 1}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          isShown
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {isShown ? "Shown on /event" : "Hidden on /event"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-[#FF7900] border border-orange-200">
                        {PLACEMENT_LABELS[sec.placement]}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {LAYOUT_LABELS[sec.layout]}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 capitalize">
                        {sec.theme} Theme
                      </span>
                    </div>

                    <div>
                      {sec.eyebrow && (
                        <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#FF7900]">
                          {sec.eyebrow}
                        </p>
                      )}
                      <h3 className="font-serif font-extrabold text-lg text-[#102E4D] truncate">
                        {sec.heading}
                      </h3>
                      {sec.body && (
                        <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                          {sec.body}
                        </p>
                      )}
                      {sec.cards && sec.cards.length > 0 && (
                        <p className="text-[11px] font-bold text-[#102E4D]/70 mt-1">
                          Contains {sec.cards.length} item card
                          {sec.cards.length === 1 ? "" : "s"}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveCustomSection(idx, -1)}
                        className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === customSections.length - 1}
                        onClick={() => handleMoveCustomSection(idx, 1)}
                        className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleCustomVisibility(idx)}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                        isShown
                          ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                      }`}
                    >
                      {isShown ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Show</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(idx)}
                      className="px-3.5 py-2 rounded-xl bg-[#102E4D] hover:bg-[#001B33] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#FFC400]" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteIndex(idx)}
                      className="p-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                      title="Delete Section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* CREATE / EDIT CUSTOM SECTION MODAL                                  */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {modalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-[#001B33] text-white flex items-center justify-between gap-4 shrink-0">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FFC400]">
                  {editingIndex !== null
                    ? "Edit Custom Section"
                    : "Create New Event Page Section"}
                </span>
                <h3 className="font-serif font-black text-lg sm:text-xl">
                  {modalData.heading || "New Custom Section"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalData(null);
                  setEditingIndex(null);
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
              {/* Row 1: Placement, Layout, Theme, Visibility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Page Position (Where to Show)
                  </label>
                  <select
                    className={cmsInputClass}
                    value={modalData.placement}
                    onChange={(e) =>
                      setModalData({
                        ...modalData,
                        placement: e.target
                          .value as SummitCustomSectionPlacement,
                      })
                    }
                  >
                    {Object.entries(PLACEMENT_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Layout Style
                  </label>
                  <select
                    className={cmsInputClass}
                    value={modalData.layout}
                    onChange={(e) =>
                      setModalData({
                        ...modalData,
                        layout: e.target.value as SummitCustomSectionLayout,
                      })
                    }
                  >
                    {Object.entries(LAYOUT_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Background Theme
                  </label>
                  <select
                    className={cmsInputClass}
                    value={modalData.theme}
                    onChange={(e) =>
                      setModalData({
                        ...modalData,
                        theme: e.target.value as "light" | "navy" | "mint",
                      })
                    }
                  >
                    <option value="light">Clean White</option>
                    <option value="mint">Soft Mint</option>
                    <option value="navy">Executive Dark Navy</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Visibility on /event
                  </label>
                  <select
                    className={cmsInputClass}
                    value={modalData.visible ? "show" : "hide"}
                    onChange={(e) =>
                      setModalData({
                        ...modalData,
                        visible: e.target.value === "show",
                      })
                    }
                  >
                    <option value="show">✓ Visible on Page</option>
                    <option value="hide">✕ Hidden (Draft)</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Eyebrow, Heading, Body */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Eyebrow (Small Top Tag)
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={modalData.eyebrow}
                    placeholder="e.g. Summit Schedule"
                    onChange={(e) =>
                      setModalData({ ...modalData, eyebrow: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Main Section Heading *
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={modalData.heading}
                    placeholder="e.g. Event Agenda & Key Highlights"
                    onChange={(e) =>
                      setModalData({ ...modalData, heading: e.target.value })
                    }
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Narrative / Description
                  </label>
                  <textarea
                    rows={3}
                    className={cmsInputClass}
                    value={modalData.body}
                    placeholder="Write the main text or intro paragraph for this section..."
                    onChange={(e) =>
                      setModalData({ ...modalData, body: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Row 3: Section Image (for text_image & centered_banner) */}
              {(modalData.layout === "text_image" ||
                modalData.layout === "centered_banner") && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#102E4D]">
                      Section Feature Image (Optional)
                    </span>
                    {modalData.layout === "text_image" && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-500">
                          Image Side:
                        </span>
                        <select
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-[#102E4D]"
                          value={modalData.imagePosition || "right"}
                          onChange={(e) =>
                            setModalData({
                              ...modalData,
                              imagePosition:
                                e.target.value === "left" ? "left" : "right",
                            })
                          }
                        >
                          <option value="right">Right Side</option>
                          <option value="left">Left Side</option>
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={modalData.image || ""}
                      placeholder="Paste image URL or upload..."
                      onChange={(e) =>
                        setModalData({ ...modalData, image: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() =>
                        triggerImageUpload((url) =>
                          setModalData((prev) =>
                            prev ? { ...prev, image: url } : prev
                          )
                        )
                      }
                      className="px-4 py-2.5 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                  </div>
                  {modalData.image && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 max-h-40 w-fit bg-slate-900">
                      <img
                        src={modalData.image}
                        alt="Preview"
                        className="max-h-40 w-auto object-contain"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Row 4: Cards / Gallery Items Manager (for cards_grid & gallery_strip) */}
              {(modalData.layout === "cards_grid" ||
                modalData.layout === "gallery_strip") && (
                <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#102E4D] block">
                        {modalData.layout === "gallery_strip"
                          ? "Gallery Photos & Captions"
                          : "Section Cards"}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Add as many cards or images as you need for this section.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newCard: SummitCustomSectionCard = {
                          id: `card-${Date.now()}`,
                          badge:
                            modalData.layout === "cards_grid"
                              ? `Item ${(modalData.cards?.length || 0) + 1}`
                              : "",
                          title:
                            modalData.layout === "gallery_strip"
                              ? "Photo Caption"
                              : "New Card Title",
                          description: "Short description for this item.",
                          image: "",
                        };
                        setModalData({
                          ...modalData,
                          cards: [...(modalData.cards || []), newCard],
                        });
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#102E4D] hover:bg-[#001B33] text-[#FFC400] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Card</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(modalData.cards || []).map((card, cIdx) => (
                      <div
                        key={card.id || cIdx}
                        className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 relative"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#FF7900]">
                            Card #{cIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setModalData({
                                ...modalData,
                                cards: (modalData.cards || []).filter(
                                  (_, i) => i !== cIdx
                                ),
                              })
                            }
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                            title="Remove card"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {modalData.layout === "cards_grid" && (
                          <input
                            type="text"
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#FF7900]"
                            value={card.badge || ""}
                            placeholder="Optional badge (e.g. 9:30 AM · Session 1)"
                            onChange={(e) => {
                              const next = [...(modalData.cards || [])];
                              next[cIdx] = { ...card, badge: e.target.value };
                              setModalData({ ...modalData, cards: next });
                            }}
                          />
                        )}

                        <input
                          type="text"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-extrabold text-[#102E4D]"
                          value={card.title}
                          placeholder="Card Title / Caption"
                          onChange={(e) => {
                            const next = [...(modalData.cards || [])];
                            next[cIdx] = { ...card, title: e.target.value };
                            setModalData({ ...modalData, cards: next });
                          }}
                        />

                        <textarea
                          rows={2}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600"
                          value={card.description}
                          placeholder="Description..."
                          onChange={(e) => {
                            const next = [...(modalData.cards || [])];
                            next[cIdx] = {
                              ...card,
                              description: e.target.value,
                            };
                            setModalData({ ...modalData, cards: next });
                          }}
                        />

                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-600"
                            value={card.image || ""}
                            placeholder="Optional card image URL..."
                            onChange={(e) => {
                              const next = [...(modalData.cards || [])];
                              next[cIdx] = { ...card, image: e.target.value };
                              setModalData({ ...modalData, cards: next });
                            }}
                          />
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() =>
                              triggerImageUpload((url) => {
                                setModalData((prev) => {
                                  if (!prev) return prev;
                                  const next = [...(prev.cards || [])];
                                  if (next[cIdx]) {
                                    next[cIdx] = { ...next[cIdx], image: url };
                                  }
                                  return { ...prev, cards: next };
                                });
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#102E4D] text-[11px] font-bold shrink-0 cursor-pointer"
                            title="Upload card image"
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Row 5: Optional CTA Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Optional Action Button Label
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={modalData.ctaLabel || ""}
                    placeholder="e.g. Download Brochure or Register Now"
                    onChange={(e) =>
                      setModalData({ ...modalData, ctaLabel: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Optional Action Button Link (URL / Path)
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={modalData.ctaHref || ""}
                    placeholder="e.g. /apply?activity=school-impact-summit-2026#apply-form"
                    onChange={(e) =>
                      setModalData({ ...modalData, ctaHref: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setModalData(null);
                  setEditingIndex(null);
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveModal}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {editingIndex !== null
                    ? "Save & Publish Section"
                    : "Create & Publish Section"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-serif font-black text-lg text-[#102E4D]">
              Delete Custom Section?
            </h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Are you sure you want to permanently remove{" "}
              <strong className="text-[#102E4D]">
                &ldquo;{customSections[deleteIndex]?.heading}&rdquo;
              </strong>{" "}
              from the Event page?
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteIndex(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
