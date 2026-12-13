"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Layers,
  Mail,
  Search,
  User,
  X,
} from "lucide-react";
import { PortfolioSettings } from "@/types/portfolio";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  settings: PortfolioSettings;
}

export default function CommandPalette({
  open,
  onClose,
  settings,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const navigateTo = (id: string) => {
    onClose();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const copyEmail = async () => {
    await navigator.clipboard.writeText(settings.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const customActions = (settings.socials.customSocials || [])
    .filter((s) => s.label && s.url)
    .map((s) => ({
      id: `custom-${s.id}`,
      label: `Open ${s.label}`,
      hint: s.url.replace(/^https?:\/\//, "").slice(0, 28),
      icon: ExternalLink,
      onRun: () => window.open(s.url, "_blank"),
    }));

  const actions = [
    {
      id: "work",
      label: "Explore My Work",
      hint: "Projects",
      icon: Briefcase,
      onRun: () => navigateTo("work"),
    },
    {
      id: "about",
      label: "About Me",
      hint: "Background & Stack",
      icon: User,
      onRun: () => navigateTo("about"),
    },
    {
      id: "capabilities",
      label: "Capabilities",
      hint: "Engineering Focus",
      icon: Layers,
      onRun: () => navigateTo("capabilities"),
    },
    {
      id: "contact",
      label: "Contact Me",
      hint: "Send a message",
      icon: Mail,
      onRun: () => navigateTo("contact"),
    },
    {
      id: "copy-email",
      label: copied ? "Email Copied!" : `Copy Email (${settings.email})`,
      hint: "Clipboard",
      icon: copied ? Check : Copy,
      onRun: copyEmail,
    },
    ...(settings.socials.github
      ? [
          {
            id: "github",
            label: "Open GitHub",
            hint: "Source Code",
            icon: Code2,
            onRun: () => window.open(settings.socials.github, "_blank"),
          },
        ]
      : []),
    ...(settings.socials.linkedin
      ? [
          {
            id: "linkedin",
            label: "Open LinkedIn",
            hint: "Profile",
            icon: ExternalLink,
            onRun: () => window.open(settings.socials.linkedin, "_blank"),
          },
        ]
      : []),
    ...customActions,
  ];

  const filtered = actions.filter(
    (a) =>
      a.label.toLowerCase().includes(query.toLowerCase()) ||
      a.hint.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-24 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-[#0D0F14] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3.5">
              <Search className="h-4 w-4 text-zinc-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to section or open link..."
                className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 outline-none"
              />
              <button
                onClick={onClose}
                aria-label="Close palette"
                className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-500">
                  No matching commands.
                </p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={item.onRun}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-zinc-200 transition hover:bg-zinc-800/70"
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className="h-4 w-4"
                          style={{ color: settings.accentColor }}
                        />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-mono text-xs text-zinc-500">
                        {item.hint}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
