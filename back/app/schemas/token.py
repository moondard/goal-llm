from pydantic import BaseModel

# Схема для ответа с JWT-токеном
class Token(BaseModel):
    access_token: str
    token_type: str

# Схема для хранения данных из JWT-токена
class TokenData(BaseModel):
    user_id: int | None = None