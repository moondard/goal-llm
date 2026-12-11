from datetime import datetime
from pydantic import BaseModel
from typing import Optional


# Базовая схема подзадачи
class SubTaskBase(BaseModel):
    title: str

# Схема для создания подзадачи
class SubTaskCreate(SubTaskBase):
    pass

# Схема для обновления статуса подзадачи
class SubTaskUpdate(BaseModel):
    completed: bool

# Схема для обновления названия подзадачи
class SubTaskUpdateTitle(BaseModel):
    title: str

# Схема для ответа (получение подзадачи из БД)
class SubTaskInDB(SubTaskBase):
    id: int
    goal_id: int
    completed: bool
    created_at: datetime

    class Config:
        from_attributes = True