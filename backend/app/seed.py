from datetime import datetime, timedelta, timezone
from pymongo.database import Database

from app.auth import hash_password
from app.services.room_sync import sync_room_occupancy


def seed_database(db: Database) -> None:
    """Populate realistic Indian hostel demo data if the database has no users yet."""
    if db.users.count_documents({}) > 0:
        return

    now = datetime.now(timezone.utc)

    # 1. Users
    db.users.insert_many(
        [
            {
                "full_name": "Dr. Sunita Deshmukh",
                "email": "admin@havendesk.edu",
                "password_hash": hash_password("admin123"),
                "role": "admin",
                "created_at": now.isoformat(),
            },
            {
                "full_name": "Vikramaditya Rao",
                "email": "warden@havendesk.edu",
                "password_hash": hash_password("warden123"),
                "role": "warden",
                "created_at": now.isoformat(),
            },
            {
                "full_name": "Aarav Sharma",
                "email": "student@havendesk.edu",
                "password_hash": hash_password("student123"),
                "role": "student",
                "created_at": now.isoformat(),
            },
        ]
    )

    # 2. Rooms across Block A (North), Block B (East), Block C (Scholars) - Monthly Rent in INR (₹)
    rooms_seed = [
        {
            "room_number": "A-101",
            "block": "Block A",
            "floor": 1,
            "room_type": "Single",
            "capacity": 1,
            "occupied_beds": 0,
            "monthly_rent": 11500.0,
            "amenities": ["AC", "Attached Bath", "Study Desk", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "A-102",
            "block": "Block A",
            "floor": 1,
            "room_type": "Double",
            "capacity": 2,
            "occupied_beds": 0,
            "monthly_rent": 8500.0,
            "amenities": ["AC", "Balcony", "Study Desk", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "A-201",
            "block": "Block A",
            "floor": 2,
            "room_type": "Double",
            "capacity": 2,
            "occupied_beds": 0,
            "monthly_rent": 8800.0,
            "amenities": ["AC", "Attached Bath", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "A-202",
            "block": "Block A",
            "floor": 2,
            "room_type": "Triple",
            "capacity": 3,
            "occupied_beds": 0,
            "monthly_rent": 6200.0,
            "amenities": ["Fan", "Shared Bath", "Wardrobe", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "B-101",
            "block": "Block B",
            "floor": 1,
            "room_type": "Double",
            "capacity": 2,
            "occupied_beds": 0,
            "monthly_rent": 8000.0,
            "amenities": ["AC", "Study Desk", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "B-102",
            "block": "Block B",
            "floor": 1,
            "room_type": "Triple",
            "capacity": 3,
            "occupied_beds": 0,
            "monthly_rent": 6000.0,
            "amenities": ["Fan", "Balcony", "Wardrobe", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "B-201",
            "block": "Block B",
            "floor": 2,
            "room_type": "Dormitory",
            "capacity": 4,
            "occupied_beds": 0,
            "monthly_rent": 4800.0,
            "amenities": ["Lockers", "Shared Bath", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "B-202",
            "block": "Block B",
            "floor": 2,
            "room_type": "Double",
            "capacity": 2,
            "occupied_beds": 0,
            "monthly_rent": 8000.0,
            "amenities": ["AC", "Study Desk", "Wi-Fi"],
            "status": "Maintenance",
        },
        {
            "room_number": "C-101",
            "block": "Block C",
            "floor": 1,
            "room_type": "Single",
            "capacity": 1,
            "occupied_beds": 0,
            "monthly_rent": 12500.0,
            "amenities": ["AC", "Attached Bath", "Mini Fridge", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "C-102",
            "block": "Block C",
            "floor": 1,
            "room_type": "Double",
            "capacity": 2,
            "occupied_beds": 0,
            "monthly_rent": 9200.0,
            "amenities": ["AC", "Attached Bath", "Balcony", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "C-201",
            "block": "Block C",
            "floor": 2,
            "room_type": "Single",
            "capacity": 1,
            "occupied_beds": 0,
            "monthly_rent": 12500.0,
            "amenities": ["AC", "Attached Bath", "Study Desk", "Wi-Fi"],
            "status": "Available",
        },
        {
            "room_number": "C-202",
            "block": "Block C",
            "floor": 2,
            "room_type": "Triple",
            "capacity": 3,
            "occupied_beds": 0,
            "monthly_rent": 6800.0,
            "amenities": ["AC", "Wardrobe", "Wi-Fi"],
            "status": "Available",
        },
    ]
    room_result = db.rooms.insert_many(rooms_seed)
    room_docs = {
        r["room_number"]: (str(oid), r["monthly_rent"])
        for oid, r in zip(room_result.inserted_ids, rooms_seed)
    }

    # 3. Students / Residents (Indian names & +91 mobile numbers)
    students_seed = [
        ("STU-1001", "Aarav Sharma", "student@havendesk.edu", "+91 98201 44101", "Computer Science", "3rd Year", "Rajesh Sharma", "+91 98201 88101", "A-101", "Bed 1", "2026-08-15", "Active"),
        ("STU-1002", "Ananya Iyer", "ananya.iyer@havendesk.edu", "+91 98450 22102", "Electrical Engineering", "2nd Year", "Subramanian Iyer", "+91 98450 77102", "A-102", "Bed A", "2026-08-16", "Active"),
        ("STU-1003", "Rohan Kulkarni", "rohan.k@havendesk.edu", "+91 97654 33103", "Mechanical Engineering", "4th Year", "Prakash Kulkarni", "+91 97654 66103", "A-102", "Bed B", "2026-08-16", "Active"),
        ("STU-1004", "Meera Patel", "meera.patel@havendesk.edu", "+91 98980 55104", "Architecture", "3rd Year", "Neha Patel", "+91 98980 99104", "A-201", "Bed A", "2026-08-18", "Active"),
        ("STU-1005", "Kabir Malhotra", "kabir.m@havendesk.edu", "+91 98111 41105", "Data Science", "1st Year", "Sanjay Malhotra", "+91 98111 81105", "A-202", "Bed A", "2026-09-01", "Active"),
        ("STU-1006", "Ishita Chatterjee", "ishita.c@havendesk.edu", "+91 98300 62106", "Biotechnology", "2nd Year", "Debashish Chatterjee", "+91 98300 92106", "A-202", "Bed B", "2026-09-01", "Active"),
        ("STU-1007", "Siddharth Verma", "siddharth.v@havendesk.edu", "+91 99100 34107", "Economics", "3rd Year", "Alok Verma", "+91 99100 74107", "B-101", "Bed A", "2026-08-20", "Active"),
        ("STU-1008", "Zoya Khan", "zoya.khan@havendesk.edu", "+91 98290 45108", "Civil Engineering", "2nd Year", "Tariq Khan", "+91 98290 85108", "B-101", "Bed B", "2026-08-20", "Active"),
        ("STU-1009", "Aditya Reddy", "aditya.r@havendesk.edu", "+91 98490 56109", "Physics", "4th Year", "Venkatesh Reddy", "+91 98490 96109", "B-102", "Bed A", "2026-08-22", "Active"),
        ("STU-1010", "Kavya Menon", "kavya.menon@havendesk.edu", "+91 98950 67110", "Computer Science", "1st Year", "Ramesh Menon", "+91 98950 87110", "B-201", "Bed 1", "2026-09-03", "Active"),
        ("STU-1011", "Arjun Joshi", "arjun.joshi@havendesk.edu", "+91 98260 78111", "Mathematics", "2nd Year", "Harish Joshi", "+91 98260 98111", "B-201", "Bed 2", "2026-09-04", "Active"),
        ("STU-1012", "Priya Nair", "priya.nair@havendesk.edu", "+91 98470 89112", "AI & Robotics", "Master's", "Suresh Nair", "+91 98470 49112", "C-101", "Bed 1", "2026-08-14", "Active"),
        ("STU-1013", "Devansh Gupta", "devansh.g@havendesk.edu", "+91 98180 91113", "Business Analytics", "Master's", "Manoj Gupta", "+91 98180 51113", "C-102", "Bed A", "2026-08-15", "Active"),
        ("STU-1014", "Nandini Mishra", "nandini.m@havendesk.edu", "+91 99350 12114", "Literature", "4th Year", "Ashok Mishra", "+91 99350 62114", None, "", "2026-01-10", "Checked-Out"),
    ]

    student_docs = []
    for code, name, email, phone, dept, year, g_name, g_phone, r_num, bed, c_in, st in students_seed:
        r_id, r_fee = room_docs[r_num] if r_num else (None, 0.0)
        student_docs.append(
            {
                "student_code": code,
                "full_name": name,
                "email": email,
                "phone": phone,
                "department": dept,
                "year_of_study": year,
                "guardian_name": g_name,
                "guardian_phone": g_phone,
                "room_id": r_id,
                "room_number": r_num or "",
                "bed_number": bed,
                "check_in_date": c_in,
                "status": st,
                "monthly_fee": r_fee if st == "Active" else 0.0,
            }
        )
    s_result = db.students.insert_many(student_docs)

    for r_id, _ in room_docs.values():
        sync_room_occupancy(db, r_id)

    # 4. Fees for current month (2026-12) and previous month (2026-11)
    fees_seed = []
    active_inserted = [
        (str(oid), doc)
        for oid, doc in zip(s_result.inserted_ids, student_docs)
        if doc["status"] == "Active"
    ]
    for idx, (sid, sdoc) in enumerate(active_inserted):
        # November invoice - all paid
        fees_seed.append(
            {
                "invoice_no": f"INV-2026-11{idx+1:02d}",
                "student_id": sid,
                "student_code": sdoc["student_code"],
                "student_name": sdoc["full_name"],
                "room_number": sdoc["room_number"],
                "month": "2026-11",
                "amount": sdoc["monthly_fee"],
                "due_date": "2026-11-05",
                "paid_date": f"2026-11-0{(idx % 5) + 1}",
                "payment_method": ["UPI", "Card", "Bank Transfer"][idx % 3],
                "status": "Paid",
                "notes": "November monthly hostel rent",
            }
        )
        # December invoice - mix of Paid, Pending, Overdue
        if idx < 7:
            st, p_date, p_method = "Paid", f"2026-12-0{(idx % 3) + 1}", ["UPI", "Card"][idx % 2]
        elif idx < 11:
            st, p_date, p_method = "Pending", "", ""
        else:
            st, p_date, p_method = "Overdue", "", ""
        fees_seed.append(
            {
                "invoice_no": f"INV-2026-12{idx+1:02d}",
                "student_id": sid,
                "student_code": sdoc["student_code"],
                "student_name": sdoc["full_name"],
                "room_number": sdoc["room_number"],
                "month": "2026-12",
                "amount": sdoc["monthly_fee"],
                "due_date": "2026-12-05" if st != "Overdue" else "2026-12-01",
                "paid_date": p_date,
                "payment_method": p_method,
                "status": st,
                "notes": "December monthly hostel rent",
            }
        )
    db.fees.insert_many(fees_seed)

    # 5. Complaints / Maintenance Tickets
    complaints_seed = [
        {
            "ticket_no": "TKT-9041A",
            "title": "AC thermostat not cooling in Room B-202",
            "category": "Electrical",
            "priority": "Urgent",
            "room_number": "B-202",
            "reported_by": "Vikramaditya Rao",
            "description": "Compressor trips after 10 minutes; room marked under maintenance until HVAC technician replaces capacitor.",
            "status": "In Progress",
            "assigned_to": "HVAC Team - Ramesh Mehta",
            "created_at": (now - timedelta(days=2)).isoformat(),
            "updated_at": (now - timedelta(hours=6)).isoformat(),
        },
        {
            "ticket_no": "TKT-9042B",
            "title": "Intermittent Wi-Fi drops on 2nd floor Block A",
            "category": "Wi-Fi",
            "priority": "High",
            "room_number": "A-201",
            "reported_by": "Meera Patel",
            "description": "Access point AP-A2 disconnects every evening around 8 PM.",
            "status": "Open",
            "assigned_to": "IT Network Desk",
            "created_at": (now - timedelta(days=1)).isoformat(),
            "updated_at": (now - timedelta(days=1)).isoformat(),
        },
        {
            "ticket_no": "TKT-9043C",
            "title": "Bathroom sink tap leaking",
            "category": "Plumbing",
            "priority": "Medium",
            "room_number": "A-102",
            "reported_by": "Ananya Iyer",
            "description": "Slow steady drip from cold water mixer.",
            "status": "Open",
            "assigned_to": "Unassigned",
            "created_at": (now - timedelta(hours=12)).isoformat(),
            "updated_at": (now - timedelta(hours=12)).isoformat(),
        },
        {
            "ticket_no": "TKT-9044D",
            "title": "Study chair hydraulic cylinder worn out",
            "category": "Furniture",
            "priority": "Low",
            "room_number": "C-101",
            "reported_by": "Priya Nair",
            "description": "Chair slowly sinks to lowest height when seated.",
            "status": "Resolved",
            "assigned_to": "Carpentry Support",
            "created_at": (now - timedelta(days=5)).isoformat(),
            "updated_at": (now - timedelta(days=3)).isoformat(),
        },
    ]
    db.complaints.insert_many(complaints_seed)

    # 6. Visitors Log
    visitors_seed = [
        {
            "visitor_name": "Rajesh Sharma",
            "phone": "+91 98201 88101",
            "purpose": "Parent visit & luggage drop-off",
            "student_name": "Aarav Sharma",
            "room_number": "A-101",
            "check_in_time": (now - timedelta(hours=2)).isoformat(),
            "check_out_time": "",
            "status": "Inside",
        },
        {
            "visitor_name": "Karan Deshpande",
            "phone": "+91 98230 11833",
            "purpose": "Academic project collaboration",
            "student_name": "Rohan Kulkarni",
            "room_number": "A-102",
            "check_in_time": (now - timedelta(hours=1)).isoformat(),
            "check_out_time": "",
            "status": "Inside",
        },
        {
            "visitor_name": "Anita Nair",
            "phone": "+91 98470 49112",
            "purpose": "Family visit",
            "student_name": "Priya Nair",
            "room_number": "C-101",
            "check_in_time": (now - timedelta(days=1, hours=4)).isoformat(),
            "check_out_time": (now - timedelta(days=1, hours=1)).isoformat(),
            "status": "Checked Out",
        },
    ]
    db.visitors.insert_many(visitors_seed)

    # 7. Notices
    notices_seed = [
        {
            "title": "Winter Break Hostel Gate Timings & Leave Form",
            "category": "Rules",
            "content": "Residents traveling for winter break must submit their departure schedule at the Warden desk 48 hours in advance. Main gate curfew remains 11:00 PM.",
            "pinned": True,
            "author": "Dr. Sunita Deshmukh",
            "created_at": (now - timedelta(days=1)).isoformat(),
        },
        {
            "title": "Updated December Mess Menu Published",
            "category": "Mess Menu",
            "content": "Hot winter specials including masala chai, paneer tikka, and vegetable soups have been added to the evening dining rotation starting this Monday.",
            "pinned": True,
            "author": "Vikramaditya Rao",
            "created_at": (now - timedelta(days=2)).isoformat(),
        },
        {
            "title": "Scheduled Wi-Fi Router Firmware Upgrade",
            "category": "General",
            "content": "IT will perform a 15-minute maintenance window on Saturday at 02:00 AM across Block A and Block B.",
            "pinned": False,
            "author": "Dr. Sunita Deshmukh",
            "created_at": (now - timedelta(days=3)).isoformat(),
        },
    ]
    db.notices.insert_many(notices_seed)
