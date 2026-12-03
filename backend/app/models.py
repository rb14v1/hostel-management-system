from typing import Literal
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=4)


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=6, max_length=100)
    role: Literal["admin", "warden", "student"] = "student"


class RoomCreate(BaseModel):
    room_number: str = Field(..., min_length=1, max_length=20)
    block: str = Field(..., min_length=1, max_length=30)
    floor: int = Field(..., ge=0, le=20)
    room_type: Literal["Single", "Double", "Triple", "Dormitory"]
    capacity: int = Field(..., ge=1, le=12)
    monthly_rent: float = Field(..., gt=0)
    amenities: list[str] = Field(default_factory=list)
    status: Literal["Available", "Full", "Maintenance"] = "Available"


class RoomUpdate(BaseModel):
    block: str | None = None
    floor: int | None = Field(default=None, ge=0, le=20)
    room_type: Literal["Single", "Double", "Triple", "Dormitory"] | None = None
    capacity: int | None = Field(default=None, ge=1, le=12)
    monthly_rent: float | None = Field(default=None, gt=0)
    amenities: list[str] | None = None
    status: Literal["Available", "Full", "Maintenance"] | None = None


class StudentCreate(BaseModel):
    student_code: str = Field(..., min_length=2, max_length=30)
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=3, max_length=120)
    phone: str = Field(..., min_length=5, max_length=25)
    department: str = Field(..., min_length=2, max_length=80)
    year_of_study: str = Field(..., min_length=1, max_length=30)
    guardian_name: str = Field(default="", max_length=100)
    guardian_phone: str = Field(default="", max_length=25)
    room_id: str | None = None
    bed_number: str = Field(default="", max_length=20)
    check_in_date: str = Field(..., min_length=4, max_length=30)
    status: Literal["Active", "Checked-Out", "Pending"] = "Active"


class StudentUpdate(BaseModel):
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    department: str | None = None
    year_of_study: str | None = None
    guardian_name: str | None = None
    guardian_phone: str | None = None
    room_id: str | None = None
    bed_number: str | None = None
    check_in_date: str | None = None
    status: Literal["Active", "Checked-Out", "Pending"] | None = None


class FeeCreate(BaseModel):
    student_id: str
    month: str = Field(..., min_length=3, max_length=30)
    amount: float = Field(..., gt=0)
    due_date: str = Field(..., min_length=4, max_length=30)
    status: Literal["Paid", "Pending", "Overdue"] = "Pending"
    payment_method: str = ""
    paid_date: str = ""
    notes: str = ""


class FeePayRequest(BaseModel):
    payment_method: Literal["UPI", "Card", "Bank Transfer", "Cash"] = "UPI"
    paid_date: str | None = None
    notes: str = ""


class FeeGenerateRequest(BaseModel):
    month: str = Field(..., min_length=3, max_length=30)
    due_date: str = Field(..., min_length=4, max_length=30)


class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=120)
    category: Literal["Electrical", "Plumbing", "Wi-Fi", "Housekeeping", "Furniture", "Security"]
    priority: Literal["Low", "Medium", "High", "Urgent"] = "Medium"
    room_number: str = Field(..., min_length=1, max_length=20)
    reported_by: str = Field(..., min_length=2, max_length=100)
    description: str = Field(..., min_length=5, max_length=1000)


class ComplaintUpdate(BaseModel):
    status: Literal["Open", "In Progress", "Resolved"] | None = None
    priority: Literal["Low", "Medium", "High", "Urgent"] | None = None
    assigned_to: str | None = None


class VisitorCreate(BaseModel):
    visitor_name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=5, max_length=25)
    purpose: str = Field(..., min_length=2, max_length=200)
    student_name: str = Field(..., min_length=2, max_length=100)
    room_number: str = Field(..., min_length=1, max_length=20)


class NoticeCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=140)
    category: Literal["General", "Mess Menu", "Rules", "Event"] = "General"
    content: str = Field(..., min_length=5, max_length=2000)
    pinned: bool = False
