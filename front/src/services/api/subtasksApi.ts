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

// Модуль для работы с эндпоинтами подзадач
export const subtasksApi = {
  // Создание подзадачи для указанной цели
  create: async (goalId: number, title: string) => {
    const response = await fetch(`${API_BASE}/subtasks?goal_id=${goalId}`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ title }),
    });
    if (!response.ok) throw new Error('Failed to add subtask');
    return response.json();
  },

  // Обновление статуса подзадачи (выполнена/не выполнена)
  update: async (id: number, completed: boolean) => {
    const response = await fetch(`${API_BASE}/subtasks/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ completed }),
    });
    if (!response.ok) throw new Error('Failed to update subtask');
    return response.json();
  },

  // Удаление подзадачи
  delete: async (id: number) => {
    const response = await fetch(`${API_BASE}/subtasks/${id}`, {
      method: 'DELETE',
      headers: headers(),
    });
    if (!response.ok) throw new Error('Failed to delete subtask');
    return null;
  },

  // Обновление названия подзадачи
  updateTitle: async (id: number, title: string) => {
    const response = await fetch(`${API_BASE}/subtasks/${id}/title`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ title }),
    });
    if (!response.ok) throw new Error('Failed to update subtask title');
    return response.json();
  },

  // Получение всех подзадач для указанной цели
  getByGoal: async (goalId: number) => {
    const response = await fetch(`${API_BASE}/subtasks/goal/${goalId}`, {
      headers: headers(),
    });
    if (!response.ok) throw new Error('Failed to fetch subtasks');
    return response.json();
  },
};