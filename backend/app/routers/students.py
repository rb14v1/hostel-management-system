from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError

from app.auth import get_current_user, require_staff
from app.database import get_db, parse_object_id, serialize_doc
from app.models import StudentCreate, StudentUpdate
from app.services.room_sync import sync_room_occupancy

router = APIRouter(prefix="/students", tags=["Students"])


def _validate_room_assignment(db, room_id: str | None, exclude_student_oid=None):
    if not room_id:
        return None, "", 0.0
    room_oid = parse_object_id(room_id)
    if room_oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid room ID")
    room = db.rooms.find_one({"_id": room_oid})
    if room is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned room not found")
    if room.get("status") == "Maintenance":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Room {room['room_number']} is currently under maintenance",
        )

    count_query: dict = {"room_id": room_id, "status": "Active"}
    if exclude_student_oid is not None:
        count_query["_id"] = {"$ne": exclude_student_oid}
    current_occ = db.students.count_documents(count_query)
    if current_occ >= int(room.get("capacity", 0)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Room {room['room_number']} is already at full capacity",
        )
    return room_id, room["room_number"], float(room.get("monthly_rent", 0))


@router.get("")
def list_students(
    student_status: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    query: dict = {}
    if student_status and student_status != "All":
        query["status"] = student_status
    if search:
        query["$or"] = [
            {"full_name": {"$regex": search, "$options": "i"}},
            {"student_code": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"room_number": {"$regex": search, "$options": "i"}},
            {"department": {"$regex": search, "$options": "i"}},
        ]

    items = [serialize_doc(s) for s in db.students.find(query).sort("full_name", 1)]
    return {"items": items, "total": len(items)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_student(payload: StudentCreate, current_user: dict = Depends(require_staff)):
    db = get_db()
    room_id = payload.room_id if payload.status == "Active" else payload.room_id
    validated_room_id, room_number, monthly_fee = (None, "", 0.0)
    if room_id:
        if payload.status == "Active":
            validated_room_id, room_number, monthly_fee = _validate_room_assignment(db, room_id)
        else:
            room_oid = parse_object_id(room_id)
            room = db.rooms.find_one({"_id": room_oid}) if room_oid else None
            if room:
                validated_room_id = room_id
                room_number = room["room_number"]
                monthly_fee = float(room.get("monthly_rent", 0))

    doc = {
        "student_code": payload.student_code.strip().upper(),
        "full_name": payload.full_name.strip(),
        "email": payload.email.strip().lower(),
        "phone": payload.phone.strip(),
        "department": payload.department.strip(),
        "year_of_study": payload.year_of_study.strip(),
        "guardian_name": payload.guardian_name.strip(),
        "guardian_phone": payload.guardian_phone.strip(),
        "room_id": validated_room_id,
        "room_number": room_number,
        "bed_number": payload.bed_number.strip(),
        "check_in_date": payload.check_in_date.strip(),
        "status": payload.status,
        "monthly_fee": monthly_fee,
    }
    try:
        res = db.students.insert_one(doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Student ID or email already exists",
        ) from exc

    if validated_room_id:
        sync_room_occupancy(db, validated_room_id)

    return serialize_doc(db.students.find_one({"_id": res.inserted_id}))


@router.put("/{student_id}")
def update_student(
    student_id: str,
    payload: StudentUpdate,
    current_user: dict = Depends(require_staff),
):
    db = get_db()
    oid = parse_object_id(student_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid student ID")

    existing = db.students.find_one({"_id": oid})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    old_room_id = existing.get("room_id")
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    new_status = updates.get("status", existing.get("status"))
    target_room_id = updates.get("room_id", old_room_id)

    if new_status == "Checked-Out":
        updates["room_id"] = None
        updates["room_number"] = ""
        updates["bed_number"] = ""
        updates["monthly_fee"] = 0.0
    elif target_room_id:
        if new_status == "Active":
            v_id, r_num, fee = _validate_room_assignment(db, target_room_id, exclude_student_oid=oid)
            updates["room_id"] = v_id
            updates["room_number"] = r_num
            updates["monthly_fee"] = fee
        else:
            room_oid = parse_object_id(target_room_id)
            room = db.rooms.find_one({"_id": room_oid}) if room_oid else None
            if room:
                updates["room_id"] = target_room_id
                updates["room_number"] = room["room_number"]
                updates["monthly_fee"] = float(room.get("monthly_rent", 0))
    elif "room_id" in updates and not updates["room_id"]:
        updates["room_id"] = None
        updates["room_number"] = ""
        updates["monthly_fee"] = 0.0

    if "email" in updates and updates["email"]:
        updates["email"] = updates["email"].strip().lower()

    try:
        if updates:
            db.students.update_one({"_id": oid}, {"$set": updates})
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already belongs to another student",
        ) from exc

    if old_room_id:
        sync_room_occupancy(db, old_room_id)
    new_room_id = updates.get("room_id")
    if new_room_id and new_room_id != old_room_id:
        sync_room_occupancy(db, new_room_id)

    return serialize_doc(db.students.find_one({"_id": oid}))


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(student_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(student_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid student ID")

    existing = db.students.find_one({"_id": oid})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    room_id = existing.get("room_id")
    db.students.delete_one({"_id": oid})
    if room_id:
        sync_room_occupancy(db, room_id)
    return None
