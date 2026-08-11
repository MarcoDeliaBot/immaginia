import type { PlannerSystem } from "./planner-spec";

export { PLANNER_PALETTES, type PlannerPalette } from "./planner-style";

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
  openPlanner: string;
}

const EN: PlannerLabels = {
  year: "Year at a glance", months: "Months", priorities: "Top priorities", notes: "Notes",
  focus: "Focus", schedule: "Schedule", tasks: "Tasks", habits: "Habits", reflection: "Reflection",
  goals: "Goals", ideas: "Ideas", projects: "Projects", content: "Content plan", wellbeing: "Wellbeing",
  study: "Study plan", addCalendar: "Add to Google Calendar", week: "Week", openPlanner: "Open planner",
};

const LABELS: Record<string, Partial<PlannerLabels>> = {
  it: { year: "L’anno in sintesi", months: "Mesi", priorities: "Priorità", notes: "Note", focus: "Focus", schedule: "Agenda", tasks: "Attività", habits: "Abitudini", reflection: "Riflessione", goals: "Obiettivi", ideas: "Idee", projects: "Progetti", content: "Piano contenuti", wellbeing: "Benessere", study: "Piano di studio", addCalendar: "Aggiungi a Google Calendar", week: "Settimana", openPlanner: "Apri il planner" },
  es: { year: "El año de un vistazo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Enfoque", schedule: "Agenda", tasks: "Tareas", habits: "Hábitos", reflection: "Reflexión", goals: "Objetivos", ideas: "Ideas", projects: "Proyectos", content: "Plan de contenidos", wellbeing: "Bienestar", study: "Plan de estudio", addCalendar: "Añadir a Google Calendar", week: "Semana", openPlanner: "Abrir planner" },
  fr: { year: "L’année en un coup d’œil", months: "Mois", priorities: "Priorités", notes: "Notes", focus: "Focus", schedule: "Agenda", tasks: "Tâches", habits: "Habitudes", reflection: "Réflexion", goals: "Objectifs", ideas: "Idées", projects: "Projets", content: "Plan de contenu", wellbeing: "Bien-être", study: "Plan d’étude", addCalendar: "Ajouter à Google Agenda", week: "Semaine", openPlanner: "Ouvrir le planner" },
  de: { year: "Das Jahr im Überblick", months: "Monate", priorities: "Prioritäten", notes: "Notizen", focus: "Fokus", schedule: "Zeitplan", tasks: "Aufgaben", habits: "Gewohnheiten", reflection: "Reflexion", goals: "Ziele", ideas: "Ideen", projects: "Projekte", content: "Inhaltsplan", wellbeing: "Wohlbefinden", study: "Lernplan", addCalendar: "Zu Google Kalender hinzufügen", week: "Woche", openPlanner: "Planner öffnen" },
  pt: { year: "O ano em resumo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Foco", schedule: "Agenda", tasks: "Tarefas", habits: "Hábitos", reflection: "Reflexão", goals: "Objetivos", ideas: "Ideias", projects: "Projetos", content: "Plano de conteúdo", wellbeing: "Bem-estar", study: "Plano de estudo", addCalendar: "Adicionar ao Google Agenda", week: "Semana", openPlanner: "Abrir planner" },
  nl: { year: "Het jaar in één oogopslag", months: "Maanden", priorities: "Prioriteiten", notes: "Notities", focus: "Focus", schedule: "Planning", tasks: "Taken", habits: "Gewoonten", reflection: "Reflectie", goals: "Doelen", ideas: "Ideeën", projects: "Projecten", content: "Contentplan", wellbeing: "Welzijn", study: "Studieplan", addCalendar: "Toevoegen aan Google Agenda", week: "Week", openPlanner: "Planner openen" },
  pl: { year: "Rok w skrócie", months: "Miesiące", priorities: "Priorytety", notes: "Notatki", focus: "Skupienie", schedule: "Plan", tasks: "Zadania", habits: "Nawyki", reflection: "Refleksja", goals: "Cele", ideas: "Pomysły", projects: "Projekty", content: "Plan treści", wellbeing: "Dobrostan", study: "Plan nauki", addCalendar: "Dodaj do Kalendarza Google", week: "Tydzień", openPlanner: "Otwórz planner" },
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
