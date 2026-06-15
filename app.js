const STORAGE_KEY = "summer-daily-goal-tracker-v1";
const ACCESS_SESSION_KEY = "summer-daily-goal-tracker-unlocked";
const ACCESS_PASSWORD = "summer2026";
const DEFAULT_DAILY_TARGET = 100;
const DAILY_TARGET_SETTINGS_VERSION = 2;

const categories = {
  math: { label: "Math", bg: "#e0e7ff", ink: "#3730a3" },
  move: { label: "Move", bg: "#d9f99d", ink: "#3f6212" },
  music: { label: "Music", bg: "#fae8ff", ink: "#a21caf" },
  read: { label: "Read & Write", bg: "#fef3c7", ink: "#92400e" },
  health: { label: "Health", bg: "#cffafe", ink: "#155e75" },
  chinese: { label: "Chinese", bg: "#fee2e2", ink: "#b91c1c" },
};

const categoryMigration = {
  mind: "read",
  help: "health",
  create: "music",
  care: "health",
};

const defaultGoals = [
  {
    id: "goal-math",
    title: "Math practice",
    category: "math",
    points: 10,
    details: "Finish one worksheet or solve a few problems.",
    active: true,
  },
  {
    id: "goal-move",
    title: "Move outside",
    category: "move",
    points: 15,
    details: "Walk, bike, swim, sports, or playground time.",
    active: true,
  },
  {
    id: "goal-reading",
    title: "Read for 20 minutes",
    category: "read",
    points: 10,
    details: "Book, article, comic, or audiobook.",
    active: true,
  },
];

const defaultState = {
  dailyTargetSettingsVersion: DAILY_TARGET_SETTINGS_VERSION,
  activeKidId: "kid-1",
  kids: [createKid("kid-1", "Kid 1"), createKid("kid-2", "Kid 2")],
};

const els = {
  appShell: document.querySelector("#appShell"),
  accessGate: document.querySelector("#accessGate"),
  accessForm: document.querySelector("#accessForm"),
  accessPassword: document.querySelector("#accessPassword"),
  accessError: document.querySelector("#accessError"),
  kidNameHeading: document.querySelector("#kidNameHeading"),
  kidName: document.querySelector("#kidName"),
  kidInitial: document.querySelector("#kidInitial"),
  rewardTargetLabel: document.querySelector("#rewardTargetLabel"),
  rewardTarget: document.querySelector("#rewardTarget"),
  weeklyPoints: document.querySelector("#weeklyPoints"),
  rewardMeter: document.querySelector("#rewardMeter"),
  kidSwitcher: document.querySelector("#kidSwitcher"),
  summaryDate: document.querySelector("#summaryDate"),
  summaryTitle: document.querySelector("#summaryTitle"),
  summaryLine: document.querySelector("#summaryLine"),
  progressRing: document.querySelector("#progressRing"),
  progressPercent: document.querySelector("#progressPercent"),
  dailyGoalCount: document.querySelector("#dailyGoalCount"),
  completedCount: document.querySelector("#completedCount"),
  prevDay: document.querySelector("#prevDay"),
  nextDay: document.querySelector("#nextDay"),
  todayButton: document.querySelector("#todayButton"),
  lockApp: document.querySelector("#lockApp"),
  datePicker: document.querySelector("#datePicker"),
  monthGrid: document.querySelector("#monthGrid"),
  monthLabel: document.querySelector("#monthLabel"),
  weeklyStats: document.querySelector("#weeklyStats"),
  weeklyStatTotal: document.querySelector("#weeklyStatTotal"),
  categoryFilter: document.querySelector("#categoryFilter"),
  goalList: document.querySelector("#goalList"),
  openGoalForm: document.querySelector("#openGoalForm"),
  dailyNote: document.querySelector("#dailyNote"),
  noteForm: document.querySelector("#noteForm"),
  goalDialog: document.querySelector("#goalDialog"),
  goalForm: document.querySelector("#goalForm"),
  goalDialogTitle: document.querySelector("#goalDialogTitle"),
  goalName: document.querySelector("#goalName"),
  goalCategory: document.querySelector("#goalCategory"),
  goalPoints: document.querySelector("#goalPoints"),
  goalDetails: document.querySelector("#goalDetails"),
  deleteGoal: document.querySelector("#deleteGoal"),
  profileDialog: document.querySelector("#profileDialog"),
  profileForm: document.querySelector("#profileForm"),
  editProfile: document.querySelector("#editProfile"),
  exportData: document.querySelector("#exportData"),
  importData: document.querySelector("#importData"),
  importFile: document.querySelector("#importFile"),
  profileName: document.querySelector("#profileName"),
  profileDailyTarget: document.querySelector("#profileDailyTarget"),
  profileRewardTarget: document.querySelector("#profileRewardTarget"),
  exportDialog: document.querySelector("#exportDialog"),
  exportBackupData: document.querySelector("#exportBackupData"),
  closeExport: document.querySelector("#closeExport"),
  selectExportData: document.querySelector("#selectExportData"),
  copyExportData: document.querySelector("#copyExportData"),
  celebrationOverlay: document.querySelector("#celebrationOverlay"),
  celebrationEyebrow: document.querySelector("#celebrationEyebrow"),
  celebrationTitle: document.querySelector("#celebrationTitle"),
  celebrationText: document.querySelector("#celebrationText"),
  confettiField: document.querySelector("#confettiField"),
  closeCelebration: document.querySelector("#closeCelebration"),
  toast: document.querySelector("#toast"),
};

let state = loadState();
let selectedDate = toDateKey(new Date());
let editingGoalId = null;
let toastTimer = null;
let celebrationTimer = null;

function createKid(id, name, goals = defaultGoals, weeklyTarget = 100, dailyTarget = DEFAULT_DAILY_TARGET) {
  return {
    id,
    profile: {
      name,
      dailyTarget: normalizePointTarget(dailyTarget, DEFAULT_DAILY_TARGET),
      weeklyTarget,
    },
    goals: goals.map((goal) => ({ ...goal, category: normalizeCategory(goal.category), active: goal.active !== false })),
    days: {},
    celebrations: {
      dailyGoalDays: [],
      weeklyGoalWeeks: [],
    },
  };
}

function cloneGoalsForNewKid(goals) {
  return goals.map((goal) => ({
    ...goal,
    id: crypto.randomUUID(),
    active: goal.active !== false,
  }));
}

function normalizeKid(kid, fallbackId, fallbackName) {
  const source = kid && typeof kid === "object" ? kid : {};
  const profile = { dailyTarget: DEFAULT_DAILY_TARGET, weeklyTarget: 100, name: fallbackName, ...source.profile };
  const goals = Array.isArray(source.goals) ? source.goals : structuredClone(defaultGoals);

  return {
    id: source.id || fallbackId,
    profile: {
      name: (profile.name || fallbackName).trim() || fallbackName,
      dailyTarget: normalizePointTarget(profile.dailyTarget, DEFAULT_DAILY_TARGET),
      weeklyTarget: Math.max(10, Number(profile.weeklyTarget) || 100),
    },
    goals: goals.map((goal) => ({ ...goal, category: normalizeCategory(goal.category), active: goal.active !== false })),
    days: source.days && typeof source.days === "object" ? source.days : {},
    celebrations: {
      dailyGoalDays: Array.isArray(source.celebrations?.dailyGoalDays) ? source.celebrations.dailyGoalDays : [],
      weeklyGoalWeeks: Array.isArray(source.celebrations?.weeklyGoalWeeks) ? source.celebrations.weeklyGoalWeeks : [],
    },
  };
}

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== "object") return structuredClone(defaultState);

  if (Array.isArray(parsed.kids)) {
    const kids = parsed.kids.map((kid, index) => normalizeKid(kid, `kid-${index + 1}`, `Kid ${index + 1}`));
    if (kids.length === 1) {
      kids.push(createKid("kid-2", "Kid 2", cloneGoalsForNewKid(kids[0].goals), kids[0].profile.weeklyTarget, kids[0].profile.dailyTarget));
    }
    if (!kids.length) return structuredClone(defaultState);
    return applyDailyTargetMigration({
      dailyTargetSettingsVersion: Number(parsed.dailyTargetSettingsVersion) || 0,
      activeKidId: kids.some((kid) => kid.id === parsed.activeKidId) ? parsed.activeKidId : kids[0].id,
      kids,
    });
  }

  const loadedGoals = Array.isArray(parsed.goals) ? parsed.goals : structuredClone(defaultGoals);
  const firstKid = normalizeKid(
    {
      id: "kid-1",
      profile: { name: parsed.profile?.name || "Kid 1", dailyTarget: parsed.profile?.dailyTarget || DEFAULT_DAILY_TARGET, weeklyTarget: parsed.profile?.weeklyTarget || 100 },
      goals: loadedGoals,
      days: parsed.days,
      celebrations: parsed.celebrations,
    },
    "kid-1",
    "Kid 1",
  );
  const secondKid = createKid("kid-2", "Kid 2", cloneGoalsForNewKid(firstKid.goals), firstKid.profile.weeklyTarget, firstKid.profile.dailyTarget);
  return applyDailyTargetMigration({
    dailyTargetSettingsVersion: 0,
    activeKidId: firstKid.id,
    kids: [firstKid, secondKid],
  });
}

function applyDailyTargetMigration(normalizedState) {
  if (normalizedState.dailyTargetSettingsVersion >= DAILY_TARGET_SETTINGS_VERSION) return normalizedState;

  normalizedState.kids.forEach((kid) => {
    kid.profile.dailyTarget = DEFAULT_DAILY_TARGET;
  });
  normalizedState.dailyTargetSettingsVersion = DAILY_TARGET_SETTINGS_VERSION;
  return normalizedState;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    return normalizeState(JSON.parse(raw));
  } catch {
    return structuredClone(defaultState);
  }
}

function activeKid() {
  const kid = state.kids.find((item) => item.id === state.activeKidId);
  if (kid) return kid;
  state.activeKidId = state.kids[0].id;
  return state.kids[0];
}

function getKidTheme(kid) {
  const name = kid.profile.name.trim().toLowerCase();
  const kidIndex = state.kids.findIndex((item) => item.id === kid.id);
  return name === "steven" || kidIndex === 1 ? "green" : "blue";
}

function normalizeCategory(category) {
  if (categories[category]) return category;
  return categoryMigration[category] || "math";
}

function normalizePointTarget(value, fallback) {
  return Math.max(1, Math.round(Number(value) || fallback));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function isImportableState(parsed) {
  if (!parsed || typeof parsed !== "object") return false;
  return Array.isArray(parsed.kids) || Array.isArray(parsed.goals) || Boolean(parsed.profile || parsed.days);
}

function ensureDay(dateKey) {
  const kid = activeKid();
  if (!kid.days[dateKey]) {
    kid.days[dateKey] = { completed: [], note: "" };
  }
  return kid.days[dateKey];
}

function toDateKey(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function shiftDate(dateKey, offset) {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + offset);
  return toDateKey(date);
}

function formatDate(dateKey, options) {
  return new Intl.DateTimeFormat(undefined, options).format(parseDateKey(dateKey));
}

function activeGoals() {
  return activeKid().goals.filter((goal) => goal.active !== false);
}

function visibleGoals() {
  const filter = els.categoryFilter.value;
  const goals = activeGoals();
  if (filter === "all") return goals;
  return goals.filter((goal) => goal.category === filter);
}

function dayCompletedIds(dateKey) {
  return new Set(ensureDay(dateKey).completed);
}

function getDayStats(dateKey) {
  const goals = activeGoals();
  const completed = dayCompletedIds(dateKey);
  const completeGoals = goals.filter((goal) => completed.has(goal.id));
  const points = completeGoals.reduce((sum, goal) => sum + Number(goal.points || 0), 0);
  const dailyTarget = normalizePointTarget(activeKid().profile.dailyTarget, DEFAULT_DAILY_TARGET);
  const percent = dailyTarget ? Math.min(100, Math.round((points / dailyTarget) * 100)) : 0;
  return {
    total: goals.length,
    done: completeGoals.length,
    points,
    dailyTarget,
    pointsToGoal: Math.max(0, dailyTarget - points),
    percent,
    isComplete: goals.length > 0 && points >= dailyTarget,
  };
}

function getWeekStart(dateKey) {
  const date = parseDateKey(dateKey);
  const day = date.getDay();
  date.setDate(date.getDate() - day);
  return toDateKey(date);
}

function getWeekDates(dateKey) {
  const start = getWeekStart(dateKey);
  return Array.from({ length: 7 }, (_, index) => shiftDate(start, index));
}

function getWeekPoints(dateKey) {
  return getWeekDates(dateKey).reduce((sum, day) => sum + getDayStats(day).points, 0);
}

function getMonthCalendarDates(dateKey) {
  const date = parseDateKey(dateKey);
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const cursor = new Date(firstDay);
  const end = new Date(lastDay);
  const dates = [];

  cursor.setDate(firstDay.getDate() - firstDay.getDay());
  end.setDate(lastDay.getDate() + (6 - lastDay.getDay()));

  while (cursor <= end) {
    dates.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

function getCategoryPointsForDates(dateKeys) {
  const pointsByCategory = Object.fromEntries(Object.keys(categories).map((key) => [key, 0]));
  const goals = activeGoals();

  dateKeys.forEach((day) => {
    const completed = dayCompletedIds(day);
    goals.forEach((goal) => {
      if (!completed.has(goal.id)) return;
      const category = normalizeCategory(goal.category);
      pointsByCategory[category] += Number(goal.points || 0);
    });
  });

  return pointsByCategory;
}

function getWeekCategoryPoints(dateKey) {
  return getCategoryPointsForDates(getWeekDates(dateKey));
}

function render() {
  ensureDay(selectedDate);
  renderKidSwitcher();
  renderProfile();
  renderSummary();
  renderMonth();
  renderWeeklyStats();
  renderGoals();
  renderNote();
  checkDailyGoalCelebration();
  checkWeeklyGoalCelebration();
  saveState();
}

function renderProfile() {
  const kid = activeKid();
  const name = kid.profile.name.trim() || "Kid";
  const initial = name.charAt(0).toUpperCase() || "K";
  const dailyTarget = normalizePointTarget(kid.profile.dailyTarget, DEFAULT_DAILY_TARGET);
  const weeklyTarget = Number(kid.profile.weeklyTarget) || 100;
  const weeklyPoints = getWeekPoints(selectedDate);
  const rewardPercent = Math.min(100, Math.round((weeklyPoints / weeklyTarget) * 100));

  document.body.dataset.kidTheme = getKidTheme(kid);
  els.kidNameHeading.textContent = `${name}'s Daily Goal Tracker`;
  els.kidName.textContent = name;
  els.kidInitial.textContent = initial;
  els.rewardTargetLabel.textContent = `Daily goal: ${dailyTarget} pts | Weekly goal: ${weeklyTarget} pts`;
  els.rewardTarget.textContent = weeklyTarget;
  els.weeklyPoints.textContent = weeklyPoints;
  els.rewardMeter.style.width = `${rewardPercent}%`;
}

function renderKidSwitcher() {
  els.kidSwitcher.innerHTML = "";

  state.kids.forEach((kid) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "kid-tab";
    button.textContent = kid.profile.name.trim() || "Kid";
    button.dataset.kidTheme = getKidTheme(kid);
    button.setAttribute("aria-label", `Switch to ${button.textContent}`);
    button.setAttribute("aria-pressed", kid.id === state.activeKidId ? "true" : "false");
    if (kid.id === state.activeKidId) button.classList.add("active");
    button.addEventListener("click", () => switchKid(kid.id));
    els.kidSwitcher.append(button);
  });
}

function switchKid(kidId) {
  if (kidId === state.activeKidId) return;
  hideCelebration();
  state.activeKidId = kidId;
  editingGoalId = null;
  els.categoryFilter.value = "all";
  showToast(`Switched to ${activeKid().profile.name}.`);
  render();
}

function getDailyCelebrationKey(dateKey, dailyTarget) {
  return `${dateKey}:${dailyTarget}`;
}

function getWeekCelebrationKey(dateKey, weeklyTarget) {
  return `${getWeekStart(dateKey)}:${weeklyTarget}`;
}

function checkDailyGoalCelebration() {
  const kid = activeKid();
  const stats = getDayStats(selectedDate);
  const dayKey = getDailyCelebrationKey(selectedDate, stats.dailyTarget);
  const celebratedDays = kid.celebrations.dailyGoalDays;

  if (!stats.isComplete || celebratedDays.includes(dayKey)) return;

  celebratedDays.push(dayKey);
  showDailyCelebration(stats.points, stats.dailyTarget);
}

function checkWeeklyGoalCelebration() {
  const kid = activeKid();
  if (!els.celebrationOverlay.hidden) return;
  const weeklyTarget = Number(kid.profile.weeklyTarget) || 100;
  const weeklyPoints = getWeekPoints(selectedDate);
  const weekKey = getWeekCelebrationKey(selectedDate, weeklyTarget);
  const celebratedWeeks = kid.celebrations.weeklyGoalWeeks;

  if (weeklyPoints < weeklyTarget || celebratedWeeks.includes(weekKey)) return;

  celebratedWeeks.push(weekKey);
  showWeeklyCelebration(weeklyPoints, weeklyTarget);
}

function showDailyCelebration(points, dailyTarget) {
  showCelebration("Daily Goal", "Nice work!", `${points} / ${dailyTarget} points earned today.`);
}

function showWeeklyCelebration(weeklyPoints, weeklyTarget) {
  showCelebration("Weekly Goal", "Great job!", `${weeklyPoints} / ${weeklyTarget} points earned this week.`);
}

function showCelebration(eyebrow, title, message) {
  els.celebrationEyebrow.textContent = eyebrow;
  els.celebrationTitle.textContent = title;
  els.celebrationText.textContent = message;
  renderConfetti();
  els.celebrationOverlay.hidden = false;
  window.clearTimeout(celebrationTimer);
  celebrationTimer = window.setTimeout(hideCelebration, 6200);
}

function hideCelebration() {
  window.clearTimeout(celebrationTimer);
  els.celebrationOverlay.hidden = true;
  els.confettiField.innerHTML = "";
}

function renderConfetti() {
  const colors = ["#2563eb", "#f59e0b", "#16a34a", "#f9735b", "#a21caf", "#06b6d4"];
  els.confettiField.innerHTML = "";

  Array.from({ length: 90 }, (_, index) => {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${(index * 37) % 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.animationDelay = `${(index % 18) * 0.08}s`;
    piece.style.animationDuration = `${2.6 + (index % 7) * 0.22}s`;
    piece.style.setProperty("--confetti-drift", `${((index % 9) - 4) * 18}px`);
    piece.style.transform = `rotate(${(index * 29) % 180}deg)`;
    els.confettiField.append(piece);
  });
}

function renderSummary() {
  const stats = getDayStats(selectedDate);
  const dateLabel =
    selectedDate === toDateKey(new Date())
      ? `Today, ${formatDate(selectedDate, { month: "short", day: "numeric", year: "numeric" })}`
      : formatDate(selectedDate, { weekday: "long", month: "short", day: "numeric", year: "numeric" });
  const name = activeKid().profile.name.trim() || "Kid";

  els.datePicker.value = selectedDate;
  els.summaryDate.textContent = dateLabel;
  els.progressRing.style.setProperty("--progress", `${stats.percent}%`);
  els.progressPercent.textContent = `${stats.percent}%`;
  els.dailyGoalCount.textContent = `${stats.points}/${stats.dailyTarget}`;
  els.completedCount.textContent = `${stats.done}/${stats.total}`;

  if (!stats.total) {
    els.summaryTitle.textContent = "Add a goal to start.";
    els.summaryLine.textContent = "A short list is easier to finish well.";
  } else if (stats.isComplete) {
    els.summaryTitle.textContent = `${name} reached the daily goal.`;
    els.summaryLine.textContent = `${stats.points} points earned today.`;
  } else if (stats.points > 0) {
    els.summaryTitle.textContent = `${stats.pointsToGoal} point${stats.pointsToGoal === 1 ? "" : "s"} to the daily goal.`;
    els.summaryLine.textContent = `${stats.done}/${stats.total} goals checked off.`;
  } else {
    els.summaryTitle.textContent = "Ready for today?";
    els.summaryLine.textContent = `Earn ${stats.dailyTarget} points to complete the day.`;
  }
}

function renderMonth() {
  const monthDates = getMonthCalendarDates(selectedDate);
  const activeWeek = new Set(getWeekDates(selectedDate));
  const selectedMonth = parseDateKey(selectedDate).getMonth();
  const weekdayLabels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  els.monthLabel.textContent = formatDate(selectedDate, { month: "short", year: "numeric" });
  els.monthGrid.innerHTML = "";

  weekdayLabels.forEach((label) => {
    const heading = document.createElement("span");
    heading.className = "month-weekday";
    heading.textContent = label;
    els.monthGrid.append(heading);
  });

  monthDates.forEach((dateKey) => {
    const stats = getDayStats(dateKey);
    const date = parseDateKey(dateKey);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "month-day";
    const dayNumber = document.createElement("span");
    dayNumber.className = "month-day-number";
    dayNumber.textContent = formatDate(dateKey, { day: "numeric" });
    button.append(dayNumber);
    const dayLabel = formatDate(dateKey, { weekday: "long", month: "long", day: "numeric" });
    button.setAttribute("aria-label", `Show ${dayLabel}${stats.isComplete ? ", daily goal reached" : ""}`);
    button.title = `${stats.points}/${stats.dailyTarget} points${stats.isComplete ? " - daily goal reached" : ""}`;

    if (activeWeek.has(dateKey)) button.classList.add("active-week");
    if (date.getMonth() !== selectedMonth) button.classList.add("outside-month");
    if (stats.isComplete) {
      const smiley = document.createElement("span");
      smiley.className = "month-smiley";
      smiley.textContent = "☺";
      smiley.setAttribute("aria-hidden", "true");
      button.classList.add("complete");
      button.append(smiley);
    }
    if (dateKey === selectedDate) button.classList.add("selected");

    button.addEventListener("click", () => {
      selectedDate = dateKey;
      render();
    });

    els.monthGrid.append(button);
  });
}

function renderWeeklyStats() {
  renderCategoryStats(els.weeklyStats, els.weeklyStatTotal, getWeekCategoryPoints(selectedDate), "this week");
}

function renderCategoryStats(statsElement, totalElement, pointsByCategory, periodLabel) {
  const totalPoints = Object.values(pointsByCategory).reduce((sum, points) => sum + points, 0);
  const maxPoints = Math.max(1, ...Object.values(pointsByCategory));

  totalElement.textContent = totalPoints;
  statsElement.innerHTML = "";

  Object.entries(categories).forEach(([key, category]) => {
    const points = pointsByCategory[key] || 0;
    const row = document.createElement("div");
    row.className = "stat-row";

    const label = document.createElement("div");
    label.className = "stat-label";

    const swatch = document.createElement("span");
    swatch.className = "stat-swatch";
    swatch.style.background = category.bg;
    swatch.style.borderColor = category.ink;

    const name = document.createElement("span");
    name.textContent = category.label;

    const value = document.createElement("strong");
    value.textContent = `${points} pts`;

    const meter = document.createElement("div");
    meter.className = "stat-meter";
    meter.setAttribute("aria-label", `${category.label}: ${points} points ${periodLabel}`);

    const fill = document.createElement("span");
    fill.className = "stat-fill";
    fill.style.width = `${Math.round((points / maxPoints) * 100)}%`;
    fill.style.background = category.ink;

    label.append(swatch, name);
    meter.append(fill);
    row.append(label, value, meter);
    statsElement.append(row);
  });
}

function renderGoals() {
  const goals = visibleGoals();
  const completed = dayCompletedIds(selectedDate);
  els.goalList.innerHTML = "";

  if (!goals.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<div><strong>No goals here yet.</strong><span>Add one or change the filter.</span></div>";
    els.goalList.append(empty);
    return;
  }

  goals.forEach((goal, index) => {
    const isComplete = completed.has(goal.id);
    const category = categories[goal.category] || categories.math;
    const card = document.createElement("article");
    card.className = "goal-card";
    if (isComplete) card.classList.add("complete");

    const check = document.createElement("button");
    check.type = "button";
    check.className = "check-button";
    check.textContent = isComplete ? "OK" : "";
    check.title = isComplete ? "Mark incomplete" : "Mark complete";
    check.setAttribute("aria-label", `${isComplete ? "Mark incomplete" : "Mark complete"}: ${goal.title}`);
    check.addEventListener("click", () => toggleGoal(goal.id));

    const main = document.createElement("div");
    main.className = "goal-main";

    const titleRow = document.createElement("div");
    titleRow.className = "goal-title-row";

    const title = document.createElement("h3");
    title.className = "goal-title";
    title.textContent = goal.title;

    const badge = document.createElement("span");
    badge.className = "category-badge";
    badge.textContent = category.label;
    badge.style.setProperty("--badge-bg", category.bg);
    badge.style.setProperty("--badge-ink", category.ink);

    titleRow.append(title, badge);
    main.append(titleRow);

    if (goal.details) {
      const details = document.createElement("p");
      details.className = "goal-details";
      details.textContent = goal.details;
      main.append(details);
    }

    const meta = document.createElement("div");
    meta.className = "goal-meta";

    const points = document.createElement("span");
    points.className = "points";
    points.textContent = `${goal.points} pts`;

    const actions = document.createElement("div");
    actions.className = "goal-actions";

    const reorder = document.createElement("div");
    reorder.className = "reorder-controls";
    reorder.setAttribute("aria-label", `Change order for ${goal.title}`);

    const moveUp = document.createElement("button");
    moveUp.type = "button";
    moveUp.className = "icon-button reorder-button";
    moveUp.textContent = "^";
    moveUp.title = `Move ${goal.title} up`;
    moveUp.setAttribute("aria-label", `Move ${goal.title} up`);
    moveUp.disabled = index === 0;
    moveUp.addEventListener("click", () => moveGoal(goal.id, -1));

    const moveDown = document.createElement("button");
    moveDown.type = "button";
    moveDown.className = "icon-button reorder-button";
    moveDown.textContent = "v";
    moveDown.title = `Move ${goal.title} down`;
    moveDown.setAttribute("aria-label", `Move ${goal.title} down`);
    moveDown.disabled = index === goals.length - 1;
    moveDown.addEventListener("click", () => moveGoal(goal.id, 1));

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "secondary-button edit-goal";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openGoalDialog(goal.id));

    reorder.append(moveUp, moveDown);
    actions.append(reorder, edit);
    meta.append(points, actions);
    card.append(check, main, meta);
    els.goalList.append(card);
  });
}

function renderNote() {
  els.dailyNote.value = ensureDay(selectedDate).note || "";
}

function addGoal(goal) {
  activeKid().goals.push({
    id: crypto.randomUUID(),
    title: goal.title.trim(),
    category: goal.category,
    points: Number(goal.points) || 10,
    details: goal.details.trim(),
    active: true,
  });
  showToast("Goal added.");
  render();
}

function toggleGoal(goalId) {
  const day = ensureDay(selectedDate);
  const completed = new Set(day.completed);
  if (completed.has(goalId)) {
    completed.delete(goalId);
  } else {
    completed.add(goalId);
  }
  day.completed = Array.from(completed);
  render();
}

function moveGoal(goalId, direction) {
  const kid = activeKid();
  const goals = visibleGoals();
  const visibleIndex = goals.findIndex((goal) => goal.id === goalId);
  const targetGoal = goals[visibleIndex + direction];
  if (visibleIndex === -1 || !targetGoal) return;

  const currentIndex = kid.goals.findIndex((goal) => goal.id === goalId);
  if (currentIndex === -1) return;

  const [goalToMove] = kid.goals.splice(currentIndex, 1);
  const targetIndex = kid.goals.findIndex((goal) => goal.id === targetGoal.id);
  kid.goals.splice(targetIndex + (direction > 0 ? 1 : 0), 0, goalToMove);
  showToast(`Moved ${direction < 0 ? "up" : "down"}.`);
  render();
}

function openGoalDialog(goalId = null) {
  editingGoalId = goalId;
  const goal = activeKid().goals.find((item) => item.id === goalId);

  els.goalDialogTitle.textContent = goal ? "Edit Goal" : "Add Goal";
  els.goalName.value = goal?.title || "";
  els.goalCategory.value = normalizeCategory(goal?.category || "math");
  els.goalPoints.value = goal?.points || 10;
  els.goalDetails.value = goal?.details || "";
  els.deleteGoal.hidden = !goal;
  els.goalDialog.showModal();
  els.goalName.focus();
}

function closeGoalDialog() {
  editingGoalId = null;
  els.goalForm.reset();
  els.goalDialog.close();
}

function handleGoalSubmit(event) {
  event.preventDefault();
  if (event.submitter?.value === "cancel") {
    closeGoalDialog();
    return;
  }

  const goalData = {
    title: els.goalName.value.trim(),
    category: els.goalCategory.value,
    points: Number(els.goalPoints.value),
    details: els.goalDetails.value.trim(),
  };

  if (!goalData.title || !goalData.points) return;

  if (editingGoalId) {
    const kid = activeKid();
    kid.goals = kid.goals.map((goal) =>
      goal.id === editingGoalId
        ? {
            ...goal,
            ...goalData,
          }
        : goal,
    );
    showToast("Goal saved.");
  } else {
    addGoal(goalData);
  }

  closeGoalDialog();
  render();
}

function deleteCurrentGoal() {
  if (!editingGoalId) return;
  const kid = activeKid();
  kid.goals = kid.goals.map((goal) => (goal.id === editingGoalId ? { ...goal, active: false } : goal));
  Object.values(kid.days).forEach((day) => {
    day.completed = (day.completed || []).filter((id) => id !== editingGoalId);
  });
  closeGoalDialog();
  showToast("Goal removed.");
  render();
}

function openProfileDialog() {
  const kid = activeKid();
  els.profileName.value = kid.profile.name;
  els.profileDailyTarget.value = normalizePointTarget(kid.profile.dailyTarget, DEFAULT_DAILY_TARGET);
  els.profileRewardTarget.value = kid.profile.weeklyTarget;
  els.profileDialog.showModal();
  els.profileName.focus();
}

function handleProfileSubmit(event) {
  event.preventDefault();
  if (event.submitter?.value === "cancel") {
    els.profileDialog.close();
    return;
  }

  const kid = activeKid();
  kid.profile.name = els.profileName.value.trim() || "Kid";
  kid.profile.dailyTarget = normalizePointTarget(els.profileDailyTarget.value, DEFAULT_DAILY_TARGET);
  kid.profile.weeklyTarget = Math.max(10, Number(els.profileRewardTarget.value) || 100);
  els.profileDialog.close();
  showToast("Profile saved.");
  render();
}

function exportTrackerData() {
  saveState();
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `summer-goals-data-${toDateKey(new Date())}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  els.exportBackupData.value = data;
  els.exportDialog.showModal();
  els.exportBackupData.focus();
  els.exportBackupData.select();
  showToast("Backup data is ready.");
}

function closeExportDialog() {
  els.exportDialog.close();
}

function selectExportData() {
  els.exportBackupData.focus();
  els.exportBackupData.select();
}

async function copyExportData() {
  selectExportData();

  try {
    await navigator.clipboard.writeText(els.exportBackupData.value);
    showToast("Backup data copied.");
  } catch {
    document.execCommand("copy");
    showToast("Backup data selected.");
  }
}

function openImportPicker() {
  els.importFile.value = "";
  els.importFile.click();
}

async function importTrackerData(event) {
  const [file] = event.target.files;
  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());
    if (!isImportableState(parsed)) throw new Error("This is not tracker data.");

    hideCelebration();
    state = normalizeState(parsed);
    editingGoalId = null;
    els.categoryFilter.value = "all";
    render();
    showToast("Tracker data imported.");
  } catch {
    showToast("Could not import that file.");
  } finally {
    els.importFile.value = "";
  }
}

function isAccessUnlocked() {
  return sessionStorage.getItem(ACCESS_SESSION_KEY) === "true";
}

function showAccessGate() {
  hideCelebration();
  delete document.body.dataset.kidTheme;
  els.appShell.hidden = true;
  els.accessGate.hidden = false;
  els.accessPassword.value = "";
  els.accessError.hidden = true;
  window.requestAnimationFrame(() => els.accessPassword.focus());
}

function showApp() {
  els.accessGate.hidden = true;
  els.appShell.hidden = false;
  render();
}

function handleAccessSubmit(event) {
  event.preventDefault();
  const typedPassword = els.accessPassword.value.trim();

  if (typedPassword === ACCESS_PASSWORD) {
    sessionStorage.setItem(ACCESS_SESSION_KEY, "true");
    showApp();
    return;
  }

  els.accessError.hidden = false;
  els.accessPassword.select();
}

function lockApp() {
  sessionStorage.removeItem(ACCESS_SESSION_KEY);
  showAccessGate();
}

function initializeAccess() {
  if (isAccessUnlocked()) {
    showApp();
    return;
  }

  showAccessGate();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("show");
  }, 1800);
}

els.prevDay.addEventListener("click", () => {
  selectedDate = shiftDate(selectedDate, -1);
  render();
});

els.nextDay.addEventListener("click", () => {
  selectedDate = shiftDate(selectedDate, 1);
  render();
});

els.todayButton.addEventListener("click", () => {
  selectedDate = toDateKey(new Date());
  render();
});

els.datePicker.addEventListener("change", () => {
  selectedDate = els.datePicker.value || toDateKey(new Date());
  render();
});

els.accessForm.addEventListener("submit", handleAccessSubmit);
els.lockApp.addEventListener("click", lockApp);
els.categoryFilter.addEventListener("change", renderGoals);
els.openGoalForm.addEventListener("click", () => openGoalDialog());
els.goalForm.addEventListener("submit", handleGoalSubmit);
els.deleteGoal.addEventListener("click", deleteCurrentGoal);
els.editProfile.addEventListener("click", openProfileDialog);
els.exportData.addEventListener("click", exportTrackerData);
els.closeExport.addEventListener("click", closeExportDialog);
els.selectExportData.addEventListener("click", selectExportData);
els.copyExportData.addEventListener("click", copyExportData);
els.importData.addEventListener("click", openImportPicker);
els.importFile.addEventListener("change", importTrackerData);
els.profileForm.addEventListener("submit", handleProfileSubmit);
els.closeCelebration.addEventListener("click", hideCelebration);

els.noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  ensureDay(selectedDate).note = els.dailyNote.value.trim();
  saveState();
  showToast("Note saved.");
});

els.goalDialog.addEventListener("click", (event) => {
  if (event.target === els.goalDialog) closeGoalDialog();
});

els.profileDialog.addEventListener("click", (event) => {
  if (event.target === els.profileDialog) els.profileDialog.close();
});

els.exportDialog.addEventListener("click", (event) => {
  if (event.target === els.exportDialog) closeExportDialog();
});

initializeAccess();
