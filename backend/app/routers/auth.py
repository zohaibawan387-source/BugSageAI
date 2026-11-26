from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime
import uuid
from backend.app.models import UserRegister, UserLogin, UserResponse, Token
from backend.app.database import get_collection
from backend.app.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=Token)
def register(user_in: UserRegister):
    users_col = get_collection("users")
    existing = users_col.find_one({"email": user_in.email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    user_id = str(uuid.uuid4())
    now_iso = datetime.utcnow().isoformat()
    new_user = {
        "id": user_id,
        "name": user_in.name,
        "email": user_in.email,
        "password": hash_password(user_in.password),
        "role": user_in.role,
        "created_at": now_iso
    }
    users_col.insert_one(new_user)

    user_resp = UserResponse(
        id=user_id,
        name=user_in.name,
        email=user_in.email,
        role=user_in.role,
        created_at=now_iso
    )
    token = create_access_token(data={"sub": user_in.email, "role": user_in.role})
    return Token(access_token=token, user=user_resp)

@router.post("/login", response_model=Token)
def login(creds: UserLogin):
    users_col = get_collection("users")
    user = users_col.find_one({"email": creds.email})
    if not user or not verify_password(creds.password, user.get("password", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password credentials."
        )

    user_resp = UserResponse(
        id=str(user.get("id", "")),
        name=user.get("name", "User"),
        email=user.get("email", ""),
        role=user.get("role", "engineer"),
        created_at=user.get("created_at", datetime.utcnow().isoformat())
    )
    token = create_access_token(data={"sub": user.get("email"), "role": user.get("role")})
    return Token(access_token=token, user=user_resp)

@router.get("/me", response_model=UserResponse)
def get_current_profile(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=str(current_user.get("id", "")),
        name=current_user.get("name", ""),
        email=current_user.get("email", ""),
        role=current_user.get("role", "engineer"),
        created_at=current_user.get("created_at", "")
    )
