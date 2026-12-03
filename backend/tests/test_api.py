import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.database import get_client, init_indexes, set_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client():
    test_db_name = f"{settings.database_name}_test"
    mongo_client = get_client()
    mongo_client.drop_database(test_db_name)
    test_db = mongo_client[test_db_name]
    set_db(test_db)
    init_indexes(test_db)
    seed_database(test_db)

    with TestClient(app) as tc:
        yield tc

    mongo_client.drop_database(test_db_name)


def _login(client: TestClient, email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_login(client: TestClient):
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    headers = _login(client, "admin@havendesk.edu", "admin123")
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["role"] == "admin"


def test_dashboard_stats_and_room_student_occupancy_sync(client: TestClient):
    headers = _login(client, "admin@havendesk.edu", "admin123")

    stats = client.get("/api/dashboard/stats", headers=headers)
    assert stats.status_code == 200
    kpis = stats.json()["kpis"]
    assert kpis["total_rooms"] == 12
    assert kpis["active_students"] == 13

    # Create a new Single room
    r_resp = client.post(
        "/api/rooms",
        headers=headers,
        json={
            "room_number": "C-301",
            "block": "Block C",
            "floor": 3,
            "room_type": "Single",
            "capacity": 1,
            "monthly_rent": 12000,
            "amenities": ["AC", "Wi-Fi"],
            "status": "Available",
        },
    )
    assert r_resp.status_code == 201
    room = r_resp.json()
    assert room["occupied_beds"] == 0

    # Assign a new student to C-301 -> room should become Full (occupied_beds = 1)
    s_resp = client.post(
        "/api/students",
        headers=headers,
        json={
            "student_code": "STU-2001",
            "full_name": "Karan Kapoor",
            "email": "karan.kapoor@havendesk.edu",
            "phone": "+91 98111 90001",
            "department": "Robotics",
            "year_of_study": "2nd Year",
            "room_id": room["id"],
            "bed_number": "Bed 1",
            "check_in_date": "2026-12-03",
            "status": "Active",
        },
    )
    assert s_resp.status_code == 201
    student = s_resp.json()
    assert student["room_number"] == "C-301"
    assert student["monthly_fee"] == 12000.0

    rooms_list = client.get("/api/rooms?search=C-301", headers=headers).json()["items"]
    assert rooms_list[0]["occupied_beds"] == 1
    assert rooms_list[0]["status"] == "Full"

    # Attempting to assign a second student to full C-301 must fail with 400
    s2_resp = client.post(
        "/api/students",
        headers=headers,
        json={
            "student_code": "STU-2002",
            "full_name": "Tanvi Bhat",
            "email": "tanvi.bhat@havendesk.edu",
            "phone": "+91 98111 90002",
            "department": "Physics",
            "year_of_study": "1st Year",
            "room_id": room["id"],
            "bed_number": "Bed 2",
            "check_in_date": "2026-12-03",
            "status": "Active",
        },
    )
    assert s2_resp.status_code == 400

    # Check out Karan Kapoor -> C-301 becomes Available again
    upd = client.put(f"/api/students/{student['id']}", headers=headers, json={"status": "Checked-Out"})
    assert upd.status_code == 200
    rooms_after = client.get("/api/rooms?search=C-301", headers=headers).json()["items"]
    assert rooms_after[0]["occupied_beds"] == 0
    assert rooms_after[0]["status"] == "Available"


def test_fees_generate_and_pay_workflow(client: TestClient):
    headers = _login(client, "warden@havendesk.edu", "warden123")
    gen = client.post(
        "/api/fees/generate",
        headers=headers,
        json={"month": "2027-01", "due_date": "2027-01-05"},
    )
    assert gen.status_code == 200
    assert gen.json()["created"] == 13

    fees = client.get("/api/fees?month=2027-01", headers=headers).json()["items"]
    assert len(fees) == 13
    first_fee = fees[0]
    assert first_fee["status"] == "Pending"

    paid = client.post(
        f"/api/fees/{first_fee['id']}/pay",
        headers=headers,
        json={"payment_method": "UPI"},
    )
    assert paid.status_code == 200
    assert paid.json()["status"] == "Paid"


def test_complaints_visitors_and_rbac(client: TestClient):
    student_headers = _login(client, "student@havendesk.edu", "student123")
    staff_headers = _login(client, "admin@havendesk.edu", "admin123")

    # Student can submit a complaint
    c_resp = client.post(
        "/api/complaints",
        headers=student_headers,
        json={
            "title": "Desk lamp flickering",
            "category": "Electrical",
            "priority": "Medium",
            "room_number": "A-101",
            "reported_by": "Aarav Sharma",
            "description": "LED desk lamp flickers intermittently.",
        },
    )
    assert c_resp.status_code == 201
    ticket = c_resp.json()

    # Student cannot update complaint status
    forbidden = client.put(
        f"/api/complaints/{ticket['id']}",
        headers=student_headers,
        json={"status": "Resolved"},
    )
    assert forbidden.status_code == 403

    # Staff can resolve it
    resolved = client.put(
        f"/api/complaints/{ticket['id']}",
        headers=staff_headers,
        json={"status": "Resolved", "assigned_to": "Electrician Team"},
    )
    assert resolved.status_code == 200
    assert resolved.json()["status"] == "Resolved"

    # Visitor check-in & check-out
    v_resp = client.post(
        "/api/visitors",
        headers=staff_headers,
        json={
            "visitor_name": "Sneha Patel",
            "phone": "+91 98980 43210",
            "purpose": "Family visit",
            "student_name": "Meera Patel",
            "room_number": "A-201",
        },
    )
    assert v_resp.status_code == 201
    visitor_id = v_resp.json()["id"]

    v_out = client.post(f"/api/visitors/{visitor_id}/checkout", headers=staff_headers)
    assert v_out.status_code == 200
    assert v_out.json()["status"] == "Checked Out"
