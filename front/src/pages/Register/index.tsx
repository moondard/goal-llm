import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message } from 'antd';

import { useAuthStore } from '../../store/AuthStore';

import "./styles.scss"

const { Title } = Typography;

// Страница регистрации нового пользователя
const Register: React.FC = () => {
  const navigate = useNavigate();
  const register = useAuthStore((state) => state.register);

  // Обработчик отправки формы — создание нового аккаунта
  const onFinish = async (values: { email: string; password: string; confirm: string }) => {
    // Проверка совпадения пароля и подтверждения
    if (values.password !== values.confirm) {
      message.error('Пароли не совпадают');
      return;
    }
    try {
      await register(values.email, values.password);
      message.success('Регистрация успешна');
      navigate('/goals');                             // После регистрации — переход на страницу целей
    } catch (error: any) {
      message.error(error.message);                   // Показываем ошибку от бэкенда
    }
  };

  return (
    <div className="register-container">
      <Card className="register-card">
        <Title level={2} className="register-title">Регистрация</Title>
        <Form layout="vertical" onFinish={onFinish} className="register-form">
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="Пароль" rules={[{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="confirm" label="Подтвердите пароль" rules={[{ required: true }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" className="register-button">
              Зарегистрироваться
            </Button>
          </Form.Item>
          <div className="register-footer">
            Уже есть аккаунт? <a onClick={() => navigate('/login')}>Войти</a>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default Register;