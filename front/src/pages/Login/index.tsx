import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message } from 'antd';

import { useAuthStore } from '../../store/AuthStore';

import "./styles.scss"

const { Title } = Typography;

// Страница авторизации пользователя
const Login: React.FC = () => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  // Обработчик отправки формы — выполнение входа
  const onFinish = async (values: { email: string; password: string }) => {
    try {
      await login(values.email, values.password);
      message.success('Успешный вход');
      navigate('/goals');                           // После входа — переход на страницу целей
    } catch (error: any) {
      message.error(error.message);                 // Показываем ошибку от бэкенда
    }
  };

  return (
    <div className="login-container">
      <Card className="login-card">
        <Title level={2} className="login-title">Вход</Title>
        <Form layout="vertical" onFinish={onFinish} className="login-form">
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="Пароль" rules={[{ required: true }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" className="login-button">
              Войти
            </Button>
          </Form.Item>
          <div className="login-footer">
            Нет аккаунта? <a onClick={() => navigate('/register')}>Зарегистрироваться</a>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default Login;