import { create } from 'zustand';
import { authApi } from '../../services/api/authApi';
import { useGoalStore } from '../GoalStore';
import { goalsApi } from '../../services/api/goalsApi';
import { subtasksApi } from '../../services/api/subtasksApi';

// Интерфейс состояния аутентификации
interface AuthState {
  token: string | null;
  userEmail: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loadFromStorage: () => void;
}

const STORAGE_KEY = 'auth-storage';

// Загрузка данных аутентификации из localStorage
const loadAuthFromStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return { token: null, userEmail: null, isAuthenticated: false };
    }
  }
  return { token: null, userEmail: null, isAuthenticated: false };
};

// Сохранение данных аутентификации в localStorage
const saveAuthToStorage = (token: string | null, userEmail: string | null) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, userEmail, isAuthenticated: !!token }));
};

// Синхронизация гостевых целей с бэкендом при регистрации/входе
const syncGuestGoals = async () => {
  const { goals, isGuest, clearStorage, setGuestMode } = useGoalStore.getState();

  // Если нет целей или не гостевой режим — пропускаем
  if (!isGuest || goals.length === 0) return;

  try {
    console.log('Starting sync of guest goals:', goals.length);

    // Создание каждой цели на бэкенде
    for (const goal of goals) {
      const newGoal = await goalsApi.create({
        title: goal.title,
        description: goal.description || null,
        start_date: goal.startDate,
        end_date: goal.endDate,
        category: goal.category,
        use_llm: goal.useLLM,
      });

      // Создание подзадач для перенесённой цели
      for (const subtask of goal.subTasks) {
        const newSubtask = await subtasksApi.create(Number(newGoal.id), subtask.title);
        // Если подзадача была выполнена — обновляем статус
        if (subtask.completed) {
          await subtasksApi.update(Number(newSubtask.id), true);
        }
      }
    }

    clearStorage();           // Очищаем localStorage
    setGuestMode(false);      // Переключаемся в авторизованный режим

    console.log('Guest goals synced successfully');
  } catch (error) {
    console.error('Failed to sync guest goals:', error);
    throw error;
  }
};

// Хранилище аутентификации
export const useAuthStore = create<AuthState>((set) => ({
  ...loadAuthFromStorage(),

  // Загрузка состояния из localStorage при старте приложения
  loadFromStorage: () => {
    const data = loadAuthFromStorage();
    set(data);
  },

  // Вход в систему
  login: async (email, password) => {
    const data = await authApi.login(email, password);
    saveAuthToStorage(data.access_token, email);
    set({ token: data.access_token, userEmail: email, isAuthenticated: true });

    await syncGuestGoals();                                                       // Синхронизация гостевых целей

    await useGoalStore.getState().fetchGoals();                                   // Загрузка целей с бэкенда
  },

  // Регистрация нового пользователя
  register: async (email, password) => {
    await authApi.register(email, password);
    const data = await authApi.login(email, password);
    saveAuthToStorage(data.access_token, email);
    set({ token: data.access_token, userEmail: email, isAuthenticated: true });

    await syncGuestGoals();                                                     // Синхронизация гостевых целей

    await useGoalStore.getState().fetchGoals();                                 // Загрузка целей с бэкенда
  },

  // Выход из системы
  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    useGoalStore.getState().clearGoals();
    useGoalStore.getState().setGuestMode(true);
    useGoalStore.getState().loadFromStorage();
    set({ token: null, userEmail: null, isAuthenticated: false });
  },
}));