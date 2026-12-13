# TaskFlow – Full Stack Task Management Application

TaskFlow is a full-stack task management web application designed to help users organize their daily activities, track pending tasks, and manage completed tasks.

## Features

- Add new tasks
- View all tasks
- Update existing tasks
- Delete tasks
- Mark tasks as completed
- Track total, pending, and completed tasks
- Persistent task storage using SQLite

## Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Python
- FastAPI
- Uvicorn

**Database**
- SQLite

**Development Tools**
- Visual Studio Code
- Git
- GitHub
- Swagger UI

## Project Structure

```text
task-management-website/
│
├── backend/
│   ├── main.py
│   └── .venv/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the backend

```bash
cd task-management-website/backend
```

### 3. Create and activate a virtual environment

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
pip install fastapi uvicorn
```

Install any additional dependencies used by the project.

### 5. Run the backend

```bash
python -m uvicorn main:app --reload
```

### 6. Open API documentation

Visit:

http://127.0.0.1:8000/docs

### 7. Run the frontend

Open `frontend/index.html` using VS Code Live Server.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /tasks | Retrieve all tasks |
| GET | /tasks/{task_id} | Retrieve a specific task |
| POST | /tasks | Create a task |
| PUT | /tasks/{task_id} | Update a task |
| DELETE | /tasks/{task_id} | Delete a task |

## Learning Outcomes

- Understanding frontend and backend integration
- Developing REST APIs using FastAPI
- Working with SQLite databases
- Performing CRUD operations
- Testing APIs using Swagger UI
- Managing source code using Git and GitHub

## Author

Abarna M.  
B.Tech – Artificial Intelligence and Data Science

GitHub: https://github.com/abarnamurugan-commits