<div align="center">

# <span style="color:#7C83FD;">MASTER</span> <span style="color:#38BDF8;">DISCIPLINE</span>

### BUILD DISCIPLINE. TRACK YOUR PROGRESS. STAY CONSISTENT.

A personal productivity and DSA tracking desktop application built to organize daily habits, monitor coding practice, and keep track of personal progress.

<br>

<img src="https://img.shields.io/badge/Platform-Windows-0078D4?style=for-the-badge&logo=windows&logoColor=white" />
<img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
<img src="https://img.shields.io/badge/Electron-40-47848F?style=for-the-badge&logo=electron&logoColor=white" />
<img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
<img src="https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />

<br><br>

**A simple place to manage your habits, study routine, and daily progress.**

</div>

---

## 01. About the Project

MASTER DISCIPLINE is a Windows desktop application developed to bring daily habit tracking and Data Structures and Algorithms (DSA) progress tracking into one place.

It provides a structured way to record daily activities, monitor coding practice, and review previous records.

The idea behind the project is straightforward: make progress visible and build consistency through daily tracking.

---

## 02. Features

<table>
<tr>
<td width="50%" valign="top">

<h3>Daily Habits</h3>

Track your everyday routine through individual habit records.

- Mark habits as completed.
- Track daily completion.
- Maintain date-wise records.

</td>
<td width="50%" valign="top">

<h3>DSA Tracker</h3>

Record your Data Structures and Algorithms learning activity.

- Daily study hours.
- Topics studied.
- Coding problems attempted.
- Coding problems solved.

</td>
</tr>
<tr>
<td width="50%" valign="top">

<h3>Dashboard</h3>

View an overview of your daily tracking activity.

- Habit progress overview.
- Daily progress information.
- DSA tracking information.

</td>
<td width="50%" valign="top">

<h3>Analytics</h3>

Review your progress through available statistics.

- Weekly habit average.
- Weekly DSA study hours.
- Total attempted problems.
- Total solved problems.
- Last seven days' progress.

</td>
</tr>
<tr>
<td width="50%" valign="top">

<h3>History</h3>

Access your previously saved daily records.

- Browse previous dates.
- Review completed habits.
- Review recorded DSA activity.

</td>
<td width="50%" valign="top">

<h3>Backup & Restore</h3>

Manage your personal tracking records.

- Export records as JSON.
- Restore records from a backup.
- Keep a separate copy of your data.

</td>
</tr>
</table>

---

## 03. Technology Stack

The application uses the following technologies:

| Technology | Usage |
|:---|:---|
| React 19 | User interface |
| Vite 8 | Frontend development and production builds |
| Electron 40 | Windows desktop application |
| JavaScript | Application functionality |
| SQLite through sql.js | Local database storage |
| CSS | Application styling |

---

## 04. How It Works

MASTER DISCIPLINE combines a React-based interface with Electron and local database storage.

```text
       MASTER DISCIPLINE
               |
               v
        ELECTRON DESKTOP
               |
               v
         REACT INTERFACE
               |
               v
         DATABASE MODULE
               |
               v
          ELECTRON IPC
               |
               v
        SQLITE DATABASE
               |
               v
         LOCAL STORAGE
```

The Electron application stores its database in the application's local user-data directory. The application can maintain records between sessions without requiring an internet connection.

---

## 05. Getting Started

### Prerequisites

Install the following before running the project:

- [Node.js](https://nodejs.org/)
- npm
- [Git](https://git-scm.com/)

### Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/master-discipline.git
```

### Navigate to the Project

```bash
cd master-discipline
```

### Install Dependencies

```bash
npm install
```

### Run the Application

```bash
npm run electron:dev
```

This starts the Vite development server and launches the Electron desktop application.

---

## 06. Build for Windows

To generate a Windows installer:

```bash
npm run dist:win
```

The production build and Windows installer will be generated in the `release` directory.

Example:

```text
release/
├── win-unpacked/
└── MASTER DISCIPLINE Setup 1.0.0.exe
```

Run the generated setup file to install the application.

---

## 07. Project Structure

```text
master-discipline/
│
├── electron/
│   ├── main.js
│   └── preload.js
│
├── public/
│
├── src/
│   ├── App.jsx
│   ├── db.js
│   └── ...
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

---

## 08. Data Storage

MASTER DISCIPLINE uses SQLite through `sql.js` for local database storage in its Electron desktop version.

- Daily records are stored locally.
- Records remain available after restarting the application.
- JSON backup files can be exported.
- Existing backups can be restored.
- Daily tracking does not require an internet connection.

**Note:** Keep your backup files somewhere safe, especially before reinstalling or moving the application.

---

<div align="center">

## THE IDEA BEHIND MASTER DISCIPLINE

### Consistency is built one day at a time.

Track what you do. Understand your progress. Keep improving.

<br>

**MASTER DISCIPLINE**

*A personal project built with React, Electron, and SQLite.*

</div>