export type ProjectCategory =
  | "AI & Agents"
  | "Full-Stack"
  | "Voice & NLP"
  | "Automation";

export type Hero3DStyle = "neural-core" | "cyber-cube" | "orbital-rings";

export interface PortfolioProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: ProjectCategory;
  techStack: string[];
  liveUrl?: string;
  githubUrl?: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  featured: boolean;
  hidden?: boolean;
  order: number;
  createdAt: string;
}

export interface CapabilityItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
}

export interface CustomSocialLink {
  id: string;
  label: string;
  url: string;
}

export interface SocialLinks {
  github: string;
  linkedin: string;
  huggingface: string;
  twitter: string;
  resumeUrl: string;
  customSocials?: CustomSocialLink[];
}

export interface PortfolioSettings {
  brandName: string;
  logoText: string;
  headline: string;
  subheadline: string;
  heroSubtitle?: string;
  heroTagline: string;
  location: string;
  availabilityText: string;
  isAvailable: boolean;
  aboutBio: string;
  profileImageUrl: string;
  email: string;
  accentColor: string;
  hero3DStyle: Hero3DStyle;
  socials: SocialLinks;
  capabilities: CapabilityItem[];
  skills: string[];
}

export interface PortfolioData {
  settings: PortfolioSettings;
  projects: PortfolioProject[];
  updatedAt: string;
}
