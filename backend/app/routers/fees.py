from datetime import date, datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_user, require_staff
from app.database import get_db, parse_object_id, serialize_doc
from app.models import FeeCreate, FeeGenerateRequest, FeePayRequest

router = APIRouter(prefix="/fees", tags=["Fees"])


def _next_invoice_no(db) -> str:
    count = db.fees.count_documents({}) + 1
    suffix = uuid.uuid4().hex[:4].upper()
    return f"INV-{datetime.now(timezone.utc).year}-{count:04d}-{suffix}"


@router.get("")
def list_fees(
    fee_status: str | None = Query(default=None, alias="status"),
    month: str | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    query: dict = {}
    if fee_status and fee_status != "All":
        query["status"] = fee_status
    if month and month != "All":
        query["month"] = month
    if search:
        query["$or"] = [
            {"invoice_no": {"$regex": search, "$options": "i"}},
            {"student_name": {"$regex": search, "$options": "i"}},
            {"room_number": {"$regex": search, "$options": "i"}},
        ]

    # Students see only their own invoices if matched by email
    if current_user.get("role") == "student":
        student = db.students.find_one({"email": current_user.get("email")})
        if student:
            query["student_id"] = str(student["_id"])
        else:
            return {"items": [], "total": 0, "summary": {"paid": 0, "pending": 0, "overdue": 0}}

    items = [serialize_doc(f) for f in db.fees.find(query).sort("due_date", -1)]
    paid = sum(float(i.get("amount", 0)) for i in items if i.get("status") == "Paid")
    pending = sum(float(i.get("amount", 0)) for i in items if i.get("status") == "Pending")
    overdue = sum(float(i.get("amount", 0)) for i in items if i.get("status") == "Overdue")
    return {
        "items": items,
        "total": len(items),
        "summary": {
            "paid": round(paid, 2),
            "pending": round(pending, 2),
            "overdue": round(overdue, 2),
        },
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_fee(payload: FeeCreate, current_user: dict = Depends(require_staff)):
    db = get_db()
    s_oid = parse_object_id(payload.student_id)
    if s_oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid student ID")
    student = db.students.find_one({"_id": s_oid})
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    doc = {
        "invoice_no": _next_invoice_no(db),
        "student_id": payload.student_id,
        "student_code": student.get("student_code", ""),
        "student_name": student.get("full_name", ""),
        "room_number": student.get("room_number", "Unassigned"),
        "month": payload.month.strip(),
        "amount": float(payload.amount),
        "due_date": payload.due_date.strip(),
        "paid_date": payload.paid_date.strip() if payload.status == "Paid" else "",
        "payment_method": payload.payment_method.strip() if payload.status == "Paid" else "",
        "status": payload.status,
        "notes": payload.notes.strip(),
    }
    res = db.fees.insert_one(doc)
    return serialize_doc(db.fees.find_one({"_id": res.inserted_id}))


@router.post("/generate")
def generate_monthly_fees(payload: FeeGenerateRequest, current_user: dict = Depends(require_staff)):
    db = get_db()
    month = payload.month.strip()
    due_date = payload.due_date.strip()
    active_students = list(db.students.find({"status": "Active", "room_id": {"$ne": None}}))

    created_count = 0
    skipped_count = 0
    for s in active_students:
        sid = str(s["_id"])
        existing = db.fees.find_one({"student_id": sid, "month": month})
        if existing is not None:
            skipped_count += 1
            continue
        amount = float(s.get("monthly_fee", 0))
        if amount <= 0:
            skipped_count += 1
            continue
        db.fees.insert_one(
            {
                "invoice_no": _next_invoice_no(db),
                "student_id": sid,
                "student_code": s.get("student_code", ""),
                "student_name": s.get("full_name", ""),
                "room_number": s.get("room_number", ""),
                "month": month,
                "amount": amount,
                "due_date": due_date,
                "paid_date": "",
                "payment_method": "",
                "status": "Pending",
                "notes": f"Monthly hostel rent for {month}",
            }
        )
        created_count += 1

    return {"created": created_count, "skipped": skipped_count, "month": month}


@router.post("/{fee_id}/pay")
def mark_fee_paid(
    fee_id: str,
    payload: FeePayRequest,
    current_user: dict = Depends(require_staff),
):
    db = get_db()
    oid = parse_object_id(fee_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid fee ID")

    fee = db.fees.find_one({"_id": oid})
    if fee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")

    paid_date = payload.paid_date or date.today().isoformat()
    db.fees.update_one(
        {"_id": oid},
        {
            "$set": {
                "status": "Paid",
                "payment_method": payload.payment_method,
                "paid_date": paid_date,
                "notes": payload.notes or fee.get("notes", ""),
            }
        },
    )
    return serialize_doc(db.fees.find_one({"_id": oid}))


@router.delete("/{fee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_fee(fee_id: str, current_user: dict = Depends(require_staff)):
    db = get_db()
    oid = parse_object_id(fee_id)
    if oid is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid fee ID")
    res = db.fees.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")
    return None
