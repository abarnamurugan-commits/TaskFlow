
import os
from pathlib import Path
from dotenv import load_dotenv

# Locate the project root .env file
BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"

# Load environment variables
load_dotenv(ENV_FILE)

# JWT settings
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

# Validate required configuration
if not SECRET_KEY:
    raise RuntimeError(
        "SECRET_KEY is missing. Check the project root .env file."
    )
