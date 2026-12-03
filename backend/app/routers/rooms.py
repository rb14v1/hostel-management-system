from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError

from app.auth import get_current_user, require_staff
from app.database import get_db, parse_object_id, serialize_doc
from app.models import RoomCreate, RoomUpdate

router = APIRouter(prefix="/rooms", tags=["Rooms"])


@router.get("")
def list_rooms(
    block: str | None = Query(default=None),
    room_type: str | None = Query(default=None),
    room_status: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    query: dict = {}
    if block and block != "All":
        query["block"] = block
    if room_type and room_type != "All":
        query["room_type"] = room_type
    if room_status and room_status != "All":
        query["status"] = room_status
    if search:
        query["$or"] = [
            {"room_number": {"$regex": search, "$options": "i"}},
            {"block": {"$regex": search, "$options": "i"}},
        ]

    rooms = [serialize_doc(r) for r in db.rooms.find(query).sort([("block", 1), ("room_number", 1)])]
    return {"items": rooms, "total": len(rooms)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_room(payload: RoomCreate, current_user: dict = Depends(require_staff)):
    db = get_db()
    doc = {
        "room_number": payload.room_number.strip().upper(),
        "block": payload.block.strip(),
        "floor": payload.floor,
        "room_type": payload.room_type,
        "capacity": payload.capacity,
        "occupied_beds": 0,
        "monthly_rent": float(payload.monthly_rent),
        "amenities": payload.amenities,
        "status": payload.status,
    }
    try:
        res = db.rooms.insert_one(doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Room {doc['room_number']} already exists",
        ) from exc
    return serialize_doc(db.rooms.find_one({"_id": res.inserted_id}))


@router.put("/{room_id}")
def update_room(room_id: str, payload: RoomUpdate, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(room_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid room ID")

    existing = db.rooms.find_one({"_id": oid})
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "capacity" in updates and updates["capacity"] < int(existing.get("occupied_beds", 0)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Capacity cannot be less than currently occupied beds",
        )

    if updates:
        db.rooms.update_one({"_id": oid}, {"$set": updates})
        # Refresh status if capacity changed and room isn't in Maintenance
        refreshed = db.rooms.find_one({"_id": oid})
        if refreshed and refreshed.get("status") != "Maintenance":
            occ = int(refreshed.get("occupied_beds", 0))
            cap = int(refreshed.get("capacity", 1))
            auto_status = "Full" if occ >= cap else "Available"
            if updates.get("status") is None and refreshed.get("status") != auto_status:
                db.rooms.update_one({"_id": oid}, {"$set": {"status": auto_status}})

    return serialize_doc(db.rooms.find_one({"_id": oid}))


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_room(room_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(room_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid room ID")

    room = db.rooms.find_one({"_id": oid})
    if room is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")

    if int(room.get("occupied_beds", 0)) > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete an occupied room. Reassign or check out residents first.",
        )
    db.rooms.delete_one({"_id": oid})
    return None
