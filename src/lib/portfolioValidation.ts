import { PortfolioData } from "@/types/portfolio";

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function strings(value: Record<string, unknown>, fields: string[]) {
  return fields.every((field) => typeof value[field] === "string");
}

function stringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function link(value: unknown, allowMail = false) {
  if (value === "" || value === undefined || value === null) return true;
  if (typeof value !== "string" || /[\x00-\x20\\]/.test(value.trim())) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (value.startsWith("#")) return true;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) || (allowMail && url.protocol === "mailto:");
  } catch {
    return false;
  }
}

export function isPortfolioData(value: unknown): value is PortfolioData {
  if (!record(value) || typeof value.updatedAt !== "string" ||
      !Number.isFinite(Date.parse(value.updatedAt))) return false;

  const s = value.settings;
  if (!record(s) || !strings(s, [
    "brandName", "logoText", "headline", "subheadline", "heroTagline",
    "location", "availabilityText", "aboutBio", "profileImageUrl", "email",
    "accentColor", "hero3DStyle",
  ]) || typeof s.isAvailable !== "boolean" || !link(s.profileImageUrl) ||
      (s.heroSubtitle != null && typeof s.heroSubtitle !== "string") ||
      !stringList(s.skills) || !Array.isArray(s.capabilities) ||
      !s.capabilities.every((item) => record(item) &&
        strings(item, ["id", "title", "description"]) && stringList(item.tags))) return false;

  const socials = s.socials;
  const socialFields = ["github", "linkedin", "huggingface", "twitter", "resumeUrl"];
  if (!record(socials) || !strings(socials, socialFields) ||
      !socialFields.every((field) => link(socials[field])) ||
      (socials.customSocials != null && (!Array.isArray(socials.customSocials) ||
        !socials.customSocials.every((item) => record(item) &&
          strings(item, ["id", "label", "url"]) && link(item.url, true))))) return false;

  return Array.isArray(value.projects) && value.projects.every((p) =>
    record(p) && strings(p, ["id", "title", "tagline", "description", "category", "createdAt"]) &&
    stringList(p.techStack) && typeof p.featured === "boolean" &&
    (p.order == null || Number.isFinite(p.order)) &&
    (p.hidden == null || typeof p.hidden === "boolean") &&
    (p.mediaType == null || p.mediaType === "image" || p.mediaType === "video") &&
    [p.liveUrl, p.githubUrl, p.mediaUrl].every((url) => link(url)));
}
