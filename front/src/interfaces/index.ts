// Типы категорий целей
export type Category = 'no_category' | 'home' | 'work' | 'study';

// Интерфейс подзадачи
export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

// Интерфейс цели
export interface Goal {
  id: string;
  title: string;
  description?: string;
  prompt?: string;
  startDate: string;
  endDate: string;
  category: Category;
  useLLM: boolean;
  progress: number;
  createdAt: string;
  subTasks: SubTask[];
}

// Отображение названий категорий для интерфейса
export const categoryLabels: Record<Category, string> = {
  no_category: 'Без категории',
  home: 'Дом',
  work: 'Работа',
  study: 'Учеба',
};

// Данные для создания новой цели (без системных полей)
export interface CreateGoalData {
  title: string;
  description?: string;
  prompt?: string;
  startDate: string;
  endDate: string;
  category: Category;
  useLLM: boolean;
  subtasks: string[];
}