import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { PlusOutlined, RocketOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Modal, Form, Input, DatePicker, Select, Switch, Button, message, Tag } from 'antd';

import { llmApi } from '../../../services/api/llmApi';

import { type Category, categoryLabels } from '../../../interfaces';

import './styles.scss';

const { TextArea } = Input;

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: any) => Promise<void>;
  initialValues?: any;
  mode?: 'create' | 'edit';
}

// Компонент модального окна для создания и редактирования целей
const GoalModal: React.FC<GoalModalProps> = ({
  open,
  onClose,
  onSubmit,
  initialValues,
  mode = 'create'
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [subtasks, setSubtasks] = useState<string[]>([]);             // Список подзадач
  const [newSubtask, setNewSubtask] = useState('');
  const [useLLM, setUseLLM] = useState(false);                        // Флаг использования нейросети
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [generatingSmart, setGeneratingSmart] = useState(false);
  const [smartGoalResult, setSmartGoalResult] = useState<string>('');

  // Заполнение формы при открытии в режиме редактирования
  useEffect(() => {
    if (open && initialValues && mode === 'edit') {
      form.setFieldsValue({
        title: initialValues.title,
        dateRange: [dayjs(initialValues.startDate), dayjs(initialValues.endDate)],
        category: initialValues.category,
        useLLM: initialValues.useLLM,
      });
      setUseLLM(initialValues.useLLM || false);
      if (initialValues.subTasks) {
        setSubtasks(initialValues.subTasks.map((st: any) => st.title));
      }
    } else if (open && mode === 'create') {
      // Сброс формы при создании новой цели
      form.resetFields();
      form.setFieldsValue({
        category: 'no_category',
        useLLM: false,
      });
      setSubtasks([]);
      setUseLLM(false);
      setNewSubtask('');
    }
  }, [open, initialValues, mode, form]);

  // Добавление ручной подзадачи
  const handleAddSubtask = () => {
    if (newSubtask.trim()) {
      setSubtasks([...subtasks, newSubtask.trim()]);
      setNewSubtask('');
    }
  };

  // Удаление подзадачи из списка
  const handleRemoveSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  // Отправка формы — сохранение цели
  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const submitData = {
        title: values.title,
        description: values.description || '',
        prompt: values.prompt || '',
        startDate: values.dateRange[0].format('YYYY-MM-DD'),
        endDate: values.dateRange[1].format('YYYY-MM-DD'),
        category: values.category,
        useLLM: values.useLLM,
        subtasks: subtasks,
      };

      await onSubmit(submitData);
      message.success(mode === 'edit' ? 'Цель обновлена' : 'Цель создана');
      // Сброс состояния после успешного сохранения
      form.resetFields();
      setSubtasks([]);
      setNewSubtask('');
      setUseLLM(false);
      onClose();
    } catch (error) {
      message.error(mode === 'edit' ? 'Ошибка при обновлении' : 'Ошибка при создании');
    } finally {
      setLoading(false);
    }
  };

  // Генерация плана действий с помощью LLM
  const handleGeneratePlan = async () => {
    try {
      const title = form.getFieldValue('title');
      const description = form.getFieldValue('description');

      if (!title) {
        message.warning('Сначала введите название цели');
        return;
      }

      setGeneratingPlan(true);
      const result = await llmApi.generatePlan(title, description || '');

      if (result.tasks && result.tasks.length > 0) {
        setSubtasks([...subtasks, ...result.tasks]);
        message.success(`Сгенерировано ${result.tasks.length} подзадач`);
      } else {
        message.warning('Не удалось сгенерировать подзадачи');
      }
    } catch (error: any) {
      message.error(error.message || 'Ошибка генерации плана');
    } finally {
      setGeneratingPlan(false);
    }
  };

  // Генерация SMART-цели с помощью LLM
  const handleGenerateSmartGoal = async () => {
    try {
      const prompt = form.getFieldValue('prompt');
      if (!prompt) {
        message.warning('Сначала введите описание в поле промпта');
        return;
      }

      setGeneratingSmart(true);
      const result = await llmApi.generateSmartGoal(prompt);

      if (result.smart_goal) {
        // Результат подставляется в поле промпта, заменяя исходный текст
        form.setFieldsValue({ prompt: result.smart_goal });
        message.success('SMART-цель сгенерирована! Вы можете отредактировать её перед созданием.');
      } else {
        message.warning('Не удалось сгенерировать SMART-цель');
      }
    } catch (error: any) {
      message.error(error.message || 'Ошибка генерации SMART-цели');
    } finally {
      setGeneratingSmart(false);
    }
  };

  const categoryOptions = Object.entries(categoryLabels).map(([value, label]) => ({
    value: value as Category,
    label,
  }));

  return (
    <Modal
      className="goal-modal"
      title={mode === 'edit' ? 'Редактировать цель' : 'Создать новую цель'}
      open={open}
      onOk={handleOk}
      onCancel={onClose}
      width={640}
      confirmLoading={loading}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={loading}>
          Отмена
        </Button>,
        <Button key="submit" type="primary" onClick={handleOk} loading={loading}>
          {mode === 'edit' ? 'Сохранить' : 'Создать'}
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" className="goal-form">
        {/* Название цели */}
        <Form.Item
          name="title"
          label="Название цели"
          rules={[{ required: true, message: 'Введите название цели' }]}
        >
          <Input placeholder="Например: Выучить TypeScript" />
        </Form.Item>

        {/* Период выполнения */}
        <Form.Item
          name="dateRange"
          label="Период выполнения"
          rules={[{ required: true, message: 'Выберите период' }]}
        >
          <DatePicker.RangePicker
            className="form-item-full"
            placeholder={['Дата начала', 'Дата окончания']}
          />
        </Form.Item>

        {/* Категория */}
        <Form.Item
          name="category"
          label="Категория"
          initialValue="no_category"
        >
          <Select options={categoryOptions} />
        </Form.Item>

        {/* Блок ручного добавления подзадач */}
        <div className="subtasks-section">
          <div className="subtasks-label">Подзадачи</div>
          <div className="subtasks-list">
            {subtasks.map((task, index) => (
              <Tag
                key={index}
                closable
                onClose={() => handleRemoveSubtask(index)}
                className="subtask-tag"
              >
                {task}
              </Tag>
            ))}
          </div>
          <div className="add-subtask-row">
            <Input
              placeholder="Введите подзадачу..."
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onPressEnter={handleAddSubtask}
              className="subtask-input"
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAddSubtask}
            >
              Добавить
            </Button>
          </div>
        </div>

        {/* Чекбокс использования нейросети */}
        <Form.Item
          name="useLLM"
          label="Использовать нейросеть"
          valuePropName="checked"
          initialValue={false}
        >
          <Switch
            checkedChildren="Да"
            unCheckedChildren="Нет"
            onChange={(checked) => setUseLLM(checked)}
          />
        </Form.Item>

        {/* Блок функций LLM — появляется только при включённой нейросети */}
        {useLLM && (
          <>
            <Form.Item
              name="prompt"
              label="Промпт / Детальное описание"
              rules={[{ required: true, message: 'Введите описание для нейросети' }]}
            >
              <TextArea
                rows={4}
                placeholder="Опишите вашу цель подробнее. Нейросеть поможет сформулировать SMART-цель и создать план действий..."
              />
            </Form.Item>

            {/* Кнопка генерации SMART-цели */}
            <div className="smart-goal-row">
              <Button
                type="dashed"
                icon={<ThunderboltOutlined />}
                onClick={handleGenerateSmartGoal}
                loading={generatingSmart}
                block
              >
                {generatingSmart ? 'Генерация...' : '🎯 Сгенерировать SMART-цель'}
              </Button>
            </div>

            {/* Кнопка генерации плана */}
            <div className="generate-plan-row">
              <Button
                type="dashed"
                icon={<RocketOutlined />}
                onClick={handleGeneratePlan}
                loading={generatingPlan}
                block
              >
                {generatingPlan ? 'Генерация...' : '🧠 Сгенерировать план действий'}
              </Button>
            </div>
          </>
        )}
      </Form>
    </Modal>
  );
};

export default GoalModal;