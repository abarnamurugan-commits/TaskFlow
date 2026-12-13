
import sqlite3
from pathlib import Path

# Database file location
DATABASE_PATH = Path(__file__).with_name("tasks.db")


# Connect to database
def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


# Create and update tasks table
def create_table():
    connection = get_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 0,
            priority TEXT NOT NULL DEFAULT 'Medium',
            due_date TEXT
        )
    """)

    # Check existing database columns
    columns = connection.execute(
        "PRAGMA table_info(tasks)"
    ).fetchall()

    column_names = [column["name"] for column in columns]

    # Add priority if missing
    if "priority" not in column_names:
        connection.execute("""
            ALTER TABLE tasks
            ADD COLUMN priority TEXT NOT NULL DEFAULT 'Medium'
        """)

    # Add due_date if missing
    if "due_date" not in column_names:
        connection.execute("""
            ALTER TABLE tasks
            ADD COLUMN due_date TEXT
        """)

    connection.commit()
    connection.close()


# Initialize database
create_table()
