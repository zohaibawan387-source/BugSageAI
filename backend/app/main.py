import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.config import settings
from backend.app.database import Database, get_collection
from backend.app.auth import hash_password
from backend.app.services.ml_service import ml_service
from backend.app.routers.auth import router as auth_router
from backend.app.routers.bugs import router as bugs_router
from backend.app.routers.ml import router as ml_router
from backend.app.routers.doctor import router as doctor_router
from backend.app.routers.feedback import router as feedback_router
from backend.app.routers.analytics import router as analytics_router
from backend.app.routers.reports import router as reports_router
from backend.app.routers.admin import router as admin_router, seed_sample_data

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("bugsage_api")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup sequence
    logger.info("Initializing BugSage AI Backend Services...")
    Database.connect()

    # Seed default admin & demo engineer accounts
    users_col = get_collection("users")
    if users_col.count_documents({}) == 0:
        logger.info("Creating default system users...")
        users_col.insert_many([
            {
                "id": "admin-user-001",
                "name": "Lead Triage Admin",
                "email": "admin@bugsage.ai",
                "password": hash_password("admin123"),
                "role": "admin",
                "created_at": "2026-11-11T00:00:00"
            },
            {
                "id": "engineer-user-002",
                "name": "Software QA Engineer",
                "email": "engineer@bugsage.ai",
                "password": hash_password("engineer123"),
                "role": "engineer",
                "created_at": "2026-11-11T00:00:00"
            }
        ])

    # Seed initial empirical defects if database is empty
    seed_sample_data(count=30)
    logger.info("BugSage AI Backend is fully initialized and operational!")
    yield
    # Shutdown sequence
    logger.info("Shutting down BugSage AI Backend...")

app = FastAPI(
    title="BugSage AI API",
    description="Intelligent Bug Classification, Duplicate Detection & Resolution Assistant API",
    version=settings.APP_VERSION,
    lifespan=lifespan
)

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth_router)
app.include_router(bugs_router)
app.include_router(ml_router)
app.include_router(doctor_router)
app.include_router(feedback_router)
app.include_router(analytics_router)
app.include_router(reports_router)
app.include_router(admin_router)

@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "ONLINE",
        "docs_url": "/docs",
        "message": "BugSage AI backend running successfully."
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
