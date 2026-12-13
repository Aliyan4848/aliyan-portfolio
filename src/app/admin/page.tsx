"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { maxMediaBytes, mediaExtension, mediaFormats } from "@/lib/portfolioMedia";
import { isPortfolioData } from "@/lib/portfolioValidation";
import { DEFAULT_PORTFOLIO_DATA } from "@/data/defaultPortfolio";
import {
  Hero3DStyle,
  PortfolioData,
  PortfolioProject,
  ProjectCategory,
} from "@/types/portfolio";

const ACCENT_PRESETS = [
  { name: "Electric Coral", value: "#FF4D4D" },
  { name: "Cyber Cyan", value: "#06B6D4" },
  { name: "Emerald", value: "#10B981" },
  { name: "Violet", value: "#8B5CF6" },
  { name: "Amber", value: "#F59E0B" },
];

const CATEGORIES: ProjectCategory[] = [
  "AI & Agents",
  "Full-Stack",
  "Voice & NLP",
  "Automation",
];

const HERO_3D_STYLES: { label: string; value: Hero3DStyle }[] = [
  { label: "Neural Core (Icosahedron)", value: "neural-core" },
  { label: "Cyber Cube (Wireframe)", value: "cyber-cube" },
  { label: "Orbital Rings", value: "orbital-rings" },
];

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const hasDraft = useRef(false);
  const savePending = useRef(false);
  const uploadPending = useRef(false);
  const projectForm = useRef<HTMLFormElement>(null);
  const [pendingProjectMedia, setPendingProjectMedia] = useState(false);
  const [pendingProfileUrl, setPendingProfileUrl] = useState("");
  const [uploadFeedback, setUploadFeedback] = useState<{
    target: "project" | "profile";
    message: string;
    error: boolean;
  } | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState("");

  const [data, setData] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusError, setStatusError] = useState(false);

  function showStatus(message: string, error = false) {
    setStatusMsg(message);
    setStatusError(error);
  }

  function requireSignIn() {
    setUnlocked(false);
    setAuthError("Your session expired. Sign in again to continue editing.");
  }
  const [activeTab, setActiveTab] = useState<
    "projects" | "settings" | "capabilities"
  >("projects");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [projectDraft, setProjectDraft] = useState<PortfolioProject>({
    id: "",
    title: "",
    tagline: "",
    description: "",
    category: "AI & Agents",
    techStack: [],
    liveUrl: "",
    githubUrl: "",
    mediaUrl: "",
    mediaType: "image",
    featured: false,
    order: 99,
    createdAt: "",
  });
  const [techInput, setTechInput] = useState("");
  const [newSocialLabel, setNewSocialLabel] = useState("");
  const [newSocialUrl, setNewSocialUrl] = useState("");

  useEffect(() => {
    try {
      // Remove the obsolete credential left by older versions of this page.
      sessionStorage.removeItem("aliyan_admin_pass");
    } catch {
      // Storage may be disabled.
    }

    const controller = new AbortController();
    fetch("/api/admin/session", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (res.status === 401) return;
        if (!res.ok) throw new Error("Could not load the admin session or portfolio.");
        const portfolio: PortfolioData = await res.json();
        if (!controller.signal.aborted) {
          setData(portfolio);
          hasDraft.current = true;
          setUnlocked(true);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setAuthError("Could not load the admin session or portfolio.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSession(false);
      });
    return () => controller.abort();
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signingIn || checkingSession) return;
    setSigningIn(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setAuthError(json?.error || "Sign-in failed. Please try again.");
        return;
      }
      const portfolio = await fetch("/api/admin/session", { cache: "no-store" });
      if (!portfolio.ok) {
        setAuthError("Could not load the portfolio. Please try again.");
        return;
      }
      const current: PortfolioData = await portfolio.json();
      if (!hasDraft.current) setData(current);
      hasDraft.current = true;
      setUnlocked(true);
    } catch {
      setAuthError("Sign-in failed. Please try again.");
    } finally {
      setPassword("");
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    showStatus("");
    try {
      const res = await fetch("/api/admin/session", { method: "DELETE" });
      if (!res.ok) throw new Error("Sign-out failed.");
      hasDraft.current = false;
      setPendingProfileUrl("");
      setUploadFeedback(null);
      setData(DEFAULT_PORTFOLIO_DATA);
      resetDraft();
      setNewSocialLabel("");
      setNewSocialUrl("");
      setUnlocked(false);
    } catch {
      showStatus("Could not sign out. Try again.", true);
    } finally {
      setSigningOut(false);
    }
  };

  const persistData = async (nextData: PortfolioData) => {
    if (uploadPending.current) {
      showStatus("Wait for the upload to finish before saving.", true);
      return;
    }
    if (savePending.current) {
      showStatus("Another save is in progress. Save these edits when it finishes.", true);
      return;
    }
    savePending.current = true;
    setSaving(true);
    showStatus("");
    try {
      const res = await fetch("/api/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextData),
      });

      if (res.status === 401) {
        requireSignIn();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        showStatus(json.error || "Changes could not be saved.", true);
        return;
      }
      setData((current) => ({ ...current, updatedAt: json.data.updatedAt }));
      setPendingProfileUrl((url) => url === nextData.settings.profileImageUrl ? "" : url);
      showStatus("Changes saved.");
    } catch {
      showStatus("Network error while saving. Your draft is still open.", true);
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  };

  const handleFileUpload = async (file: File, target: "project" | "profile") => {
    if (uploadPending.current || savePending.current || signingOut) return;
    const report = (message: string, error = false) => setUploadFeedback({ target, message, error });
    const ext = mediaExtension(file.name);
    if (!ext || (target === "profile" && mediaFormats[ext].kind !== "image")) {
      report("Choose a supported file. Export photos as JPEG or PNG if needed.", true);
      return;
    }
    if (file.size < 1 || file.size > maxMediaBytes) {
      report("Choose a nonempty file up to 25 MB.", true);
      return;
    }

    uploadPending.current = true;
    setUploading(true);
    report("Uploading…");
    try {
      const prepared = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size }),
      });
      if (prepared.status === 401) {
        requireSignIn();
        return;
      }
      const ticket = await prepared.json();
      if (!prepared.ok) {
        report(ticket.error || "Could not prepare the upload.", true);
        return;
      }

      const form = new FormData();
      form.append("cacheControl", "3600");
      form.append("", file);
      const staged = await fetch(ticket.url, {
        method: "PUT",
        headers: { "x-upsert": "false" },
        body: form,
        redirect: "error",
      });
      if (!staged.ok) {
        report("Could not upload the file to storage.", true);
        return;
      }

      const res = await fetch("/api/upload", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ticket.id }),
      });
      if (res.status === 401) {
        requireSignIn();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        report(json.error || "Could not publish the uploaded media.", true);
        return;
      }
      if (target === "project") {
        setPendingProjectMedia(true);
        setProjectDraft((prev) => ({
          ...prev,
          mediaUrl: json.url,
          mediaType: json.mediaType,
        }));
      } else {
        setPendingProfileUrl(json.url);
        setData((prev) => ({
          ...prev,
          settings: { ...prev.settings, profileImageUrl: json.url },
        }));
      }
      report(target === "project"
        ? "Media uploaded. Add or update the project to publish it."
        : "Photo uploaded. Save changes to publish it.");
    } catch {
      report("Failed to upload media.", true);
    } finally {
      uploadPending.current = false;
      setUploading(false);
    }
  };

  const resetDraft = () => {
    if (uploadPending.current) return;
    setPendingProjectMedia(false);
    setUploadFeedback((feedback) => feedback?.target === "project" ? null : feedback);
    setEditingId(null);
    setProjectDraft({
      id: "",
      title: "",
      tagline: "",
      description: "",
      category: "AI & Agents",
      techStack: [],
      liveUrl: "",
      githubUrl: "",
      mediaUrl: "",
      mediaType: "image",
      featured: false,
      order: data.projects.length + 1,
      createdAt: new Date().toISOString(),
    });
    setTechInput("");
  };

  const startEditProject = (p: PortfolioProject) => {
    if (uploadPending.current) return;
    setPendingProjectMedia(false);
    setUploadFeedback((feedback) => feedback?.target === "project" ? null : feedback);
    setEditingId(p.id);
    setProjectDraft(p);
    setTechInput(p.techStack.join(", "));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadPending.current || savePending.current) return;
    const techArray = techInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const finalized: PortfolioProject = {
      ...projectDraft,
      id: editingId || `proj-${crypto.randomUUID()}`,
      techStack: techArray,
      createdAt: projectDraft.createdAt || new Date().toISOString(),
    };

    const nextProjects = editingId
      ? data.projects.map((p) => (p.id === editingId ? finalized : p))
      : [...data.projects, finalized];

    const nextData = { ...data, projects: nextProjects };
    setData(nextData);
    resetDraft();
    persistData(nextData);
  };

  const deleteProject = (id: string) => {
    const nextData = {
      ...data,
      projects: data.projects.filter((p) => p.id !== id),
    };
    setData(nextData);
    persistData(nextData);
  };

  const toggleProjectVisibility = (id: string) => {
    const nextData = {
      ...data,
      projects: data.projects.map((p) =>
        p.id === id ? { ...p, hidden: !p.hidden } : p
      ),
    };
    setData(nextData);
    persistData(nextData);
  };

  const moveProject = (index: number, direction: -1 | 1) => {
    const sorted = [...data.projects].sort(
      (a, b) => (a.order ?? 99) - (b.order ?? 99)
    );
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const temp = sorted[index];
    sorted[index] = sorted[targetIdx];
    sorted[targetIdx] = temp;
    const reindexed = sorted.map((p, i) => ({ ...p, order: i + 1 }));
    setData({ ...data, projects: reindexed });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aliyan-portfolio-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortfolioData;
        if (parsed?.settings && Array.isArray(parsed?.projects)) {
          const imported = { ...parsed, updatedAt: data.updatedAt };
          if (!isPortfolioData(imported)) throw new Error("Invalid backup.");
          setData(imported);
          persistData(imported);
        } else {
          showStatus("Invalid JSON backup file.", true);
        }
      } catch {
        showStatus("Invalid JSON backup file.", true);
      }
    };
    reader.readAsText(file);
  };

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090D] px-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0F1118] p-8 shadow-2xl"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF4D4D]/15 text-[#FF4D4D]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Portfolio Admin CMS
              </h1>
              <p className="text-xs text-zinc-400">
                Manage projects, media, and settings
              </p>
            </div>
          </div>

          <label className="mb-3 block text-xs text-zinc-400">
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-4 py-3 text-sm text-white outline-none focus:border-zinc-600"
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-4 py-3 text-sm text-white outline-none focus:border-zinc-600"
            />
          </label>
          {authError && (
            <p role="alert" className="mt-2 text-xs text-red-400">{authError}</p>
          )}
          <div className="mt-5 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Portfolio
            </Link>
            <button
              type="submit"
              disabled={checkingSession || signingIn}
              className="rounded-xl bg-[#FF4D4D] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {checkingSession ? "Checking session…" : signingIn ? "Signing in…" : "Unlock Admin"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const accent = data.settings.accentColor || "#FF4D4D";
  const sortedProjects = [...data.projects].sort(
    (a, b) => (a.order ?? 99) - (b.order ?? 99)
  );

  return (
    <div className="min-h-screen bg-[#08090D] text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-zinc-800 bg-[#08090D]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Live Site
            </Link>
            <h1 className="font-display text-lg font-bold text-white">
              Admin CMS
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {statusMsg && (
              <span role={statusError ? "alert" : "status"} className={`flex items-center gap-1 text-xs ${statusError ? "text-red-400" : "text-emerald-400"}`}>
                {!statusError && <Check className="h-3.5 w-3.5" />} {statusMsg}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut || saving || uploading}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:text-white disabled:opacity-50"
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
            <button
              onClick={() => {
                if (activeTab === "projects" && pendingProjectMedia) projectForm.current?.requestSubmit();
                else persistData(data);
              }}
              disabled={saving || signingOut || uploading}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save All Changes"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Tabs */}
        <div className="mb-8 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
          {[
            { id: "projects", label: `Projects (${data.projects.length})` },
            { id: "settings", label: "Profile, Theme & Socials" },
            { id: "capabilities", label: "Capabilities & Backup" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() =>
                setActiveTab(
                  tab.id as "projects" | "settings" | "capabilities"
                )
              }
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "text-white"
                  : "border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-white"
              }`}
              style={
                activeTab === tab.id ? { backgroundColor: accent } : undefined
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "projects" ? (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Add / Edit Form */}
            <form
              ref={projectForm}
              onSubmit={handleSaveProject}
              className="space-y-4 rounded-2xl border border-zinc-800 bg-[#0F1118] p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? "Edit Project" : "Add New Project"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetDraft}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <input
                required
                placeholder="Project Title *"
                value={projectDraft.title}
                onChange={(e) =>
                  setProjectDraft({ ...projectDraft, title: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-zinc-600"
              />

              <input
                required
                placeholder="Short Tagline *"
                value={projectDraft.tagline}
                onChange={(e) =>
                  setProjectDraft({ ...projectDraft, tagline: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-zinc-600"
              />

              <textarea
                rows={3}
                required
                placeholder="Detailed Description *"
                value={projectDraft.description}
                onChange={(e) =>
                  setProjectDraft({
                    ...projectDraft,
                    description: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-zinc-600"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={projectDraft.category}
                  onChange={(e) =>
                    setProjectDraft({
                      ...projectDraft,
                      category: e.target.value as ProjectCategory,
                    })
                  }
                  className="rounded-xl border border-zinc-800 bg-[#08090D] px-3 py-2.5 text-sm text-white outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <label className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-[#08090D] px-3 py-2.5 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={projectDraft.featured}
                    onChange={(e) =>
                      setProjectDraft({
                        ...projectDraft,
                        featured: e.target.checked,
                      })
                    }
                  />
                  Featured Project
                </label>
              </div>

              <input
                placeholder="Tech Stack (comma separated, e.g. Python, Next.js, AI)"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-zinc-600"
              />

              <input
                placeholder="Live Demo URL (https://...)"
                value={projectDraft.liveUrl || ""}
                onChange={(e) =>
                  setProjectDraft({ ...projectDraft, liveUrl: e.target.value })
                }
                className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-zinc-600"
              />

              <input
                placeholder="GitHub Repo URL (https://github.com/...)"
                value={projectDraft.githubUrl || ""}
                onChange={(e) =>
                  setProjectDraft({
                    ...projectDraft,
                    githubUrl: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-zinc-600"
              />

              {/* Image or Video Upload */}
              <div className="space-y-2 rounded-xl border border-dashed border-zinc-700 bg-[#08090D] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Project Image or Video
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-white hover:bg-zinc-700">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Uploading..." : "Upload File"}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.gif,.avif,.mp4,.webm,.mov"
                      disabled={uploading || signingOut || saving}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.currentTarget.value = "";
                        if (f) handleFileUpload(f, "project");
                      }}
                    />
                  </label>
                </div>

                <input
                  placeholder="Or paste image/video URL"
                  value={projectDraft.mediaUrl || ""}
                  onChange={(e) =>
                    setProjectDraft({
                      ...projectDraft,
                      mediaUrl: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                />

                {uploadFeedback?.target === "project" && (
                  <p role={uploadFeedback.error ? "alert" : "status"} className={`text-xs ${uploadFeedback.error ? "text-red-400" : "text-zinc-300"}`}>
                    {uploadFeedback.message}
                  </p>
                )}

                {projectDraft.mediaUrl && (
                  <div className="flex items-center justify-between pt-1 text-[11px] text-zinc-400">
                    <span className="truncate">{projectDraft.mediaUrl}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setProjectDraft({ ...projectDraft, mediaUrl: "" })
                      }
                      className="text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={uploading || saving || signingOut}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: accent }}
              >
                <Plus className="h-4 w-4" />
                {editingId ? "Update Project" : "Add Project"}
              </button>
            </form>

            {/* Existing Projects List */}
            <div className="space-y-3 lg:col-span-7">
              {sortedProjects.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#0F1118] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-zinc-500">
                        #{idx + 1}
                      </span>
                      <h3 className="truncate font-semibold text-white">
                        {p.title}
                      </h3>
                      {p.featured && (
                        <Sparkles
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: accent }}
                        />
                      )}
                      {p.hidden && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {p.category} · {p.tagline}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      onClick={() => toggleProjectVisibility(p.id)}
                      title={p.hidden ? "Show on Portfolio" : "Hide from Portfolio"}
                      className="cursor-pointer rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-white"
                    >
                      {p.hidden ? (
                        <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => moveProject(idx, -1)}
                      title="Move Up"
                      className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-white"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => moveProject(idx, 1)}
                      title="Move Down"
                      className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-white"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => startEditProject(p)}
                      className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-200 hover:border-zinc-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteProject(p.id)}
                      title="Delete"
                      className="rounded-lg border border-zinc-800 p-1.5 text-red-400 hover:border-red-500/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === "settings" ? (
          <div className="grid gap-6 rounded-2xl border border-zinc-800 bg-[#0F1118] p-6 sm:p-8 lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                Identity &amp; Copy
              </h2>

              <label className="block text-xs text-zinc-400">
                Brand / Full Name
                <input
                  value={data.settings.brandName}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, brandName: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </label>

              <label className="block text-xs text-zinc-400">
                Header Logo Text
                <input
                  value={data.settings.logoText}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, logoText: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </label>

              <label className="block text-xs text-zinc-400">
                Primary Headline
                <input
                  value={data.settings.headline}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, headline: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </label>

              <label className="block text-xs text-zinc-400">
                Subheadline
                <input
                  value={data.settings.subheadline}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...data.settings,
                        subheadline: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </label>

              <label className="block text-xs text-zinc-400">
                Hero Subtitle (H1 Second Line)                <input                  value={                    data.settings.heroSubtitle ??                    "Practical AI & Full-Stack Software."                  }                  onChange={(e) =>                    setData({                      ...data,                      settings: {                        ...data.settings,                        heroSubtitle: e.target.value,                      },                    })                  }                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"                />              </label>              <label className="block text-xs text-zinc-400">                Hero Tagline
                <textarea
                  rows={2}
                  value={data.settings.heroTagline}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...data.settings,
                        heroTagline: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </label>

              <label className="block text-xs text-zinc-400">
                About Bio
                <textarea
                  rows={4}
                  value={data.settings.aboutBio}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: { ...data.settings, aboutBio: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </label>

              {/* Profile Photo Upload */}
              <div className="rounded-xl border border-dashed border-zinc-700 bg-[#08090D] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Profile Photo
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-white hover:bg-zinc-700">
                    <Upload className="h-3.5 w-3.5" /> {uploading && uploadFeedback?.target === "profile" ? "Uploading…" : "Upload Photo"}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.gif,.avif"
                      disabled={uploading || signingOut || saving}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.currentTarget.value = "";
                        if (f) handleFileUpload(f, "profile");
                      }}
                    />
                  </label>
                </div>
                <input
                  placeholder="Or paste profile photo URL"
                  value={data.settings.profileImageUrl}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...data.settings,
                        profileImageUrl: e.target.value,
                      },
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                />
                {uploadFeedback?.target === "profile" && (
                  <p role={uploadFeedback.error ? "alert" : "status"} className={`mt-2 text-xs ${uploadFeedback.error ? "text-red-400" : "text-zinc-300"}`}>
                    {pendingProfileUrl || uploadFeedback.error || uploading ? uploadFeedback.message : "Profile photo saved."}
                  </p>
                )}
                {pendingProfileUrl && pendingProfileUrl === data.settings.profileImageUrl && (
                  <button
                    type="button"
                    onClick={() => persistData(data)}
                    disabled={saving || signingOut || uploading}
                    className="mt-2 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-white hover:bg-zinc-700 disabled:opacity-50"
                  >
                    {saving ? "Saving…" : "Save Changes"}
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                Contact, 3D Theme &amp; Socials
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-zinc-400">
                  Location
                  <input
                    value={data.settings.location}
                    onChange={(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          location: e.target.value,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3 py-2 text-sm text-white outline-none"
                  />
                </label>
                <label className="block text-xs text-zinc-400">
                  Email
                  <input
                    value={data.settings.email}
                    onChange={(e) =>
                      setData({
                        ...data,
                        settings: { ...data.settings, email: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3 py-2 text-sm text-white outline-none"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-[#08090D] p-3.5">
                <label className="flex items-center gap-2 text-xs text-zinc-200">
                  <input
                    type="checkbox"
                    checked={data.settings.isAvailable}
                    onChange={(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          isAvailable: e.target.checked,
                        },
                      })
                    }
                  />
                  Show Availability Badge in Hero
                </label>
                <input
                  value={data.settings.availabilityText}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...data.settings,
                        availabilityText: e.target.value,
                      },
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 outline-none"
                />
              </div>

              <div>
                <p className="text-xs text-zinc-400">Accent Color</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          settings: {
                            ...data.settings,
                            accentColor: preset.value,
                          },
                        })
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#08090D] px-2.5 py-1.5 text-xs text-zinc-300"
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: preset.value }}
                      />
                      {preset.name}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={data.settings.accentColor}
                    onChange={(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          accentColor: e.target.value,
                        },
                      })
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-zinc-800 bg-transparent"
                  />
                </div>
              </div>

              <label className="block text-xs text-zinc-400">
                3D Hero Component Style
                <select
                  value={data.settings.hero3DStyle}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...data.settings,
                        hero3DStyle: e.target.value as Hero3DStyle,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  {HERO_3D_STYLES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-medium text-zinc-300">
                  Social &amp; Resume Links
                </p>
                {(
                  [
                    ["github", "GitHub URL"],
                    ["linkedin", "LinkedIn URL"],
                    ["huggingface", "Hugging Face URL"],
                    ["twitter", "X / Twitter URL (placeholder)"],
                    ["resumeUrl", "Resume PDF URL (placeholder)"],
                  ] as const
                ).map(([key, label]) => (
                  <input
                    key={key}
                    placeholder={label}
                    value={data.settings.socials[key]}
                    onChange={(e) =>
                      setData({
                        ...data,
                        settings: {
                          ...data.settings,
                          socials: {
                            ...data.settings.socials,
                            [key]: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2 text-xs text-white outline-none"
                  />
                ))}

                {/* Custom Social Media Accounts */}
                <div className="mt-4 space-y-2 rounded-xl border border-zinc-800 bg-[#08090D] p-3.5">
                  <p className="text-xs font-medium text-zinc-300">
                    Other Social Media Accounts
                  </p>
                  {(data.settings.socials.customSocials || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-white">
                          {item.label}
                        </span>
                        <span className="ml-2 truncate text-zinc-400">
                          {item.url}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setData({
                            ...data,
                            settings: {
                              ...data.settings,
                              socials: {
                                ...data.settings.socials,
                                customSocials: (
                                  data.settings.socials.customSocials || []
                                ).filter((s) => s.id !== item.id),
                              },
                            },
                          })
                        }
                        className="cursor-pointer text-red-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-5">
                    <input
                      placeholder="Platform (e.g. Instagram)"
                      value={newSocialLabel}
                      onChange={(e) => setNewSocialLabel(e.target.value)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none sm:col-span-2"
                    />
                    <input
                      placeholder="Profile URL (https://...)"
                      value={newSocialUrl}
                      onChange={(e) => setNewSocialUrl(e.target.value)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSocialLabel.trim() || !newSocialUrl.trim())
                          return;
                        const next = [
                          ...(data.settings.socials.customSocials || []),
                          {
                            id: `soc-${Date.now()}`,
                            label: newSocialLabel.trim(),
                            url: newSocialUrl.trim(),
                          },
                        ];
                        setData({
                          ...data,
                          settings: {
                            ...data.settings,
                            socials: {
                              ...data.settings.socials,
                              customSocials: next,
                            },
                          },
                        });
                        setNewSocialLabel("");
                        setNewSocialUrl("");
                      }}
                      className="cursor-pointer rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <label className="block text-xs text-zinc-400">
                Skills (comma separated)
                <textarea
                  rows={2}
                  value={data.settings.skills.join(", ")}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...data.settings,
                        skills: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3.5 py-2 text-xs text-white outline-none"
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {data.settings.capabilities.map((cap, idx) => (
                <div
                  key={cap.id}
                  className="space-y-3 rounded-2xl border border-zinc-800 bg-[#0F1118] p-5"
                >
                  <input
                    value={cap.title}
                    onChange={(e) => {
                      const next = [...data.settings.capabilities];
                      next[idx] = { ...cap, title: e.target.value };
                      setData({
                        ...data,
                        settings: { ...data.settings, capabilities: next },
                      });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3 py-2 text-sm font-semibold text-white outline-none"
                  />
                  <textarea
                    rows={3}
                    value={cap.description}
                    onChange={(e) => {
                      const next = [...data.settings.capabilities];
                      next[idx] = { ...cap, description: e.target.value };
                      setData({
                        ...data,
                        settings: { ...data.settings, capabilities: next },
                      });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-[#08090D] px-3 py-2 text-xs text-zinc-300 outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#0F1118] p-6">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Backup &amp; Restore
                </h3>
                <p className="text-xs text-zinc-400">
                  Export your entire portfolio configuration or reset to
                  defaults.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-200 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Export JSON
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-200 hover:text-white">
                  <Upload className="h-3.5 w-3.5" /> Import JSON
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImport}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setData(DEFAULT_PORTFOLIO_DATA);
                    persistData(DEFAULT_PORTFOLIO_DATA);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-300 hover:bg-red-500/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
