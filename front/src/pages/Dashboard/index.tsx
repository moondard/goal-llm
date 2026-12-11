import { Row, Col, Card, Progress, List, Typography, Tag } from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, RiseOutlined } from '@ant-design/icons';

import { useGoalStore } from '../../store/GoalStore';

import { type Goal } from '../../interfaces';

import './styles.scss';

const { Title, Text } = Typography;

// Страница дашборда с общей статистикой по целям пользователя
const Dashboard: React.FC = () => {
  const goals = useGoalStore((state) => state.goals);

  // Расчёт статистики
  const totalGoals = goals.length;
  const completedGoals = goals.filter(g => g.progress === 100).length;
  const activeGoals = goals.filter(g => g.progress > 0 && g.progress < 100).length;
  const averageProgress = totalGoals === 0 ? 0 : Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / totalGoals);

  // Топ-3 активных целей (не завершённых)
  const activeGoalsList = goals.filter(g => g.progress < 100).slice(0, 3);

  // Возвращает цвет тега в зависимости от категории
  const getCategoryColor = (category: string): string => {
    switch (category) {
      case 'home': return 'green';
      case 'work': return 'blue';
      case 'study': return 'purple';
      default: return 'default';
    }
  };

  return (
    <div className="dashboard-page">
      <Title level={2}>Дашборд</Title>

      {/* Три карточки с общей статистикой */}
      <Row gutter={[16, 16]} className="stats-row">
        <Col xs={24} sm={8}>
          <Card className="stat-card">
            <div className="stat-icon"><CheckCircleOutlined /></div>
            <div className="stat-content">
              <Text type="secondary">Всего целей</Text>
              <Title level={2}>{totalGoals}</Title>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="stat-card">
            <div className="stat-icon"><RiseOutlined /></div>
            <div className="stat-content">
              <Text type="secondary">Средний прогресс</Text>
              <Title level={2}>{averageProgress}%</Title>
              <Progress percent={averageProgress} size="small" showInfo={false} />
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="stat-card">
            <div className="stat-icon"><ClockCircleOutlined /></div>
            <div className="stat-content">
              <Text type="secondary">Активные / Завершённые</Text>
              <Title level={2}>{activeGoals} / {completedGoals}</Title>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Список активных целей с прогресс-барами */}
      <Card title="Активные цели" className="active-goals-card">
        {activeGoalsList.length === 0 ? (
          <Text type="secondary">Нет активных целей. Создайте новую!</Text>
        ) : (
          <List
            dataSource={activeGoalsList}
            renderItem={(goal: Goal) => (
              <List.Item>
                <div className="goal-item">
                  <div className="goal-info">
                    <Text strong>{goal.title}</Text>
                    <Tag color={getCategoryColor(goal.category)}>
                      {goal.category === 'home' ? 'Дом' : goal.category === 'work' ? 'Работа' : goal.category === 'study' ? 'Учёба' : 'Без категории'}
                    </Tag>
                  </div>
                  <div className="goal-progress">
                    <Progress percent={goal.progress} size="small" />
                  </div>
                </div>
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
};

export default Dashboard;