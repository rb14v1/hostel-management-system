from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user, require_staff
from app.database import get_db, parse_object_id, serialize_doc
from app.models import NoticeCreate

router = APIRouter(prefix="/notices", tags=["Notices"])


@router.get("")
def list_notices(current_user: dict = Depends(get_current_user)):
    db = get_db()
    items = [serialize_doc(n) for n in db.notices.find().sort([("pinned", -1), ("created_at", -1)])]
    return {"items": items, "total": len(items)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_notice(payload: NoticeCreate, current_user: dict = Depends(require_staff)):
    db = get_db()
    doc = {
        "title": payload.title.strip(),
        "category": payload.category,
        "content": payload.content.strip(),
        "pinned": payload.pinned,
        "author": current_user.get("full_name", "Hostel Admin"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = db.notices.insert_one(doc)
    return serialize_doc(db.notices.find_one({"_id": res.inserted_id}))


@router.post("/{notice_id}/toggle-pin")
def toggle_pin_notice(notice_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(notice_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid notice ID")
    notice = db.notices.find_one({"_id": oid})
    if notice is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")
    db.notices.update_one({"_id": oid}, {"$set": {"pinned": not bool(notice.get("pinned", False))}})
    return serialize_doc(db.notices.find_one({"_id": oid}))


@router.delete("/{notice_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notice(notice_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(notice_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid notice ID")
    res = db.notices.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")
    return None
