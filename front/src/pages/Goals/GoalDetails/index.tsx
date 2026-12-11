import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Card, Typography, Tag, Progress, Space, Empty, Input, Checkbox, Popconfirm, message, Skeleton } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, DeleteOutlined, EditOutlined, DeleteFilled, RocketOutlined } from '@ant-design/icons';

import GoalModal from '../GoalModal';

import { useGoalStore } from '../../../store/GoalStore';

import { categoryLabels } from '../../../interfaces';

import { llmApi } from '../../../services/api/llmApi';

import './styles.scss';

const { Title, Text, Paragraph } = Typography;

// Страница с полной информацией о цели, подзадачами и мотивацией
const GoalDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const goal = useGoalStore((state) => state.getGoalById(id || ''));
  const { addSubTask, updateSubTask, deleteSubTask, editSubTaskTitle, deleteGoal } = useGoalStore();

  const [deleteLoading, setDeleteLoading] = useState(false);
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [motivation, setMotivation] = useState<string | null>(null);
  const [loadingMotivation, setLoadingMotivation] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const { updateGoal } = useGoalStore();
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Загрузка мотивации при открытии страницы (только при смене ID цели)
  useEffect(() => {
    if (goal) {
      loadMotivation();
    }
  }, [goal?.id]);

  // Сохранение мотивации в кеш localStorage
  const saveMotivationToCache = (goalId: string, text: string, subtasksHash: string) => {
    localStorage.setItem(`motivation_${goalId}`, JSON.stringify({
      text,
      subtasksHash,
      updatedAt: Date.now()
    }));
  };

  // Загрузка мотивации из кеша
  const loadMotivationFromCache = (goalId: string, currentSubtasksHash: string): string | null => {
    const cached = localStorage.getItem(`motivation_${goalId}`);
    if (cached) {
      try {
        const data = JSON.parse(cached);
        // Проверяем, изменилось ли состояние подзадач
        if (data.subtasksHash === currentSubtasksHash) {
          return data.text;
        }
      } catch {
        return null;
      }
    }
    return null;
  };

  // Загрузка мотивации с кешированием
  const loadMotivation = async () => {
    if (!goal) return;

    const currentSubtasksHash = JSON.stringify(goal.subTasks.map(st => st.completed));

    // Проверяем кеш
    const cached = loadMotivationFromCache(goal.id, currentSubtasksHash);
    if (cached) {
      setMotivation(cached);
      return;
    }

    // Если кеша нет — запрос к LLM
    setLoadingMotivation(true);
    try {
      const completed = goal.subTasks.filter(st => st.completed).map(st => st.title);
      const remaining = goal.subTasks.filter(st => !st.completed).map(st => st.title);

      const result = await llmApi.getMotivation({
        goalTitle: goal.title,
        goalDescription: goal.description || "",
        progress: goal.progress,
        completedSubtasks: completed,
        remainingSubtasks: remaining,
        startDate: goal.startDate,
        endDate: goal.endDate,
      });
      setMotivation(result.message);
      saveMotivationToCache(goal.id, result.message, currentSubtasksHash);
    } catch (error) {
      console.error('Failed to load motivation:', error);
      setMotivation('Продолжайте двигаться к цели! Каждый шаг приближает вас к успеху. 💪');
    } finally {
      setLoadingMotivation(false);
    }
  };

  // Если цель не найдена — показываем пустое состояние
  if (!goal) {
    return (
      <div className="goal-detail-page">
        <div className="goal-detail-container">
          <Empty description="Цель не найдена" />
          <Button onClick={() => navigate('/goals')} className="back-button">
            Вернуться к целям
          </Button>
        </div>
      </div>
    );
  }

  // Цвет тега в зависимости от категории
  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      no_category: 'default',
      home: 'green',
      work: 'blue',
      study: 'purple',
    };
    return colors[category] || 'default';
  };

  // Добавление новой подзадачи
  const handleAddSubTask = () => {
    if (newSubTaskTitle.trim()) {
      addSubTask(goal.id, newSubTaskTitle.trim());
      setNewSubTaskTitle('');
    }
  };

  // Редактирование названия подзадачи
  const handleEditStart = (subTaskId: string, currentTitle: string) => {
    setEditingId(subTaskId);
    setEditValue(currentTitle);
  };

  const handleEditSave = (subTaskId: string) => {
    if (editValue.trim()) {
      editSubTaskTitle(goal.id, subTaskId, editValue.trim());
    }
    setEditingId(null);
    setEditValue('');
  };

  // Удаление цели с подтверждением
  const handleDeleteGoal = async () => {
    setDeleteLoading(true);
    try {
      await deleteGoal(goal.id);
      message.success('Цель удалена');
      navigate('/goals');
    } catch (error) {
      message.error('Ошибка при удалении цели');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Открытие модального окна редактирования
  const handleEditGoal = () => {
    setEditModalOpen(true);
  };

  const handleUpdateGoal = async (values: any) => {
    await updateGoal(goal.id, values);
  };

  // Генерация плана действий с помощью LLM на странице деталей
  const handleGeneratePlanFromDetail = async () => {
    if (!goal) return;

    // В качестве контекста используем промпт, описание или название
    const context = goal.prompt || goal.description || goal.title;

    setGeneratingPlan(true);
    try {
      const result = await llmApi.generatePlan(goal.title, context);
      for (const task of result.tasks) {
        await addSubTask(goal.id, task);
      }
      message.success(`Добавлено ${result.tasks.length} подзадач`);
    } catch (error) {
      message.error('Ошибка генерации плана');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const completedCount = goal.subTasks.filter((st) => st.completed).length;
  const totalCount = goal.subTasks.length;

  return (
    <div className="goal-detail-page">
      <div className="goal-detail-container">
        {/* Верхняя панель с кнопками управления */}
        <div className="detail-header">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/goals')}
            className="back-button"
          >
            Назад к списку
          </Button>
          <Space>
            <Button
              icon={<EditOutlined />}
              onClick={handleEditGoal}
            >
              Редактировать
            </Button>
            <Button
              icon={<RocketOutlined />}
              onClick={handleGeneratePlanFromDetail}
              loading={generatingPlan}
            >
              Сгенерировать план
            </Button>
            <Popconfirm
              title="Удалить цель"
              description={`Вы уверены, что хотите удалить цель "${goal.title}"?`}
              onConfirm={handleDeleteGoal}
              okText="Да"
              cancelText="Нет"
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<DeleteFilled />}>
                Удалить цель
              </Button>
            </Popconfirm>
          </Space>
        </div>

        <Card className="goal-detail-card">
          {/* Заголовок и теги цели */}
          <div className="goal-header">
            <Title level={2}>{goal.title}</Title>
            <div className="goal-tags">
              <Tag color={getCategoryColor(goal.category)}>
                {categoryLabels[goal.category]}
              </Tag>
              {goal.useLLM && <Tag color="purple">🤖 Нейросеть</Tag>}
            </div>
          </div>

          {/* Описание цели */}
          {goal.description && (
            <div className="goal-description">
              <Text type="secondary">Описание:</Text>
              <Paragraph>{goal.description}</Paragraph>
            </div>
          )}

          {/* Даты выполнения */}
          <div className="goal-dates">
            <Text type="secondary">
              📅 {goal.startDate} — {goal.endDate}
            </Text>
          </div>

          {/* Прогресс выполнения */}
          <div className="goal-progress-section">
            <div className="progress-header">
              <Text strong>Общий прогресс</Text>
              <Text>{goal.progress}%</Text>
            </div>
            <Progress
              percent={goal.progress}
              status={goal.progress === 100 ? 'success' : 'active'}
              showInfo={false}
            />
          </div>

          {/* Блок мотивации от LLM */}
          {goal && (
            <div className="motivation-block">
              <div className="motivation-header">
                <Text strong>🤖 Мотивация для этой цели</Text>
                <Button
                  type="link"
                  size="small"
                  onClick={loadMotivation}
                  loading={loadingMotivation}
                >
                  Обновить
                </Button>
              </div>
              <div className="motivation-content">
                {loadingMotivation ? (
                  <Skeleton active paragraph={{ rows: 2 }} />
                ) : (
                  <Text italic className="motivation-text">
                    {motivation || 'Загрузка мотивации...'}
                  </Text>
                )}
              </div>
            </div>
          )}

          {/* Список подзадач */}
          <div className="subtasks-section">
            <div className="subtasks-header">
              <Title level={4}>Подзадачи</Title>
              <Text type="secondary">
                {completedCount} из {totalCount} выполнено
              </Text>
            </div>

            {/* Добавление новой подзадачи */}
            <div className="add-subtask">
              <Input
                placeholder="Новая подзадача..."
                value={newSubTaskTitle}
                onChange={(e) => setNewSubTaskTitle(e.target.value)}
                onPressEnter={handleAddSubTask}
                className="subtask-input"
              />
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddSubTask}
              >
                Добавить
              </Button>
            </div>

            {/* Список подзадач с чекбоксами и действиями */}
            <div className="subtasks-list">
              {goal.subTasks.length === 0 ? (
                <Empty description="Нет подзадач" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : (
                goal.subTasks.map((subTask) => (
                  <div key={subTask.id} className="subtask-item">
                    {/* Чекбокс отметки выполнения */}
                    <Checkbox
                      checked={subTask.completed}
                      onChange={(e) => updateSubTask(goal.id, subTask.id, e.target.checked)}
                      className="subtask-checkbox"
                    />
                    {/* Режим редактирования названия */}
                    {editingId === subTask.id ? (
                      <Input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onPressEnter={() => handleEditSave(subTask.id)}
                        onBlur={() => handleEditSave(subTask.id)}
                        className="subtask-edit-input"
                        autoFocus
                      />
                    ) : (
                      <span className={`subtask-title ${subTask.completed ? 'completed' : ''}`}>
                        {subTask.title}
                      </span>
                    )}
                    {/* Кнопки редактирования и удаления подзадачи */}
                    <Space className="subtask-actions">
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => handleEditStart(subTask.id, subTask.title)}
                      />
                      <Popconfirm
                        title="Удалить подзадачу"
                        description="Вы уверены?"
                        onConfirm={() => deleteSubTask(goal.id, subTask.id)}
                        okText="Да"
                        cancelText="Нет"
                      >
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                        />
                      </Popconfirm>
                    </Space>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
        {/* Модальное окно редактирования цели */}
        <GoalModal
          open={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          onSubmit={handleUpdateGoal}
          initialValues={goal}
          mode="edit"
        />
      </div>
    </div>
  );
};

export default GoalDetail;