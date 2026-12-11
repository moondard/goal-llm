const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Получение JWT-токена из localStorage
const getToken = () => {
  const stored = localStorage.getItem('auth-storage');
  if (stored) {
    try {
      return JSON.parse(stored).token;
    } catch {
      return null;
    }
  }
  return null;
};

// Формирование заголовков запроса с авторизацией
const headers = () => ({
  'Content-Type': 'application/json',
  ...(getToken() ? { 'Authorization': `Bearer ${getToken()}` } : {}),
});

// Модуль для работы с эндпоинтами LLM
export const llmApi = {
  // Генерация плана действий (списка подзадач) по названию и описанию цели
  generatePlan: async (goalTitle: string, goalDescription: string = '') => {
    const response = await fetch(`${API_BASE}/llm/plan`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ goal_title: goalTitle, goal_description: goalDescription }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to generate plan');
    }
    return response.json();
  },

  // Генерация мотивационного сообщения на основе данных о цели
  getMotivation: async (data: {
    goalTitle: string;
    goalDescription?: string;
    progress: number;
    completedSubtasks: string[];
    remainingSubtasks: string[];
    startDate: string;
    endDate: string;
  }) => {
    const response = await fetch(`${API_BASE}/llm/motivation`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        goal_title: data.goalTitle,
        goal_description: data.goalDescription || "",
        progress: data.progress,
        completed_subtasks: data.completedSubtasks,
        remaining_subtasks: data.remainingSubtasks,
        start_date: data.startDate,
        end_date: data.endDate,
      }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to get motivation');
    }
    return response.json();
  },

  // Генерация SMART-цели по промпту пользователя
  generateSmartGoal: async (prompt: string) => {
    const response = await fetch(`${API_BASE}/llm/smart-goal`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ prompt }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to generate SMART goal');
    }
    return response.json();
  },
};