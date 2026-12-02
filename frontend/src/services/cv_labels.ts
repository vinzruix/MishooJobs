export type CVLanguage = "es" | "en";

export interface CVLocaleLabels {
  contact: string;
  contactInfo: string;
  professionalSummary: string;
  professionalProfile: string;
  technicalSkills: string;
  technicalCompetencies: string;
  languages: string;
  workExperience: string;
  professionalExperience: string;
  featuredProjects: string;
  technicalProjects: string;
  projectsSolutions: string;
  education: string;
  certifications: string;
  academicAchievements: string;
  technologiesPrefix: string;
  locationPrefix: string;
  linkLabel: string;
  page2Short: string;
  continuedSuffix: string;
  avatarAlt: string;
  avatarPage2Alt: string;
}

const CV_LABELS: Record<CVLanguage, CVLocaleLabels> = {
  es: {
    contact: "Contacto",
    contactInfo: "INFORMACIÓN DE CONTACTO",
    professionalSummary: "Resumen Profesional",
    professionalProfile: "Perfil Profesional",
    technicalSkills: "Habilidades Técnicas",
    technicalCompetencies: "Competencias Técnicas",
    languages: "Idiomas",
    workExperience: "Experiencia Laboral",
    professionalExperience: "Trayectoria Profesional",
    featuredProjects: "Proyectos Destacados",
    technicalProjects: "Proyectos Técnicos",
    projectsSolutions: "Proyectos & Soluciones Técnicas",
    education: "Educación",
    certifications: "Certificaciones",
    academicAchievements: "Logros Académicos",
    technologiesPrefix: "Tecnologías",
    locationPrefix: "Ubicación",
    linkLabel: "Enlace",
    page2Short: "Pág. 2",
    continuedSuffix: "(cont.)",
    avatarAlt: "Avatar",
    avatarPage2Alt: "Avatar página 2",
  },
  en: {
    contact: "Contact",
    contactInfo: "CONTACT INFORMATION",
    professionalSummary: "Professional Summary",
    professionalProfile: "Professional Profile",
    technicalSkills: "Technical Skills",
    technicalCompetencies: "Technical Competencies",
    languages: "Languages",
    workExperience: "Work Experience",
    professionalExperience: "Professional Experience",
    featuredProjects: "Featured Projects",
    technicalProjects: "Technical Projects",
    projectsSolutions: "Projects & Technical Solutions",
    education: "Education",
    certifications: "Certifications",
    academicAchievements: "Academic Achievements",
    technologiesPrefix: "Technologies",
    locationPrefix: "Location",
    linkLabel: "Link",
    page2Short: "Page 2",
    continuedSuffix: "(cont.)",
    avatarAlt: "Avatar",
    avatarPage2Alt: "Page 2 avatar",
  },
};

const SKILL_CATEGORY_EN_MAP: Record<string, string> = {
  "bases de datos": "Databases",
  "base de datos": "Databases",
  "herramientas & cloud": "Tools & Cloud",
  "herramientas y cloud": "Tools & Cloud",
  "herramientas": "Tools",
  "mensajería y sistemas distribuidos": "Messaging & Distributed",
  "mensajeria y sistemas distribuidos": "Messaging & Distributed",
  "ia y datos": "AI & Data",
  "ia & datos": "AI & Data",
  "devops y cloud": "DevOps & Cloud",
  "devops & cloud": "DevOps & Cloud",
  "habilidades técnicas": "Technical Skills",
  "habilidades tecnicas": "Technical Skills",
  "lenguajes": "Languages",
  "otros": "Other",
};

/**
 * Returns localized section headings and inline labels for the given CV language.
 */
export function getCVLabels(language: CVLanguage = "es"): CVLocaleLabels {
  return CV_LABELS[language] ?? CV_LABELS.es;
}

/**
 * Translates well-known Spanish skill category keys to English when rendering an English CV.
 */
export function localizeSkillCategory(category: string, language: CVLanguage = "es"): string {
  if (language !== "en") return category;
  const normalized = category.trim().toLowerCase();
  return SKILL_CATEGORY_EN_MAP[normalized] ?? category;
}
