"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Code2, Play } from "lucide-react";
import { PortfolioProject } from "@/types/portfolio";

interface ProjectCardProps {
  project: PortfolioProject;
  index: number;
  accentColor: string;
  onSelect: (project: PortfolioProject) => void;
}

export default function ProjectCard({
  project,
  index,
  accentColor,
  onSelect,
}: ProjectCardProps) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -y * 5,
      rotateY: x * 5,
    });
  };

  const resetTilt = () => setTilt({ rotateX: 0, rotateY: 0 });
  const indexLabel = String(index + 1).padStart(2, "0");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.3 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
        transition: "transform 160ms ease-out",
      }}
      onClick={() => onSelect(project)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-[#0C0D12] transition-colors duration-200 hover:border-zinc-700"
    >
      {/* Media preview if uploaded, otherwise clean editorial architectural card */}
      {project.mediaUrl ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950">
          {project.mediaType === "video" ? (
            <>
              <video
                src={project.mediaUrl}
                muted
                loop
                playsInline
                autoPlay
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              <span className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 font-mono text-[11px] text-zinc-200 backdrop-blur">
                <Play className="h-3 w-3" style={{ color: accentColor }} />
                Demo
              </span>
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.mediaUrl}
              alt={project.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-zinc-800/70 bg-[#0A0B0F] px-5 py-3.5">
          <span className="font-mono text-xs text-zinc-500">{indexLabel}</span>
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            {project.category}
          </span>
        </div>
      )}

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-zinc-100 transition group-hover:text-white">
              {project.title}
            </h3>
            <ArrowUpRight
              className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              style={{ color: accentColor }}
            />
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400">
            {project.tagline || project.description}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/70 pt-4">
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="rounded border border-zinc-800 bg-zinc-900/70 px-2 py-0.5 font-mono text-[11px] text-zinc-300"
              >
                {tech}
              </span>
            ))}
          </div>

          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${project.title} source on GitHub`}
                className="cursor-pointer rounded-lg border border-zinc-800 p-1.5 text-zinc-400 transition hover:border-zinc-600 hover:text-white"
              >
                <Code2 className="h-3.5 w-3.5" />
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-950 transition hover:opacity-90"
                style={{ backgroundColor: accentColor }}
              >
                Live <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
