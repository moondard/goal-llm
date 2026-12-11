from pydantic import BaseModel, EmailStr

# Схема регистрации пользователя
class UserCreate(BaseModel):
    email: EmailStr
    password: str

# Схема входа пользователя
class UserLogin(BaseModel):
    email: EmailStr
    password: str

# Схема ответа с данными пользователя (без пароля)
class UserOut(BaseModel):
    id: int
    email: EmailStr

    class Config:
        from_attributes = True