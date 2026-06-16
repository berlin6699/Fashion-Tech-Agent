from fastapi import APIRouter

from app.models.schemas import AuthResponse, LoginRequest, RegisterRequest, User
from app.services.ai_layout_service import get_current_user, login_user, register_user


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=AuthResponse)
async def login(request: LoginRequest) -> AuthResponse:
    return login_user(request)


@router.post("/register", response_model=AuthResponse)
async def register(request: RegisterRequest) -> AuthResponse:
    return register_user(request)


@router.get("/me", response_model=User)
async def me() -> User:
    return get_current_user()


@router.post("/logout")
async def logout() -> dict[str, str]:
    return {"status": "ok"}
