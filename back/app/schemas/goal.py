from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional

# Базовая схема цели — общие поля
class GoalBase(BaseModel):
    title: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    category: str = "no_category"
    use_llm: bool = False

# Схема для создания цели — добавляется промпт
class GoalCreate(GoalBase):
    prompt: Optional[str] = None  # <-- добавляем

# Схема для обновления цели
class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    category: Optional[str] = None
    use_llm: Optional[bool] = None
    progress: Optional[int] = None

# Схема для ответа (получение цели из БД)
class GoalInDB(GoalBase):
    id: int
    user_id: int
    progress: int
    prompt: Optional[str] = None  # <-- добавляем
    created_at: datetime

    class Config:
        from_attributes = True