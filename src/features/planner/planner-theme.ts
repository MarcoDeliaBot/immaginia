import type { PlannerModuleKind } from "./planner-composition";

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
  finance: string;
  meals: string;
  mood: string;
  routine: string;
}

const EN: PlannerLabels = {
  year: "Year at a glance", months: "Months", priorities: "Top priorities", notes: "Notes",
  focus: "Focus", schedule: "Schedule", tasks: "Tasks", habits: "Habits", reflection: "Reflection",
  goals: "Goals", ideas: "Ideas", projects: "Projects", content: "Content plan", wellbeing: "Wellbeing",
  study: "Study plan", addCalendar: "Add to Google Calendar", week: "Week", openPlanner: "Open planner",
  finance: "Finance", meals: "Meals", mood: "Mood", routine: "Routine",
};

const LABELS: Record<string, Partial<PlannerLabels>> = {
  it: { year: "L’anno in sintesi", months: "Mesi", priorities: "Priorità", notes: "Note", focus: "Focus", schedule: "Agenda", tasks: "Attività", habits: "Abitudini", reflection: "Riflessione", goals: "Obiettivi", ideas: "Idee", projects: "Progetti", content: "Piano contenuti", wellbeing: "Benessere", study: "Piano di studio", addCalendar: "Aggiungi a Google Calendar", week: "Settimana", openPlanner: "Apri il planner" },
  es: { year: "El año de un vistazo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Enfoque", schedule: "Agenda", tasks: "Tareas", habits: "Hábitos", reflection: "Reflexión", goals: "Objetivos", ideas: "Ideas", projects: "Proyectos", content: "Plan de contenidos", wellbeing: "Bienestar", study: "Plan de estudio", addCalendar: "Añadir a Google Calendar", week: "Semana", openPlanner: "Abrir planner" },
  fr: { year: "L’année en un coup d’œil", months: "Mois", priorities: "Priorités", notes: "Notes", focus: "Focus", schedule: "Agenda", tasks: "Tâches", habits: "Habitudes", reflection: "Réflexion", goals: "Objectifs", ideas: "Idées", projects: "Projets", content: "Plan de contenu", wellbeing: "Bien-être", study: "Plan d’étude", addCalendar: "Ajouter à Google Agenda", week: "Semaine", openPlanner: "Ouvrir le planner" },
  de: { year: "Das Jahr im Überblick", months: "Monate", priorities: "Prioritäten", notes: "Notizen", focus: "Fokus", schedule: "Zeitplan", tasks: "Aufgaben", habits: "Gewohnheiten", reflection: "Reflexion", goals: "Ziele", ideas: "Ideen", projects: "Projekte", content: "Inhaltsplan", wellbeing: "Wohlbefinden", study: "Lernplan", addCalendar: "Zu Google Kalender hinzufügen", week: "Woche", openPlanner: "Planner öffnen" },
  pt: { year: "O ano em resumo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Foco", schedule: "Agenda", tasks: "Tarefas", habits: "Hábitos", reflection: "Reflexão", goals: "Objetivos", ideas: "Ideias", projects: "Projetos", content: "Plano de conteúdo", wellbeing: "Bem-estar", study: "Plano de estudo", addCalendar: "Adicionar ao Google Agenda", week: "Semana", openPlanner: "Abrir planner" },
  nl: { year: "Het jaar in één oogopslag", months: "Maanden", priorities: "Prioriteiten", notes: "Notities", focus: "Focus", schedule: "Planning", tasks: "Taken", habits: "Gewoonten", reflection: "Reflectie", goals: "Doelen", ideas: "Ideeën", projects: "Projecten", content: "Contentplan", wellbeing: "Welzijn", study: "Studieplan", addCalendar: "Toevoegen aan Google Agenda", week: "Week", openPlanner: "Planner openen" },
  pl: { year: "Rok w skrócie", months: "Miesiące", priorities: "Priorytety", notes: "Notatki", focus: "Skupienie", schedule: "Plan", tasks: "Zadania", habits: "Nawyki", reflection: "Refleksja", goals: "Cele", ideas: "Pomysły", projects: "Projekty", content: "Plan treści", wellbeing: "Dobrostan", study: "Plan nauki", addCalendar: "Dodaj do Kalendarza Google", week: "Tydzień", openPlanner: "Otwórz planner" },
  ar: { year: "نظرة عامة على السنة", months: "الأشهر", priorities: "الأولويات", notes: "ملاحظات", focus: "التركيز", schedule: "الجدول", tasks: "المهام", habits: "العادات", reflection: "التأمل", goals: "الأهداف", ideas: "الأفكار", projects: "المشاريع", content: "خطة المحتوى", wellbeing: "العافية", study: "خطة الدراسة", addCalendar: "إضافة إلى تقويم Google", week: "الأسبوع", openPlanner: "افتح المخطط", finance: "المالية", meals: "الوجبات", mood: "المزاج", routine: "الروتين" },
  zh: { year: "年度概览", months: "月份", priorities: "首要事项", notes: "笔记", focus: "专注", schedule: "日程", tasks: "任务", habits: "习惯", reflection: "复盘", goals: "目标", ideas: "灵感", projects: "项目", content: "内容计划", wellbeing: "身心健康", study: "学习计划", addCalendar: "添加到 Google 日历", week: "周", openPlanner: "打开规划本", finance: "财务", meals: "膳食", mood: "心情", routine: "日常" },
  ja: { year: "年間一覧", months: "月", priorities: "優先事項", notes: "ノート", focus: "集中", schedule: "予定", tasks: "タスク", habits: "習慣", reflection: "振り返り", goals: "目標", ideas: "アイデア", projects: "プロジェクト", content: "コンテンツ計画", wellbeing: "ウェルビーイング", study: "学習計画", addCalendar: "Google カレンダーに追加", week: "週", openPlanner: "プランナーを開く", finance: "家計", meals: "食事", mood: "気分", routine: "ルーティン" },
  ko: { year: "연간 개요", months: "월", priorities: "우선순위", notes: "메모", focus: "집중", schedule: "일정", tasks: "할 일", habits: "습관", reflection: "회고", goals: "목표", ideas: "아이디어", projects: "프로젝트", content: "콘텐츠 계획", wellbeing: "웰빙", study: "학습 계획", addCalendar: "Google 캘린더에 추가", week: "주", openPlanner: "플래너 열기", finance: "재정", meals: "식사", mood: "기분", routine: "루틴" },
};

export const PLANNER_FULL_LABEL_LANGUAGES = Object.freeze(Object.keys(LABELS).sort());

export const plannerUsesEnglishLabelFallback = (locale: string) =>
  !PLANNER_FULL_LABEL_LANGUAGES.includes(locale.toLowerCase().slice(0, 2));

export const getPlannerLabels = (locale: string): PlannerLabels => ({
  ...EN,
  ...(LABELS[locale.toLowerCase().slice(0, 2)] ?? {}),
});

export const systemModuleTitle = (system: PlannerModuleKind, labels: PlannerLabels) => ({
  focus: labels.goals,
  wellness: labels.wellbeing,
  academic: labels.study,
  creator: labels.content,
  finance: labels.finance,
  meals: labels.meals,
  mood: labels.mood,
  goals: labels.goals,
  reflection: labels.reflection,
  routine: labels.routine,
})[system];
