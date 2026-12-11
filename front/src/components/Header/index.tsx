import { useNavigate, useLocation } from 'react-router-dom';
import { type MenuProps, Button, Layout, Menu, Space, Typography } from 'antd';
import {
  LineChartOutlined,
  AimOutlined,
  CalendarOutlined,
  UserOutlined,
  LogoutOutlined
} from '@ant-design/icons';

import { useAuthStore } from '../../store/AuthStore';

import './styles.scss';

const { Header } = Layout;
const { Text } = Typography;

// Тип пункта меню
type MenuItem = {
  key: string;
  label: string;
  icon: React.ReactNode;
  className?: string;
};

// Основные пункты навигации
const menuItems: MenuItem[] = [
  { key: '/goals', label: 'Мои цели', icon: <AimOutlined />, className: 'left-item' },
  { key: '/dashboard', label: 'Дашборд', icon: <LineChartOutlined />, className: 'left-item' },
  { key: '/calendar', label: 'Календарь', icon: <CalendarOutlined />, className: 'left-item' },
];

// Компонент верхней панели навигации
const AppHeader: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, userEmail, logout } = useAuthStore();

  // Обработчик клика по пункту меню — переход на соответствующую страницу
  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };

  // Клик по логотипу — переход на страницу целей
  const handleLogoClick = () => {
    navigate('/goals');
  };

  // Выход из аккаунта
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Header className="app-header">
      {/* Логотип */}
      <div className="logo" onClick={handleLogoClick}>
        <img
          src="/logo.png"
          alt="Goal Planner Logo"
          className="logo-image"
        />
      </div>

      {/* Основное меню навигации */}
      <Menu
        theme="dark"
        mode="horizontal"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={handleMenuClick}
        className="header-menu"
      />

      {/* Блок авторизации в правой части хедера */}
      <div className="right-actions">
        {isAuthenticated ? (
          // Если пользователь авторизован — показываем email и кнопку выхода
          <Space>
            <Text style={{ color: 'white' }}>{userEmail}</Text>
            <Button
              type="text"
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              style={{ color: 'white' }}
            >
              Выйти
            </Button>
          </Space>
        ) : (
          // Если не авторизован — кнопка перехода на регистрацию
          <Button
            type="text"
            icon={<UserOutlined />}
            onClick={() => navigate('/register')}
          >
            Вход / Регистрация
          </Button>
        )}
      </div>
    </Header>
  );
};

export default AppHeader;