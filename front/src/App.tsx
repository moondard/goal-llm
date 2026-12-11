import { useEffect } from 'react';
import ruRU from 'antd/locale/ru_RU';
import { ConfigProvider } from "antd";
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Goals from './pages/Goals';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CalendarPage from './pages/Calendar';
import MainLayout from './components/Layout';
import GoalDetail from './pages/Goals/GoalDetails';

import { useAuthStore } from './store/AuthStore';
import { useGoalStore } from './store/GoalStore';

function App() {
  // Получение функций и состояния из хранилищ
  const fetchGoals = useGoalStore((state) => state.fetchGoals);
  const loadAuth = useAuthStore((state) => state.loadFromStorage);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // Загрузка данных при старте приложения
  // Если пользователь авторизован — загружаем цели с бэкенда,
  // если нет — переключаемся в гостевой режим и загружаем из localStorage
  useEffect(() => {
    const loadData = async () => {
      await loadAuth();

      const { isAuthenticated } = useAuthStore.getState();
      if (isAuthenticated) {
        useGoalStore.getState().setGuestMode(false);
        await useGoalStore.getState().fetchGoals();
      } else {
        useGoalStore.getState().clearGoals();
        useGoalStore.getState().setGuestMode(true);
        useGoalStore.getState().loadFromStorage();
      }
    };

    loadData();
  }, [isAuthenticated, loadAuth]);
  return (
    <ConfigProvider locale={ruRU}>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Роутинг */}
            <Route path="/" element={<Navigate to="/goals" replace />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/goal/:id" element={<GoalDetail />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  )
}

export default App;