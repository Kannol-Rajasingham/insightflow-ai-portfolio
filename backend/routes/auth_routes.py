from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints
from fastapi import APIRouter, HTTPException, Request

from services.auth_service import authenticate_user, create_access_token, register_user
from services.rate_limits import limiter

router = APIRouter(prefix="/auth", tags=["Auth"])
Email = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=3, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$"),
]


class RegisterRequest(BaseModel):
    email: Email
    password: str = Field(min_length=8, max_length=128)
    name: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] | None = None


class LoginRequest(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=128)


@router.post("/register")
@limiter.limit("10/minute")
def register(request: Request, payload: RegisterRequest):
    try:
        email = payload.email.lower()
        user_id = register_user(email=email, password=payload.password, name=payload.name)
        user = {"id": user_id, "email": email, "name": payload.name or "User"}
        return {"user": user, "message": "User registered successfully."}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail={"error": "VALIDATION_ERROR", "message": str(exc)})


@router.post("/login")
@limiter.limit("20/minute")
def login(request: Request, payload: LoginRequest):
    user = authenticate_user(email=str(payload.email), password=payload.password)
    if not user:
        raise HTTPException(status_code=401, detail={"error": "AUTH_FAILED", "message": "Invalid credentials"})

    token = create_access_token(str(user.get("_id")))
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user.get("_id")),
            "email": user.get("email"),
            "name": user.get("name") or user.get("email"),
        },
    }
