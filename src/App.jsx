import { useState, useEffect } from "react";
import "./App.css";

import {
  initDatabase,
  migrateOldRecords,
  getAllRecords,
  saveRecords,
  downloadBackup,
  restoreBackupFile,
} from "./db";

// =========================
// HABITS
// =========================

const habits = [
  { id: "fajr", name: "Fajr Prayer", category: "Prayer" },
  { id: "dhuhr", name: "Dhuhr Prayer", category: "Prayer" },
  { id: "asr", name: "Asr Prayer", category: "Prayer" },
  { id: "maghrib", name: "Maghrib Prayer", category: "Prayer" },
  { id: "isha", name: "Isha Prayer", category: "Prayer" },
  { id: "quran", name: "Quran Tilawat", category: "Daily" },
  { id: "eggs", name: "2 Eggs", category: "Nutrition" },
  { id: "roti", name: "Roti Twice", category: "Nutrition" },
  { id: "exercise", name: "Exercise", category: "Fitness" },
  { id: "cricket", name: "Cricket", category: "Fitness" },
  { id: "walk", name: "1 Hour Walk", category: "Fitness" },
  { id: "communication", name: "Communication Practice", category: "Growth" },
  { id: "vocabulary", name: "Vocabulary Practice", category: "Growth" },
  { id: "discipline", name: "Personal Discipline", category: "Discipline" },
];

// =========================
// DEFAULT DAILY RECORD
// =========================

const emptyRecord = {
  completed: {},
  dsaHours: "",
  dsaTopics: "",
  attempted: "",
  solved: "",
};

// =========================
// DATE HELPERS
// =========================

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getDayName(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-US", {
    weekday: "long",
  });
}

function getCompletionPercentage(record) {
  const completedCount = habits.filter(
    (habit) => record?.completed?.[habit.id]
  ).length;

  return Math.round((completedCount / habits.length) * 100);
}

// =========================
// APP
// =========================

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [selectedDate, setSelectedDate] = useState(getToday());

  const [records, setRecords] = useState({});

  const [databaseReady, setDatabaseReady] = useState(false);

  const [saveStatus, setSaveStatus] = useState("Loading database...");

  const [backupStatus, setBackupStatus] = useState("");

  const [restoreLoading, setRestoreLoading] = useState(false);

  // =========================
  // DATABASE INITIALIZATION
  // =========================

  useEffect(() => {
    async function loadDatabase() {
      try {
        await initDatabase();

        await migrateOldRecords();

        const savedRecords = await getAllRecords();

        const recordsMap = {};

        savedRecords.forEach((record) => {
          recordsMap[record.date] = {
            ...emptyRecord,
            ...record,
            completed: record.completed || {},
          };
        });

        setRecords(recordsMap);
        setDatabaseReady(true);
        setSaveStatus("All records loaded");
      } catch (error) {
        console.error("Database initialization failed:", error);
        setSaveStatus("Database error");
      }
    }

    loadDatabase();
  }, []);

  // =========================
  // SAVE RECORDS
  // =========================

  useEffect(() => {
    if (!databaseReady) return;

    let cancelled = false;

    async function saveToDatabase() {
      try {
        setSaveStatus("Saving...");

        await saveRecords(records);

        if (!cancelled) {
          setSaveStatus("All changes saved");
        }
      } catch (error) {
        console.error("Saving records failed:", error);

        if (!cancelled) {
          setSaveStatus("Save failed");
        }
      }
    }

    saveToDatabase();

    return () => {
      cancelled = true;
    };
  }, [records, databaseReady]);

  // =========================
  // CURRENT RECORD
  // =========================

  const currentRecord = {
    ...emptyRecord,
    ...(records[selectedDate] || {}),
    completed: records[selectedDate]?.completed || {},
  };

  // =========================
  // UPDATE CURRENT RECORD
  // =========================

  function updateCurrentRecord(updatedData) {
    setRecords((previousRecords) => {
      const oldRecord = previousRecords[selectedDate] || emptyRecord;

      return {
        ...previousRecords,
        [selectedDate]: {
          ...emptyRecord,
          ...oldRecord,
          ...updatedData,
          completed: {
            ...(oldRecord.completed || {}),
            ...(updatedData.completed || {}),
          },
        },
      };
    });
  }

  // =========================
  // TOGGLE HABIT
  // =========================

  function toggleHabit(habitId) {
    const updatedCompleted = {
      ...currentRecord.completed,
      [habitId]: !currentRecord.completed[habitId],
    };

    updateCurrentRecord({
      completed: updatedCompleted,
    });
  }

  // =========================
  // DSA INPUT HANDLER
  // =========================

  function updateDSA(field, value) {
    updateCurrentRecord({
      [field]: value,
    });
  }

  // =========================
  // BACKUP
  // =========================

  async function handleBackup() {
    try {
      setBackupStatus("Preparing backup...");

      const latestRecords = await getAllRecords();

      await downloadBackup(latestRecords);

      setBackupStatus("Backup downloaded successfully.");
    } catch (error) {
      console.error("Backup failed:", error);
      setBackupStatus("Backup failed. Please try again.");
    }
  }

  // =========================
  // RESTORE BACKUP
  // =========================

  async function handleRestore(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const confirmed = window.confirm(
      "Restoring a backup will replace your current records. Continue?"
    );

    if (!confirmed) {
      event.target.value = "";
      return;
    }

    try {
      setRestoreLoading(true);
      setBackupStatus("Restoring backup...");

      await restoreBackupFile(file);

      const restoredRecords = await getAllRecords();

      const recordsMap = {};

      restoredRecords.forEach((record) => {
        recordsMap[record.date] = {
          ...emptyRecord,
          ...record,
          completed: record.completed || {},
        };
      });

      setRecords(recordsMap);

      setBackupStatus("Backup restored successfully.");
    } catch (error) {
      console.error("Restore failed:", error);
      setBackupStatus("Restore failed. Please check your backup file.");
    } finally {
      setRestoreLoading(false);
      event.target.value = "";
    }
  }

  // =========================
  // STATISTICS
  // =========================

  const todayPercentage = getCompletionPercentage(currentRecord);

  const totalSavedDays = Object.keys(records).length;

  const totalCompletedHabits = habits.filter(
    (habit) => currentRecord.completed[habit.id]
  ).length;

  const totalDSAHours = Object.values(records).reduce(
    (total, record) => total + (Number(record.dsaHours) || 0),
    0
  );

  const totalAttempted = Object.values(records).reduce(
    (total, record) => total + (Number(record.attempted) || 0),
    0
  );

  const totalSolved = Object.values(records).reduce(
    (total, record) => total + (Number(record.solved) || 0),
    0
  );

  // =========================
  // WEEKLY ANALYTICS
  // =========================

  const weeklyData = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();

    date.setDate(date.getDate() - i);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    const dateString = `${year}-${month}-${day}`;

    const record = records[dateString] || emptyRecord;

    weeklyData.push({
      date: dateString,
      day: date.toLocaleDateString("en-US", {
        weekday: "short",
      }),
      percentage: getCompletionPercentage(record),
      dsaHours: Number(record.dsaHours) || 0,
    });
  }

  const weeklyAverage = Math.round(
    weeklyData.reduce((total, day) => total + day.percentage, 0) / 7
  );

  const weeklyDSAHours = weeklyData.reduce(
    (total, day) => total + day.dsaHours,
    0
  );

  // =========================
  // HISTORY
  // =========================

  const historyDates = Object.keys(records).sort((a, b) =>
    b.localeCompare(a)
  );

  // =========================
  // LOADING SCREEN
  // =========================

  if (!databaseReady) {
    return (
      <div className="loading-screen">
        <h1>MASTER DISCIPLINE</h1>
        <p>{saveStatus}</p>
      </div>
    );
  }

  // =========================
  // MAIN APP
  // =========================

  return (
    <div className="app-container">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="sidebar-logo">
          <h2>MASTER</h2>
          <span>DISCIPLINE</span>
        </div>

        <nav className="sidebar-nav">

          {[
            "Dashboard",
            "Daily Habits",
            "DSA Tracker",
            "Analytics",
            "History",
          ].map((page) => (
            <button
              key={page}
              className={`nav-item ${
                activePage === page ? "active" : ""
              }`}
              onClick={() => setActivePage(page)}
            >
              {page}
            </button>
          ))}

        </nav>

        <div className="sidebar-footer">
          <p>BUILT FOR CONSISTENCY</p>
          <span>MASTER DISCIPLINE © 2026</span>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOP HEADER */}

        <header className="top-header">

          <div>
            <p className="header-date">
              {getDayName(selectedDate)}, {formatDate(selectedDate)}
            </p>

            <h1>{activePage}</h1>
          </div>

          <div className="header-date-picker">
            <label htmlFor="selectedDate">Select Date</label>

            <input
              id="selectedDate"
              type="date"
              value={selectedDate}
              max={getToday()}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </div>

        </header>

        {/* SAVE STATUS */}

        <div className="save-status">
          <span
            className={
              saveStatus === "All changes saved"
                ? "status-success"
                : "status-pending"
            }
          >
            ● {saveStatus}
          </span>
        </div>

        {/* =========================
            DASHBOARD
        ========================= */}

        {activePage === "Dashboard" && (

          <section className="dashboard-workspace">

            <div className="welcome-section">
              <h2>Welcome Back!</h2>
              <p>
                Every disciplined day brings you closer to your goals.
              </p>
            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <p>Today's Progress</p>
                <h2>{todayPercentage}%</h2>
                <span>Daily completion</span>
              </div>

              <div className="stat-card">
                <p>Completed Habits</p>
                <h2>{totalCompletedHabits}/{habits.length}</h2>
                <span>Today's habits</span>
              </div>

              <div className="stat-card">
                <p>Total DSA Hours</p>
                <h2>{totalDSAHours.toFixed(1)}</h2>
                <span>All recorded days</span>
              </div>

              <div className="stat-card">
                <p>Saved Days</p>
                <h2>{totalSavedDays}</h2>
                <span>Days in your database</span>
              </div>

            </div>

            <div className="dashboard-grid">

              <div className="content-card">
                <h3>Today's Habits</h3>

                <div className="progress-container">
                  <div
                    className="progress-bar"
                    style={{ width: `${todayPercentage}%` }}
                  />
                </div>

                <p>{todayPercentage}% completed</p>

                <div className="habit-preview-list">
                  {habits.slice(0, 6).map((habit) => (
                    <div key={habit.id} className="habit-preview">
                      <span>{habit.name}</span>

                      <span>
                        {currentRecord.completed[habit.id]
                          ? "✓"
                          : "—"}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Daily Habits")}
                >
                  View All Habits
                </button>
              </div>

              <div className="content-card">
                <h3>DSA Overview</h3>

                <div className="dsa-overview-item">
                  <span>Study Hours</span>
                  <strong>
                    {Number(currentRecord.dsaHours) || 0} / 3.5 hrs
                  </strong>
                </div>

                <div className="dsa-overview-item">
                  <span>Problems Attempted</span>
                  <strong>{currentRecord.attempted || 0}</strong>
                </div>

                <div className="dsa-overview-item">
                  <span>Problems Solved</span>
                  <strong>{currentRecord.solved || 0}</strong>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("DSA Tracker")}
                >
                  Open DSA Tracker
                </button>
              </div>

            </div>

          </section>
        )}

        {/* =========================
            DAILY HABITS
        ========================= */}

        {activePage === "Daily Habits" && (

          <section className="habits-workspace">

            <div className="section-heading">
              <div>
                <h2>Daily Habits</h2>
                <p>Track your daily commitments.</p>
              </div>

              <div className="completion-badge">
                {todayPercentage}% Completed
              </div>
            </div>

            <div className="progress-container">
              <div
                className="progress-bar"
                style={{ width: `${todayPercentage}%` }}
              />
            </div>

            <div className="habits-list">

              {habits.map((habit) => (

                <div
                  key={habit.id}
                  className={`habit-card ${
                    currentRecord.completed[habit.id]
                      ? "completed"
                      : ""
                  }`}
                >

                  <div className="habit-information">
                    <h3>{habit.name}</h3>
                    <span>{habit.category}</span>
                  </div>

                  <button
                    className={`habit-toggle ${
                      currentRecord.completed[habit.id]
                        ? "checked"
                        : ""
                    }`}
                    onClick={() => toggleHabit(habit.id)}
                    aria-label={`Toggle ${habit.name}`}
                  >
                    {currentRecord.completed[habit.id] ? "✓" : "+"}
                  </button>

                </div>

              ))}

            </div>

          </section>
        )}

        {/* =========================
            DSA TRACKER
        ========================= */}

        {activePage === "DSA Tracker" && (

          <section className="dsa-workspace">

            <div className="section-heading">
              <div>
                <h2>DSA Progress Tracker</h2>
                <p>Build consistency through daily practice.</p>
              </div>

              <div className="completion-badge">
                Daily Target: 3.5 Hours
              </div>
            </div>

            <div className="dsa-form content-card">

              <div className="form-group">
                <label htmlFor="dsaHours">
                  Study Hours
                </label>

                <input
                  id="dsaHours"
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Example: 3.5"
                  value={currentRecord.dsaHours}
                  onChange={(event) =>
                    updateDSA("dsaHours", event.target.value)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="dsaTopics">
                  Topics / Lectures Completed
                </label>

                <textarea
                  id="dsaTopics"
                  rows="4"
                  placeholder="What did you study today?"
                  value={currentRecord.dsaTopics}
                  onChange={(event) =>
                    updateDSA("dsaTopics", event.target.value)
                  }
                />
              </div>

              <div className="dsa-input-grid">

                <div className="form-group">
                  <label htmlFor="attempted">
                    Problems Attempted
                  </label>

                  <input
                    id="attempted"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={currentRecord.attempted}
                    onChange={(event) =>
                      updateDSA("attempted", event.target.value)
                    }
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="solved">
                    Problems Solved
                  </label>

                  <input
                    id="solved"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={currentRecord.solved}
                    onChange={(event) =>
                      updateDSA("solved", event.target.value)
                    }
                  />
                </div>

              </div>

              <div className="dsa-summary">

                <div>
                  <span>Study Time</span>
                  <strong>
                    {Number(currentRecord.dsaHours) || 0} hours
                  </strong>
                </div>

                <div>
                  <span>Attempted</span>
                  <strong>{currentRecord.attempted || 0}</strong>
                </div>

                <div>
                  <span>Solved</span>
                  <strong>{currentRecord.solved || 0}</strong>
                </div>

              </div>

            </div>

          </section>
        )}

        {/* =========================
            ANALYTICS
        ========================= */}

        {activePage === "Analytics" && (

          <section className="analytics-workspace">

            <div className="section-heading">
              <div>
                <h2>Your Performance</h2>
                <p>Review your progress and consistency.</p>
              </div>
            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <p>Weekly Average</p>
                <h2>{weeklyAverage}%</h2>
                <span>Habit completion</span>
              </div>

              <div className="stat-card">
                <p>Weekly DSA Hours</p>
                <h2>{weeklyDSAHours.toFixed(1)}</h2>
                <span>Last 7 days</span>
              </div>

              <div className="stat-card">
                <p>Total Attempted</p>
                <h2>{totalAttempted}</h2>
                <span>All recorded days</span>
              </div>

              <div className="stat-card">
                <p>Total Solved</p>
                <h2>{totalSolved}</h2>
                <span>All recorded days</span>
              </div>

            </div>

            <div className="content-card weekly-analytics">

              <h3>Last 7 Days</h3>

              {weeklyData.map((day) => (

                <div className="weekly-day" key={day.date}>

                  <div className="weekly-day-heading">
                    <strong>{day.day}</strong>
                    <span>{day.percentage}%</span>
                  </div>

                  <div className="progress-container">
                    <div
                      className="progress-bar"
                      style={{ width: `${day.percentage}%` }}
                    />
                  </div>

                  <small>
                    DSA: {day.dsaHours} hours
                  </small>

                </div>

              ))}

            </div>

          </section>
        )}

        {/* =========================
            HISTORY
        ========================= */}

        {activePage === "History" && (

          <section className="history-workspace">

            <div className="history-header">

              <div>
                <h2>History</h2>
                <p>Your saved daily records.</p>
              </div>

              <div
                className="history-controls"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >

                <div className="saved-days-box">
                  <span>Saved Days</span>
                  <strong>{totalSavedDays}</strong>
                </div>

                <button
                  className="primary-button"
                  onClick={handleBackup}
                >
                  Create Backup
                </button>

                <label className="secondary-button">
                  {restoreLoading ? "Restoring..." : "Restore Backup"}

                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleRestore}
                    disabled={restoreLoading}
                    style={{ display: "none" }}
                  />
                </label>

              </div>

            </div>

            {backupStatus && (
              <div className="backup-status">
                {backupStatus}
              </div>
            )}

            {historyDates.length === 0 ? (

              <div className="empty-state">
                <h3>No History Yet</h3>
                <p>
                  Your daily records will appear here as you start tracking.
                </p>
              </div>

            ) : (

              <div className="history-list">

                {historyDates.map((date) => {

                  const record = records[date] || emptyRecord;

                  const percentage = getCompletionPercentage(record);

                  const completedCount = habits.filter(
                    (habit) => record.completed?.[habit.id]
                  ).length;

                  return (

                    <div className="history-card" key={date}>

                      <div className="history-card-header">

                        <div>
                          <h3>{formatDate(date)}</h3>
                          <span>{getDayName(date)}</span>
                        </div>

                        <div className="history-percentage">
                          {percentage}%
                        </div>

                      </div>

                      <div className="progress-container">
                        <div
                          className="progress-bar"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <div className="history-card-details">

                        <span>
                          Habits: {completedCount}/{habits.length}
                        </span>

                        <span>
                          DSA: {Number(record.dsaHours) || 0} hours
                        </span>

                        <span>
                          Attempted: {record.attempted || 0}
                        </span>

                        <span>
                          Solved: {record.solved || 0}
                        </span>

                      </div>

                      {record.dsaTopics && (
                        <div className="history-topics">
                          <strong>Topics:</strong>
                          <p>{record.dsaTopics}</p>
                        </div>
                      )}

                      <button
                        className="secondary-button"
                        onClick={() => {
                          setSelectedDate(date);
                          setActivePage("Daily Habits");
                        }}
                      >
                        View This Day
                      </button>

                    </div>

                  );
                })}

              </div>

            )}

          </section>
        )}

        {/* FOOTER */}

        <footer>
          MASTER DISCIPLINE © 2026 · BUILT FOR CONSISTENCY
        </footer>

      </main>

    </div>
  );
}

export default App;