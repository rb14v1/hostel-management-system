from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.auth import create_access_token, get_current_user, hash_password, verify_password
from app.database import get_db, serialize_doc
from app.models import LoginRequest, RegisterRequest

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login")
def login(payload: LoginRequest):
    db = get_db()
    email = payload.email.strip().lower()
    user = db.users.find_one({"email": email})
    if user is None or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    user_data = serialize_doc(user)
    assert user_data is not None
    user_data.pop("password_hash", None)
    token = create_access_token({"sub": user_data["id"], "role": user_data["role"]})
    return {"access_token": token, "token_type": "bearer", "user": user_data}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    db = get_db()
    doc = {
        "full_name": payload.full_name.strip(),
        "email": payload.email.strip().lower(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        res = db.users.insert_one(doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from exc

    created = serialize_doc(db.users.find_one({"_id": res.inserted_id}))
    assert created is not None
    created.pop("password_hash", None)
    token = create_access_token({"sub": created["id"], "role": created["role"]})
    return {"access_token": token, "token_type": "bearer", "user": created}


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return current_user
