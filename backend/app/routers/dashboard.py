from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.database import get_db, serialize_doc

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    db = get_db()

    rooms = list(db.rooms.find())
    total_rooms = len(rooms)
    total_beds = sum(int(r.get("capacity", 0)) for r in rooms)
    occupied_beds = sum(int(r.get("occupied_beds", 0)) for r in rooms)
    available_beds = max(0, total_beds - occupied_beds)
    maintenance_rooms = sum(1 for r in rooms if r.get("status") == "Maintenance")
    occupancy_rate = round((occupied_beds / total_beds * 100), 1) if total_beds > 0 else 0.0

    # Block breakdown
    block_map: dict[str, dict] = {}
    for r in rooms:
        blk = r.get("block", "Block A")
        entry = block_map.setdefault(
            blk,
            {"block": blk, "rooms": 0, "capacity": 0, "occupied": 0},
        )
        entry["rooms"] += 1
        entry["capacity"] += int(r.get("capacity", 0))
        entry["occupied"] += int(r.get("occupied_beds", 0))
    blocks = sorted(block_map.values(), key=lambda x: x["block"])

    active_students = db.students.count_documents({"status": "Active"})
    total_students = db.students.count_documents({})

    fees = list(db.fees.find())
    collected_revenue = sum(float(f.get("amount", 0)) for f in fees if f.get("status") == "Paid")
    pending_revenue = sum(
        float(f.get("amount", 0)) for f in fees if f.get("status") in ("Pending", "Overdue")
    )
    overdue_count = sum(1 for f in fees if f.get("status") == "Overdue")

    open_complaints = db.complaints.count_documents({"status": {"$in": ["Open", "In Progress"]}})
    urgent_complaints = db.complaints.count_documents(
        {"status": {"$in": ["Open", "In Progress"]}, "priority": {"$in": ["High", "Urgent"]}}
    )
    visitors_inside = db.visitors.count_documents({"status": "Inside"})

    recent_complaints = [
        serialize_doc(c) for c in db.complaints.find().sort("created_at", -1).limit(5)
    ]
    recent_payments = [
        serialize_doc(f) for f in db.fees.find({"status": "Paid"}).sort("paid_date", -1).limit(5)
    ]
    pinned_notices = [
        serialize_doc(n) for n in db.notices.find().sort([("pinned", -1), ("created_at", -1)]).limit(4)
    ]

    return {
        "kpis": {
            "total_rooms": total_rooms,
            "total_beds": total_beds,
            "occupied_beds": occupied_beds,
            "available_beds": available_beds,
            "occupancy_rate": occupancy_rate,
            "maintenance_rooms": maintenance_rooms,
            "active_students": active_students,
            "total_students": total_students,
            "collected_revenue": round(collected_revenue, 2),
            "pending_revenue": round(pending_revenue, 2),
            "overdue_count": overdue_count,
            "open_complaints": open_complaints,
            "urgent_complaints": urgent_complaints,
            "visitors_inside": visitors_inside,
        },
        "blocks": blocks,
        "recent_complaints": recent_complaints,
        "recent_payments": recent_payments,
        "notices": pinned_notices,
    }
