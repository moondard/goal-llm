import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';

import AppHeader from '../Header/index';

import './styles.scss';

const { Content, Footer } = Layout;

// Основной макет приложения: хедер, контентная область, футер
// Outlet — место вставки дочерних страниц в зависимости от текущего роута
const MainLayout: React.FC = () => {
  return (
    <Layout className="main-layout">
      <AppHeader />
      <Content className="main-content">
        <Outlet />
      </Content>
      <Footer className="main-footer">
        Goal Planner — учебная практика ©2026
      </Footer>
    </Layout>
  );
};

export default MainLayout;