from pydantic import BaseModel

# Запрос на генерацию SMART-цели
class SmartGoalRequest(BaseModel):
    prompt: str

# Ответ со сгенерированной SMART-целью
class SmartGoalResponse(BaseModel):
    smart_goal: str

# Запрос на генерацию плана действий
class PlanRequest(BaseModel):
    goal_title: str
    goal_description: str = ""

# Ответ со списком подзадач
class PlanResponse(BaseModel):
    tasks: list[str]

# Запрос на генерацию мотивационного сообщения
class MotivationRequest(BaseModel):
    goal_title: str
    goal_description: str = ""
    progress: int
    completed_subtasks: list[str] = []
    remaining_subtasks: list[str] = []
    start_date: str = ""
    end_date: str = ""

# Ответ с мотивационным сообщением
class MotivationResponse(BaseModel):
    message: str