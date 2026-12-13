
const API_URL = "http://127.0.0.1:8000";

// Authentication state
let authToken = localStorage.getItem("taskFlowToken");
let currentUser = JSON.parse(
    localStorage.getItem("taskFlowUser") || "null"
);

// Store all tasks retrieved from the backend
let allTasks = [];

// Add authentication headers to API requests
function getAuthHeaders(includeContentType = false) {

    const headers = {};

    if (authToken) {
        headers["Authorization"] = `Bearer ${authToken}`;
    }

    if (includeContentType) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
}

// Switch to the login form
function showLogin() {
    document.getElementById("loginForm").hidden = false;
    document.getElementById("registerForm").hidden = true;
    document.getElementById("authMessage").textContent = "";
}

// Switch to the registration form
function showRegister() {
    document.getElementById("loginForm").hidden = true;
    document.getElementById("registerForm").hidden = false;
    document.getElementById("authMessage").textContent = "";
}

// Register a new user
async function registerUser() {

    const username = document.getElementById("registerUsername").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    const message = document.getElementById("authMessage");

    if (!username || !email || !password) {
        message.textContent = "Please fill in all fields.";
        return;
    }

    if (password.length < 8) {
        message.textContent = "Password must contain at least 8 characters.";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Registration failed.");
        }

        message.textContent = "Account created! Please log in.";
        document.getElementById("loginEmail").value = email;
        document.getElementById("registerPassword").value = "";

        showLogin();
        message.textContent = "Account created successfully. Please log in.";

    } catch (error) {
        message.textContent = error.message;
    }
}

// Log in an existing user
async function loginUser() {

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const message = document.getElementById("authMessage");

    if (!email || !password) {
        message.textContent = "Please enter your email and password.";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Login failed.");
        }

        authToken = data.access_token;
        currentUser = data.user;

        document.getElementById("welcomeUser").textContent =
    `Welcome, ${currentUser.username}!`;

        localStorage.setItem("taskFlowToken", authToken);
        localStorage.setItem("taskFlowUser", JSON.stringify(currentUser));

        document.getElementById("authSection").hidden = true;
        document.querySelector(".container").hidden = false;

        document.getElementById("loginPassword").value = "";

        await loadTasks();

    } catch (error) {
        message.textContent = error.message;
    }
}
// Log out the current user
function logoutUser() {

    // Clear authentication data
    authToken = null;
    currentUser = null;
    allTasks = [];

    localStorage.removeItem("taskFlowToken");
    localStorage.removeItem("taskFlowUser");

    // Clear task list
    document.getElementById("taskList").innerHTML = "";

    // Hide dashboard and show login screen
    document.querySelector(".container").hidden = true;
    document.getElementById("authSection").hidden = false;

    // Reset login form
    document.getElementById("loginPassword").value = "";
    document.getElementById("authMessage").textContent =
        "You have been logged out successfully.";

    showLogin();
}
// Load tasks from SQLite through FastAPI
async function loadTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`, {
    method: "GET",
    headers: getAuthHeaders()
});

        if (!response.ok) {
            throw new Error("Failed to load tasks");
        }

        allTasks = await response.json();

        applyFilters();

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
            headers: getAuthHeaders(true),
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
           headers: getAuthHeaders(true),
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
    method: "DELETE",
    headers: getAuthHeaders()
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


// Edit task
function editTask(task) {

    document.getElementById("editTaskId").value = task.id;
    document.getElementById("editTaskTitle").value = task.title;
    document.getElementById("editTaskPriority").value = task.priority;
    document.getElementById("editTaskDueDate").value =
        task.due_date || "";

    const editSection = document.getElementById("editSection");

    editSection.hidden = false;

    editSection.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// Save edited task
async function saveTaskEdit() {

    const id = document.getElementById("editTaskId").value;
    const title = document.getElementById("editTaskTitle").value.trim();
    const priority = document.getElementById("editTaskPriority").value;
    const dueDate = document.getElementById("editTaskDueDate").value || null;

    if (!title) {
        alert("Please enter a task title!");
        return;
    }

    // Find original task to preserve completion status
    const originalTask = allTasks.find(
        task => task.id === Number(id)
    );

    if (!originalTask) {
        alert("Task not found!");
        return;
    }

    try {

        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: "PUT",
            headers: getAuthHeaders(true),
            body: JSON.stringify({
                title: title,
                completed: originalTask.completed,
                priority: priority,
                due_date: dueDate
            })
        });

        if (!response.ok) {
            throw new Error("Could not update task");
        }

        cancelTaskEdit();

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to save task changes!");
    }
}


// Cancel editing
function cancelTaskEdit() {

    document.getElementById("editSection").hidden = true;

    document.getElementById("editTaskId").value = "";
    document.getElementById("editTaskTitle").value = "";
    document.getElementById("editTaskPriority").value = "Medium";
    document.getElementById("editTaskDueDate").value = "";
}

// Format date for display
function formatDate(dateString) {

    if (!dateString) {
        return "No deadline";
    }

    const [year, month, day] = dateString.split("-");

    return `${day}-${month}-${year}`;
}


// V7.0 - Update productivity progress
function updateProgress() {

    const totalTasks = allTasks.length;

    const completedTasks = allTasks.filter(
        task => task.completed
    ).length;

    // Calculate completion percentage
    const completionPercentage = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    // Update percentage text
    document.getElementById("completionPercentage").textContent =
        `${completionPercentage}%`;

    // Update progress bar
    document.getElementById("progressBar").style.width =
        `${completionPercentage}%`;

    // Update progress message
    const progressMessage =
        document.getElementById("progressMessage");

    if (totalTasks === 0) {

        progressMessage.textContent =
            "Start completing tasks to track your progress!";

    } else if (completionPercentage === 100) {

        progressMessage.textContent =
            "Excellent! You have completed all your tasks!";

    } else if (completionPercentage >= 75) {

        progressMessage.textContent =
            "Great progress! You're almost there!";

    } else if (completionPercentage >= 50) {

        progressMessage.textContent =
            "Good work! Keep completing your tasks!";

    } else {

        progressMessage.textContent =
            "Keep going! Every completed task counts!";
    }
}

// V7.0 - Calculate upcoming deadlines
function updateUpcomingDeadlines() {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextSevenDays = new Date(today);
    nextSevenDays.setDate(today.getDate() + 7);

    const upcomingCount = allTasks.filter(task => {

        // Ignore completed tasks and tasks without due dates
        if (task.completed || !task.due_date) {
            return false;
        }

        const dueDate = new Date(task.due_date + "T00:00:00");

        return dueDate >= today && dueDate <= nextSevenDays;

    }).length;

    document.getElementById("upcomingDeadlines").textContent =
        upcomingCount;
}

// Apply search and filters
function applyFilters() {

    const searchInput = document.getElementById("searchInput");
    const priorityFilter = document.getElementById("priorityFilter");
    const statusFilter = document.getElementById("statusFilter");
    const deadlineFilter = document.getElementById("deadlineFilter");

    const searchText = searchInput.value.trim().toLowerCase();
    const selectedPriority = priorityFilter.value;
    const selectedStatus = statusFilter.value;
    const selectedDeadline = deadlineFilter.value;

    const today = [
        new Date().getFullYear(),
        String(new Date().getMonth() + 1).padStart(2, "0"),
        String(new Date().getDate()).padStart(2, "0")
    ].join("-");

    const filteredTasks = allTasks.filter(task => {

        // Search by task title
        const matchesSearch =
            task.title.toLowerCase().includes(searchText);

        // Filter by priority
        const matchesPriority =
            selectedPriority === "All" ||
            task.priority === selectedPriority;

        // Filter by completion status
        const matchesStatus =
            selectedStatus === "All" ||
            (selectedStatus === "Pending" && !task.completed) ||
            (selectedStatus === "Completed" && task.completed);

        // Filter overdue tasks
        const isOverdue =
            task.due_date &&
            task.due_date < today &&
            !task.completed;

        const matchesDeadline =
            selectedDeadline === "All" ||
            (selectedDeadline === "Overdue" && isOverdue);

        return (
            matchesSearch &&
            matchesPriority &&
            matchesStatus &&
            matchesDeadline
        );
    });

    displayTasks(filteredTasks);
}


// Reset all filters
function resetFilters() {

    document.getElementById("searchInput").value = "";
    document.getElementById("priorityFilter").value = "All";
    document.getElementById("statusFilter").value = "All";
    document.getElementById("deadlineFilter").value = "All";

    applyFilters();
}


// Display tasks
function displayTasks(tasks) {

    const taskList = document.getElementById("taskList");

    taskList.innerHTML = "";

    // Get today's local date
    const today = [
        new Date().getFullYear(),
        String(new Date().getMonth() + 1).padStart(2, "0"),
        String(new Date().getDate()).padStart(2, "0")
    ].join("-");

    if (tasks.length === 0) {

        const emptyMessage = document.createElement("li");
        emptyMessage.textContent = "No matching tasks found.";
        emptyMessage.classList.add("empty-message");

        taskList.appendChild(emptyMessage);
    }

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

        // Due date badge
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
        // Edit button
        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.onclick = () => editTask(task);

         // Add edit button styling
         editButton.classList.add("edit-btn");
        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-btn");

        deleteButton.onclick = () => deleteTask(task.id);

        // Add elements
        li.append(taskInfo, editButton, completeButton, deleteButton);

        taskList.appendChild(li);
    });


    // Dashboard counts show ALL tasks
    document.getElementById("totalTasks").textContent =
        allTasks.length;

    document.getElementById("pendingTasks").textContent =
        allTasks.filter(task => !task.completed).length;

    document.getElementById("completedTasks").textContent =
        allTasks.filter(task => task.completed).length;

// V7.0 - Update productivity dashboard
updateProgress();
// V7.0 - Update upcoming deadlines
updateUpcomingDeadlines();
}

// Initialize TaskFlow based on saved authentication
async function initializeApp() {

    const authSection = document.getElementById("authSection");
    const dashboard = document.querySelector(".container");

    if (authToken && currentUser) {

        authSection.hidden = true;
        dashboard.hidden = false;
        document.getElementById("welcomeUser").textContent =
    `Welcome, ${currentUser.username}!`;

        await loadTasks();

    } else {

        authSection.hidden = false;
        dashboard.hidden = true;

        showLogin();
    }
}

// Start the application
initializeApp();


// V8.0 - Dark/Light Theme Toggle

function updateThemeButton() {

    const themeButton = document.getElementById("themeToggle");

    if (document.body.classList.contains("dark-theme")) {

        themeButton.textContent = "☀️ Light Mode";
        themeButton.setAttribute("aria-label", "Switch to light mode");

    } else {

        themeButton.textContent = "🌙 Dark Mode";
        themeButton.setAttribute("aria-label", "Switch to dark mode");
    }
}

function toggleTheme() {

    document.body.classList.toggle("dark-theme");

    const currentTheme = document.body.classList.contains("dark-theme")
        ? "dark"
        : "light";

    localStorage.setItem("taskFlowTheme", currentTheme);

    updateThemeButton();
}

// Restore saved theme when the page loads
const savedTheme = localStorage.getItem("taskFlowTheme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-theme");
}

updateThemeButton();
