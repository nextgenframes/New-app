const STORAGE_KEY = "sober-days-tracker";
const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365, 730, 1000];

const form = document.querySelector("#tracker-form");
const startDateInput = document.querySelector("#start-date");
const startTimeInput = document.querySelector("#start-time");
const noteInput = document.querySelector("#tracker-note");
const daysCount = document.querySelector("#days-count");
const timePassed = document.querySelector("#time-passed");
const startSummary = document.querySelector("#start-summary");
const focusNote = document.querySelector("#focus-note");
const nextMilestone = document.querySelector("#next-milestone");
const milestoneGrid = document.querySelector("#milestones");

function formatLocalDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setDefaultStart() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");

  if (!startDateInput.value) startDateInput.value = formatLocalDateInput(now);
  if (!startTimeInput.value) startTimeInput.value = `${hours}:${minutes}`;
}

function loadTracker() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return null;
    return saved;
  } catch {
    return null;
  }
}

function saveTracker(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function toStartDate(dateValue, timeValue) {
  return new Date(`${dateValue}T${timeValue}`);
}

function describeElapsed(ms) {
  if (ms <= 0) return "0 days";

  const totalMinutes = Math.floor(ms / 60000);
  const totalHours = Math.floor(ms / 3600000);
  const totalDays = Math.floor(ms / 86400000);

  const years = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);
  const days = totalDays - years * 365 - months * 30;
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;

  const parts = [];
  if (years) parts.push(`${years}y`);
  if (months) parts.push(`${months}mo`);
  if (days) parts.push(`${days}d`);
  if (!parts.length && hours) parts.push(`${hours}h`);
  if (parts.length < 2 && hours) parts.push(`${hours}h`);
  if (parts.length < 2 && minutes) parts.push(`${minutes}m`);

  return parts.slice(0, 3).join(" ");
}

function getSoberDays(startDate) {
  const diff = Date.now() - startDate.getTime();
  if (diff < 0) return 0;
  return Math.floor(diff / 86400000);
}

function renderMilestones(days) {
  milestoneGrid.innerHTML = "";

  MILESTONES.forEach((milestone) => {
    const done = days >= milestone;
    const remaining = Math.max(milestone - days, 0);
    const card = document.createElement("article");
    card.className = `milestone-card${done ? " done" : ""}`;
    card.innerHTML = `
      <p class="milestone-day">${milestone} day${milestone === 1 ? "" : "s"}</p>
      <p class="milestone-status ${done ? "done" : ""}">
        ${done ? "Reached" : `${remaining} day${remaining === 1 ? "" : "s"} left`}
      </p>
      <p class="milestone-caption">${milestoneCaption(milestone)}</p>
    `;
    milestoneGrid.appendChild(card);
  });
}

function milestoneCaption(day) {
  if (day < 7) return "Early reset";
  if (day < 30) return "Building rhythm";
  if (day < 90) return "Momentum locked";
  if (day < 365) return "Life shift";
  return "Long-term strength";
}

function updateView(data) {
  if (!data) {
    daysCount.textContent = "0";
    timePassed.textContent = "0 days";
    startSummary.textContent = "Set start point to begin";
    focusNote.textContent = "No note saved";
    nextMilestone.textContent = "Next milestone: 1 day";
    renderMilestones(0);
    return;
  }

  const startDate = new Date(data.startAt);
  const diff = Math.max(Date.now() - startDate.getTime(), 0);
  const days = getSoberDays(startDate);
  const next = MILESTONES.find((milestone) => milestone > days);

  daysCount.textContent = String(days);
  timePassed.textContent = describeElapsed(diff);
  startSummary.textContent = `Started ${startDate.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  })}`;
  focusNote.textContent = data.note?.trim() || "No note saved";
  nextMilestone.textContent = next
    ? `Next milestone: ${next} day${next === 1 ? "" : "s"}`
    : "All milestones reached";

  renderMilestones(days);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const startDate = toStartDate(startDateInput.value, startTimeInput.value);

  if (Number.isNaN(startDate.getTime())) return;

  const payload = {
    startAt: startDate.toISOString(),
    note: noteInput.value.trim(),
  };

  saveTracker(payload);
  updateView(payload);
});

setDefaultStart();

const savedTracker = loadTracker();
if (savedTracker) {
  const startDate = new Date(savedTracker.startAt);
  startDateInput.value = formatLocalDateInput(startDate);
  startTimeInput.value = startDate.toTimeString().slice(0, 5);
  noteInput.value = savedTracker.note || "";
}

updateView(savedTracker);
renderMilestones(savedTracker ? getSoberDays(new Date(savedTracker.startAt)) : 0);
window.setInterval(() => updateView(loadTracker()), 60000);
