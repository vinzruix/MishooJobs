import type { MasterProfileData } from "../types/master_profile";
import { exportMasterProfileYAML } from "./master_profile_service";

export interface ProfileTemplateFieldSpec {
  key: string;
  label: string;
  required: boolean;
  guidance: string;
  example: string;
}

export interface ProfileTemplateSectionSpec {
  id: keyof MasterProfileData;
  title: string;
  required: boolean;
  summary: string;
  tip?: string;
  fields: ProfileTemplateFieldSpec[];
  yamlSnippet: string;
}

export const PROFILE_TEMPLATE_SECTIONS: ProfileTemplateSectionSpec[] = [
  {
    id: "personal_info",
    title: "1. Información Personal",
    required: true,
    summary:
      "Datos de contacto y enlaces profesionales para el encabezado de tu CV. La clave personal_info.full_name es obligatoria para validar tu perfil.",
    tip: "Usa un correo profesional, teléfono en formato mexicano (+52) y enlaces reales a GitHub o LinkedIn si cuentas con ellos.",
    fields: [
      {
        key: "full_name",
        label: "Nombre completo",
        required: true,
        guidance: "Tu nombre y apellidos tal como aparecerán en el encabezado del CV.",
        example: '"Sofía Ramírez Hernández"',
      },
      {
        key: "headline",
        label: "Titular profesional",
        required: true,
        guidance: "Rol objetivo o especialidad actual (ideal para vacantes de becario o junior).",
        example: '"Desarrolladora Backend Junior | Estudiante de Ing. en Computación"',
      },
      {
        key: "email",
        label: "Correo electrónico",
        required: true,
        guidance: "Correo de contacto profesional que revises con frecuencia.",
        example: '"sofia.ramirez@ingenieria.unam.mx"',
      },
      {
        key: "phone",
        label: "Teléfono",
        required: true,
        guidance: "Número celular en México con lada internacional +52.",
        example: '"+52 55 4321 8765"',
      },
      {
        key: "location",
        label: "Ubicación",
        required: true,
        guidance: "Ciudad y estado/país (indica si buscas remoto o presencial).",
        example: '"Ciudad de México, México"',
      },
      {
        key: "website",
        label: "Portafolio / Web",
        required: false,
        guidance: "URL a tu sitio personal o portafolio (déjalo vacío o omítelo si no tienes).",
        example: '"https://sofiaramirez.dev"',
      },
      {
        key: "github",
        label: "GitHub",
        required: false,
        guidance: "Perfil con repositorios públicos o proyectos escolares.",
        example: '"https://github.com/sramirez-dev"',
      },
      {
        key: "linkedin",
        label: "LinkedIn",
        required: false,
        guidance: "URL pública de tu perfil en LinkedIn.",
        example: '"https://linkedin.com/in/sramirez-dev"',
      },
      {
        key: "photo",
        label: "Mostrar foto",
        required: false,
        guidance: "true para incluir la foto subida en el editor; false para omitirla.",
        example: "false",
      },
    ],
    yamlSnippet: `personal_info:
  full_name: "Sofía Ramírez Hernández"
  headline: "Desarrolladora Backend Junior | Estudiante de Ing. en Computación"
  email: "sofia.ramirez@ingenieria.unam.mx"
  phone: "+52 55 4321 8765"
  location: "Ciudad de México, México"
  github: "https://github.com/sramirez-dev"
  linkedin: "https://linkedin.com/in/sramirez-dev"
  photo: false`,
  },
  {
    id: "about_me",
    title: "2. Resumen Profesional",
    required: true,
    summary:
      "Párrafo breve (2 a 4 líneas) que la IA adapta según la vacante objetivo para resaltar tu enfoque técnico y metas profesionales.",
    tip: "Menciona tu semestre o carrera, tus tecnologías principales y el tipo de problema que disfrutas resolver.",
    fields: [
      {
        key: "about_me",
        label: "Resumen / Perfil",
        required: true,
        guidance: "Texto multilínea usando '>' en YAML para unir líneas limpiamente.",
        example:
          "Estudiante de últimos semestres enfocada en APIs REST con Python y FastAPI...",
      },
    ],
    yamlSnippet: `about_me: >
  Estudiante de 8vo semestre de Ingeniería en Computación con experiencia en prácticas
  desarrollando APIs REST con Python, FastAPI y PostgreSQL. Busco mi primer empleo o
  posición como becaria para aportar código limpio y automatización de pruebas.`,
  },
  {
    id: "tech",
    title: "3. Habilidades Técnicas Categorizadas",
    required: true,
    summary:
      "Inventario agrupado por especialidad. La IA selecciona y prioriza las tecnologías relevantes para cada vacante y calcula tu Match Score.",
    tip: "Regla de completitud: debes registrar al menos 2 habilidades técnicas en total entre todas las categorías (puedes dejar categorías vacías con []).",
    fields: [
      {
        key: "backend",
        label: "Backend",
        required: false,
        guidance: "Lenguajes y frameworks del lado del servidor.",
        example: '["Python", "FastAPI", "Node.js"]',
      },
      {
        key: "frontend",
        label: "Frontend",
        required: false,
        guidance: "Librerías UI, CSS y frameworks web.",
        example: '["React", "TypeScript", "Tailwind CSS"]',
      },
      {
        key: "databases",
        label: "Bases de Datos",
        required: false,
        guidance: "Motores SQL, NoSQL y ORMs.",
        example: '["PostgreSQL", "SQLAlchemy", "Redis"]',
      },
      {
        key: "messaging_distributed",
        label: "Mensajería / Colas",
        required: false,
        guidance: "Colas de tareas o sistemas distribuidos (usa [] si no aplica).",
        example: "[]",
      },
      {
        key: "ai_data",
        label: "IA y Datos",
        required: false,
        guidance: "Librerías de análisis de datos o machine learning.",
        example: '["Pandas", "SQL"]',
      },
      {
        key: "devops_cloud",
        label: "DevOps y Nube",
        required: false,
        guidance: "Control de versiones, contenedores y despliegue.",
        example: '["Git", "Docker", "GitHub Actions"]',
      },
      {
        key: "tools",
        label: "Herramientas",
        required: false,
        guidance: "Pruebas, sistemas operativos y utilidades.",
        example: '["Linux", "Pytest", "Postman"]',
      },
    ],
    yamlSnippet: `tech:
  backend:
    - "Python"
    - "FastAPI"
  frontend:
    - "React"
    - "TypeScript"
  databases:
    - "PostgreSQL"
  messaging_distributed: []
  ai_data: []
  devops_cloud:
    - "Git"
    - "Docker"
  tools:
    - "Pytest"
    - "Linux"`,
  },
  {
    id: "languages",
    title: "4. Idiomas",
    required: false,
    summary:
      "Idiomas que dominas y su nivel real (ej. MCER B1/B2/C1 o Nativo). Muy valorado en vacantes remotas o empresas multinacionales en México.",
    fields: [
      {
        key: "language",
        label: "Idioma",
        required: true,
        guidance: "Nombre del idioma en español.",
        example: '"Inglés"',
      },
      {
        key: "level",
        label: "Nivel",
        required: true,
        guidance: "Nivel claro (Nativo, B2 - Intermedio Avanzado, Técnico lectura).",
        example: '"B2 - Intermedio Avanzado"',
      },
    ],
    yamlSnippet: `languages:
  - language: "Español"
    level: "Nativo"
  - language: "Inglés"
    level: "B2 - Intermedio Avanzado"`,
  },
  {
    id: "experience",
    title: "5. Experiencia Laboral y Prácticas",
    required: false,
    summary:
      "Empleos formales, becas, prácticas profesionales, residencias o servicio social técnico. Si aún no tienes experiencia formal, deja [] y documenta proyectos.",
    tip: "Fórmula STAR recomendada en highlights: Verbo de acción + Qué tecnología usaste + Resultado o métrica medible (ej. 'Reduje tiempos de consulta en 30%'). Se requiere al menos 1 entrada en experience o projects para generar CVs.",
    fields: [
      {
        key: "company",
        label: "Empresa u organización",
        required: true,
        guidance: "Nombre de la empresa, laboratorio o institución.",
        example: '"FinTech Soluciones MX"',
      },
      {
        key: "role",
        label: "Puesto o rol",
        required: true,
        guidance: "Título real (ej. Becario de Desarrollo, Practicante QA).",
        example: '"Becario de Desarrollo Backend"',
      },
      {
        key: "location",
        label: "Ubicación / Modalidad",
        required: false,
        guidance: "Ciudad y modalidad del puesto.",
        example: '"Ciudad de México (Híbrido)"',
      },
      {
        key: "start_date",
        label: "Fecha de inicio",
        required: true,
        guidance: "Mes y año abreviado en español.",
        example: '"Ene 2024"',
      },
      {
        key: "end_date",
        label: "Fecha de fin",
        required: true,
        guidance: 'Mes y año o "Presente" si sigues ahí.',
        example: '"Presente"',
      },
      {
        key: "current",
        label: "Trabajo actual",
        required: false,
        guidance: "true si es tu empleo vigente, false si ya concluyó.",
        example: "true",
      },
      {
        key: "highlights",
        label: "Logros (formato STAR)",
        required: true,
        guidance: "Lista de 2 a 4 viñetas enfocadas en impacto y métricas reales.",
        example:
          '"Implementé 5 endpoints REST con FastAPI y Pydantic, reduciendo errores de validación en 40%."',
      },
    ],
    yamlSnippet: `experience:
  - company: "FinTech Soluciones MX"
    role: "Becario de Desarrollo Backend"
    location: "Ciudad de México (Híbrido)"
    start_date: "Ene 2024"
    end_date: "Presente"
    current: true
    highlights:
      - "Desarrollé 5 endpoints REST con FastAPI y PostgreSQL, reduciendo tiempos de respuesta en 25%."
      - "Automatizé pruebas unitarias con Pytest alcanzando 85% de cobertura en módulo de pagos."`,
  },
  {
    id: "projects",
    title: "6. Proyectos Técnicos",
    required: false,
    summary:
      "Proyectos personales, escolares, de titulación o hackathons. Para candidatos de Primer Empleo o Becario, los proyectos respaldan tus habilidades prácticas.",
    tip: "Incluye enlace a GitHub o demo en vivo y usa viñetas STAR para explicar qué construiste y qué impacto técnico lograste.",
    fields: [
      {
        key: "name",
        label: "Nombre del proyecto",
        required: true,
        guidance: "Título claro y profesional del proyecto.",
        example: '"Sistema de Inventario Escolar API"',
      },
      {
        key: "description",
        label: "Descripción corta",
        required: true,
        guidance: "Resumen de 1 línea explicando el objetivo del proyecto.",
        example: '"API REST y panel web para control de préstamos en laboratorio universitario."',
      },
      {
        key: "technologies",
        label: "Tecnologías usadas",
        required: true,
        guidance: "Lista de herramientas aplicadas en este proyecto.",
        example: '["Python", "FastAPI", "React", "PostgreSQL"]',
      },
      {
        key: "link",
        label: "Enlace / Repositorio",
        required: false,
        guidance: "URL pública a GitHub o demo desplegada.",
        example: '"https://github.com/sramirez-dev/inventario-api"',
      },
      {
        key: "highlights",
        label: "Logros técnicos (STAR)",
        required: true,
        guidance: "Viñetas de lo que diseñaste, optimizaste o resolviste.",
        example:
          '"Modelé base relacional en PostgreSQL y reduje tiempos de registro manual de 5 min a 20 seg."',
      },
    ],
    yamlSnippet: `projects:
  - name: "Sistema de Inventario Escolar API"
    description: "API REST para control de préstamos de equipo en laboratorio universitario."
    technologies:
      - "Python"
      - "FastAPI"
      - "PostgreSQL"
    link: "https://github.com/sramirez-dev/inventario-api"
    highlights:
      - "Diseñé esquema relacional y endpoints CRUD con validación Pydantic v2 y pruebas en Pytest."`,
  },
  {
    id: "education",
    title: "7. Educación Académica",
    required: true,
    summary:
      "Carrera universitaria, ingeniería, TSU, preparatoria técnica o bootcamp relevante. Indica si aún estás cursando.",
    fields: [
      {
        key: "institution",
        label: "Institución",
        required: true,
        guidance: "Universidad, instituto tecnológico o escuela.",
        example: '"Universidad Nacional Autónoma de México (UNAM)"',
      },
      {
        key: "degree",
        label: "Grado / Título",
        required: true,
        guidance: "Nombre de la licenciatura, ingeniería o TSU.",
        example: '"Ingeniería en Computación"',
      },
      {
        key: "field",
        label: "Área de estudio",
        required: true,
        guidance: "Especialidad o campo principal.",
        example: '"Ciencias de la Computación"',
      },
      {
        key: "start_date",
        label: "Inicio",
        required: true,
        guidance: "Mes y año de ingreso.",
        example: '"Ago 2021"',
      },
      {
        key: "end_date",
        label: "Fin o estimado",
        required: true,
        guidance: "Mes y año de egreso (real o esperado).",
        example: '"Jun 2025"',
      },
      {
        key: "gpa",
        label: "Promedio",
        required: false,
        guidance: "Inclúyelo si fortalece tu perfil (ej. >= 8.5 / 10.0).",
        example: '"9.1 / 10.0"',
      },
      {
        key: "current",
        label: "En curso",
        required: false,
        guidance: "true si sigues estudiando, false si ya egresaste.",
        example: "true",
      },
    ],
    yamlSnippet: `education:
  - institution: "Universidad Nacional Autónoma de México (UNAM)"
    degree: "Ingeniería en Computación"
    field: "Ciencias de la Computación"
    start_date: "Ago 2021"
    end_date: "Jun 2025"
    gpa: "9.1 / 10.0"
    current: true`,
  },
  {
    id: "certificates",
    title: "8. Certificaciones y Cursos",
    required: false,
    summary:
      "Certificados técnicos verificables (AWS, Google, Azure, Oracle, cursos especializados). Si aún no tienes, conserva la clave como [].",
    fields: [
      {
        key: "name",
        label: "Nombre del certificado",
        required: true,
        guidance: "Nombre oficial de la certificación.",
        example: '"AWS Certified Cloud Practitioner"',
      },
      {
        key: "issuer",
        label: "Emisor",
        required: true,
        guidance: "Organización o plataforma emisora.",
        example: '"Amazon Web Services"',
      },
      {
        key: "issue_date",
        label: "Fecha de emisión",
        required: true,
        guidance: "Mes y año en que se obtuvo.",
        example: '"Mar 2024"',
      },
      {
        key: "expiry_date",
        label: "Vigencia",
        required: false,
        guidance: "Opcional si no expira.",
        example: '"Mar 2027"',
      },
      {
        key: "credential_id",
        label: "ID de credencial",
        required: false,
        guidance: "Folio o código verificable.",
        example: '"AWS-CCP-123456"',
      },
      {
        key: "url",
        label: "URL de verificación",
        required: false,
        guidance: "Enlace público al badge o certificado.",
        example: '"https://aws.amazon.com/verification"',
      },
    ],
    yamlSnippet: `certificates:
  - name: "AWS Certified Cloud Practitioner"
    issuer: "Amazon Web Services"
    issue_date: "Mar 2024"
    credential_id: "AWS-CCP-123456"`,
  },
  {
    id: "logros_academicos",
    title: "9. Logros Académicos y Reconocimientos",
    required: false,
    summary:
      "Hackathons, concursos de programación, becas de excelencia o ayudantías académicas. Si no aplica por ahora, conserva la clave como [].",
    fields: [
      {
        key: "title",
        label: "Título del logro",
        required: true,
        guidance: "Premio, reconocimiento o posición obtenida.",
        example: '"Finalista Hackathon HackMTY 2024"',
      },
      {
        key: "organization",
        label: "Organización",
        required: true,
        guidance: "Institución o sede organizadora.",
        example: '"Tecnológico de Monterrey"',
      },
      {
        key: "date",
        label: "Fecha",
        required: true,
        guidance: "Mes y año del evento.",
        example: '"Oct 2024"',
      },
      {
        key: "description",
        label: "Descripción",
        required: true,
        guidance: "Breve explicación de lo que lograste en el evento.",
        example: '"Desarrollé API de pagos estudiantiles en 36 horas junto a un equipo de 4 personas."',
      },
    ],
    yamlSnippet: `logros_academicos:
  - title: "Finalista Hackathon HackMTY 2024"
    organization: "Tecnológico de Monterrey"
    date: "Oct 2024"
    description: "Prototipo de pagos estudiantiles desarrollado en 36 horas con FastAPI y React."`,
  },
];

export const ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML = `# ==============================================================================
# MISHOOJOBS - PLANTILLA DE PERFIL MAESTRO (ESTRUCTURA CANÓNICA PARA CVs CON IA)
# ==============================================================================
# INSTRUCCIONES RÁPIDAS:
# 1. Reemplaza los ejemplos con tu información real (la IA nunca inventará datos).
# 2. Conserva las 9 claves principales en el archivo. Si una lista opcional está
#    vacía (ej. experience, certificates, logros_academicos), déjala como [].
# 3. Para generar CVs con IA necesitas: personal_info.full_name, al menos 2 skills
#    en 'tech' y al menos 1 entrada en 'experience' o 'projects'.
# ==============================================================================

# 1. INFORMACIÓN PERSONAL (Obligatoria: full_name es indispensable)
personal_info:
  full_name: "Sofía Ramírez Hernández"          # Obligatorio: Tu nombre completo
  headline: "Desarrolladora Backend Junior | Estudiante de Ing. en Computación" # Tu rol objetivo
  email: "sofia.ramirez@ingenieria.unam.mx"     # Correo profesional
  phone: "+52 55 4321 8765"                     # Teléfono con lada (+52 en México)
  location: "Ciudad de México, México"          # Ciudad y estado
  website: "https://sofiaramirez.dev"           # Opcional: borra esta línea si no tienes
  github: "https://github.com/sramirez-dev"     # Opcional: recomendado para roles tech
  linkedin: "https://linkedin.com/in/sramirez-dev" # Opcional: enlace a tu LinkedIn
  photo: false                                  # true si subiste foto en el editor, false si no

# 2. RESUMEN PROFESIONAL (Obligatoria: 2 a 4 líneas describiendo tu enfoque)
about_me: >
  Estudiante de 8vo semestre de Ingeniería en Computación enfocada en el desarrollo de APIs REST
  con Python, FastAPI y PostgreSQL. Experiencia en prácticas profesionales construyendo servicios
  escalables y pruebas automatizadas.

# 3. HABILIDADES TÉCNICAS (Obligatoria: mínimo 2 tecnologías en total; usa [] si una categoría no aplica)
tech:
  backend:
    - "Python"
    - "FastAPI"
  frontend:
    - "React"
    - "TypeScript"
  databases:
    - "PostgreSQL"
    - "SQLAlchemy"
  messaging_distributed: []
  ai_data:
    - "Pandas"
  devops_cloud:
    - "Git"
    - "Docker"
  tools:
    - "Pytest"
    - "Linux"

# 4. IDIOMAS (Opcional: usa [] si prefieres omitir, aunque el inglés siempre suma)
languages:
  - language: "Español"
    level: "Nativo"
  - language: "Inglés"
    level: "B2 - Intermedio Avanzado"

# 5. EXPERIENCIA LABORAL / PRÁCTICAS / BECARIO (Usa [] si solo tienes proyectos escolares)
# Tip STAR: Acción + Tecnología + Resultado medible
experience:
  - company: "FinTech Soluciones MX"
    role: "Becario de Desarrollo Backend"
    location: "Ciudad de México (Híbrido)"
    start_date: "Ene 2024"
    end_date: "Presente"
    current: true
    highlights:
      - "Diseñé e implementé 5 endpoints REST con FastAPI y Pydantic, reduciendo tiempos de respuesta en 25%."
      - "Automaticé pruebas de integración con Pytest logrando 85% de cobertura en flujos de facturación."

# 6. PROYECTOS TÉCNICOS (Recomendado para Primer Empleo / Becario; usa [] si ya tienes experiencia)
projects:
  - name: "Sistema de Inventario Escolar API"
    description: "API REST y panel web para gestionar préstamos de equipo en laboratorio universitario."
    technologies:
      - "Python"
      - "FastAPI"
      - "PostgreSQL"
      - "React"
    link: "https://github.com/sramirez-dev/inventario-api"
    highlights:
      - "Modelé la base relacional en PostgreSQL y reduje tiempos de registro manual de 5 minutos a 20 segundos."

# 7. EDUCACIÓN (Obligatoria)
education:
  - institution: "Universidad Nacional Autónoma de México (UNAM)"
    degree: "Ingeniería en Computación"
    field: "Ciencias de la Computación"
    start_date: "Ago 2021"
    end_date: "Jun 2025"
    gpa: "9.1 / 10.0"                           # Opcional
    current: true

# 8. CERTIFICACIONES (Opcional: conserva certificates: [] si no tienes por ahora)
certificates:
  - name: "AWS Certified Cloud Practitioner"
    issuer: "Amazon Web Services"
    issue_date: "Mar 2024"
    expiry_date: "Mar 2027"                     # Opcional
    credential_id: "AWS-CCP-123456"             # Opcional
    url: "https://aws.amazon.com/verification"  # Opcional

# 9. LOGROS ACADÉMICOS Y HACKATHONS (Opcional: conserva logros_academicos: [] si no aplica)
logros_academicos:
  - title: "Finalista Hackathon HackMTY 2024"
    organization: "Tecnológico de Monterrey"
    date: "Oct 2024"
    description: "Desarrollo de prototipo de microcréditos estudiantiles en 36 horas con FastAPI y React."
`;

export async function copyProfileTemplateToClipboard(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML);
    return true;
  } catch {
    return false;
  }
}

export function downloadProfileTemplateYAML(
  filename: string = "plantilla_perfil_maestro.yaml"
): void {
  exportMasterProfileYAML(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML, filename);
}
