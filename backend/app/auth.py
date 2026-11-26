import os
import hashlib
import hmac
from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
try:
    import jwt
    JWTError = jwt.PyJWTError
except ImportError:
    from jose import JWTError, jwt
from backend.app.config import settings
from backend.app.database import get_collection

security = HTTPBearer()

def hash_password(password: str) -> str:
    salt = "bugsage_salt_" + settings.SECRET_KEY[:8]
    hashed = hashlib.sha256((salt + password).encode()).hexdigest()
    return f"sha256${salt}${hashed}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not hashed_password:
        return False
    parts = hashed_password.split("$")
    if len(parts) == 3 and parts[0] == "sha256":
        salt = parts[1]
        expected = hashlib.sha256((salt + plain_password).encode()).hexdigest()
        return hmac.compare_digest(parts[2], expected)
    # Direct hash fallback
    return hmac.compare_digest(hash_password(plain_password), hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    users_col = get_collection("users")
    user = users_col.find_one({"email": email})
    if user is None:
        raise credentials_exception
    return user
