from fastapi import APIRouter, Depends, HTTPException
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.llm import MotivationRequest, MotivationResponse, PlanRequest, PlanResponse, SmartGoalRequest, SmartGoalResponse
from app.services.llm import generate_motivation, generate_plan, generate_smart_goal

router = APIRouter(prefix="/llm", tags=["llm"])

# Генерация плана действий (списка подзадач) по названию и описанию цели
@router.post("/plan", response_model=PlanResponse)
async def get_plan(
    request: PlanRequest,
    current_user: User = Depends(get_current_user),
):
    """Генерация плана действий для цели"""
    try:
        tasks = await generate_plan(request.goal_title, request.goal_description)
        return PlanResponse(tasks=tasks)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM error: {str(e)}")

# Генерация мотивационного сообщения на основе данных о цели    
@router.post("/motivation", response_model=MotivationResponse)
async def get_motivation(
    request: MotivationRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        message = await generate_motivation(
            goal_title=request.goal_title,
            goal_description=request.goal_description,
            progress=request.progress,
            completed_subtasks=request.completed_subtasks,
            remaining_subtasks=request.remaining_subtasks,
            start_date=request.start_date,
            end_date=request.end_date
        )
        return MotivationResponse(message=message)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM error: {str(e)}")

# Генерация SMART-цели по промпту пользователя    
@router.post("/smart-goal", response_model=SmartGoalResponse)
async def get_smart_goal(
    request: SmartGoalRequest,
    current_user: User = Depends(get_current_user),
):
    """Генерация SMART-цели по промпту"""
    try:
        result = await generate_smart_goal(request.prompt)
        return SmartGoalResponse(smart_goal=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM error: {str(e)}")