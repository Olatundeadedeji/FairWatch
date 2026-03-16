import os
from dotenv import load_dotenv

load_dotenv()

APP_ENV = os.getenv("APP_ENV", "development")
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-in-production")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
ALGORITHM = "HS256"

if APP_ENV == "production":
    DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://fairwatch:fairwatch@localhost:5432/fairwatch")
else:
    DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./fairwatch.db")
