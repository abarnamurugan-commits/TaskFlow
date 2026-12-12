
const API_URL = "http://127.0.0.1:8000";

// Load tasks from SQLite through FastAPI
async function loadTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`);

        if (!response.ok) {
            throw new Error("Failed to load tasks");
        }

        const tasks = await response.json();
        displayTasks(tasks);

    } catch (error) {
        console.error(error);
        alert("Unable to connect to backend!");
    }
}

// Add task
async function addTask() {
    const input = document.getElementById("taskInput");
    const taskName = input.value.trim();

    if (!taskName) {
        alert("Please enter a task!");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/tasks`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: taskName,
                completed: false
            })
        });

        if (!response.ok) {
            throw new Error("Could not add task");
        }

        input.value = "";
        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to add task!");
    }
}

// Complete or undo task
async function toggleTask(id, title, completed) {
    try {
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: title,
                completed: !completed
            })
        });

        if (!response.ok) {
            throw new Error("Could not update task");
        }

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to update task!");
    }
}

// Delete task
async function deleteTask(id) {
    try {
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Could not delete task");
        }

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to delete task!");
    }
}

// Display tasks
function displayTasks(tasks) {
    const taskList = document.getElementById("taskList");
    taskList.innerHTML = "";

    tasks.forEach(task => {
        const li = document.createElement("li");

        const span = document.createElement("span");
        span.textContent = task.title;

        if (task.completed) {
            span.classList.add("completed");
        }

        const completeButton = document.createElement("button");
        completeButton.textContent = task.completed ? "Undo" : "Complete";

        completeButton.onclick = () =>
            toggleTask(task.id, task.title, task.completed);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-btn");

        deleteButton.onclick = () => deleteTask(task.id);

        li.append(span, completeButton, deleteButton);
        taskList.appendChild(li);
    });

    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("pendingTasks").textContent =
        tasks.filter(task => !task.completed).length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(task => task.completed).length;
}

// Initial load
loadTasks();
