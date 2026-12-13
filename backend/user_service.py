
from database import get_connection
from security import hash_password


def create_user(username: str, email: str, password: str):
    """Create a new user with a securely hashed password."""

    connection = get_connection()

    try:
        password_hash = hash_password(password)

        cursor = connection.execute(
            """
            INSERT INTO users (username, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (username.strip(), email.strip().lower(), password_hash)
        )

        connection.commit()

        user = connection.execute(
            """
            SELECT id, username, email
            FROM users
            WHERE id = ?
            """,
            (cursor.lastrowid,)
        ).fetchone()

        return dict(user)

    finally:
        connection.close()


def get_user_by_email(email: str):
    """Find a user by email address."""

    connection = get_connection()

    try:
        user = connection.execute(
            """
            SELECT *
            FROM users
            WHERE email = ?
            """,
            (email.strip().lower(),)
        ).fetchone()

        return dict(user) if user else None

    finally:
        connection.close()
