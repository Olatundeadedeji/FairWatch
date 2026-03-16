from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.config import DATABASE_URL, APP_ENV

connect_args = {}
if APP_ENV != "production":
    connect_args["check_same_thread"] = False

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """Provide a transactional database session via dependency injection.

    Yields:
        Session: A SQLAlchemy database session that is automatically
            closed after the request completes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
