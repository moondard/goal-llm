from sqlalchemy.ext.declarative import declarative_base

# Базовый класс для всех моделей SQLAlchemy
# Все модели (User, Goal, SubTask) наследуются от него
Base = declarative_base()