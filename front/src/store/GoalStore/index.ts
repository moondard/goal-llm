import { create } from 'zustand';
import type { CreateGoalData, Goal } from '../../interfaces';
import { goalsApi } from '../../services/api/goalsApi';
import { subtasksApi } from '../../services/api/subtasksApi';

// Интерфейс хранилища целей
interface GoalStore {
  goals: Goal[];
  isGuest: boolean;
  fetchGoals: () => Promise<void>;
  clearGoals: () => void;
  addGoal: (goal: CreateGoalData) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updateGoal: (id: string, data: Partial<Goal>) => Promise<void>;
  addSubTask: (goalId: string, title: string) => Promise<void>;
  updateSubTask: (goalId: string, subTaskId: string, completed: boolean) => Promise<void>;
  deleteSubTask: (goalId: string, subTaskId: string) => Promise<void>;
  editSubTaskTitle: (goalId: string, subTaskId: string, title: string) => Promise<void>;
  getGoalById: (id: string) => Goal | undefined;
  loadFromStorage: () => void;
  saveToStorage: () => void;
  clearStorage: () => void;
  setGuestMode: (isGuest: boolean) => void;
}

// Конвертация цели из формата бэкенда в формат фронтенда
const convertBackendGoal = (backendGoal: any): Goal => ({
  id: String(backendGoal.id),
  title: backendGoal.title,
  description: backendGoal.description,
  prompt: backendGoal.prompt || '',
  startDate: backendGoal.start_date,
  endDate: backendGoal.end_date,
  category: backendGoal.category,
  useLLM: backendGoal.use_llm,
  progress: backendGoal.progress,
  createdAt: backendGoal.created_at,
  subTasks: [],
});

const STORAGE_KEY = 'goal-planner-guest-goals';

// Загрузка целей из localStorage (гостевой режим)
const loadGoalsFromStorage = (): Goal[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
};

// Сохранение целей в localStorage
const saveGoalsToStorage = (goals: Goal[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
};

// Очистка localStorage
const clearGoalsStorage = () => {
  localStorage.removeItem(STORAGE_KEY);
};

// Хранилище целей
export const useGoalStore = create<GoalStore>((set, get) => ({
  goals: [],
  isGuest: true,

  // Загрузка целей с бэкенда
  fetchGoals: async () => {
    try {
      const backendGoals = await goalsApi.getAll();
      console.log('Goals from API:', backendGoals);
      const convertedGoals = backendGoals.map(convertBackendGoal);

      // Загрузка подзадач для каждой цели
      for (const goal of convertedGoals) {
        const backendSubtasks = await subtasksApi.getByGoal(Number(goal.id));
        goal.subTasks = backendSubtasks.map((st: any) => ({
          id: String(st.id),
          title: st.title,
          completed: st.completed,
          createdAt: st.created_at,
        }));
      }
      console.log('Converted goals:', convertedGoals);
      set({ goals: convertedGoals });
    } catch (error) {
      console.error('Failed to fetch goals:', error);
    }
  },

  // Очистка целей из стора
  clearGoals: () => {
    set({ goals: [] });
  },

  // Добавление новой цели
  addGoal: async (goalData: CreateGoalData) => {
    const { isGuest } = get();

    if (!isGuest) {
      // Авторизованный режим — работа с бэкендом
      try {
        const newGoal = await goalsApi.create({
          title: goalData.title,
          description: goalData.description || null,
          prompt: goalData.prompt || null,
          start_date: goalData.startDate,
          end_date: goalData.endDate,
          category: goalData.category,
          use_llm: goalData.useLLM,
        });

        const convertedGoal: Goal = {
          id: String(newGoal.id),
          title: newGoal.title,
          description: newGoal.description,
          startDate: newGoal.start_date,
          endDate: newGoal.end_date,
          category: newGoal.category,
          useLLM: newGoal.use_llm,
          progress: 0,
          createdAt: newGoal.created_at,
          subTasks: [],
        };

        // Создание подзадач, если они были добавлены вручную
        if (goalData.subtasks && goalData.subtasks.length > 0) {
          for (const title of goalData.subtasks) {
            await subtasksApi.create(Number(newGoal.id), title);
          }
          const backendSubtasks = await subtasksApi.getByGoal(Number(newGoal.id));
          convertedGoal.subTasks = backendSubtasks.map((st: any) => ({
            id: String(st.id),
            title: st.title,
            completed: st.completed,
            createdAt: st.created_at,
          }));
        }

        if (goalData.useLLM && goalData.prompt) {
          console.log('LLM prompt:', goalData.prompt);
        }

        set((state) => ({
          goals: [...state.goals, convertedGoal],
        }));
      } catch (error) {
        console.error('Failed to create goal:', error);
        throw error;
      }
    } else {
      // Гостевой режим — работа с localStorage
      const newGoal: Goal = {
        id: Date.now().toString(),
        title: goalData.title,
        description: goalData.description,
        prompt: goalData.prompt || null,
        startDate: goalData.startDate,
        endDate: goalData.endDate,
        category: goalData.category,
        useLLM: goalData.useLLM,
        progress: 0,
        createdAt: new Date().toISOString().split('T')[0],
        subTasks: (goalData.subtasks || []).map((title) => ({
          id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
          title,
          completed: false,
          createdAt: new Date().toISOString().split('T')[0],
        })),
      };

      set((state) => {
        const newGoals = [...state.goals, newGoal];
        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Удаление цели
  deleteGoal: async (id: string) => {
    const { isGuest } = get();

    if (!isGuest) {
      try {
        await goalsApi.delete(Number(id));
        set((state) => ({
          goals: state.goals.filter((goal) => goal.id !== id),
        }));
      } catch (error) {
        console.error('Failed to delete goal:', error);
        throw error;
      }
    } else {
      set((state) => {
        const newGoals = state.goals.filter((goal) => goal.id !== id);
        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Обновление цели
  updateGoal: async (id: string, data: Partial<Goal>) => {
    const { isGuest } = get();

    if (!isGuest) {
      try {
        const backendData: any = {};
        if (data.title !== undefined) backendData.title = data.title;
        if (data.description !== undefined) backendData.description = data.description;
        if (data.startDate !== undefined) backendData.start_date = data.startDate;
        if (data.endDate !== undefined) backendData.end_date = data.endDate;
        if (data.category !== undefined) backendData.category = data.category;
        if (data.useLLM !== undefined) backendData.use_llm = data.useLLM;
        if (data.progress !== undefined) backendData.progress = data.progress;

        await goalsApi.update(Number(id), backendData);

        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === id ? { ...goal, ...data } : goal
          ),
        }));
      } catch (error) {
        console.error('Failed to update goal:', error);
        throw error;
      }
    } else {
      set((state) => {
        const newGoals = state.goals.map((goal) =>
          goal.id === id ? { ...goal, ...data } : goal
        );
        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Добавление подзадачи
  addSubTask: async (goalId: string, title: string) => {
    const { isGuest } = get();

    if (!isGuest) {
      try {
        const newSubtask = await subtasksApi.create(Number(goalId), title);
        const convertedSubtask = {
          id: String(newSubtask.id),
          title: newSubtask.title,
          completed: newSubtask.completed,
          createdAt: newSubtask.created_at,
        };

        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === goalId
              ? { ...goal, subTasks: [...goal.subTasks, convertedSubtask] }
              : goal
          ),
        }));

        // Пересчёт прогресса цели
        const updatedGoal = get().goals.find(g => g.id === goalId);
        if (updatedGoal) {
          const completedCount = updatedGoal.subTasks.filter(st => st.completed).length;
          const totalCount = updatedGoal.subTasks.length;
          const newProgress = Math.round((completedCount / totalCount) * 100);
          await goalsApi.update(Number(goalId), { progress: newProgress });

          set((state) => ({
            goals: state.goals.map((g) =>
              g.id === goalId ? { ...g, progress: newProgress } : g
            ),
          }));
        }
      } catch (error) {
        console.error('Failed to add subtask:', error);
        throw error;
      }
    } else {
      // Гостевой режим
      const newSubtask = {
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
        title,
        completed: false,
        createdAt: new Date().toISOString().split('T')[0],
      };

      set((state) => {
        const newGoals = state.goals.map((goal) =>
          goal.id === goalId
            ? { ...goal, subTasks: [...goal.subTasks, newSubtask] }
            : goal
        );

        const updatedGoal = newGoals.find(g => g.id === goalId);
        if (updatedGoal && updatedGoal.subTasks.length > 0) {
          const completedCount = updatedGoal.subTasks.filter(st => st.completed).length;
          const newProgress = Math.round((completedCount / updatedGoal.subTasks.length) * 100);
          updatedGoal.progress = newProgress;
        }

        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Обновление статуса подзадачи
  updateSubTask: async (goalId: string, subTaskId: string, completed: boolean) => {
    const { isGuest } = get();

    if (!isGuest) {
      try {
        await subtasksApi.update(Number(subTaskId), completed);

        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === goalId
              ? {
                ...goal,
                subTasks: goal.subTasks.map((st) =>
                  st.id === subTaskId ? { ...st, completed } : st
                ),
              }
              : goal
          ),
        }));

        // Пересчёт прогресса цели
        const updatedGoal = get().goals.find(g => g.id === goalId);
        if (updatedGoal) {
          const completedCount = updatedGoal.subTasks.filter(st => st.completed).length;
          const totalCount = updatedGoal.subTasks.length;
          const newProgress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

          await goalsApi.update(Number(goalId), { progress: newProgress });

          set((state) => ({
            goals: state.goals.map((g) =>
              g.id === goalId ? { ...g, progress: newProgress } : g
            ),
          }));
        }
      } catch (error) {
        console.error('Failed to update subtask:', error);
        throw error;
      }
    } else {
      set((state) => {
        const newGoals = state.goals.map((goal) =>
          goal.id === goalId
            ? {
              ...goal,
              subTasks: goal.subTasks.map((st) =>
                st.id === subTaskId ? { ...st, completed } : st
              ),
            }
            : goal
        );

        const updatedGoal = newGoals.find(g => g.id === goalId);
        if (updatedGoal && updatedGoal.subTasks.length > 0) {
          const completedCount = updatedGoal.subTasks.filter(st => st.completed).length;
          const newProgress = Math.round((completedCount / updatedGoal.subTasks.length) * 100);
          updatedGoal.progress = newProgress;
        }

        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Удаление подзадачи
  deleteSubTask: async (goalId: string, subTaskId: string) => {
    const { isGuest } = get();

    if (!isGuest) {
      try {
        await subtasksApi.delete(Number(subTaskId));

        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === goalId
              ? {
                ...goal,
                subTasks: goal.subTasks.filter((st) => st.id !== subTaskId),
              }
              : goal
          ),
        }));
        
        // Пересчёт прогресса цели
        const updatedGoal = get().goals.find(g => g.id === goalId);
        if (updatedGoal) {
          const completedCount = updatedGoal.subTasks.filter(st => st.completed).length;
          const totalCount = updatedGoal.subTasks.length;
          const newProgress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

          await goalsApi.update(Number(goalId), { progress: newProgress });

          set((state) => ({
            goals: state.goals.map((g) =>
              g.id === goalId ? { ...g, progress: newProgress } : g
            ),
          }));
        }
      } catch (error) {
        console.error('Failed to delete subtask:', error);
        throw error;
      }
    } else {
      set((state) => {
        const newGoals = state.goals.map((goal) =>
          goal.id === goalId
            ? {
              ...goal,
              subTasks: goal.subTasks.filter((st) => st.id !== subTaskId),
            }
            : goal
        );

        const updatedGoal = newGoals.find(g => g.id === goalId);
        if (updatedGoal && updatedGoal.subTasks.length > 0) {
          const completedCount = updatedGoal.subTasks.filter(st => st.completed).length;
          const newProgress = Math.round((completedCount / updatedGoal.subTasks.length) * 100);
          updatedGoal.progress = newProgress;
        } else if (updatedGoal) {
          updatedGoal.progress = 0;
        }

        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Редактирование названия подзадачи
  editSubTaskTitle: async (goalId: string, subTaskId: string, title: string) => {
    const { isGuest } = get();

    if (!isGuest) {
      try {
        await subtasksApi.updateTitle(Number(subTaskId), title);
        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === goalId
              ? {
                ...goal,
                subTasks: goal.subTasks.map((st) =>
                  st.id === subTaskId ? { ...st, title } : st
                ),
              }
              : goal
          ),
        }));
      } catch (error) {
        console.error('Failed to update subtask title:', error);
        throw error;
      }
    } else {
      set((state) => {
        const newGoals = state.goals.map((goal) =>
          goal.id === goalId
            ? {
              ...goal,
              subTasks: goal.subTasks.map((st) =>
                st.id === subTaskId ? { ...st, title } : st
              ),
            }
            : goal
        );
        saveGoalsToStorage(newGoals);
        return { goals: newGoals };
      });
    }
  },

  // Получение цели по ID
  getGoalById: (id) => {
    return get().goals.find((goal) => goal.id === id);
  },

  // Загрузка из localStorage (гостевой режим)
  loadFromStorage: () => {
    const goals = loadGoalsFromStorage();
    const authData = localStorage.getItem('auth-storage');
    let isGuest = true;
    if (authData) {
      try {
        const parsed = JSON.parse(authData);
        if (parsed.isAuthenticated && parsed.token) {
          isGuest = false;
        }
      } catch {
        isGuest = true;
      }
    }
    set({ goals, isGuest });
  },

  // Сохранение в localStorage
  saveToStorage: () => {
    const { goals } = get();
    saveGoalsToStorage(goals);
  },

  // Очистка localStorage
  clearStorage: () => {
    clearGoalsStorage();
  },

  // Установка режима гостя
  setGuestMode: (isGuest: boolean) => {
    set({ isGuest });
  },

}));