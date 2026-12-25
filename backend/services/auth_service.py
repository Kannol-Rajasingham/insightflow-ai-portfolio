import base64
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from pymongo.errors import DuplicateKeyError

from uploads.user_repository import create_user, get_user_by_email, get_user_by_id

JWT_SECRET = os.getenv("JWT_SECRET", "").strip()
if len(JWT_SECRET.encode()) < 32 or JWT_SECRET in {
    "change-me-to-a-long-random-secret", "development-secret-change-me-in-production",
}:
    if os.getenv("APP_ENV", "development") == "production":
        raise RuntimeError("Configure a random JWT_SECRET of at least 32 bytes before starting production.")
    JWT_SECRET = secrets.token_urlsafe(48)
JWT_ALGO = "HS256"
ACCESS_TOKEN_EXPIRES_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRES_MINUTES", "60"))


def _hash_password(password: str, salt: bytes = None):
    if salt is None:
        salt = hashlib.sha256(os.urandom(16)).digest()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100000)
    return base64.b64encode(salt + dk).decode("utf-8")


def _verify_password(password: str, stored: str):
    try:
        data = base64.b64decode(stored.encode("utf-8"))
        salt = data[:32]
        dk = data[32:]
        new_dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100000)
        return hmac.compare_digest(new_dk, dk)
    except Exception:
        return False


def register_user(email: str, password: str, name: str = None):
    existing = get_user_by_email(email)
    if existing:
        raise ValueError("Email already registered")

    pwd_hash = _hash_password(password)
    user_doc = {"email": email, "normalized_email": email.lower(), "password_hash": pwd_hash, "name": name}
    try:
        res = create_user(user_doc)
    except DuplicateKeyError as exc:
        raise ValueError("Email already registered") from exc
    return str(res.inserted_id)


def authenticate_user(email: str, password: str):
    user = get_user_by_email(email)
    if not user:
        return None
    if not _verify_password(password, user.get("password_hash", "")):
        return None
    return user


def create_access_token(user_id: str):
    now = datetime.now(timezone.utc)
    exp = now + timedelta(minutes=ACCESS_TOKEN_EXPIRES_MINUTES)
    payload = {"sub": str(user_id), "exp": int(exp.timestamp()), "iat": int(now.timestamp())}
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)
    return token


def decode_access_token(token: str):
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO], options={"require": ["sub", "exp", "iat"]})
    except jwt.InvalidTokenError:
        return None


def get_user_by_token(token: str):
    payload = decode_access_token(token)
    if not payload:
        return None
    user_id = payload.get("sub")
    return get_user_by_id(user_id)
