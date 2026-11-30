
const STORAGE_KEY = "disciplineTrackData";

const habitForm = document.getElementById("habitForm");
const habitInput = document.getElementById("habitInput");
const habitList = document.getElementById("habitList");

let habits = [];
let history = {};

function todayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (saved) {
      habits = Array.isArray(saved.habits) ? saved.habits : [];
      history = saved.history && typeof saved.history === "object"
        ? saved.history
        : {};
    }
  } catch (error) {
    habits = [];
    history = {};
  }
}

function saveData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ habits, history })
  );
}

function getCompletedCount() {
  return habits.filter(habit =>
    habit.completedDates.includes(todayKey())
  ).length;
}

function renderHabits() {
  habitList.innerHTML = "";

  if (habits.length === 0) {
    habitList.innerHTML = `
      <div class="empty">
        <span>🌱</span>
        <p>No habits yet. Add your first habit!</p>
      </div>
    `;
    return;
  }

  habits.forEach(habit => {
    const isDone = habit.completedDates.includes(todayKey());

    const item = document.createElement("div");
    item.className = `habit-item ${isDone ? "done" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "habit-check";
    checkbox.checked = isDone;
    checkbox.setAttribute("aria-label", `Complete ${habit.name}`);

    checkbox.addEventListener("change", () => {
      toggleHabit(habit.id);
    });

    const name = document.createElement("span");
    name.className = "habit-name";
    name.textContent = habit.name;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${habit.name}`);

    deleteButton.addEventListener("click", () => {
      deleteHabit(habit.id);
    });

    item.append(checkbox, name, deleteButton);
    habitList.appendChild(item);
  });
}

function addHabit(name) {
  const habit = {
    id: Date.now() + Math.random(),
    name,
    completedDates: []
  };

  habits.push(habit);
  saveData();
  updateDashboard();
}

function toggleHabit(id) {
  const habit = habits.find(item => item.id === id);

  if (!habit) return;

  const today = todayKey();
  const index = habit.completedDates.indexOf(today);

  if (index === -1) {
    habit.completedDates.push(today);
  } else {
    habit.completedDates.splice(index, 1);
  }

  saveData();
  updateDashboard();
}

function deleteHabit(id) {
  habits = habits.filter(item => item.id !== id);

  saveData();
  updateDashboard();
}

function updateDashboard() {
  const total = habits.length;
  const completed = getCompletedCount();

  const percent = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  document.getElementById("totalHabits").textContent = total;
  document.getElementById("completedHabits").textContent = completed;
  document.getElementById("progressPercent").textContent = `${percent}%`;

  document.getElementById("progressBar").style.width = `${percent}%`;

  document.getElementById("progressText").textContent =
    `${completed} of ${total} habits completed`;

  document.getElementById("habitCount").textContent =
    `${total} HABITS`;

  renderHabits();
  updateStreak();
  updateWeeklyChart();
}

function updateStreak() {
  let streak = 0;
  const date = new Date();

  while (true) {
    const key = localDateKey(date);
    const completed = history[key];

    if (!completed || habits.length === 0 ||
        completed.total === 0 ||
        completed.done < completed.total) {
      break;
    }

    streak++;
    date.setDate(date.getDate() - 1);
  }

  document.getElementById("streakCount").textContent = streak;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function updateWeeklyChart() {
  const chart = document.getElementById("weeklyChart");
  chart.innerHTML = "";

  let totalRate = 0;

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const key = localDateKey(date);
    const dayHistory = history[key];

    const rate = dayHistory && dayHistory.total > 0
      ? Math.round((dayHistory.done / dayHistory.total) * 100)
      : 0;

    totalRate += rate;

    const column = document.createElement("div");
    column.className = "bar-column";

    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = `${Math.max(rate, 3)}%`;
    bar.title = `${rate}% completed`;

    const label = document.createElement("span");
    label.className = "bar-label";
    label.textContent = date.toLocaleDateString("en-US", {
      weekday: "short"
    });

    column.append(bar, label);
    chart.appendChild(column);
  }

  document.getElementById("weeklyRate").textContent =
    `${Math.round(totalRate / 7)}%`;
}

function updateDate() {
  const now = new Date();

  document.getElementById("todayDate").textContent =
    now.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).toUpperCase();

  document.getElementById("dateText").textContent =
    now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric"
    });
}

function recordDailyHistory() {
  const today = todayKey();

  history[today] = {
    done: getCompletedCount(),
    total: habits.length
  };

  saveData();
}

habitForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = habitInput.value.trim();

  if (!name) return;

  addHabit(name);
  habitInput.value = "";
  habitInput.focus();
});

function initializeApp() {
  loadData();
  updateDate();
  updateDashboard();

  // Save a snapshot for the current day.
  recordDailyHistory();
  updateDashboard();
}

initializeApp();
