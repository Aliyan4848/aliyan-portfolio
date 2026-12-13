"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Command,
  Copy,
  FileText,
  Mail,
  MapPin,
  Send,
} from "lucide-react";
import Hero3DCanvas from "@/components/Hero3DCanvas";
import CommandPalette from "@/components/CommandPalette";
import ProjectCard from "@/components/ProjectCard";
import ProjectModal from "@/components/ProjectModal";
import { PortfolioData, PortfolioProject } from "@/types/portfolio";

interface PortfolioClientProps {
  initialData: PortfolioData;
}

const CATEGORIES = [
  "All",
  "AI & Agents",
  "Full-Stack",
  "Voice & NLP",
  "Automation",
] as const;

function normalizeMediaUrl(url?: string): string {
  if (!url) return "";
  if (url.startsWith("/uploads/")) {
    return url.replace("/uploads/", "/api/media/");
  }
  return url;
}

export default function PortfolioClient({ initialData }: PortfolioClientProps) {
  const [data, setData] = useState<PortfolioData>(initialData);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [sentNotice, setSentNotice] = useState(false);

  useEffect(() => {
    fetch("/api/portfolio", { cache: "no-store" })
      .then((res) => res.json())
      .then((fresh: PortfolioData) => {
        if (fresh?.settings && Array.isArray(fresh?.projects)) {
          setData(fresh);
        }
      })
      .catch(() => {});

    try {
      const local = localStorage.getItem("aliyan_portfolio_override");
      if (local) {
        const parsed = JSON.parse(local) as PortfolioData;
        if (parsed?.settings && Array.isArray(parsed?.projects)) {
          if (new Date(parsed.updatedAt) > new Date(initialData.updatedAt)) {
            setData(parsed);
          }
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, [initialData.updatedAt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { settings, projects } = data;
  const accent = settings.accentColor || "#10B981";
  const profilePhoto = normalizeMediaUrl(settings.profileImageUrl);

  const visibleProjects = useMemo(
    () =>
      projects
        .filter((p) => !p.hidden)
        .map((p) => ({ ...p, mediaUrl: normalizeMediaUrl(p.mediaUrl) }))
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    if (activeCategory === "All") return visibleProjects;
    return visibleProjects.filter((p) => p.category === activeCategory);
  }, [visibleProjects, activeCategory]);

  const handleCopyEmail = async () => {
    await navigator.clipboard.writeText(settings.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `Portfolio Inquiry from ${contactForm.name || "Visitor"}`
    );
    const body = encodeURIComponent(
      `Name: ${contactForm.name}\nEmail: ${contactForm.email}\n\n${contactForm.message}`
    );
    window.location.href = `mailto:${settings.email}?subject=${subject}&body=${body}`;
    setSentNotice(true);
    setTimeout(() => setSentNotice(false), 4000);
  };

  const initials = settings.brandName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const socialItems = [
    settings.socials.github && {
      key: "github",
      label: "GitHub",
      url: settings.socials.github,
      icon: "code",
    },
    settings.socials.linkedin && {
      key: "linkedin",
      label: "LinkedIn",
      url: settings.socials.linkedin,
      icon: "link",
    },
    settings.socials.huggingface && {
      key: "huggingface",
      label: "Hugging Face",
      url: settings.socials.huggingface,
      icon: "link",
    },
    settings.socials.twitter && {
      key: "twitter",
      label: "X / Twitter",
      url: settings.socials.twitter,
      icon: "link",
    },
    settings.socials.resumeUrl && {
      key: "resume",
      label: "Resume",
      url: settings.socials.resumeUrl,
      icon: "file",
    },
    ...(settings.socials.customSocials || [])
      .filter((s) => s.label && s.url)
      .map((s) => ({
        key: s.id,
        label: s.label,
        url: s.url,
        icon: "link",
      })),
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    url: string;
    icon: string;
  }>;

  return (
    <div className="relative min-h-screen bg-[#07080B] text-zinc-100">
      {/* Minimalist Header (no Admin link) */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/70 bg-[#07080B]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <a
            href="#"
            className="font-display cursor-pointer text-xl font-bold tracking-tight text-white"
          >
            {settings.logoText.replace(/\.$/, "")}
            <span style={{ color: accent }}>.</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-zinc-400 md:flex">
            <a href="#work" className="cursor-pointer transition hover:text-white">
              Work
            </a>
            <a href="#about" className="cursor-pointer transition hover:text-white">
              About
            </a>
            <a
              href="#capabilities"
              className="cursor-pointer transition hover:text-white"
            >
              Capabilities
            </a>
            <a href="#contact" className="cursor-pointer transition hover:text-white">
              Contact
            </a>
          </nav>

          <button
            onClick={() => setPaletteOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-1.5 font-mono text-xs text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            title="Quick Navigation (Ctrl+K)"
          >
            <Command className="h-3.5 w-3.5" style={{ color: accent }} />
            <span className="hidden sm:inline">Navigate</span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
              ⌘K
            </kbd>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* HERO SECTION */}
        <section className="relative grid min-h-[calc(100vh-76px)] items-center gap-12 py-12 lg:grid-cols-12 lg:py-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            {settings.isAvailable && (
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-zinc-800 bg-zinc-900/60 px-3.5 py-1.5 text-xs text-zinc-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>{settings.availabilityText}</span>
              </div>
            )}

            <p
              className="font-mono text-xs font-medium uppercase tracking-[0.18em]"
              style={{ color: accent }}
            >
              {settings.headline}
            </p>

            <h1 className="font-display mt-3 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl">
              {settings.brandName}
              <span className="mt-2 block font-normal text-zinc-400">
                {settings.heroSubtitle || "Practical AI & Full-Stack Software."}
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              {settings.heroTagline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#work"
                className="group inline-flex cursor-pointer items-center gap-2.5 rounded-lg px-6 py-3.5 text-sm font-semibold text-zinc-950 transition hover:opacity-90"
                style={{ backgroundColor: accent }}
              >
                Explore My Work
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>

              <a
                href="#contact"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-700 bg-transparent px-6 py-3.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
              >
                Contact Me
              </a>
            </div>

            {/* Social Links */}
            <div className="mt-9 flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
              {socialItems.map((item) => (
                <a
                  key={item.key}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800/90 bg-zinc-900/40 px-3 py-1.5 transition hover:border-zinc-600 hover:text-white"
                >
                  {item.icon === "code" ? (
                    <Code2 className="h-3.5 w-3.5" />
                  ) : item.icon === "file" ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  )}
                  {item.label}
                </a>
              ))}
              <span className="inline-flex items-center gap-1.5 px-2 py-1 text-zinc-500">
                <MapPin className="h-3.5 w-3.5" style={{ color: accent }} />
                {settings.location}
              </span>
            </div>
          </motion.div>

          {/* Right Column: Interactive 3D + Portrait Frame */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="relative lg:col-span-5"
          >
            <Hero3DCanvas
              accentColor={accent}
              styleVariant={settings.hero3DStyle}
            />

            {profilePhoto && (
              <div className="mt-2 flex items-center gap-3.5 rounded-xl border border-zinc-800/90 bg-[#0C0D12]/90 p-3 backdrop-blur-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={profilePhoto}
                  alt={settings.brandName}
                  className="h-12 w-12 shrink-0 rounded-lg border border-zinc-700 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {settings.brandName}
                  </p>
                  <p className="truncate font-mono text-xs text-zinc-400">
                    {settings.subheadline}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </section>

        {/* SELECTED WORK */}
        <section id="work" className="border-t border-zinc-800/70 py-16 sm:py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Selected Work
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Production AI applications, automation tools, and full-stack web
                systems.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    className={`relative cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                      isActive
                        ? "text-zinc-950"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="category-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-lg"
                        style={{ backgroundColor: accent }}
                      />
                    )}
                    <span className="relative z-10">{category}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={index}
                accentColor={accent}
                onSelect={setSelectedProject}
              />
            ))}
          </div>
        </section>

        {/* ABOUT & STACK */}
        <section
          id="about"
          className="border-t border-zinc-800/70 py-16 sm:py-24"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#0C0D12]">
                {profilePhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profilePhoto}
                    alt={settings.brandName}
                    className="aspect-[4/4.2] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#0A0B0F]">
                    <span
                      className="font-display text-5xl font-bold"
                      style={{ color: accent }}
                    >
                      {initials}
                    </span>
                  </div>
                )}
                <div className="border-t border-zinc-800 p-5">
                  <p className="font-semibold text-white">
                    {settings.brandName}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {settings.subheadline}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 font-mono text-xs text-zinc-500">
                    <MapPin className="h-3.5 w-3.5" style={{ color: accent }} />
                    {settings.location}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-8 lg:col-span-7">
              <div>
                <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  About
                </h2>
                <p className="mt-5 text-base leading-relaxed text-zinc-300 sm:text-lg">
                  {settings.aboutBio}
                </p>
              </div>

              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                  Technical Stack
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {settings.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-zinc-800 bg-[#0C0D12] px-3 py-1.5 font-mono text-xs text-zinc-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CAPABILITIES */}
        <section
          id="capabilities"
          className="border-t border-zinc-800/70 py-16 sm:py-24"
        >
          <div className="mb-10">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Capabilities
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Core engineering areas I focus on for teams and products.
            </p>
          </div>

          <div className="grid gap-px overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 sm:grid-cols-2 lg:grid-cols-4">
            {settings.capabilities.map((cap) => (
              <div
                key={cap.id}
                className="flex flex-col justify-between bg-[#090A0E] p-6"
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                    {cap.description}
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {cap.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-zinc-800/80 px-2 py-0.5 font-mono text-[11px] text-zinc-400"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CONTACT */}
        <section
          id="contact"
          className="border-t border-zinc-800/70 py-16 sm:py-24"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Get in Touch
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Open to internships, full-stack &amp; AI engineering roles, and
                technical collaborations.
              </p>

              <button
                onClick={handleCopyEmail}
                className="mt-6 flex w-full cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-[#0C0D12] px-4 py-3.5 text-left text-sm text-zinc-200 transition hover:border-zinc-700"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Mail className="h-4 w-4 shrink-0" style={{ color: accent }} />
                  <span className="truncate">{settings.email}</span>
                </span>
                <span className="ml-2 flex shrink-0 items-center gap-1 font-mono text-xs text-zinc-400">
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </span>
              </button>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="space-y-4 rounded-2xl border border-zinc-800 bg-[#0C0D12] p-6 sm:p-8 lg:col-span-7"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={contactForm.name}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, name: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-[#07080B] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-zinc-600"
                />
                <input
                  type="email"
                  required
                  placeholder="Your Email"
                  value={contactForm.email}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, email: e.target.value })
                  }
                  className="rounded-lg border border-zinc-800 bg-[#07080B] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-zinc-600"
                />
              </div>
              <textarea
                rows={4}
                required
                placeholder="Tell me about the opportunity or project..."
                value={contactForm.message}
                onChange={(e) =>
                  setContactForm({ ...contactForm, message: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-800 bg-[#07080B] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-zinc-600"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:opacity-90"
                  style={{ backgroundColor: accent }}
                >
                  Send Message <Send className="h-4 w-4" />
                </button>
                {sentNotice && (
                  <span className="text-xs text-emerald-400">
                    Opening your email client...
                  </span>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Clean Footer (no tech stack line, no Admin link) */}
      <footer className="border-t border-zinc-800/80 py-8 text-xs text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <p>
            © 2026 {settings.brandName} · {settings.location}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {socialItems.map((item) => (
              <a
                key={`footer-${item.key}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer transition hover:text-zinc-200"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </footer>

      <ProjectModal
        project={selectedProject}
        accentColor={accent}
        onClose={() => setSelectedProject(null)}
      />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        settings={settings}
      />
    </div>
  );
}
