from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user, require_staff
from app.database import get_db, parse_object_id, serialize_doc
from app.models import ComplaintCreate, ComplaintUpdate

router = APIRouter(prefix="/complaints", tags=["Complaints"])


@router.get("")
def list_complaints(
    complaint_status: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    query: dict = {}
    if complaint_status and complaint_status != "All":
        query["status"] = complaint_status
    if priority and priority != "All":
        query["priority"] = priority
    if category and category != "All":
        query["category"] = category
    if search:
        query["$or"] = [
            {"ticket_no": {"$regex": search, "$options": "i"}},
            {"title": {"$regex": search, "$options": "i"}},
            {"room_number": {"$regex": search, "$options": "i"}},
            {"reported_by": {"$regex": search, "$options": "i"}},
        ]

    items = [serialize_doc(c) for c in db.complaints.find(query).sort("created_at", -1)]
    return {"items": items, "total": len(items)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_complaint(payload: ComplaintCreate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    now = datetime.now(timezone.utc).isoformat()
    ticket_no = f"TKT-{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "ticket_no": ticket_no,
        "title": payload.title.strip(),
        "category": payload.category,
        "priority": payload.priority,
        "room_number": payload.room_number.strip().upper(),
        "reported_by": payload.reported_by.strip(),
        "description": payload.description.strip(),
        "status": "Open",
        "assigned_to": "Unassigned",
        "created_at": now,
        "updated_at": now,
    }
    res = db.complaints.insert_one(doc)
    return serialize_doc(db.complaints.find_one({"_id": res.inserted_id}))


@router.put("/{complaint_id}")
def update_complaint(
    complaint_id: str,
    payload: ComplaintUpdate,
    current_user: dict = Depends(require_staff),
):
    db = get_db()
    oid = parse_object_id(complaint_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid ticket ID")

    existing = db.complaints.find_one({"_id": oid})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")

    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    db.complaints.update_one({"_id": oid}, {"$set": updates})
    return serialize_doc(db.complaints.find_one({"_id": oid}))


@router.delete("/{complaint_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_complaint(complaint_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(complaint_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid ticket ID")
    res = db.complaints.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")
    return None
