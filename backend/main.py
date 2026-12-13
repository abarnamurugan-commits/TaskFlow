
import sqlite3

import jwt

from fastapi import (
    FastAPI,
    HTTPException,
    Depends,
    status
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import Literal
from datetime import date

from database import get_connection
from auth_models import UserRegister, UserLogin
from user_service import create_user, get_user_by_email
from security import verify_password, create_access_token
from config import SECRET_KEY, ALGORITHM


app = FastAPI(
    title="TaskFlow API",
    description="Task Management API with JWT Authentication",
    version="9.0.0"
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Bearer token authentication
bearer_scheme = HTTPBearer(auto_error=False)


# Task input model
class Task(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    completed: bool = False
    priority: Literal["High", "Medium", "Low"] = "Medium"
    due_date: date | None = None


# Format task responses
def format_task(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "completed": bool(row["completed"]),
        "priority": row["priority"],
        "due_date": row["due_date"]
    }


# Get currently authenticated user
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = int(payload.get("sub"))

    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    connection = get_connection()

    try:
        user = connection.execute(
            """
            SELECT id, username, email
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found"
            )

        return dict(user)

    finally:
        connection.close()


# Home route
@app.get("/")
def home():
    return {
        "message": "TaskFlow API with JWT authentication is running!"
    }


# Register a new user
@app.post("/register", status_code=status.HTTP_201_CREATED)
def register(user: UserRegister):

    try:
        new_user = create_user(
            user.username,
            user.email,
            user.password
        )

        return {
            "message": "Account created successfully",
            "user": new_user
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )


# Login
@app.post("/login")
def login(user: UserLogin):

    existing_user = get_user_by_email(user.email)

    if existing_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if not verify_password(
        user.password,
        existing_user["password_hash"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    access_token = create_access_token(
        existing_user["id"]
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": existing_user["id"],
            "username": existing_user["username"],
            "email": existing_user["email"]
        }
    }


# Get current user profile
@app.get("/users/me")
def read_current_user(
    current_user: dict = Depends(get_current_user)
):
    return current_user


# Create a task
@app.post("/tasks")
def create_task(
    task: Task,
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO tasks (
                title, completed, priority, due_date, user_id
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                task.title,
                int(task.completed),
                task.priority,
                task.due_date.isoformat() if task.due_date else None,
                current_user["id"]
            )
        )

        task_id = cursor.lastrowid
        connection.commit()

        new_task = connection.execute(
            """
            SELECT * FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, current_user["id"])
        ).fetchone()

        return format_task(new_task)

    finally:
        connection.close()


# Get all tasks belonging to current user
@app.get("/tasks")
def get_tasks(
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT * FROM tasks
            WHERE user_id = ?
            ORDER BY id DESC
            """,
            (current_user["id"],)
        ).fetchall()

        return [format_task(row) for row in rows]

    finally:
        connection.close()


# Get one task belonging to current user
@app.get("/tasks/{task_id}")
def get_task(
    task_id: int,
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:
        row = connection.execute(
            """
            SELECT * FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, current_user["id"])
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )

        return format_task(row)

    finally:
        connection.close()


# Update a task belonging to current user
@app.put("/tasks/{task_id}")
def update_task(
    task_id: int,
    task: Task,
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            UPDATE tasks
            SET title = ?, completed = ?, priority = ?, due_date = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                task.title,
                int(task.completed),
                task.priority,
                task.due_date.isoformat() if task.due_date else None,
                task_id,
                current_user["id"]
            )
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )

        connection.commit()

        row = connection.execute(
            """
            SELECT * FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, current_user["id"])
        ).fetchone()

        return format_task(row)

    finally:
        connection.close()


# Delete a task belonging to current user
@app.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    current_user: dict = Depends(get_current_user)
):

    connection = get_connection()

    try:
        row = connection.execute(
            """
            SELECT * FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, current_user["id"])
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )

        connection.execute(
            """
            DELETE FROM tasks
            WHERE id = ? AND user_id = ?
            """,
            (task_id, current_user["id"])
        )

        connection.commit()

        return {
            "message": "Task deleted successfully",
            "task": format_task(row)
        }

    finally:
        connection.close()
