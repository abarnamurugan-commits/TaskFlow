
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


// Add task with priority and due date
async function addTask() {

    const input = document.getElementById("taskInput");
    const priorityInput = document.getElementById("priorityInput");
    const dueDateInput = document.getElementById("dueDateInput");

    const taskName = input.value.trim();
    const priority = priorityInput.value;
    const dueDate = dueDateInput.value || null;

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
                completed: false,
                priority: priority,
                due_date: dueDate
            })
        });

        if (!response.ok) {
            throw new Error("Could not add task");
        }

        input.value = "";
        priorityInput.value = "Medium";
        dueDateInput.value = "";

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to add task!");
    }
}


// Complete or undo task
async function toggleTask(id, title, completed, priority, dueDate) {

    try {
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: title,
                completed: !completed,
                priority: priority,
                due_date: dueDate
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


// Format date for display
function formatDate(dateString) {

    if (!dateString) {
        return "No deadline";
    }

    const [year, month, day] = dateString.split("-");

    return `${day}-${month}-${year}`;
}


// Display tasks
function displayTasks(tasks) {

    const taskList = document.getElementById("taskList");

    taskList.innerHTML = "";

    // Get today's local date in YYYY-MM-DD format
    const today = [
        new Date().getFullYear(),
        String(new Date().getMonth() + 1).padStart(2, "0"),
        String(new Date().getDate()).padStart(2, "0")
    ].join("-");

    tasks.forEach(task => {

        const li = document.createElement("li");
        li.classList.add("task-item");

        // Task information
        const taskInfo = document.createElement("div");
        taskInfo.classList.add("task-info");

        const span = document.createElement("span");
        span.textContent = task.title;

        if (task.completed) {
            span.classList.add("completed");
        }

        // Priority badge
        const priorityBadge = document.createElement("span");
        priorityBadge.textContent = task.priority;
        priorityBadge.classList.add(
            "priority",
            task.priority.toLowerCase()
        );

        // Due date display
        const dueDateBadge = document.createElement("span");
        dueDateBadge.textContent =
            task.due_date
                ? `Due: ${formatDate(task.due_date)}`
                : "No deadline";

        dueDateBadge.classList.add("due-date");

        // Overdue indicator
        if (
            task.due_date &&
            task.due_date < today &&
            !task.completed
        ) {
            dueDateBadge.classList.add("overdue");
            dueDateBadge.textContent =
                `Overdue: ${formatDate(task.due_date)}`;
        }

        taskInfo.append(span, priorityBadge, dueDateBadge);

        // Complete button
        const completeButton = document.createElement("button");

        completeButton.textContent =
            task.completed ? "Undo" : "Complete";

        completeButton.onclick = () =>
            toggleTask(
                task.id,
                task.title,
                task.completed,
                task.priority,
                task.due_date
            );

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-btn");

        deleteButton.onclick = () => deleteTask(task.id);

        // Add elements to task
        li.append(taskInfo, completeButton, deleteButton);

        taskList.appendChild(li);

    });

    // Update task counters
    document.getElementById("totalTasks").textContent =
        tasks.length;

    document.getElementById("pendingTasks").textContent =
        tasks.filter(task => !task.completed).length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(task => task.completed).length;
}


// Initial load
loadTasks();
