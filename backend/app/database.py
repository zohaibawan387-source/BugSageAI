import logging
import pymongo
import mongomock
from backend.app.config import settings

logger = logging.getLogger("database")

class Database:
    client = None
    db = None
    is_embedded: bool = False

    @classmethod
    def connect(cls):
        try:
            # Attempt to connect to external MongoDB (Atlas or local mongod)
            logger.info(f"Attempting to connect to MongoDB at: {settings.MONGODB_URI}...")
            client = pymongo.MongoClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=2000,
                connectTimeoutMS=2000
            )
            # Test ping
            client.admin.command("ping")
            cls.client = client
            cls.db = client[settings.DATABASE_NAME]
            cls.is_embedded = False
            logger.info("Successfully connected to external MongoDB server!")
        except Exception as e:
            logger.warning(f"Could not connect to external MongoDB ({e}). Falling back to embedded document database (mongomock)...")
            cls.client = mongomock.MongoClient()
            cls.db = cls.client[settings.DATABASE_NAME]
            cls.is_embedded = True
            logger.info("Initialized high-fidelity embedded MongoDB engine!")

        # Create indexes
        cls._create_indexes()

    @classmethod
    def _create_indexes(cls):
        try:
            cls.db.users.create_index("email", unique=True)
            cls.db.bugs.create_index("id", unique=True)
            cls.db.bugs.create_index("severity")
            cls.db.bugs.create_index("status")
            cls.db.feedback.create_index("bug_id")
            cls.db.duplicates.create_index([("bug_id_1", 1), ("bug_id_2", 1)])
        except Exception as e:
            logger.warning(f"Index creation note: {e}")

    @classmethod
    def get_collection(cls, name: str):
        if cls.db is None:
            cls.connect()
        return cls.db[name]

# Helper accessors
def get_db():
    if Database.db is None:
        Database.connect()
    return Database.db

def get_collection(name: str):
    return Database.get_collection(name)
