from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.subtask import SubTask
from app.models.goal import Goal
from app.schemas.subtask import SubTaskInDB, SubTaskCreate, SubTaskUpdate, SubTaskUpdateTitle
from typing import List

router = APIRouter(prefix="/subtasks", tags=["subtasks"])

# Создание новой подзадачи для указанной цели
@router.post("", response_model=SubTaskInDB, status_code=status.HTTP_201_CREATED)
async def create_subtask(
    goal_id: int,
    subtask_data: SubTaskCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Проверка, что цель принадлежит текущему пользователю
    result = await db.execute(select(Goal).where(Goal.id == goal_id, Goal.user_id == current_user.id))
    goal = result.scalar_one_or_none()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    new_subtask = SubTask(goal_id=goal_id, title=subtask_data.title, completed=False)
    db.add(new_subtask)
    await db.commit()
    await db.refresh(new_subtask)
    return new_subtask

# Обновление статуса подзадачи (выполнена / не выполнена)
@router.put("/{subtask_id}", response_model=SubTaskInDB)
async def update_subtask(
    subtask_id: int,
    subtask_update: SubTaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Проверка, что подзадача принадлежит цели текущего пользователя
    result = await db.execute(
        select(SubTask).join(Goal).where(SubTask.id == subtask_id, Goal.user_id == current_user.id)
    )
    subtask = result.scalar_one_or_none()
    if not subtask:
        raise HTTPException(status_code=404, detail="Subtask not found")
    
    subtask.completed = subtask_update.completed
    await db.commit()
    await db.refresh(subtask)
    return subtask

# Обновление названия подзадачи
@router.put("/{subtask_id}/title", response_model=SubTaskInDB)
async def update_subtask_title(
    subtask_id: int,
    subtask_update: SubTaskUpdateTitle,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(SubTask).join(Goal).where(SubTask.id == subtask_id, Goal.user_id == current_user.id)
    )
    subtask = result.scalar_one_or_none()
    if not subtask:
        raise HTTPException(status_code=404, detail="Subtask not found")
    
    subtask.title = subtask_update.title
    await db.commit()
    await db.refresh(subtask)
    return subtask

# Удаление подзадачи
@router.delete("/{subtask_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subtask(
    subtask_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(SubTask).join(Goal).where(SubTask.id == subtask_id, Goal.user_id == current_user.id)
    )
    subtask = result.scalar_one_or_none()
    if not subtask:
        raise HTTPException(status_code=404, detail="Subtask not found")
    
    await db.delete(subtask)
    await db.commit()
    return None

# Получение всех подзадач для указанной цели
@router.get("/goal/{goal_id}", response_model=List[SubTaskInDB])
async def get_subtasks_by_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Проверка, что цель принадлежит текущему пользователю
    result = await db.execute(select(Goal).where(Goal.id == goal_id, Goal.user_id == current_user.id))
    goal = result.scalar_one_or_none()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    # Получение всех подзадач цели
    result = await db.execute(select(SubTask).where(SubTask.goal_id == goal_id))
    subtasks = result.scalars().all()
    return subtasks