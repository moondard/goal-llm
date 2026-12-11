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

// Модуль для работы с эндпоинтами целей
export const goalsApi = {
  // Получение всех целей текущего пользователя
  getAll: async () => {
    const response = await fetch(`${API_BASE}/goals`, { headers: headers() });
    if (!response.ok) throw new Error('Failed to fetch goals');
    return response.json();
  },

  // Получение одной цели по ID
  getOne: async (id: number) => {
    const response = await fetch(`${API_BASE}/goals/${id}`, { headers: headers() });
    if (!response.ok) throw new Error('Failed to fetch goal');
    return response.json();
  },

  // Создание новой цели
  create: async (data: any) => {
    const response = await fetch(`${API_BASE}/goals`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        title: data.title,
        description: data.description || null,
        prompt: data.prompt || null,
        start_date: data.start_date,
        end_date: data.end_date,
        category: data.category,
        use_llm: data.use_llm,
      }),
    });
    if (!response.ok) {
      const error = await response.json();
      console.error('goalsApi.create error details:', JSON.stringify(error, null, 2));  // <-- подробный вывод
      throw new Error('Failed to create goal');
    }
    return response.json();
  },

  // Обновление цели
  update: async (id: number, data: any) => {
    const response = await fetch(`${API_BASE}/goals/${id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update goal');
    return response.json();
  },

  // Удаление цели
  delete: async (id: number) => {
    const response = await fetch(`${API_BASE}/goals/${id}`, {
      method: 'DELETE',
      headers: headers(),
    });
    if (!response.ok) throw new Error('Failed to delete goal');
    return null;
  },
};