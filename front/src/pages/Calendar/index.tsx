import { Dayjs } from 'dayjs';
import { type CalendarProps, Calendar, Tooltip } from 'antd';

import { type Goal } from '../../interfaces';

import { useGoalStore } from '../../store/GoalStore';

import './styles.scss';

// Страница календаря с отображением целей по датам выполнения
const CalendarPage: React.FC = () => {
  const goals = useGoalStore((state) => state.goals);

  // Поиск целей, активных на конкретную дату
  const getGoalsForDate = (date: Dayjs): Goal[] => {
    const dateStr = date.format('YYYY-MM-DD');
    return goals.filter(goal =>
      goal.startDate <= dateStr && goal.endDate >= dateStr
    );
  };

  // Возвращает цвет маркера в зависимости от категории цели
  const getCategoryColor = (category: string): string => {
    switch (category) {
      case 'home': return 'green';
      case 'work': return 'blue';
      case 'study': return 'purple';
      default: return 'default';
    }
  };

  // Кастомный рендер ячейки календаря — отображение маркеров целей
  const cellRender: CalendarProps<Dayjs>['cellRender'] = (current, info) => {
    // Пропускаем не-даты (месяцы, годы)
    if (info.type !== 'date') return info.originNode;

    const goalsForDate = getGoalsForDate(current);
    if (goalsForDate.length === 0) return null;

    // Показываем не более 2 маркеров, остальные свёрнуты в "+N"
    const displayGoals = goalsForDate.slice(0, 2);
    const moreCount = goalsForDate.length - 2;

    return (
      <div className="calendar-cell">
        {displayGoals.map(goal => (
          <Tooltip key={goal.id} title={goal.title} placement="top">
            <div
              className="goal-marker"
              style={{ backgroundColor: getCategoryColor(goal.category) }}
            />
          </Tooltip>
        ))}
        {moreCount > 0 && (
          <Tooltip title={goalsForDate.slice(2).map(g => g.title).join(', ')}>
            <div className="goal-marker more">+{moreCount}</div>
          </Tooltip>
        )}
      </div>
    );
  };

  return (
    <div className="calendar-page">
      <div className="calendar-header">
        <h2>Календарь задач</h2>
      </div>
      <div className="calendar-wrapper">
        <Calendar
          mode={'month'}
          cellRender={cellRender}
          className="goals-calendar"
        />
      </div>
    </div>
  );
};

export default CalendarPage;