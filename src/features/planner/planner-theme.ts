import type { PlannerSystem, PlannerTheme } from "./planner-spec";

export interface PlannerPalette {
  page: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
}

export const PLANNER_PALETTES: Record<PlannerTheme, PlannerPalette> = {
  minimal: {
    page: "#FAFAF8",
    surface: "#FFFFFF",
    ink: "#17202A",
    muted: "#667085",
    line: "#D9DEE5",
    accent: "#335CFF",
    accentSoft: "#E8EDFF",
    accentInk: "#1737AE",
  },
  botanical: {
    page: "#FBF8F0",
    surface: "#FFFDF8",
    ink: "#24362B",
    muted: "#65736A",
    line: "#CBD4CC",
    accent: "#3D7651",
    accentSoft: "#DDEBDD",
    accentInk: "#24492F",
  },
  terracotta: {
    page: "#FFF9F4",
    surface: "#FFFFFF",
    ink: "#382820",
    muted: "#7D6B61",
    line: "#E7D4C9",
    accent: "#C76542",
    accentSoft: "#F6DED1",
    accentInk: "#7D351F",
  },
  midnight: {
    page: "#172032",
    surface: "#202C43",
    ink: "#F6F7FB",
    muted: "#BCC6D9",
    line: "#43516B",
    accent: "#7DD3FC",
    accentSoft: "#263B55",
    accentInk: "#E7F7FF",
  },
};

export interface PlannerLabels {
  year: string;
  months: string;
  priorities: string;
  notes: string;
  focus: string;
  schedule: string;
  tasks: string;
  habits: string;
  reflection: string;
  goals: string;
  ideas: string;
  projects: string;
  content: string;
  wellbeing: string;
  study: string;
  addCalendar: string;
  week: string;
}

const EN: PlannerLabels = {
  year: "Year at a glance",
  months: "Months",
  priorities: "Top priorities",
  notes: "Notes",
  focus: "Focus",
  schedule: "Schedule",
  tasks: "Tasks",
  habits: "Habits",
  reflection: "Reflection",
  goals: "Goals",
  ideas: "Ideas",
  projects: "Projects",
  content: "Content plan",
  wellbeing: "Wellbeing",
  study: "Study plan",
  addCalendar: "Add to Google Calendar",
  week: "Week",
};

const LABELS: Record<string, Partial<PlannerLabels>> = {
  it: { year: "L’anno in sintesi", months: "Mesi", priorities: "Priorità", notes: "Note", focus: "Focus", schedule: "Agenda", tasks: "Attività", habits: "Abitudini", reflection: "Riflessione", goals: "Obiettivi", ideas: "Idee", projects: "Progetti", content: "Piano contenuti", wellbeing: "Benessere", study: "Piano di studio", addCalendar: "Aggiungi a Google Calendar", week: "Settimana" },
  es: { year: "El año de un vistazo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Enfoque", schedule: "Agenda", tasks: "Tareas", habits: "Hábitos", reflection: "Reflexión", goals: "Objetivos", ideas: "Ideas", projects: "Proyectos", content: "Plan de contenidos", wellbeing: "Bienestar", study: "Plan de estudio", addCalendar: "Añadir a Google Calendar", week: "Semana" },
  fr: { year: "L’année en un coup d’œil", months: "Mois", priorities: "Priorités", notes: "Notes", focus: "Focus", schedule: "Agenda", tasks: "Tâches", habits: "Habitudes", reflection: "Réflexion", goals: "Objectifs", ideas: "Idées", projects: "Projets", content: "Plan de contenu", wellbeing: "Bien-être", study: "Plan d’étude", addCalendar: "Ajouter à Google Agenda", week: "Semaine" },
  de: { year: "Das Jahr im Überblick", months: "Monate", priorities: "Prioritäten", notes: "Notizen", focus: "Fokus", schedule: "Zeitplan", tasks: "Aufgaben", habits: "Gewohnheiten", reflection: "Reflexion", goals: "Ziele", ideas: "Ideen", projects: "Projekte", content: "Inhaltsplan", wellbeing: "Wohlbefinden", study: "Lernplan", addCalendar: "Zu Google Kalender hinzufügen", week: "Woche" },
  pt: { year: "O ano em resumo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Foco", schedule: "Agenda", tasks: "Tarefas", habits: "Hábitos", reflection: "Reflexão", goals: "Objetivos", ideas: "Ideias", projects: "Projetos", content: "Plano de conteúdo", wellbeing: "Bem-estar", study: "Plano de estudo", addCalendar: "Adicionar ao Google Agenda", week: "Semana" },
  nl: { year: "Het jaar in één oogopslag", months: "Maanden", priorities: "Prioriteiten", notes: "Notities", focus: "Focus", schedule: "Planning", tasks: "Taken", habits: "Gewoonten", reflection: "Reflectie", goals: "Doelen", ideas: "Ideeën", projects: "Projecten", content: "Contentplan", wellbeing: "Welzijn", study: "Studieplan", addCalendar: "Toevoegen aan Google Agenda", week: "Week" },
  pl: { year: "Rok w skrócie", months: "Miesiące", priorities: "Priorytety", notes: "Notatki", focus: "Skupienie", schedule: "Plan", tasks: "Zadania", habits: "Nawyki", reflection: "Refleksja", goals: "Cele", ideas: "Pomysły", projects: "Projekty", content: "Plan treści", wellbeing: "Dobrostan", study: "Plan nauki", addCalendar: "Dodaj do Kalendarza Google", week: "Tydzień" },
};

export const getPlannerLabels = (locale: string): PlannerLabels => ({
  ...EN,
  ...(LABELS[locale.toLowerCase().slice(0, 2)] ?? {}),
});

export const systemModuleTitle = (system: PlannerSystem, labels: PlannerLabels) => ({
  focus: labels.goals,
  wellness: labels.wellbeing,
  academic: labels.study,
  creator: labels.content,
})[system];
