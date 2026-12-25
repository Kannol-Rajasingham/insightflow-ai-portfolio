from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from services.auth_service import get_user_by_token

security = HTTPBearer(auto_error=False)


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail={"error": "AUTH_REQUIRED", "message": "Authentication required."},
        )

    token = credentials.credentials
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(
            status_code=401,
            detail={"error": "INVALID_TOKEN", "message": "Authentication token is invalid or expired."},
        )

    return user

