
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from database import get_connection
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="TaskFlow API",
    description="Task Management Backend with SQLite",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Task input model
class Task(BaseModel):
    title: str
    completed: bool = False


# Home route
@app.get("/")
def home():
    return {"message": "TaskFlow API with SQLite is running!"}


# Create a task
@app.post("/tasks")
def create_task(task: Task):

    connection = get_connection()

    cursor = connection.execute(
        "INSERT INTO tasks (title, completed) VALUES (?, ?)",
        (task.title, int(task.completed))
    )

    task_id = cursor.lastrowid

    connection.commit()

    new_task = connection.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    connection.close()

    return dict(new_task)


# Get all tasks
@app.get("/tasks")
def get_tasks():

    connection = get_connection()

    rows = connection.execute(
        "SELECT * FROM tasks"
    ).fetchall()

    connection.close()

    return [
        {
            "id": row["id"],
            "title": row["title"],
            "completed": bool(row["completed"])
        }
        for row in rows
    ]


# Get one task
@app.get("/tasks/{task_id}")
def get_task(task_id: int):

    connection = get_connection()

    row = connection.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    connection.close()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return {
        "id": row["id"],
        "title": row["title"],
        "completed": bool(row["completed"])
    }


# Update a task
@app.put("/tasks/{task_id}")
def update_task(task_id: int, task: Task):

    connection = get_connection()

    cursor = connection.execute(
        """
        UPDATE tasks
        SET title = ?, completed = ?
        WHERE id = ?
        """,
        (task.title, int(task.completed), task_id)
    )

    connection.commit()

    if cursor.rowcount == 0:
        connection.close()
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    row = connection.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    connection.close()

    return {
        "id": row["id"],
        "title": row["title"],
        "completed": bool(row["completed"])
    }


# Delete a task
@app.delete("/tasks/{task_id}")
def delete_task(task_id: int):

    connection = get_connection()

    row = connection.execute(
        "SELECT * FROM tasks WHERE id = ?",
        (task_id,)
    ).fetchone()

    if row is None:
        connection.close()
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    connection.execute(
        "DELETE FROM tasks WHERE id = ?",
        (task_id,)
    )

    connection.commit()
    connection.close()

    return {
        "message": "Task deleted successfully",
        "task": {
            "id": row["id"],
            "title": row["title"],
            "completed": bool(row["completed"])
        }
    }
