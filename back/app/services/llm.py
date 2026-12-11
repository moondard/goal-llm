import httpx
import os
from dotenv import load_dotenv

load_dotenv()

# Загрузка переменных окружения
YANDEX_API_KEY = os.getenv("YANDEX_API_KEY")
YANDEX_FOLDER_ID = os.getenv("YANDEX_FOLDER_ID")
YANDEX_GPT_URL = "https://llm.api.cloud.yandex.net/foundationModels/v1/completion"

# Генерация плана действий (подзадач) для цели
async def generate_plan(goal_title: str, goal_description: str = "") -> list[str]:
    """Генерация плана действий (подзадач) для цели"""
    
    headers = {
        "Authorization": f"Api-Key {YANDEX_API_KEY}",
        "Content-Type": "application/json",
    }
    
    data = {
        "modelUri": f"gpt://{YANDEX_FOLDER_ID}/yandexgpt-lite",
        "completionOptions": {
            "stream": False,
            "temperature": 0.6,
            "maxTokens": "800"
        },
        "messages": [
            {
                "role": "system",
                "text": "Ты — эксперт по планированию. Твоя задача — разбить цель на конкретные шаги (подзадачи). Отвечай только списком подзадач, каждая на новой строке, без нумерации, без лишних пояснений. Список должен быть практичным и выполнимым."
            },
            {
                "role": "user",
                "text": f"Цель: {goal_title}\n\nОписание: {goal_description}\n\nСоставь список конкретных шагов для достижения этой цели."
            }
        ]
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(YANDEX_GPT_URL, headers=headers, json=data)
        response.raise_for_status()
        result = response.json()
    
    text = result["result"]["alternatives"][0]["message"]["text"]
    tasks = [line.strip() for line in text.split("\n") if line.strip()]
    return tasks

# Генерация мотивационного сообщения на основе данных цели
async def generate_motivation(
    goal_title: str,
    goal_description: str = "",
    progress: int = 0,
    completed_subtasks: list[str] = [],
    remaining_subtasks: list[str] = [],
    start_date: str = "",
    end_date: str = ""
) -> str:
    """Генерация мотивационного сообщения на основе данных цели"""
    
    # Формируем контекст
    context = f"Цель: {goal_title}\n"
    if goal_description:
        context += f"Описание: {goal_description}\n"
    if progress > 0:
        context += f"Прогресс: {progress}%\n"
    if start_date and end_date:
        context += f"Период: {start_date} — {end_date}\n"
    if completed_subtasks:
        context += f"Выполненные шаги: {', '.join(completed_subtasks)}\n"
    if remaining_subtasks:
        context += f"Осталось сделать: {', '.join(remaining_subtasks)}\n"
    
    headers = {
        "Authorization": f"Api-Key {YANDEX_API_KEY}",
        "Content-Type": "application/json",
    }
    
    data = {
        "modelUri": f"gpt://{YANDEX_FOLDER_ID}/yandexgpt-lite",
        "completionOptions": {
            "stream": False,
            "temperature": 0.7,
            "maxTokens": "400"
        },
        "messages": [
            {
                "role": "system",
                "text": "Ты — мотивационный коуч. Твоя задача — дать конкретный, практический совет пользователю на основе его текущего прогресса. Не пиши общие фразы. Если остались подзадачи — посоветуй, с чего лучше начать. Если выполнено много — похвали за конкретные шаги. Отвечай на русском, 2-3 предложения, по делу."
            },
            {
                "role": "user",
                "text": f"Вот данные по цели пользователя:\n\n{context}\n\nДай конкретный мотивационный совет."
            }
        ]
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(YANDEX_GPT_URL, headers=headers, json=data)
        response.raise_for_status()
        result = response.json()
    
    return result["result"]["alternatives"][0]["message"]["text"]

# Генерация SMART-цели по промпту
async def generate_smart_goal(prompt: str) -> str:
    """Генерация SMART-цели по промпту"""
    
    headers = {
        "Authorization": f"Api-Key {YANDEX_API_KEY}",
        "Content-Type": "application/json",
    }
    
    data = {
        "modelUri": f"gpt://{YANDEX_FOLDER_ID}/yandexgpt-lite",
        "completionOptions": {
            "stream": False,
            "temperature": 0.6,
            "maxTokens": "500"
        },
        "messages": [
            {
                "role": "system",
                "text": "Ты — профессиональный коуч по постановке целей. Твоя задача — превратить описание пользователя в чёткую SMART-цель. Формулируй кратко, конкретно, измеримо, достижимо, релевантно и ограничено по времени. Отвечай только текстом цели, без лишних пояснений."
            },
            {
                "role": "user",
                "text": f"Сформулируй SMART-цель на основе этого описания: {prompt}"
            }
        ]
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(YANDEX_GPT_URL, headers=headers, json=data)
        response.raise_for_status()
        result = response.json()
        
    return result["result"]["alternatives"][0]["message"]["text"]