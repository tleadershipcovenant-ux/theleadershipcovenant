"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  Check,
  Play,
  Video,
  Users,
  Compass,
  GraduationCap,
  Building2,
  BookOpen,
  HeartHandshake,
  Target,
} from "lucide-react";
import { MdArrowForward, MdClose } from "react-icons/md";
import {
  SUMMIT_CONTENT,
  PANEL_FRAME_COLOR_OPTIONS,
  getPanelFrameColorStyle,
  normalizeSummitCms,
  type PanelFrameColor,
  type SummitPageContent,
  type SummitSpeaker,
  type SummitPanelMember,
  type SummitParticipatingSchool,
  type SummitVideoItem,
  type SummitObjectiveItem,
  type SummitAudienceRole,
  type SummitSectionKey,
  type SummitCustomSection,
} from "@/content/summit";
import { invalidateCmsClientCache } from "@/lib/cms-client";
import { cmsInputClass } from "@/components/admin/cms-fields";
import SummitCustomSectionsTab from "@/components/admin/SummitCustomSectionsTab";

function extractYouTubeId(urlOrId: string): string {
  const clean = urlOrId.trim();
  if (!clean) return "";
  // Check for standard YouTube URL patterns
  const match = clean.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  if (match && match[1]) return match[1];
  // Direct 11-char ID
  if (/^[\w-]{11}$/.test(clean)) return clean;
  return clean;
}

const AUDIENCE_ICON_OPTIONS = [
  { value: "building", label: "Building / Landmark", icon: Building2 },
  { value: "graduation", label: "Graduation Cap", icon: GraduationCap },
  { value: "book", label: "Book Open", icon: BookOpen },
  { value: "heart", label: "Heart / Well-being", icon: HeartHandshake },
  { value: "compass", label: "Compass / Navigation", icon: Compass },
] as const;

export default function SummitCmsEditor({
  initialContent,
  initialVisible = true,
}: {
  initialContent?: SummitPageContent;
  initialVisible?: boolean;
} = {}) {
  const startContent = initialContent || SUMMIT_CONTENT;
  const [content, setContent] = useState<SummitPageContent>(startContent);
  const [visible, setVisible] = useState(initialVisible);
  const [original, setOriginal] = useState(
    JSON.stringify({ ...startContent, _visible: initialVisible })
  );
  const [loading, setLoading] = useState(!initialContent);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [activeTab, setActiveTab] = useState<
    | "hero"
    | "objectives"
    | "audience"
    | "speakers"
    | "panel"
    | "schools"
    | "videos"
    | "cta"
    | "sections"
  >("hero");

  // Speaker Modal State
  const [editingSpeakerIndex, setEditingSpeakerIndex] = useState<number | null>(null);
  const [isAddingSpeaker, setIsAddingSpeaker] = useState(false);
  const [speakerModalData, setSpeakerModalData] = useState<SummitSpeaker | null>(null);
  const [speakerModalPosition, setSpeakerModalPosition] = useState<number>(0);

  // Panel Discussion Member Modal State
  const [editingPanelIndex, setEditingPanelIndex] = useState<number | null>(null);
  const [isAddingPanel, setIsAddingPanel] = useState(false);
  const [panelModalData, setPanelModalData] = useState<SummitPanelMember | null>(null);
  const [panelModalPosition, setPanelModalPosition] = useState<number>(0);

  // Participating School Modal State
  const [editingSchoolIndex, setEditingSchoolIndex] = useState<number | null>(null);
  const [isAddingSchool, setIsAddingSchool] = useState(false);
  const [schoolModalData, setSchoolModalData] = useState<SummitParticipatingSchool | null>(null);

  // Video Modal State
  const [editingVideoIndex, setEditingVideoIndex] = useState<number | null>(null);
  const [isAddingVideo, setIsAddingVideo] = useState(false);
  const [videoModalData, setVideoModalData] = useState<SummitVideoItem | null>(null);

  // Delete Confirmation State
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "speaker" | "panel" | "school" | "video" | "objective" | "audience";
    index: number;
    title: string;
  } | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // File Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadCallbackRef = useRef<((url: string | null) => void) | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Refs to always hold latest content & visibility for instant auto-save after image upload
  const contentRef = useRef<SummitPageContent>(content);
  const visibleRef = useRef<boolean>(visible);
  useEffect(() => {
    contentRef.current = content;
  }, [content]);
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  // Unsaved Changes Tracker
  const hasUnsavedChanges = useMemo(
    () => JSON.stringify({ ...content, _visible: visible }) !== original,
    [content, visible, original]
  );

  // Load from /api/admin/cms (cache-busted)
  const loadPage = useCallback(async () => {
    if (!initialContent) {
      setLoading(true);
    }
    try {
      const res = await fetch(`/api/admin/cms?_t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        if (!initialContent) {
          setContent(SUMMIT_CONTENT);
          contentRef.current = SUMMIT_CONTENT;
          setVisible(true);
          visibleRef.current = true;
          setOriginal(JSON.stringify({ ...SUMMIT_CONTENT, _visible: true }));
        }
        return;
      }
      const json = await res.json();
      const page = json.pages?.summit;
      const raw = page?.content || {};
      const normalized = normalizeSummitCms(raw);
      const isVisible = raw._visible !== false;
      setContent(normalized);
      contentRef.current = normalized;
      setVisible(isVisible);
      visibleRef.current = isVisible;
      setOriginal(JSON.stringify({ ...normalized, _visible: isVisible }));
    } catch (err) {
      console.error("[Summit CMS Load Error]", err);
      if (!initialContent) {
        setContent(SUMMIT_CONTENT);
        contentRef.current = SUMMIT_CONTENT;
        setVisible(true);
        visibleRef.current = true;
        setOriginal(JSON.stringify({ ...SUMMIT_CONTENT, _visible: true }));
      }
    } finally {
      setLoading(false);
    }
  }, [initialContent]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  // Core persistence helper used by both manual Publish and instant Image Upload Auto-Save
  const persistSummitContent = useCallback(
    async (
      nextContent: SummitPageContent,
      nextVisible: boolean,
      customSuccessText?: string
    ) => {
      setSaving(true);
      try {
        const payload = { ...nextContent, _visible: nextVisible };
        const res = await fetch("/api/admin/cms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ page_key: "summit", content: payload }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(
            json.error || "Failed to persist to Firebase Firestore."
          );
        }
        setOriginal(JSON.stringify(payload));
        invalidateCmsClientCache("summit");
        setFeedback({
          type: "success",
          text:
            customSuccessText ||
            "Event page content published successfully! The public /event page is live with your updates.",
        });
      } catch (err) {
        setFeedback({
          type: "error",
          text:
            err instanceof Error ? err.message : "Failed to publish changes.",
        });
      } finally {
        setSaving(false);
      }
    },
    []
  );

  // Save changes to Firebase Firestore via /api/admin/cms
  const handleSave = useCallback(async () => {
    setFeedback(null);
    await persistSummitContent(contentRef.current, visibleRef.current);
  }, [persistSummitContent]);

  // Toggle Show / Hide for any built-in section (auto-publishes live immediately)
  const handleToggleSectionVisibility = useCallback(
    (sectionKey: SummitSectionKey, label?: string) => {
      const currentVis = contentRef.current.sectionVisibility;
      const nextVal = currentVis[sectionKey] === false ? true : false;
      const nextContent: SummitPageContent = {
        ...contentRef.current,
        sectionVisibility: {
          ...currentVis,
          [sectionKey]: nextVal,
        },
      };
      contentRef.current = nextContent;
      setContent(nextContent);
      persistSummitContent(
        nextContent,
        visibleRef.current,
        `${label || "Section"} is now ${
          nextVal ? "Visible" : "Hidden"
        } on the public /event page.`
      );
    },
    [persistSummitContent]
  );

  // Update Custom Sections list (auto-publishes live immediately)
  const handleUpdateCustomSections = useCallback(
    (nextSections: SummitCustomSection[], message: string) => {
      const nextContent: SummitPageContent = {
        ...contentRef.current,
        customSections: nextSections,
      };
      contentRef.current = nextContent;
      setContent(nextContent);
      persistSummitContent(nextContent, visibleRef.current, message);
    },
    [persistSummitContent]
  );

  // Reusable Section Show/Hide Pill Button placed in every built-in section header
  const renderSectionVisibilityToggle = (
    sectionKey: SummitSectionKey,
    sectionLabel: string
  ) => {
    const isShown = content.sectionVisibility[sectionKey] !== false;
    return (
      <button
        type="button"
        disabled={saving}
        onClick={() => handleToggleSectionVisibility(sectionKey, sectionLabel)}
        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
          isShown
            ? "bg-emerald-50 hover:bg-rose-50 text-emerald-800 hover:text-rose-700 border-emerald-200 hover:border-rose-200"
            : "bg-rose-600 hover:bg-emerald-600 text-white border-rose-600 hover:border-emerald-600 shadow-xs"
        }`}
        title={
          isShown
            ? `Click to hide ${sectionLabel} from /event`
            : `Click to show ${sectionLabel} on /event`
        }
      >
        {isShown ? (
          <>
            <Eye className="w-3.5 h-3.5" />
            <span>Visible on /event · Hide</span>
          </>
        ) : (
          <>
            <EyeOff className="w-3.5 h-3.5" />
            <span>Hidden on /event · Show</span>
          </>
        )}
      </button>
    );
  };

  // Keyboard shortcut Ctrl+S
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSave]);

  // Reset to default
  const handleReset = async () => {
    if (
      !confirm(
        "Are you sure you want to restore the School Impact Summit page to original code defaults? Any custom speakers or content will be replaced."
      )
    ) {
      return;
    }
    setResetting(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset", page_key: "summit" }),
      });
      const json = await res.json();
      if (res.ok && json.page) {
        const saved = normalizeSummitCms(json.page.content);
        const isVisible = json.page.content._visible !== false;
        setContent(saved);
        setVisible(isVisible);
        setOriginal(JSON.stringify({ ...saved, _visible: isVisible }));
        setEditingSpeakerIndex(null);
        setSpeakerModalData(null);
        setIsAddingSpeaker(false);
        setEditingVideoIndex(null);
        setVideoModalData(null);
        setIsAddingVideo(false);
        setFeedback({
          type: "success",
          text: "Summit page restored to factory defaults.",
        });
      }
    } finally {
      setResetting(false);
    }
  };

  // Browser-side high-quality image optimizer for large banners (> 1.5 MB)
  // Ensures fast uploads and guarantees Firestore 1 MB document compatibility even in offline/fallback mode
  const optimizeImageFileIfNeeded = async (file: File): Promise<File> => {
    if (file.size <= 1.5 * 1024 * 1024) return file;
    return new Promise((resolve) => {
      try {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          const maxDim = 2400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(file);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const baseName = file.name.replace(/\.[^.]+$/, "");
              resolve(
                new File([blob], `${baseName}.webp`, { type: "image/webp" })
              );
            },
            "image/webp",
            0.88
          );
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
        };
        img.src = objectUrl;
      } catch {
        resolve(file);
      }
    });
  };

  // Image Upload Trigger
  const triggerImageUpload = (onUploaded: (url: string) => void) => {
    uploadCallbackRef.current = (url) => {
      if (url) onUploaded(url);
    };
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) {
      uploadCallbackRef.current?.(null);
      return;
    }
    setIsUploading(true);
    try {
      const file = await optimizeImageFileIfNeeded(rawFile);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "cms");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        uploadCallbackRef.current?.(json.url);
      } else {
        uploadCallbackRef.current?.(null);
        setFeedback({
          type: "error",
          text: json.error || "Failed to upload image.",
        });
      }
    } catch {
      uploadCallbackRef.current?.(null);
      setFeedback({
        type: "error",
        text: "Network error during image upload.",
      });
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // CRUD FOR SPEAKERS
  // ───────────────────────────────────────────────────────────────────────────
  const handleOpenAddSpeaker = () => {
    const newSpeaker: SummitSpeaker = {
      id: `speaker-${Date.now()}`,
      name: "Distinguished Leader",
      role: "Keynote Facilitator",
      title: "Senior Educational Consultant",
      bio: "Provide a brief description of the speaker's distinguished background, leadership impact, and contribution to education.",
      image: "/Submit/fazal.jpeg",
      badgeColor: "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30",
      topAccent: "from-[#102E4D] via-[#001B33] to-[#FFC400]",
    };
    setSpeakerModalData(newSpeaker);
    setSpeakerModalPosition(content.speakers.items.length);
    setIsAddingSpeaker(true);
    setEditingSpeakerIndex(null);
  };

  const handleOpenEditSpeaker = (index: number) => {
    const target = content.speakers.items[index];
    if (!target) return;
    setSpeakerModalData({ ...target });
    setSpeakerModalPosition(index);
    setEditingSpeakerIndex(index);
    setIsAddingSpeaker(false);
  };

  const handleSaveSpeakerModal = () => {
    if (!speakerModalData || !speakerModalData.name.trim()) {
      alert("Please provide the speaker's name.");
      return;
    }
    const nextList = [...content.speakers.items];
    const readySpeaker: SummitSpeaker = {
      ...speakerModalData,
      name: speakerModalData.name.trim(),
      role: speakerModalData.role.trim() || "Facilitator",
      title: speakerModalData.title.trim(),
      bio: speakerModalData.bio.trim(),
      image: speakerModalData.image.trim() || "/Submit/fazal.jpeg",
    };

    if (isAddingSpeaker) {
      const targetPos = Math.max(
        0,
        Math.min(speakerModalPosition, nextList.length)
      );
      nextList.splice(targetPos, 0, readySpeaker);
    } else if (editingSpeakerIndex !== null) {
      nextList.splice(editingSpeakerIndex, 1);
      const targetPos = Math.max(
        0,
        Math.min(speakerModalPosition, nextList.length)
      );
      nextList.splice(targetPos, 0, readySpeaker);
    }

    const nextContent: SummitPageContent = {
      ...contentRef.current,
      speakers: { ...contentRef.current.speakers, items: nextList },
    };
    contentRef.current = nextContent;
    setContent(nextContent);
    setEditingSpeakerIndex(null);
    setIsAddingSpeaker(false);
    setSpeakerModalData(null);
    persistSummitContent(
      nextContent,
      visibleRef.current,
      `Speaker "${readySpeaker.name}" saved and published at Card Position #${speakerModalPosition + 1}.`
    );
  };

  const handleMoveSpeaker = (index: number, dir: -1 | 1) => {
    const list = [...content.speakers.items];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[index];
    list[index] = list[target];
    list[target] = temp;
    setContent((prev) => ({
      ...prev,
      speakers: { ...prev.speakers, items: list },
    }));
  };

  const handleSetSpeakerPosition = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const list = [...content.speakers.items];
    if (fromIndex < 0 || fromIndex >= list.length) return;
    const clampedTo = Math.max(0, Math.min(toIndex, list.length - 1));
    const [moved] = list.splice(fromIndex, 1);
    list.splice(clampedTo, 0, moved);
    setContent((prev) => ({
      ...prev,
      speakers: { ...prev.speakers, items: list },
    }));
    setFeedback({
      type: "success",
      text: `Moved "${moved.name}" to Card Position #${clampedTo + 1}. Click "Publish (Ctrl+S)" to persist.`,
    });
  };

  const handleSetSpeakerRoleInline = (index: number, nextRole: string) => {
    const list = [...content.speakers.items];
    const item = list[index];
    if (!item) return;
    const isLead =
      nextRole.toLowerCase().includes("lead") ||
      nextRole.toLowerCase().includes("keynote");
    list[index] = {
      ...item,
      role: nextRole,
      badgeColor: isLead
        ? "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30"
        : "bg-[#FF7900] text-white border-[#FF7900]/30",
      topAccent: isLead
        ? "from-[#102E4D] via-[#001B33] to-[#FFC400]"
        : "from-[#FF7900] via-[#E56D00] to-[#FFC400]",
    };
    setContent((prev) => ({
      ...prev,
      speakers: { ...prev.speakers, items: list },
    }));
  };

  // ───────────────────────────────────────────────────────────────────────────
  // CRUD FOR VIDEOS
  // ───────────────────────────────────────────────────────────────────────────
  const handleOpenAddVideo = () => {
    const newVideo: SummitVideoItem = {
      id: `vid-${Date.now()}`,
      youtubeId: "e-zgk1VWN1s",
      title: "School Impact Summit — Event Highlight",
      description:
        "Relive keynote moments, coaching sessions, and school leadership stories from our summit.",
      thumbnail: "https://img.youtube.com/vi/e-zgk1VWN1s/maxresdefault.jpg",
    };
    setVideoModalData(newVideo);
    setIsAddingVideo(true);
    setEditingVideoIndex(null);
  };

  const handleOpenEditVideo = (index: number) => {
    const target = content.videos.items[index];
    if (!target) return;
    setVideoModalData({ ...target });
    setEditingVideoIndex(index);
    setIsAddingVideo(false);
  };

  const handleSaveVideoModal = () => {
    if (!videoModalData || !videoModalData.title.trim()) {
      alert("Please provide a title for the video.");
      return;
    }
    const cleanId = extractYouTubeId(videoModalData.youtubeId);
    if (!cleanId) {
      alert("Please enter a valid YouTube video ID or URL.");
      return;
    }
    const readyVideo: SummitVideoItem = {
      ...videoModalData,
      youtubeId: cleanId,
      title: videoModalData.title.trim(),
      description: videoModalData.description.trim(),
      thumbnail:
        videoModalData.thumbnail.trim() ||
        `https://img.youtube.com/vi/${cleanId}/maxresdefault.jpg`,
    };

    const nextList = [...content.videos.items];
    if (isAddingVideo) {
      nextList.push(readyVideo);
    } else if (editingVideoIndex !== null) {
      nextList[editingVideoIndex] = readyVideo;
    }

    setContent((prev) => ({
      ...prev,
      videos: { ...prev.videos, items: nextList },
    }));
    setEditingVideoIndex(null);
    setIsAddingVideo(false);
    setVideoModalData(null);
    setFeedback({
      type: "success",
      text: `Video "${readyVideo.title}" saved. Remember to click "Publish Changes" to persist.`,
    });
  };

  const handleMoveVideo = (index: number, dir: -1 | 1) => {
    const list = [...content.videos.items];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[index];
    list[index] = list[target];
    list[target] = temp;
    setContent((prev) => ({
      ...prev,
      videos: { ...prev.videos, items: list },
    }));
  };

  // ───────────────────────────────────────────────────────────────────────────
  // CRUD FOR PANEL DISCUSSION MEMBERS
  // ───────────────────────────────────────────────────────────────────────────
  const handleOpenAddPanelMember = (
    defaultRole: string = "Panelist",
    defaultFrame: "left" | "right" = "right"
  ) => {
    const frameColorId: PanelFrameColor =
      defaultFrame === "left"
        ? content.panelDiscussion.leftFrameColor || "navy"
        : content.panelDiscussion.rightFrameColor || "orange";
    const style = getPanelFrameColorStyle(frameColorId, frameColorId);
    const newMember: SummitPanelMember = {
      id: `panel-${Date.now()}`,
      name: "",
      role: defaultRole,
      designation: "",
      image:
        defaultFrame === "left"
          ? "/Submit/Panalist/moderator.jpg"
          : "/anonymous-female.svg",
      frame: defaultFrame,
      frameSlot: defaultFrame,
      color: undefined,
      badgeColor: `${style.pill} border-transparent`,
      topAccent: style.accentBar,
    };
    setPanelModalData(newMember);
    setPanelModalPosition(
      defaultFrame === "left" ? 0 : content.panelDiscussion.items.length
    );
    setIsAddingPanel(true);
    setEditingPanelIndex(null);
  };

  const handleOpenEditPanelMember = (index: number) => {
    const target = content.panelDiscussion.items[index];
    if (!target) return;
    const resolvedFrame: "left" | "right" =
      target.frame === "left" || target.frame === "right"
        ? target.frame
        : target.role?.toLowerCase().includes("moderator")
        ? "left"
        : "right";
    setPanelModalData({ ...target, frame: resolvedFrame, frameSlot: resolvedFrame });
    setPanelModalPosition(index);
    setEditingPanelIndex(index);
    setIsAddingPanel(false);
  };

  const handleSavePanelModal = () => {
    if (!panelModalData || !panelModalData.name.trim()) {
      alert("Please provide the panel member's name.");
      return;
    }
    const roleVal = panelModalData.role.trim() || "Panelist";
    const resolvedFrame: "left" | "right" =
      panelModalData.frame === "left" || panelModalData.frame === "right"
        ? panelModalData.frame
        : roleVal.toLowerCase().includes("moderator")
        ? "left"
        : "right";
    const fallbackFrameColor: PanelFrameColor =
      resolvedFrame === "left"
        ? content.panelDiscussion.leftFrameColor || "navy"
        : content.panelDiscussion.rightFrameColor || "orange";
    const style = getPanelFrameColorStyle(
      panelModalData.color || fallbackFrameColor,
      fallbackFrameColor
    );
    const readyMember: SummitPanelMember = {
      ...panelModalData,
      name: panelModalData.name.trim(),
      role: roleVal,
      designation: panelModalData.designation.trim(),
      image: panelModalData.image.trim() || "/anonymous-female.svg",
      frame: resolvedFrame,
      frameSlot: resolvedFrame,
      color: panelModalData.color,
      badgeColor: `${style.pill} border-transparent`,
      topAccent: style.accentBar,
    };

    const nextList = [...content.panelDiscussion.items];
    if (isAddingPanel) {
      const targetPos = Math.max(
        0,
        Math.min(panelModalPosition, nextList.length)
      );
      nextList.splice(targetPos, 0, readyMember);
    } else if (editingPanelIndex !== null) {
      nextList.splice(editingPanelIndex, 1);
      const targetPos = Math.max(
        0,
        Math.min(panelModalPosition, nextList.length)
      );
      nextList.splice(targetPos, 0, readyMember);
    }

    const nextContent: SummitPageContent = {
      ...contentRef.current,
      panelDiscussion: {
        ...contentRef.current.panelDiscussion,
        items: nextList,
      },
    };
    contentRef.current = nextContent;
    setContent(nextContent);
    setEditingPanelIndex(null);
    setIsAddingPanel(false);
    setPanelModalData(null);
    persistSummitContent(
      nextContent,
      visibleRef.current,
      `Panel member "${readyMember.name}" saved and published at Card Position #${panelModalPosition + 1}.`
    );
  };

  const handleMovePanelMember = (index: number, dir: -1 | 1) => {
    const list = [...content.panelDiscussion.items];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[index];
    list[index] = list[target];
    list[target] = temp;
    setContent((prev) => ({
      ...prev,
      panelDiscussion: { ...prev.panelDiscussion, items: list },
    }));
  };

  const handleSetPanelPosition = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const list = [...content.panelDiscussion.items];
    if (fromIndex < 0 || fromIndex >= list.length) return;
    const clampedTo = Math.max(0, Math.min(toIndex, list.length - 1));
    const [moved] = list.splice(fromIndex, 1);
    list.splice(clampedTo, 0, moved);
    setContent((prev) => ({
      ...prev,
      panelDiscussion: { ...prev.panelDiscussion, items: list },
    }));
    setFeedback({
      type: "success",
      text: `Moved "${moved.name}" to Card Position #${clampedTo + 1}. Click "Publish (Ctrl+S)" to persist.`,
    });
  };

  const handleSetPanelRoleInline = (index: number, nextRole: string) => {
    const list = [...content.panelDiscussion.items];
    const item = list[index];
    if (!item) return;
    const isMod = nextRole.toLowerCase().includes("moderator");
    list[index] = {
      ...item,
      role: nextRole,
      badgeColor: isMod
        ? "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30"
        : "bg-[#FF7900] text-white border-[#FF7900]/30",
      topAccent: isMod
        ? "from-[#102E4D] via-[#001B33] to-[#FFC400]"
        : "from-[#FF7900] via-[#E56D00] to-[#FFC400]",
    };
    setContent((prev) => ({
      ...prev,
      panelDiscussion: { ...prev.panelDiscussion, items: list },
    }));
  };

  // ───────────────────────────────────────────────────────────────────────────
  // CRUD FOR PARTICIPATING SCHOOLS
  // ───────────────────────────────────────────────────────────────────────────
  const handleOpenAddSchool = () => {
    const newSchool: SummitParticipatingSchool = {
      id: `school-${Date.now()}`,
      name: "Partner School / Institution",
      logo: "/Submit/SchoolLogos/S1 (1).png",
    };
    setSchoolModalData(newSchool);
    setIsAddingSchool(true);
    setEditingSchoolIndex(null);
  };

  const handleOpenEditSchool = (index: number) => {
    const target = content.participatingSchools.items[index];
    if (!target) return;
    setSchoolModalData({ ...target });
    setEditingSchoolIndex(index);
    setIsAddingSchool(false);
  };

  const handleSaveSchoolModal = () => {
    if (!schoolModalData || !schoolModalData.logo.trim()) {
      alert("Please provide or upload a school logo image.");
      return;
    }
    const readySchool: SummitParticipatingSchool = {
      ...schoolModalData,
      name: schoolModalData.name.trim() || "Participating School",
      logo: schoolModalData.logo.trim(),
    };

    const nextList = [...content.participatingSchools.items];
    if (isAddingSchool) {
      nextList.push(readySchool);
    } else if (editingSchoolIndex !== null) {
      nextList[editingSchoolIndex] = readySchool;
    }

    const nextContent: SummitPageContent = {
      ...contentRef.current,
      participatingSchools: {
        ...contentRef.current.participatingSchools,
        items: nextList,
      },
    };
    contentRef.current = nextContent;
    setContent(nextContent);
    setEditingSchoolIndex(null);
    setIsAddingSchool(false);
    setSchoolModalData(null);
    persistSummitContent(
      nextContent,
      visibleRef.current,
      `School "${readySchool.name}" saved and published.`
    );
  };

  const handleMoveSchool = (index: number, dir: -1 | 1) => {
    const list = [...content.participatingSchools.items];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[index];
    list[index] = list[target];
    list[target] = temp;
    setContent((prev) => ({
      ...prev,
      participatingSchools: { ...prev.participatingSchools, items: list },
    }));
  };

  // ───────────────────────────────────────────────────────────────────────────
  // DELETE CONFIRMATION HANDLER
  // ───────────────────────────────────────────────────────────────────────────
  const handleDeleteConfirmed = () => {
    if (!deleteTarget) return;
    const { type, index, title } = deleteTarget;

    if (type === "speaker") {
      const next = content.speakers.items.filter((_, i) => i !== index);
      setContent((prev) => ({
        ...prev,
        speakers: { ...prev.speakers, items: next },
      }));
    } else if (type === "panel") {
      const next = content.panelDiscussion.items.filter((_, i) => i !== index);
      setContent((prev) => ({
        ...prev,
        panelDiscussion: { ...prev.panelDiscussion, items: next },
      }));
    } else if (type === "school") {
      const next = content.participatingSchools.items.filter(
        (_, i) => i !== index
      );
      setContent((prev) => ({
        ...prev,
        participatingSchools: { ...prev.participatingSchools, items: next },
      }));
    } else if (type === "video") {
      const next = content.videos.items.filter((_, i) => i !== index);
      setContent((prev) => ({
        ...prev,
        videos: { ...prev.videos, items: next },
      }));
    } else if (type === "objective") {
      const next = content.objectives.items.filter((_, i) => i !== index);
      setContent((prev) => ({
        ...prev,
        objectives: { ...prev.objectives, items: next },
      }));
    } else if (type === "audience") {
      const next = content.audience.items.filter((_, i) => i !== index);
      setContent((prev) => ({
        ...prev,
        audience: { ...prev.audience, items: next },
      }));
    }

    setDeleteTarget(null);
    setFeedback({
      type: "success",
      text: `Removed "${title}". Click "Publish Changes" to persist.`,
    });
  };

  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-8 text-center">
        <Loader2 className="w-10 h-10 text-[#FF7900] animate-spin mb-4" />
        <h3 className="text-base font-serif font-bold text-[#102E4D]">
          Loading School Impact Summit CMS...
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Synchronizing with Google Cloud Firestore
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 pb-28">
      {/* Hidden File Input for Cloudinary Uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* STICKY TOP EXECUTIVE BAR                                            */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-[#001B33]/95 text-white border-b border-white/10 shadow-xl backdrop-blur-md">
        {/* Signature Brand Accent Stripe */}
        <div className="h-[2px] w-full bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
            {/* Left: Breadcrumbs, Title & Unsaved Changes */}
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/AD_Admin/cms"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                title="Back to CMS Hub"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-[#FFC400]">
                  <span>Featured Event CMS</span>
                  <span className="text-white/30">•</span>
                  <span className="text-slate-300 normal-case tracking-normal font-medium truncate">
                    School Impact Summit 2026
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-serif font-black text-white tracking-tight leading-tight truncate">
                    School Impact Summit Editor
                  </h1>
                  {hasUnsavedChanges && (
                    <span className="text-[10px] font-sans font-bold bg-[#FF7900] text-white px-2 py-0.5 rounded-full shadow-xs animate-pulse shrink-0">
                      Unsaved Changes
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Actions & Save */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap shrink-0">
              {/* Page Live / Draft Status */}
              <button
                type="button"
                onClick={() => setVisible(!visible)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                  visible
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                    : "bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25"
                }`}
                title={visible ? "Summit page is publicly Live" : "Summit page is in Draft"}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    visible ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                  }`}
                />
                <span>{visible ? "Live" : "Draft"}</span>
              </button>

              {/* Public Page Preview */}
              <Link
                href="/event"
                target="_blank"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white text-xs font-bold border border-white/10 hover:border-white/20 transition-all"
                title="Open public /event in a new tab"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
                <span className="hidden sm:inline">Preview /event</span>
                <span className="sm:hidden">Preview</span>
              </Link>

              {/* Reset Defaults */}
              <button
                type="button"
                disabled={resetting || saving}
                onClick={handleReset}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs font-bold border border-white/10 transition-all disabled:opacity-50 cursor-pointer"
                title="Restore default authentic content"
              >
                <RotateCcw
                  className={`w-3.5 h-3.5 ${resetting ? "animate-spin" : ""}`}
                />
                <span className="hidden md:inline">Reset</span>
              </button>

              {/* Publish Button */}
              <button
                type="button"
                disabled={saving || !hasUnsavedChanges}
                onClick={handleSave}
                className={`flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all ${
                  hasUnsavedChanges
                    ? "bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white cursor-pointer active:scale-95 ring-2 ring-[#FFC400]/40 shadow-orange-950/20"
                    : "bg-white/10 text-white/40 cursor-not-allowed"
                }`}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{hasUnsavedChanges ? "Publish (Ctrl+S)" : "Published"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Section Navigation Tabs with Sleek Compact Scrollbar */}
          <div
            className="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-white/10 overflow-x-auto scroll-smooth py-1 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-white/5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#FFC400]/60"
            onWheel={(e) => {
              if (e.deltaY !== 0) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
          >
            {[
              { id: "hero", label: "01 Hero Photographic Banner", icon: ImageIcon, key: "hero" as SummitSectionKey },
              { id: "objectives", label: "02 Summit Objectives", icon: Target, key: "objectives" as SummitSectionKey },
              { id: "audience", label: "03 Target Audience Roles", icon: Users, key: "audience" as SummitSectionKey },
              { id: "speakers", label: "04 Speakers & Facilitators", icon: Sparkles, key: "speakers" as SummitSectionKey },
              { id: "panel", label: "05 Panel Discussion", icon: GraduationCap, key: "panel" as SummitSectionKey },
              { id: "schools", label: "06 Participating Schools", icon: Building2, key: "schools" as SummitSectionKey },
              { id: "videos", label: "07 Watch & Relive Videos", icon: Video, key: "videos" as SummitSectionKey },
              { id: "cta", label: "08 Reserve Seat CTA", icon: Layers, key: "cta" as SummitSectionKey },
              { id: "sections", label: "09 Show/Hide & + New Sections", icon: Plus, key: null },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              const isHiddenSection =
                tab.key !== null && content.sectionVisibility[tab.key] === false;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#FFC400] text-[#001B33] shadow-md font-extrabold ring-1 ring-[#FFC400]"
                      : tab.id === "sections"
                      ? "bg-[#FF7900]/20 text-[#FFC400] hover:bg-[#FF7900]/35 border border-[#FF7900]/40"
                      : isHiddenSection
                      ? "bg-white/5 text-slate-400 hover:bg-white/10 border border-dashed border-white/20 opacity-75"
                      : "bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white border border-white/5"
                  }`}
                >
                  <TabIcon className={`w-3.5 h-3.5 ${isActive ? "text-[#001B33]" : tab.id === "sections" ? "text-[#FFC400]" : "text-slate-400"}`} />
                  <span>{tab.label}</span>
                  {isHiddenSection && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-rose-500/80 text-white text-[9px] font-black uppercase tracking-wider">
                      <EyeOff className="w-2.5 h-2.5" />
                      Hidden
                    </span>
                  )}
                  {tab.id === "sections" && content.customSections.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-white text-[#001B33] text-[9.5px] font-black">
                      +{content.customSections.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* FEEDBACK TOAST                                                      */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {feedback && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-bold ${feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-800 border-rose-200"
              }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* MAIN CONTENT WORKSPACE                                              */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 01: HERO BANNER SECTION                                         */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "hero" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 01
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Hero Photographic Banner
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage the main banner picture, responsive mobile picture, and floating registration CTA.
                  </p>
                </div>
                {renderSectionVisibilityToggle("hero", "Hero Photographic Banner")}
              </div>

              {/* Dual Live Preview Cards: Desktop Hero (Left) + Mobile Hero (Right) */}
              <div className="mb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Desktop Banner Live Preview */}
                <div className="lg:col-span-8 rounded-2xl overflow-hidden bg-[#001B33] border border-[#001B33] shadow-md flex flex-col justify-between">
                  <div className="px-4 py-2 bg-[#001B33] border-b border-white/10 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#FFC400]">
                      Desktop Hero Live Preview (≥ 640px)
                    </span>
                    <span className="text-[10px] font-mono text-white/60 truncate max-w-[260px]">
                      {content.hero.desktopImage || "/Submit/Hero.png"}
                    </span>
                  </div>
                  <div className="h-1 w-full bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400]" />
                  <div className="relative aspect-[16/7] min-h-[220px] flex items-center justify-center bg-black/30 overflow-hidden flex-1">
                    <img
                      key={content.hero.desktopImage || "/Submit/Hero.png"}
                      src={content.hero.desktopImage || "/Submit/Hero.png"}
                      alt={content.hero.imageAlt}
                      className="w-full h-full object-contain object-center"
                    />
                    {/* Floating CTA Preview */}
                    <div className="absolute bottom-4 right-4 z-20">
                      <span className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white font-extrabold text-xs uppercase tracking-wider shadow-lg inline-flex items-center gap-1.5">
                        <span>{content.hero.registerCtaLabel || "Register Now"}</span>
                        <MdArrowForward className="text-sm" />
                      </span>
                    </div>
                  </div>
                  <div className="h-1 w-full bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400]" />
                </div>

                {/* Mobile Banner Live Preview */}
                <div className="lg:col-span-4 rounded-2xl overflow-hidden bg-[#001B33] border border-[#001B33] shadow-md flex flex-col justify-between">
                  <div className="px-4 py-2 bg-[#001B33] border-b border-white/10 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#FF7900]">
                      Mobile Hero Live Preview (&lt; 640px)
                    </span>
                    <span className="text-[10px] font-mono text-white/60 truncate max-w-[140px]">
                      {content.hero.mobileImage ||
                        "/Submit/Mobile%20devices%20hero%20section.png"}
                    </span>
                  </div>
                  <div className="h-1 w-full bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400]" />
                  <div className="relative min-h-[220px] flex items-center justify-center bg-black/30 overflow-hidden flex-1 p-2">
                    <img
                      key={
                        content.hero.mobileImage ||
                        "/Submit/Mobile%20devices%20hero%20section.png"
                      }
                      src={
                        content.hero.mobileImage ||
                        "/Submit/Mobile%20devices%20hero%20section.png"
                      }
                      alt={`${content.hero.imageAlt} (Mobile)`}
                      className="max-h-[240px] w-auto object-contain object-center rounded-lg"
                    />
                  </div>
                  <div className="h-1 w-full bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400]" />
                </div>
              </div>

              {/* Hero Form Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Desktop Hero Banner Image
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={content.hero.desktopImage}
                      placeholder="/Submit/Hero.png"
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((prev) => {
                          const next = {
                            ...prev,
                            hero: { ...prev.hero, desktopImage: val },
                          };
                          contentRef.current = next;
                          return next;
                        });
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploading || saving}
                      onClick={() =>
                        triggerImageUpload((url) => {
                          const next: SummitPageContent = {
                            ...contentRef.current,
                            hero: {
                              ...contentRef.current.hero,
                              desktopImage: url,
                            },
                          };
                          contentRef.current = next;
                          setContent(next);
                          persistSummitContent(
                            next,
                            visibleRef.current,
                            "Desktop Hero Banner uploaded and published! Reloading will keep your new desktop image."
                          );
                        })
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Used on tablets and desktops (≥640px). Auto-saves immediately on upload, or click Publish after editing URL.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Mobile Hero Banner Image
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={content.hero.mobileImage}
                      placeholder="/Submit/Mobile%20devices%20hero%20section.png"
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((prev) => {
                          const next = {
                            ...prev,
                            hero: { ...prev.hero, mobileImage: val },
                          };
                          contentRef.current = next;
                          return next;
                        });
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploading || saving}
                      onClick={() =>
                        triggerImageUpload((url) => {
                          const next: SummitPageContent = {
                            ...contentRef.current,
                            hero: {
                              ...contentRef.current.hero,
                              mobileImage: url,
                            },
                          };
                          contentRef.current = next;
                          setContent(next);
                          persistSummitContent(
                            next,
                            visibleRef.current,
                            "Mobile Hero Banner uploaded and published! Reloading will keep your new mobile image."
                          );
                        })
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Used on mobile devices (&lt;640px). Auto-saves immediately on upload, or click Publish after editing URL.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Registration Button Label
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.hero.registerCtaLabel}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, registerCtaLabel: e.target.value },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Registration Button URL Link
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.hero.registerCtaHref}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, registerCtaHref: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 02: SUMMIT OBJECTIVES                                           */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "objectives" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 02
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Summit Objectives ("What this summit is for ?")
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Edit the intro narrative and the core pillars: Discover, Voice, Impact.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {renderSectionVisibilityToggle("objectives", "Summit Objectives")}
                  <button
                    type="button"
                    onClick={() => {
                      const newObj: SummitObjectiveItem = {
                        id: `obj-${Date.now()}`,
                        title: "NEW OBJECTIVE",
                        text: "Describe what participants will explore or accomplish.",
                        takeaway: "Key Focus • Outcome",
                      };
                      setContent((prev) => ({
                        ...prev,
                        objectives: {
                          ...prev.objectives,
                          items: [...prev.objectives.items, newObj],
                        },
                      }));
                    }}
                    className="px-4 py-2 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Pillar</span>
                  </button>
                </div>
              </div>

              {/* Section Heading & Body */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.objectives.heading}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        objectives: { ...prev.objectives, heading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Eyebrow Tag (Optional)
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.objectives.eyebrow}
                    placeholder="e.g. Core Purpose"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        objectives: { ...prev.objectives, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Main Narrative Body
                  </label>
                  <textarea
                    rows={3}
                    className={cmsInputClass}
                    value={content.objectives.body}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        objectives: { ...prev.objectives, body: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Objective Pillar Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {content.objectives.items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-5 rounded-2xl border border-[#D7F5EF] bg-[#F7FDFB] hover:border-[#FFC400] transition-colors space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-num font-extrabold text-[11px] px-2.5 py-1 rounded-md bg-[#102E4D] text-[#FFC400]">
                        0{idx + 1}
                      </span>
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        {content.objectives.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: "objective",
                                index: idx,
                                title: item.title,
                              })
                            }
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete Pillar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Pillar Title
                      </label>
                      <input
                        type="text"
                        className={cmsInputClass}
                        value={item.title}
                        onChange={(e) => {
                          const next = [...content.objectives.items];
                          next[idx] = { ...item, title: e.target.value };
                          setContent((prev) => ({
                            ...prev,
                            objectives: { ...prev.objectives, items: next },
                          }));
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        className={cmsInputClass}
                        value={item.text}
                        onChange={(e) => {
                          const next = [...content.objectives.items];
                          next[idx] = { ...item, text: e.target.value };
                          setContent((prev) => ({
                            ...prev,
                            objectives: { ...prev.objectives, items: next },
                          }));
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Takeaway Badge
                      </label>
                      <input
                        type="text"
                        className={cmsInputClass}
                        value={item.takeaway}
                        placeholder="e.g. Practices • Perspectives"
                        onChange={(e) => {
                          const next = [...content.objectives.items];
                          next[idx] = { ...item, takeaway: e.target.value };
                          setContent((prev) => ({
                            ...prev,
                            objectives: { ...prev.objectives, items: next },
                          }));
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 03: TARGET AUDIENCE ROLES                                       */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "audience" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 03
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Target Audience ("Who Should Attend ?")
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage the pull quote and the attendee role cards.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {renderSectionVisibilityToggle("audience", "Target Audience")}
                  <button
                    type="button"
                    onClick={() => {
                      const newRole: SummitAudienceRole = {
                        role: "New Leadership Role",
                        icon: "building",
                        topGradient: "from-[#102E4D] to-[#FFC400]",
                      };
                      setContent((prev) => ({
                        ...prev,
                        audience: {
                          ...prev.audience,
                          items: [...prev.audience.items, newRole],
                        },
                      }));
                    }}
                    className="px-4 py-2 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Role</span>
                  </button>
                </div>
              </div>

              {/* Heading & Pull Quote */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.audience.heading}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        audience: { ...prev.audience, heading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Eyebrow Tag (Optional)
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.audience.eyebrow}
                    placeholder="e.g. Target Attendees"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        audience: { ...prev.audience, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Executive Pull Quote
                  </label>
                  <textarea
                    rows={2}
                    className={cmsInputClass}
                    value={content.audience.pullQuote}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        audience: { ...prev.audience, pullQuote: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Role Cards List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {content.audience.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-[#D7F5EF] bg-white hover:border-[#FFC400] transition-colors flex flex-col justify-between space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-[#FF7900] uppercase tracking-wider">
                        Role 0{idx + 1}
                      </span>
                      {content.audience.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              type: "audience",
                              index: idx,
                              title: item.role,
                            })
                          }
                          className="p-1 text-slate-300 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Role Title
                      </label>
                      <input
                        type="text"
                        className={cmsInputClass}
                        value={item.role}
                        onChange={(e) => {
                          const next = [...content.audience.items];
                          next[idx] = { ...item, role: e.target.value };
                          setContent((prev) => ({
                            ...prev,
                            audience: { ...prev.audience, items: next },
                          }));
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Icon Symbol
                      </label>
                      <select
                        className={cmsInputClass}
                        value={item.icon}
                        onChange={(e) => {
                          const next = [...content.audience.items];
                          next[idx] = { ...item, icon: e.target.value as any };
                          setContent((prev) => ({
                            ...prev,
                            audience: { ...prev.audience, items: next },
                          }));
                        }}
                      >
                        {AUDIENCE_ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 04: SPEAKERS & FACILITATORS (FULL CRUD)                         */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "speakers" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 04
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Speakers &amp; Facilitators
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage distinguished facilitators, their biographies, photos, and roles.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {renderSectionVisibilityToggle("speakers", "Speakers & Facilitators")}
                  <button
                    type="button"
                    onClick={handleOpenAddSpeaker}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Facilitator</span>
                  </button>
                </div>
              </div>

              {/* Section Header Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Eyebrow
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.speakers.eyebrow}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        speakers: { ...prev.speakers, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.speakers.heading}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        speakers: { ...prev.speakers, heading: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Speakers List Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {content.speakers.items.map((spk, idx) => (
                  <div
                    key={spk.id || idx}
                    className="rounded-3xl bg-white border border-[#D7F5EF] hover:border-[#FFC400] shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group relative"
                  >
                    <div
                      className={`h-1.5 w-full bg-gradient-to-r ${spk.topAccent ||
                        (idx % 2 === 0
                          ? "from-[#102E4D] via-[#001B33] to-[#FFC400]"
                          : "from-[#FF7900] via-[#E56D00] to-[#FFC400]")
                        }`}
                    />

                    <div className="flex flex-col sm:flex-row flex-1 p-5 gap-5 items-center">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        <img
                          src={spk.image || "/Submit/fazal.jpeg"}
                          alt={spk.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${spk.badgeColor ||
                            (idx % 2 === 0
                              ? "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30"
                              : "bg-[#FF7900] text-white border-[#FF7900]/30")
                            } inline-block mb-1.5`}
                        >
                          {spk.role}
                        </span>
                        <h3 className="font-serif font-extrabold text-lg text-[#102E4D] truncate">
                          {spk.name}
                        </h3>
                        <p className="text-xs font-bold text-[#FF7900] mt-0.5 truncate">
                          {spk.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                          {spk.bio}
                        </p>
                      </div>
                    </div>

                    {/* Quick Position & Role Controls + Toolbar */}
                    <div className="bg-slate-50 border-t border-slate-100 px-5 py-3 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                            Card Position
                          </label>
                          <select
                            value={idx}
                            onChange={(e) =>
                              handleSetSpeakerPosition(
                                idx,
                                Number(e.target.value)
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#102E4D] focus:border-[#FF7900] focus:outline-none cursor-pointer"
                          >
                            {content.speakers.items.map((_, posIdx) => (
                              <option key={posIdx} value={posIdx}>
                                Position #{posIdx + 1}
                                {posIdx === 0
                                  ? " (1st Speaker)"
                                  : posIdx === 1
                                  ? " (2nd Speaker)"
                                  : ` (Speaker ${posIdx + 1})`}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                            Role Badge
                          </label>
                          <select
                            value={
                              [
                                "Lead Facilitator",
                                "Event Facilitator",
                                "Keynote Speaker",
                                "Co-Facilitator",
                                "Guest Facilitator",
                              ].includes(spk.role)
                                ? spk.role
                                : "__custom__"
                            }
                            onChange={(e) => {
                              if (e.target.value !== "__custom__") {
                                handleSetSpeakerRoleInline(idx, e.target.value);
                              } else {
                                handleOpenEditSpeaker(idx);
                              }
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#102E4D] focus:border-[#FF7900] focus:outline-none cursor-pointer"
                          >
                            <option value="Lead Facilitator">Lead Facilitator</option>
                            <option value="Event Facilitator">Event Facilitator</option>
                            <option value="Keynote Speaker">Keynote Speaker</option>
                            <option value="Co-Facilitator">Co-Facilitator</option>
                            <option value="Guest Facilitator">Guest Facilitator</option>
                            {![
                              "Lead Facilitator",
                              "Event Facilitator",
                              "Keynote Speaker",
                              "Co-Facilitator",
                              "Guest Facilitator",
                            ].includes(spk.role) && (
                              <option value="__custom__">{spk.role}</option>
                            )}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#102E4D] text-[#FFC400]">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveSpeaker(idx, -1)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                            title="Move Left"
                          >
                            <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === content.speakers.items.length - 1}
                            onClick={() => handleMoveSpeaker(idx, 1)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                            title="Move Right"
                          >
                            <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditSpeaker(idx)}
                            className="px-3 py-1.5 rounded-lg bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Details</span>
                          </button>
                          {content.speakers.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: "speaker",
                                  index: idx,
                                  title: spk.name,
                                })
                              }
                              className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                              title="Delete Speaker"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 05: PANEL DISCUSSION (FULL CRUD)                                */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "panel" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 05
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Panel Discussion (Moderator Frame &amp; Panelists Main Card)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Moderators display in the dedicated left full-cover card (expanding with height); Panelists display together in the right main card.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {renderSectionVisibilityToggle("panel", "Panel Discussion")}
                  <button
                    type="button"
                    onClick={() => handleOpenAddPanelMember("Panelist", "right")}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New</span>
                  </button>
                </div>
              </div>

              {/* Section Header Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Eyebrow
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.panelDiscussion.eyebrow}
                    placeholder="Panel Discussion"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        panelDiscussion: {
                          ...prev.panelDiscussion,
                          eyebrow: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Main Panel Topic Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.panelDiscussion.heading}
                    placeholder="Redefining Success in a Changing World"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        panelDiscussion: {
                          ...prev.panelDiscussion,
                          heading: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Panel Subtitle / Theme Focus
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.panelDiscussion.subtitle}
                    placeholder="Leadership, Wellbeing and Life Readiness in Education"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        panelDiscussion: {
                          ...prev.panelDiscussion,
                          subtitle: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Upper Frame Titles & Frame Color Customization */}
              {(() => {
                const leftFrameColor =
                  content.panelDiscussion.leftFrameColor || "navy";
                const rightFrameColor =
                  content.panelDiscussion.rightFrameColor || "orange";
                const leftStyle = getPanelFrameColorStyle(leftFrameColor, "navy");
                const rightStyle = getPanelFrameColorStyle(rightFrameColor, "orange");

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    {/* Left Frame Settings */}
                    <div
                      className={`rounded-2xl border-2 ${leftStyle.border} bg-slate-50/70 p-4 space-y-3`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#102E4D]">
                          Left Featured Frame
                        </span>
                        <span
                          className={`px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${leftStyle.pill}`}
                        >
                          {content.panelDiscussion.leftFrameTitle || "Moderator"}
                        </span>
                      </div>
                      <input
                        type="text"
                        className={cmsInputClass}
                        value={content.panelDiscussion.leftFrameTitle || ""}
                        placeholder="Moderator (or Host, Session Chair...)"
                        onChange={(e) =>
                          setContent((prev) => ({
                            ...prev,
                            panelDiscussion: {
                              ...prev.panelDiscussion,
                              leftFrameTitle: e.target.value,
                            },
                          }))
                        }
                      />
                      <div>
                        <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                          Frame Color Theme
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {PANEL_FRAME_COLOR_OPTIONS.map((opt) => {
                            const active = leftFrameColor === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    panelDiscussion: {
                                      ...prev.panelDiscussion,
                                      leftFrameColor: opt.id,
                                    },
                                  }))
                                }
                                title={opt.label}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                                  active
                                    ? "bg-white border-[#102E4D] text-[#102E4D] shadow-xs ring-2 ring-[#102E4D]/15"
                                    : "bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300"
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                                  style={{ backgroundColor: opt.swatch }}
                                />
                                <span>{opt.label.split(" ")[0]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right Frame Settings */}
                    <div
                      className={`rounded-2xl border-2 ${rightStyle.border} bg-slate-50/70 p-4 space-y-3`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#102E4D]">
                          Right Unified Main Frame
                        </span>
                        <span
                          className={`px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${rightStyle.pill}`}
                        >
                          {content.panelDiscussion.rightFrameTitle || "Panelists"}
                        </span>
                      </div>
                      <input
                        type="text"
                        className={cmsInputClass}
                        value={content.panelDiscussion.rightFrameTitle || ""}
                        placeholder="Panelists (or Speakers, Distinguished Guests...)"
                        onChange={(e) =>
                          setContent((prev) => ({
                            ...prev,
                            panelDiscussion: {
                              ...prev.panelDiscussion,
                              rightFrameTitle: e.target.value,
                            },
                          }))
                        }
                      />
                      <div>
                        <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                          Frame Color Theme
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {PANEL_FRAME_COLOR_OPTIONS.map((opt) => {
                            const active = rightFrameColor === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setContent((prev) => ({
                                    ...prev,
                                    panelDiscussion: {
                                      ...prev.panelDiscussion,
                                      rightFrameColor: opt.id,
                                    },
                                  }))
                                }
                                title={opt.label}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                                  active
                                    ? "bg-white border-[#102E4D] text-[#102E4D] shadow-xs ring-2 ring-[#102E4D]/15"
                                    : "bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300"
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                                  style={{ backgroundColor: opt.swatch }}
                                />
                                <span>{opt.label.split(" ")[0]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Panel Members Compact Equal-Sized Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {content.panelDiscussion.items.map((member, idx) => {
                  const isMod =
                    member.frame === "left" ||
                    (!member.frame &&
                      member.role?.toLowerCase().includes("moderator"));
                  const frameColorId: PanelFrameColor = isMod
                    ? content.panelDiscussion.leftFrameColor || "navy"
                    : content.panelDiscussion.rightFrameColor || "orange";
                  const memberStyle = getPanelFrameColorStyle(
                    member.color || frameColorId,
                    frameColorId
                  );
                  return (
                    <div
                      key={member.id || idx}
                      className={`rounded-2xl bg-white border border-[#D7F5EF] ${memberStyle.ringHover} shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between group relative`}
                    >
                      <div
                        className={`h-1.5 w-full bg-gradient-to-r ${memberStyle.accentBar}`}
                      />

                      <div className="p-5 flex-1 flex flex-col items-center justify-between text-center">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center gap-1.5 mb-3 flex-wrap justify-center">
                            <span
                              className={`text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full ${memberStyle.pill}`}
                            >
                              {member.role}
                            </span>
                            <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                              {isMod
                                ? content.panelDiscussion.leftFrameTitle || "Left Frame"
                                : content.panelDiscussion.rightFrameTitle || "Right Card"}
                            </span>
                          </div>

                          <div className="w-22 h-22 rounded-full overflow-hidden bg-[#EAF6F3] border-2 border-slate-200 shadow-sm mb-3">
                            <img
                              src={member.image || "/anonymous-female.svg"}
                              alt={member.name}
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                        </div>

                        <div className="w-full">
                          <h3 className="font-serif font-extrabold text-base text-[#102E4D]">
                            {member.name}
                          </h3>
                          <div className="w-8 h-0.5 bg-[#FFC400] rounded-full my-1.5 mx-auto" />
                          <p className="text-xs font-semibold text-slate-600 line-clamp-2 leading-snug">
                            {member.designation}
                          </p>
                        </div>
                      </div>

                      {/* Quick Card Position, Frame & Role Selector + Toolbar */}
                      <div className="bg-slate-50 border-t border-slate-100 px-4 py-3 space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                              Card Position
                            </label>
                            <select
                              value={idx}
                              onChange={(e) =>
                                handleSetPanelPosition(
                                  idx,
                                  Number(e.target.value)
                                )
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-[#102E4D] focus:border-[#FF7900] focus:outline-none cursor-pointer"
                            >
                              {content.panelDiscussion.items.map((_, posIdx) => (
                                <option key={posIdx} value={posIdx}>
                                  Position #{posIdx + 1}
                                  {posIdx === 0
                                    ? " (1st Card)"
                                    : posIdx === 1
                                    ? " (2nd Card)"
                                    : posIdx === 2
                                    ? " (3rd Card)"
                                    : ` (Card ${posIdx + 1})`}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                              Display Frame
                            </label>
                            <select
                              value={isMod ? "left" : "right"}
                              onChange={(e) => {
                                const nextFrame =
                                  e.target.value === "left" ? "left" : "right";
                                const leftStyle = nextFrame === "left";
                                const list = [...content.panelDiscussion.items];
                                list[idx] = {
                                  ...member,
                                  frame: nextFrame,
                                  badgeColor: leftStyle
                                    ? "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30"
                                    : "bg-[#FF7900] text-white border-[#FF7900]/30",
                                  topAccent: leftStyle
                                    ? "from-[#102E4D] via-[#001B33] to-[#FFC400]"
                                    : "from-[#FF7900] via-[#E56D00] to-[#FFC400]",
                                };
                                setContent((prev) => ({
                                  ...prev,
                                  panelDiscussion: {
                                    ...prev.panelDiscussion,
                                    items: list,
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-[#102E4D] focus:border-[#FF7900] focus:outline-none cursor-pointer"
                            >
                              <option value="left">Left Frame (Navy)</option>
                              <option value="right">Right Card (Orange)</option>
                            </select>
                          </div>

                          <div className="col-span-2">
                            <label className="block text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                              Member Role (Select Preset or Type Custom)
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={member.role}
                                placeholder="e.g. Moderator, Host, Chair, Panelist..."
                                onChange={(e) => {
                                  const nextRole = e.target.value;
                                  const list = [...content.panelDiscussion.items];
                                  list[idx] = { ...member, role: nextRole };
                                  setContent((prev) => ({
                                    ...prev,
                                    panelDiscussion: {
                                      ...prev.panelDiscussion,
                                      items: list,
                                    },
                                  }));
                                }}
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#102E4D] focus:border-[#FF7900] focus:outline-none"
                              />
                              <select
                                value=""
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  handleSetPanelRoleInline(idx, e.target.value);
                                }}
                                className="w-24 shrink-0 rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-[10.5px] font-bold text-slate-600 focus:border-[#FF7900] focus:outline-none cursor-pointer"
                                title="Quick role preset"
                              >
                                <option value="">Presets...</option>
                                <option value="Moderator">Moderator</option>
                                <option value="Co-Moderator">Co-Moderator</option>
                                <option value="Host">Host</option>
                                <option value="Session Chair">Session Chair</option>
                                <option value="Panelist">Panelist</option>
                                <option value="Keynote Panelist">Keynote Panelist</option>
                                <option value="Guest Speaker">Guest Speaker</option>
                                <option value="Chief Guest">Chief Guest</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#102E4D] text-[#FFC400]">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMovePanelMember(idx, -1)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                              title="Move Left"
                            >
                              <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                            </button>
                            <button
                              type="button"
                              disabled={
                                idx === content.panelDiscussion.items.length - 1
                              }
                              onClick={() => handleMovePanelMember(idx, 1)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                              title="Move Right"
                            >
                              <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditPanelMember(idx)}
                              className="px-3 py-1.5 rounded-lg bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            {content.panelDiscussion.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: "panel",
                                    index: idx,
                                    title: member.name,
                                  })
                                }
                                className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                                title="Delete Panel Member"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 06: PARTICIPATING SCHOOLS (FULL CRUD)                           */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "schools" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 06
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Participating Schools (Marquee Slider)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage partner school logos and names featured in the continuous participating schools slider.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {renderSectionVisibilityToggle("schools", "Participating Schools")}
                  <button
                    type="button"
                    onClick={handleOpenAddSchool}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add School Logo</span>
                  </button>
                </div>
              </div>

              {/* Section Header Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Eyebrow
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.participatingSchools.eyebrow}
                    placeholder="Participating Schools"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        participatingSchools: {
                          ...prev.participatingSchools,
                          eyebrow: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.participatingSchools.heading}
                    placeholder="Leading Institutions Joining the Summit"
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        participatingSchools: {
                          ...prev.participatingSchools,
                          heading: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Subtext Narrative (Optional)
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.participatingSchools.subtext}
                    placeholder="Visionary schools and educational networks uniting..."
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        participatingSchools: {
                          ...prev.participatingSchools,
                          subtext: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Participating Schools Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {content.participatingSchools.items.map((school, idx) => (
                  <div
                    key={school.id || idx}
                    className="rounded-2xl border border-[#D7F5EF] hover:border-[#FFC400] bg-white shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div className="h-1 w-full bg-gradient-to-r from-[#102E4D] via-[#FFC400] to-[#FF7900]" />
                    <div className="p-4 flex flex-col items-center text-center">
                      <div className="h-24 w-full rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-center p-3 mb-3">
                        <img
                          src={school.logo}
                          alt={school.name}
                          className="max-h-16 max-w-[140px] object-contain"
                        />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF7900]">
                        School 0{idx + 1}
                      </span>
                      <h4 className="font-serif font-bold text-sm text-[#102E4D] truncate w-full mt-0.5">
                        {school.name}
                      </h4>
                    </div>

                    {/* Toolbar */}
                    <div className="bg-slate-50 border-t border-slate-100 px-3.5 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveSchool(idx, -1)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                          title="Move Earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === content.participatingSchools.items.length - 1
                          }
                          onClick={() => handleMoveSchool(idx, 1)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                          title="Move Later"
                        >
                          <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditSchool(idx)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {content.participatingSchools.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: "school",
                                index: idx,
                                title: school.name,
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                            title="Delete School"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 07: WATCH & RELIVE VIDEOS (FULL CRUD)                           */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "videos" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 05
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Watch &amp; Relive (Video Slider)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage highlight videos, YouTube IDs, custom thumbnails, and descriptions.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {renderSectionVisibilityToggle("videos", "Watch & Relive Videos")}
                  <button
                    type="button"
                    onClick={handleOpenAddVideo}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Video</span>
                  </button>
                </div>
              </div>

              {/* Section Header */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Eyebrow
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.videos.eyebrow}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        videos: { ...prev.videos, eyebrow: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.videos.heading}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        videos: { ...prev.videos, heading: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              {/* Videos Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {content.videos.items.map((vid, idx) => (
                  <div
                    key={vid.id || idx}
                    className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                  >
                    <div>
                      {/* Thumbnail Preview with Play Icon */}
                      <div className="relative aspect-video bg-slate-900 overflow-hidden">
                        <img
                          src={
                            vid.thumbnail ||
                            `https://img.youtube.com/vi/${vid.youtubeId}/maxresdefault.jpg`
                          }
                          alt={vid.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-white text-[#102E4D] flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 translate-x-0.5 text-slate-900" />
                          </div>
                        </div>
                        <span className="absolute bottom-2 left-2 bg-black/70 text-white font-mono text-[10px] px-2 py-0.5 rounded">
                          ID: {vid.youtubeId}
                        </span>
                      </div>

                      <div className="p-5">
                        <h3 className="font-serif font-bold text-base text-[#102E4D] line-clamp-1">
                          {vid.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                          {vid.description}
                        </p>
                      </div>
                    </div>

                    {/* Toolbar */}
                    <div className="bg-slate-50 border-t border-slate-100 px-5 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveVideo(idx, -1)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30"
                          title="Move Earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === content.videos.items.length - 1}
                          onClick={() => handleMoveVideo(idx, 1)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30"
                          title="Move Later"
                        >
                          <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditVideo(idx)}
                          className="px-3 py-1.5 rounded-lg bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {content.videos.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: "video",
                                index: idx,
                                title: vid.title,
                              })
                            }
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition-colors"
                            title="Delete Video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 06: RESERVE YOUR SEAT CTA BANNER                                */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "cta" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FF7900]">
                    Section 08
                  </span>
                  <h2 className="text-xl font-serif font-black text-[#102E4D]">
                    Reserve Your Seat CTA Banner
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage the bottom call-to-action banner shown to visitors at the end of the page.
                  </p>
                </div>
                {renderSectionVisibilityToggle("cta", "Reserve Your Seat CTA")}
              </div>

              {/* Live Preview */}
              <div className="mb-8 rounded-3xl overflow-hidden bg-gradient-to-br from-[#001B33] via-[#0B2540] to-[#001B33] text-white p-8 sm:p-10 border border-white/15 text-center relative shadow-xl">
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FFC400] to-transparent opacity-90" />
                <p className="text-xs font-bold uppercase tracking-widest text-[#FFC400] mb-2">
                  {content.registration.eyebrow}
                </p>
                <h3 className="font-serif font-extrabold text-2xl text-white">
                  {content.registration.heading}
                </h3>
                <div className="w-16 h-1 bg-[#FFC400] mx-auto mt-2.5 rounded-full" />
                <p className="text-xs text-slate-300 mt-2.5 max-w-md mx-auto">
                  {content.registration.subtext}
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  <span className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 shadow-md">
                    <span>{content.registration.primaryCtaLabel}</span>
                    <MdArrowForward className="text-base" />
                  </span>
                  <span className="px-5 py-2.5 rounded-xl border border-white/20 bg-white/5 text-white font-semibold text-xs uppercase tracking-wider">
                    {content.registration.secondaryCtaLabel}
                  </span>
                </div>
              </div>

              {/* CTA Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Eyebrow Text
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.eyebrow}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          eyebrow: e.target.value,
                        },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Main Banner Heading
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.heading}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          heading: e.target.value,
                        },
                      }))
                    }
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Subtext Narrative
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.subtext}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          subtext: e.target.value,
                        },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Primary CTA Button Label
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.primaryCtaLabel}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          primaryCtaLabel: e.target.value,
                        },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Primary CTA Link
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.primaryCtaHref}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          primaryCtaHref: e.target.value,
                        },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Secondary CTA Button Label
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.secondaryCtaLabel}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          secondaryCtaLabel: e.target.value,
                        },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Secondary CTA Link
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={content.registration.secondaryCtaHref}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        registration: {
                          ...prev.registration,
                          secondaryCtaHref: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 09: SHOW/HIDE SECTIONS & CUSTOM SECTIONS BUILDER                */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        {activeTab === "sections" && (
          <SummitCustomSectionsTab
            sectionVisibility={content.sectionVisibility}
            customSections={content.customSections}
            onToggleBuiltinSection={(key) => handleToggleSectionVisibility(key)}
            onJumpToBuiltinTab={(key) => setActiveTab(key)}
            onUpdateCustomSections={handleUpdateCustomSections}
            triggerImageUpload={triggerImageUpload}
            isUploading={isUploading}
          />
        )}
      </main>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* SPEAKER EDIT / ADD MODAL                                            */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {speakerModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-[#001B33] text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FFC400]">
                  {isAddingSpeaker ? "Add New Facilitator" : "Edit Facilitator Profile"}
                </span>
                <h3 className="font-serif font-black text-lg sm:text-xl">
                  {speakerModalData.name || "Speaker Profile"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSpeakerModalData(null);
                  setIsAddingSpeaker(false);
                  setEditingSpeakerIndex(null);
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: 2 Columns */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Form Inputs */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Speaker Full Name *
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={speakerModalData.name}
                    placeholder="e.g. Mr. Fazal Niazi"
                    onChange={(e) =>
                      setSpeakerModalData({
                        ...speakerModalData,
                        name: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                      Card Display Position
                    </label>
                    <select
                      className={cmsInputClass}
                      value={speakerModalPosition}
                      onChange={(e) =>
                        setSpeakerModalPosition(Number(e.target.value))
                      }
                    >
                      {Array.from({
                        length:
                          content.speakers.items.length +
                          (isAddingSpeaker ? 1 : 0),
                      }).map((_, posIdx) => (
                        <option key={posIdx} value={posIdx}>
                          Position #{posIdx + 1}
                          {posIdx === 0
                            ? " (1st Card)"
                            : posIdx === 1
                            ? " (2nd Card)"
                            : ` (Card ${posIdx + 1})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                      Role Badge Label
                    </label>
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={speakerModalData.role}
                      placeholder="e.g. Lead Facilitator"
                      onChange={(e) =>
                        setSpeakerModalData({
                          ...speakerModalData,
                          role: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                      Badge Style
                    </label>
                    <select
                      className={cmsInputClass}
                      value={
                        speakerModalData.badgeColor?.includes("bg-[#FF7900]")
                          ? "orange"
                          : "navy"
                      }
                      onChange={(e) =>
                        setSpeakerModalData({
                          ...speakerModalData,
                          badgeColor:
                            e.target.value === "orange"
                              ? "bg-[#FF7900] text-white border-[#FF7900]/30"
                              : "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30",
                          topAccent:
                            e.target.value === "orange"
                              ? "from-[#FF7900] via-[#E56D00] to-[#FFC400]"
                              : "from-[#102E4D] via-[#001B33] to-[#FFC400]",
                        })
                      }
                    >
                      <option value="navy">Navy with Gold Accent</option>
                      <option value="orange">Orange with Amber Accent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Title &amp; Designation
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={speakerModalData.title}
                    placeholder="e.g. Practice Lead, FranklinCovey Education"
                    onChange={(e) =>
                      setSpeakerModalData({
                        ...speakerModalData,
                        title: e.target.value,
                      })
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Biography Narrative
                  </label>
                  <textarea
                    rows={4}
                    className={cmsInputClass}
                    value={speakerModalData.bio}
                    placeholder="Describe their impact, experience, and leadership contribution..."
                    onChange={(e) =>
                      setSpeakerModalData({
                        ...speakerModalData,
                        bio: e.target.value,
                      })
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Profile Photo URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={speakerModalData.image}
                      placeholder="/Submit/fazal.jpeg"
                      onChange={(e) =>
                        setSpeakerModalData({
                          ...speakerModalData,
                          image: e.target.value,
                        })
                      }
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() =>
                        triggerImageUpload((url) => {
                          setSpeakerModalData((prev) =>
                            prev ? { ...prev, image: url } : null
                          );
                        })
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Card Preview */}
              <div className="lg:col-span-5 bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col justify-center">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-3 block text-center">
                  Live Card Preview (Mirrors Live Summit Page)
                </span>

                <div className="rounded-3xl bg-white border border-[#D7F5EF] shadow-md overflow-hidden">
                  <div
                    className={`h-1.5 w-full bg-gradient-to-r ${speakerModalData.topAccent ||
                      "from-[#102E4D] via-[#001B33] to-[#FFC400]"
                      }`}
                  />
                  <div className="p-5 flex flex-col items-center text-center">
                    <div className="w-28 h-28 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 mb-3">
                      <img
                        src={speakerModalData.image || "/Submit/fazal.jpeg"}
                        alt={speakerModalData.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${speakerModalData.badgeColor ||
                        "bg-[#102E4D] text-[#FFC400]"
                        } inline-block mb-2`}
                    >
                      {speakerModalData.role || "Facilitator"}
                    </span>
                    <h4 className="font-serif font-extrabold text-lg text-[#102E4D]">
                      {speakerModalData.name || "Speaker Name"}
                    </h4>
                    <p className="text-xs font-bold text-[#FF7900] mt-1 leading-snug">
                      {speakerModalData.title || "Designation"}
                    </p>
                    <p className="text-xs text-slate-600 mt-2.5 leading-relaxed line-clamp-3">
                      {speakerModalData.bio || "Biography narrative preview..."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setSpeakerModalData(null);
                  setIsAddingSpeaker(false);
                  setEditingSpeakerIndex(null);
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSpeakerModal}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all"
              >
                Save Facilitator
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIDEO EDIT / ADD MODAL                                              */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {videoModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-[#001B33] text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FFC400]">
                  {isAddingVideo ? "Add New Video Highlight" : "Edit Video Highlight"}
                </span>
                <h3 className="font-serif font-black text-lg sm:text-xl">
                  {videoModalData.title || "Video Details"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVideoModalData(null);
                  setIsAddingVideo(false);
                  setEditingVideoIndex(null);
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                  YouTube Video ID or Full URL *
                </label>
                <input
                  type="text"
                  className={cmsInputClass}
                  value={videoModalData.youtubeId}
                  placeholder="e.g. e-zgk1VWN1s or https://www.youtube.com/watch?v=e-zgk1VWN1s"
                  onChange={(e) => {
                    const raw = e.target.value;
                    const cleanId = extractYouTubeId(raw);
                    setVideoModalData({
                      ...videoModalData,
                      youtubeId: cleanId,
                      thumbnail: `https://img.youtube.com/vi/${cleanId}/maxresdefault.jpg`,
                    });
                  }}
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  You can paste a full YouTube URL or just the 11-character video ID.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                  Video Title *
                </label>
                <input
                  type="text"
                  className={cmsInputClass}
                  value={videoModalData.title}
                  placeholder="e.g. School Impact Summit — Event Highlights"
                  onChange={(e) =>
                    setVideoModalData({
                      ...videoModalData,
                      title: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows={3}
                  className={cmsInputClass}
                  value={videoModalData.description}
                  placeholder="Summarize the core takeaways or moments featured in this video..."
                  onChange={(e) =>
                    setVideoModalData({
                      ...videoModalData,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              {/* Video Thumbnail Preview */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                  Thumbnail Preview
                </label>
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                  <img
                    src={
                      videoModalData.thumbnail ||
                      `https://img.youtube.com/vi/${videoModalData.youtubeId}/maxresdefault.jpg`
                    }
                    alt={videoModalData.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 translate-x-0.5" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setVideoModalData(null);
                  setIsAddingVideo(false);
                  setEditingVideoIndex(null);
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveVideoModal}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all"
              >
                Save Video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* PANEL DISCUSSION MEMBER EDIT / ADD MODAL                            */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {panelModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Signature Brand Top Accent */}
            <div className="h-1 w-full bg-gradient-to-r from-[#FFC400] via-[#FF7900] to-[#FFC400] shrink-0" />

            <div className="px-6 py-5 sm:px-8 bg-[#001B33] text-white flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FFC400] block mb-0.5">
                  {isAddingPanel
                    ? "Add Panel Discussion Member"
                    : "Edit Panel Discussion Member"}
                </span>
                <h3 className="font-serif font-black text-xl sm:text-2xl truncate">
                  {panelModalData.name || "Panel Member"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPanelModalData(null);
                  setIsAddingPanel(false);
                  setEditingPanelIndex(null);
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left Column: Clean Aligned Form */}
              <div className="lg:col-span-7 space-y-5">
                {/* Full Name */}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Full Name <span className="text-[#FF7900]">*</span>
                  </label>
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={panelModalData.name}
                    placeholder="e.g. Quratulain Ali Rizvi"
                    onChange={(e) =>
                      setPanelModalData({
                        ...panelModalData,
                        name: e.target.value,
                      })
                    }
                  />
                </div>

                {/* Position & Display Frame (2 Even Columns — No Truncation) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                      Card Display Position
                    </label>
                    <select
                      className={cmsInputClass}
                      value={panelModalPosition}
                      onChange={(e) =>
                        setPanelModalPosition(Number(e.target.value))
                      }
                    >
                      {Array.from({
                        length:
                          content.panelDiscussion.items.length +
                          (isAddingPanel ? 1 : 0),
                      }).map((_, posIdx) => (
                        <option key={posIdx} value={posIdx}>
                          Position #{posIdx + 1}
                          {posIdx === 0
                            ? " (1st Card)"
                            : posIdx === 1
                            ? " (2nd Card)"
                            : posIdx === 2
                            ? " (3rd Card)"
                            : ` (Card ${posIdx + 1})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                      Display Frame
                    </label>
                    <select
                      className={cmsInputClass}
                      value={
                        panelModalData.frame ||
                        (panelModalData.role?.toLowerCase().includes("moderator")
                          ? "left"
                          : "right")
                      }
                      onChange={(e) => {
                        const nextFrame =
                          e.target.value === "left" ? "left" : "right";
                        const isLeft = nextFrame === "left";
                        setPanelModalData({
                          ...panelModalData,
                          frame: nextFrame,
                          badgeColor: isLeft
                            ? "bg-[#102E4D] text-[#FFC400] border-[#102E4D]/30"
                            : "bg-[#FF7900] text-white border-[#FF7900]/30",
                          topAccent: isLeft
                            ? "from-[#102E4D] via-[#001B33] to-[#FFC400]"
                            : "from-[#FF7900] via-[#E56D00] to-[#FFC400]",
                        });
                      }}
                    >
                      <option value="left">Left Frame (Navy Full-Cover)</option>
                      <option value="right">Right Card (Orange Grid)</option>
                    </select>
                  </div>
                </div>

                {/* Role Badge Text + Quick Role Presets */}
                <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                      Custom Role Badge Text
                    </label>
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={panelModalData.role}
                      placeholder="e.g. Moderator, Host, Session Chair, Guest Speaker, Panelist..."
                      onChange={(e) =>
                        setPanelModalData({
                          ...panelModalData,
                          role: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                      Quick Role Presets
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: "Moderator", frame: "left" as const },
                        { label: "Co-Moderator", frame: "left" as const },
                        { label: "Host", frame: "left" as const },
                        { label: "Session Chair", frame: "left" as const },
                        { label: "Panelist", frame: "right" as const },
                        { label: "Keynote Panelist", frame: "right" as const },
                        { label: "Guest Speaker", frame: "right" as const },
                        { label: "Chief Guest", frame: "right" as const },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setPanelModalData({
                              ...panelModalData,
                              role: preset.label,
                              frame: preset.frame,
                              frameSlot: preset.frame,
                            });
                          }}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                            panelModalData.role === preset.label
                              ? preset.frame === "left"
                                ? `${getPanelFrameColorStyle(content.panelDiscussion.leftFrameColor, "navy").pill} border-transparent shadow-xs`
                                : `${getPanelFrameColorStyle(content.panelDiscussion.rightFrameColor, "orange").pill} border-transparent shadow-xs`
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional Card / Role Color Picker */}
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                      Card &amp; Role Color (Optional Override)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPanelModalData({
                            ...panelModalData,
                            color: undefined,
                          })
                        }
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                          !panelModalData.color
                            ? "bg-[#102E4D] text-white border-[#102E4D] shadow-xs"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        Match Frame
                      </button>
                      {PANEL_FRAME_COLOR_OPTIONS.map((opt) => {
                        const active = panelModalData.color === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setPanelModalData({
                                ...panelModalData,
                                color: opt.id,
                              })
                            }
                            title={opt.label}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                              active
                                ? "bg-white border-[#102E4D] text-[#102E4D] shadow-xs ring-2 ring-[#102E4D]/15"
                                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                              style={{ backgroundColor: opt.swatch }}
                            />
                            <span>{opt.label.split(" ")[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Designation */}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Designation &amp; Institution
                  </label>
                  <textarea
                    rows={2}
                    className={cmsInputClass}
                    value={panelModalData.designation}
                    placeholder="e.g. Principal, GSIS School and College"
                    onChange={(e) =>
                      setPanelModalData({
                        ...panelModalData,
                        designation: e.target.value,
                      })
                    }
                  />
                </div>

                {/* Profile Photo URL */}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                    Profile Photo URL
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="text"
                      className={cmsInputClass}
                      value={panelModalData.image}
                      placeholder="/Submit/Panalist/moderator.jpg"
                      onChange={(e) =>
                        setPanelModalData({
                          ...panelModalData,
                          image: e.target.value,
                        })
                      }
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() =>
                        triggerImageUpload((url) => {
                          setPanelModalData((prev) =>
                            prev ? { ...prev, image: url } : null
                          );
                        })
                      }
                      className="px-4 py-2.5 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Spacious Live Card Preview */}
              <div className="lg:col-span-5 bg-slate-50/90 p-5 sm:p-6 rounded-2xl border border-slate-200/90 flex flex-col self-stretch">
                {(() => {
                  const isLeftFrame =
                    panelModalData.frame === "left" ||
                    (!panelModalData.frame &&
                      panelModalData.role?.toLowerCase().includes("moderator"));
                  const leftPill =
                    content.panelDiscussion.leftFrameTitle || "Moderator";
                  const rightPill =
                    content.panelDiscussion.rightFrameTitle || "Panelists";
                  const frameStyle = getPanelFrameColorStyle(
                    isLeftFrame
                      ? content.panelDiscussion.leftFrameColor
                      : content.panelDiscussion.rightFrameColor,
                    isLeftFrame ? "navy" : "orange"
                  );
                  const memberStyle = getPanelFrameColorStyle(
                    panelModalData.color || frameStyle.id,
                    frameStyle.id
                  );
                  return (
                    <>
                      <div className="flex items-center justify-between gap-2 mb-6">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                          Live Card Preview
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${frameStyle.badge}`}
                        >
                          {isLeftFrame ? `Left · ${frameStyle.label}` : `Right · ${frameStyle.label}`}
                        </span>
                      </div>

                      <div className="flex-1 flex flex-col justify-center">
                        {isLeftFrame ? (
                          <div
                            className={`relative rounded-2xl border-2 ${frameStyle.border} bg-white pt-8 pb-5 px-4 sm:px-5 flex flex-col justify-between shadow-sm`}
                          >
                            <div
                              className={`absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-5 py-1 rounded-full ${frameStyle.pill} text-[11px] font-serif font-extrabold uppercase tracking-widest ring-4 ring-slate-50 whitespace-nowrap shadow-xs`}
                            >
                              {(panelModalData.role || "").trim() || leftPill}
                            </div>
                            <div className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-[#D7F5EF] bg-[#EAF6F3]">
                              <img
                                src={
                                  panelModalData.image ||
                                  "/Submit/Panalist/moderator.jpg"
                                }
                                alt={panelModalData.name || "Member"}
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div className="pt-4 text-center">
                              <h4 className="font-serif font-extrabold text-lg text-[#102E4D] leading-snug">
                                {panelModalData.name || "Member Name"}
                              </h4>
                              <div
                                className={`w-10 h-0.5 rounded-full my-2 mx-auto opacity-80 ${memberStyle.line}`}
                              />
                              <p className="text-xs font-semibold text-slate-600 leading-relaxed whitespace-pre-line max-w-[240px] mx-auto">
                                {panelModalData.designation ||
                                  "Designation & Institution"}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`relative rounded-2xl border-2 ${frameStyle.border} bg-white pt-8 pb-5 px-5 shadow-sm`}
                          >
                            {/* Outer Main Frame Cutout Pill (never clipped) */}
                            <div
                              className={`absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-5 py-1 rounded-full ${frameStyle.pill} text-[11px] font-serif font-extrabold uppercase tracking-widest ring-4 ring-slate-50 whitespace-nowrap shadow-xs`}
                            >
                              {(panelModalData.role || "").trim() || rightPill}
                            </div>

                            {/* Inner Panelist Card Preview matching /event */}
                            <div
                              className={`relative rounded-2xl bg-[#FAFCFB] border border-[#D7F5EF] p-5 flex flex-col items-center justify-center text-center shadow-2xs overflow-hidden`}
                            >
                              <div
                                className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${memberStyle.accentBar}`}
                              />
                              <div
                                className={`w-28 h-28 rounded-full overflow-hidden border-[3px] ${memberStyle.portraitBorder} ring-4 ring-[#EAF6F3] shadow-sm bg-[#EAF6F3] mb-3.5 mt-1`}
                              >
                                <img
                                  src={panelModalData.image || "/anonymous-female.svg"}
                                  alt={panelModalData.name || "Member"}
                                  className="w-full h-full object-cover object-top"
                                />
                              </div>
                              <h4 className="font-serif font-extrabold text-lg text-[#102E4D] leading-snug">
                                {panelModalData.name || "Member Name"}
                              </h4>
                              <div
                                className={`w-8 h-0.5 rounded-full my-2 mx-auto ${memberStyle.line}`}
                              />
                              <p className="text-xs font-semibold text-slate-600 leading-relaxed whitespace-pre-line max-w-[230px] mx-auto">
                                {panelModalData.designation ||
                                  "Designation & Institution"}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="px-6 py-4 sm:px-8 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Changes save and publish immediately to the public{" "}
                <code className="text-slate-600 font-semibold">/event</code> page.
              </p>
              <div className="flex items-center gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    setPanelModalData(null);
                    setIsAddingPanel(false);
                    setEditingPanelIndex(null);
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePanelModal}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] hover:from-[#E56D00] hover:to-[#CC5F00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  Save Panel Member
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* PARTICIPATING SCHOOL EDIT / ADD MODAL                               */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {schoolModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 sm:p-6 bg-[#001B33] text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#FFC400]">
                  {isAddingSchool
                    ? "Add Participating School Logo"
                    : "Edit Participating School"}
                </span>
                <h3 className="font-serif font-black text-lg sm:text-xl">
                  {schoolModalData.name || "School Details"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSchoolModalData(null);
                  setIsAddingSchool(false);
                  setEditingSchoolIndex(null);
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5 overflow-y-auto">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                  School / Institution Name *
                </label>
                <input
                  type="text"
                  className={cmsInputClass}
                  value={schoolModalData.name}
                  placeholder="e.g. Army Public School & College"
                  onChange={(e) =>
                    setSchoolModalData({
                      ...schoolModalData,
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#102E4D] mb-1.5">
                  School Logo URL *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    className={cmsInputClass}
                    value={schoolModalData.logo}
                    placeholder="/Submit/SchoolLogos/S1 (1).png"
                    onChange={(e) =>
                      setSchoolModalData({
                        ...schoolModalData,
                        logo: e.target.value,
                      })
                    }
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() =>
                      triggerImageUpload((url) => {
                        setSchoolModalData((prev) =>
                          prev ? { ...prev, logo: url } : null
                        );
                      })
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-[#001B33] text-white text-xs font-bold hover:bg-[#102E4D] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                  </button>
                </div>
              </div>

              {/* Live Slider Card Preview */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col items-center">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-3 block">
                  Live Marquee Card Preview
                </span>
                <div className="h-28 w-52 rounded-2xl border border-[#D7F5EF] bg-white p-4 shadow-sm flex items-center justify-center">
                  <img
                    src={
                      schoolModalData.logo || "/Submit/SchoolLogos/S1 (1).png"
                    }
                    alt={schoolModalData.name}
                    className="max-h-18 max-w-[165px] object-contain"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setSchoolModalData(null);
                  setIsAddingSchool(false);
                  setEditingSchoolIndex(null);
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSchoolModal}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7900] to-[#E56D00] text-white text-xs font-extrabold uppercase tracking-wider shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                Save School Logo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* DELETE CONFIRMATION MODAL                                           */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="font-serif font-black text-lg text-[#102E4D]">
              Confirm Removal
            </h4>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Are you sure you want to delete{" "}
              <strong className="text-[#102E4D]">"{deleteTarget.title}"</strong>?
              This will remove it from the Summit page once you publish changes.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirmed}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-wider shadow-md transition-colors"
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

