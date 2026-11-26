import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "BugSage AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    
    # Database
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    DATABASE_NAME: str = os.getenv("DATABASE_NAME", "bugsage_db")
    USE_EMBEDDED_DB: bool = os.getenv("USE_EMBEDDED_DB", "auto").lower() in ("true", "1", "auto")
    
    # Authentication & Security
    SECRET_KEY: str = os.getenv("JWT_SECRET", "bugsage-super-secret-jwt-key-production-grade-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Model Thresholds
    DUPLICATE_THRESHOLD: float = float(os.getenv("DUPLICATE_THRESHOLD", "0.60"))
    SEVERITY_CONFIDENCE_THRESHOLD: float = float(os.getenv("SEVERITY_CONFIDENCE_THRESHOLD", "0.50"))
    
    # File storage
    UPLOAD_DIR: str = os.path.join("data", "uploads")
    EXPORT_DIR: str = os.path.join("data", "exports")
    
    # CORS
    CORS_ORIGINS: list = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "*"
    ]

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
