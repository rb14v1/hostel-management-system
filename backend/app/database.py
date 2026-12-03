from typing import Any
from bson import ObjectId
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database

from app.config import settings

_client: MongoClient | None = None
_db: Database | None = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
    return _client


def get_db() -> Database:
    global _db
    if _db is None:
        _db = get_client()[settings.database_name]
    return _db


def set_db(db: Database) -> None:
    """Override database instance (used by automated tests)."""
    global _db
    _db = db


def init_indexes(db: Database | None = None) -> None:
    database = db if db is not None else get_db()
    database.users.create_index([("email", ASCENDING)], unique=True)
    database.rooms.create_index([("room_number", ASCENDING)], unique=True)
    database.students.create_index([("student_code", ASCENDING)], unique=True)
    database.students.create_index([("email", ASCENDING)], unique=True)
    database.fees.create_index([("invoice_no", ASCENDING)], unique=True)
    database.fees.create_index([("student_id", ASCENDING), ("month", ASCENDING)])
    database.complaints.create_index([("ticket_no", ASCENDING)], unique=True)
    database.complaints.create_index([("created_at", DESCENDING)])
    database.visitors.create_index([("check_in_time", DESCENDING)])
    database.notices.create_index([("pinned", DESCENDING), ("created_at", DESCENDING)])


def serialize_doc(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    if doc is None:
        return None
    out = dict(doc)
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    return out


def parse_object_id(id_str: str) -> ObjectId | None:
    if not ObjectId.is_valid(id_str):
        return None
    return ObjectId(id_str)
