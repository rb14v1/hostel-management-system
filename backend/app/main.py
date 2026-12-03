from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import get_db, init_indexes
from app.routers import auth, complaints, dashboard, fees, notices, rooms, students, visitors
from app.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    db = get_db()
    init_indexes(db)
    seed_database(db)
    yield


app = FastAPI(
    title="HavenDesk Hostel Management System API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(rooms.router, prefix="/api")
app.include_router(students.router, prefix="/api")
app.include_router(fees.router, prefix="/api")
app.include_router(complaints.router, prefix="/api")
app.include_router(visitors.router, prefix="/api")
app.include_router(notices.router, prefix="/api")


@app.get("/api/health")
def health_check():
    db = get_db()
    db.command("ping")
    return {"status": "ok", "database": db.name}
