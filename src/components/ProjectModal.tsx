"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Code2, X } from "lucide-react";
import { PortfolioProject } from "@/types/portfolio";

interface ProjectModalProps {
  project: PortfolioProject | null;
  accentColor: string;
  onClose: () => void;
}

export default function ProjectModal({
  project,
  accentColor,
  onClose,
}: ProjectModalProps) {
  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#0F1118] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-4 top-4 z-20 rounded-full bg-black/60 p-2 text-zinc-300 backdrop-blur transition hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {project.mediaUrl && (
              <div className="aspect-video w-full overflow-hidden bg-black">
                {project.mediaType === "video" ? (
                  <video
                    src={project.mediaUrl}
                    controls
                    autoPlay
                    className="h-full w-full object-contain"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.mediaUrl}
                    alt={project.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            )}

            <div className="p-6 sm:p-8">
              <span
                className="inline-block rounded-full px-3 py-1 font-mono text-xs font-medium"
                style={{
                  backgroundColor: `${accentColor}22`,
                  color: accentColor,
                }}
              >
                {project.category}
              </span>
              <h2 className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
                {project.title}
              </h2>
              <p className="mt-1 text-sm font-medium text-zinc-400">
                {project.tagline}
              </p>

              <p className="mt-5 leading-relaxed text-zinc-300">
                {project.description}
              </p>

              <div className="mt-6">
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                  Tech Stack
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-1 font-mono text-xs text-zinc-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3 border-t border-zinc-800 pt-5">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                    style={{ backgroundColor: accentColor }}
                  >
                    Launch Live Demo <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
                  >
                    <Code2 className="h-4 w-4" /> View Source Code
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
