import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, List, Tag, Progress, Empty, Typography } from 'antd';

import GoalModal from './GoalModal';

import { categoryLabels } from '../../interfaces';

import { useGoalStore } from '../../store/GoalStore';

import './styles.scss';

const { Title, Text } = Typography;

// Страница со списком целей пользователя
const Goals: React.FC = () => {
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const { goals, addGoal } = useGoalStore();

  // Возвращает цвет тега в зависимости от категории цели
  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      no_category: 'default',
      home: 'green',
      work: 'blue',
      study: 'purple',
    };
    return colors[category] || 'default';
  };

  return (
    <div className="goals-page">
      {/* Заголовок и кнопка создания цели */}
      <div className="goals-header">
        <Title level={2} className="goals-title">Мои цели</Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setModalOpen(true)}
        >
          Создать цель
        </Button>
      </div>

      {/* Если целей нет — показываем пустое состояние */}
      {goals.length === 0 ? (
        <Empty description="У вас пока нет целей. Создайте первую!" />
      ) : (
        // Список целей в виде карточек
        <List
          dataSource={goals}
          renderItem={(goal) => (
            <Card
              key={goal.id}
              className="goal-card"
              hoverable
              onClick={() => navigate(`/goal/${goal.id}`)}
            >
              <div className="goal-card-content">
                <div className="goal-info">
                  {/* Название цели и теги */}
                  <div className="goal-header">
                    <Title level={4} className="goal-title">{goal.title}</Title>
                    <Tag color={getCategoryColor(goal.category)}>
                      {categoryLabels[goal.category]}
                    </Tag>
                    {/* Если цель использует нейросеть — дополнительный тег */}
                    {goal.useLLM && <Tag color="purple">🤖 Нейросеть</Tag>}
                  </div>

                  {/* Период выполнения */}
                  <div className="goal-dates">
                    <Text type="secondary">
                      {goal.startDate} — {goal.endDate}
                    </Text>
                  </div>

                  {/* Прогресс выполнения */}
                  <div className="goal-progress">
                    <Progress
                      percent={goal.progress}
                      size="small"
                      status={goal.progress === 100 ? 'success' : 'active'}
                    />
                  </div>
                </div>
              </div>
            </Card>
          )}
        />
      )}

      {/* Модальное окно создания цели */}
      <GoalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={addGoal}
        mode="create"
      />
    </div>
  );
};

export default Goals;