from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user, require_staff
from app.database import get_db, parse_object_id, serialize_doc
from app.models import VisitorCreate

router = APIRouter(prefix="/visitors", tags=["Visitors"])


@router.get("")
def list_visitors(
    visitor_status: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    query: dict = {}
    if visitor_status and visitor_status != "All":
        query["status"] = visitor_status
    if search:
        query["$or"] = [
            {"visitor_name": {"$regex": search, "$options": "i"}},
            {"student_name": {"$regex": search, "$options": "i"}},
            {"room_number": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}},
        ]

    items = [serialize_doc(v) for v in db.visitors.find(query).sort("check_in_time", -1)]
    return {"items": items, "total": len(items)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_visitor(payload: VisitorCreate, current_user: dict = Depends(require_staff)):
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "visitor_name": payload.visitor_name.strip(),
        "phone": payload.phone.strip(),
        "purpose": payload.purpose.strip(),
        "student_name": payload.student_name.strip(),
        "room_number": payload.room_number.strip().upper(),
        "check_in_time": now,
        "check_out_time": "",
        "status": "Inside",
    }
    res = db.visitors.insert_one(doc)
    return serialize_doc(db.visitors.find_one({"_id": res.inserted_id}))


@router.post("/{visitor_id}/checkout")
def checkout_visitor(visitor_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(visitor_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid visitor ID")

    visitor = db.visitors.find_one({"_id": oid})
    if visitor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visitor log not found")

    now = datetime.now(timezone.utc).isoformat()
    db.visitors.update_one(
        {"_id": oid},
        {"$set": {"status": "Checked Out", "check_out_time": now}},
    )
    return serialize_doc(db.visitors.find_one({"_id": oid}))


@router.delete("/{visitor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_visitor(visitor_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(visitor_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid visitor ID")
    res = db.visitors.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Visitor log not found")
    return None
