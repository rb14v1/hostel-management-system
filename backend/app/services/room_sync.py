from pymongo.database import Database

from app.database import parse_object_id


def sync_room_occupancy(db: Database, room_id_str: str | None) -> None:
    """Recalculate occupied_beds and status for a room from active residents."""
    if not room_id_str:
        return
    oid = parse_object_id(room_id_str)
    if oid is None:
        return
    room = db.rooms.find_one({"_id": oid})
    if room is None:
        return

    active_count = db.students.count_documents({"room_id": room_id_str, "status": "Active"})
    capacity = int(room.get("capacity", 1))
    current_status = room.get("status", "Available")

    if current_status == "Maintenance":
        new_status = "Maintenance"
    elif active_count >= capacity:
        new_status = "Full"
    else:
        new_status = "Available"

    db.rooms.update_one(
        {"_id": oid},
        {"$set": {"occupied_beds": active_count, "status": new_status}},
    )
