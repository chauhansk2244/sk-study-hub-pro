// =====================================
// STUDYHUB - PAGE SYSTEM
// =====================================

const pageContent = document.getElementById("pageContent");
const navItems = document.querySelectorAll(".nav-item");

const workspace = document.getElementById("workspace");
const menuToggle = document.getElementById("menuToggle");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");

const globalSearch = document.getElementById("globalSearch");

// =====================================
// NOTES DATABASE - INDEXED DB
// =====================================

const NOTES_DB_NAME = "StudyHubNotesDB";

const NOTES_STORE_NAME = "notes";

let notesData = [];

let notesReady = false;

// Open database

function openNotesDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not supported in this browser."));

      return;
    }

    const request = indexedDB.open(NOTES_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(NOTES_STORE_NAME)) {
        db.createObjectStore(NOTES_STORE_NAME, {
          keyPath: "id",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () => reject(request.error);
  });
}

// Shared database connection promise

const notesDBPromise = openNotesDatabase();

// Read all notes

async function getAllNotesFromDB() {
  const db = await notesDBPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readonly");

    const store = transaction.objectStore(NOTES_STORE_NAME);

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);

    request.onerror = () => reject(request.error);
  });
}

// Add or update note

async function saveNoteToDB(note) {
  const db = await notesDBPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");

    const store = transaction.objectStore(NOTES_STORE_NAME);

    store.put(note);

    transaction.oncomplete = () => resolve(true);

    transaction.onerror = () => reject(transaction.error);

    transaction.onabort = () => reject(transaction.error);
  });
}

// Delete note

async function deleteNoteFromDB(noteId) {
  const db = await notesDBPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");

    transaction.objectStore(NOTES_STORE_NAME).delete(noteId);

    transaction.oncomplete = () => resolve(true);

    transaction.onerror = () => reject(transaction.error);

    transaction.onabort = () => reject(transaction.error);
  });
}

// Initialize notes

async function initializeNotesDatabase() {
  try {
    notesData = await getAllNotesFromDB();

    notesReady = true;

    if (currentPage === "notes" || currentPage === "dashboard") {
      renderPage(currentPage);
    }
  } catch (error) {
    console.error("Notes database error:", error);

    notesReady = false;

    alert(
      "Notes database open nahi ho paya. Browser storage permission check karo.",
    );
  }
}

// Find note by ID

function getNoteById(noteId) {
  return notesData.find((note) => note.id === noteId);
}

// Format note date

function formatNoteDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
// =====================================
// ALL PAGES
// =====================================
// =====================================
// SYLLABUS DATA STORAGE
// =====================================

const SYLLABUS_STORAGE_KEY = "studyhub_syllabus_v1";

const DEFAULT_SYLLABUS = [
  {
    id: "html",
    name: "HTML",
    description: "HyperText Markup Language",
    topics: [
      {
        id: "html-1",
        name: "HTML Structure",
        completed: true,
        subtopics: [
          {
            id: "html-1-1",
            name: "DOCTYPE",
            completed: true,
          },
          {
            id: "html-1-2",
            name: "Head and Body",
            completed: true,
          },
        ],
      },
      {
        id: "html-2",
        name: "HTML Forms",
        completed: false,
        subtopics: [],
      },
    ],
  },

  {
    id: "css",
    name: "CSS",
    description: "Cascading Style Sheets",
    topics: [
      {
        id: "css-1",
        name: "CSS Box Model",
        completed: true,
        subtopics: [],
      },
      {
        id: "css-2",
        name: "Flexbox",
        completed: true,
        subtopics: [],
      },
      {
        id: "css-3",
        name: "CSS Grid",
        completed: false,
        subtopics: [],
      },
    ],
  },

  {
    id: "javascript",
    name: "JavaScript",
    description: "JavaScript Programming Language",
    topics: [
      {
        id: "js-1",
        name: "Variables and Data Types",
        completed: true,
        subtopics: [],
      },
      {
        id: "js-2",
        name: "Functions",
        completed: true,
        subtopics: [],
      },
      {
        id: "js-3",
        name: "DOM Manipulation",
        completed: false,
        subtopics: [],
      },
    ],
  },

  {
    id: "react",
    name: "React JS",
    description: "Frontend JavaScript Library",
    topics: [
      {
        id: "react-1",
        name: "Components",
        completed: false,
        subtopics: [],
      },
    ],
  },

  {
    id: "node",
    name: "Node JS",
    description: "Backend JavaScript Runtime",
    topics: [
      {
        id: "node-1",
        name: "Node JS Basics",
        completed: false,
        subtopics: [],
      },
    ],
  },
];

// Load saved data

function loadSyllabusData() {
  try {
    const savedData = localStorage.getItem(SYLLABUS_STORAGE_KEY);

    if (savedData !== null) {
      const parsedData = JSON.parse(savedData);

      if (Array.isArray(parsedData)) {
        return parsedData;
      }
    }
  } catch (error) {
    console.error("Syllabus data load error:", error);
  }

  return JSON.parse(JSON.stringify(DEFAULT_SYLLABUS));
}

// Main syllabus array

let syllabusData = loadSyllabusData();

// Save data

function saveSyllabusData() {
  try {
    localStorage.setItem(SYLLABUS_STORAGE_KEY, JSON.stringify(syllabusData));

    return true;
  } catch (error) {
    console.error("Syllabus save error:", error);

    alert("Data save nahi ho paya. Browser storage check karo.");

    return false;
  }
}

// Generate unique IDs

function createSyllabusId(prefix = "item") {
  return (
    prefix + "-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8)
  );
}

// Protect user-entered text before displaying it

function escapeHTML(value) {
  const characters = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => characters[character],
  );
}

// Find subject

function getSyllabusSubject(subjectId) {
  return syllabusData.find((subject) => subject.id === subjectId);
}

// Find topic

function getSyllabusTopic(subjectId, topicId) {
  const subject = getSyllabusSubject(subjectId);

  if (!subject) return null;

  return (subject.topics || []).find((topic) => topic.id === topicId);
}
const pages = {
  // 1. DASHBOARD
  dashboard: {
    title: "Dashboard",
    subtitle: "Welcome back! Here's your learning overview.",

    html: `

            <div class="stats-grid">

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">◷</div>
                    <p>Total Study Hours</p>
                    <h2>42.5 Hrs</h2>
                    <small>↑ 12% this week</small>
                </div>

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">☑</div>
                    <p>Completed Tasks</p>
                    <h2>18 / 25</h2>
                    <small>7 tasks remaining</small>
                </div>

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">▤</div>
                    <p>Syllabus Progress</p>
                    <h2>68%</h2>
                    <small>Keep learning!</small>
                </div>

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">🔥</div>
                    <p>Study Streak</p>
                    <h2>7 Days</h2>
                    <small>Best streak: 15 days</small>
                </div>

            </div>


            <div class="content-grid">

                <div class="panel" data-searchable>

                    <h3 class="panel-title">Weekly Study Activity</h3>

                    <p class="panel-description">
                        Your study hours this week
                    </p>

                    <div class="chart">

                        <div class="chart-column">
                            <div class="chart-bar" style="height:40%"></div>
                            <small>Mon</small>
                        </div>

                        <div class="chart-column">
                            <div class="chart-bar" style="height:65%"></div>
                            <small>Tue</small>
                        </div>

                        <div class="chart-column">
                            <div class="chart-bar" style="height:50%"></div>
                            <small>Wed</small>
                        </div>

                        <div class="chart-column">
                            <div class="chart-bar" style="height:85%"></div>
                            <small>Thu</small>
                        </div>

                        <div class="chart-column">
                            <div class="chart-bar" style="height:60%"></div>
                            <small>Fri</small>
                        </div>

                        <div class="chart-column">
                            <div class="chart-bar" style="height:95%"></div>
                            <small>Sat</small>
                        </div>

                        <div class="chart-column">
                            <div class="chart-bar" style="height:30%"></div>
                            <small>Sun</small>
                        </div>

                    </div>

                </div>


                <div class="panel" data-searchable>

                    <h3 class="panel-title">Today's Study Plan</h3>

                    <div class="item-list">

                        <div class="list-item">
                            <div class="item-info">
                                <strong>JavaScript DOM</strong>
                                <small>8:00 AM - 10:00 AM</small>
                            </div>
                            <span class="badge">Completed</span>
                        </div>

                        <div class="list-item">
                            <div class="item-info">
                                <strong>React JS</strong>
                                <small>11:00 AM - 12:00 PM</small>
                            </div>
                            <span class="badge">Pending</span>
                        </div>

                        <div class="list-item">
                            <div class="item-info">
                                <strong>English Practice</strong>
                                <small>4:00 PM - 5:00 PM</small>
                            </div>
                            <span class="badge">Upcoming</span>
                        </div>

                    </div>

                </div>

            </div>


            <div class="panel" data-searchable>

                <h3 class="panel-title">Overall Learning Progress</h3>

                <div class="progress-info">
                    <span>JavaScript</span>
                    <span>75%</span>
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:75%"></div>
                </div>

                <div class="progress-info">
                    <span>React JS</span>
                    <span>45%</span>
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:45%"></div>
                </div>

                <div class="progress-info">
                    <span>English</span>
                    <span>60%</span>
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:60%"></div>
                </div>

            </div>

        `,
  },

  // 2. SYLLABUS
  syllabus: {
    title: "My Syllabus",
    subtitle: "Manage your subjects, topics and learning progress.",

    html: `

            <div class="stats-grid">

                <div class="stat-card" data-searchable>
                    <p>Total Subjects</p>
                    <h2>5</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Total Topics</p>
                    <h2>120</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Completed</p>
                    <h2>82</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Remaining</p>
                    <h2>38</h2>
                </div>

            </div>


            <div class="panel">

                <h3 class="panel-title">Subject List</h3>

                <div class="table-wrap">

                    <table>

                        <thead>
                            <tr>
                                <th>Subject</th>
                                <th>Total Topics</th>
                                <th>Completed</th>
                                <th>Progress</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>

                            <tr data-searchable>
                                <td>HTML</td>
                                <td>20</td>
                                <td>20</td>
                                <td>100%</td>
                                <td><span class="badge">Done</span></td>
                            </tr>

                            <tr data-searchable>
                                <td>CSS</td>
                                <td>25</td>
                                <td>25</td>
                                <td>100%</td>
                                <td><span class="badge">Done</span></td>
                            </tr>

                            <tr data-searchable>
                                <td>JavaScript</td>
                                <td>35</td>
                                <td>25</td>
                                <td>71%</td>
                                <td><span class="badge">Running</span></td>
                            </tr>

                            <tr data-searchable>
                                <td>React JS</td>
                                <td>20</td>
                                <td>8</td>
                                <td>40%</td>
                                <td><span class="badge">Running</span></td>
                            </tr>

                            <tr data-searchable>
                                <td>Node JS</td>
                                <td>20</td>
                                <td>4</td>
                                <td>20%</td>
                                <td><span class="badge">Pending</span></td>
                            </tr>

                        </tbody>

                    </table>

                </div>

            </div>

        `,
  },

  // 3. NOTES
  notes: {
    title: "My Notes",
    subtitle: "Your personal study notes in one place.",

    html: `

            <div class="notes-grid">

                <div class="note-card" data-searchable>
                    <div class="card-symbol">📘</div>
                    <h3>HTML Notes</h3>
                    <p>HTML tags, elements, forms and semantic HTML.</p>
                    <span class="badge">12 Topics</span>
                </div>

                <div class="note-card" data-searchable>
                    <div class="card-symbol">🎨</div>
                    <h3>CSS Notes</h3>
                    <p>Flexbox, Grid, responsive design and animations.</p>
                    <span class="badge">18 Topics</span>
                </div>

                <div class="note-card" data-searchable>
                    <div class="card-symbol">⚡</div>
                    <h3>JavaScript Notes</h3>
                    <p>Variables, loops, arrays, objects and DOM.</p>
                    <span class="badge">25 Topics</span>
                </div>

                <div class="note-card" data-searchable>
                    <div class="card-symbol">⚛️</div>
                    <h3>React Notes</h3>
                    <p>Components, props, state and hooks.</p>
                    <span class="badge">10 Topics</span>
                </div>

                <div class="note-card" data-searchable>
                    <div class="card-symbol">🗄️</div>
                    <h3>Backend Notes</h3>
                    <p>Node JS, Express and MongoDB.</p>
                    <span class="badge">8 Topics</span>
                </div>

            </div>

        `,
  },

  // 4. TASKS
  tasks: {
    title: "My Tasks",
    subtitle: "Track your daily learning activities.",

    html: `

            <div class="stats-grid">

                <div class="stat-card" data-searchable>
                    <p>Total Tasks</p>
                    <h2>5</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Completed Tasks</p>
                    <h2 id="completedTasks">0</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Pending Tasks</p>
                    <h2 id="pendingTasks">5</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Task Progress</p>
                    <h2 id="taskPercent">0%</h2>
                </div>

            </div>


            <div class="panel">

                <h3 class="panel-title">Today's Tasks</h3>

                <div class="task-list">

                    <label class="task-row" data-searchable>
                        <input type="checkbox" class="task-check">
                        <span class="task-label">Complete JavaScript DOM</span>
                    </label>

                    <label class="task-row" data-searchable>
                        <input type="checkbox" class="task-check">
                        <span class="task-label">Practice 5 JavaScript problems</span>
                    </label>

                    <label class="task-row" data-searchable>
                        <input type="checkbox" class="task-check">
                        <span class="task-label">Study React Components</span>
                    </label>

                    <label class="task-row" data-searchable>
                        <input type="checkbox" class="task-check">
                        <span class="task-label">English Speaking Practice</span>
                    </label>

                    <label class="task-row" data-searchable>
                        <input type="checkbox" class="task-check">
                        <span class="task-label">Revise previous topics</span>
                    </label>

                </div>

            </div>

        `,
  },

  // 5. STUDY TIMER
  timer: {
    title: "Study Timer",
    subtitle: "Focus on your learning with a Pomodoro timer.",

    html: `

            <div class="panel timer-panel">

                <span class="badge">POMODORO SESSION</span>

                <div class="timer-display" id="timerDisplay">
                    25:00
                </div>

                <p class="page-subtitle" id="timerStatus">
                    Ready to focus? Start your study session.
                </p>

                <div class="timer-controls">

                    <button class="primary-btn" id="timerStart">
                        Start
                    </button>

                    <button class="secondary-btn" id="timerReset">
                        Reset
                    </button>

                </div>

            </div>

        `,
  },

  // 6. CALENDAR
  calendar: {
    title: "Study Calendar",
    subtitle: "Manage your daily study schedule.",

    html: `

            <div class="panel">

                <h3 class="panel-title">Study Week</h3>

                <p class="panel-description">
                    Your weekly study schedule
                </p>

                <div class="calendar-grid">

                    <div class="calendar-day" data-searchable>
                        <small>MON</small>
                        <strong>01</strong>
                        <span>Study</span>
                    </div>

                    <div class="calendar-day" data-searchable>
                        <small>TUE</small>
                        <strong>02</strong>
                        <span>Revision</span>
                    </div>

                    <div class="calendar-day" data-searchable>
                        <small>WED</small>
                        <strong>03</strong>
                        <span>Practice</span>
                    </div>

                    <div class="calendar-day" data-searchable>
                        <small>THU</small>
                        <strong>04</strong>
                        <span>Study</span>
                    </div>

                    <div class="calendar-day today" data-searchable>
                        <small>FRI</small>
                        <strong>05</strong>
                        <span>Today</span>
                    </div>

                    <div class="calendar-day" data-searchable>
                        <small>SAT</small>
                        <strong>06</strong>
                        <span>Quiz</span>
                    </div>

                    <div class="calendar-day" data-searchable>
                        <small>SUN</small>
                        <strong>07</strong>
                        <span>Revision</span>
                    </div>

                </div>

            </div>

            <div class="panel" style="margin-top:15px">
                <h3 class="panel-title">Upcoming Activities</h3>

                <div class="item-list">

                    <div class="list-item">
                        <strong>JavaScript Revision</strong>
                        <span class="badge">Study</span>
                    </div>

                    <div class="list-item">
                        <strong>Weekly Quiz</strong>
                        <span class="badge">Quiz</span>
                    </div>

                    <div class="list-item">
                        <strong>Project Practice</strong>
                        <span class="badge">Practice</span>
                    </div>

                </div>
            </div>

        `,
  },

  // 7. REVISION
  revision: {
    title: "Revision Center",
    subtitle: "Revise your completed topics regularly.",

    html: `

            <div class="revision-list">

                <div class="revision-card" data-searchable>
                    <div>
                        <h3>JavaScript Arrays</h3>
                        <p>Last revised: 2 days ago</p>
                    </div>
                    <button class="small-button" data-revision-toggle>
                        Mark Revised
                    </button>
                </div>

                <div class="revision-card" data-searchable>
                    <div>
                        <h3>JavaScript Functions</h3>
                        <p>Last revised: 4 days ago</p>
                    </div>
                    <button class="small-button" data-revision-toggle>
                        Mark Revised
                    </button>
                </div>

                <div class="revision-card" data-searchable>
                    <div>
                        <h3>CSS Flexbox</h3>
                        <p>Last revised: 1 day ago</p>
                    </div>
                    <button class="small-button" data-revision-toggle>
                        Mark Revised
                    </button>
                </div>

                <div class="revision-card" data-searchable>
                    <div>
                        <h3>HTML Forms</h3>
                        <p>Last revised: 5 days ago</p>
                    </div>
                    <button class="small-button" data-revision-toggle>
                        Mark Revised
                    </button>
                </div>

            </div>

        `,
  },

  // 8. QUIZ
  quiz: {
    title: "Quiz Center",
    subtitle: "Test your knowledge with quick practice questions.",

    html: `

            <div class="panel" data-searchable>

                <span class="badge">JAVASCRIPT QUIZ</span>

                <h3 class="panel-title" style="margin-top:18px">
                    Question 1
                </h3>

                <p class="page-subtitle">
                    Which keyword declares a block-scoped variable
                    that can be reassigned?
                </p>

                <div id="quizOptions">

                    <button class="quiz-option" data-answer="wrong">
                        A. var
                    </button>

                    <button class="quiz-option" data-answer="correct">
                        B. let
                    </button>

                    <button class="quiz-option" data-answer="wrong">
                        C. function
                    </button>

                    <button class="quiz-option" data-answer="wrong">
                        D. return
                    </button>

                </div>

                <p class="quiz-feedback" id="quizFeedback"></p>

            </div>

        `,
  },

  // 9. RESOURCES
  resources: {
    title: "Learning Resources",
    subtitle: "Useful learning materials and study resources.",

    html: `

            <div class="resource-grid">

                <div class="resource-card" data-searchable>
                    <div class="card-symbol">🌐</div>
                    <h3>HTML Resources</h3>
                    <p>HTML tutorials, documentation and practice material.</p>
                </div>

                <div class="resource-card" data-searchable>
                    <div class="card-symbol">🎨</div>
                    <h3>CSS Resources</h3>
                    <p>CSS properties, layouts, animations and examples.</p>
                </div>

                <div class="resource-card" data-searchable>
                    <div class="card-symbol">⚡</div>
                    <h3>JavaScript Resources</h3>
                    <p>JavaScript documentation and coding practice.</p>
                </div>

                <div class="resource-card" data-searchable>
                    <div class="card-symbol">⚛️</div>
                    <h3>React Resources</h3>
                    <p>React documentation, hooks and components.</p>
                </div>

                <div class="resource-card" data-searchable>
                    <div class="card-symbol">🗄️</div>
                    <h3>Backend Resources</h3>
                    <p>Node.js, Express.js and MongoDB learning.</p>
                </div>

                <div class="resource-card" data-searchable>
                    <div class="card-symbol">🤖</div>
                    <h3>AI Resources</h3>
                    <p>AI tools, APIs and prompt engineering materials.</p>
                </div>

            </div>

        `,
  },

  // 10. PROGRESS
  progress: {
    title: "My Progress",
    subtitle: "Analyze your learning performance.",

    html: `

            <div class="stats-grid">

                <div class="stat-card" data-searchable>
                    <p>Overall Progress</p>
                    <h2>68%</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Study Hours</p>
                    <h2>42.5</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Topics Completed</p>
                    <h2>82</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Achievements</p>
                    <h2>12</h2>
                </div>

            </div>


            <div class="panel">

                <h3 class="panel-title">Subject Performance</h3>

                <div class="progress-item" data-searchable>
                    <div class="progress-info">
                        <span>HTML</span>
                        <span>100%</span>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:100%"></div>
                    </div>
                </div>

                <div class="progress-item" data-searchable>
                    <div class="progress-info">
                        <span>CSS</span>
                        <span>90%</span>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:90%"></div>
                    </div>
                </div>

                <div class="progress-item" data-searchable>
                    <div class="progress-info">
                        <span>JavaScript</span>
                        <span>75%</span>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:75%"></div>
                    </div>
                </div>

                <div class="progress-item" data-searchable>
                    <div class="progress-info">
                        <span>React JS</span>
                        <span>45%</span>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:45%"></div>
                    </div>
                </div>

                <div class="progress-item" data-searchable>
                    <div class="progress-info">
                        <span>Node JS</span>
                        <span>20%</span>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:20%"></div>
                    </div>
                </div>

            </div>

        `,
  },

  // 11. BOOKMARK
  bookmark: {
    title: "My Bookmarks",
    subtitle: "Your saved topics and important materials.",

    html: `

            <div class="bookmark-list">

                <div class="bookmark-card" data-searchable>
                    <div>
                        <h3>JavaScript Event Delegation</h3>
                        <p>JavaScript • DOM</p>
                    </div>
                    <span class="badge">Saved</span>
                </div>

                <div class="bookmark-card" data-searchable>
                    <div>
                        <h3>CSS Grid Layout</h3>
                        <p>CSS • Layout</p>
                    </div>
                    <span class="badge">Saved</span>
                </div>

                <div class="bookmark-card" data-searchable>
                    <div>
                        <h3>React useState Hook</h3>
                        <p>React • Hooks</p>
                    </div>
                    <span class="badge">Saved</span>
                </div>

                <div class="bookmark-card" data-searchable>
                    <div>
                        <h3>Async JavaScript</h3>
                        <p>JavaScript • Advanced</p>
                    </div>
                    <span class="badge">Saved</span>
                </div>

            </div>

        `,
  },

  // 12. SETTINGS
  settings: {
    title: "Settings",
    subtitle: "Customize your StudyHub dashboard.",

    html: `

            <div class="panel">

                <h3 class="panel-title">Appearance Settings</h3>

                <div class="setting-row">

                    <div>
                        <h3>Dashboard Theme</h3>
                        <p>Choose your preferred color theme.</p>
                    </div>

                    <div class="theme-options">

                        <button class="theme-option" data-theme-choice="purple">
                            Purple
                        </button>

                        <button class="theme-option" data-theme-choice="blue">
                            Blue
                        </button>

                        <button class="theme-option" data-theme-choice="green">
                            Green
                        </button>

                        <button class="theme-option" data-theme-choice="light">
                            Light
                        </button>

                    </div>

                </div>

                <div class="setting-row">

                    <div>
                        <h3>Dashboard Information</h3>
                        <p>StudyHub student dashboard.</p>
                    </div>

                    <span class="badge">Version 1.0</span>

                </div>

                <div class="setting-row">

                    <div>
                        <h3>Display</h3>
                        <p>Responsive laptop, tablet and mobile layout.</p>
                    </div>

                    <span class="badge">Enabled</span>

                </div>

            </div>

        `,
  },
};

// =====================================
// SYLLABUS PAGE RENDER FUNCTION
// =====================================

function renderSyllabusPage() {
  // Calculate total subjects

  const totalSubjects = syllabusData.length;

  // Calculate total topics

  const allTopics = syllabusData.flatMap((subject) => subject.topics || []);

  const totalTopics = allTopics.length;

  // Calculate completed topics

  const completedTopics = allTopics.filter((topic) => topic.completed).length;

  // Calculate remaining topics

  const remainingTopics = totalTopics - completedTopics;

  // Overall progress

  const overallProgress =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  // Create subject cards

  const subjectCards = syllabusData
    .map((subject) => {
      const topics = subject.topics || [];

      const topicCount = topics.length;

      const completedCount = topics.filter((topic) => topic.completed).length;

      const subjectProgress =
        topicCount > 0 ? Math.round((completedCount / topicCount) * 100) : 0;

      // Create topic list

      const topicsHTML = topics
        .map((topic) => {
          const subtopics = topic.subtopics || [];

          // Create subtopics

          const subtopicsHTML = subtopics
            .map((subtopic) => {
              return `

                    <div class="subtopic-row" data-searchable>

                        <label class="completion-control">

                            <input
                                type="checkbox"
                                data-action="toggle-subtopic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}"
                                data-subtopic-id="${subtopic.id}"
                                ${subtopic.completed ? "checked" : ""}
                            >

                            <span class="topic-name">
                                ${escapeHTML(subtopic.name)}
                            </span>

                        </label>

                        <div class="topic-actions">

                            <button
                                class="action-btn"
                                type="button"
                                data-action="edit-subtopic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}"
                                data-subtopic-id="${subtopic.id}">
                                Edit
                            </button>

                            <button
                                class="action-btn delete-btn"
                                type="button"
                                data-action="delete-subtopic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}"
                                data-subtopic-id="${subtopic.id}">
                                Delete
                            </button>

                        </div>

                    </div>

                `;
            })
            .join("");

          return `

                <div class="syllabus-topic" data-searchable>

                    <div class="topic-main">

                        <label class="completion-control">

                            <input
                                type="checkbox"
                                data-action="toggle-topic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}"
                                ${topic.completed ? "checked" : ""}
                            >

                            <span class="topic-name">
                                ${escapeHTML(topic.name)}
                            </span>

                        </label>

                        <div class="topic-actions">

                            <button
                                class="action-btn"
                                type="button"
                                data-action="add-subtopic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}">
                                + Subtopic
                            </button>

                            <button
                                class="action-btn"
                                type="button"
                                data-action="edit-topic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}">
                                Edit
                            </button>

                            <button
                                class="action-btn delete-btn"
                                type="button"
                                data-action="delete-topic"
                                data-subject-id="${subject.id}"
                                data-topic-id="${topic.id}">
                                Delete
                            </button>

                        </div>

                    </div>

                    ${
                      subtopics.length > 0
                        ? `

                        <div class="subtopic-list">
                            ${subtopicsHTML}
                        </div>

                    `
                        : ""
                    }

                </div>

            `;
        })
        .join("");

      return `

            <div class="subject-card" data-searchable>

                <div class="subject-header">

                    <div>

                        <h3>${escapeHTML(subject.name)}</h3>

                        <p class="subject-description">
                            ${escapeHTML(subject.description || "No description added")}
                        </p>

                        <span class="badge">
                            ${completedCount} / ${topicCount} Topics Completed
                        </span>

                    </div>

                    <div class="subject-actions">

                        <button
                            class="action-btn"
                            type="button"
                            data-action="edit-subject"
                            data-subject-id="${subject.id}">
                            ✎ Edit
                        </button>

                        <button
                            class="action-btn delete-btn"
                            type="button"
                            data-action="delete-subject"
                            data-subject-id="${subject.id}">
                            Delete
                        </button>

                    </div>

                </div>


                <div class="subject-progress">

                    <div class="progress-info">

                        <span>Subject Progress</span>

                        <span>${subjectProgress}%</span>

                    </div>

                    <div class="progress-track">

                        <div
                            class="progress-fill"
                            style="width:${subjectProgress}%">
                        </div>

                    </div>

                </div>


                <div class="topic-heading">

                    <h4>Topics (${topicCount})</h4>

                    <button
                        class="action-btn"
                        type="button"
                        data-action="add-topic"
                        data-subject-id="${subject.id}">
                        + Add Topic
                    </button>

                </div>


                <div class="topic-list">

                    ${
                      topicCount > 0
                        ? topicsHTML
                        : `

                        <p class="empty-state">
                            Abhi koi topic add nahi hua hai.
                        </p>

                    `
                    }

                </div>

            </div>

        `;
    })
    .join("");

  // Return complete syllabus page

  return `

        <div class="syllabus-toolbar">

            <div>
                <span class="badge">SYLLABUS MANAGEMENT</span>
            </div>

            <button
                class="add-syllabus-btn"
                type="button"
                data-action="add-subject">

                + Add Syllabus

            </button>

        </div>


        <!-- SUMMARY CARDS -->

        <div class="syllabus-summary">

            <div class="stat-card">

                <div class="stat-icon">▤</div>

                <p>Total Subjects</p>

                <h2>${totalSubjects}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">☷</div>

                <p>Total Topics</p>

                <h2>${totalTopics}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">☑</div>

                <p>Completed</p>

                <h2>${completedTopics}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">◷</div>

                <p>Remaining</p>

                <h2>${remainingTopics}</h2>

            </div>

        </div>


        <!-- OVERALL PROGRESS -->

        <div class="panel" style="margin-bottom:20px;">

            <div class="progress-info">

                <strong>Overall Syllabus Progress</strong>

                <span>${overallProgress}%</span>

            </div>

            <div class="progress-track">

                <div
                    class="progress-fill"
                    style="width:${overallProgress}%">
                </div>

            </div>

        </div>


        <!-- SUBJECT CARDS -->

        <div class="subject-list">

            ${
              subjectCards.length > 0
                ? subjectCards
                : `

                <div class="empty-syllabus">

                    <h3>No Syllabus Added Yet</h3>

                    <p>
                        Apna pehla subject add karne ke liye
                        Add Syllabus button par click karo.
                    </p>

                </div>

            `
            }

        </div>


        <!-- MODAL CONTAINER -->

        <div id="syllabusModalRoot"></div>

    `;
}
// =====================================
// NOTES PAGE RENDER
// =====================================

function renderNotesPage() {
  if (!notesReady) {
    return `

            <div class="empty-syllabus">

                <h3>Loading Your Notes...</h3>

                <p>Please wait while your notes are loaded.</p>

            </div>

        `;
  }

  const totalNotes = notesData.length;

  const totalPDFs = notesData.filter((note) => note.pdfBlob).length;

  const textNotes = totalNotes - totalPDFs;

  const notesHTML = notesData
    .map((note) => {
      const pdfAttached = Boolean(note.pdfBlob);

      const preview = note.content
        ? note.content.slice(0, 130)
        : "No description added.";

      return `

            <div class="note-card" data-searchable>

                <div class="subject-header">

                    <div class="card-symbol">📘</div>

                    <span class="badge">STUDY NOTE</span>

                </div>


                <h3>${escapeHTML(note.title)}</h3>


                <p class="note-description">
                    ${escapeHTML(preview)}
                    ${note.content && note.content.length > 130 ? "..." : ""}
                </p>


                <div class="note-meta">

                    <span>
                        ${formatNoteDate(note.updatedAt || note.createdAt)}
                    </span>

                    ${
                      pdfAttached
                        ? `

                        <span class="pdf-badge">
                            PDF Attached
                        </span>

                    `
                        : `

                        <span class="badge">
                            Text Note
                        </span>

                    `
                    }

                </div>


                ${
                  pdfAttached
                    ? `

                    <p class="file-info">
                        📄 ${escapeHTML(note.pdfName || "Document.pdf")}
                    </p>

                `
                    : ""
                }


                <div class="note-card-actions">

                    <button
                        class="action-btn"
                        type="button"
                        data-note-action="view"
                        data-note-id="${note.id}">
                        View
                    </button>

                    <button
                        class="action-btn"
                        type="button"
                        data-note-action="edit"
                        data-note-id="${note.id}">
                        ✎ Edit
                    </button>

                    <button
                        class="action-btn delete-btn"
                        type="button"
                        data-note-action="delete"
                        data-note-id="${note.id}">
                        Delete
                    </button>

                </div>


                ${
                  pdfAttached
                    ? `

                    <button
                        class="primary-btn"
                        style="width:100%;margin-top:10px;"
                        type="button"
                        data-note-action="open-pdf"
                        data-note-id="${note.id}">
                        📖 Open PDF
                    </button>

                `
                    : ""
                }

            </div>

        `;
    })
    .join("");

  return `

        <!-- NOTES TOOLBAR -->

        <div class="notes-toolbar">

            <span class="badge">
                NOTES MANAGEMENT
            </span>

            <button
                class="add-syllabus-btn"
                type="button"
                data-note-action="add">
                + Add Notes
            </button>

        </div>


        <!-- NOTES SUMMARY -->

        <div class="notes-summary">

            <div class="stat-card">

                <div class="stat-icon">📚</div>

                <p>Total Notes</p>

                <h2>${totalNotes}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">📄</div>

                <p>PDF Files</p>

                <h2>${totalPDFs}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">📝</div>

                <p>Text Notes</p>

                <h2>${textNotes}</h2>

            </div>

        </div>


        <!-- NOTES CARDS -->

        <div class="notes-grid">

            ${
              totalNotes > 0
                ? notesHTML
                : `

                <div class="empty-syllabus">

                    <h3>No Notes Added Yet</h3>

                    <p>
                        Apna pehla note ya PDF upload karne ke liye
                        Add Notes button par click karo.
                    </p>

                </div>

            `
            }

        </div>


        <!-- NOTES MODAL -->

        <div id="notesModalRoot"></div>

        <!-- PDF VIEWER -->

        <div id="pdfViewerRoot"></div>

    `;
}

// =====================================
// STUDYHUB CALENDAR DATABASE
// =====================================

const CALENDAR_STORAGE_KEY = "studyhub_calendar_v1";

let calendarEvents = [];

let calendarView = "month";

let calendarCursorDate = new Date();

let calendarSelectedDate = getCalendarDateKey(new Date());


// =====================================
// DATE HELPERS
// =====================================

function getCalendarDateKey(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function parseCalendarDate(dateKey) {

    const [year, month, day] = dateKey.split("-").map(Number);

    return new Date(year, month - 1, day);

}


function addCalendarDays(date, days) {

    const result = new Date(date);

    result.setDate(result.getDate() + days);

    return result;

}


function getCalendarWeekStart(date) {

    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    const offset = (result.getDay() + 6) % 7;

    result.setDate(result.getDate() - offset);

    return result;

}


function formatCalendarDate(dateKey, options = {}) {

    return parseCalendarDate(dateKey).toLocaleDateString(
        "en-IN",
        options
    );

}


function formatCalendarTime(time) {

    if (!time) return "Time not set";

    const [hours, minutes] = time.split(":");

    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-IN", {

        hour: "2-digit",
        minute: "2-digit",
        hour12: true

    });

}


// =====================================
// LOAD CALENDAR DATA
// =====================================

function loadCalendarEvents() {

    try {

        const saved = localStorage.getItem(CALENDAR_STORAGE_KEY);

        if (saved !== null) {

            const parsed = JSON.parse(saved);

            if (Array.isArray(parsed)) return parsed;

        }

    } catch (error) {

        console.error("Calendar load error:", error);

    }

    return [];

}


// MAIN DATABASE

calendarEvents = loadCalendarEvents();


// SAVE CALENDAR

function saveCalendarEvents() {

    try {

        localStorage.setItem(
            CALENDAR_STORAGE_KEY,
            JSON.stringify(calendarEvents)
        );

        return true;

    } catch (error) {

        console.error("Calendar save error:", error);

        alert("Calendar data save nahi hua. Browser storage check karo.");

        return false;

    }

}


// FIND EVENT

function getCalendarEvent(eventId) {

    return calendarEvents.find(
        item => item.id === eventId
    );

}


// =====================================
// RECURRING EVENT SYSTEM
// =====================================

function calendarEventOccursOnDate(event, dateKey) {

    const eventDate = parseCalendarDate(event.date);

    const currentDate = parseCalendarDate(dateKey);

    if (currentDate < eventDate) return false;

    const repeat = event.repeat || "none";


    if (repeat === "daily") {

        return true;

    }

    if (repeat === "weekly") {

        return currentDate.getDay() === eventDate.getDay();

    }

    if (repeat === "monthly") {

        return currentDate.getDate() === eventDate.getDate();

    }


    return event.date === dateKey;

}


// =====================================
// GET EVENTS FOR ONE DATE
// Includes Task Manager deadlines
// =====================================

function getCalendarItemsForDate(dateKey) {

    const events = calendarEvents

        .filter(event =>
            calendarEventOccursOnDate(event, dateKey)
        )

        .map(event => ({

            ...event,

            origin: "event",

            displayDate: dateKey

        }));


    // CONNECT TASK MANAGER

    const tasks = typeof taskData !== "undefined"
        ? taskData
        : [];


    const taskEvents = tasks

        .filter(task => task.dueDate === dateKey)

        .map(task => ({

            id: task.id,

            title: task.title,

            description: task.description || "Task deadline",

            date: dateKey,

            displayDate: dateKey,

            startTime: "23:59",

            category: "Deadline",

            priority: task.priority || "medium",

            completed: Boolean(task.completed),

            origin: "task"

        }));


    return [...events, ...taskEvents].sort((a, b) => {

        return (a.startTime || "23:59").localeCompare(
            b.startTime || "23:59"
        );

    });

}


// =====================================
// CALENDAR STATISTICS
// =====================================

function getCalendarStatistics() {

    const today = getCalendarDateKey(new Date());

    const tasks = typeof taskData !== "undefined"
        ? taskData
        : [];


    const completedEvents = calendarEvents.filter(
        event => event.completed
    ).length;

    const completedTasks = tasks.filter(
        task => task.completed
    ).length;


    const upcomingEvents = calendarEvents.filter(
        event => event.date >= today && !event.completed
    ).length;

    const upcomingTasks = tasks.filter(
        task => task.dueDate && task.dueDate >= today && !task.completed
    ).length;


    const missedEvents = calendarEvents.filter(
        event => event.date < today && !event.completed
    ).length;

    const missedTasks = tasks.filter(
        task => task.dueDate && task.dueDate < today && !task.completed
    ).length;


    return {

        total: calendarEvents.length,

        completed: completedEvents + completedTasks,

        upcoming: upcomingEvents + upcomingTasks,

        missed: missedEvents + missedTasks

    };

}


// =====================================
// CALENDAR EVENT CARD
// =====================================

function renderCalendarEventCard(item) {

    const isTask = item.origin === "task";

    const categoryClass =

        item.category === "Exam" ? "exam" :

        item.category === "Deadline" ? "deadline" :

        item.category === "Revision" ? "revision" : "";


    return `

        <div class="calendar-event-card">

            <div class="calendar-event-top">

                <h4>${escapeHTML(item.title)}</h4>

                <span class="badge">
                    ${escapeHTML(item.category || "Personal")}
                </span>

            </div>


            <p class="calendar-event-description">
                ${escapeHTML(item.description || "No description")}
            </p>


            <div class="calendar-event-meta">

                <span class="badge">
                    ${item.startTime
                        ? formatCalendarTime(item.startTime)
                        : "All day"}
                </span>

                <span class="priority-badge priority-${item.priority || "low"}">
                    ${(item.priority || "low").toUpperCase()}
                </span>

                <span class="badge">
                    ${item.completed ? "Completed" : "Pending"}
                </span>

                ${item.repeat && item.repeat !== "none" ? `

                    <span class="badge">
                        Repeat: ${item.repeat}
                    </span>

                ` : ""}

                ${isTask ? `

                    <span class="badge">
                        Task Manager
                    </span>

                ` : ""}

            </div>


            <div class="calendar-event-actions">

                ${isTask ? `

                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="open-task">
                        Open Task
                    </button>

                ` : `

                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="toggle-event"
                        data-event-id="${item.id}">

                        ${item.completed ? "Undo Complete" : "Mark Complete"}

                    </button>

                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="edit-event"
                        data-event-id="${item.id}">
                        ✎ Edit
                    </button>

                    <button
                        class="action-btn delete-btn"
                        type="button"
                        data-calendar-action="delete-event"
                        data-event-id="${item.id}">
                        Delete
                    </button>

                `}

            </div>

        </div>

    `;

}


// =====================================
// MONTH VIEW
// =====================================

function renderCalendarMonthView() {

    const year = calendarCursorDate.getFullYear();

    const month = calendarCursorDate.getMonth();

    const firstDay = new Date(year, month, 1);

    const offset = (firstDay.getDay() + 6) % 7;

    const gridStart = addCalendarDays(firstDay, -offset);


    const weekdays = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
    ];


    const header = weekdays.map(day => `

        <div class="calendar-weekday">
            ${day.slice(0, 3)}
        </div>

    `).join("");


    let cells = "";


    for (let i = 0; i < 42; i++) {

        const date = addCalendarDays(gridStart, i);

        const dateKey = getCalendarDateKey(date);

        const items = getCalendarItemsForDate(dateKey);

        const isToday =
            dateKey === getCalendarDateKey(new Date());

        const isSelected =
            dateKey === calendarSelectedDate;

        const otherMonth =
            date.getMonth() !== month;


        const chips = items.slice(0, 2).map(item => {

            let categoryClass = "";

            if (item.category === "Exam") categoryClass = "exam";

            if (item.category === "Deadline") categoryClass = "deadline";

            if (item.category === "Revision") categoryClass = "revision";


            return `

                <span
                    class="calendar-event-chip ${categoryClass}"
                    title="${escapeHTML(item.title)}">

                    ${escapeHTML(item.title)}

                </span>

            `;

        }).join("");


        cells += `

            <button

                class="calendar-day-cell
                    ${isToday ? "today" : ""}
                    ${isSelected ? "selected" : ""}
                    ${otherMonth ? "other-month" : ""}"

                type="button"

                data-calendar-date="${dateKey}"

            >

                <span class="calendar-day-number">
                    ${date.getDate()}
                </span>

                ${chips}

                ${items.length > 2 ? `

                    <div class="calendar-more">
                        +${items.length - 2} more
                    </div>

                ` : ""}

            </button>

        `;

    }


    return `

        <div class="calendar-month-grid">

            ${header}

            ${cells}

        </div>

        <div style="margin-top:20px">

            <h3 class="panel-title">
                Events — ${formatCalendarDate(calendarSelectedDate, {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                })}
            </h3>

            <div class="calendar-agenda-list">

                ${getCalendarItemsForDate(calendarSelectedDate).length

                    ? getCalendarItemsForDate(calendarSelectedDate)
                        .map(renderCalendarEventCard)
                        .join("")

                    : `<div class="calendar-empty">
                        Is date par koi event nahi hai.
                        <br><br>
                        Add Event button se naya event create karo.
                    </div>`

                }

            </div>

        </div>

    `;

}


// =====================================
// WEEK VIEW
// =====================================

function renderCalendarWeekView() {

    const weekStart = getCalendarWeekStart(calendarCursorDate);

    const days = [];


    for (let i = 0; i < 7; i++) {

        days.push(addCalendarDays(weekStart, i));

    }


    const html = days.map(date => {

        const dateKey = getCalendarDateKey(date);

        const items = getCalendarItemsForDate(dateKey);

        const today = dateKey === getCalendarDateKey(new Date());


        return `

            <div class="calendar-week-day ${today ? "today" : ""}">

                <h4>
                    ${date.toLocaleDateString("en-IN", {
                        weekday: "short",
                        day: "numeric"
                    })}
                </h4>


                ${items.length

                    ? items.map(item => `

                        <div class="calendar-event-chip"
                            title="${escapeHTML(item.title)}">

                            ${item.startTime
                                ? formatCalendarTime(item.startTime)
                                : "All day"}

                            · ${escapeHTML(item.title)}

                        </div>

                    `).join("")

                    : `<p style="color:var(--muted);font-size:10px">
                        No events
                    </p>`

                }

            </div>

        `;

    }).join("");


    return `

        <div class="calendar-week-scroll">

            <div class="calendar-week-grid">

                ${html}

            </div>

        </div>

    `;

}


// =====================================
// DAY VIEW
// =====================================

function renderCalendarDayView() {

    const items = getCalendarItemsForDate(calendarSelectedDate);

    return `

        <h3 class="panel-title">

            ${formatCalendarDate(calendarSelectedDate, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            })}

        </h3>


        <div class="calendar-agenda-list">

            ${items.length

                ? items.map(renderCalendarEventCard).join("")

                : `<div class="calendar-empty">
                    Aaj koi event schedule nahi hai.
                </div>`

            }

        </div>

    `;

}


// =====================================
// AGENDA VIEW
// =====================================

function renderCalendarAgendaView() {

    const startDate = parseCalendarDate(calendarSelectedDate);

    let content = "";


    for (let i = 0; i < 45; i++) {

        const date = addCalendarDays(startDate, i);

        const dateKey = getCalendarDateKey(date);

        const items = getCalendarItemsForDate(dateKey);

        if (!items.length) continue;


        content += `

            <div style="margin-bottom:18px">

                <h3 class="panel-title">

                    ${formatCalendarDate(dateKey, {
                        weekday: "long",
                        day: "numeric",
                        month: "long"
                    })}

                </h3>


                ${items.map(renderCalendarEventCard).join("")}

            </div>

        `;

    }


    return content || `

        <div class="calendar-empty">
            Agle 45 din mein koi event nahi mila.
        </div>

    `;

}


// =====================================
// SELECT CALENDAR VIEW
// =====================================

function renderCalendarMainView() {

    if (calendarView === "month") {

        return renderCalendarMonthView();

    }

    if (calendarView === "week") {

        return renderCalendarWeekView();

    }

    if (calendarView === "day") {

        return renderCalendarDayView();

    }

    return renderCalendarAgendaView();

}


// =====================================
// VIEW TITLE
// =====================================

function getCalendarViewTitle() {

    if (calendarView === "month") {

        return calendarCursorDate.toLocaleDateString("en-IN", {

            month: "long",
            year: "numeric"

        });

    }


    if (calendarView === "week") {

        const start = getCalendarWeekStart(calendarCursorDate);

        const end = addCalendarDays(start, 6);

        return (

            formatCalendarDate(getCalendarDateKey(start), {
                day: "numeric",
                month: "short"
            }) +

            " – " +

            formatCalendarDate(getCalendarDateKey(end), {
                day: "numeric",
                month: "short",
                year: "numeric"
            })

        );

    }


    return formatCalendarDate(calendarSelectedDate, {

        day: "numeric",
        month: "long",
        year: "numeric"

    });

}


// =====================================
// STUDY TIMETABLE
// =====================================

function renderCalendarStudyTimetable() {

    const start = getCalendarWeekStart(new Date());

    let rows = "";


    for (let i = 0; i < 7; i++) {

        const date = addCalendarDays(start, i);

        const dateKey = getCalendarDateKey(date);


        const items = getCalendarItemsForDate(dateKey).filter(item => {

            return [

                "Study",
                "Revision",
                "Assignment",
                "Project"

            ].includes(item.category);

        });


        items.forEach(item => {

            rows += `

                <div class="study-slot-row">

                    <div class="study-slot-time">

                        ${formatCalendarDate(dateKey, {
                            weekday: "short",
                            day: "numeric"
                        })}

                        <br>

                        ${item.startTime
                            ? formatCalendarTime(item.startTime)
                            : "All day"}

                    </div>


                    <div class="study-slot-info">

                        <strong>${escapeHTML(item.title)}</strong>

                        <small>
                            ${escapeHTML(item.category)}
                        </small>

                    </div>

                </div>

            `;

        });

    }


    return `

        <div class="calendar-section-panel">

            <div class="calendar-heading-row">

                <h3 class="panel-title" style="margin:0">
                    Study Timetable
                </h3>

                <button
                    class="action-btn"
                    type="button"
                    data-calendar-action="add-study">
                    + Add Study Slot
                </button>

            </div>


            ${rows || `

                <div class="calendar-empty">
                    Abhi koi study schedule nahi hai.
                    <br><br>
                    Add Study Slot se apna weekly timetable banao.
                </div>

            `}

        </div>

    `;

}


// =====================================
// WEEKLY STUDY ANALYTICS DATA
// =====================================

function getWeeklyStudyAnalytics() {

    const today = new Date();

    const start = getCalendarWeekStart(today);

    const history = typeof studyTimerState !== "undefined" &&

        studyTimerState.studyHistory

            ? studyTimerState.studyHistory

            : {};


    const days = [];

    let totalSeconds = 0;


    for (let i = 0; i < 7; i++) {

        const date = addCalendarDays(start, i);

        const dateKey = getCalendarDateKey(date);


        let seconds = Number(history[dateKey]) || 0;


        // Backward compatibility for old timer data

        if (

            dateKey === getCalendarDateKey(today) &&

            seconds === 0 &&

            typeof studyTimerState !== "undefined"

        ) {

            seconds = Number(studyTimerState.todaySeconds) || 0;

        }


        seconds = Math.max(0, seconds);

        totalSeconds += seconds;


        days.push({

            date: dateKey,

            day: date.toLocaleDateString("en-IN", {
                weekday: "short"
            }),

            seconds: seconds,

            hours: seconds / 3600

        });

    }


    const bestDay = [...days].sort(
        (a, b) => b.seconds - a.seconds
    )[0];


    const dailyAverage = totalSeconds / 7;

    const weeklyGoal = 30 * 3600;

    const goalPercent = Math.min(

        100,

        Math.round((totalSeconds / weeklyGoal) * 100)

    );


    return {

        days,

        totalSeconds,

        dailyAverage,

        bestDay,

        goalPercent,

        weeklyGoal

    };

}


// =====================================
// RENDER ADVANCED WEEKLY CHART
// =====================================

function renderCalendarWeeklyChart() {

    const report = getWeeklyStudyAnalytics();


    const maxHours = Math.max(

        1,

        ...report.days.map(day => day.hours)

    );


    const columns = report.days.map(day => {

        const barHeight = day.hours > 0

            ? Math.max(4, (day.hours / maxHours) * 125)

            : 3;


        return `

            <div class="study-chart-column"
                title="${day.day}: ${formatStudyDuration(day.seconds)}">


                <span class="study-chart-value">

                    ${day.hours > 0
                        ? day.hours.toFixed(1) + "h"
                        : "0h"}

                </span>


                <div class="study-chart-track">

                    <div
                        class="study-chart-bar"
                        style="height:${barHeight}px">

                    </div>

                </div>


                <span class="study-chart-day">
                    ${day.day}
                </span>


            </div>

        `;

    }).join("");


    return `

        <div class="calendar-section-panel">


            <div class="calendar-heading-row">

                <div>

                    <h3 class="panel-title" style="margin:0">
                        Weekly Study Analytics
                    </h3>

                    <p class="page-subtitle" style="margin-top:6px">
                        Monday to Sunday · Study Timer Records
                    </p>

                </div>

                <span class="badge">
                    7 Days
                </span>

            </div>


            <div class="stats-grid"
                style="grid-template-columns:repeat(2,minmax(0,1fr))">


                <div class="stat-card">

                    <p>Total Study Time</p>

                    <h2>
                        ${formatStudyDuration(report.totalSeconds)}
                    </h2>

                </div>


                <div class="stat-card">

                    <p>Daily Average</p>

                    <h2>
                        ${formatStudyDuration(report.dailyAverage)}
                    </h2>

                </div>


                <div class="stat-card">

                    <p>Best Study Day</p>

                    <h2>
                        ${report.bestDay.seconds > 0
                            ? report.bestDay.day
                            : "—"}
                    </h2>

                </div>


                <div class="stat-card">

                    <p>Weekly Goal</p>

                    <h2>
                        ${report.goalPercent}%
                    </h2>

                    <small>
                        30-hour weekly target
                    </small>

                </div>


            </div>


            <h4 class="panel-title" style="margin-top:20px">
                Daily Study Hours
            </h4>


            <div class="study-week-chart">

                ${columns}

            </div>


            <div class="progress-track" style="margin-top:18px">

                <div
                    class="progress-fill"
                    style="width:${report.goalPercent}%">

                </div>

            </div>


            <div class="progress-info">

                <span>Weekly Target Progress</span>

                <span>${report.goalPercent}%</span>

            </div>


            <p class="page-subtitle" style="margin-top:13px">

                Study Timer se record ki gayi padhai yahan
                automatically show hogi.

            </p>


        </div>

    `;

}


// =====================================
// CALENDAR SUMMARY + MAIN PAGE
// =====================================

function renderCalendarPage() {

    const stats = getCalendarStatistics();


    return `

        <div class="calendar-dashboard">


            <!-- TOOLBAR -->

            <div class="calendar-toolbar">


                <div>

                    <span class="badge">
                        STUDY PLANNER
                    </span>

                    <p class="page-subtitle" style="margin-top:8px">
                        Manage your schedule, events and deadlines.
                    </p>

                </div>


                <div class="calendar-toolbar-actions">


                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="notifications">

                        🔔 Enable Reminders

                    </button>


                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="export">

                        ↓ Export

                    </button>


                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="import">

                        ↑ Import

                    </button>

                    <input
                        type="file"
                        id="calendarImportInput"
                        accept=".ics,text/calendar"
                        hidden
                    >


                    <button
                        class="action-btn"
                        type="button"
                        data-calendar-action="print">

                        Print

                    </button>


                    <button
                        class="add-syllabus-btn"
                        type="button"
                        data-calendar-action="add-event">

                        + Add Event

                    </button>


                </div>

            </div>


            <!-- SUMMARY -->

            <div class="stats-grid">


                <div class="stat-card">

                    <div class="stat-icon">▦</div>

                    <p>Total Events</p>

                    <h2>${stats.total}</h2>

                </div>


                <div class="stat-card">

                    <div class="stat-icon">✓</div>

                    <p>Completed</p>

                    <h2>${stats.completed}</h2>

                </div>


                <div class="stat-card">

                    <div class="stat-icon">◷</div>

                    <p>Upcoming</p>

                    <h2>${stats.upcoming}</h2>

                </div>


                <div class="stat-card">

                    <div class="stat-icon">⚠</div>

                    <p>Missed</p>

                    <h2>${stats.missed}</h2>

                </div>


            </div>


            <!-- MAIN CALENDAR -->

            <div class="calendar-main-panel">


                <div class="calendar-heading-row">


                    <h2>
                        ${getCalendarViewTitle()}
                    </h2>


                    <div class="calendar-nav-actions">


                        <button
                            class="calendar-nav-btn"
                            type="button"
                            data-calendar-action="prev">

                            ‹

                        </button>


                        <button
                            class="calendar-nav-btn"
                            type="button"
                            data-calendar-action="today">

                            Today

                        </button>


                        <button
                            class="calendar-nav-btn"
                            type="button"
                            data-calendar-action="next">

                            ›

                        </button>


                    </div>


                </div>


                <!-- VIEW TABS -->

                <div class="calendar-view-tabs"
                    style="margin-bottom:18px">


                    ${["month", "week", "day", "agenda"].map(view => `

                        <button
                            class="calendar-view-btn ${
                                calendarView === view ? "active" : ""
                            }"
                            type="button"
                            data-calendar-action="view"
                            data-view="${view}">

                            ${view.charAt(0).toUpperCase() + view.slice(1)}

                        </button>

                    `).join("")}


                </div>


                <!-- CALENDAR BODY -->

                ${renderCalendarMainView()}


            </div>


            <!-- LOWER GRID -->

            <div class="calendar-lower-grid">


                <!-- STUDY TIMETABLE -->

                ${renderCalendarStudyTimetable()}


                <!-- WEEKLY ANALYTICS -->

                <div id="calendarWeeklyChartContainer">
                    ${renderCalendarWeeklyChart()}
                </div>


            </div>


            <!-- MODAL ROOT -->

            <div id="calendarModalRoot"
                class="calendar-modal-root">

            </div>


        </div>

    `;

}

// =====================================
// CALENDAR EVENT MODAL
// =====================================

function openCalendarEventModal(eventId = null, presetCategory = null) {

    const root = document.getElementById("calendarModalRoot");

    if (!root) return;


    const event = eventId
        ? getCalendarEvent(eventId)
        : null;


    if (eventId && !event) return;


    const categories = [

        "Study",
        "Revision",
        "Exam",
        "Assignment",
        "Personal",
        "Deadline",
        "Project",
        "Other"

    ];


    root.innerHTML = `

        <div class="modal-overlay">

            <div class="calendar-modal">


                <div class="modal-header">

                    <h3>
                        ${event ? "Edit Event" : "Add New Event"}
                    </h3>


                    <button
                        class="modal-close"
                        type="button"
                        data-calendar-action="close-modal">

                        ×

                    </button>

                </div>


                <form
                    class="syllabus-form"
                    data-calendar-form
                    data-event-id="${event ? event.id : ""}">


                    <div class="calendar-form-grid">


                        <div class="form-group full-width">

                            <label>Event Title *</label>

                            <input
                                type="text"
                                name="title"
                                maxlength="120"
                                placeholder="Enter event title"
                                value="${escapeHTML(event?.title || "")}"
                                required>

                        </div>


                        <div class="form-group full-width">

                            <label>Description</label>

                            <textarea
                                name="description"
                                maxlength="1000"
                                placeholder="Write event details...">${escapeHTML(event?.description || "")}</textarea>

                        </div>


                        <div class="form-group">

                            <label>Date *</label>

                            <input
                                type="date"
                                name="date"
                                value="${escapeHTML(event?.date || calendarSelectedDate)}"
                                required>

                        </div>


                        <div class="form-group">

                            <label>Category</label>

                            <select name="category">

                                ${categories.map(category => `

                                    <option
                                        value="${category}"
                                        ${
                                            (event?.category || presetCategory || "Study") === category
                                                ? "selected"
                                                : ""
                                        }>

                                        ${category}

                                    </option>

                                `).join("")}

                            </select>

                        </div>


                        <div class="form-group">

                            <label>Start Time</label>

                            <input
                                type="time"
                                name="startTime"
                                value="${escapeHTML(event?.startTime || "08:00")}">

                        </div>


                        <div class="form-group">

                            <label>End Time</label>

                            <input
                                type="time"
                                name="endTime"
                                value="${escapeHTML(event?.endTime || "09:00")}">

                        </div>


                        <div class="form-group">

                            <label>Priority</label>

                            <select name="priority">

                                <option value="high"
                                    ${event?.priority === "high" ? "selected" : ""}>
                                    High
                                </option>

                                <option value="medium"
                                    ${!event || event.priority === "medium" ? "selected" : ""}>
                                    Medium
                                </option>

                                <option value="low"
                                    ${event?.priority === "low" ? "selected" : ""}>
                                    Low
                                </option>

                            </select>

                        </div>


                        <div class="form-group">

                            <label>Reminder</label>

                            <select name="reminderMinutes">

                                <option value="0"
                                    ${!event || !event.reminderMinutes ? "selected" : ""}>
                                    No Reminder
                                </option>

                                <option value="5"
                                    ${event?.reminderMinutes === 5 ? "selected" : ""}>
                                    5 Minutes Before
                                </option>

                                <option value="10"
                                    ${event?.reminderMinutes === 10 ? "selected" : ""}>
                                    10 Minutes Before
                                </option>

                                <option value="15"
                                    ${event?.reminderMinutes === 15 ? "selected" : ""}>
                                    15 Minutes Before
                                </option>

                                <option value="30"
                                    ${event?.reminderMinutes === 30 ? "selected" : ""}>
                                    30 Minutes Before
                                </option>

                                <option value="60"
                                    ${event?.reminderMinutes === 60 ? "selected" : ""}>
                                    1 Hour Before
                                </option>

                            </select>

                        </div>


                        <div class="form-group full-width">

                            <label>Repeat Event</label>

                            <select name="repeat">

                                <option value="none"
                                    ${!event || !event.repeat || event.repeat === "none" ? "selected" : ""}>
                                    Never
                                </option>

                                <option value="daily"
                                    ${event?.repeat === "daily" ? "selected" : ""}>
                                    Every Day
                                </option>

                                <option value="weekly"
                                    ${event?.repeat === "weekly" ? "selected" : ""}>
                                    Every Week
                                </option>

                                <option value="monthly"
                                    ${event?.repeat === "monthly" ? "selected" : ""}>
                                    Every Month
                                </option>

                            </select>

                        </div>


                    </div>


                    <p class="calendar-notification-info">

                        Reminder notifications ke liye browser permission
                        enable karna zaroori hai. Repeat event ko edit karne
                        par uski poori series update hogi.

                    </p>


                    <div class="modal-footer">

                        <button
                            class="secondary-btn"
                            type="button"
                            data-calendar-action="close-modal">

                            Cancel

                        </button>


                        <button
                            class="primary-btn"
                            type="submit">

                            ${event ? "Update Event" : "Save Event"}

                        </button>

                    </div>


                </form>


            </div>

        </div>

    `;


    root.querySelector('input[name="title"]').focus();

}


// =====================================
// CLOSE EVENT MODAL
// =====================================

function closeCalendarModal() {

    const root = document.getElementById("calendarModalRoot");

    if (root) root.innerHTML = "";

}


// =====================================
// SAVE EVENT FORM
// =====================================

pageContent.addEventListener("submit", event => {

    const form = event.target.closest("[data-calendar-form]");

    if (!form || currentPage !== "calendar") return;

    event.preventDefault();


    const formData = new FormData(form);


    const eventId = form.dataset.eventId;

    const existingEvent = eventId
        ? getCalendarEvent(eventId)
        : null;


    if (eventId && !existingEvent) {

        alert("Event nahi mila. Dobara try karo.");

        return;

    }


    const title = String(
        formData.get("title") || ""
    ).trim();


    const description = String(
        formData.get("description") || ""
    ).trim();


    const date = String(
        formData.get("date") || ""
    );


    const category = String(
        formData.get("category") || "Other"
    );


    const startTime = String(
        formData.get("startTime") || ""
    );


    const endTime = String(
        formData.get("endTime") || ""
    );


    const priority = String(
        formData.get("priority") || "medium"
    );


    const reminderMinutes = Number(
        formData.get("reminderMinutes") || 0
    );


    const repeat = String(
        formData.get("repeat") || "none"
    );


    if (!title || !date) {

        alert("Event title aur date zaroori hain.");

        return;

    }


    if (
        startTime &&
        endTime &&
        startTime >= endTime
    ) {

        alert("End time, Start time ke baad hona chahiye.");

        return;

    }


    const previousData = [...calendarEvents];


    const newEvent = {

        id: existingEvent
            ? existingEvent.id
            : createSyllabusId("calendar"),

        title,

        description,

        date,

        category,

        startTime,

        endTime,

        priority,

        reminderMinutes,

        repeat,

        completed: existingEvent
            ? existingEvent.completed
            : false,

        createdAt: existingEvent
            ? existingEvent.createdAt
            : new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };


    if (existingEvent) {

        calendarEvents = calendarEvents.map(item =>

            item.id === eventId
                ? newEvent
                : item

        );

    }

    else {

        calendarEvents.push(newEvent);

    }


    if (saveCalendarEvents()) {

        calendarSelectedDate = date;

        calendarCursorDate = parseCalendarDate(date);

        closeCalendarModal();

        renderPage("calendar");

    }

    else {

        calendarEvents = previousData;

    }

});


// =====================================
// CALENDAR NAVIGATION
// =====================================

function navigateCalendar(direction) {

    if (calendarView === "month") {

        calendarCursorDate = new Date(

            calendarCursorDate.getFullYear(),

            calendarCursorDate.getMonth() + direction,

            1

        );

        calendarSelectedDate = getCalendarDateKey(
            calendarCursorDate
        );

    }


    else if (calendarView === "week") {

        calendarCursorDate = addCalendarDays(
            calendarCursorDate,
            direction * 7
        );

        calendarSelectedDate = getCalendarDateKey(
            calendarCursorDate
        );

    }


    else {

        calendarCursorDate = addCalendarDays(
            calendarCursorDate,
            direction
        );

        calendarSelectedDate = getCalendarDateKey(
            calendarCursorDate
        );

    }


    renderPage("calendar");

}


// =====================================
// ENABLE BROWSER REMINDERS
// =====================================

async function enableCalendarNotifications() {

    if (!("Notification" in window)) {

        alert("Is browser mein notifications supported nahi hain.");

        return;

    }


    if (Notification.permission === "granted") {

        alert("Calendar reminders already enabled hain.");

        return;

    }


    const permission = await Notification.requestPermission();


    if (permission === "granted") {

        alert("Calendar reminders enabled! 🔔");

    }

    else {

        alert("Browser settings mein notification permission allow karo.");

    }

}


// =====================================
// REMINDER NOTIFICATION SYSTEM
// =====================================

const CALENDAR_REMINDER_KEY = "studyhub_reminders_sent";


function loadSentCalendarReminders() {

    try {

        return JSON.parse(
            localStorage.getItem(CALENDAR_REMINDER_KEY) || "[]"
        );

    }

    catch {

        return [];

    }

}


let sentCalendarReminders = loadSentCalendarReminders();


function checkCalendarReminders() {

    if (!("Notification" in window)) return;

    if (Notification.permission !== "granted") return;


    const today = getCalendarDateKey(new Date());

    const now = Date.now();


    const items = getCalendarItemsForDate(today).filter(item => {

        return (

            item.origin === "event" &&

            !item.completed &&

            item.reminderMinutes > 0 &&

            item.startTime

        );

    });


    items.forEach(item => {

        const startDate = new Date(
            `${today}T${item.startTime}:00`
        );


        const reminderTime =

            startDate.getTime() -
            item.reminderMinutes * 60 * 1000;


        const reminderKey = `${item.id}_${today}`;


        if (

            now >= reminderTime &&

            now < startDate.getTime() &&

            !sentCalendarReminders.includes(reminderKey)

        ) {

            new Notification(

                `Upcoming: ${item.title}`,

                {

                    body:
                        `${item.category} starts at ` +
                        formatCalendarTime(item.startTime),

                    tag: reminderKey

                }

            );


            sentCalendarReminders.push(reminderKey);


            // Keep recent records only

            sentCalendarReminders =
                sentCalendarReminders.slice(-300);


            localStorage.setItem(

                CALENDAR_REMINDER_KEY,

                JSON.stringify(sentCalendarReminders)

            );

        }

    });

}


// =====================================
// START REMINDER CHECKER
// =====================================

let calendarReminderInterval = null;


function startCalendarReminderChecker() {

    checkCalendarReminders();

    if (calendarReminderInterval !== null) return;


    calendarReminderInterval = setInterval(

        checkCalendarReminders,

        15000

    );

}


// =====================================
// EXPORT CALENDAR - ICS
// =====================================

function exportCalendarICS() {

    if (calendarEvents.length === 0) {

        alert("Export karne ke liye koi event nahi hai.");

        return;

    }


    function escapeICS(value) {

        return String(value || "")

            .replace(/\\/g, "\\\\")

            .replace(/;/g, "\\;")

            .replace(/,/g, "\\,")

            .replace(/\n/g, "\\n");

    }


    function toICSDate(date, time) {

        const datePart = date.replace(/-/g, "");

        const timePart = (time || "09:00")
            .replace(":", "");

        return `${datePart}T${timePart}00`;

    }


    const events = calendarEvents.map(item => {

        const start = toICSDate(
            item.date,
            item.startTime
        );


        const defaultEnd = (() => {

            const date = new Date(
                `${item.date}T${item.startTime || "09:00"}:00`
            );

            date.setHours(date.getHours() + 1);

            return (

                String(date.getHours()).padStart(2, "0") +

                ":" +

                String(date.getMinutes()).padStart(2, "0")

            );

        })();


        const end = toICSDate(
            item.date,
            item.endTime || defaultEnd
        );


        const recurrence = {

            daily: "RRULE:FREQ=DAILY",

            weekly: "RRULE:FREQ=WEEKLY",

            monthly: "RRULE:FREQ=MONTHLY"

        };


        return [

            "BEGIN:VEVENT",

            `UID:${item.id}@studyhub`,

            `DTSTART:${start}`,

            `DTEND:${end}`,

            `SUMMARY:${escapeICS(item.title)}`,

            `DESCRIPTION:${escapeICS(item.description)}`,

            recurrence[item.repeat] || "",

            "END:VEVENT"

        ].filter(Boolean).join("\r\n");

    }).join("\r\n");


    const icsContent = [

        "BEGIN:VCALENDAR",

        "VERSION:2.0",

        "PRODID:-//StudyHub//Calendar//EN",

        events,

        "END:VCALENDAR"

    ].join("\r\n");


    const blob = new Blob(

        [icsContent],

        { type: "text/calendar;charset=utf-8" }

    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "StudyHub-Calendar.ics";

    link.click();

    URL.revokeObjectURL(url);

}


// =====================================
// CALENDAR BUTTON EVENTS
// =====================================

pageContent.addEventListener("click", async event => {

    if (currentPage !== "calendar") return;


    // Close modal from outside click

    if (
        event.target.classList.contains("modal-overlay") &&
        event.target.parentElement?.id === "calendarModalRoot"
    ) {

        closeCalendarModal();

        return;

    }


    const button = event.target.closest("[data-calendar-action]");


    if (button) {

        const action = button.dataset.calendarAction;

        const eventId = button.dataset.eventId;


        // PREVIOUS

        if (action === "prev") {

            navigateCalendar(-1);

        }


        // NEXT

        else if (action === "next") {

            navigateCalendar(1);

        }


        // TODAY

        else if (action === "today") {

            calendarCursorDate = new Date();

            calendarSelectedDate = getCalendarDateKey(new Date());

            renderPage("calendar");

        }


        // CHANGE VIEW

        else if (action === "view") {

            calendarView = button.dataset.view;

            renderPage("calendar");

        }


        // ADD EVENT

        else if (action === "add-event") {

            openCalendarEventModal();

        }


        // ADD STUDY SLOT

        else if (action === "add-study") {

            openCalendarEventModal(null, "Study");

        }


        // EDIT EVENT

        else if (action === "edit-event") {

            openCalendarEventModal(eventId);

        }


        // DELETE EVENT

        else if (action === "delete-event") {

            const item = getCalendarEvent(eventId);

            if (!item) return;


            const confirmed = confirm(

                `Kya tum "${item.title}" event delete karna chahte ho?` +

                (item.repeat !== "none"

                    ? " Iski poori repeating series delete hogi."

                    : "")

            );


            if (!confirmed) return;


            const previousData = [...calendarEvents];


            calendarEvents = calendarEvents.filter(

                item => item.id !== eventId

            );


            if (saveCalendarEvents()) {

                renderPage("calendar");

            }

            else {

                calendarEvents = previousData;

            }

        }


        // COMPLETE EVENT

        else if (action === "toggle-event") {

            const item = getCalendarEvent(eventId);

            if (!item) return;


            const previous = item.completed;

            item.completed = !item.completed;

            item.updatedAt = new Date().toISOString();


            if (saveCalendarEvents()) {

                renderPage("calendar");

            }

            else {

                item.completed = previous;

            }

        }


        // OPEN RELATED TASK

        else if (action === "open-task") {

            renderPage("tasks");

        }


        // CLOSE MODAL

        else if (action === "close-modal") {

            closeCalendarModal();

        }


        // BROWSER NOTIFICATIONS

        else if (action === "notifications") {

            await enableCalendarNotifications();

        }


        // IMPORT

        else if (action === "import") {

            document.getElementById("calendarImportInput")?.click();

        }


        // EXPORT

        else if (action === "export") {

            exportCalendarICS();

        }


        // PRINT

        else if (action === "print") {

            window.print();

        }


        return;

    }


    // SELECT DATE

    const dayButton = event.target.closest("[data-calendar-date]");

    if (dayButton) {

        calendarSelectedDate = dayButton.dataset.calendarDate;

        calendarCursorDate = parseCalendarDate(calendarSelectedDate);

        renderPage("calendar");

    }

 });

// =====================================
// IMPORT ICS CALENDAR FILES
// =====================================

pageContent.addEventListener("change", async (event) => {

    const input = event.target;

    if (input.id !== "calendarImportInput") return;

    const file = input.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".ics")) {
        alert("Please select a valid .ics calendar file.");
        input.value = "";
        return;
    }

    try {

        const rawText = await file.text();

        // ICS continuation lines begin with a space or tab.
        const lines = rawText
            .replace(/\r?\n[ \t]/g, "")
            .split(/\r?\n/);

        const parsedEvents = [];
        let current = null;

        for (const line of lines) {

            if (line === "BEGIN:VEVENT") {
                current = {};
                continue;
            }

            if (line === "END:VEVENT") {
                if (current) parsedEvents.push(current);
                current = null;
                continue;
            }

            if (!current) continue;

            const colonIndex = line.indexOf(":");
            if (colonIndex < 0) continue;

            const propertyHeader = line.slice(0, colonIndex);
            const propertyValue = line.slice(colonIndex + 1);
            const propertyName = propertyHeader.split(";")[0].toUpperCase();

            current[propertyName] = propertyValue;
            current[`${propertyName}_HEADER`] = propertyHeader;

        }

        function decodeICSValue(value = "") {
            return String(value)
                .replace(/\\n/gi, "\n")
                .replace(/\\,/g, ",")
                .replace(/\\;/g, ";")
                .replace(/\\\\/g, "\\");
        }

        function parseICSDateTime(value = "") {

            const match = String(value).match(
                /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?Z?)?$/
            );

            if (!match) return null;

            return {
                date: `${match[1]}-${match[2]}-${match[3]}`,
                time: match[4]
                    ? `${match[4]}:${match[5]}`
                    : ""
            };

        }

        const importedEvents = [];

        for (const item of parsedEvents) {

            const start = parseICSDateTime(item.DTSTART);

            if (!start || !item.SUMMARY) continue;

            const end = parseICSDateTime(item.DTEND || "");
            const rule = item.RRULE || "";

            const repeat = rule.includes("FREQ=DAILY")
                ? "daily"
                : rule.includes("FREQ=WEEKLY")
                    ? "weekly"
                    : rule.includes("FREQ=MONTHLY")
                        ? "monthly"
                        : "none";

            const rawUID = item.UID || "";
            const importedId = rawUID.endsWith("@studyhub")
                ? rawUID.slice(0, -"@studyhub".length)
                : createSyllabusId("calendar");

            importedEvents.push({
                id: importedId,
                title: decodeICSValue(item.SUMMARY),
                description: decodeICSValue(item.DESCRIPTION || ""),
                date: start.date,
                category: decodeICSValue(item.CATEGORIES || "Other") || "Other",
                startTime: start.time,
                endTime: end?.time || "",
                priority: "medium",
                reminderMinutes: 0,
                repeat,
                completed: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });

        }

        if (importedEvents.length === 0) {
            alert("Is ICS file mein import karne layak events nahi mile.");
            return;
        }

        const previousEvents = [...calendarEvents];
        const existingIds = new Set(calendarEvents.map(item => item.id));

        const uniqueImportedEvents = importedEvents.filter(
            item => !existingIds.has(item.id)
        );

        if (uniqueImportedEvents.length === 0) {
            alert("Ye events pehle se Calendar mein maujood hain.");
            return;
        }

        calendarEvents = [...calendarEvents, ...uniqueImportedEvents];

        if (saveCalendarEvents()) {
            alert(`${uniqueImportedEvents.length} calendar event(s) imported successfully.`);
            renderPage("calendar");
        } else {
            calendarEvents = previousEvents;
        }

    } catch (error) {

        console.error("Calendar import error:", error);
        alert("ICS file import nahi ho payi. File format check karo.");

    } finally {

        input.value = "";

    }

});

// =====================================
// STUDYHUB - CONNECTED LEARNING MODULES
// Dashboard, Revision, Quiz, Resources and Progress
// =====================================

const STUDYHUB_REVISION_KEY = "studyhub_revision_v1";
const STUDYHUB_QUIZ_HISTORY_KEY = "studyhub_quiz_history_v1";
const STUDYHUB_RESOURCE_FAVORITES_KEY = "studyhub_resource_favorites_v1";

function readStudyHubStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch (error) {
        console.warn(`StudyHub storage read failed for ${key}:`, error);
        return fallback;
    }
}

function writeStudyHubStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(`StudyHub storage write failed for ${key}:`, error);
        return false;
    }
}

let revisionRecords = readStudyHubStorage(STUDYHUB_REVISION_KEY, {});
if (!revisionRecords || typeof revisionRecords !== "object" || Array.isArray(revisionRecords)) {
    revisionRecords = {};
}

let quizAttempts = readStudyHubStorage(STUDYHUB_QUIZ_HISTORY_KEY, []);
if (!Array.isArray(quizAttempts)) quizAttempts = [];

let resourceFavorites = readStudyHubStorage(STUDYHUB_RESOURCE_FAVORITES_KEY, []);
if (!Array.isArray(resourceFavorites)) resourceFavorites = [];

function getStudyHubUnits() {
    const units = [];

    (Array.isArray(syllabusData) ? syllabusData : []).forEach(subject => {
        (subject.topics || []).forEach(topic => {
            units.push({
                id: `${subject.id}::${topic.id}`,
                subjectId: subject.id,
                subjectName: subject.name,
                topicId: topic.id,
                name: topic.name,
                type: "Topic",
                completed: Boolean(topic.completed)
            });

            (topic.subtopics || []).forEach(subtopic => {
                units.push({
                    id: `${subject.id}::${topic.id}::${subtopic.id}`,
                    subjectId: subject.id,
                    subjectName: subject.name,
                    topicId: topic.id,
                    subtopicId: subtopic.id,
                    name: subtopic.name,
                    type: "Subtopic",
                    completed: Boolean(subtopic.completed)
                });
            });
        });
    });

    return units;
}

function getStudyHubSyllabusStats() {
    const units = getStudyHubUnits();
    const completed = units.filter(unit => unit.completed).length;
    const total = units.length;

    return {
        units,
        total,
        completed,
        remaining: Math.max(0, total - completed),
        percent: total ? Math.round((completed / total) * 100) : 0
    };
}

function getStudyHubSubjectStats() {
    return (Array.isArray(syllabusData) ? syllabusData : []).map(subject => {
        const units = [];
        (subject.topics || []).forEach(topic => {
            units.push(Boolean(topic.completed));
            (topic.subtopics || []).forEach(subtopic => units.push(Boolean(subtopic.completed)));
        });
        const completed = units.filter(Boolean).length;
        const total = units.length;
        return {
            id: subject.id,
            name: subject.name,
            completed,
            total,
            percent: total ? Math.round((completed / total) * 100) : 0
        };
    });
}

function getStudyHubStudySeconds(dateKey = getStudyTimerDate()) {
    const historySeconds = Number(studyTimerState?.studyHistory?.[dateKey]) || 0;
    if (dateKey === getStudyTimerDate()) {
        return Math.max(historySeconds, Number(studyTimerState?.todaySeconds) || 0);
    }
    return Math.max(0, historySeconds);
}

function getStudyHubStreak() {
    let streak = 0;
    const today = new Date();
    const todayKey = getCalendarDateKey(today);
    const todayHasStudy = getStudyHubStudySeconds(todayKey) > 0;
    const startOffset = todayHasStudy ? 0 : 1;

    for (let offset = startOffset; offset < 366; offset++) {
        const date = addCalendarDays(today, -offset);
        const key = getCalendarDateKey(date);
        if (getStudyHubStudySeconds(key) <= 0) break;
        streak++;
    }

    return streak;
}

function getStudyHubRecentStudyDays(count = 7) {
    const days = [];
    const today = new Date();

    for (let offset = count - 1; offset >= 0; offset--) {
        const date = addCalendarDays(today, -offset);
        const key = getCalendarDateKey(date);
        const seconds = getStudyHubStudySeconds(key);
        days.push({
            key,
            label: date.toLocaleDateString("en-IN", { weekday: "short" }),
            seconds,
            hours: seconds / 3600
        });
    }

    return days;
}

function getStudyHubUpcomingItems(limit = 5) {
    const today = getCalendarDateKey(new Date());
    const tasks = (Array.isArray(taskData) ? taskData : [])
        .filter(task => !task.completed && task.dueDate && task.dueDate >= today)
        .map(task => ({
            id: task.id,
            title: task.title,
            date: task.dueDate,
            time: "23:59",
            kind: "Task",
            completed: false
        }));

    const events = (Array.isArray(calendarEvents) ? calendarEvents : [])
        .filter(item => !item.completed && item.date >= today)
        .map(item => ({
            id: item.id,
            title: item.title,
            date: item.date,
            time: item.startTime || "23:59",
            kind: item.category || "Event",
            completed: false
        }));

    return [...tasks, ...events]
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
        .slice(0, limit);
}

function renderDashboardStudyChart() {
    const weekDays = getStudyHubRecentStudyDays(7);
    const maxHours = Math.max(1, ...weekDays.map(day => day.hours));
    return weekDays.map(day => `
        <div class="chart-column" title="${day.label}: ${escapeHTML(formatStudyDuration(day.seconds))}">
            <div class="chart-bar" style="height:${day.hours ? Math.max(4, day.hours / maxHours * 100) : 3}%"></div>
            <small>${day.label}</small>
        </div>
    `).join("");
}

let lastDashboardChartRefreshMinute = -1;

function renderDashboardPage() {
    const syllabus = getStudyHubSyllabusStats();
    const subjects = getStudyHubSubjectStats();
    const totalTasks = taskData.length;
    const completedTasks = taskData.filter(task => task.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    const totalNotes = notesData.length;
    const todaySeconds = getStudyHubStudySeconds();
    const streak = getStudyHubStreak();
    const today = getCalendarDateKey(new Date());
    const todayTasks = taskData.filter(task => task.dueDate === today && !task.completed);
    const upcoming = getStudyHubUpcomingItems(4);
    const recentNotes = [...notesData]
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
        .slice(0, 3);

    const subjectRows = subjects.length
        ? subjects.map(subject => `
            <div class="progress-item" data-searchable>
                <div class="progress-info"><span>${escapeHTML(subject.name)}</span><strong>${subject.percent}%</strong></div>
                <div class="progress-track"><div class="progress-fill" style="width:${subject.percent}%"></div></div>
            </div>
        `).join("")
        : `<p class="empty-state">Syllabus mein subject add karoge to progress yahan dikhega.</p>`;

    const todayTaskRows = todayTasks.length
        ? todayTasks.slice(0, 4).map(task => `
            <div class="list-item" data-searchable>
                <div class="item-info"><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.category || "Task")} · ${(task.priority || "medium").toUpperCase()} priority</small></div>
                <span class="badge">Pending</span>
            </div>
        `).join("")
        : `<p class="empty-state">Aaj ke liye koi pending due task nahi hai.</p>`;

    const upcomingRows = upcoming.length
        ? upcoming.map(item => `
            <div class="list-item" data-searchable>
                <div class="item-info"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(formatCalendarDate(item.date, { day: "numeric", month: "short" }))} · ${escapeHTML(item.kind)}</small></div>
                <span class="badge">Upcoming</span>
            </div>
        `).join("")
        : `<p class="empty-state">Abhi koi upcoming deadline ya calendar event nahi hai.</p>`;

    const notesRows = recentNotes.length
        ? recentNotes.map(note => `
            <div class="list-item" data-searchable>
                <div class="item-info"><strong>${escapeHTML(note.title || "Untitled note")}</strong><small>${escapeHTML(formatNoteDate(note.updatedAt || note.createdAt || new Date()))}</small></div>
                <span class="badge">${note.pdfBlob ? "PDF" : "Note"}</span>
            </div>
        `).join("")
        : `<p class="empty-state">Abhi notes nahi hain. Apne notes yahan manage kar sakte ho.</p>`;

    return `
        <div class="stats-grid">
            <div class="stat-card" data-searchable><div class="stat-icon">◷</div><p>Today's Study Time</p><h2 id="dashboardTodayStudyTime">${escapeHTML(formatStudyDuration(todaySeconds))}</h2><small>Timer se recorded</small></div>
            <div class="stat-card" data-searchable><div class="stat-icon">☑</div><p>Task Completion</p><h2>${completedTasks} / ${totalTasks}</h2><small>${pendingTasks} tasks pending</small></div>
            <div class="stat-card" data-searchable><div class="stat-icon">▤</div><p>Syllabus Progress</p><h2>${syllabus.percent}%</h2><small>${syllabus.completed} of ${syllabus.total} learning items</small></div>
            <div class="stat-card" data-searchable><div class="stat-icon">🔥</div><p>Study Streak</p><h2>${streak} ${streak === 1 ? "Day" : "Days"}</h2><small>${totalNotes} saved notes</small></div>
        </div>

        <div class="content-grid">
            <div class="panel" data-searchable>
                <h3 class="panel-title">Weekly Study Activity</h3>
                <p class="panel-description">Last 7 days · actual timer records</p>
                <div class="chart" id="dashboardStudyActivity">${renderDashboardStudyChart()}</div>
            </div>
            <div class="panel">
                <div class="calendar-heading-row"><h3 class="panel-title">Today's Tasks</h3><button class="action-btn" type="button" data-dashboard-go="tasks">View all</button></div>
                <div class="item-list">${todayTaskRows}</div>
            </div>
        </div>

        <div class="panel">
            <div class="calendar-heading-row"><h3 class="panel-title">Learning Progress</h3><button class="action-btn" type="button" data-dashboard-go="progress">Detailed report</button></div>
            ${subjectRows}
            <div class="progress-info" style="margin-top:12px"><span>Overall completion</span><strong>${syllabus.percent}%</strong></div>
            <div class="progress-track"><div class="progress-fill" style="width:${syllabus.percent}%"></div></div>
        </div>

        <div class="content-grid">
            <div class="panel"><div class="calendar-heading-row"><h3 class="panel-title">Upcoming</h3><button class="action-btn" type="button" data-dashboard-go="calendar">Open Calendar</button></div><div class="item-list">${upcomingRows}</div></div>
            <div class="panel"><div class="calendar-heading-row"><h3 class="panel-title">Recently Updated Notes</h3><button class="action-btn" type="button" data-dashboard-go="notes">Open Notes</button></div><div class="item-list">${notesRows}</div></div>
        </div>

        <div class="panel">
            <h3 class="panel-title">Quick Actions</h3>
            <div class="topic-actions" style="display:flex;flex-wrap:wrap;gap:10px">
                <button class="action-btn" type="button" data-dashboard-go="syllabus">Open Syllabus</button>
                <button class="action-btn" type="button" data-dashboard-go="tasks">Manage Tasks</button>
                <button class="action-btn" type="button" data-dashboard-go="timer">Start Study Timer</button>
                <button class="action-btn" type="button" data-dashboard-go="revision">Revise Topics</button>
                <button class="action-btn" type="button" data-dashboard-go="quiz">Take a Quiz</button>
            </div>
        </div>
    `;
}

function getRevisionUnits() {
    const today = getCalendarDateKey(new Date());
    return getStudyHubUnits()
        .filter(unit => unit.completed)
        .map(unit => {
            const record = revisionRecords[unit.id] || null;
            const dueDate = record?.nextReviewAt || today;
            return {
                ...unit,
                record,
                dueDate,
                due: dueDate <= today
            };
        })
        .sort((a, b) => Number(b.due) - Number(a.due) || a.dueDate.localeCompare(b.dueDate));
}

function renderRevisionPage() {
    const units = getRevisionUnits();
    const due = units.filter(unit => unit.due);
    const allRows = units.length ? units.map(unit => {
        const record = unit.record;
        const last = record?.lastRevisedAt
            ? new Date(record.lastRevisedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
            : "Not revised yet";
        const dueText = unit.due ? "Due now" : `Next: ${formatCalendarDate(unit.dueDate, { day: "numeric", month: "short" })}`;
        return `
            <div class="revision-card" data-searchable>
                <div>
                    <h3>${escapeHTML(unit.name)}</h3>
                    <p>${escapeHTML(unit.subjectName)} · ${unit.type}</p>
                    <small>Last revised: ${escapeHTML(last)} · ${escapeHTML(dueText)}</small>
                </div>
                <button class="small-button" type="button" data-revision-action="mark" data-revision-id="${escapeHTML(unit.id)}">Mark Revised</button>
            </div>
        `;
    }).join("") : `<div class="empty-syllabus"><h3>No completed topics yet</h3><p>Syllabus mein topics complete karoge to woh yahan revision ke liye aa jayenge.</p><button class="action-btn" type="button" data-dashboard-go="syllabus">Open Syllabus</button></div>`;

    return `
        <div class="stats-grid">
            <div class="stat-card"><p>Completed Topics</p><h2>${units.length}</h2></div>
            <div class="stat-card"><p>Revision Due</p><h2>${due.length}</h2></div>
            <div class="stat-card"><p>Revised At Least Once</p><h2>${units.filter(unit => unit.record?.revisionCount > 0).length}</h2></div>
            <div class="stat-card"><p>Revision System</p><h2>Active</h2><small>Spaced repetition</small></div>
        </div>
        <div class="panel">
            <div class="calendar-heading-row"><div><h3 class="panel-title">Revision Queue</h3><p class="panel-description">Completed syllabus topics yahan automatically aate hain. Har revision ke baad next review date aage badhegi.</p></div><select id="revisionFilter" class="task-filter-select"><option value="due">Due now</option><option value="all">All completed</option></select></div>
            <div class="revision-list" id="revisionList">${allRows}</div>
        </div>
    `;
}

function markRevisionComplete(unitId) {
    const unit = getStudyHubUnits().find(item => item.id === unitId && item.completed);
    if (!unit) return;

    const previous = revisionRecords[unitId] || {};
    const count = Number(previous.revisionCount) || 0;
    const intervals = [1, 3, 7, 14, 30, 45, 60];
    const days = intervals[Math.min(count, intervals.length - 1)];
    const now = new Date();
    const next = new Date(now);
    next.setDate(next.getDate() + days);

    revisionRecords[unitId] = {
        revisionCount: count + 1,
        lastRevisedAt: now.toISOString(),
        nextReviewAt: getCalendarDateKey(next)
    };

    if (writeStudyHubStorage(STUDYHUB_REVISION_KEY, revisionRecords)) {
        renderPage("revision");
    }
}

const STUDYHUB_DEFAULT_QUIZ_QUESTIONS = [
    { category: "HTML", q: "Which element is used for the main page heading?", options: ["<h1>", "<head>", "<title>", "<header>"], answer: 0, explain: "h1 represents the primary heading in the document content." },
    { category: "HTML", q: "Which attribute provides alternative text for an image?", options: ["title", "alt", "src", "href"], answer: 1, explain: "The alt attribute provides text alternatives for images." },
    { category: "HTML", q: "Which element is used to create a hyperlink?", options: ["<link>", "<a>", "<url>", "<navlink>"], answer: 1, explain: "The anchor element creates a hyperlink using href." },
    { category: "HTML", q: "Which input type is used for an email address?", options: ["text", "mail", "email", "address"], answer: 2, explain: "input type=email provides built-in email input semantics and validation." },
    { category: "HTML", q: "Which semantic element represents navigation links?", options: ["<aside>", "<nav>", "<section>", "<main>"] , answer: 1, explain: "The nav element identifies a section containing navigation links." },
    { category: "CSS", q: "Which property changes text color?", options: ["font-color", "text-color", "color", "foreground"], answer: 2, explain: "The CSS color property sets the foreground color of text." },
    { category: "CSS", q: "Which layout system is one-dimensional?", options: ["Grid", "Flexbox", "Table", "Position"], answer: 1, explain: "Flexbox is designed primarily for one-dimensional row or column layouts." },
    { category: "CSS", q: "What does box-sizing: border-box do?", options: ["Removes padding", "Includes padding and border in declared size", "Adds a shadow", "Changes display"], answer: 1, explain: "With border-box, the declared width and height include content, padding and border." },
    { category: "CSS", q: "Which unit is relative to the root element font size?", options: ["em", "rem", "px", "%"], answer: 1, explain: "rem is relative to the root element's font size." },
    { category: "CSS", q: "Which property controls space inside an element's border?", options: ["margin", "gap", "padding", "outline"], answer: 2, explain: "Padding is the inner spacing between content and border." },
    { category: "JavaScript", q: "Which keyword declares a block-scoped variable that can be reassigned?", options: ["var", "let", "const", "static"], answer: 1, explain: "let declares a block-scoped variable that can be reassigned." },
    { category: "JavaScript", q: "Which method selects the first matching CSS selector?", options: ["getElementById", "querySelector", "querySelectorAll", "getElementsByClassName"], answer: 1, explain: "querySelector returns the first matching element or null." },
    { category: "JavaScript", q: "Which array method creates a new array by transforming each item?", options: ["forEach", "map", "find", "some"], answer: 1, explain: "map returns a new array containing each callback result." },
    { category: "JavaScript", q: "What does addEventListener do?", options: ["Adds an event handler", "Creates an HTML element", "Saves local storage", "Stops propagation automatically"], answer: 0, explain: "addEventListener registers a handler for a specific event." },
    { category: "JavaScript", q: "Which storage API persists data across browser sessions?", options: ["sessionStorage", "localStorage", "history", "location"], answer: 1, explain: "localStorage stores key-value data until it is explicitly cleared." },
    { category: "JavaScript", q: "What does JSON.parse() do?", options: ["Converts an object to JSON text", "Converts JSON text to a JavaScript value", "Sends an API request", "Clones the DOM"], answer: 1, explain: "JSON.parse converts a JSON string into a JavaScript value." },
    { category: "React", q: "What is a React component?", options: ["A reusable UI building block", "A CSS selector", "A database table", "A browser event"], answer: 0, explain: "Components let you split the interface into reusable pieces." },
    { category: "React", q: "Which hook is commonly used for local component state?", options: ["useFetch", "useState", "useRoute", "useClass"], answer: 1, explain: "useState adds state to a function component." },
    { category: "React", q: "Why are keys used when rendering lists?", options: ["To style buttons", "To help React identify list items", "To encrypt values", "To create routes"], answer: 1, explain: "Keys help React track items between renders." },
    { category: "React", q: "Props are generally used to…", options: ["Pass data to components", "Change browser settings", "Create CSS files", "Store passwords"], answer: 0, explain: "Props pass data from a parent component to a child component." },
    { category: "Backend", q: "Node.js runs JavaScript primarily outside the…", options: ["Browser", "Operating system", "Server", "Terminal"], answer: 0, explain: "Node.js is a JavaScript runtime that can run outside the browser." },
    { category: "Backend", q: "Which HTTP method is commonly used to retrieve data?", options: ["POST", "GET", "DELETE", "PATCH"], answer: 1, explain: "GET requests retrieve a representation of a resource." },
    { category: "Backend", q: "What is Express.js?", options: ["A CSS framework", "A Node.js web framework", "A database", "A browser"], answer: 1, explain: "Express is a web framework for Node.js." },
    { category: "Backend", q: "MongoDB stores records primarily as…", options: ["Rows only", "Documents", "CSS rules", "HTML pages"], answer: 1, explain: "MongoDB is a document database and stores BSON documents." },
    { category: "Backend", q: "What does REST commonly describe?", options: ["An API architectural style", "A JavaScript loop", "A CSS property", "A database language"], answer: 0, explain: "REST is an architectural style for networked applications." }
 ];

const STUDYHUB_CUSTOM_QUIZ_KEY = "studyhub_custom_quiz_questions_v1";
let customQuizQuestions = readStudyHubStorage(STUDYHUB_CUSTOM_QUIZ_KEY, []);
if (!Array.isArray(customQuizQuestions)) customQuizQuestions = [];
let STUDYHUB_QUIZ_QUESTIONS = [...STUDYHUB_DEFAULT_QUIZ_QUESTIONS, ...customQuizQuestions];
let editingCustomQuizId = null;

function saveCustomQuizQuestions() {
    const saved = writeStudyHubStorage(STUDYHUB_CUSTOM_QUIZ_KEY, customQuizQuestions);
    if (saved) {
        STUDYHUB_QUIZ_QUESTIONS = [...STUDYHUB_DEFAULT_QUIZ_QUESTIONS, ...customQuizQuestions];
    }
    return saved;
}

let quizState = {
    started: false,
    category: "JavaScript",
    questions: [],
    index: 0,
    score: 0,
    answered: false,
    selectedIndex: null,
    completed: false
};

function getQuizCategories() {
    return ["All", ...new Set(STUDYHUB_QUIZ_QUESTIONS.map(item => item.category))];
}

function renderQuizIntro() {
    const categories = getQuizCategories().map(category => `
        <option value="${escapeHTML(category)}" ${quizState.category === category ? "selected" : ""}>${escapeHTML(category)}</option>
    `).join("");
    const attempts = quizAttempts.length;
    const best = attempts.length ? Math.max(...attempts.map(item => Number(item.percent) || 0)) : 0;

    return `
        <div class="panel">
            <span class="badge">KNOWLEDGE CHECK</span>
            <h3 class="panel-title" style="margin-top:14px">Start a Practice Quiz</h3>
            <p class="panel-description">Category choose karo. Har question ka answer aur explanation milega. Result automatically save hoga.</p>
            <div class="task-filters">
                <select id="quizCategory" class="task-filter-select">${categories}</select>
                <button class="primary-btn" type="button" data-quiz-action="start">Start Quiz</button>
            </div>
            <div class="stats-grid" style="margin-top:18px">
                <div class="stat-card"><p>Questions Available</p><h2>${STUDYHUB_QUIZ_QUESTIONS.length}</h2></div>
                <div class="stat-card"><p>Quiz Attempts</p><h2>${attempts}</h2></div>
                <div class="stat-card"><p>Best Score</p><h2>${best}%</h2></div>
            </div>
        </div>
        <div class="panel">
            <h3 class="panel-title">Recent Quiz Attempts</h3>
            ${attempts ? quizAttempts.slice(0, 5).map(item => `
                <div class="list-item"><div class="item-info"><strong>${escapeHTML(item.category)}</strong><small>${escapeHTML(new Date(item.date).toLocaleString("en-IN"))}</small></div><span class="badge">${item.score}/${item.total} · ${item.percent}%</span></div>
            `).join("") : `<p class="empty-state">Abhi koi quiz attempt nahi hua.</p>`}
        </div>
    `;
}

function renderQuizSession() {
    if (quizState.completed) {
        const total = quizState.questions.length;
        const percent = total ? Math.round(quizState.score / total * 100) : 0;
        return `
            <div class="panel">
                <span class="badge">QUIZ COMPLETED</span>
                <h2 class="panel-title" style="margin-top:14px">Great effort!</h2>
                <div class="stats-grid">
                    <div class="stat-card"><p>Your Score</p><h2>${quizState.score}/${total}</h2></div>
                    <div class="stat-card"><p>Accuracy</p><h2>${percent}%</h2></div>
                </div>
                <p class="page-subtitle">${percent >= 80 ? "Excellent work!" : percent >= 50 ? "Good attempt. Keep practising." : "Keep learning and try again."}</p>
                <div class="topic-actions"><button class="primary-btn" type="button" data-quiz-action="again">Try Again</button><button class="action-btn" type="button" data-quiz-action="home">Quiz Home</button></div>
            </div>
        `;
    }

    const question = quizState.questions[quizState.index];
    if (!question) return renderQuizIntro();
    const options = question.options.map((option, index) => {
        let stateClass = "";
        if (quizState.answered && index === question.answer) stateClass = "correct";
        else if (quizState.answered && index === quizState.selectedIndex) stateClass = "wrong";
        return `<button class="quiz-option ${stateClass}" type="button" data-quiz-option="${index}" ${quizState.answered ? "disabled" : ""}>${String.fromCharCode(65 + index)}. ${escapeHTML(option)}</button>`;
    }).join("");

    return `
        <div class="panel">
            <div class="calendar-heading-row"><span class="badge">${escapeHTML(quizState.category)} QUIZ</span><span class="badge">Question ${quizState.index + 1} / ${quizState.questions.length}</span></div>
            <div class="progress-track" style="margin:14px 0"><div class="progress-fill" style="width:${(quizState.index + 1) / quizState.questions.length * 100}%"></div></div>
            <h3 class="panel-title">${escapeHTML(question.q)}</h3>
            <div id="quizOptions">${options}</div>
            ${quizState.answered ? `
                <p class="quiz-feedback">${quizState.selectedIndex === question.answer ? "Correct answer! " : "Not quite. "}${escapeHTML(question.explain)}</p>
                <button class="primary-btn" type="button" data-quiz-action="next">${quizState.index === quizState.questions.length - 1 ? "Show Result" : "Next Question"}</button>
            ` : `<p class="page-subtitle">Ek option choose karo. Answer select karne ke baad explanation show hoga.</p>`}
        </div>
    `;
}

function renderQuizPage() {
    return `
        <div class="stats-grid">
            <div class="stat-card"><p>Total Questions</p><h2>${STUDYHUB_QUIZ_QUESTIONS.length}</h2></div>
            <div class="stat-card"><p>Attempts</p><h2>${quizAttempts.length}</h2></div>
            <div class="stat-card"><p>Best Accuracy</p><h2>${quizAttempts.length ? Math.max(...quizAttempts.map(item => Number(item.percent) || 0)) : 0}%</h2></div>
        </div>
        <div id="quizWorkspace">${quizState.started ? renderQuizSession() : renderQuizIntro()}</div>
    `;
}

function startStudyHubQuiz() {
    const select = document.getElementById("quizCategory");
    const category = select?.value || quizState.category || "JavaScript";
    const questions = STUDYHUB_QUIZ_QUESTIONS.filter(item => category === "All" || item.category === category);

    quizState = {
        started: true,
        category,
        questions: [...questions],
        index: 0,
        score: 0,
        answered: false,
        selectedIndex: null,
        completed: false
    };

    const root = document.getElementById("quizWorkspace");
    if (root) root.innerHTML = renderQuizSession();
}

function finishStudyHubQuiz() {
    const total = quizState.questions.length;
    const percent = total ? Math.round(quizState.score / total * 100) : 0;
    const attempt = {
        category: quizState.category,
        score: quizState.score,
        total,
        percent,
        date: new Date().toISOString()
    };
    quizAttempts.unshift(attempt);
    quizAttempts = quizAttempts.slice(0, 50);
    writeStudyHubStorage(STUDYHUB_QUIZ_HISTORY_KEY, quizAttempts);
    quizState.completed = true;
    const root = document.getElementById("quizWorkspace");
    if (root) root.innerHTML = renderQuizSession();
}

const STUDYHUB_DEFAULT_RESOURCES = [
    { id: "mdn-html", title: "MDN HTML Guide", category: "HTML", type: "Documentation", description: "HTML elements, forms, semantics and accessibility.", url: "https://developer.mozilla.org/en-US/docs/Web/HTML" },
    { id: "html-living", title: "HTML Living Standard", category: "HTML", type: "Reference", description: "The detailed HTML standard and browser behaviour.", url: "https://html.spec.whatwg.org/" },
    { id: "mdn-css", title: "MDN CSS Guide", category: "CSS", type: "Documentation", description: "CSS selectors, layout, typography and responsive design.", url: "https://developer.mozilla.org/en-US/docs/Web/CSS" },
    { id: "web-css", title: "web.dev Learn CSS", category: "CSS", type: "Course", description: "Structured lessons for modern CSS fundamentals.", url: "https://web.dev/learn/css/" },
    { id: "mdn-js", title: "MDN JavaScript Guide", category: "JavaScript", type: "Documentation", description: "JavaScript language fundamentals and deeper concepts.", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
    { id: "javascript-info", title: "JavaScript.info", category: "JavaScript", type: "Tutorial", description: "Detailed modern JavaScript lessons and examples.", url: "https://javascript.info/" },
    { id: "javascript30", title: "JavaScript30", category: "JavaScript", type: "Practice", description: "Build practical projects using vanilla JavaScript.", url: "https://javascript30.com/" },
    { id: "react-docs", title: "React Official Learn", category: "React", type: "Documentation", description: "Components, props, state, events and hooks.", url: "https://react.dev/learn" },
    { id: "react-playground", title: "React CodeSandbox Examples", category: "React", type: "Practice", description: "Experiment with React examples in the browser.", url: "https://codesandbox.io/s/react-new" },
    { id: "node-docs", title: "Node.js Documentation", category: "Backend", type: "Documentation", description: "Node runtime APIs, modules and server-side JavaScript.", url: "https://nodejs.org/docs/latest/api/" },
    { id: "express-docs", title: "Express.js Guide", category: "Backend", type: "Documentation", description: "Routing, middleware, request and response handling.", url: "https://expressjs.com/en/guide/routing.html" },
    { id: "mongodb-docs", title: "MongoDB University & Docs", category: "Backend", type: "Course", description: "Database concepts, CRUD and MongoDB learning material.", url: "https://learn.mongodb.com/" },
    { id: "git-book", title: "Pro Git Book", category: "Tools", type: "Book", description: "Git basics, branching, remotes and collaboration.", url: "https://git-scm.com/book/en/v2" },
    { id: "github-skills", title: "GitHub Skills", category: "Tools", type: "Practice", description: "Hands-on GitHub workflows and repository skills.", url: "https://skills.github.com/" },
    { id: "freecodecamp", title: "freeCodeCamp", category: "Practice", type: "Practice", description: "Free coding lessons and project-based practice.", url: "https://www.freecodecamp.org/learn/" },
    { id: "leetcode", title: "LeetCode", category: "Practice", type: "Practice", description: "Problem solving and coding interview practice.", url: "https://leetcode.com/problemset/" },
    { id: "roadmap", title: "roadmap.sh", category: "Planning", type: "Roadmap", description: "Developer roadmaps for frontend, backend and full stack.", url: "https://roadmap.sh/" }
 ];

const STUDYHUB_CUSTOM_RESOURCES_KEY = "studyhub_custom_video_resources_v1";
let customVideoResources = readStudyHubStorage(STUDYHUB_CUSTOM_RESOURCES_KEY, []);
if (!Array.isArray(customVideoResources)) customVideoResources = [];
let STUDYHUB_RESOURCES = [...STUDYHUB_DEFAULT_RESOURCES, ...customVideoResources];
let editingCustomVideoId = null;

function saveCustomVideoResources() {
    const saved = writeStudyHubStorage(STUDYHUB_CUSTOM_RESOURCES_KEY, customVideoResources);
    if (saved) STUDYHUB_RESOURCES = [...STUDYHUB_DEFAULT_RESOURCES, ...customVideoResources];
    return saved;
}

function renderResourcesPage() {
    const categories = ["All", ...new Set(STUDYHUB_RESOURCES.map(item => item.category))];
    const options = categories.map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
    const cards = STUDYHUB_RESOURCES.map(item => {
        const saved = resourceFavorites.includes(item.id);
        return `
            <article class="resource-card" data-resource-card data-resource-category="${escapeHTML(item.category)}" data-searchable>
                <div class="subject-header"><div class="card-symbol">${item.category === "HTML" ? "🌐" : item.category === "CSS" ? "🎨" : item.category === "JavaScript" ? "⚡" : item.category === "React" ? "⚛️" : item.category === "Backend" ? "🗄️" : "📚"}</div><span class="badge">${escapeHTML(item.type)}</span></div>
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.description)}</p>
                <div class="note-card-actions">
                    <a class="action-btn" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.type === "Video" ? "Watch Video ↗" : "Open Resource ↗"}</a>
                    <button class="action-btn" type="button" data-resource-action="favorite" data-resource-id="${item.id}">${saved ? "★ Saved" : "☆ Save"}</button>
                </div>
            </article>
        `;
    }).join("");

    return `
        <div class="panel">
            <div class="calendar-heading-row"><div><h3 class="panel-title">Developer Learning Library</h3><p class="panel-description">Official documentation, structured tutorials and practice platforms.</p></div><span class="badge">${STUDYHUB_RESOURCES.length} Resources</span></div>
            <div class="task-filters">
                <input class="task-filter-input" id="resourcesSearch" type="search" placeholder="Search resources...">
                <select class="task-filter-select" id="resourceCategoryFilter">${options}</select>
                <button class="action-btn" type="button" id="showSavedResources">Saved (${resourceFavorites.length})</button>
            </div>
        </div>
        <div class="resource-grid" id="resourceGrid">${cards}</div>
        <p class="empty-state" id="resourceEmptyState" hidden>No matching resources found.</p>
    `;
}

function filterStudyHubResources() {
    const query = (document.getElementById("resourcesSearch")?.value || "").toLowerCase().trim();
    const category = document.getElementById("resourceCategoryFilter")?.value || "All";
    const savedOnly = document.getElementById("showSavedResources")?.dataset.active === "true";
    let visible = 0;

    document.querySelectorAll("[data-resource-card]").forEach(card => {
        const matchesQuery = card.textContent.toLowerCase().includes(query);
        const matchesCategory = category === "All" || card.dataset.resourceCategory === category;
        const resourceButton = card.querySelector("[data-resource-id]");
        const matchesSaved = !savedOnly || resourceFavorites.includes(resourceButton?.dataset.resourceId);
        const show = matchesQuery && matchesCategory && matchesSaved;
        card.hidden = !show;
        if (show) visible++;
    });

    const empty = document.getElementById("resourceEmptyState");
    if (empty) empty.hidden = visible > 0;
}

function renderProgressPage() {
    const syllabus = getStudyHubSyllabusStats();
    const subjects = getStudyHubSubjectStats();
    const taskTotal = taskData.length;
    const taskDone = taskData.filter(task => task.completed).length;
    const taskPercent = taskTotal ? Math.round(taskDone / taskTotal * 100) : 0;
    const noteCount = notesData.length;
    const pdfCount = notesData.filter(note => Boolean(note.pdfBlob)).length;
    const todaySeconds = getStudyHubStudySeconds();
    const days = getStudyHubRecentStudyDays(7);
    const weekSeconds = days.reduce((sum, day) => sum + day.seconds, 0);
    const totalAnswers = quizAttempts.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    const correctAnswers = quizAttempts.reduce((sum, item) => sum + (Number(item.score) || 0), 0);
    const quizAccuracy = totalAnswers ? Math.round(correctAnswers / totalAnswers * 100) : 0;
    const maxHours = Math.max(1, ...days.map(day => day.hours));

    const subjectRows = subjects.length ? subjects.map(subject => `
        <div class="progress-item" data-searchable>
            <div class="progress-info"><span>${escapeHTML(subject.name)}</span><strong>${subject.completed}/${subject.total} · ${subject.percent}%</strong></div>
            <div class="progress-track"><div class="progress-fill" style="width:${subject.percent}%"></div></div>
        </div>
    `).join("") : `<p class="empty-state">Syllabus data add karne ke baad subject report yahan aayegi.</p>`;

    const chart = days.map(day => `
        <div class="chart-column" title="${day.label}: ${escapeHTML(formatStudyDuration(day.seconds))}">
            <div class="chart-bar" style="height:${day.hours ? Math.max(4, day.hours / maxHours * 100) : 3}%"></div>
            <small>${day.label}</small>
        </div>
    `).join("");

    return `
        <div class="stats-grid">
            <div class="stat-card"><p>Learning Progress</p><h2>${syllabus.percent}%</h2><small>${syllabus.completed}/${syllabus.total} items</small></div>
            <div class="stat-card"><p>Task Completion</p><h2>${taskPercent}%</h2><small>${taskDone}/${taskTotal} tasks</small></div>
            <div class="stat-card"><p>Study This Week</p><h2>${escapeHTML(formatStudyDuration(weekSeconds))}</h2><small>Today: ${escapeHTML(formatStudyDuration(todaySeconds))}</small></div>
            <div class="stat-card"><p>Quiz Accuracy</p><h2>${quizAccuracy}%</h2><small>${quizAttempts.length} attempts</small></div>
        </div>
        <div class="content-grid">
            <div class="panel"><h3 class="panel-title">Syllabus Completion</h3><div class="progress-info"><span>All learning items</span><strong>${syllabus.percent}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${syllabus.percent}%"></div></div><p class="page-subtitle">${syllabus.completed} completed · ${syllabus.remaining} remaining</p></div>
            <div class="panel"><h3 class="panel-title">Task Performance</h3><div class="progress-info"><span>Completed tasks</span><strong>${taskPercent}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${taskPercent}%"></div></div><p class="page-subtitle">${taskDone} completed · ${taskTotal - taskDone} pending</p></div>
        </div>
        <div class="panel"><h3 class="panel-title">Subject-wise Performance</h3>${subjectRows}</div>
        <div class="panel"><h3 class="panel-title">Study Activity · Last 7 Days</h3><div class="chart">${chart}</div><div class="progress-info" style="margin-top:14px"><span>Weekly study target</span><strong>${Math.min(100, Math.round(weekSeconds / (30 * 3600) * 100))}% of 30 hours</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, weekSeconds / (30 * 3600) * 100)}%"></div></div></div>
        <div class="stats-grid">
            <div class="stat-card"><p>Saved Notes</p><h2>${noteCount}</h2></div>
            <div class="stat-card"><p>PDF Notes</p><h2>${pdfCount}</h2></div>
            <div class="stat-card"><p>Completed Revisions</p><h2>${Object.values(revisionRecords).filter(item => item && Number(item.revisionCount) > 0).length}</h2></div>
            <div class="stat-card"><p>Resources Saved</p><h2>${resourceFavorites.length}</h2></div>
        </div>
    `;
}

function renderBookmarkPage() {
    const savedResources = STUDYHUB_RESOURCES.filter(item => resourceFavorites.includes(item.id));
    const cards = savedResources.map(item => `
        <div class="bookmark-card" data-searchable>
            <div><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.category)} · ${escapeHTML(item.type)}</p><small>${escapeHTML(item.description)}</small></div>
            <div class="note-card-actions">
                <a class="action-btn" href="${item.url}" target="_blank" rel="noopener noreferrer">Open ↗</a>
                <button class="action-btn delete-btn" type="button" data-bookmark-action="remove-resource" data-resource-id="${item.id}">Remove</button>
            </div>
        </div>
    `).join("");

    return `
        <div class="panel"><div class="calendar-heading-row"><div><h3 class="panel-title">Saved Learning Resources</h3><p class="panel-description">Resources page par save ki hui links yahan milengi.</p></div><span class="badge">${savedResources.length} Saved</span></div></div>
        <div class="bookmark-list">${cards || `<div class="empty-syllabus"><h3>No bookmarks yet</h3><p>Resources page se useful learning links save karo.</p><button class="action-btn" type="button" data-dashboard-go="resources">Browse Resources</button></div>`}</div>
    `;
}

// Global action routing keeps dashboard cards and quick links connected.
pageContent.addEventListener("click", event => {
    const routeButton = event.target.closest("[data-dashboard-go]");
    if (routeButton) {
        const destination = routeButton.dataset.dashboardGo;
        if (pages[destination]) renderPage(destination);
        return;
    }

    if (currentPage === "revision") {
        const button = event.target.closest("[data-revision-action]");
        if (button?.dataset.revisionAction === "mark") {
            markRevisionComplete(button.dataset.revisionId);
            return;
        }
    }

    if (currentPage === "quiz") {
        const option = event.target.closest("[data-quiz-option]");
        if (option && quizState.started && !quizState.answered && !quizState.completed) {
            const selected = Number(option.dataset.quizOption);
            const question = quizState.questions[quizState.index];
            if (!Number.isInteger(selected) || !question) return;
            quizState.selectedIndex = selected;
            quizState.answered = true;
            if (selected === question.answer) quizState.score++;
            const root = document.getElementById("quizWorkspace");
            if (root) root.innerHTML = renderQuizSession();
            return;
        }

        const quizButton = event.target.closest("[data-quiz-action]");
        if (!quizButton) return;
        const action = quizButton.dataset.quizAction;
        if (action === "start") startStudyHubQuiz();
        else if (action === "next") {
            if (!quizState.answered) return;
            if (quizState.index >= quizState.questions.length - 1) {
                finishStudyHubQuiz();
            } else {
                quizState.index++;
                quizState.answered = false;
                quizState.selectedIndex = null;
                const root = document.getElementById("quizWorkspace");
                if (root) root.innerHTML = renderQuizSession();
            }
        } else if (action === "again") startStudyHubQuiz();
        else if (action === "home") {
            quizState.started = false;
            quizState.completed = false;
            renderPage("quiz");
        }
        return;
    }

    if (currentPage === "bookmark") {
        const removeButton = event.target.closest("[data-bookmark-action='remove-resource']");
        if (removeButton) {
            const resourceId = removeButton.dataset.resourceId;
            resourceFavorites = resourceFavorites.filter(id => id !== resourceId);
            writeStudyHubStorage(STUDYHUB_RESOURCE_FAVORITES_KEY, resourceFavorites);
            renderPage("bookmarks");
            return;
        }
    }

    if (currentPage === "resources") {
        const favoriteButton = event.target.closest("[data-resource-action='favorite']");
        if (favoriteButton) {
            const resourceId = favoriteButton.dataset.resourceId;
            resourceFavorites = resourceFavorites.includes(resourceId)
                ? resourceFavorites.filter(id => id !== resourceId)
                : [...resourceFavorites, resourceId];
            writeStudyHubStorage(STUDYHUB_RESOURCE_FAVORITES_KEY, resourceFavorites);
            renderPage("resources");
            return;
        }

        if (event.target.closest("#showSavedResources")) {
            const button = document.getElementById("showSavedResources");
            button.dataset.active = button.dataset.active === "true" ? "false" : "true";
            button.textContent = button.dataset.active === "true" ? "Show All" : `Saved (${resourceFavorites.length})`;
            filterStudyHubResources();
        }
    }
});

pageContent.addEventListener("change", event => {
    if (currentPage === "revision" && event.target.id === "revisionFilter") {
        const list = document.getElementById("revisionList");
        if (!list) return;
        const showAll = event.target.value === "all";
        list.querySelectorAll(".revision-card").forEach(card => {
            const text = card.textContent.toLowerCase();
            card.hidden = !showAll && !text.includes("due now");
        });
    }

    if (currentPage === "resources" && event.target.id === "resourceCategoryFilter") {
        filterStudyHubResources();
    }
});

pageContent.addEventListener("input", event => {
    if (currentPage === "resources" && event.target.id === "resourcesSearch") {
        filterStudyHubResources();
    }
});

// Professional navigation behaviour: active state, keyboard search and mobile state.
document.addEventListener("keydown", event => {
    const target = event.target;
    const isTyping = target && (target.matches("input, textarea, select") || target.isContentEditable);
    if ((event.key === "/" || (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey))) && !isTyping) {
        event.preventDefault();
        globalSearch?.focus();
    }
    if (event.key === "Escape" && workspace?.classList.contains("sidebar-open")) {
        workspace.classList.remove("sidebar-open");
        if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
    }
});


// =====================================
// PAGE LOADING FUNCTION
// =====================================

let currentPage = "dashboard";

function renderPage(pageName) {
  const page = pages[pageName];

  if (!page) return;

  currentPage = pageName;

  // Active sidebar item

  navItems.forEach((item) => {
    const active = item.dataset.page === pageName;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });

  document.title = `${page.title} | StudyHub`;

  // Replace complete box2 content

  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  pageContent.innerHTML = `

        <div class="page-header">

            <div>

                <p class="eyebrow">STUDYHUB / ${pageName.toUpperCase()}</p>

                <h1>${page.title}</h1>

                <p class="page-subtitle">
                    ${page.subtitle}
                </p>

            </div>

            <div class="page-date">
                ${today}
            </div>

        </div>

        <div class="page-body">
            ${
              pageName === "dashboard"
                ? renderDashboardPage()
                : pageName === "syllabus"
                    ? renderSyllabusPage()
                    : pageName === "notes"
                        ? renderNotesPage()
                        : pageName === "tasks"
                            ? renderTasksPage()
                            : pageName === "timer"
                                ? renderTimerPage()
                                : pageName === "calendar"
                                    ? renderCalendarPage()
                                    : pageName === "revision"
                                        ? renderRevisionPage()
                                        : pageName === "quiz"
                                            ? renderQuizPage()
                                            : pageName === "resources"
                                                ? renderResourcesPage()
                                                : pageName === "progress"
                                                    ? renderProgressPage()
                                                    : pageName === "bookmark"
                                                        ? renderBookmarkPage()
                                                        : page.html
            }
        </div>

        <div class="empty-state" id="emptySearch" hidden>
            No matching results found.
        </div>

    `;

  // Reset search after page change

  if (globalSearch) {
    globalSearch.value = "";
    globalSearch.setAttribute("aria-label", "Search this StudyHub page");
    globalSearch.setAttribute("autocomplete", "off");
  }

  if (menuToggle) menuToggle.setAttribute("aria-label", "Toggle sidebar navigation");
  if (themeToggle) themeToggle.setAttribute("aria-label", `Change color theme. Current theme: ${currentTheme}`);

  // Close mobile sidebar

  workspace?.classList.remove("sidebar-open");
  if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");

  // Update settings theme selection

  updateThemeButtons();

  // Update task information

  updateTaskCount();

  // Timer display

  updateTimerDisplay();

  attachTimerEvents();
}

// =====================================
// SIDEBAR NAVIGATION
// =====================================

navItems.forEach((item) => {
  item.addEventListener("click", (event) => {
    const pageName = item.dataset.page;
    if (!pages[pageName]) return;
    if (item.tagName === "A") event.preventDefault();
    renderPage(pageName);
  });
});

// =====================================
// MOBILE SIDEBAR
// =====================================

if (menuToggle && workspace) {
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.addEventListener("click", () => {
    const isOpen = workspace.classList.toggle("sidebar-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

if (sidebarBackdrop && workspace) {
  sidebarBackdrop.addEventListener("click", () => {
    workspace.classList.remove("sidebar-open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
}

// =====================================
// SEARCH FUNCTION
// Searches current page
// =====================================

if (globalSearch) globalSearch.addEventListener("input", () => {
  const query = globalSearch.value.toLowerCase().trim();

  const searchableItems = pageContent.querySelectorAll("[data-searchable]");

  let visibleCount = 0;

  searchableItems.forEach((item) => {
    const text = item.textContent.toLowerCase();

    const matched = text.includes(query);

    item.style.display = matched ? "" : "none";

    if (matched) {
      visibleCount++;
    }
  });

  const emptySearch = document.getElementById("emptySearch");

  if (emptySearch) {
    emptySearch.hidden = query.length === 0 || visibleCount > 0;
  }
});

// =====================================
// THEME SYSTEM
// =====================================

const themes = ["purple", "blue", "green", "light"];

let currentTheme = "purple";

const themeToggle = document.getElementById("themeToggle");
const themeName = document.getElementById("themeName");

function applyTheme(theme) {
  if (!themes.includes(theme)) return;

  currentTheme = theme;

  document.documentElement.dataset.theme = theme;
  if (themeToggle) themeToggle.setAttribute("aria-label", `Change color theme. Current theme: ${theme}`);

  if (themeName) themeName.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);

  try { localStorage.setItem("studyhub_theme_v1", theme); } catch (error) { console.warn("Theme preference could not be saved:", error); }
  updateThemeButtons();
}

function updateThemeButtons() {
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const selected = button.dataset.themeChoice === currentTheme;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

if (themeToggle) themeToggle.addEventListener("click", () => {
  let index = themes.indexOf(currentTheme);
  index = (index + 1) % themes.length;
  applyTheme(themes[index]);
});

// Settings page theme buttons

pageContent.addEventListener("click", (event) => {
  const themeButton = event.target.closest("[data-theme-choice]");

  if (themeButton) {
    applyTheme(themeButton.dataset.themeChoice);
  }
});

// =====================================
// TASK CHECKBOX SYSTEM
// =====================================

// =====================================
// STUDYHUB TASK MANAGEMENT SYSTEM
// =====================================


// TASK STORAGE

const TASK_STORAGE_KEY = "studyhub_tasks_v1";

const DEFAULT_TASKS = [

    {
        id: "task-demo-1",
        title: "Complete JavaScript DOM",
        description: "Practice DOM manipulation and event listeners.",
        category: "Study",
        priority: "high",
        dueDate: "",
        completed: false,
        createdAt: new Date().toISOString()
    },

    {
        id: "task-demo-2",
        title: "Practice JavaScript Problems",
        description: "Solve five JavaScript programming problems.",
        category: "Practice",
        priority: "high",
        dueDate: "",
        completed: false,
        createdAt: new Date().toISOString()
    },

    {
        id: "task-demo-3",
        title: "Study React Components",
        description: "Learn functional components and props.",
        category: "Study",
        priority: "medium",
        dueDate: "",
        completed: false,
        createdAt: new Date().toISOString()
    },

    {
        id: "task-demo-4",
        title: "English Speaking Practice",
        description: "Practice spoken English for 1 hour.",
        category: "Personal",
        priority: "low",
        dueDate: "",
        completed: false,
        createdAt: new Date().toISOString()
    },

    {
        id: "task-demo-5",
        title: "Revise Previous Topics",
        description: "Revise previously completed topics.",
        category: "Revision",
        priority: "medium",
        dueDate: "",
        completed: true,
        createdAt: new Date().toISOString()
    }

];


// LOAD TASKS

function loadTaskData() {

    try {

        const savedTasks = localStorage.getItem(TASK_STORAGE_KEY);

        if (savedTasks !== null) {

            const parsed = JSON.parse(savedTasks);

            if (Array.isArray(parsed)) {
                return parsed;
            }

        }

    } catch (error) {

        console.error("Task loading error:", error);

    }

    return JSON.parse(JSON.stringify(DEFAULT_TASKS));

}


// MAIN TASK ARRAY

let taskData = loadTaskData();


// FILTER VARIABLES

let taskStatusFilter = "all";

let taskPriorityFilter = "all";

let taskSortMode = "priority";

let taskSearchQuery = "";


// SAVE TASKS

function saveTaskData() {

    try {

        localStorage.setItem(
            TASK_STORAGE_KEY,
            JSON.stringify(taskData)
        );

        return true;

    } catch (error) {

        console.error("Task saving error:", error);

        alert("Task save nahi ho paya. Browser storage check karo.");

        return false;

    }

}


// GENERATE TASK ID

function createTaskId() {

    return "task-" +
        Date.now() +
        "-" +
        Math.random().toString(16).slice(2, 8);

}


// GET TASK

function getTaskById(taskId) {

    return taskData.find(task => task.id === taskId);

}


// TODAY DATE

function getTaskToday() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// CHECK OVERDUE

function isTaskOverdue(task) {

    return Boolean(
        task.dueDate &&
        task.dueDate < getTaskToday() &&
        !task.completed
    );

}


// FORMAT DATE

function formatTaskDate(date) {

    if (!date) return "No due date";

    return new Date(date + "T00:00:00").toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );

}


// =====================================
// FILTER AND SORT TASKS
// =====================================

function getFilteredTasks() {

    let filtered = [...taskData];


    // SEARCH

    if (taskSearchQuery) {

        filtered = filtered.filter(task => {

            const searchableText = [

                task.title,
                task.description,
                task.category,
                task.priority

            ].join(" ").toLowerCase();

            return searchableText.includes(taskSearchQuery);

        });

    }


    // STATUS FILTER

    if (taskStatusFilter === "pending") {

        filtered = filtered.filter(task => !task.completed);

    }

    else if (taskStatusFilter === "completed") {

        filtered = filtered.filter(task => task.completed);

    }

    else if (taskStatusFilter === "overdue") {

        filtered = filtered.filter(task => isTaskOverdue(task));

    }


    // PRIORITY FILTER

    if (taskPriorityFilter !== "all") {

        filtered = filtered.filter(
            task => task.priority === taskPriorityFilter
        );

    }


    // SORT

    filtered.sort((a, b) => {

        if (a.completed !== b.completed) {

            return Number(a.completed) - Number(b.completed);

        }


        if (taskSortMode === "priority") {

            const weight = {
                high: 3,
                medium: 2,
                low: 1
            };

            return weight[b.priority] - weight[a.priority];

        }


        if (taskSortMode === "date") {

            const dateA = a.dueDate || "9999-12-31";

            const dateB = b.dueDate || "9999-12-31";

            return dateA.localeCompare(dateB);

        }


        if (taskSortMode === "newest") {

            return new Date(b.createdAt) - new Date(a.createdAt);

        }

        return 0;

    });


    return filtered;

}


// =====================================
// TASK CARD HTML
// =====================================

function getTaskCardsHTML() {

    const tasks = getFilteredTasks();


    if (tasks.length === 0) {

        return `

            <div class="task-empty">

                <h3>No Tasks Found</h3>

                <p>
                    Search ya filters change karo,
                    ya ek naya task add karo.
                </p>

            </div>

        `;

    }


    return tasks.map(task => {

        const overdue = isTaskOverdue(task);


        const priorityName =
            task.priority.charAt(0).toUpperCase() +
            task.priority.slice(1);


        const status = task.completed
            ? "Completed"
            : overdue
                ? "Overdue"
                : "Pending";


        const statusClass = task.completed
            ? "status-completed"
            : overdue
                ? "status-overdue"
                : "status-pending";


        return `

            <div
                class="task-manager-card ${task.completed ? "completed" : ""}"
                data-searchable
            >

                <div class="task-card-top">

                    <label class="task-card-title-area">

                        <input
                            type="checkbox"
                            class="task-check"
                            data-task-id="${task.id}"
                            ${task.completed ? "checked" : ""}
                        >

                        <span class="task-card-title">
                            ${escapeHTML(task.title)}
                        </span>

                    </label>

                    <span class="task-status-badge ${statusClass}">
                        ${status}
                    </span>

                </div>


                <p class="task-description">
                    ${escapeHTML(
                        task.description || "No description added."
                    )}
                </p>


                <div class="task-badges">

                    <span class="priority-badge priority-${task.priority}">
                        ${priorityName} Priority
                    </span>

                    <span class="task-category-badge">
                        ${escapeHTML(task.category)}
                    </span>

                </div>


                <div class="task-due-date ${overdue ? "overdue" : ""}">

                    <span>◷</span>

                    <span>
                        Due: ${formatTaskDate(task.dueDate)}
                    </span>

                </div>


                <div class="task-card-actions">

                    <button
                        class="action-btn"
                        type="button"
                        data-task-action="edit"
                        data-task-id="${task.id}">
                        ✎ Edit
                    </button>

                    <button
                        class="action-btn delete-btn"
                        type="button"
                        data-task-action="delete"
                        data-task-id="${task.id}">
                        Delete
                    </button>

                </div>

            </div>

        `;

    }).join("");

}


// =====================================
// TASK SUMMARY
// =====================================

function updateTaskCount() {

    const total = taskData.length;

    const completed = taskData.filter(
        task => task.completed
    ).length;

    const pending = taskData.filter(
        task => !task.completed
    ).length;

    const overdue = taskData.filter(
        task => isTaskOverdue(task)
    ).length;


    const totalElement = document.getElementById("taskTotal");

    const completedElement = document.getElementById("completedTasks");

    const pendingElement = document.getElementById("pendingTasks");

    const overdueElement = document.getElementById("taskOverdue");


    if (totalElement) totalElement.textContent = total;

    if (completedElement) completedElement.textContent = completed;

    if (pendingElement) pendingElement.textContent = pending;

    if (overdueElement) overdueElement.textContent = overdue;

}


// =====================================
// RENDER TASK LIST
// =====================================

function renderTaskList() {

    const list = document.getElementById("taskManagerList");

    if (!list) return;


    const tasks = getFilteredTasks();

    list.innerHTML = getTaskCardsHTML();


    const resultCount = document.getElementById("taskResultCount");

    if (resultCount) {

        resultCount.textContent =
            `Showing ${tasks.length} of ${taskData.length} tasks`;

    }


    updateTaskCount();

}


// =====================================
// RENDER TASK PAGE
// =====================================

function renderTasksPage() {

    const total = taskData.length;

    const completed = taskData.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    const overdue = taskData.filter(
        task => isTaskOverdue(task)
    ).length;


    return `

        <!-- TASK TOOLBAR -->

        <div class="task-manager-toolbar">

            <div>
                <span class="badge">
                    TASK MANAGEMENT
                </span>

                <p class="page-subtitle" style="margin-top:8px">
                    Organize your work and stay productive.
                </p>
            </div>

            <button
                class="add-syllabus-btn"
                type="button"
                data-task-action="add">

                + Add Task

            </button>

        </div>


        <!-- TASK SUMMARY -->

        <div class="task-summary">

            <div class="stat-card">

                <div class="stat-icon">☷</div>

                <p>Total Tasks</p>

                <h2 id="taskTotal">${total}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">☑</div>

                <p>Completed</p>

                <h2 id="completedTasks">${completed}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">◷</div>

                <p>Pending</p>

                <h2 id="pendingTasks">${pending}</h2>

            </div>


            <div class="stat-card">

                <div class="stat-icon">⚠</div>

                <p>Overdue</p>

                <h2 id="taskOverdue">${overdue}</h2>

            </div>

        </div>


        <!-- TASK FILTERS -->

        <div class="task-filters">

            <input
                type="search"
                class="task-filter-input"
                id="taskSearch"
                placeholder="Search your tasks..."
                value="${escapeHTML(taskSearchQuery)}"
            >


            <select
                class="task-filter-select"
                id="taskStatusFilter">

                <option value="all"
                    ${taskStatusFilter === "all" ? "selected" : ""}>
                    All Status
                </option>

                <option value="pending"
                    ${taskStatusFilter === "pending" ? "selected" : ""}>
                    Pending
                </option>

                <option value="completed"
                    ${taskStatusFilter === "completed" ? "selected" : ""}>
                    Completed
                </option>

                <option value="overdue"
                    ${taskStatusFilter === "overdue" ? "selected" : ""}>
                    Overdue
                </option>

            </select>


            <select
                class="task-filter-select"
                id="taskPriorityFilter">

                <option value="all"
                    ${taskPriorityFilter === "all" ? "selected" : ""}>
                    All Priority
                </option>

                <option value="high"
                    ${taskPriorityFilter === "high" ? "selected" : ""}>
                    High
                </option>

                <option value="medium"
                    ${taskPriorityFilter === "medium" ? "selected" : ""}>
                    Medium
                </option>

                <option value="low"
                    ${taskPriorityFilter === "low" ? "selected" : ""}>
                    Low
                </option>

            </select>


            <select
                class="task-filter-select"
                id="taskSortMode">

                <option value="priority"
                    ${taskSortMode === "priority" ? "selected" : ""}>
                    Sort: Priority
                </option>

                <option value="date"
                    ${taskSortMode === "date" ? "selected" : ""}>
                    Sort: Due Date
                </option>

                <option value="newest"
                    ${taskSortMode === "newest" ? "selected" : ""}>
                    Sort: Newest
                </option>

            </select>

        </div>


        <p class="task-result-count" id="taskResultCount">
            Showing ${total} of ${total} tasks
        </p>


        <!-- TASK LIST -->

        <div class="task-manager-list" id="taskManagerList">

            ${getTaskCardsHTML()}

        </div>


        <!-- TASK MODAL -->

        <div id="taskModalRoot"></div>

    `;

}


// =====================================
// ADD / EDIT TASK MODAL
// =====================================

function openTaskModal(taskId = null) {

    const root = document.getElementById("taskModalRoot");

    if (!root) return;


    const task = taskId
        ? getTaskById(taskId)
        : null;

    if (taskId && !task) return;


    root.innerHTML = `

        <div class="modal-overlay">

            <div class="task-modal">

                <div class="modal-header">

                    <h3>${task ? "Edit Task" : "Add New Task"}</h3>

                    <button
                        class="modal-close"
                        type="button"
                        data-task-action="close">
                        ×
                    </button>

                </div>


                <form
                    class="syllabus-form"
                    id="taskForm"
                    data-task-form
                    data-task-id="${task ? task.id : ""}">


                    <div class="form-group">

                        <label>Task Title *</label>

                        <input
                            type="text"
                            name="title"
                            placeholder="Enter task title"
                            value="${escapeHTML(task?.title || "")}"
                            maxlength="120"
                            required
                        >

                    </div>


                    <div class="form-group">

                        <label>Description</label>

                        <textarea
                            name="description"
                            placeholder="Write task details..."
                            maxlength="1000"
                        >${escapeHTML(task?.description || "")}</textarea>

                    </div>


                    <div class="form-group">

                        <label>Category</label>

                        <select name="category">

                            ${[
                                "Study",
                                "Practice",
                                "Assignment",
                                "Project",
                                "Revision",
                                "Personal",
                                "Other"
                            ].map(category => `

                                <option
                                    value="${category}"
                                    ${task?.category === category ? "selected" : ""}>
                                    ${category}
                                </option>

                            `).join("")}

                        </select>

                    </div>


                    <div class="form-group">

                        <label>Priority</label>

                        <select name="priority">

                            <option value="high"
                                ${!task || task.priority === "high" ? "selected" : ""}>
                                🔴 High Priority
                            </option>

                            <option value="medium"
                                ${task?.priority === "medium" ? "selected" : ""}>
                                🟡 Medium Priority
                            </option>

                            <option value="low"
                                ${task?.priority === "low" ? "selected" : ""}>
                                🟢 Low Priority
                            </option>

                        </select>

                    </div>


                    <div class="form-group">

                        <label>Due Date</label>

                        <input
                            type="date"
                            name="dueDate"
                            value="${escapeHTML(task?.dueDate || "")}"
                        >

                    </div>


                    <div class="modal-footer">

                        <button
                            class="secondary-btn"
                            type="button"
                            data-task-action="close">
                            Cancel
                        </button>

                        <button
                            class="primary-btn"
                            type="submit">
                            ${task ? "Update Task" : "Save Task"}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    `;


    root.querySelector('input[name="title"]').focus();

}


// =====================================
// CLOSE TASK MODAL
// =====================================

function closeTaskModal() {

    const root = document.getElementById("taskModalRoot");

    if (root) root.innerHTML = "";

}


// =====================================
// TASK CLICK EVENTS
// =====================================

pageContent.addEventListener("click", event => {

    if (currentPage !== "tasks") return;


    // Close modal from outside

    if (event.target.classList.contains("modal-overlay") &&
        event.target.parentElement?.id === "taskModalRoot") {

        closeTaskModal();

        return;

    }


    const button = event.target.closest("[data-task-action]");

    if (!button) return;


    const action = button.dataset.taskAction;

    const taskId = button.dataset.taskId;


    // ADD

    if (action === "add") {

        openTaskModal();

    }


    // EDIT

    else if (action === "edit") {

        openTaskModal(taskId);

    }


    // DELETE

    else if (action === "delete") {

        const task = getTaskById(taskId);

        if (!task) return;


        if (!confirm(`Kya tum "${task.title}" task delete karna chahte ho?`)) {
            return;
        }


        const previousData = taskData;

        taskData = taskData.filter(
            item => item.id !== taskId
        );


        if (saveTaskData()) {

            renderTaskList();

        } else {

            taskData = previousData;

        }

    }


    // CLOSE

    else if (action === "close") {

        closeTaskModal();

    }

});


// =====================================
// SAVE TASK FORM
// =====================================

pageContent.addEventListener("submit", event => {

    const form = event.target.closest("[data-task-form]");

    if (!form || currentPage !== "tasks") return;

    event.preventDefault();


    const formData = new FormData(form);

    const taskId = form.dataset.taskId;

    const existingTask = taskId
        ? getTaskById(taskId)
        : null;


    if (taskId && !existingTask) {

        alert("Task nahi mila. Page refresh karke dobara try karo.");

        return;

    }


    const title = String(
        formData.get("title") || ""
    ).trim();

    const description = String(
        formData.get("description") || ""
    ).trim();

    const category = String(
        formData.get("category") || "Other"
    );

    const priority = String(
        formData.get("priority") || "medium"
    );

    const dueDate = String(
        formData.get("dueDate") || ""
    );


    if (!title) {

        alert("Task title zaroori hai.");

        return;

    }


    const task = {

        id: existingTask
            ? existingTask.id
            : createTaskId(),

        title,

        description,

        category,

        priority,

        dueDate,

        completed: existingTask
            ? existingTask.completed
            : false,

        createdAt: existingTask
            ? existingTask.createdAt
            : new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };


    const previousData = [...taskData];


    if (existingTask) {

        taskData = taskData.map(item =>
            item.id === task.id ? task : item
        );

    } else {

        taskData.push(task);

    }


    if (saveTaskData()) {

        closeTaskModal();

        renderTaskList();

    } else {

        taskData = previousData;

    }

});


// =====================================
// TASK COMPLETE / FILTER EVENTS
// =====================================

pageContent.addEventListener("change", event => {

    if (currentPage !== "tasks") return;


    // COMPLETE TASK

    if (event.target.classList.contains("task-check")) {

        const task = getTaskById(
            event.target.dataset.taskId
        );

        if (!task) return;


        const previousValue = task.completed;

        task.completed = event.target.checked;

        task.updatedAt = new Date().toISOString();


        if (saveTaskData()) {

            renderTaskList();

        } else {

            task.completed = previousValue;

            event.target.checked = previousValue;

        }

        return;

    }


    // STATUS FILTER

    if (event.target.id === "taskStatusFilter") {

        taskStatusFilter = event.target.value;

        renderTaskList();

    }


    // PRIORITY FILTER

    else if (event.target.id === "taskPriorityFilter") {

        taskPriorityFilter = event.target.value;

        renderTaskList();

    }


    // SORT

    else if (event.target.id === "taskSortMode") {

        taskSortMode = event.target.value;

        renderTaskList();

    }

});


// =====================================
// TASK SEARCH
// =====================================

pageContent.addEventListener("input", event => {

    if (
        currentPage !== "tasks" ||
        event.target.id !== "taskSearch"
    ) return;


    taskSearchQuery = event.target.value
        .toLowerCase()
        .trim();

    renderTaskList();

});
// =====================================
// STUDY TIMER SYSTEM
// =====================================

// =====================================
// STUDYHUB TIMER DATA SYSTEM
// =====================================

const STUDY_TIMER_STORAGE_KEY = "studyhub_timer_v1";


// TODAY DATE

function getStudyTimerDate() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// DEFAULT TIMER STATE

function getDefaultStudyTimerState() {

    return {

        mode: "pomodoro",

        duration: 25 * 60,

        remaining: 25 * 60,

        isRunning: false,

        endsAt: null,

        stopwatchElapsed: 0,

        stopwatchStartedAt: null,

        lastTickAt: null,

        todaySeconds: 0,

        studyHistory: {},

        completedSessions: 0,

        todayDate: getStudyTimerDate(),

        statusMessage: "Ready to focus? Start your study session."

    };

}


// LOAD TIMER DATA

function loadStudyTimerState() {

    try {

        const saved = localStorage.getItem(
            STUDY_TIMER_STORAGE_KEY
        );

        if (saved) {

            const parsed = JSON.parse(saved);

            const state = {
                ...getDefaultStudyTimerState(),
                ...parsed
            };

            // Ensure date-wise history exists for older saved timer data.
            if (
                !state.studyHistory ||
                typeof state.studyHistory !== "object" ||
                Array.isArray(state.studyHistory)
            ) {
                state.studyHistory = {};
            }

            // Preserve the previous day's legacy total before daily reset.
            if (state.todayDate && state.todaySeconds > 0) {
                state.studyHistory[state.todayDate] = Math.max(
                    Number(state.studyHistory[state.todayDate]) || 0,
                    Number(state.todaySeconds) || 0
                );
            }

            // Reset daily statistics on a new date

            if (state.todayDate !== getStudyTimerDate()) {

                state.todaySeconds = 0;

                state.completedSessions = 0;

                state.todayDate = getStudyTimerDate();

            }

            state.todaySeconds = Math.max(
                Number(state.todaySeconds) || 0,
                Number(state.studyHistory[getStudyTimerDate()]) || 0
            );


            // Restore countdown after refresh

            if (state.isRunning && state.mode !== "stopwatch") {

                state.remaining = Math.max(
                    0,
                    Math.ceil((state.endsAt - Date.now()) / 1000)
                );

                if (state.remaining <= 0) {

                    state.remaining = 0;

                    state.isRunning = false;

                    state.endsAt = null;

                    state.statusMessage = "Session completed! Great work.";

                    if (
                        ["pomodoro", "deepFocus", "custom"].includes(state.mode)
                    ) {
                        state.completedSessions++;
                    }

                }

            }

            return state;

        }

    } catch (error) {

        console.error("Timer data loading error:", error);

    }

    return getDefaultStudyTimerState();

}


// MAIN TIMER STATE

let studyTimerState = loadStudyTimerState();

let studyTimerInterval = null;


// SAVE TIMER DATA

function saveStudyTimerState() {

    try {

        localStorage.setItem(
            STUDY_TIMER_STORAGE_KEY,
            JSON.stringify(studyTimerState)
        );

        return true;

    } catch (error) {

        console.error("Timer save error:", error);

        return false;

    }

}


// CHECK TODAY'S DATE

function resetDailyTimerStats() {

    if (studyTimerState.todayDate !== getStudyTimerDate()) {

        studyTimerState.todayDate = getStudyTimerDate();

        studyTimerState.todaySeconds = 0;

        studyTimerState.completedSessions = 0;

        saveStudyTimerState();

    }

}


// Add focus time to the correct local calendar date(s).
function addTimerStudyHistory(startTimestamp, seconds) {

    if (!studyTimerState.studyHistory) {
        studyTimerState.studyHistory = {};
    }

    let remaining = Math.max(0, Math.floor(seconds));
    let cursor = startTimestamp;

    while (remaining > 0) {

        const date = new Date(cursor);
        const dateKey = getStudyTimerDateForDate(date);
        const nextMidnight = new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate() + 1
        ).getTime();

        const secondsUntilMidnight = Math.max(
            1,
            Math.ceil((nextMidnight - cursor) / 1000)
        );

        const chunk = Math.min(remaining, secondsUntilMidnight);

        studyTimerState.studyHistory[dateKey] =
            (Number(studyTimerState.studyHistory[dateKey]) || 0) + chunk;

        remaining -= chunk;
        cursor += chunk * 1000;

    }

    // Keep one year of daily records to limit localStorage growth.
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 365);
    const cutoffKey = getStudyTimerDateForDate(cutoff);

    Object.keys(studyTimerState.studyHistory).forEach(key => {
        if (key < cutoffKey) delete studyTimerState.studyHistory[key];
    });

    studyTimerState.todaySeconds =
        Number(studyTimerState.studyHistory[getStudyTimerDate()]) || 0;

}


function getStudyTimerDateForDate(date) {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// CHECK FOCUS MODE

function isStudyFocusMode() {

    return [

        "pomodoro",
        "deepFocus",
        "custom",
        "stopwatch"

    ].includes(studyTimerState.mode);

}


// GET STOPWATCH SECONDS

function getStopwatchSeconds() {

    if (!studyTimerState.stopwatchStartedAt) {

        return studyTimerState.stopwatchElapsed;

    }

    return studyTimerState.stopwatchElapsed +

        Math.floor(
            (Date.now() - studyTimerState.stopwatchStartedAt) / 1000
        );

}


// FORMAT TIMER

function formatStudyTimerTime(seconds) {

    seconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const remainingSeconds = seconds % 60;

    if (hours > 0) {

        return (

            String(hours).padStart(2, "0") + ":" +

            String(minutes).padStart(2, "0") + ":" +

            String(remainingSeconds).padStart(2, "0")

        );

    }

    return (

        String(minutes).padStart(2, "0") + ":" +

        String(remainingSeconds).padStart(2, "0")

    );

}


// FORMAT STUDY HOURS

function formatStudyDuration(seconds) {

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    return `${hours}h ${minutes}m`;

}


// =====================================
// RENDER TIMER PAGE
// =====================================

function renderTimerPage() {

    const modes = [

        { id: "pomodoro", name: "Pomodoro", time: "25 Min" },

        { id: "shortBreak", name: "Short Break", time: "5 Min" },

        { id: "longBreak", name: "Long Break", time: "15 Min" },

        { id: "deepFocus", name: "Deep Focus", time: "50 Min" },

        { id: "stopwatch", name: "Stopwatch", time: "Open Ended" }

    ];


    const modeButtons = modes.map(mode => `

        <button

            class="timer-mode-btn ${
                studyTimerState.mode === mode.id ? "active" : ""
            }"

            type="button"

            data-timer-mode="${mode.id}"

        >

            ${mode.name}

            <br>

            <small>${mode.time}</small>

        </button>

    `).join("");


    return `

        <div class="timer-dashboard">


            <!-- SUMMARY -->

            <div class="timer-summary">


                <div class="stat-card">

                    <div class="stat-icon">◷</div>

                    <p>Today's Study Time</p>

                    <h2 id="todayStudyTime">
                        ${formatStudyDuration(studyTimerState.todaySeconds)}
                    </h2>

                </div>


                <div class="stat-card">

                    <div class="stat-icon">✓</div>

                    <p>Completed Sessions</p>

                    <h2 id="todaySessions">
                        ${studyTimerState.completedSessions}
                    </h2>

                </div>


                <div class="stat-card">

                    <div class="stat-icon">🔥</div>

                    <p>Current Mode</p>

                    <h2 id="timerModeLabel">
                        ${studyTimerState.mode === "stopwatch"
                            ? "Stopwatch"
                            : studyTimerState.mode}
                    </h2>

                </div>


            </div>


            <!-- MAIN TIMER WORKSPACE -->

            <div class="timer-workspace">


                <!-- TIMER MAIN PANEL -->

                <div class="timer-main-panel">


                    <div class="timer-main-heading">

                        <h2>Focus Session</h2>

                        <button
                            class="timer-fullscreen-btn"
                            id="timerFullscreenBtn"
                            type="button">

                            ⛶ Fullscreen

                        </button>

                    </div>


                    <!-- TIMER MODES -->

                    <div class="timer-mode-list">

                        ${modeButtons}

                    </div>


                    <!-- CIRCULAR TIMER -->

                    <div class="timer-ring" id="timerRing">

                        <div class="timer-ring-inner">

                            <small id="timerTypeLabel">
                                POMODORO
                            </small>

                            <div
                                class="timer-display"
                                id="timerDisplay">

                                25:00

                            </div>

                            <p
                                class="timer-status"
                                id="timerStatus">

                                ${escapeHTML(studyTimerState.statusMessage)}

                            </p>


                        </div>

                    </div>


                    <div
                        class="timer-progress-text"
                        id="timerProgressText">

                        Session Progress: 0%

                    </div>


                    <!-- TIMER BUTTONS -->

                    <div class="timer-controls">


                        <button

                            class="timer-action-btn timer-start-btn"

                            id="timerStart"

                            type="button">

                            ${studyTimerState.isRunning ? "Pause" : "Start"}

                        </button>


                        <button

                            class="timer-action-btn timer-reset-btn"

                            id="timerReset"

                            type="button">

                            ↻ Reset

                        </button>


                    </div>


                    <!-- CUSTOM TIMER -->

                    <div class="timer-custom-box">


                        <input

                            type="number"

                            id="customTimerMinutes"

                            min="1"

                            max="600"

                            placeholder="Minutes"

                            value="30"

                        >


                        <button

                            class="small-button"

                            id="timerApplyCustom"

                            type="button">

                            Set Custom Time

                        </button>


                        <small>
                            Custom timer: Enter 1 to 600 minutes.
                        </small>


                    </div>


                </div>



                <!-- SIDE PANEL -->

                <div class="timer-side-panel">


                    <div class="timer-info-card">

                        <h3>Today's Statistics</h3>


                        <div class="timer-stat-row">

                            <span>Total Study Time</span>

                            <strong id="todayStudyTimeSide">
                                ${formatStudyDuration(studyTimerState.todaySeconds)}
                            </strong>

                        </div>


                        <div class="timer-stat-row">

                            <span>Completed Sessions</span>

                            <strong id="todaySessionsSide">
                                ${studyTimerState.completedSessions}
                            </strong>

                        </div>


                        <div class="timer-stat-row">

                            <span>Active Timer</span>

                            <strong id="timerRunningStatus">
                                ${studyTimerState.isRunning ? "Running" : "Paused"}
                            </strong>

                        </div>

                    </div>


                    <div class="timer-info-card">

                        <h3>Timer Guide</h3>


                        <div class="item-list">


                            <div class="list-item">

                                <div class="item-info">

                                    <strong>Pomodoro</strong>

                                    <small>25 minutes focused study</small>

                                </div>

                                <span class="badge">25m</span>

                            </div>


                            <div class="list-item">

                                <div class="item-info">

                                    <strong>Short Break</strong>

                                    <small>Take a small break</small>

                                </div>

                                <span class="badge">5m</span>

                            </div>


                            <div class="list-item">

                                <div class="item-info">

                                    <strong>Long Break</strong>

                                    <small>Relax and recharge</small>

                                </div>

                                <span class="badge">15m</span>

                            </div>


                            <div class="list-item">

                                <div class="item-info">

                                    <strong>Deep Focus</strong>

                                    <small>Long study session</small>

                                </div>

                                <span class="badge">50m</span>

                            </div>


                        </div>

                    </div>


                    <div class="timer-tip">

                        <h4>💡 Study Tip</h4>

                        <p>
                            Keep your phone away, focus on one task
                            and take regular breaks. Small daily
                            improvements create big results.
                        </p>

                    </div>


                </div>


            </div>


        </div>

    `;

}


// =====================================
// UPDATE TIMER DISPLAY
// =====================================

function updateTimerDisplay() {

    const display = document.getElementById("timerDisplay");

    if (!display) return;


    const isStopwatch = studyTimerState.mode === "stopwatch";


    const currentSeconds = isStopwatch

        ? getStopwatchSeconds()

        : studyTimerState.remaining;


    display.textContent = formatStudyTimerTime(currentSeconds);


    // TIMER CIRCLE PROGRESS

    const ring = document.getElementById("timerRing");

    if (ring) {

        const progress = isStopwatch

            ? (currentSeconds % 3600) / 3600 * 100

            : studyTimerState.duration > 0

                ? (
                    (studyTimerState.duration - studyTimerState.remaining) /
                    studyTimerState.duration
                ) * 100

                : 0;


        ring.style.setProperty(
            "--timer-angle",
            `${progress * 3.6}deg`
        );

    }


    // STATUS TEXT

    const status = document.getElementById("timerStatus");

    if (status) {

        status.textContent = studyTimerState.isRunning

            ? isStopwatch
                ? "Stopwatch is running. Keep going!"
                : "Focus mode is running. Stay concentrated!"

            : studyTimerState.statusMessage;

    }


    // MODE LABEL

    const modeLabel = document.getElementById("timerModeLabel");

    if (modeLabel) {

        const labels = {

            pomodoro: "Pomodoro",

            shortBreak: "Short Break",

            longBreak: "Long Break",

            deepFocus: "Deep Focus",

            custom: "Custom",

            stopwatch: "Stopwatch"

        };

        modeLabel.textContent = labels[studyTimerState.mode];

    }


    const typeLabel = document.getElementById("timerTypeLabel");

    if (typeLabel) {

        typeLabel.textContent = studyTimerState.mode.toUpperCase();

    }


    // PROGRESS TEXT

    const progressText = document.getElementById("timerProgressText");

    if (progressText) {

        if (isStopwatch) {

            progressText.textContent =
                `Elapsed Time: ${formatStudyTimerTime(currentSeconds)}`;

        } else {

            const progress = studyTimerState.duration > 0

                ? Math.round(
                    (
                        (studyTimerState.duration - studyTimerState.remaining) /
                        studyTimerState.duration
                    ) * 100
                )

                : 0;

            progressText.textContent =
                `Session Progress: ${progress}%`;

        }

    }


    // START BUTTON

    const startButton = document.getElementById("timerStart");

    if (startButton) {

        startButton.textContent = studyTimerState.isRunning

            ? "Pause"

            : "Start";

    }


    // DAILY STATISTICS

    const todayTime = formatStudyDuration(
        studyTimerState.todaySeconds
    );

    const todayStudyTime = document.getElementById("todayStudyTime");

    const todayStudyTimeSide = document.getElementById("todayStudyTimeSide");

    const todaySessions = document.getElementById("todaySessions");

    const todaySessionsSide = document.getElementById("todaySessionsSide");

    const runningStatus = document.getElementById("timerRunningStatus");


    if (todayStudyTime) todayStudyTime.textContent = todayTime;

    if (todayStudyTimeSide) todayStudyTimeSide.textContent = todayTime;

    if (todaySessions) {
        todaySessions.textContent = studyTimerState.completedSessions;
    }

    if (todaySessionsSide) {
        todaySessionsSide.textContent = studyTimerState.completedSessions;
    }

    if (runningStatus) {

        runningStatus.textContent =
            studyTimerState.isRunning ? "Running" : "Paused";

    }


    // ACTIVE MODE BUTTON

    document.querySelectorAll("[data-timer-mode]").forEach(button => {

        button.classList.toggle(

            "active",

            button.dataset.timerMode === studyTimerState.mode

        );

    });

}


// =====================================
// TIMER TICKER
// =====================================

let lastCalendarChartRefreshMinute = -1;

function tickStudyTimer() {

    if (!studyTimerState.isRunning) return;


    resetDailyTimerStats();


    const now = Date.now();

    const lastTick = studyTimerState.lastTickAt || now;

    const elapsedSeconds = Math.max(

        0,

        Math.floor((now - lastTick) / 1000)

    );


    studyTimerState.lastTickAt = now;


    // STOPWATCH

    if (studyTimerState.mode === "stopwatch") {

        // stopwatchStartedAt remains fixed while running.
        // getStopwatchSeconds() derives elapsed time from that anchor;
        // mutating stopwatchElapsed on every tick would count time repeatedly.
        addTimerStudyHistory(lastTick, elapsedSeconds);

    }


    // COUNTDOWN

    else {

        const previousRemaining = studyTimerState.remaining;

        studyTimerState.remaining = Math.max(

            0,

            Math.ceil(
                (studyTimerState.endsAt - now) / 1000
            )

        );


        // Count only focus study time

        if (isStudyFocusMode()) {

            const studiedSeconds = Math.min(

                elapsedSeconds,

                previousRemaining

            );

            // addTimerStudyHistory is the single source of truth for daily totals.
            addTimerStudyHistory(lastTick, studiedSeconds);

        }


        // TIMER COMPLETED

        if (studyTimerState.remaining <= 0) {

            studyTimerState.remaining = 0;

            studyTimerState.isRunning = false;

            studyTimerState.endsAt = null;

            studyTimerState.lastTickAt = null;


            if (
                ["pomodoro", "deepFocus", "custom"].includes(
                    studyTimerState.mode
                )
            ) {

                studyTimerState.completedSessions++;

            }


            studyTimerState.statusMessage =
                "Session completed! Great work.";

            stopStudyTimerTicker();

        }

    }


    saveStudyTimerState();

    updateTimerDisplay();

    if (currentPage === "dashboard") {
        const todayStudyTime = document.getElementById("dashboardTodayStudyTime");
        if (todayStudyTime) {
            todayStudyTime.textContent = formatStudyDuration(studyTimerState.todaySeconds);
        }

        const currentMinute = Math.floor(now / 60000);
        const activityChart = document.getElementById("dashboardStudyActivity");
        if (activityChart && currentMinute !== lastDashboardChartRefreshMinute) {
            activityChart.innerHTML = renderDashboardStudyChart();
            lastDashboardChartRefreshMinute = currentMinute;
        }
    }

    if (currentPage === "calendar") {

        const chartContainer = document.getElementById(
            "calendarWeeklyChartContainer"
        );

        const currentMinute = Math.floor(now / 60000);

        if (
            chartContainer &&
            currentMinute !== lastCalendarChartRefreshMinute
        ) {

            chartContainer.innerHTML = renderCalendarWeeklyChart();

            lastCalendarChartRefreshMinute = currentMinute;

        }

    }

}


// =====================================
// START TIMER
// =====================================

function startStudyTimer() {

    if (studyTimerState.isRunning) return;


    const now = Date.now();


    if (studyTimerState.mode === "stopwatch") {

        studyTimerState.stopwatchStartedAt =

            now - studyTimerState.stopwatchElapsed * 1000;

    }


    else {

        if (studyTimerState.remaining <= 0) {

            studyTimerState.remaining =
                studyTimerState.duration;

        }

        studyTimerState.endsAt =

            now + studyTimerState.remaining * 1000;

    }


    studyTimerState.isRunning = true;

    studyTimerState.lastTickAt = now;

    studyTimerState.statusMessage = "Timer is running.";

    saveStudyTimerState();

    startStudyTimerTicker();

    updateTimerDisplay();

}


// =====================================
// PAUSE TIMER
// =====================================

function pauseStudyTimer() {

    tickStudyTimer();

    if (!studyTimerState.isRunning) return;


    const now = Date.now();


    if (studyTimerState.mode === "stopwatch") {

        studyTimerState.stopwatchElapsed =
            getStopwatchSeconds();

        studyTimerState.stopwatchStartedAt = null;

    }

    else {

        studyTimerState.remaining = Math.max(

            0,

            Math.ceil(
                (studyTimerState.endsAt - now) / 1000
            )

        );

        studyTimerState.endsAt = null;

    }


    studyTimerState.isRunning = false;

    studyTimerState.lastTickAt = null;

    studyTimerState.statusMessage = "Timer paused.";

    stopStudyTimerTicker();

    saveStudyTimerState();

    updateTimerDisplay();

}


// =====================================
// RESET TIMER
// =====================================

function resetStudyTimer() {

    stopStudyTimerTicker();


    studyTimerState.isRunning = false;

    studyTimerState.remaining = studyTimerState.duration;

    studyTimerState.endsAt = null;

    studyTimerState.stopwatchElapsed = 0;

    studyTimerState.stopwatchStartedAt = null;

    studyTimerState.lastTickAt = null;

    studyTimerState.statusMessage =
        "Timer reset. Ready to focus?";


    saveStudyTimerState();

    updateTimerDisplay();

}


// =====================================
// TIMER MODES
// =====================================

function selectStudyTimerMode(mode) {

    const modeDurations = {

        pomodoro: 25 * 60,

        shortBreak: 5 * 60,

        longBreak: 15 * 60,

        deepFocus: 50 * 60

    };


    if (

        !Object.hasOwn(modeDurations, mode) &&

        mode !== "stopwatch"

    ) {

        return;

    }


    stopStudyTimerTicker();


    studyTimerState.mode = mode;

    studyTimerState.isRunning = false;

    studyTimerState.duration = modeDurations[mode] || 0;

    studyTimerState.remaining = studyTimerState.duration;

    studyTimerState.endsAt = null;

    studyTimerState.stopwatchElapsed = 0;

    studyTimerState.stopwatchStartedAt = null;

    studyTimerState.lastTickAt = null;


    studyTimerState.statusMessage =

        mode === "stopwatch"

            ? "Stopwatch ready. Start whenever you like."

            : "Ready to begin your session?";


    saveStudyTimerState();

    updateTimerDisplay();

}


// =====================================
// CUSTOM TIMER
// =====================================

function applyCustomStudyTimer() {

    const input = document.getElementById(
        "customTimerMinutes"
    );

    if (!input) return;


    const minutes = Number(input.value);


    if (

        !Number.isInteger(minutes) ||

        minutes < 1 ||

        minutes > 600

    ) {

        alert("1 se 600 minutes ke beech time enter karo.");

        return;

    }


    stopStudyTimerTicker();


    studyTimerState.mode = "custom";

    studyTimerState.duration = minutes * 60;

    studyTimerState.remaining = minutes * 60;

    studyTimerState.isRunning = false;

    studyTimerState.endsAt = null;

    studyTimerState.stopwatchElapsed = 0;

    studyTimerState.stopwatchStartedAt = null;

    studyTimerState.lastTickAt = null;

    studyTimerState.statusMessage =
        `Custom timer set for ${minutes} minutes.`;


    saveStudyTimerState();

    updateTimerDisplay();

}


// =====================================
// TIMER INTERVAL
// =====================================

function startStudyTimerTicker() {

    if (studyTimerInterval !== null) return;


    tickStudyTimer();


    if (studyTimerState.isRunning) {

        studyTimerInterval = setInterval(

            tickStudyTimer,

            1000

        );

    }

}


function stopStudyTimerTicker() {

    if (studyTimerInterval !== null) {

        clearInterval(studyTimerInterval);

        studyTimerInterval = null;

    }

}


// =====================================
// TIMER BUTTON EVENTS
// =====================================

function attachTimerEvents() {

    const startButton = document.getElementById("timerStart");

    const resetButton = document.getElementById("timerReset");

    const customButton = document.getElementById("timerApplyCustom");

    const fullscreenButton = document.getElementById(
    "timerFullscreenBtn"
    );


    // START / PAUSE

    if (startButton) {

        startButton.onclick = () => {

            if (studyTimerState.isRunning) {

                pauseStudyTimer();

            }

            else {

                startStudyTimer();

            }

        };

    }


    // RESET

    if (resetButton) {

        resetButton.onclick = resetStudyTimer;

    }


    // CUSTOM TIME

    if (customButton) {

        customButton.onclick = applyCustomStudyTimer;
        // FULLSCREEN BUTTON

        if (fullscreenButton) {

            fullscreenButton.onclick = toggleTimerFullscreen;

        }

    }


    // MODE BUTTONS

    document.querySelectorAll("[data-timer-mode]").forEach(button => {

        button.onclick = () => {

            selectStudyTimerMode(button.dataset.timerMode);

        };

    });


    updateTimerDisplay();

}

// =====================================
// STUDY TIMER FULLSCREEN SYSTEM
// =====================================


// FULLSCREEN BUTTON TEXT UPDATE

function updateTimerFullscreenButton() {

    const dashboard = document.querySelector(
        "#pageContent .timer-dashboard"
    );

    const button = document.getElementById(
        "timerFullscreenBtn"
    );

    if (!dashboard || !button) return;

    const isFullscreen =
        document.fullscreenElement === dashboard ||
        dashboard.classList.contains("timer-expanded");

    button.textContent = isFullscreen
        ? "⛶ Exit Fullscreen"
        : "⛶ Fullscreen";

}


// ENTER / EXIT FULLSCREEN

async function toggleTimerFullscreen() {

    const dashboard = document.querySelector(
        "#pageContent .timer-dashboard"
    );

    if (!dashboard) return;

    const isNativeFullscreen =
        document.fullscreenElement === dashboard;

    const isExpanded =
        dashboard.classList.contains("timer-expanded");

    try {

        // EXIT FULLSCREEN

        if (isNativeFullscreen) {

            await document.exitFullscreen();

        }

        else if (isExpanded) {

            dashboard.classList.remove("timer-expanded");

        }

        // ENTER FULLSCREEN

        else {

            await dashboard.requestFullscreen();

        }

    }

    catch (error) {

        console.warn("Native fullscreen unavailable:", error);

        dashboard.classList.toggle("timer-expanded");

    }

    updateTimerFullscreenButton();

}


// HANDLE ESC KEY

document.addEventListener(
    "fullscreenchange",
    updateTimerFullscreenButton
);
// =====================================
// RESTORE TIMER AFTER REFRESH
// =====================================

if (studyTimerState.isRunning) {

    startStudyTimerTicker();

}
// =====================================
// REVISION SYSTEM
// =====================================

pageContent.addEventListener("click", (event) => {
  const revisionButton = event.target.closest("[data-revision-toggle]");

  if (!revisionButton) return;

  const isDone = revisionButton.dataset.done === "true";

  revisionButton.dataset.done = String(!isDone);

  revisionButton.textContent = isDone ? "Mark Revised" : "Revised ✓";
});

// =====================================
// QUIZ SYSTEM
// =====================================

pageContent.addEventListener("click", (event) => {
  const option = event.target.closest("[data-answer]");

  if (!option) return;

  const feedback = document.getElementById("quizFeedback");

  const options = document.querySelectorAll(".quiz-option");

  if (!feedback) return;

  options.forEach((button) => {
    button.disabled = true;
  });

  if (option.dataset.answer === "correct") {
    feedback.textContent = "Correct Answer! Excellent work.";
  } else {
    feedback.textContent = "Incorrect! Correct answer is B. let";
  }
});

// =====================================
// LOGO FALLBACK
// =====================================

const logoImage = document.querySelector(".logo img");

if (logoImage) {
  logoImage.addEventListener("error", () => {
    logoImage.hidden = true;
    const brandText = document.querySelector(".brand-text");
    if (brandText) brandText.hidden = false;
  });
}

// =====================================
// SYLLABUS MODAL SYSTEM
// =====================================

// Open modal

function showSyllabusModal(
  title,
  formType,
  subjectId = "",
  topicId = "",
  values = {},
) {
  const modalRoot = document.getElementById("syllabusModalRoot");

  if (!modalRoot) return;

  let formFields = "";

  // Subject form

  if (formType === "subject") {
    formFields = `

            <div class="form-group">

                <label>Subject Name</label>

                <input
                    type="text"
                    name="name"
                    placeholder="Enter subject name"
                    value="${escapeHTML(values.name || "")}"
                    maxlength="80"
                    required
                >

            </div>


            <div class="form-group">

                <label>Subject Description</label>

                <textarea
                    name="description"
                    placeholder="Enter subject description"
                    maxlength="250"
                >${escapeHTML(values.description || "")}</textarea>

            </div>

        `;
  }

  // Topic form
  else if (formType === "topic") {
    formFields = `

            <div class="form-group">

                <label>Topic Name</label>

                <input
                    type="text"
                    name="name"
                    placeholder="Enter topic name"
                    value="${escapeHTML(values.name || "")}"
                    maxlength="120"
                    required
                >

            </div>

        `;
  }

  // Subtopic form
  else if (formType === "subtopic") {
    formFields = `

            <div class="form-group">

                <label>Subtopic Name</label>

                <input
                    type="text"
                    name="name"
                    placeholder="Enter subtopic name"
                    value="${escapeHTML(values.name || "")}"
                    maxlength="120"
                    required
                >

            </div>

        `;
  }

  // Create modal HTML

  modalRoot.innerHTML = `

        <div class="modal-overlay">

            <div class="syllabus-modal" role="dialog" aria-modal="true">

                <div class="modal-header">

                    <h3>${escapeHTML(title)}</h3>

                    <button
                        type="button"
                        class="modal-close"
                        data-action="close-modal">
                        ×
                    </button>

                </div>


                <form
                    class="syllabus-form"
                    data-syllabus-form="${formType}"
                    data-subject-id="${subjectId}"
                    data-topic-id="${topicId}"
                >

                    ${formFields}


                    <div class="modal-footer">

                        <button
                            type="button"
                            class="secondary-btn"
                            data-action="close-modal">
                            Cancel
                        </button>


                        <button
                            type="submit"
                            class="primary-btn">
                            Save
                        </button>

                    </div>

                </form>

            </div>

        </div>

    `;

  // Focus on input

  const firstInput = modalRoot.querySelector("input");

  if (firstInput) {
    firstInput.focus();
  }
}

// =====================================
// OPEN SUBJECT MODAL
// =====================================

function openSubjectModal(subjectId = null) {
  const subject = subjectId ? getSyllabusSubject(subjectId) : null;

  if (subjectId && !subject) return;

  showSyllabusModal(
    subject ? "Edit Syllabus" : "Add New Syllabus",

    "subject",

    subjectId || "",

    "",

    subject || {},
  );
}

// =====================================
// OPEN TOPIC MODAL
// =====================================

function openTopicModal(subjectId, topicId = null) {
  const subject = getSyllabusSubject(subjectId);

  if (!subject) return;

  const topic = topicId ? getSyllabusTopic(subjectId, topicId) : null;

  if (topicId && !topic) return;

  showSyllabusModal(
    topic ? "Edit Topic" : "Add New Topic",

    "topic",

    subjectId,

    topicId || "",

    topic || {},
  );
}

// =====================================
// OPEN SUBTOPIC MODAL
// =====================================

function openSubtopicModal(subjectId, topicId, subtopicId = null) {
  const topic = getSyllabusTopic(subjectId, topicId);

  if (!topic) return;

  const subtopic = subtopicId
    ? (topic.subtopics || []).find((item) => item.id === subtopicId)
    : null;

  if (subtopicId && !subtopic) return;

  showSyllabusModal(
    subtopic ? "Edit Subtopic" : "Add New Subtopic",

    "subtopic",

    subjectId,

    topicId,

    subtopic || {},
  );

  const form = document.querySelector(
    "#syllabusModalRoot form[data-syllabus-form='subtopic']",
  );

  if (form) {
    form.dataset.subtopicId = subtopicId || "";
  }
}

// =====================================
// CLOSE MODAL
// =====================================

function closeSyllabusModal() {
  const modalRoot = document.getElementById("syllabusModalRoot");

  if (modalRoot) {
    modalRoot.innerHTML = "";
  }
}

// =====================================
// SYLLABUS BUTTON CLICK EVENTS
// =====================================

pageContent.addEventListener("click", (event) => {
  if (currentPage !== "syllabus") return;

  // Close modal when clicking outside

  if (event.target.classList.contains("modal-overlay")) {
    closeSyllabusModal();

    return;
  }

  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;

  const subjectId = button.dataset.subjectId;

  const topicId = button.dataset.topicId;

  const subtopicId = button.dataset.subtopicId;

  // ADD SUBJECT

  if (action === "add-subject") {
    openSubjectModal();
  }

  // EDIT SUBJECT
  else if (action === "edit-subject") {
    openSubjectModal(subjectId);
  }

  // DELETE SUBJECT
  else if (action === "delete-subject") {
    const subject = getSyllabusSubject(subjectId);

    if (!subject) return;

    const confirmed = confirm(
      `Kya tum "${subject.name}" syllabus delete karna chahte ho? Iske saare topics aur subtopics bhi delete ho jayenge.`,
    );

    if (!confirmed) return;

    syllabusData = syllabusData.filter((item) => item.id !== subjectId);

    if (saveSyllabusData()) {
      renderPage("syllabus");
    }
  }

  // ADD TOPIC
  else if (action === "add-topic") {
    openTopicModal(subjectId);
  }

  // EDIT TOPIC
  else if (action === "edit-topic") {
    openTopicModal(subjectId, topicId);
  }

  // DELETE TOPIC
  else if (action === "delete-topic") {
    const subject = getSyllabusSubject(subjectId);

    const topic = getSyllabusTopic(subjectId, topicId);

    if (!subject || !topic) return;

    const confirmed = confirm(
      `Kya tum "${topic.name}" topic delete karna chahte ho?`,
    );

    if (!confirmed) return;

    subject.topics = subject.topics.filter((item) => item.id !== topicId);

    if (saveSyllabusData()) {
      renderPage("syllabus");
    }
  }

  // ADD SUBTOPIC
  else if (action === "add-subtopic") {
    openSubtopicModal(subjectId, topicId);
  }

  // EDIT SUBTOPIC
  else if (action === "edit-subtopic") {
    openSubtopicModal(subjectId, topicId, subtopicId);
  }

  // DELETE SUBTOPIC
  else if (action === "delete-subtopic") {
    const topic = getSyllabusTopic(subjectId, topicId);

    if (!topic) return;

    const subtopic = (topic.subtopics || []).find(
      (item) => item.id === subtopicId,
    );

    if (!subtopic) return;

    const confirmed = confirm(
      `Kya tum "${subtopic.name}" subtopic delete karna chahte ho?`,
    );

    if (!confirmed) return;

    topic.subtopics = topic.subtopics.filter((item) => item.id !== subtopicId);

    if (saveSyllabusData()) {
      renderPage("syllabus");
    }
  }

  // CLOSE MODAL
  else if (action === "close-modal") {
    closeSyllabusModal();
  }
});

// =====================================
// SAVE SUBJECT / TOPIC / SUBTOPIC
// =====================================

pageContent.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-syllabus-form]");

  if (!form || currentPage !== "syllabus") return;

  event.preventDefault();

  const formType = form.dataset.syllabusForm;

  const subjectId = form.dataset.subjectId;

  const topicId = form.dataset.topicId;

  const formData = new FormData(form);

  const name = String(formData.get("name") || "").trim();

  const description = String(formData.get("description") || "").trim();

  if (!name) {
    alert("Name field khali nahi ho sakta.");

    return;
  }

  // SAVE SUBJECT

  if (formType === "subject") {
    if (subjectId) {
      // Update existing subject

      const subject = getSyllabusSubject(subjectId);

      if (!subject) return;

      subject.name = name;

      subject.description = description;
    } else {
      // Create new subject

      syllabusData.push({
        id: createSyllabusId("subject"),

        name: name,

        description: description,

        topics: [],
      });
    }
  }

  // SAVE TOPIC
  else if (formType === "topic") {
    const subject = getSyllabusSubject(subjectId);

    if (!subject) return;

    subject.topics = subject.topics || [];

    const existingTopic = topicId ? getSyllabusTopic(subjectId, topicId) : null;

    if (topicId && !existingTopic) return;

    if (existingTopic) {
      // Update existing topic

      existingTopic.name = name;
    } else {
      // Add new topic

      subject.topics.push({
        id: createSyllabusId("topic"),

        name: name,

        completed: false,

        subtopics: [],
      });
    }
  }

  // SAVE SUBTOPIC
  else if (formType === "subtopic") {
    const topic = getSyllabusTopic(subjectId, topicId);

    if (!topic) return;

    topic.subtopics = topic.subtopics || [];

    const existingSubtopic = form.dataset.subtopicId
      ? topic.subtopics.find((item) => item.id === form.dataset.subtopicId)
      : null;

    if (form.dataset.subtopicId && !existingSubtopic) return;

    if (existingSubtopic) {
      // Update existing subtopic

      existingSubtopic.name = name;
    } else {
      // Add new subtopic

      topic.subtopics.push({
        id: createSyllabusId("subtopic"),

        name: name,

        completed: false,
      });
    }
  }

  // SAVE IN LOCAL STORAGE

  if (saveSyllabusData()) {
    closeSyllabusModal();

    renderPage("syllabus");
  }
});

// =====================================
// TOPIC COMPLETION SYSTEM
// =====================================

pageContent.addEventListener("change", (event) => {
  if (currentPage !== "syllabus") return;

  const checkbox = event.target;

  const action = checkbox.dataset.action;

  // Mark topic completed

  if (action === "toggle-topic") {
    const subject = getSyllabusSubject(checkbox.dataset.subjectId);

    const topic = getSyllabusTopic(
      checkbox.dataset.subjectId,
      checkbox.dataset.topicId,
    );

    if (!subject || !topic) return;

    topic.completed = checkbox.checked;
  }

  // Mark subtopic completed
  else if (action === "toggle-subtopic") {
    const topic = getSyllabusTopic(
      checkbox.dataset.subjectId,
      checkbox.dataset.topicId,
    );

    if (!topic) return;

    const subtopic = (topic.subtopics || []).find(
      (item) => item.id === checkbox.dataset.subtopicId,
    );

    if (!subtopic) return;

    subtopic.completed = checkbox.checked;
  } else {
    return;
  }

  // Save and refresh progress

  if (saveSyllabusData()) {
    renderPage("syllabus");
  }
});

// =====================================
// NOTES MODAL SYSTEM
// =====================================

function showNotesModal(noteId = null) {
  const root = document.getElementById("notesModalRoot");

  if (!root) return;

  const note = noteId ? getNoteById(noteId) : null;

  if (noteId && !note) return;

  root.innerHTML = `

        <div class="modal-overlay">

            <div class="notes-modal" role="dialog" aria-modal="true">

                <div class="modal-header">

                    <h3>${note ? "Edit Notes" : "Add New Notes"}</h3>

                    <button
                        type="button"
                        class="modal-close"
                        data-note-action="close">
                        ×
                    </button>

                </div>


                <form
                    class="syllabus-form"
                    id="notesForm"
                    data-notes-form
                    data-note-id="${note ? note.id : ""}">


                    <div class="form-group">

                        <label>Note Title</label>

                        <input
                            type="text"
                            name="title"
                            placeholder="Enter note title"
                            value="${escapeHTML(note?.title || "")}"
                            maxlength="100"
                            required>

                    </div>


                    <div class="form-group">

                        <label>Note Description / Content</label>

                        <textarea
                            name="content"
                            placeholder="Write your study notes here..."
                            maxlength="50000"
                        >${escapeHTML(note?.content || "")}</textarea>

                    </div>


                    <div class="form-group">

                        <label>Upload PDF (Optional)</label>

                        <div class="file-upload-area">

                            <strong>📄 Choose your PDF file</strong>

                            <input
                                type="file"
                                name="pdf"
                                id="notePdfInput"
                                accept=".pdf,application/pdf">

                            <small>
                                PDF format only. Maximum 50 MB per file.
                            </small>

                            <span class="file-info" id="selectedPdfName">
                                ${
                                  note?.pdfName
                                    ? "Existing PDF: " +
                                      escapeHTML(note.pdfName)
                                    : "No PDF selected"
                                }
                            </span>

                        </div>

                    </div>


                    ${
                      note?.pdfBlob
                        ? `

                        <label class="remove-pdf-row">

                            <input
                                type="checkbox"
                                name="removePdf">

                            Remove existing PDF attachment

                        </label>

                    `
                        : ""
                    }


                    <div class="modal-footer">

                        <button
                            type="button"
                            class="secondary-btn"
                            data-note-action="close">
                            Cancel
                        </button>

                        <button
                            type="submit"
                            class="primary-btn">
                            ${note ? "Update Notes" : "Save Notes"}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    `;

  const input = document.getElementById("notePdfInput");

  input.addEventListener("change", () => {
    const file = input.files[0];

    document.getElementById("selectedPdfName").textContent = file
      ? file.name
      : note?.pdfName || "No PDF selected";
  });

  const titleInput = root.querySelector('input[name="title"]');

  titleInput.focus();
}

// =====================================
// CLOSE NOTES MODAL
// =====================================

function closeNotesModal() {
  const root = document.getElementById("notesModalRoot");

  if (root) {
    root.innerHTML = "";
  }
}

// =====================================
// VIEW NOTE DETAILS
// =====================================

function openNoteDetails(noteId) {
  const note = getNoteById(noteId);

  if (!note) return;

  const root = document.getElementById("notesModalRoot");

  if (!root) return;

  root.innerHTML = `

        <div class="modal-overlay">

            <div class="note-detail-modal" role="dialog" aria-modal="true">

                <div class="modal-header">

                    <h3>${escapeHTML(note.title)}</h3>

                    <button
                        class="modal-close"
                        type="button"
                        data-note-action="close">
                        ×
                    </button>

                </div>


                <div class="note-detail-content">${escapeHTML(
                  note.content || "No text content available.",
                )}</div>


                ${
                  note.pdfBlob
                    ? `

                    <div class="panel">

                        <p class="file-info">
                            📄 ${escapeHTML(note.pdfName)}
                        </p>

                        <button
                            class="primary-btn"
                            type="button"
                            style="margin-top:12px"
                            data-note-action="open-pdf"
                            data-note-id="${note.id}">
                            Open PDF
                        </button>

                    </div>

                `
                    : ""
                }

                <div class="modal-footer">

                    <button
                        class="secondary-btn"
                        type="button"
                        data-note-action="close">
                        Close
                    </button>

                </div>

            </div>

        </div>

    `;
}

// =====================================
// NOTES BUTTON EVENTS
// =====================================

pageContent.addEventListener("click", async (event) => {
  if (currentPage !== "notes") return;

  // Close modal from outside click

  if (event.target.classList.contains("modal-overlay")) {
    closeNotesModal();

    return;
  }

  const button = event.target.closest("[data-note-action]");

  if (!button) return;

  const action = button.dataset.noteAction;

  const noteId = button.dataset.noteId;

  // ADD NOTES

  if (action === "add") {
    showNotesModal();
  }

  // EDIT NOTES
  else if (action === "edit") {
    showNotesModal(noteId);
  }

  // VIEW NOTES
  else if (action === "view") {
    openNoteDetails(noteId);
  }

  // DELETE NOTES
  else if (action === "delete") {
    const note = getNoteById(noteId);

    if (!note) return;

    const confirmed = confirm(
      `Kya tum "${note.title}" note delete karna chahte ho? PDF bhi delete ho jayegi.`,
    );

    if (!confirmed) return;

    try {
      await deleteNoteFromDB(noteId);

      notesData = await getAllNotesFromDB();

      renderPage("notes");
    } catch (error) {
      console.error(error);

      alert("Note delete nahi ho paya.");
    }
  }

  // OPEN PDF
  else if (action === "open-pdf") {
    await openNotesPDF(noteId);
  }

  // CLOSE MODAL
  else if (action === "close") {
    closeNotesModal();
  }
});

// =====================================
// SAVE NOTES FORM
// =====================================

pageContent.addEventListener("submit", async (event) => {
  const form = event.target.closest("[data-notes-form]");

  if (!form || currentPage !== "notes") return;

  event.preventDefault();

  const noteId = form.dataset.noteId;

  const existingNote = noteId ? getNoteById(noteId) : null;

  if (noteId && !existingNote) {
    alert("Ye note nahi mila. Notes list refresh karo.");

    return;
  }

  const formData = new FormData(form);

  const title = String(formData.get("title") || "").trim();

  const content = String(formData.get("content") || "").trim();

  const fileInput = form.querySelector('input[name="pdf"]');

  const file = fileInput.files[0] || null;

  const removePdf = formData.get("removePdf") === "on";

  if (!title) {
    alert("Note ka title zaroori hai.");

    return;
  }

  // Check file type

  if (file) {
    const validPDF =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!validPDF) {
      alert("Sirf PDF file upload kar sakte ho.");

      return;
    }

    // Maximum 50 MB

    if (file.size > 50 * 1024 * 1024) {
      alert("PDF file 50 MB se chhoti honi chahiye.");

      return;
    }
  }

  const previousPDF = existingNote?.pdfBlob || null;

  let pdfBlob = previousPDF;

  let pdfName = existingNote?.pdfName || "";

  // Remove old PDF

  if (removePdf && !file) {
    pdfBlob = null;

    pdfName = "";
  }

  // Add new PDF

  if (file) {
    pdfBlob = file;

    pdfName = file.name;
  }

  if (!content && !pdfBlob) {
    alert("Note content likho ya PDF upload karo.");

    return;
  }

  // Create note object

  const note = {
    id: existingNote ? existingNote.id : createSyllabusId("note"),

    title: title,

    content: content,

    pdfBlob: pdfBlob,

    pdfName: pdfName,

    createdAt: existingNote ? existingNote.createdAt : new Date().toISOString(),

    updatedAt: new Date().toISOString(),
  };

  try {
    await saveNoteToDB(note);

    notesData = await getAllNotesFromDB();

    closeNotesModal();

    renderPage("notes");
  } catch (error) {
    console.error("Notes save error:", error);

    alert("Note save nahi ho paya. Browser storage full ho sakta hai.");
  }
});

// =====================================
// STUDYHUB PDF VIEWER
// =====================================

let activePDFDocument = null;

let activePDFNoteId = null;

let activePDFPage = 1;

let activePDFZoom = 1;

let activePDFMode = "scroll";

let activePDFRenderToken = 0;

let activePDFRenderTask = null;

// =====================================
// OPEN PDF
// =====================================

async function openNotesPDF(noteId) {
  const note = getNoteById(noteId);

  if (!note || !note.pdfBlob) {
    alert("PDF file nahi mili.");

    return;
  }

  if (!window.pdfjsLib) {
    alert(
      "PDF.js load nahi hua. Internet connection check karke page refresh karo.",
    );

    return;
  }

  closeNotesModal();

  const root = document.getElementById("pdfViewerRoot");

  if (!root) return;

  activePDFNoteId = noteId;

  activePDFPage = 1;

  activePDFMode = "slide";
  activePDFZoom = 1;

  root.innerHTML = `

        <div class="pdf-viewer-overlay">

            <div class="pdf-viewer-shell">


                <div class="pdf-toolbar">


                    <div class="pdf-toolbar-title"
                         title="${escapeHTML(note.pdfName)}">

                        📄 ${escapeHTML(note.pdfName)}

                    </div>


                    <div class="pdf-toolbar-group">

                        <button
                            class="pdf-mode-btn active"
                            type="button"
                            data-pdf-action="mode"
                            data-mode="scroll">

                            ↕ Scroll

                        </button>


                        <button
                            class="pdf-mode-btn"
                            type="button"
                            data-pdf-action="mode"
                            data-mode="slide">

                            ⇄ Slide

                        </button>

                    </div>


                    <div
                        class="pdf-toolbar-group"
                        id="pdfSlideControls"
                        style="display:flex">

                        <button
                            class="pdf-control-btn"
                            type="button"
                            data-pdf-action="previous">
                            ❮
                        </button>

                        <span
                            class="pdf-page-counter"
                            id="pdfPageCounter">
                            Page 1 / 1
                        </span>

                        <button
                            class="pdf-control-btn"
                            type="button"
                            data-pdf-action="next">
                            ❯
                        </button>

                    </div>


                    <!-- ZOOM CONTROLS -->

                <div class="pdf-toolbar-group" id="pdfZoomControls">

                    <button
                        class="pdf-control-btn"
                        type="button"
                        data-pdf-action="zoom-out">
                        −
                    </button>

                    <span id="pdfZoomLevel">100%</span>

                    <button
                        class="pdf-control-btn"
                        type="button"
                        data-pdf-action="zoom-in">
                        +
                    </button>

                    <button
                        class="pdf-control-btn"
                        type="button"
                        data-pdf-action="zoom-fit">
                        Fit Page
                    </button>

                </div>


                    <button
                        class="pdf-control-btn"
                        type="button"
                        data-pdf-action="fullscreen">

                        ⛶ Fullscreen

                    </button>

                    <button
                        class="pdf-control-btn"
                        type="button"
                        data-pdf-action="close">

                        ✕

                    </button>

                </div>


                <div
                    class="pdf-viewer-scroll-area"
                    id="pdfViewerArea">

                    <div class="pdf-loading">
                        Loading your PDF...
                    </div>

                </div>

            </div>

        </div>

    `;

  try {
    // Set PDF worker

    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    // Convert PDF blob into binary data

    const fileBuffer = await note.pdfBlob.arrayBuffer();

    // Load document

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(fileBuffer),
    });

    activePDFDocument = await loadingTask.promise;

    // Show PDF in scroll mode

    activePDFPage = 1;

    await renderPDFMode("slide");
  } catch (error) {
    console.error("PDF loading error:", error);

    root.innerHTML = `

            <div class="pdf-viewer-overlay">

                <div class="pdf-viewer-shell">

                    <div class="pdf-toolbar">

                        <strong>PDF Viewer Error</strong>

                        <button
                            class="pdf-control-btn"
                            data-pdf-action="close">
                            Close
                        </button>

                    </div>

                    <div class="pdf-error">
                        PDF open nahi ho payi.
                        File damaged, password protected ya unsupported ho sakti hai.
                    </div>

                </div>

            </div>

        `;
  }
}

// =====================================
// RENDER PDF PAGE ON CANVAS
// =====================================

// =====================================
// RENDER PDF PAGE ON CANVAS
// =====================================

async function renderSinglePDFPage(
    documentRef,
    pageNumber,
    canvas,
    maxWidth,
    maxHeight = Infinity,
    zoomFactor = 1
) {

    const page = await documentRef.getPage(pageNumber);

    const originalViewport = page.getViewport({
        scale: 1
    });

    const availableWidth = Math.max(150, maxWidth);

    const widthScale =
        availableWidth / originalViewport.width;

    const heightScale = Number.isFinite(maxHeight)
        ? Math.max(150, maxHeight) / originalViewport.height
        : Infinity;

    // Fit complete page inside screen

    const fitScale = Math.min(
        widthScale,
        heightScale,
        1.5
    );

    // Apply zoom

    const scale = fitScale * zoomFactor;

    const viewport = page.getViewport({
        scale: scale
    });

    const outputScale = Math.min(
        window.devicePixelRatio || 1,
        2
    );

    const context = canvas.getContext("2d");

    canvas.width = Math.floor(
        viewport.width * outputScale
    );

    canvas.height = Math.floor(
        viewport.height * outputScale
    );

    canvas.style.width = `${viewport.width}px`;

    canvas.style.height = `${viewport.height}px`;

    const transform = outputScale !== 1
        ? [
            outputScale, 0,
            0, outputScale,
            0, 0
        ]
        : null;

    const renderTask = page.render({

        canvasContext: context,
        viewport: viewport,
        transform: transform

    });

    activePDFRenderTask = renderTask;

    await renderTask.promise;

    if (activePDFRenderTask === renderTask) {

        activePDFRenderTask = null;

    }

}
// =====================================
// SWITCH PDF MODES
// =====================================

async function renderPDFMode(mode) {
  if (!activePDFDocument) return;

  if (!["scroll", "slide"].includes(mode)) return;

  activePDFMode = mode;

  activePDFRenderToken++;

  const renderToken = activePDFRenderToken;

  // Cancel previous rendering if necessary

  if (activePDFRenderTask) {
    activePDFRenderTask.cancel();

    activePDFRenderTask = null;
  }

  const area = document.getElementById("pdfViewerArea");

  if (!area) return;

  // Update selected mode button

  document.querySelectorAll(".pdf-mode-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  const slideControls = document.getElementById("pdfSlideControls");

  const zoomControls = document.getElementById("pdfZoomControls");

if (zoomControls) {
    zoomControls.style.display = "flex";
}

area.classList.toggle(
    "pdf-slide-mode",
    mode === "slide"
);

  // =================================
  // MODE 1: SCROLL
  // =================================

  if (mode === "scroll") {
    slideControls.style.display = "none";

    area.innerHTML = `

            <div class="pdf-scroll-pages" id="pdfScrollPages">

                <div class="pdf-loading">
                    Preparing PDF pages...
                </div>

            </div>

        `;

    const pageContainer = document.getElementById("pdfScrollPages");

    pageContainer.innerHTML = "";

    const maxWidth = area.clientWidth - 40;

    // Render each page vertically

    for (
      let pageNumber = 1;
      pageNumber <= activePDFDocument.numPages;
      pageNumber++
    ) {
      if (renderToken !== activePDFRenderToken) return;

      const wrapper = document.createElement("div");

      wrapper.className = "pdf-page-wrapper";

      const canvas = document.createElement("canvas");

      canvas.setAttribute("aria-label", `PDF page ${pageNumber}`);

      wrapper.appendChild(canvas);

      pageContainer.appendChild(wrapper);

      try {
        await renderSinglePDFPage(
        activePDFDocument,
        pageNumber,
        canvas,
        maxWidth,
        Infinity,
        activePDFZoom
        );
      } catch (error) {
        if (error.name === "RenderingCancelledException") {
          return;
        }

        throw error;
      }
    }
  }

  // =================================
  // MODE 2: SLIDE
  // =================================
  else {
    slideControls.style.display = "flex";

    area.innerHTML = `

            <div class="pdf-stage" id="pdfStage">

                <button
                    class="pdf-control-btn"
                    type="button"
                    data-pdf-action="previous">

                    ❮

                </button>


                <canvas id="pdfSlideCanvas"></canvas>


                <button
                    class="pdf-control-btn"
                    type="button"
                    data-pdf-action="next">

                    ❯

                </button>

            </div>

        `;

    updatePDFPageCounter();

    await renderPDFSlidePage(renderToken);

    // Mobile swipe events

    const stage = document.getElementById("pdfStage");

    if (stage) {
      let touchStartX = 0;

      let touchStartY = 0;

      stage.addEventListener(
        "touchstart",
        (event) => {
          touchStartX = event.changedTouches[0].clientX;

          touchStartY = event.changedTouches[0].clientY;
        },
        { passive: true },
      );

      stage.addEventListener(
        "touchend",
        (event) => {
          const touchEndX = event.changedTouches[0].clientX;

          const touchEndY = event.changedTouches[0].clientY;

          const differenceX = touchStartX - touchEndX;

          const differenceY = touchStartY - touchEndY;

          if (
            Math.abs(differenceX) > 50 &&
            Math.abs(differenceX) > Math.abs(differenceY)
          ) {
            if (differenceX > 0) {
              changePDFPage(1);
            } else {
              changePDFPage(-1);
            }
          }
        },
        { passive: true },
      );
    }
  }
}

// =====================================
// RENDER ONE SLIDE PAGE
// =====================================

// =====================================
// RENDER ONE SLIDE PAGE
// =====================================

async function renderPDFSlidePage(renderToken) {

    if (!activePDFDocument) return;

    const canvas = document.getElementById("pdfSlideCanvas");

    const area = document.getElementById("pdfViewerArea");

    if (!canvas || !area) return;

    updatePDFPageCounter();

    const maxWidth = Math.max(
        150,
        area.clientWidth - 130
    );

    const maxHeight = Math.max(
        150,
        area.clientHeight - 50
    );

    try {

        await renderSinglePDFPage(

            activePDFDocument,
            activePDFPage,
            canvas,
            maxWidth,
            maxHeight,
            activePDFZoom

        );

        if (renderToken !== activePDFRenderToken) return;

        updatePDFZoomLabel();

    }

    catch (error) {

        if (error.name !== "RenderingCancelledException") {

            console.error(error);

        }

    }

}


// =====================================
// PDF ZOOM SYSTEM
// =====================================

function updatePDFZoomLabel() {

    const label = document.getElementById("pdfZoomLevel");

    if (!label) return;

    label.textContent =
        Math.round(activePDFZoom * 100) + "%";

}


// =====================================
// PDF ZOOM SYSTEM
// =====================================

async function setPDFZoom(newZoom) {

    if (!activePDFDocument) return;

    // Zoom limit: 50% to 300%

    activePDFZoom = Math.min(
        3,
        Math.max(0.5, newZoom)
    );


    // SLIDE MODE

    if (activePDFMode === "slide") {

        const renderToken = ++activePDFRenderToken;

        if (activePDFRenderTask) {

            activePDFRenderTask.cancel();

            activePDFRenderTask = null;

        }

        await renderPDFSlidePage(renderToken);

    }


    // SCROLL MODE

    else {

        const area = document.getElementById("pdfViewerArea");

        const previousScrollTop = area
            ? area.scrollTop
            : 0;

        await renderPDFMode("scroll");

        const updatedArea = document.getElementById("pdfViewerArea");

        if (updatedArea) {

            updatedArea.scrollTop = previousScrollTop;

        }

    }

    updatePDFZoomLabel();

}
  
// =====================================
// PDF PAGE COUNTER
// =====================================

function updatePDFPageCounter() {
  const counter = document.getElementById("pdfPageCounter");

  if (!counter || !activePDFDocument) return;

  counter.textContent = `Page ${activePDFPage} / ${activePDFDocument.numPages}`;

  const buttons = document.querySelectorAll("#pdfSlideControls button");

  if (buttons.length >= 2) {
    buttons[0].disabled = activePDFPage <= 1;

    buttons[1].disabled = activePDFPage >= activePDFDocument.numPages;
  }
}

// =====================================
// NEXT / PREVIOUS PAGE
// =====================================

async function changePDFPage(direction) {
  if (!activePDFDocument) return;

  if (activePDFMode !== "slide") return;

  const nextPage = activePDFPage + direction;

  if (nextPage < 1 || nextPage > activePDFDocument.numPages) {
    return;
  }

  activePDFPage = nextPage;

  // New rendering generation

  const renderToken = ++activePDFRenderToken;

  if (activePDFRenderTask) {
    activePDFRenderTask.cancel();

    activePDFRenderTask = null;
  }

  await renderPDFSlidePage(renderToken);

  updatePDFPageCounter();
}

// =====================================
// PDF BUTTON EVENTS
// =====================================

// =====================================
// PDF FULLSCREEN FUNCTION
// =====================================

async function togglePDFFullscreen() {

    const overlay = document.querySelector(
        "#pdfViewerRoot .pdf-viewer-overlay"
    );

    if (!overlay) return;

    try {

        if (document.fullscreenElement === overlay) {

            await document.exitFullscreen();

        } else {

            await overlay.requestFullscreen();

        }

    }

    catch (error) {

        console.error("Fullscreen error:", error);

        overlay.classList.toggle("pdf-expanded");

    }

    updatePDFFullscreenButton();

}


function updatePDFFullscreenButton() {

    const overlay = document.querySelector(
        "#pdfViewerRoot .pdf-viewer-overlay"
    );

    const button = document.querySelector(
        '[data-pdf-action="fullscreen"]'
    );

    if (!overlay || !button) return;

    const isFull =
        document.fullscreenElement === overlay ||
        overlay.classList.contains("pdf-expanded");

    button.textContent = isFull
        ? "⛶ Exit Fullscreen"
        : "⛶ Fullscreen";

}


document.addEventListener(
    "fullscreenchange",
    updatePDFFullscreenButton
);


// =====================================
// PDF BUTTON EVENTS
// =====================================

pageContent.addEventListener("click", async (event) => {

    const button = event.target.closest("[data-pdf-action]");

    if (!button) return;

    const action = button.dataset.pdfAction;


    // FULLSCREEN

    if (action === "fullscreen") {

        await togglePDFFullscreen();

    }

    // ZOOM IN

    else if (action === "zoom-in") {

        await setPDFZoom(activePDFZoom * 1.2);

    }

    // ZOOM OUT

    else if (action === "zoom-out") {

        await setPDFZoom(activePDFZoom / 1.2);

    }

    // FIT PAGE

    else if (action === "zoom-fit") {

        await setPDFZoom(1);

    }

    // CLOSE PDF

    else if (action === "close") {

        closePDFViewer();

    }

    // CHANGE MODE

    else if (action === "mode") {

        await renderPDFMode(button.dataset.mode);

    }

    // NEXT PAGE

    else if (action === "next") {

        await changePDFPage(1);

    }

    // PREVIOUS PAGE

    else if (action === "previous") {

        await changePDFPage(-1);

    }

});
// =====================================
// CLOSE PDF VIEWER
// =====================================

function closePDFViewer() {
  activePDFRenderToken++;

  if (activePDFRenderTask) {
    activePDFRenderTask.cancel();

    activePDFRenderTask = null;
  }

  if (activePDFDocument) {
    activePDFDocument.destroy();

    activePDFDocument = null;
  }

  activePDFNoteId = null;

  const root = document.getElementById("pdfViewerRoot");

  if (root) {
    root.innerHTML = "";
  }
}
// =====================================
// STUDYHUB USER REQUESTED ENHANCEMENTS
// Wake Lock, Custom Quiz CRUD, Video Resources,
// Profile menu/local session and 7-day Weather.
// =====================================

// ---------- SCREEN WAKE LOCK ----------
// Uses the browser Screen Wake Lock API while the timer is running.
let studyHubScreenWakeLock = null;
let studyHubWakeLockRequestInProgress = false;

async function acquireStudyHubScreenWakeLock() {
    if (!studyTimerState?.isRunning) return false;
    if (typeof navigator === "undefined" || !navigator.wakeLock?.request) {
        console.info("Screen Wake Lock is not supported in this browser/context. Use HTTPS or localhost and a supported browser.");
        return false;
    }
    if (document.visibilityState !== "visible" || studyHubWakeLockRequestInProgress) return false;
    if (studyHubScreenWakeLock && !studyHubScreenWakeLock.released) return true;

    studyHubWakeLockRequestInProgress = true;
    try {
        studyHubScreenWakeLock = await navigator.wakeLock.request("screen");
        studyHubScreenWakeLock.addEventListener("release", () => {
            studyHubScreenWakeLock = null;
        }, { once: true });
        return true;
    } catch (error) {
        studyHubScreenWakeLock = null;
        console.warn("Screen Wake Lock could not be acquired:", error);
        return false;
    } finally {
        studyHubWakeLockRequestInProgress = false;
    }
}

async function releaseStudyHubScreenWakeLock() {
    const current = studyHubScreenWakeLock;
    studyHubScreenWakeLock = null;
    if (current && !current.released) {
        try { await current.release(); }
        catch (error) { console.warn("Screen Wake Lock release warning:", error); }
    }
}

// Wrap, rather than replace, the original timer methods.
const studyHubOriginalStartStudyTimer = startStudyTimer;
startStudyTimer = function (...args) {
    studyHubOriginalStartStudyTimer.apply(this, args);
    if (studyTimerState.isRunning) acquireStudyHubScreenWakeLock();
};

const studyHubOriginalPauseStudyTimer = pauseStudyTimer;
pauseStudyTimer = function (...args) {
    studyHubOriginalPauseStudyTimer.apply(this, args);
    if (!studyTimerState.isRunning) releaseStudyHubScreenWakeLock();
};

const studyHubOriginalResetStudyTimer = resetStudyTimer;
resetStudyTimer = function (...args) {
    studyHubOriginalResetStudyTimer.apply(this, args);
    releaseStudyHubScreenWakeLock();
};

const studyHubOriginalSelectTimerMode = selectStudyTimerMode;
selectStudyTimerMode = function (...args) {
    studyHubOriginalSelectTimerMode.apply(this, args);
    if (!studyTimerState.isRunning) releaseStudyHubScreenWakeLock();
    else acquireStudyHubScreenWakeLock();
};

document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && studyTimerState?.isRunning) {
        acquireStudyHubScreenWakeLock();
    } else if (document.visibilityState !== "visible") {
        // Browsers automatically release the lock while hidden; clear our stale handle.
        studyHubScreenWakeLock = null;
    }
});

// Handles a timer restored as running after a page refresh, and releases on completion.
const studyHubWakeLockMonitor = setInterval(() => {
    if (studyTimerState?.isRunning && document.visibilityState === "visible") {
        if (!studyHubScreenWakeLock) acquireStudyHubScreenWakeLock();
    } else if (!studyTimerState?.isRunning && studyHubScreenWakeLock) {
        releaseStudyHubScreenWakeLock();
    }
}, 1500);
if (studyTimerState?.isRunning && document.visibilityState === "visible") {
    acquireStudyHubScreenWakeLock();
}

// ---------- QUIZ QUESTION CREATE / EDIT / DELETE ----------
function getCustomQuizQuestionManagerHTML() {
    const customRows = customQuizQuestions.length ? customQuizQuestions.map(question => `
        <div class="list-item" data-searchable>
            <div class="item-info">
                <strong>${escapeHTML(question.q)}</strong>
                <small>${escapeHTML(question.category)} · ${question.options.length} options</small>
            </div>
            <div class="topic-actions">
                <button class="action-btn" type="button" data-custom-quiz-action="edit" data-question-id="${escapeHTML(question.id)}">Edit</button>
                <button class="action-btn delete-btn" type="button" data-custom-quiz-action="delete" data-question-id="${escapeHTML(question.id)}">Delete</button>
            </div>
        </div>
    `).join("") : `<p class="empty-state">Abhi tumne apne custom questions add nahi kiye hain.</p>`;

    return `
        <div class="panel" id="customQuizManager">
            <div class="calendar-heading-row">
                <div><h3 class="panel-title">Create & Manage Questions</h3><p class="panel-description">Apne questions banao, edit karo ya delete karo. Nayi category likhne se naya quiz category bhi ban jayega.</p></div>
                <span class="badge">${customQuizQuestions.length} Custom</span>
            </div>
            <form id="customQuizForm" class="studyhub-manager-form">
                <input type="hidden" name="questionId" id="customQuizQuestionId" value="">
                <label>Category<input class="task-filter-input" name="category" id="customQuizCategory" maxlength="40" required placeholder="e.g. JavaScript DOM"></label>
                <label>Question<input class="task-filter-input" name="question" id="customQuizQuestion" maxlength="240" required placeholder="Write your question"></label>
                <div class="studyhub-form-grid">
                    <label>Option A<input class="task-filter-input" name="option0" id="customQuizOption0" maxlength="120" required></label>
                    <label>Option B<input class="task-filter-input" name="option1" id="customQuizOption1" maxlength="120" required></label>
                    <label>Option C<input class="task-filter-input" name="option2" id="customQuizOption2" maxlength="120" required></label>
                    <label>Option D<input class="task-filter-input" name="option3" id="customQuizOption3" maxlength="120" required></label>
                </div>
                <div class="studyhub-form-grid">
                    <label>Correct answer
                        <select class="task-filter-select" name="answer" id="customQuizAnswer">
                            <option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option>
                        </select>
                    </label>
                    <label>Explanation<input class="task-filter-input" name="explain" id="customQuizExplain" maxlength="300" placeholder="Why is this answer correct?"></label>
                </div>
                <div class="topic-actions">
                    <button class="primary-btn" type="submit" id="customQuizSubmit">Save Question</button>
                    <button class="action-btn" type="button" data-custom-quiz-action="cancel-edit" id="customQuizCancel" hidden>Cancel Edit</button>
                </div>
            </form>
            <div class="item-list" id="customQuizQuestionList">${customRows}</div>
        </div>
    `;
}

const studyHubOriginalRenderQuizIntro = renderQuizIntro;
renderQuizIntro = function () {
    const original = studyHubOriginalRenderQuizIntro();
    const marker = '<div class="panel">\n            <h3 class="panel-title">Recent Quiz Attempts</h3>';
    return original.includes(marker)
        ? original.replace(marker, getCustomQuizQuestionManagerHTML() + marker)
        : original + getCustomQuizQuestionManagerHTML();
};

function resetCustomQuizForm() {
    const form = document.getElementById("customQuizForm");
    if (form) form.reset();
    editingCustomQuizId = null;
    const idField = document.getElementById("customQuizQuestionId");
    if (idField) idField.value = "";
    const submit = document.getElementById("customQuizSubmit");
    if (submit) submit.textContent = "Save Question";
    const cancel = document.getElementById("customQuizCancel");
    if (cancel) cancel.hidden = true;
}

function editCustomQuizQuestion(questionId) {
    const question = customQuizQuestions.find(item => item.id === questionId);
    if (!question) return;
    editingCustomQuizId = questionId;
    const values = {
        customQuizQuestionId: question.id,
        customQuizCategory: question.category,
        customQuizQuestion: question.q,
        customQuizOption0: question.options[0],
        customQuizOption1: question.options[1],
        customQuizOption2: question.options[2],
        customQuizOption3: question.options[3],
        customQuizAnswer: String(question.answer),
        customQuizExplain: question.explain || ""
    };
    Object.entries(values).forEach(([id, value]) => {
        const field = document.getElementById(id);
        if (field) field.value = value;
    });
    const submit = document.getElementById("customQuizSubmit");
    if (submit) submit.textContent = "Update Question";
    const cancel = document.getElementById("customQuizCancel");
    if (cancel) cancel.hidden = false;
    document.getElementById("customQuizManager")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

pageContent.addEventListener("submit", event => {
    if (event.target.id !== "customQuizForm") return;
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const options = [0, 1, 2, 3].map(index => String(data.get(`option${index}`) || "").trim());
    const category = String(data.get("category") || "").trim();
    const questionText = String(data.get("question") || "").trim();
    if (!category || !questionText || options.some(option => !option)) {
        alert("Category, question aur chaaro options bharna zaroori hai.");
        return;
    }
    const existingId = String(data.get("questionId") || "");
    const question = {
        id: existingId || createSyllabusId("quiz-question"),
        category,
        q: questionText,
        options,
        answer: Math.min(3, Math.max(0, Number(data.get("answer")) || 0)),
        explain: String(data.get("explain") || "").trim() || "Correct answer ko revise karke concept yaad rakho."
    };
    if (existingId) {
        const index = customQuizQuestions.findIndex(item => item.id === existingId);
        if (index < 0) return;
        customQuizQuestions[index] = question;
    } else {
        customQuizQuestions.unshift(question);
    }
    if (!saveCustomQuizQuestions()) {
        alert("Question save nahi hua. Browser storage space check karo.");
        return;
    }
    resetCustomQuizForm();
    renderPage("quiz");
});

pageContent.addEventListener("click", event => {
    const button = event.target.closest("[data-custom-quiz-action]");
    if (!button || currentPage !== "quiz") return;
    const action = button.dataset.customQuizAction;
    const id = button.dataset.questionId;
    if (action === "edit") editCustomQuizQuestion(id);
    else if (action === "delete") {
        const question = customQuizQuestions.find(item => item.id === id);
        if (!question || !confirm(`Delete this custom question?\n\n${question.q}`)) return;
        customQuizQuestions = customQuizQuestions.filter(item => item.id !== id);
        saveCustomQuizQuestions();
        if (editingCustomQuizId === id) editingCustomQuizId = null;
        renderPage("quiz");
    } else if (action === "cancel-edit") resetCustomQuizForm();
});

// ---------- ADD / EDIT / DELETE VIDEO RESOURCES ----------
function getCustomVideoResourceManagerHTML() {
    const rows = customVideoResources.length ? customVideoResources.map(item => `
        <div class="list-item" data-searchable>
            <div class="item-info"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.category)} · Video</small></div>
            <div class="topic-actions">
                <button class="action-btn" type="button" data-custom-resource-action="edit" data-resource-id="${escapeHTML(item.id)}">Edit</button>
                <button class="action-btn delete-btn" type="button" data-custom-resource-action="delete" data-resource-id="${escapeHTML(item.id)}">Delete</button>
            </div>
        </div>
    `).join("") : `<p class="empty-state">Abhi koi custom video add nahi kiya gaya.</p>`;

    return `
        <div class="panel" id="customVideoManager">
            <div class="calendar-heading-row"><div><h3 class="panel-title">Add Your Study Videos</h3><p class="panel-description">YouTube, Vimeo ya kisi bhi valid HTTPS video link ko resource library mein save karo.</p></div><span class="badge">${customVideoResources.length} Videos</span></div>
            <form id="customVideoForm" class="studyhub-manager-form">
                <input type="hidden" name="resourceId" id="customVideoId" value="">
                <div class="studyhub-form-grid">
                    <label>Video title<input class="task-filter-input" name="title" id="customVideoTitle" maxlength="100" required placeholder="e.g. JavaScript DOM Tutorial"></label>
                    <label>Category<select class="task-filter-select" name="category" id="customVideoCategory"><option>HTML</option><option>CSS</option><option>JavaScript</option><option>React</option><option>Backend</option><option>Tools</option><option>Other</option></select></label>
                </div>
                <label>Video URL<input class="task-filter-input" name="url" id="customVideoUrl" type="url" maxlength="1000" required placeholder="https://www.youtube.com/watch?v=..."></label>
                <label>Description<input class="task-filter-input" name="description" id="customVideoDescription" maxlength="240" placeholder="What will you learn from this video?"></label>
                <div class="topic-actions"><button class="primary-btn" type="submit" id="customVideoSubmit">Add Video</button><button class="action-btn" type="button" data-custom-resource-action="cancel-edit" id="customVideoCancel" hidden>Cancel Edit</button></div>
            </form>
            <div class="item-list" id="customVideoList">${rows}</div>
        </div>
    `;
}

const studyHubOriginalRenderResourcesPage = renderResourcesPage;
renderResourcesPage = function () {
    const original = studyHubOriginalRenderResourcesPage();
    const manager = getCustomVideoResourceManagerHTML();
    const marker = '<div class="resource-grid" id="resourceGrid">';
    return original.includes(marker) ? original.replace(marker, manager + marker) : manager + original;
};

function resetCustomVideoForm() {
    const form = document.getElementById("customVideoForm");
    if (form) form.reset();
    editingCustomVideoId = null;
    const id = document.getElementById("customVideoId");
    if (id) id.value = "";
    const submit = document.getElementById("customVideoSubmit");
    if (submit) submit.textContent = "Add Video";
    const cancel = document.getElementById("customVideoCancel");
    if (cancel) cancel.hidden = true;
}

function editCustomVideoResource(resourceId) {
    const item = customVideoResources.find(resource => resource.id === resourceId);
    if (!item) return;
    editingCustomVideoId = resourceId;
    const values = {
        customVideoId: item.id,
        customVideoTitle: item.title,
        customVideoCategory: item.category,
        customVideoUrl: item.url,
        customVideoDescription: item.description || ""
    };
    Object.entries(values).forEach(([id, value]) => {
        const field = document.getElementById(id);
        if (field) field.value = value;
    });
    const submit = document.getElementById("customVideoSubmit");
    if (submit) submit.textContent = "Update Video";
    const cancel = document.getElementById("customVideoCancel");
    if (cancel) cancel.hidden = false;
    document.getElementById("customVideoManager")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

pageContent.addEventListener("submit", event => {
    if (event.target.id !== "customVideoForm") return;
    event.preventDefault();
    const data = new FormData(event.target);
    const title = String(data.get("title") || "").trim();
    const urlText = String(data.get("url") || "").trim();
    let parsedURL;
    try { parsedURL = new URL(urlText); } catch (_) { alert("Valid video URL enter karo."); return; }
    if (!title || !["https:", "http:"].includes(parsedURL.protocol)) {
        alert("Video title aur valid http/https URL zaroori hai.");
        return;
    }
    const id = String(data.get("resourceId") || "");
    const resource = {
        id: id || createSyllabusId("video-resource"),
        title,
        category: String(data.get("category") || "Other"),
        type: "Video",
        description: String(data.get("description") || "").trim() || "Personal study video resource.",
        url: parsedURL.href,
        isCustom: true
    };
    if (id) {
        const index = customVideoResources.findIndex(item => item.id === id);
        if (index < 0) return;
        customVideoResources[index] = resource;
    } else {
        customVideoResources.unshift(resource);
    }
    if (!saveCustomVideoResources()) {
        alert("Video save nahi hua. Browser storage check karo.");
        return;
    }
    resetCustomVideoForm();
    renderPage("resources");
});

pageContent.addEventListener("click", event => {
    const button = event.target.closest("[data-custom-resource-action]");
    if (!button || currentPage !== "resources") return;
    const action = button.dataset.customResourceAction;
    const id = button.dataset.resourceId;
    if (action === "edit") editCustomVideoResource(id);
    else if (action === "delete") {
        const item = customVideoResources.find(resource => resource.id === id);
        if (!item || !confirm(`Delete video resource "${item.title}"?`)) return;
        customVideoResources = customVideoResources.filter(resource => resource.id !== id);
        resourceFavorites = resourceFavorites.filter(favoriteId => favoriteId !== id);
        saveCustomVideoResources();
        writeStudyHubStorage(STUDYHUB_RESOURCE_FAVORITES_KEY, resourceFavorites);
        renderPage("resources");
    } else if (action === "cancel-edit") resetCustomVideoForm();
});

// ---------- LOCAL PROFILE MENU / LOGIN SESSION ----------
// This is browser-local profile/session UI. Real secure authentication requires a backend.
const STUDYHUB_PROFILE_KEY = "studyhub_local_profile_v1";
const STUDYHUB_SESSION_KEY = "studyhub_local_session_v1";
let studyHubProfile = readStudyHubStorage(STUDYHUB_PROFILE_KEY, null);
if (!studyHubProfile || typeof studyHubProfile !== "object") studyHubProfile = null;
let studyHubSignedIn = false;
try { studyHubSignedIn = sessionStorage.getItem(STUDYHUB_SESSION_KEY) === "true"; } catch (_) {}
let studyHubProfileMenuOpen = false;

function saveStudyHubProfile(profile) {
    if (!writeStudyHubStorage(STUDYHUB_PROFILE_KEY, profile)) {
        alert("Profile save nahi hua. Browser storage check karo.");
        return false;
    }
    studyHubProfile = profile;
    return true;
}

function studyHubProfileInitials() {
    const name = String(studyHubProfile?.name || "User").trim();
    return name.split(/\s+/).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join("") || "U";
}

function renderStudyHubProfileControl() {
    const button = document.getElementById("studyHubProfileButton");
    const menu = document.getElementById("studyHubProfileMenu");
    if (!button || !menu) return;
    if (studyHubSignedIn && studyHubProfile) {
        const avatar = studyHubProfile.photo
            ? `<img src="${studyHubProfile.photo}" alt="Profile photo" class="studyhub-profile-photo">`
            : `<span class="studyhub-profile-initials">${escapeHTML(studyHubProfileInitials())}</span>`;
        button.innerHTML = `${avatar}<span class="studyhub-profile-name">${escapeHTML(studyHubProfile.name || "Profile")}</span><span aria-hidden="true">▾</span>`;
        button.setAttribute("aria-label", "Open profile menu");
        menu.innerHTML = `
            <div class="studyhub-profile-summary">${avatar}<div><strong>${escapeHTML(studyHubProfile.name || "User")}</strong><small>${escapeHTML(studyHubProfile.email || "Local profile")}</small></div></div>
            <button type="button" data-profile-action="edit">Edit Profile</button>
            <button type="button" data-profile-action="photo">Change Profile Photo</button>
            ${studyHubProfile.photo ? `<button type="button" data-profile-action="remove-photo">Remove Photo</button>` : ""}
            <button type="button" class="studyhub-logout-button" data-profile-action="logout">Logout</button>
        `;
    } else {
        button.innerHTML = `<span class="studyhub-profile-initials">↪</span><span>Sign In</span><span aria-hidden="true">▾</span>`;
        button.setAttribute("aria-label", "Sign in to local StudyHub profile");
        menu.innerHTML = `<p class="studyhub-profile-hint">Sign in to load your local profile on this browser.</p><button type="button" data-profile-action="login">Sign In / Create Profile</button>`;
    }
    menu.hidden = !studyHubProfileMenuOpen;
}

function openStudyHubProfileModal() {
    let root = document.getElementById("studyHubProfileModalRoot");
    if (!root) {
        root = document.createElement("div");
        root.id = "studyHubProfileModalRoot";
        document.body.appendChild(root);
    }
    const editing = studyHubSignedIn && Boolean(studyHubProfile);
    root.innerHTML = `
        <div class="studyhub-modal-backdrop" data-profile-close>
            <form class="studyhub-profile-modal" id="studyHubProfileForm" role="dialog" aria-modal="true" aria-labelledby="studyHubProfileTitle">
                <button type="button" class="studyhub-modal-close" data-profile-close aria-label="Close">×</button>
                <span class="badge">STUDYHUB PROFILE</span>
                <h2 id="studyHubProfileTitle">${editing ? "Edit Profile" : "Sign In / Create Profile"}</h2>
                <p class="panel-description">Ye profile aur session isi browser mein save honge. Server-based password authentication abhi enabled nahi hai.</p>
                <label>Full name<input class="task-filter-input" name="name" maxlength="60" required value="${escapeHTML(studyHubProfile?.name || "")}" placeholder="Your name"></label>
                <label>Email<input class="task-filter-input" name="email" type="email" maxlength="120" required value="${escapeHTML(studyHubProfile?.email || "")}" placeholder="name@example.com"></label>
                <div class="topic-actions"><button class="primary-btn" type="submit">${editing ? "Save Profile" : "Sign In"}</button><button class="action-btn" type="button" data-profile-close>Cancel</button></div>
            </form>
        </div>
    `;
    root.querySelector("input[name='name']")?.focus();
}

function closeStudyHubProfileModal() {
    const root = document.getElementById("studyHubProfileModalRoot");
    if (root) root.innerHTML = "";
}

function setupStudyHubProfileControl() {
    if (document.getElementById("studyHubProfileControl")) return;
    const searchHost = globalSearch?.closest?.(".navbar-actions, .topbar-actions, .header-actions, .navbar-right, .topbar-right")
        || globalSearch?.parentElement?.parentElement
        || globalSearch?.parentElement
        || document.querySelector(".navbar, .topbar, .top-navbar, header");
    if (!searchHost || typeof searchHost.appendChild !== "function") return;
    const wrapper = document.createElement("div");
    wrapper.id = "studyHubProfileControl";
    wrapper.className = "studyhub-profile-control";
    wrapper.innerHTML = `
        <button type="button" id="studyHubProfileButton" class="studyhub-profile-button" aria-haspopup="true" aria-expanded="false"></button>
        <div id="studyHubProfileMenu" class="studyhub-profile-menu" hidden></div>
        <input type="file" id="studyHubProfilePhotoInput" accept="image/*" hidden>
    `;
    searchHost.appendChild(wrapper);
    renderStudyHubProfileControl();

    wrapper.addEventListener("click", async event => {
        const actionButton = event.target.closest("[data-profile-action]");
        if (actionButton) {
            const action = actionButton.dataset.profileAction;
            studyHubProfileMenuOpen = false;
            renderStudyHubProfileControl();
            if (action === "login" || action === "edit") openStudyHubProfileModal();
            else if (action === "photo") document.getElementById("studyHubProfilePhotoInput")?.click();
            else if (action === "remove-photo") {
                if (!studyHubProfile) return;
                const updated = { ...studyHubProfile, photo: "" };
                if (saveStudyHubProfile(updated)) renderStudyHubProfileControl();
            } else if (action === "logout") {
                studyHubSignedIn = false;
                try { sessionStorage.removeItem(STUDYHUB_SESSION_KEY); } catch (_) {}
                renderStudyHubProfileControl();
            }
            return;
        }
        if (event.target.closest("#studyHubProfileButton")) {
            studyHubProfileMenuOpen = !studyHubProfileMenuOpen;
            renderStudyHubProfileControl();
            const button = document.getElementById("studyHubProfileButton");
            button?.setAttribute("aria-expanded", String(studyHubProfileMenuOpen));
        }
    });

    wrapper.addEventListener("change", event => {
        if (event.target.id !== "studyHubProfilePhotoInput") return;
        const file = event.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) { alert("Image file select karo."); return; }
        if (file.size > 2 * 1024 * 1024) { alert("Profile photo 2 MB se chhoti honi chahiye."); return; }
        const reader = new FileReader();
        reader.onload = () => {
            if (!studyHubProfile) return;
            if (saveStudyHubProfile({ ...studyHubProfile, photo: String(reader.result || "") })) renderStudyHubProfileControl();
        };
        reader.onerror = () => alert("Photo read nahi ho payi.");
        reader.readAsDataURL(file);
        event.target.value = "";
    });
}

// Profile form is attached to the page root so the rest of the app shell is untouched.
document.addEventListener("submit", event => {
    if (event.target.id !== "studyHubProfileForm") return;
    event.preventDefault();
    const data = new FormData(event.target);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Valid name aur email enter karo.");
        return;
    }
    const oldPhoto = studyHubProfile?.photo || "";
    if (saveStudyHubProfile({ name, email, photo: oldPhoto })) {
        studyHubSignedIn = true;
        try { sessionStorage.setItem(STUDYHUB_SESSION_KEY, "true"); } catch (_) {}
        closeStudyHubProfileModal();
        renderStudyHubProfileControl();
    }
});

document.addEventListener("click", event => {
    const target = event.target;
    const clickedCloseButton = Boolean(target.closest?.(".studyhub-modal-close"));
    const clickedCancel = Boolean(target.matches?.("[data-profile-close]"));
    const clickedBackdrop = Boolean(target.classList?.contains("studyhub-modal-backdrop"));
    if (clickedCloseButton || clickedCancel || clickedBackdrop) {
        closeStudyHubProfileModal();
        return;
    }
    if (studyHubProfileMenuOpen && !target.closest?.("#studyHubProfileControl")) {
        studyHubProfileMenuOpen = false;
        renderStudyHubProfileControl();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeStudyHubProfileModal();
        if (studyHubProfileMenuOpen) {
            studyHubProfileMenuOpen = false;
            renderStudyHubProfileControl();
        }
    }
});

// ---------- 7-DAY WEATHER (Open-Meteo, no API key) ----------
const STUDYHUB_WEATHER_LOCATION_KEY = "studyhub_weather_location_v1";
let studyHubWeatherLocation = readStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, null);
let studyHubWeatherLoadedAt = 0;
let studyHubWeatherData = null;
let studyHubWeatherLoading = false;
let studyHubWeatherPermissionRequested = false;

function studyHubWeatherCode(code) {
    if (code === 0) return ["☀️", "Clear"];
    if ([1, 2].includes(code)) return ["🌤️", "Mostly clear"];
    if (code === 3) return ["☁️", "Cloudy"];
    if ([45, 48].includes(code)) return ["🌫️", "Fog"];
    if ([51, 53, 55, 56, 57].includes(code)) return ["🌦️", "Drizzle"];
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ["🌧️", "Rain"];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ["❄️", "Snow"];
    if ([95, 96, 99].includes(code)) return ["⛈️", "Thunderstorm"];
    return ["🌡️", "Weather"];
}

function renderStudyHubWeatherLoading(message = "Loading live weather…") {
    const mount = document.getElementById("studyHubWeatherMount");
    if (mount) mount.innerHTML = `<div class="studyhub-weather-status">${escapeHTML(message)}</div>`;
}

function renderStudyHubWeatherLocationPrompt(message = "Location permission allow karo ya city search karo.") {
    const mount = document.getElementById("studyHubWeatherMount");
    if (!mount) return;
    mount.innerHTML = `
        <div class="studyhub-weather-status">
            <strong>🌤️ 7-Day Weather</strong><span>${escapeHTML(message)}</span>
            <form id="studyHubWeatherSearchForm" class="studyhub-weather-search">
                <input class="task-filter-input" name="city" required maxlength="80" placeholder="Enter city, e.g. Jaunpur">
                <button class="action-btn" type="submit">Find Weather</button>
                <button class="action-btn" type="button" id="studyHubUseLocation">Use My Location</button>
            </form>
        </div>
    `;
}

function renderStudyHubWeather(data, locationName) {
    const mount = document.getElementById("studyHubWeatherMount");
    if (!mount) return;
    const current = data.current || {};
    const daily = data.daily || {};
    const currentCode = studyHubWeatherCode(Number(current.weather_code));
    const days = (daily.time || []).slice(0, 7).map((date, index) => {
        const day = new Date(`${date}T12:00:00`);
        const code = studyHubWeatherCode(Number(daily.weather_code?.[index]));
        const high = Math.round(Number(daily.temperature_2m_max?.[index]));
        const low = Math.round(Number(daily.temperature_2m_min?.[index]));
        const rain = daily.precipitation_probability_max?.[index];
        return `
            <div class="studyhub-weather-day">
                <strong>${index === 0 ? "Today" : day.toLocaleDateString("en-IN", { weekday: "short" })}</strong>
                <span class="studyhub-weather-icon">${code[0]}</span>
                <span class="studyhub-weather-range">${Number.isFinite(high) ? high + "°" : "—"} / ${Number.isFinite(low) ? low + "°" : "—"}</span>
                <small>${rain == null ? "" : `💧 ${Math.round(rain)}%`}</small>
            </div>
        `;
    }).join("");
    mount.innerHTML = `
        <section class="studyhub-weather-panel" aria-label="Seven day weather forecast">
            <div class="studyhub-weather-current">
                <div><span class="studyhub-weather-kicker">LIVE WEATHER · ${escapeHTML(locationName || "Your location")}</span><div class="studyhub-weather-now"><span>${currentCode[0]}</span><strong>${Math.round(Number(current.temperature_2m))}°C</strong><span>${escapeHTML(currentCode[1])}</span></div></div>
                <div class="studyhub-weather-metrics"><span>Feels ${Math.round(Number(current.apparent_temperature))}°C</span><span>Humidity ${Math.round(Number(current.relative_humidity_2m))}%</span><span>Wind ${Math.round(Number(current.wind_speed_10m))} km/h</span></div>
                <div class="studyhub-weather-actions">
                    <button type="button" class="studyhub-weather-location" id="studyHubUseLocation" title="Use current location">◎ My Location</button>
                    <button type="button" class="studyhub-weather-refresh" id="studyHubWeatherRefresh" title="Refresh weather">↻</button>
                </div>
            </div>
            <div class="studyhub-weather-week">${days}</div>
            <small class="studyhub-weather-credit">Weather data: Open-Meteo · Forecast updates automatically</small>
        </section>
    `;
}

async function fetchStudyHubWeather(location, force = false) {
    if (!location || studyHubWeatherLoading) return;
    if (!force && studyHubWeatherData && Date.now() - studyHubWeatherLoadedAt < 10 * 60 * 1000) {
        renderStudyHubWeather(studyHubWeatherData, location.name || "Your location");
        return;
    }
    studyHubWeatherLoading = true;
    renderStudyHubWeatherLoading("Getting current conditions and 7-day forecast…");
    try {
        const params = new URLSearchParams({
            latitude: String(location.latitude),
            longitude: String(location.longitude),
            current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
            daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
            forecast_days: "7",
            timezone: "auto"
        });
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Weather API returned ${response.status}`);
        const data = await response.json();
        if (!data.current || !Array.isArray(data.daily?.time)) throw new Error("Weather response was incomplete");
        studyHubWeatherData = data;
        studyHubWeatherLoadedAt = Date.now();
        renderStudyHubWeather(data, location.name || "Your location");
    } catch (error) {
        console.warn("Weather API error:", error);
        renderStudyHubWeatherLocationPrompt("Weather load nahi hua. Internet check karo ya city dobara search karo.");
    } finally {
        studyHubWeatherLoading = false;
    }
}

function requestStudyHubWeatherByLocation(force = false) {
    if (studyHubWeatherLocation && Number.isFinite(Number(studyHubWeatherLocation.latitude))) {
        fetchStudyHubWeather(studyHubWeatherLocation, force);
        return;
    }
    if (studyHubWeatherPermissionRequested) {
        renderStudyHubWeatherLocationPrompt();
        return;
    }
    studyHubWeatherPermissionRequested = true;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
        renderStudyHubWeatherLocationPrompt("Browser location support nahi karta. Apni city search karo.");
        return;
    }
    renderStudyHubWeatherLoading("Getting your location…");
    navigator.geolocation.getCurrentPosition(position => {
        studyHubWeatherLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            name: "Your location"
        };
        writeStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, studyHubWeatherLocation);
        fetchStudyHubWeather(studyHubWeatherLocation, true);
    }, error => {
        const message = error.code === 1
            ? "Location permission denied. Apni city search karo."
            : "Location nahi mil payi. Apni city search karo.";
        renderStudyHubWeatherLocationPrompt(message);
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 30 * 60 * 1000 });
}

pageContent.addEventListener("submit", async event => {
    if (event.target.id !== "studyHubWeatherSearchForm") return;
    event.preventDefault();
    const city = String(new FormData(event.target).get("city") || "").trim();
    if (!city) return;
    renderStudyHubWeatherLoading(`Searching weather for ${city}…`);
    try {
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        if (!response.ok) throw new Error("Location search failed");
        const result = await response.json();
        const place = result.results?.[0];
        if (!place) throw new Error("City not found");
        studyHubWeatherLocation = {
            latitude: place.latitude,
            longitude: place.longitude,
            name: [place.name, place.admin1, place.country].filter(Boolean).join(", ")
        };
        writeStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, studyHubWeatherLocation);
        studyHubWeatherLoadedAt = 0;
        fetchStudyHubWeather(studyHubWeatherLocation, true);
    } catch (error) {
        console.warn("Weather location search failed:", error);
        renderStudyHubWeatherLocationPrompt("City nahi mili. Spelling check karke dobara try karo.");
    }
});

pageContent.addEventListener("click", event => {
    if (event.target.closest("#studyHubUseLocation")) {
        studyHubWeatherLocation = null;
        studyHubWeatherLoadedAt = 0;
        studyHubWeatherPermissionRequested = false;
        requestStudyHubWeatherByLocation(true);
    } else if (event.target.closest("#studyHubWeatherRefresh")) {
        studyHubWeatherLoadedAt = 0;
        requestStudyHubWeatherByLocation(true);
    }
});

// Keep the original page renderer and page layout; mount weather directly below the existing header on Dashboard.
const studyHubOriginalRenderPage = renderPage;
renderPage = function (pageName) {
    studyHubOriginalRenderPage(pageName);
    if (pageName === "dashboard") {
        const dateElement = pageContent.querySelector(".page-date");
        if (dateElement && !dateElement.querySelector(".studyhub-date-label")) {
            const dateText = dateElement.textContent.trim();
            dateElement.innerHTML = `<span class="studyhub-date-label">${escapeHTML(dateText)}</span>`;
        }
        const header = pageContent.querySelector(".page-header");
        if (header && !document.getElementById("studyHubWeatherMount")) {
            header.insertAdjacentHTML("afterend", `<div id="studyHubWeatherMount" class="studyhub-weather-mount"></div>`);
        }
        if (studyHubWeatherLocation) fetchStudyHubWeather(studyHubWeatherLocation);
        else requestStudyHubWeatherByLocation();
    }
};

if (typeof setInterval === "function") {
    setInterval(() => {
        if (currentPage === "dashboard" && studyHubWeatherLocation) {
            studyHubWeatherLoadedAt = 0;
            fetchStudyHubWeather(studyHubWeatherLocation, true);
        }
    }, 30 * 60 * 1000);
}

// ---------- ADDED STYLES: scoped only to new components ----------
(function addStudyHubEnhancementStyles() {
    if (typeof document === "undefined" || !document.head || document.getElementById("studyhub-enhancement-styles")) return;
    const style = document.createElement("style");
    style.id = "studyhub-enhancement-styles";
    style.textContent = `
        .studyhub-date-label { display:block; font-size:1.12rem; font-weight:750; line-height:1.4; }
        .studyhub-weather-mount { width:100%; margin:0 0 18px; }
        .studyhub-weather-panel { width:100%; box-sizing:border-box; padding:16px; border:1px solid var(--border-color, rgba(128,128,128,.2)); border-radius:14px; background:var(--card-bg, var(--panel-bg, transparent)); }
        .studyhub-weather-current { display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; }
        .studyhub-weather-kicker { font-size:.72rem; letter-spacing:.08em; opacity:.7; font-weight:700; }
        .studyhub-weather-now { display:flex; align-items:center; gap:10px; margin-top:5px; }
        .studyhub-weather-now > span:first-child { font-size:1.8rem; }
        .studyhub-weather-now strong { font-size:1.8rem; }
        .studyhub-weather-metrics { display:flex; flex-wrap:wrap; gap:8px 14px; font-size:.86rem; opacity:.85; }
        .studyhub-weather-refresh { border:1px solid var(--border-color, #888); border-radius:9px; padding:7px 11px; background:transparent; color:inherit; cursor:pointer; font-size:1.1rem; }
        .studyhub-weather-actions { display:flex; align-items:center; gap:8px; }
        .studyhub-weather-location { border:1px solid var(--border-color, #888); border-radius:9px; padding:7px 10px; background:transparent; color:inherit; cursor:pointer; font:inherit; font-size:.82rem; }
        .studyhub-weather-week { display:grid; grid-template-columns:repeat(7,minmax(72px,1fr)); gap:8px; margin-top:14px; overflow-x:auto; }
        .studyhub-weather-day { min-width:0; padding:10px 6px; border:1px solid var(--border-color, rgba(128,128,128,.18)); border-radius:10px; display:flex; align-items:center; flex-direction:column; gap:5px; text-align:center; }
        .studyhub-weather-day strong { font-size:.88rem; }
        .studyhub-weather-icon { font-size:1.4rem; }
        .studyhub-weather-range { font-weight:700; font-size:.84rem; white-space:nowrap; }
        .studyhub-weather-day small,.studyhub-weather-credit { font-size:.72rem; opacity:.7; }
        .studyhub-weather-credit { display:block; margin-top:10px; }
        .studyhub-weather-status { padding:15px; border:1px solid var(--border-color, rgba(128,128,128,.2)); border-radius:12px; display:grid; gap:9px; }
        .studyhub-weather-search { display:flex; flex-wrap:wrap; gap:8px; }
        .studyhub-weather-search input { flex:1 1 190px; min-width:140px; }
        .studyhub-manager-form { display:grid; gap:12px; margin:12px 0 18px; }
        .studyhub-manager-form label,.studyhub-profile-modal label { display:grid; gap:6px; font-weight:600; }
        .studyhub-form-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        .studyhub-profile-control { position:relative; display:inline-flex; align-items:center; margin-inline-start:10px; z-index:100; }
        .studyhub-profile-button { display:inline-flex; align-items:center; gap:8px; border:1px solid var(--border-color, rgba(128,128,128,.25)); border-radius:999px; background:var(--card-bg, transparent); color:inherit; padding:5px 10px 5px 5px; cursor:pointer; font:inherit; }
        .studyhub-profile-initials,.studyhub-profile-photo { width:32px; height:32px; flex:0 0 32px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; object-fit:cover; background:var(--accent-color, #6657d9); color:#fff; font-weight:700; }
        .studyhub-profile-name { max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .studyhub-profile-menu { position:absolute; top:calc(100% + 9px); right:0; width:220px; padding:8px; background:var(--card-bg, #fff); color:var(--text-color, inherit); border:1px solid var(--border-color, rgba(128,128,128,.25)); border-radius:12px; box-shadow:0 14px 36px rgba(0,0,0,.16); }
        .studyhub-profile-menu[hidden] { display:none; }
        .studyhub-profile-menu button { display:block; width:100%; padding:10px; text-align:left; border:0; border-radius:8px; color:inherit; background:transparent; cursor:pointer; font:inherit; }
        .studyhub-profile-menu button:hover { background:rgba(128,128,128,.12); }
        .studyhub-profile-menu .studyhub-logout-button { color:#c0392b; }
        .studyhub-profile-summary { display:flex; align-items:center; gap:9px; padding:8px 6px 12px; border-bottom:1px solid var(--border-color, rgba(128,128,128,.2)); margin-bottom:5px; }
        .studyhub-profile-summary div { display:grid; min-width:0; }
        .studyhub-profile-summary small,.studyhub-profile-hint { opacity:.7; overflow-wrap:anywhere; font-size:.78rem; }
        .studyhub-modal-backdrop { position:fixed; inset:0; z-index:9999; display:grid; place-items:center; padding:16px; background:rgba(0,0,0,.55); }
        .studyhub-profile-modal { width:min(440px,100%); max-height:90vh; overflow:auto; display:grid; gap:13px; padding:22px; border-radius:16px; background:var(--card-bg, #fff); color:var(--text-color, #222); box-shadow:0 20px 60px rgba(0,0,0,.25); position:relative; }
        .studyhub-modal-close { position:absolute; top:10px; right:12px; border:0; background:transparent; color:inherit; font-size:1.5rem; cursor:pointer; }
        @media(max-width:700px) { .studyhub-weather-week { grid-template-columns:repeat(7,82px); } .studyhub-form-grid { grid-template-columns:1fr; } .studyhub-profile-name { display:none; } }
    `;
    document.head.appendChild(style);
})();

// The profile button sits beside the existing global search in the existing navbar.
setupStudyHubProfileControl();

// =====================================
// INITIAL PAGE
// =====================================

let savedTheme = "purple";
try {
    const storedTheme = localStorage.getItem("studyhub_theme_v1");
    if (storedTheme && themes.includes(storedTheme)) savedTheme = storedTheme;
} catch (error) {
    console.warn("Theme preference could not be loaded:", error);
}

applyTheme(savedTheme);

renderPage("dashboard");

initializeNotesDatabase();

startCalendarReminderChecker();


// =====================================
// STUDYHUB FINAL FIXES
// Online Quiz API, Projects page, Wake Lock,
// single profile control and dashboard weather.
// Existing app shell and other modules are preserved.
// =====================================

// ---------- FIX: SINGLE, ACCESSIBLE PROFILE CONTROL ----------
(function normalizeStudyHubProfileControl() {
    const controls = Array.from(document.querySelectorAll(".studyhub-profile-control"));
    controls.slice(1).forEach(control => control.remove());
    const modalRoots = Array.from(document.querySelectorAll("#studyHubProfileModalRoot"));
    modalRoots.slice(1).forEach(root => root.remove());
})();

const studyHubOriginalProfileRenderFinal = renderStudyHubProfileControl;
renderStudyHubProfileControl = function () {
    studyHubOriginalProfileRenderFinal();
    const button = document.getElementById("studyHubProfileButton");
    const menu = document.getElementById("studyHubProfileMenu");
    if (button) button.setAttribute("aria-expanded", String(Boolean(studyHubProfileMenuOpen)));
    if (menu) menu.hidden = !studyHubProfileMenuOpen;
};

// ---------- FIX: RELIABLE SCREEN WAKE LOCK ----------
// Screen Wake Lock needs a secure context (HTTPS or localhost) and a visible tab.
let studyHubWakeLockStatusMessage = "Timer start karne par screen awake rakhne ki request hogi.";

function updateStudyHubWakeStatus() {
    const status = document.getElementById("studyHubWakeLockStatus");
    if (!status) return;

    if (!studyTimerState?.isRunning) {
        studyHubWakeLockStatusMessage = "Timer start karne par screen awake rakhne ki request hogi.";
    } else if (!window.isSecureContext) {
        studyHubWakeLockStatusMessage = "Screen lock rokne ke liye app ko HTTPS ya isi computer par localhost se kholo.";
    } else if (!navigator.wakeLock?.request) {
        studyHubWakeLockStatusMessage = "Is browser mein Screen Wake Lock supported nahi hai. Browser update karo.";
    } else if (document.visibilityState !== "visible") {
        studyHubWakeLockStatusMessage = "Timer background mein chal raha hai. Tab par wapas aate hi screen awake request hogi.";
    } else if (studyHubScreenWakeLock && !studyHubScreenWakeLock.released) {
        studyHubWakeLockStatusMessage = "";
    } else {
        studyHubWakeLockStatusMessage = "Screen awake permission request ho rahi hai…";
    }
    status.textContent = studyHubWakeLockStatusMessage;
};

acquireStudyHubScreenWakeLock = async function () {
    if (!studyTimerState?.isRunning) return false;
    if (!window.isSecureContext || typeof navigator === "undefined" || !navigator.wakeLock?.request) {
        updateStudyHubWakeStatus();
        return false;
    }
    if (document.visibilityState !== "visible" || studyHubWakeLockRequestInProgress) {
        updateStudyHubWakeStatus();
        return false;
    }
    if (studyHubScreenWakeLock && !studyHubScreenWakeLock.released) {
        updateStudyHubWakeStatus();
        return true;
    }

    studyHubWakeLockRequestInProgress = true;
    try {
        const lock = await navigator.wakeLock.request("screen");
        studyHubScreenWakeLock = lock;
        lock.addEventListener("release", () => {
            if (studyHubScreenWakeLock === lock) studyHubScreenWakeLock = null;
            updateStudyHubWakeStatus();
        }, { once: true });
        updateStudyHubWakeStatus();
        return true;
    } catch (error) {
        studyHubScreenWakeLock = null;
        console.warn("Screen Wake Lock request failed:", error);
        updateStudyHubWakeStatus();
        return false;
    } finally {
        studyHubWakeLockRequestInProgress = false;
    }
};

releaseStudyHubScreenWakeLock = async function () {
    const lock = studyHubScreenWakeLock;
    studyHubScreenWakeLock = null;
    if (lock && !lock.released) {
        try { await lock.release(); }
        catch (error) { console.warn("Screen Wake Lock release failed:", error); }
    }
    updateStudyHubWakeStatus();
};

const studyHubOriginalRenderTimerFinal = renderTimerPage;
renderTimerPage = function () {
    let html = studyHubOriginalRenderTimerFinal();
    const statusStart = html.indexOf('id="timerStatus"');
    const statusEnd = statusStart >= 0 ? html.indexOf("</p>", statusStart) : -1;
    if (statusEnd >= 0 && !html.includes('id="studyHubWakeLockStatus"')) {
        html = html.slice(0, statusEnd + 4) +
            '<small id="studyHubWakeLockStatus" class="studyhub-wake-status" role="status" aria-live="polite"></small>' +
            html.slice(statusEnd + 4);
    }
    return html;
};

// Re-acquire after tab/window focus returns. Browsers release screen locks while hidden.
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && studyTimerState?.isRunning) {
        acquireStudyHubScreenWakeLock();
    } else if (document.visibilityState !== "visible") {
        studyHubScreenWakeLock = null;
    }
    updateStudyHubWakeStatus();
});
if (typeof window.addEventListener === "function") {
    window.addEventListener("focus", () => {
        if (studyTimerState?.isRunning) acquireStudyHubScreenWakeLock();
        updateStudyHubWakeStatus();
    });
    window.addEventListener("pageshow", () => {
        if (studyTimerState?.isRunning) acquireStudyHubScreenWakeLock();
        updateStudyHubWakeStatus();
    });
}

// ---------- REPLACE QUIZ MANUAL-ADD UI WITH LIVE ONLINE QUESTIONS ----------
const STUDYHUB_OPENTDB_RATE_KEY = "studyhub_opentdb_last_request_v1";
let studyHubOpenTDBCategories = [];
let studyHubOpenTDBCategoriesPromise = null;
let studyHubOpenTDBError = "";
let studyHubOpenTDBLastSettings = { categoryId: "", categoryName: "Any Category", difficulty: "any", amount: 10 };

function decodeStudyHubOpenTDB(value) {
    try { return decodeURIComponent(String(value ?? "")).replace(/\u00ad/g, ""); }
    catch (_) { return String(value ?? ""); }
}

async function waitForStudyHubOpenTDBRateLimit() {
    let last = 0;
    try { last = Number(localStorage.getItem(STUDYHUB_OPENTDB_RATE_KEY)) || 0; } catch (_) {}
    const wait = Math.max(0, 5200 - (Date.now() - last));
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
    try { localStorage.setItem(STUDYHUB_OPENTDB_RATE_KEY, String(Date.now())); } catch (_) {}
}

async function requestStudyHubOpenTDB(url) {
    await waitForStudyHubOpenTDBRateLimit();
    const response = await fetch(url, { method: "GET", headers: { Accept: "application/json" } });
    let data;
    try { data = await response.json(); }
    catch (_) { throw new Error("Quiz API ka response samajh nahi aaya."); }
    if (!response.ok) throw new Error(`Quiz API error (${response.status}). Thodi der baad try karo.`);
    if (typeof data.response_code === "number" && data.response_code !== 0) {
        const messages = {
            1: "Is category/difficulty mein abhi questions available nahi hain. Category badal kar try karo.",
            2: "Quiz filter invalid hai. Dobara try karo.",
            3: "Quiz session token issue hua. Dobara try karo.",
            4: "Is session ke questions khatam ho gaye. Dobara try karo.",
            5: "Quiz server busy hai. 5 seconds ruk kar dobara try karo."
        };
        throw new Error(messages[data.response_code] || "Quiz questions load nahi hue.");
    }
    return data;
}

async function loadStudyHubOpenTDBCategories() {
    if (studyHubOpenTDBCategories.length) return studyHubOpenTDBCategories;
    if (studyHubOpenTDBCategoriesPromise) return studyHubOpenTDBCategoriesPromise;
    studyHubOpenTDBCategoriesPromise = (async () => {
        try {
            const data = await requestStudyHubOpenTDB("https://opentdb.com/api_category.php");
            studyHubOpenTDBCategories = Array.isArray(data.trivia_categories) ? data.trivia_categories : [];
            studyHubOpenTDBError = "";
        } catch (error) {
            studyHubOpenTDBError = error.message || "Quiz categories load nahi hui.";
            console.warn("Open Trivia categories error:", error);
        } finally {
            studyHubOpenTDBCategoriesPromise = null;
        }
        if (currentPage === "quiz" && !quizState.started) {
            const root = document.getElementById("quizWorkspace");
            if (root) root.innerHTML = renderQuizIntro();
        }
        return studyHubOpenTDBCategories;
    })();
    return studyHubOpenTDBCategoriesPromise;
}

renderQuizIntro = function () {
    const categoryOptions = studyHubOpenTDBCategories.map(category =>
        `<option value="${Number(category.id)}">${escapeHTML(category.name)}</option>`
    ).join("");
    const attempts = quizAttempts.length;
    const best = attempts.length ? Math.max(...attempts.map(item => Number(item.percent) || 0)) : 0;
    return `
        <div class="panel">
            <span class="badge">LIVE ONLINE QUIZ</span>
            <h3 class="panel-title" style="margin-top:14px">Practice with Online Questions</h3>
            <p class="panel-description">Questions aur options Open Trivia Database se internet par load honge. Category, difficulty aur question count select karo.</p>
            <div class="studyhub-form-grid">
                <label>Category
                    <select id="quizCategory" class="task-filter-select">
                        <option value="">Any Category</option>${categoryOptions}
                    </select>
                </label>
                <label>Difficulty
                    <select id="quizDifficulty" class="task-filter-select">
                        <option value="any">Any Difficulty</option>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                    </select>
                </label>
                <label>Questions
                    <select id="quizAmount" class="task-filter-select">
                        <option value="5">5 Questions</option>
                        <option value="10" selected>10 Questions</option>
                        <option value="15">15 Questions</option>
                        <option value="20">20 Questions</option>
                    </select>
                </label>
            </div>
            <div class="topic-actions" style="margin-top:14px">
                <button class="primary-btn" type="button" data-quiz-action="start">Load Online Quiz</button>
            </div>
            <p class="quiz-feedback" id="studyHubOnlineQuizMessage" role="status">${escapeHTML(studyHubOpenTDBError || (studyHubOpenTDBCategories.length ? "Categories ready. Start quiz jab chaaho." : "Online categories load ho rahi hain…"))}</p>
            <small class="studyhub-api-credit">Question source: Open Trivia Database · Internet required · Max 20 questions per round.</small>
        </div>
        <div class="stats-grid" style="margin-top:16px">
            <div class="stat-card"><p>Online Question Bank</p><h2>Live</h2></div>
            <div class="stat-card"><p>Quiz Attempts</p><h2>${attempts}</h2></div>
            <div class="stat-card"><p>Best Score</p><h2>${best}%</h2></div>
        </div>
        <div class="panel">
            <h3 class="panel-title">Recent Quiz Attempts</h3>
            ${attempts ? quizAttempts.slice(0, 5).map(item => `
                <div class="list-item"><div class="item-info"><strong>${escapeHTML(item.category)}</strong><small>${escapeHTML(new Date(item.date).toLocaleString("en-IN"))}</small></div><span class="badge">${item.score}/${item.total} · ${item.percent}%</span></div>
            `).join("") : `<p class="empty-state">Abhi koi quiz attempt nahi hua.</p>`}
        </div>
    `;
};

renderQuizPage = function () {
    const attempts = quizAttempts.length;
    const best = attempts.length ? Math.max(...quizAttempts.map(item => Number(item.percent) || 0)) : 0;
    return `
        <div class="stats-grid">
            <div class="stat-card"><p>Question Source</p><h2>Online</h2></div>
            <div class="stat-card"><p>Attempts</p><h2>${attempts}</h2></div>
            <div class="stat-card"><p>Best Accuracy</p><h2>${best}%</h2></div>
        </div>
        <div id="quizWorkspace">${quizState.started ? renderQuizSession() : renderQuizIntro()}</div>
    `;
};

startStudyHubQuiz = async function () {
    const categorySelect = document.getElementById("quizCategory");
    const difficultySelect = document.getElementById("quizDifficulty");
    const amountSelect = document.getElementById("quizAmount");
    const settings = {
        categoryId: categorySelect?.value || studyHubOpenTDBLastSettings.categoryId || "",
        categoryName: categorySelect?.selectedOptions?.[0]?.textContent || studyHubOpenTDBLastSettings.categoryName || "Any Category",
        difficulty: difficultySelect?.value || studyHubOpenTDBLastSettings.difficulty || "any",
        amount: Math.min(20, Math.max(5, Number(amountSelect?.value || studyHubOpenTDBLastSettings.amount || 10)))
    };
    studyHubOpenTDBLastSettings = settings;
    const root = document.getElementById("quizWorkspace");
    if (root) root.innerHTML = `<div class="panel"><h3 class="panel-title">Loading online questions…</h3><p class="page-subtitle">Internet se questions aur options aa rahe hain. Thoda wait karo.</p></div>`;

    try {
        const params = new URLSearchParams({ amount: String(settings.amount), type: "multiple", encode: "url3986" });
        if (settings.categoryId) params.set("category", settings.categoryId);
        if (settings.difficulty !== "any") params.set("difficulty", settings.difficulty);
        const data = await requestStudyHubOpenTDB(`https://opentdb.com/api.php?${params.toString()}`);
        if (!Array.isArray(data.results) || !data.results.length) throw new Error("Is filter mein questions nahi mile. Category ya difficulty badal kar try karo.");

        const questions = data.results.map(item => {
            const correct = decodeStudyHubOpenTDB(item.correct_answer);
            const options = [...(item.incorrect_answers || []).map(decodeStudyHubOpenTDB), correct];
            for (let i = options.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [options[i], options[j]] = [options[j], options[i]];
            }
            return {
                category: decodeStudyHubOpenTDB(item.category || settings.categoryName),
                q: decodeStudyHubOpenTDB(item.question),
                options,
                answer: options.indexOf(correct),
                explain: `Correct answer: ${correct}`
            };
        }).filter(item => item.options.length === 4 && item.answer >= 0);

        if (!questions.length) throw new Error("Online questions ka format valid nahi tha. Dobara try karo.");
        quizState = {
            started: true,
            category: settings.categoryName || "Mixed Category",
            questions,
            index: 0,
            score: 0,
            answered: false,
            selectedIndex: null,
            completed: false
        };
        if (root) root.innerHTML = renderQuizSession();
    } catch (error) {
        console.warn("Online quiz load error:", error);
        studyHubOpenTDBError = error.message || "Online quiz load nahi hua.";
        quizState.started = false;
        quizState.completed = false;
        if (root) root.innerHTML = renderQuizIntro();
        const message = document.getElementById("studyHubOnlineQuizMessage");
        if (message) message.textContent = studyHubOpenTDBError;
    }
};

// ---------- REPLACE PROGRESS PAGE WITH PROJECTS ----------
const STUDYHUB_PROJECTS_STORAGE_KEY = "studyhub_projects_v1";
let studyHubProjects = readStudyHubStorage(STUDYHUB_PROJECTS_STORAGE_KEY, []);
if (!Array.isArray(studyHubProjects)) studyHubProjects = [];
let studyHubEditingProjectId = null;

function saveStudyHubProjects() {
    if (!writeStudyHubStorage(STUDYHUB_PROJECTS_STORAGE_KEY, studyHubProjects)) {
        alert("Project save nahi hua. Browser storage check karo.");
        return false;
    }
    return true;
}

function renderProjectsPage() {
    const projects = studyHubProjects.map(project => `
        <article class="panel" data-searchable>
            <div class="calendar-heading-row">
                <div><span class="badge">${escapeHTML(project.status || "Planning")}</span><h3 class="panel-title" style="margin-top:8px">${escapeHTML(project.title)}</h3></div>
                <div class="topic-actions">
                    <button class="action-btn" type="button" data-project-action="edit" data-project-id="${escapeHTML(project.id)}">Edit</button>
                    <button class="action-btn delete-btn" type="button" data-project-action="delete" data-project-id="${escapeHTML(project.id)}">Delete</button>
                </div>
            </div>
            <p class="panel-description">${escapeHTML(project.description || "No description added.")}</p>
            <div class="progress-info"><span>Technology</span><strong>${escapeHTML(project.stack || "Not specified")}</strong></div>
            <div class="progress-info"><span>Target date</span><strong>${escapeHTML(project.dueDate || "Not set")}</strong></div>
            ${project.url ? `<a class="action-btn" href="${escapeHTML(project.url)}" target="_blank" rel="noopener noreferrer">Open Project ↗</a>` : ""}
        </article>
    `).join("");

    return `
        <div class="stats-grid">
            <div class="stat-card"><p>Total Projects</p><h2>${studyHubProjects.length}</h2></div>
            <div class="stat-card"><p>In Progress</p><h2>${studyHubProjects.filter(item => item.status === "In Progress").length}</h2></div>
            <div class="stat-card"><p>Completed</p><h2>${studyHubProjects.filter(item => item.status === "Completed").length}</h2></div>
        </div>
        <div class="panel" id="studyHubProjectManager">
            <div class="calendar-heading-row"><div><h3 class="panel-title">Project Manager</h3><p class="panel-description">Apne portfolio aur practice projects track karo.</p></div><span class="badge">${studyHubProjects.length} Projects</span></div>
            <form id="studyHubProjectForm" class="studyhub-manager-form">
                <input type="hidden" name="projectId" id="studyHubProjectId" value="">
                <label>Project name<input class="task-filter-input" name="title" id="studyHubProjectTitle" maxlength="100" required placeholder="e.g. WorkPilot AI"></label>
                <label>Description<textarea class="task-filter-input" name="description" id="studyHubProjectDescription" rows="3" maxlength="500" placeholder="Project ka purpose aur features"></textarea></label>
                <div class="studyhub-form-grid">
                    <label>Tech stack<input class="task-filter-input" name="stack" id="studyHubProjectStack" maxlength="160" placeholder="HTML, CSS, JavaScript"></label>
                    <label>Status<select class="task-filter-select" name="status" id="studyHubProjectStatus"><option>Planning</option><option>In Progress</option><option>On Hold</option><option>Completed</option></select></label>
                </div>
                <div class="studyhub-form-grid">
                    <label>Target date<input class="task-filter-input" name="dueDate" id="studyHubProjectDueDate" type="date"></label>
                    <label>Project URL<input class="task-filter-input" name="url" id="studyHubProjectUrl" type="url" maxlength="1000" placeholder="https://..."></label>
                </div>
                <div class="topic-actions"><button class="primary-btn" type="submit" id="studyHubProjectSubmit">Add Project</button><button class="action-btn" type="button" id="studyHubProjectCancel" hidden>Cancel Edit</button></div>
            </form>
        </div>
        <div class="resource-grid">${projects || `<div class="empty-syllabus"><h3>No Projects Yet</h3><p>Upar form se apna pehla project add karo.</p></div>`}</div>
    `;
}

// Keep the same sidebar route (progress) but rename it to Projects.
pages.progress.title = "Projects";
pages.progress.subtitle = "Plan, build and track your development projects.";
renderProgressPage = renderProjectsPage;

navItems.forEach(item => {
    if (item.dataset.page !== "progress") return;
    item.setAttribute("aria-label", "Projects");
    const labels = Array.from(item.querySelectorAll("span")).filter(span => !span.classList.contains("nav-icon") && !span.classList.contains("nav-icon-wrapper"));
    if (labels.length) labels[labels.length - 1].textContent = "Projects";
    else {
        const textNode = Array.from(item.childNodes || []).find(node => node.nodeType === 3 && node.textContent.trim());
        if (textNode) textNode.textContent = " Projects";
    }
});

pageContent.addEventListener("submit", event => {
    if (event.target.id !== "studyHubProjectForm") return;
    event.preventDefault();
    const data = new FormData(event.target);
    const title = String(data.get("title") || "").trim();
    const urlText = String(data.get("url") || "").trim();
    if (!title) return;
    if (urlText) {
        try {
            const parsed = new URL(urlText);
            if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid protocol");
        } catch (_) { alert("Project URL mein valid http/https link enter karo."); return; }
    }
    const id = String(data.get("projectId") || "");
    const project = {
        id: id || createSyllabusId("project"),
        title,
        description: String(data.get("description") || "").trim(),
        stack: String(data.get("stack") || "").trim(),
        status: String(data.get("status") || "Planning"),
        dueDate: String(data.get("dueDate") || ""),
        url: urlText,
        updatedAt: new Date().toISOString()
    };
    if (id) {
        const index = studyHubProjects.findIndex(item => item.id === id);
        if (index < 0) return;
        studyHubProjects[index] = project;
    } else {
        studyHubProjects.unshift(project);
    }
    if (!saveStudyHubProjects()) return;
    studyHubEditingProjectId = null;
    renderPage("progress");
});

pageContent.addEventListener("click", event => {
    const button = event.target.closest("[data-project-action], #studyHubProjectCancel");
    if (!button || currentPage !== "progress") return;
    if (button.id === "studyHubProjectCancel") {
        studyHubEditingProjectId = null;
        renderPage("progress");
        return;
    }
    const id = button.dataset.projectId;
    const action = button.dataset.projectAction;
    const project = studyHubProjects.find(item => item.id === id);
    if (!project) return;
    if (action === "delete") {
        if (!confirm(`Delete project "${project.title}"?`)) return;
        studyHubProjects = studyHubProjects.filter(item => item.id !== id);
        saveStudyHubProjects();
        renderPage("progress");
    } else if (action === "edit") {
        studyHubEditingProjectId = id;
        const fields = {
            studyHubProjectId: project.id,
            studyHubProjectTitle: project.title,
            studyHubProjectDescription: project.description || "",
            studyHubProjectStack: project.stack || "",
            studyHubProjectStatus: project.status || "Planning",
            studyHubProjectDueDate: project.dueDate || "",
            studyHubProjectUrl: project.url || ""
        };
        Object.entries(fields).forEach(([fieldId, value]) => {
            const field = document.getElementById(fieldId);
            if (field) field.value = value;
        });
        const submit = document.getElementById("studyHubProjectSubmit");
        if (submit) submit.textContent = "Update Project";
        const cancel = document.getElementById("studyHubProjectCancel");
        if (cancel) cancel.hidden = false;
        document.getElementById("studyHubProjectManager")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
});

// Dashboard already contains learning progress; rename its former report link.
const studyHubOriginalDashboardFinal = renderDashboardPage;
renderDashboardPage = function () {
    return studyHubOriginalDashboardFinal().replace("Detailed report", "View Projects");
};

// ---------- DASHBOARD WEATHER: current browser location ----------
// Geolocation only works on HTTPS or localhost in modern browsers.
// Keep the existing Open-Meteo seven-day forecast and request a fresher location fix.
const studyHubOriginalRequestWeatherByLocation = requestStudyHubWeatherByLocation;
requestStudyHubWeatherByLocation = function (force = false) {
    if (studyHubWeatherLocation && Number.isFinite(Number(studyHubWeatherLocation.latitude))) {
        return fetchStudyHubWeather(studyHubWeatherLocation, force);
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
        renderStudyHubWeatherLocationPrompt("Current location ke liye browser location permission chahiye. City search bhi kar sakte ho.");
        return;
    }
    if (studyHubWeatherPermissionRequested && !force) {
        renderStudyHubWeatherLocationPrompt();
        return;
    }
    studyHubWeatherPermissionRequested = true;
    renderStudyHubWeatherLoading("Current location detect ho rahi hai…");
    navigator.geolocation.getCurrentPosition(position => {
        studyHubWeatherLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            name: "Your current location"
        };
        writeStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, studyHubWeatherLocation);
        studyHubWeatherLoadedAt = 0;
        fetchStudyHubWeather(studyHubWeatherLocation, true);
    }, error => {
        const message = error.code === 1
            ? "Location permission blocked hai. Browser address bar se Location = Allow karo, phir Use My Location dabao."
            : "Current location nahi mil payi. Location/GPS on karo ya city search karo.";
        renderStudyHubWeatherLocationPrompt(message);
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5 * 60 * 1000 });
};

// ---------- FINAL RENDER HOOKS ----------
const studyHubRenderPageBeforeFinalFix = renderPage;
renderPage = function (pageName) {
    studyHubRenderPageBeforeFinalFix(pageName);
    if (pageName === "quiz") {
        loadStudyHubOpenTDBCategories();
    }
    if (pageName === "timer") {
        updateStudyHubWakeStatus();
        if (studyTimerState?.isRunning) acquireStudyHubScreenWakeLock();
    }
};

// Scoped styles only for the added controls; original app layout remains intact.
(function addStudyHubFinalFixStyles() {
    if (!document.head || document.getElementById("studyhub-final-fix-styles")) return;
    const style = document.createElement("style");
    style.id = "studyhub-final-fix-styles";
    style.textContent = `
        .studyhub-wake-status { display:block; margin-top:8px; font-size:.78rem; line-height:1.45; opacity:.78; }
        .studyhub-api-credit { display:block; margin-top:10px; opacity:.7; font-size:.75rem; }
        .studyhub-weather-actions { display:flex; align-items:center; gap:8px; }
        .studyhub-weather-location { border:1px solid var(--border-color, #888); border-radius:9px; padding:7px 10px; background:transparent; color:inherit; cursor:pointer; font:inherit; font-size:.82rem; }
        #studyHubProjectManager { margin-bottom:18px; }
        #studyHubProjectForm textarea { width:100%; box-sizing:border-box; min-height:76px; resize:vertical; }
        #studyHubProjectManager .topic-actions { display:flex; flex-wrap:wrap; gap:8px; }
    `;
    document.head.appendChild(style);
})();

// Keep exactly one profile menu and refresh the accessible expanded state.
(function finalProfileCleanup() {
    const controls = Array.from(document.querySelectorAll(".studyhub-profile-control"));
    controls.slice(1).forEach(control => control.remove());
    const button = document.getElementById("studyHubProfileButton");
    if (button) button.setAttribute("aria-expanded", String(Boolean(studyHubProfileMenuOpen)));
})();

// Re-render once after route names and page handlers have been updated.
if (currentPage === "dashboard") renderPage("dashboard");
// ---------- PROFILE NAVBAR: GUEST / LOGIN / PHOTO / LOGOUT ----------
// This patch only changes the existing profile control and its menu.
let studyHubChoosePhotoAfterLogin = false;

const studyHubProfileRenderBeforeGuestPatch = renderStudyHubProfileControl;
renderStudyHubProfileControl = function () {
    const button = document.getElementById("studyHubProfileButton");
    const menu = document.getElementById("studyHubProfileMenu");
    if (!button || !menu) {
        studyHubProfileRenderBeforeGuestPatch();
        return;
    }

    if (studyHubSignedIn && studyHubProfile) {
        const avatar = studyHubProfile.photo
            ? `<img src="${studyHubProfile.photo}" alt="Profile photo" class="studyhub-profile-photo">`
            : `<span class="studyhub-profile-user-icon" aria-hidden="true">&#128100;</span>`;
        button.innerHTML = `${avatar}<span class="studyhub-profile-name">${escapeHTML(studyHubProfile.name || "Profile")}</span><span aria-hidden="true">▾</span>`;
        button.setAttribute("aria-label", "Open profile menu");
        menu.innerHTML = `
            <div class="studyhub-profile-summary">${avatar}<div><strong>${escapeHTML(studyHubProfile.name || "User")}</strong><small>${escapeHTML(studyHubProfile.email || "Local profile")}</small></div></div>
            <button type="button" data-profile-action="edit">Edit Profile</button>
            <button type="button" data-profile-action="photo">Change Profile Photo</button>
            ${studyHubProfile.photo ? `<button type="button" data-profile-action="remove-photo">Remove Photo</button>` : ""}
            <button type="button" class="studyhub-logout-button" data-profile-action="logout">Logout</button>
        `;
    } else {
        button.innerHTML = `<span class="studyhub-profile-guest-label">Guest</span><span aria-hidden="true">▾</span>`;
        button.setAttribute("aria-label", "Guest account menu");
        menu.innerHTML = `
            <div class="studyhub-profile-guest-heading">You are browsing as Guest</div>
            <button type="button" data-profile-action="login">Login / Create Profile</button>
            <button type="button" data-profile-action="guest-photo">Add Profile Photo</button>
            <button type="button" class="studyhub-logout-button" disabled aria-disabled="true">Logout</button>
        `;
    }
    menu.hidden = !studyHubProfileMenuOpen;
    button.setAttribute("aria-expanded", String(Boolean(studyHubProfileMenuOpen)));
};

// Guest photo selection first asks the user to sign in; after login the file picker opens.
document.addEventListener("click", event => {
    const action = event.target.closest?.('[data-profile-action="guest-photo"]');
    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    studyHubProfileMenuOpen = false;
    studyHubChoosePhotoAfterLogin = true;
    renderStudyHubProfileControl();
    openStudyHubProfileModal();
}, true);

// The original submit handler saves the local profile first. This listener then opens photo selection.
document.addEventListener("submit", event => {
    if (event.target.id !== "studyHubProfileForm" || !studyHubChoosePhotoAfterLogin) return;
    // The original submit listener runs before this one and sets studyHubSignedIn on valid input.
    if (studyHubSignedIn && studyHubProfile) {
        studyHubChoosePhotoAfterLogin = false;
        document.getElementById("studyHubProfilePhotoInput")?.click();
    }
});

// Remove the old static navbar identity only when it is an exact standalone label.
(function removeOldStaticNavbarProfile() {
    const nav = document.querySelector(".navbar, .topbar, .top-navbar, header");
    if (!nav) return;
    nav.querySelectorAll("*").forEach(node => {
        if (node.children.length === 0 && ["Student", "SK"].includes((node.textContent || "").trim())) {
            node.remove();
        }
        if (node.tagName === "IMG" && /^(SK|SK DP)$/i.test(`${node.getAttribute("alt") || ""} ${node.getAttribute("title") || ""}`.trim())) {
            node.remove();
        }
    });
})();

(function addGuestProfileStyles() {
    if (document.getElementById("studyHubGuestProfileStyles")) return;
    const style = document.createElement("style");
    style.id = "studyHubGuestProfileStyles";
    style.textContent = `
        .studyhub-profile-guest-label { font-weight: 600; padding: 0 5px; }
        .studyhub-profile-guest-heading { padding: 10px 9px 12px; font-size: .85rem; opacity: .75; border-bottom: 1px solid var(--border-color, rgba(128,128,128,.2)); margin-bottom: 5px; }
        .studyhub-profile-menu button:disabled { opacity: .4; cursor: not-allowed; }
        .studyhub-profile-user-icon { width:32px; height:32px; flex:0 0 32px; display:inline-flex; align-items:center; justify-content:center; border-radius:50%; background:var(--accent-color, #6657d9); color:#fff; font-size:19px; }
    `;
    document.head.appendChild(style);
})();

renderStudyHubProfileControl();

// ============================================================
// STUDYHUB STEP 2 PATCH
// Navbar profile dropdown/theme alignment + logout warning
// Dashboard weather: reverse-geocoded area name + global search
// No other app sections are changed.
// ============================================================

(function studyHubProfileNavbarStep2() {
    const profileControl = document.getElementById("studyHubProfileControl");
    const profileButton = document.getElementById("studyHubProfileButton");
    const profileMenu = document.getElementById("studyHubProfileMenu");
    const themeButton = document.getElementById("themeToggle");

    // Keep the theme and profile buttons together in the same navbar group.
    if (themeButton && profileControl) {
        let group = document.getElementById("studyHubThemeProfileGroup");
        if (!group) {
            group = document.createElement("div");
            group.id = "studyHubThemeProfileGroup";
            group.className = "studyhub-theme-profile-group";
            const originalParent = themeButton.parentElement;
            if (originalParent) {
                originalParent.insertBefore(group, themeButton);
                group.appendChild(themeButton);
            }
        }
        if (group && profileControl.parentElement !== group) group.appendChild(profileControl);
        profileControl.style.marginInlineStart = "0";
    }

    function positionProfileMenu() {
        const button = document.getElementById("studyHubProfileButton");
        const menu = document.getElementById("studyHubProfileMenu");
        if (!button || !menu || !studyHubProfileMenuOpen) return;

        menu.hidden = false;
        menu.style.position = "fixed";
        menu.style.right = "auto";
        menu.style.zIndex = "2147483000";

        const rect = button.getBoundingClientRect();
        const width = Math.max(220, Math.min(280, window.innerWidth - 24));
        menu.style.width = `${width}px`;
        const measuredHeight = Math.min(menu.scrollHeight || 260, window.innerHeight - 24);
        let left = Math.min(Math.max(12, rect.right - width), window.innerWidth - width - 12);
        let top = rect.bottom + 8;
        if (top + measuredHeight > window.innerHeight - 12) {
            top = Math.max(12, rect.top - measuredHeight - 8);
        }
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
        menu.style.maxHeight = `${Math.max(120, window.innerHeight - 24)}px`;
    }

    const profileRenderBeforeStep2 = renderStudyHubProfileControl;
    renderStudyHubProfileControl = function () {
        profileRenderBeforeStep2();
        const button = document.getElementById("studyHubProfileButton");
        const menu = document.getElementById("studyHubProfileMenu");
        if (button) {
            button.setAttribute("aria-haspopup", "true");
            button.setAttribute("aria-controls", "studyHubProfileMenu");
            button.setAttribute("aria-expanded", String(Boolean(studyHubProfileMenuOpen)));
        }
        if (menu) {
            menu.hidden = !studyHubProfileMenuOpen;
            if (studyHubProfileMenuOpen) positionProfileMenu();
            else {
                menu.style.left = "";
                menu.style.top = "";
            }
        }
    };

    // Capture this control's clicks so the earlier generic handler cannot toggle it twice.
    if (profileControl && !profileControl.dataset.step2ClickHandler) {
        profileControl.dataset.step2ClickHandler = "true";
        profileControl.addEventListener("click", event => {
            const actionButton = event.target.closest?.("[data-profile-action]");
            const trigger = event.target.closest?.("#studyHubProfileButton, .studyhub-profile-button .studyhub-profile-photo");
            if (!actionButton && !trigger) return;

            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            if (trigger) {
                studyHubProfileMenuOpen = !studyHubProfileMenuOpen;
                renderStudyHubProfileControl();
                return;
            }

            const action = actionButton.dataset.profileAction;
            studyHubProfileMenuOpen = false;
            renderStudyHubProfileControl();

            if (action === "login" || action === "edit") {
                openStudyHubProfileModal();
            } else if (action === "guest-photo") {
                studyHubChoosePhotoAfterLogin = true;
                openStudyHubProfileModal();
            } else if (action === "photo") {
                document.getElementById("studyHubProfilePhotoInput")?.click();
            } else if (action === "remove-photo") {
                if (!studyHubProfile) return;
                if (saveStudyHubProfile({ ...studyHubProfile, photo: "" })) renderStudyHubProfileControl();
            } else if (action === "logout") {
                const confirmed = window.confirm("Kya aap StudyHub se logout karna chahte hain? Aapki saved profile is browser mein rahegi.");
                if (!confirmed) {
                    studyHubProfileMenuOpen = false;
                    renderStudyHubProfileControl();
                    return;
                }
                studyHubSignedIn = false;
                try { sessionStorage.removeItem(STUDYHUB_SESSION_KEY); } catch (_) {}
                renderStudyHubProfileControl();
            }
        }, true);
    }

    window.addEventListener("resize", positionProfileMenu);
    window.addEventListener("scroll", positionProfileMenu, true);

    // Re-align after all earlier setup/render hooks have completed.
    if (themeButton && profileControl) {
        const group = document.getElementById("studyHubThemeProfileGroup");
        if (group && profileControl.parentElement !== group) group.appendChild(profileControl);
    }

    // Explicit theme-aware colors: dark themes use dark surfaces, Light uses a light surface.
    if (!document.getElementById("studyHubProfileDropdownStep2Styles")) {
        const style = document.createElement("style");
        style.id = "studyHubProfileDropdownStep2Styles";
        style.textContent = `
            .studyhub-theme-profile-group {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: flex-end !important;
                gap: 9px !important;
                flex: 0 0 auto;
                position: relative;
                z-index: 1000;
            }
            .studyhub-theme-profile-group #themeToggle { margin: 0 !important; flex: 0 0 auto; }
            .studyhub-theme-profile-group .studyhub-profile-control { margin: 0 !important; z-index: 1001; }
            .studyhub-profile-menu {
                position: fixed !important;
                z-index: 2147483000 !important;
                box-sizing: border-box;
                width: 260px;
                max-width: calc(100vw - 24px);
                max-height: calc(100vh - 24px);
                overflow-y: auto;
                overscroll-behavior: contain;
                background: #191a2b !important;
                background-color: #191a2b !important;
                color: #f4f5fb !important;
                border: 1px solid rgba(255,255,255,.17) !important;
                box-shadow: 0 18px 48px rgba(0,0,0,.42) !important;
                isolation: isolate;
            }
            html[data-theme="purple"] .studyhub-profile-menu { background: #211a35 !important; background-color: #211a35 !important; color: #f7f3ff !important; }
            html[data-theme="blue"] .studyhub-profile-menu { background: #142338 !important; background-color: #142338 !important; color: #f1f6ff !important; }
            html[data-theme="green"] .studyhub-profile-menu { background: #142b25 !important; background-color: #142b25 !important; color: #effbf5 !important; }
            html[data-theme="light"] .studyhub-profile-menu { background: #ffffff !important; background-color: #ffffff !important; color: #202431 !important; border-color: #d8deea !important; box-shadow: 0 16px 40px rgba(24,35,55,.18) !important; }
            .studyhub-profile-menu button { color: inherit !important; background: transparent !important; }
            .studyhub-profile-menu button:hover { background: rgba(128,128,128,.20) !important; }
            html[data-theme="light"] .studyhub-profile-menu button:hover { background: #edf1f7 !important; }
            .studyhub-profile-menu .studyhub-logout-button { color: #ff7777 !important; }
            html[data-theme="light"] .studyhub-profile-menu .studyhub-logout-button { color: #c0392b !important; }
            .studyhub-profile-summary { border-color: rgba(255,255,255,.16) !important; }
            html[data-theme="light"] .studyhub-profile-summary { border-color: #dce1ea !important; }
            .studyhub-profile-guest-heading { border-color: rgba(255,255,255,.16) !important; }
            html[data-theme="light"] .studyhub-profile-guest-heading { border-color: #dce1ea !important; }
            @media(max-width:700px) {
                .studyhub-theme-profile-group { gap: 6px !important; }
                .studyhub-profile-menu { width: min(270px, calc(100vw - 24px)); }
            }
        `;
        document.head.appendChild(style);
    }
})();

// ---------- WEATHER SEARCH UI (available even after weather has loaded) ----------
let studyHubWeatherSearchMatchesStep2 = [];
let studyHubWeatherSearchRequestStep2 = 0;
let studyHubWeatherQueuedRequestStep2 = null;

function studyHubWeatherSearchMarkupStep2() {
    return `
        <div class="studyhub-weather-search-shell">
            <div class="studyhub-weather-search-heading">Search weather anywhere</div>
            <form id="studyHubWeatherSearchForm" class="studyhub-weather-search" role="search" aria-label="Search weather by city or area">
                <input class="task-filter-input" name="city" type="search" required maxlength="100" aria-label="City, area, district, state or country" placeholder="Search city / area / district / country">
                <button class="action-btn" type="submit">Search Weather</button>
            </form>
            <div id="studyHubWeatherSearchResults" class="studyhub-weather-search-results" role="status" aria-live="polite"></div>
        </div>
    `;
}

const studyHubWeatherRenderBeforeSearchStep2 = renderStudyHubWeather;
renderStudyHubWeather = function (data, locationName) {
    studyHubWeatherRenderBeforeSearchStep2(data, locationName);
    const panel = document.querySelector("#studyHubWeatherMount .studyhub-weather-panel");
    if (panel && !panel.querySelector(".studyhub-weather-search-shell")) {
        const shell = document.createElement("div");
        shell.innerHTML = studyHubWeatherSearchMarkupStep2();
        const currentBlock = panel.querySelector(".studyhub-weather-current");
        panel.insertBefore(shell.firstElementChild, currentBlock || panel.firstChild);
    }
};

const studyHubWeatherPromptBeforeSearchStep2 = renderStudyHubWeatherLocationPrompt;
renderStudyHubWeatherLocationPrompt = function (message) {
    studyHubWeatherPromptBeforeSearchStep2(message);
    const mount = document.getElementById("studyHubWeatherMount");
    if (!mount) return;
    const form = mount.querySelector("#studyHubWeatherSearchForm");
    if (form) {
        form.setAttribute("aria-label", "Search weather by city or area");
        const input = form.querySelector("input[name='city']");
        if (input) {
            input.setAttribute("aria-label", "City, area, district, state or country");
            input.placeholder = "Search city / area / district / country";
            input.type = "search";
        }
        if (!mount.querySelector("#studyHubWeatherSearchResults")) {
            const results = document.createElement("div");
            results.id = "studyHubWeatherSearchResults";
            results.className = "studyhub-weather-search-results";
            results.setAttribute("role", "status");
            results.setAttribute("aria-live", "polite");
            form.insertAdjacentElement("afterend", results);
        }
    }
};

function studyHubWeatherPlaceLabelStep2(place) {
    const fields = [place?.name, place?.admin2, place?.admin1, place?.country]
        .map(value => String(value || "").trim())
        .filter(Boolean);
    return [...new Set(fields)].join(", ");
}

function renderStudyHubWeatherSearchResultsStep2(places, message = "") {
    const results = document.getElementById("studyHubWeatherSearchResults");
    if (!results) return;
    if (!places.length) {
        results.innerHTML = `<span class="studyhub-weather-search-message">${escapeHTML(message || "Koi matching place nahi mila. Naam dobara check karo.")}</span>`;
        return;
    }
    results.innerHTML = `
        <span class="studyhub-weather-search-message">${places.length > 1 ? "Apni location select karo:" : "Location mil gayi:"}</span>
        <div class="studyhub-weather-search-options">
            ${places.map((place, index) => `
                <button type="button" class="studyhub-weather-place-option" data-weather-place-index="${index}">
                    <strong>${escapeHTML(place.name || "Unknown place")}</strong>
                    <span>${escapeHTML(studyHubWeatherPlaceLabelStep2(place))}</span>
                </button>
            `).join("")}
        </div>
    `;
}

async function selectStudyHubWeatherPlaceStep2(place) {
    if (!place || !Number.isFinite(Number(place.latitude)) || !Number.isFinite(Number(place.longitude))) return;
    const location = {
        latitude: Number(place.latitude),
        longitude: Number(place.longitude),
        name: studyHubWeatherPlaceLabelStep2(place),
        source: "search"
    };
    studyHubWeatherLocation = location;
    studyHubWeatherLoadedAt = 0;
    studyHubWeatherData = null;
    writeStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, location);
    renderStudyHubWeatherLoading(`Loading weather for ${location.name}…`);
    await fetchStudyHubWeather(location, true);
}

// Capture the weather form before the earlier single-result handler receives it.
document.addEventListener("submit", async event => {
    const form = event.target;
    if (!form || form.id !== "studyHubWeatherSearchForm") return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const city = String(new FormData(form).get("city") || "").trim();
    if (city.length < 2) {
        renderStudyHubWeatherSearchResultsStep2([], "Kam se kam 2 letters type karo.");
        return;
    }

    const requestId = ++studyHubWeatherSearchRequestStep2;
    renderStudyHubWeatherSearchResultsStep2([], `“${city}” search ho raha hai…`);
    try {
        const params = new URLSearchParams({ name: city, count: "8", language: "en", format: "json" });
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Location search failed (${response.status})`);
        const data = await response.json();
        if (requestId !== studyHubWeatherSearchRequestStep2) return;
        const places = Array.isArray(data.results) ? data.results : [];
        studyHubWeatherSearchMatchesStep2 = places;
        if (!places.length) {
            renderStudyHubWeatherSearchResultsStep2([], "Koi matching place nahi mila. City ya country ke saath dobara search karo.");
        } else if (places.length === 1) {
            await selectStudyHubWeatherPlaceStep2(places[0]);
        } else {
            renderStudyHubWeatherSearchResultsStep2(places);
        }
    } catch (error) {
        console.warn("Weather search failed:", error);
        renderStudyHubWeatherSearchResultsStep2([], "Search nahi ho paya. Internet check karke dobara try karo.");
    }
}, true);

document.addEventListener("click", event => {
    const option = event.target.closest?.("[data-weather-place-index]");
    if (!option) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const index = Number(option.dataset.weatherPlaceIndex);
    const place = studyHubWeatherSearchMatchesStep2[index];
    if (place) selectStudyHubWeatherPlaceStep2(place);
}, true);

// Queue a new weather location if an older request is still finishing.
const studyHubFetchWeatherBeforeQueueStep2 = fetchStudyHubWeather;
fetchStudyHubWeather = async function (location, force = false) {
    if (studyHubWeatherLoading) {
        studyHubWeatherQueuedRequestStep2 = { location, force };
        return;
    }
    await studyHubFetchWeatherBeforeQueueStep2(location, force);
    if (studyHubWeatherQueuedRequestStep2) {
        const next = studyHubWeatherQueuedRequestStep2;
        studyHubWeatherQueuedRequestStep2 = null;
        fetchStudyHubWeather(next.location, next.force);
    }
};

// Reverse-geocode only the fresh, user-permitted browser GPS coordinates.
async function studyHubReverseGeocodeCurrentAreaStep2(latitude, longitude) {
    try {
        const params = new URLSearchParams({
            latitude: String(latitude),
            longitude: String(longitude),
            localityLanguage: "en"
        });
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${params.toString()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Area lookup failed (${response.status})`);
        const place = await response.json();
        const names = [place.localityName, place.city, place.principalSubdivision, place.countryName]
            .map(value => String(value || "").trim())
            .filter(Boolean);
        return [...new Set(names)].join(", ");
    } catch (error) {
        console.warn("Current area name lookup failed:", error);
        return "";
    }
}

const studyHubRequestLocationBeforeStep2 = requestStudyHubWeatherByLocation;
requestStudyHubWeatherByLocation = function (force = false) {
    const savedLocation = studyHubWeatherLocation;
    const isManualSearch = savedLocation && savedLocation.source === "search";
    const isLegacyCitySearch = savedLocation && !savedLocation.source && savedLocation.name && !/your current location/i.test(savedLocation.name);

    // Keep a manually searched city on refresh. The My Location button clears it first.
    if (savedLocation && Number.isFinite(Number(savedLocation.latitude)) && (isManualSearch || isLegacyCitySearch)) {
        return fetchStudyHubWeather(savedLocation, force);
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
        renderStudyHubWeatherLocationPrompt("Browser location support nahi karta. Neeche search se kisi bhi jagah ka weather dekho.");
        return;
    }

    studyHubWeatherPermissionRequested = true;
    renderStudyHubWeatherLoading("Current GPS location aur area name detect ho raha hai…");
    navigator.geolocation.getCurrentPosition(async position => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const areaName = await studyHubReverseGeocodeCurrentAreaStep2(latitude, longitude);
        const location = {
            latitude,
            longitude,
            name: areaName || "Current location (area name unavailable)",
            source: "gps"
        };
        studyHubWeatherLocation = location;
        writeStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, location);
        studyHubWeatherLoadedAt = 0;
        studyHubWeatherData = null;
        fetchStudyHubWeather(location, true);
    }, error => {
        const message = error.code === 1
            ? "Location permission blocked hai. Browser address bar mein Location = Allow karo, ya neeche kisi bhi city/area ko search karo."
            : "Current location nahi mil payi. GPS on karo ya neeche kisi bhi city/area ko search karo.";
        renderStudyHubWeatherLocationPrompt(message);
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5 * 60 * 1000 });
};

// Search box and its result list should match whichever app theme is active.
(function addStudyHubWeatherSearchStep2Styles() {
    if (document.getElementById("studyHubWeatherSearchStep2Styles")) return;
    const style = document.createElement("style");
    style.id = "studyHubWeatherSearchStep2Styles";
    style.textContent = `
        .studyhub-weather-search-shell { display:grid; gap:9px; margin:0 0 14px; padding:12px; border:1px solid var(--border-color, rgba(128,128,128,.22)); border-radius:12px; background:var(--card-bg, rgba(128,128,128,.04)); }
        .studyhub-weather-search-heading { font-size:.88rem; font-weight:750; }
        .studyhub-weather-search { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:0; }
        .studyhub-weather-search input { flex:1 1 220px; min-width:150px; min-height:40px; box-sizing:border-box; }
        .studyhub-weather-search-results { display:grid; gap:8px; }
        .studyhub-weather-search-message { font-size:.8rem; opacity:.8; }
        .studyhub-weather-search-options { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:7px; }
        .studyhub-weather-place-option { display:grid; gap:3px; width:100%; text-align:left; padding:9px 11px; border:1px solid var(--border-color, rgba(128,128,128,.22)); border-radius:9px; background:transparent; color:inherit; cursor:pointer; font:inherit; }
        .studyhub-weather-place-option:hover { background:rgba(128,128,128,.12); }
        .studyhub-weather-place-option strong { font-size:.84rem; }
        .studyhub-weather-place-option span { font-size:.74rem; opacity:.72; }
        @media(max-width:520px) { .studyhub-weather-search input { flex-basis:100%; } .studyhub-weather-search button { width:100%; } }
    `;
    document.head.appendChild(style);
})();

// Refresh dashboard once so previously stored generic GPS labels can be replaced by the actual area.
if (currentPage === "dashboard") {
    if (studyHubWeatherLocation && /your current location/i.test(String(studyHubWeatherLocation.name || ""))) {
        studyHubWeatherLocation = null;
        writeStudyHubStorage(STUDYHUB_WEATHER_LOCATION_KEY, null);
    }
    renderPage("dashboard");
}

// ============================================================
// STUDYHUB TIMER PATCH — stable circle for long sessions + timer accuracy
// Only affects the Study Timer page and timer functions.
// ============================================================
(function installStudyHubTimerFix() {
    // Fix the timer circle geometry without changing the app-wide layout.
    if (!document.getElementById("studyHubTimerStabilityStyles")) {
        const style = document.createElement("style");
        style.id = "studyHubTimerStabilityStyles";
        style.textContent = `
            #pageContent .timer-main-panel { min-width: 0 !important; }
            #pageContent .timer-ring {
                width: min(100%, 340px) !important;
                max-width: 100% !important;
                height: auto !important;
                aspect-ratio: 1 / 1 !important;
                min-width: 0 !important;
                min-height: 0 !important;
                flex: 0 0 auto !important;
                align-self: center !important;
                display: grid !important;
                place-items: center !important;
                box-sizing: border-box !important;
                padding: 9px !important;
                margin: clamp(16px, 3vw, 28px) auto !important;
                border-radius: 50% !important;
                overflow: hidden !important;
                position: relative;
            }
            #pageContent .timer-ring-inner {
                width: 100% !important;
                height: 100% !important;
                max-width: 100% !important;
                max-height: 100% !important;
                min-width: 0 !important;
                min-height: 0 !important;
                aspect-ratio: 1 / 1 !important;
                box-sizing: border-box !important;
                border-radius: 50% !important;
                overflow: hidden !important;
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                gap: clamp(3px, 1vw, 8px) !important;
                padding: clamp(12px, 5%, 22px) !important;
                text-align: center !important;
            }
            #pageContent #timerDisplay {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                box-sizing: border-box !important;
                margin: 2px 0 !important;
                padding: 0 !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: clip !important;
                line-height: 1.08 !important;
                letter-spacing: -0.045em !important;
                font-variant-numeric: tabular-nums !important;
                font-feature-settings: "tnum" 1 !important;
                text-align: center !important;
                flex: 0 0 auto !important;
            }
            #pageContent #timerTypeLabel,
            #pageContent #timerStatus {
                max-width: 100% !important;
                overflow-wrap: anywhere !important;
                text-align: center !important;
            }
            #pageContent #timerStatus {
                display: -webkit-box !important;
                -webkit-box-orient: vertical !important;
                -webkit-line-clamp: 2 !important;
                overflow: hidden !important;
                line-height: 1.3 !important;
                margin: 2px 0 0 !important;
            }
            #pageContent .timer-progress-text {
                max-width: 100% !important;
                text-align: center !important;
                overflow-wrap: anywhere;
            }
            #pageContent .timer-controls {
                display: flex !important;
                flex-wrap: wrap !important;
                justify-content: center !important;
                align-items: center !important;
                gap: 10px !important;
                max-width: 100% !important;
            }
            #pageContent .timer-controls button { flex: 0 1 auto; }
            @media (max-width: 520px) {
                #pageContent .timer-ring { width: min(100%, 300px) !important; }
                #pageContent .timer-ring-inner { padding: 10px !important; }
                #pageContent .timer-controls button { min-width: 112px; }
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    // Replace the timer tick with a precise version that carries fractional milliseconds
    // forward instead of throwing away the remainder on every setInterval callback.
    if (typeof tickStudyTimer === "function") {
        const accurateTick = function () {
            if (!studyTimerState || !studyTimerState.isRunning) return;

            resetDailyTimerStats();

            const now = Date.now();
            const savedTickAt = Number(studyTimerState.lastTickAt);
            const lastTick = Number.isFinite(savedTickAt) && savedTickAt > 0 && savedTickAt <= now
                ? savedTickAt
                : now;
            const elapsedSeconds = Math.max(0, Math.floor((now - lastTick) / 1000));
            // Advance by whole seconds only; leftover milliseconds roll into the next tick.
            studyTimerState.lastTickAt = lastTick + elapsedSeconds * 1000;

            if (studyTimerState.mode === "stopwatch") {
                // Stopwatch elapsed display is derived from stopwatchStartedAt.
                // Only add the newly completed whole seconds to study history here.
                addTimerStudyHistory(lastTick, elapsedSeconds);
            } else {
                const duration = Math.max(0, Number(studyTimerState.duration) || 0);
                const previousRemaining = Math.max(0, Math.min(
                    duration || Number(studyTimerState.remaining) || 0,
                    Number(studyTimerState.remaining) || 0
                ));

                // Recover gracefully from a stale/corrupt running record with no end time.
                if (studyTimerState.endsAt == null || !Number.isFinite(Number(studyTimerState.endsAt))) {
                    studyTimerState.remaining = previousRemaining;
                    studyTimerState.endsAt = now + previousRemaining * 1000;
                    studyTimerState.lastTickAt = now;
                    studyTimerState.statusMessage = "Timer restored. You can continue your session.";
                    saveStudyTimerState();
                    updateTimerDisplay();
                    return;
                }

                const calculatedRemaining = Math.max(0, Math.ceil((Number(studyTimerState.endsAt) - now) / 1000));
                studyTimerState.remaining = duration > 0
                    ? Math.min(duration, calculatedRemaining)
                    : calculatedRemaining;

                if (isStudyFocusMode()) {
                    const studiedSeconds = Math.min(elapsedSeconds, previousRemaining);
                    addTimerStudyHistory(lastTick, studiedSeconds);
                }

                if (studyTimerState.remaining <= 0) {
                    studyTimerState.remaining = 0;
                    studyTimerState.isRunning = false;
                    studyTimerState.endsAt = null;
                    studyTimerState.lastTickAt = null;

                    if (["pomodoro", "deepFocus", "custom"].includes(studyTimerState.mode)) {
                        studyTimerState.completedSessions = (Number(studyTimerState.completedSessions) || 0) + 1;
                    }

                    studyTimerState.statusMessage = "Session completed! Great work.";
                    stopStudyTimerTicker();
                }
            }

            saveStudyTimerState();
            updateTimerDisplay();

            if (currentPage === "dashboard") {
                const todayStudyTime = document.getElementById("dashboardTodayStudyTime");
                if (todayStudyTime) todayStudyTime.textContent = formatStudyDuration(studyTimerState.todaySeconds);

                const currentMinute = Math.floor(now / 60000);
                const activityChart = document.getElementById("dashboardStudyActivity");
                if (activityChart && currentMinute !== lastDashboardChartRefreshMinute) {
                    activityChart.innerHTML = renderDashboardStudyChart();
                    lastDashboardChartRefreshMinute = currentMinute;
                }
            }

            if (currentPage === "calendar") {
                const chartContainer = document.getElementById("calendarWeeklyChartContainer");
                const currentMinute = Math.floor(now / 60000);
                if (chartContainer && currentMinute !== lastCalendarChartRefreshMinute) {
                    chartContainer.innerHTML = renderCalendarWeeklyChart();
                    lastCalendarChartRefreshMinute = currentMinute;
                }
            }
        };
        tickStudyTimer = accurateTick;
    }

    // Keep long HH:MM:SS values inside the fixed-size circle and clamp the
    // ring angle even if an old/corrupt saved value is outside its range.
    if (typeof updateTimerDisplay === "function" && !updateTimerDisplay.__timerLayoutPatched) {
        const originalUpdate = updateTimerDisplay;
        const fittedUpdate = function () {
            originalUpdate();

            const ring = document.getElementById("timerRing");
            const display = document.getElementById("timerDisplay");
            if (!ring || !display) return;

            const isStopwatch = studyTimerState && studyTimerState.mode === "stopwatch";
            const duration = Math.max(0, Number(studyTimerState && studyTimerState.duration) || 0);
            const remaining = Math.max(0, Number(studyTimerState && studyTimerState.remaining) || 0);
            let progress = isStopwatch
                ? ((getStopwatchSeconds() % 3600) / 3600) * 100
                : duration > 0 ? ((duration - remaining) / duration) * 100 : 0;
            progress = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
            ring.style.setProperty("--timer-angle", `${progress * 3.6}deg`);

            const inner = ring.querySelector(".timer-ring-inner") || ring;
            const box = inner.getBoundingClientRect ? inner.getBoundingClientRect() : { width: 260 };
            const availableWidth = Math.max(90, (Number(box.width) || 260) - 34);
            const timeText = String(display.textContent || "").trim();
            const characterCount = Math.max(5, timeText.length);
            const estimatedFontSize = availableWidth / (characterCount * 0.63);
            const preferredMax = characterCount >= 8 ? 42 : 46;
            const fontSize = Math.max(15, Math.min(preferredMax, estimatedFontSize));
            display.style.setProperty("font-size", `${fontSize.toFixed(1)}px`, "important");
            display.style.setProperty("font-variant-numeric", "tabular-nums", "important");
            display.style.setProperty("white-space", "nowrap", "important");
            display.setAttribute("aria-label", `Timer ${timeText}`);
        };
        fittedUpdate.__timerLayoutPatched = true;
        updateTimerDisplay = fittedUpdate;
    }

    // Bind every timer control independently; Fullscreen must not depend on
    // the Custom Timer button existing in the DOM.
    if (typeof attachTimerEvents === "function") {
        attachTimerEvents = function () {
            const startButton = document.getElementById("timerStart");
            const resetButton = document.getElementById("timerReset");
            const customButton = document.getElementById("timerApplyCustom");
            const fullscreenButton = document.getElementById("timerFullscreenBtn");

            if (startButton) {
                startButton.onclick = () => {
                    if (studyTimerState.isRunning) pauseStudyTimer();
                    else startStudyTimer();
                };
            }
            if (resetButton) resetButton.onclick = resetStudyTimer;
            if (customButton) customButton.onclick = applyCustomStudyTimer;
            if (fullscreenButton) fullscreenButton.onclick = toggleTimerFullscreen;

            document.querySelectorAll("[data-timer-mode]").forEach(button => {
                button.onclick = () => selectStudyTimerMode(button.dataset.timerMode);
            });
            updateTimerDisplay();
        };
    }

    // The loader marks an expired session complete. Persist that state once,
    // otherwise an old running record could increment the session count again
    // every time the page is refreshed.
    try {
        if (typeof saveStudyTimerState === "function" && typeof studyTimerState !== "undefined") {
            saveStudyTimerState();
        }
    } catch (error) {
        console.warn("Timer state normalization save failed:", error);
    }

    // Refit the clock if the browser window changes size while Timer is open.
    if (typeof window !== "undefined" && !window.__studyHubTimerResizeBound) {
        window.__studyHubTimerResizeBound = true;
        window.addEventListener("resize", () => {
            if (typeof currentPage !== "undefined" && currentPage === "timer") updateTimerDisplay();
        });
    }
})();
// =====================================
// DASHBOARD WEEKLY STUDY TIME - LIVE LABELS
// Only affects the Dashboard weekly activity chart.
// =====================================
(function () {
    if (typeof getStudyHubRecentStudyDays !== "function" ||
        typeof formatStudyDuration !== "function" ||
        typeof renderDashboardStudyChart !== "function") {
        console.warn("Weekly study chart patch skipped: required dashboard functions are unavailable.");
        return;
    }

    // Daily progress is measured against a fixed 16-hour goal (not the
    // highest day in the current week). Bars therefore remain comparable.
    const DAILY_STUDY_GOAL_SECONDS = 16 * 60 * 60;
    renderDashboardStudyChart = function () {
        const days = getStudyHubRecentStudyDays(7);
        return days.map(day => {
            const recordedSeconds = Math.max(0, Number(day.seconds) || 0);
            const progressPercent = Math.min(100, (recordedSeconds / DAILY_STUDY_GOAL_SECONDS) * 100);
            const barHeight = recordedSeconds > 0 ? Math.max(2, progressPercent) : 2;
            const timeLabel = formatStudyDuration(recordedSeconds);
            const roundedPercent = Math.round(progressPercent);
            return `
                <div class="chart-column dashboard-weekly-column"
                    title="${escapeHTML(day.label)}: ${escapeHTML(timeLabel)} of 16h goal (${roundedPercent}%)">
                    <small class="dashboard-weekly-time"
                        style="display:block;white-space:nowrap;font-size:11px;line-height:1.2;margin-bottom:3px;font-variant-numeric:tabular-nums">
                        ${escapeHTML(timeLabel)}
                    </small>
                    <div class="chart-bar" style="height:${barHeight}%;max-height:100%"></div>
                    <small>${escapeHTML(day.label)}</small>
                    <small style="font-size:10px;opacity:.72;font-variant-numeric:tabular-nums">${roundedPercent}%</small>
                </div>
            `;
        }).join("");
    };

    // Add a weekly total and make it available for second-by-second updates.
    const originalRenderDashboardPage = renderDashboardPage;
    renderDashboardPage = function () {
        let html = originalRenderDashboardPage.apply(this, arguments);
        const days = getStudyHubRecentStudyDays(7);
        const totalSeconds = days.reduce((sum, day) => sum + (Number(day.seconds) || 0), 0);
        const summary = `
            <div class="dashboard-weekly-summary" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px">
                <span style="font-size:13px;opacity:.78">Total this week · Daily goal: 16h</span>
                <strong id="dashboardWeeklyTotalTime" style="font-variant-numeric:tabular-nums">${escapeHTML(formatStudyDuration(totalSeconds))}</strong>
            </div>`;
        html = html.replace(
            /(<p class="panel-description">Last 7 days · actual timer records<\/p>\s*<div class="chart" id="dashboardStudyActivity">)/,
            `$1`
        );
        // Insert summary directly before the chart, preserving all other markup.
        html = html.replace(
            '<div class="chart" id="dashboardStudyActivity">',
            `${summary}<div class="chart" id="dashboardStudyActivity">`
        );
        return html;
    };

    function refreshDashboardWeeklyStudyTime() {
        if (typeof currentPage === "undefined" || currentPage !== "dashboard") return;
        const chart = document.getElementById("dashboardStudyActivity");
        if (!chart) return;
        chart.innerHTML = renderDashboardStudyChart();
        const totalElement = document.getElementById("dashboardWeeklyTotalTime");
        if (totalElement) {
            const totalSeconds = getStudyHubRecentStudyDays(7)
                .reduce((sum, day) => sum + (Number(day.seconds) || 0), 0);
            totalElement.textContent = formatStudyDuration(totalSeconds);
        }
    }

    // The timer's existing ticker runs every second. Refresh the Dashboard
    // chart on every tick so today's time label and weekly total move live.
    if (typeof tickStudyTimer === "function" && !tickStudyTimer.__weeklyLiveWrapped) {
        const originalTick = tickStudyTimer;
        const liveTick = function () {
            const result = originalTick.apply(this, arguments);
            refreshDashboardWeeklyStudyTime();
            return result;
        };
        liveTick.__weeklyLiveWrapped = true;
        tickStudyTimer = liveTick;
    }

    // Refresh immediately when Dashboard is opened, and when the tab returns.
    if (typeof window !== "undefined" && !window.__studyHubWeeklyLiveBound) {
        window.__studyHubWeeklyLiveBound = true;
        window.addEventListener("focus", refreshDashboardWeeklyStudyTime);
        window.addEventListener("pageshow", refreshDashboardWeeklyStudyTime);
    }
})();


// =====================================
// STUDYHUB - EDITABLE DAILY STUDY GOAL
// Adds a Settings control for the Dashboard weekly progress target.
// =====================================
(function () {
    const STORAGE_KEY = "studyhub_daily_study_goal_hours_v1";
    const DEFAULT_GOAL_HOURS = 16;

    function getDailyStudyGoalHours() {
        let value = DEFAULT_GOAL_HOURS;
        try {
            const saved = Number(localStorage.getItem(STORAGE_KEY));
            if (Number.isFinite(saved) && saved >= 1 && saved <= 24) value = saved;
        } catch (error) {
            console.warn("Could not read daily study goal setting:", error);
        }
        return value;
    }

    function saveDailyStudyGoalHours(value) {
        const hours = Number(value);
        if (!Number.isFinite(hours) || hours < 1 || hours > 24) return false;
        try {
            localStorage.setItem(STORAGE_KEY, String(hours));
            return true;
        } catch (error) {
            console.warn("Could not save daily study goal setting:", error);
            return false;
        }
    }

    // Keep the Settings page structure intact and add one focused setting row.
    if (typeof pages !== "undefined" && pages.settings && typeof pages.settings.html === "string") {
        const anchor = `                <div class="setting-row">\n\n                    <div>\n                        <h3>Dashboard Information</h3>`;
        const settingMarkup = `                <div class="setting-row" id="dailyStudyGoalSettingRow">\n                    <div>\n                        <h3>Daily Study Progress Target</h3>\n                        <p>Set the daily target used by the Dashboard weekly progress bars (1–24 hours).</p>\n                    </div>\n                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">\n                        <label for="dailyStudyGoalHours" style="font-size:13px;opacity:.8">Hours/day</label>\n                        <input id="dailyStudyGoalHours" type="number" min="1" max="24" step="1" value="${getDailyStudyGoalHours()}" inputmode="numeric" style="width:88px;min-height:40px;padding:8px 10px;border-radius:9px;border:1px solid var(--border-color,rgba(255,255,255,.18));background:var(--card-bg,var(--panel-bg,transparent));color:var(--text-color,inherit);font:inherit">\n                        <button type="button" id="saveDailyStudyGoal" class="btn btn-primary" style="min-height:40px;padding:8px 14px">Save Target</button>\n                    </div>\n                    <p id="dailyStudyGoalFeedback" role="status" aria-live="polite" style="flex-basis:100%;margin:4px 0 0;font-size:12px;opacity:.8"></p>\n                </div>\n\n`;
        if (!pages.settings.html.includes('id="dailyStudyGoalSettingRow"')) {
            if (pages.settings.html.includes(anchor)) {
                pages.settings.html = pages.settings.html.replace(anchor, settingMarkup + anchor);
            } else {
                pages.settings.html = pages.settings.html.replace(/\s*<\/div>\s*`,\s*$/, `\n${settingMarkup}            </div>\n\n        \,`);
            }
        }
    }

    // Update the Dashboard chart renderer to use the saved target dynamically.
    if (typeof renderDashboardStudyChart === "function") {
        const originalChartRenderer = renderDashboardStudyChart;
        renderDashboardStudyChart = function () {
            const goalSeconds = getDailyStudyGoalHours() * 3600;
            const days = getStudyHubRecentStudyDays(7);
            return days.map(day => {
                const recordedSeconds = Math.max(0, Number(day.seconds) || 0);
                const progressPercent = Math.min(100, (recordedSeconds / goalSeconds) * 100);
                const barHeight = recordedSeconds > 0 ? Math.max(2, progressPercent) : 2;
                const timeLabel = formatStudyDuration(recordedSeconds);
                const roundedPercent = Math.round(progressPercent);
                const goalLabel = `${getDailyStudyGoalHours()}h`;
                return `
                    <div class="chart-column dashboard-weekly-column"
                        title="${escapeHTML(day.label)}: ${escapeHTML(timeLabel)} of ${goalLabel} goal (${roundedPercent}%)">
                        <small class="dashboard-weekly-time"
                            style="display:block;white-space:nowrap;font-size:11px;line-height:1.2;margin-bottom:3px;font-variant-numeric:tabular-nums">
                            ${escapeHTML(timeLabel)}
                        </small>
                        <div class="chart-bar" style="height:${barHeight}%;max-height:100%"></div>
                        <small>${escapeHTML(day.label)}</small>
                        <small style="font-size:10px;opacity:.72;font-variant-numeric:tabular-nums">${roundedPercent}%</small>
                    </div>
                `;
            }).join("");
        };
        renderDashboardStudyChart.__usesEditableDailyGoal = true;
        void originalChartRenderer;
    }

    // Wrap the dashboard renderer so its target label follows the selected value.
    if (typeof renderDashboardPage === "function" && !renderDashboardPage.__editableGoalWrapped) {
        const originalDashboardRenderer = renderDashboardPage;
        const dashboardRenderer = function () {
            let html = originalDashboardRenderer.apply(this, arguments);
            const goal = getDailyStudyGoalHours();
            html = html.replace(/Daily goal: 16h/g, `Daily goal: ${goal}h`);
            return html;
        };
        dashboardRenderer.__editableGoalWrapped = true;
        renderDashboardPage = dashboardRenderer;
    }

    function refreshGoalChart() {
        if (typeof currentPage !== "undefined" && currentPage === "dashboard") {
            const chart = document.getElementById("dashboardStudyActivity");
            if (chart && typeof renderDashboardStudyChart === "function") {
                chart.innerHTML = renderDashboardStudyChart();
            }
            const summary = document.querySelector(".dashboard-weekly-summary span");
            if (summary) summary.textContent = `Total this week · Daily goal: ${getDailyStudyGoalHours()}h`;
        }
    }

    if (typeof pageContent !== "undefined" && pageContent && !pageContent.__dailyGoalSettingsBound) {
        pageContent.__dailyGoalSettingsBound = true;
        pageContent.addEventListener("click", function (event) {
            const saveButton = event.target.closest("#saveDailyStudyGoal");
            if (!saveButton) return;
            const input = document.getElementById("dailyStudyGoalHours");
            const feedback = document.getElementById("dailyStudyGoalFeedback");
            const value = Number(input && input.value);
            if (!Number.isInteger(value) || value < 1 || value > 24) {
                if (feedback) feedback.textContent = "Please enter a whole number from 1 to 24.";
                if (input) input.focus();
                return;
            }
            if (!saveDailyStudyGoalHours(value)) {
                if (feedback) feedback.textContent = "Could not save. Please check browser storage settings.";
                return;
            }
            if (feedback) feedback.textContent = `Daily progress target saved: ${value} hours.`;
            // Keep the Settings template in sync so reopening the page shows the saved value.
            if (typeof pages !== "undefined" && pages.settings) {
                pages.settings.html = pages.settings.html.replace(
                    /(<input id="dailyStudyGoalHours"[^>]*value=")[^"]*(")/,
                    `$1${value}$2`
                );
            }
            refreshGoalChart();
        });
    }

    // Restore the saved value each time Settings is opened, without overriding user edits.
    if (typeof window !== "undefined" && !window.__studyHubDailyGoalSettingsRefreshBound) {
        window.__studyHubDailyGoalSettingsRefreshBound = true;
        window.addEventListener("storage", function (event) {
            if (event.key === STORAGE_KEY) refreshGoalChart();
        });
    }
})();



/* =========================================================
   STUDYHUB LIVE NEWS CENTER - RELIABLE FETCH + PAGE MOUNT
   Replaces the older StudyHub Live News Center block.
========================================================= */
(() => {
  if (window.__studyHubNewsV2) return;
  window.__studyHubNewsV2 = true;

  const box = document.getElementById('pageContent');
  if (!box) {
    console.error('[StudyHub News] #pageContent was not found.');
    return;
  }

  document.getElementById('studyhub-news-center')?.remove();
  document.getElementById('studyhub-news-styles')?.remove();

  const categories = [
    { name: 'For You', icon: '✨', query: 'India latest news' },
    { name: 'My Syllabus', icon: '📚', query: 'computer science programming education technology' },
    { name: 'Full Stack', icon: '💻', query: 'React Node.js full stack development' },
    { name: 'IT', icon: '🖥️', query: 'information technology news' },
    { name: 'Development', icon: '⚙️', query: 'software development programming news' },
    { name: 'AI', icon: '🤖', query: 'artificial intelligence news' },
    { name: 'Cricket', icon: '🏏', query: 'India cricket news' },
    { name: 'India', icon: '🇮🇳', query: 'India news' },
    { name: 'World', icon: '🌍', query: 'world news' }
  ];

  let activeCategory = 'For You';
  let currentQuery = 'India latest news';
  let newsItems = [];
  let requestId = 0;
  let refreshTimer = null;
  let scrollFrame = null;
  let scrollPosition = 0;
  let paused = false;

  const root = document.createElement('section');
  root.id = 'studyhub-news-center';
  root.innerHTML = `
    <header class="shn-header">
      <div><div class="shn-kicker">STAY INFORMED</div><h2>Live News Center <i></i></h2><p>Latest headlines, technology and world updates</p></div>
      <button class="shn-refresh" type="button" id="shnRefresh">↻ Refresh</button>
    </header>
    <div class="shn-categories" id="shnCategories"></div>
    <form class="shn-search" id="shnSearch">
      <span aria-hidden="true">⌕</span><input id="shnSearchInput" type="search" placeholder="Search any city, area, state, country or topic..." autocomplete="off">
      <button type="submit">Search</button>
    </form>
    <div class="shn-status" id="shnStatus"><span class="shn-spinner"></span> Connecting to news sources...</div>
    <div class="shn-carousel" id="shnCarousel">
      <div class="shn-window" id="shnWindow"><div class="shn-track" id="shnTrack"></div></div>
    </div>
    <footer class="shn-footer"><span class="shn-live">● LIVE HEADLINES</span><span id="shnUpdated">Waiting for news...</span><button id="shnPause" type="button">Ⅱ Pause scrolling</button></footer>
    <div class="shn-modal" id="shnModal" aria-hidden="true">
      <div class="shn-backdrop" data-shn-close></div>
      <article class="shn-dialog" role="dialog" aria-modal="true" aria-label="News details">
        <button class="shn-close" type="button" data-shn-close aria-label="Close">×</button>
        <div id="shnDetails"></div>
      </article>
    </div>`;

  const css = document.createElement('style');
  css.id = 'studyhub-news-styles';
  css.textContent = `
    #studyhub-news-center{width:100%;max-width:100%;box-sizing:border-box;margin:28px 0 12px;padding:24px;border-radius:20px;background:var(--news-bg,#111827);color:var(--news-text,#f8fafc);border:1px solid rgba(148,163,184,.2);overflow:hidden;font-family:inherit}
    #studyhub-news-center *{box-sizing:border-box}
    .shn-header{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:20px}
    .shn-kicker{font-size:10px;letter-spacing:2px;font-weight:800;color:#38bdf8;margin-bottom:6px}
    .shn-header h2{font-size:clamp(21px,3vw,28px);margin:0;font-weight:800;color:inherit}
    .shn-header h2 i{display:inline-block;width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 5px #22c55322;vertical-align:middle;margin-left:5px}
    .shn-header p{font-size:13px;color:#94a3b8;margin:7px 0 0}
    .shn-refresh{border:1px solid #64748b55;background:#64748b18;color:inherit;border-radius:10px;padding:10px 13px;cursor:pointer;font-weight:700}
    .shn-categories{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.shn-categories::-webkit-scrollbar{display:none}
    .shn-cat{flex:0 0 auto;border:1px solid #64748b55;background:#64748b18;color:#cbd5e1;border-radius:30px;padding:9px 13px;font-size:12px;font-weight:700;cursor:pointer}.shn-cat.active,.shn-cat:hover{background:#0284c7;border-color:#0284c7;color:white}
    .shn-search{display:flex;align-items:center;gap:10px;width:100%;max-width:620px;margin:8px 0 16px;padding:5px 6px 5px 13px;border:1px solid #64748b66;border-radius:12px;background:#64748b14}.shn-search>span{font-size:24px;color:#38bdf8}.shn-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:13px}.shn-search input::placeholder{color:#94a3b8}.shn-search button{border:0;border-radius:8px;background:#0284c7;color:#fff;padding:9px 15px;font-weight:700;cursor:pointer}
    .shn-status{min-height:28px;display:flex;align-items:center;gap:9px;color:#94a3b8;font-size:13px}.shn-spinner{width:15px;height:15px;border:2px solid #64748b55;border-top-color:#38bdf8;border-radius:50%;animation:shnspin .7s linear infinite}@keyframes shnspin{to{transform:rotate(360deg)}}
    .shn-carousel{position:relative;margin:8px 0}.shn-window{width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:5px 0 13px;scroll-behavior:smooth}.shn-window::-webkit-scrollbar{display:none}.shn-track{display:flex;gap:15px;width:max-content;transform:translateX(0)}
    .shn-card{flex:0 0 285px;width:285px;min-height:282px;overflow:hidden;border:1px solid #64748b55;border-radius:15px;background:#1e293b;color:#f8fafc;cursor:pointer;transition:transform .2s,border-color .2s}.shn-card:hover{transform:translateY(-4px);border-color:#38bdf8}.shn-image{display:block;width:100%;height:145px;object-fit:cover;background:linear-gradient(135deg,#0f172a,#075985,#164e63)}.shn-placeholder{height:145px;display:grid;place-items:center;font-size:42px;background:linear-gradient(135deg,#0f172a,#075985,#164e63)}
    .shn-card-body{padding:13px}.shn-meta{display:flex;justify-content:space-between;gap:8px;color:#7dd3fc;font-size:10px;font-weight:800;margin-bottom:9px;text-transform:uppercase}.shn-card h3{font-size:14px;line-height:1.5;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.shn-source{font-size:11px;color:#94a3b8;margin-top:10px}
    .shn-footer{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding-top:13px;border-top:1px solid #64748b33;color:#94a3b8;font-size:11px}.shn-live{color:#4ade80;font-weight:800;letter-spacing:1px}.shn-footer button{margin-left:auto;background:none;border:0;color:#7dd3fc;cursor:pointer;font-size:11px}
    .shn-empty{padding:24px;text-align:center;border:1px dashed #64748b66;border-radius:12px;color:#94a3b8}
    .shn-modal{display:none;position:fixed;inset:0;z-index:999999;align-items:center;justify-content:center;padding:18px}.shn-modal.open{display:flex}.shn-backdrop{position:absolute;inset:0;background:#020617d9;backdrop-filter:blur(5px)}.shn-dialog{position:relative;z-index:1;width:min(760px,100%);max-height:90vh;overflow-y:auto;padding:24px;border:1px solid #64748b66;border-radius:18px;background:#0f172a;color:#f8fafc;scrollbar-width:thin}.shn-close{position:sticky;top:0;float:right;width:35px;height:35px;border:0;border-radius:50%;background:#334155;color:#fff;font-size:24px;cursor:pointer}.shn-dialog h2{font-size:23px;line-height:1.4;margin:8px 45px 12px 0}.shn-detail-meta{font-size:12px;color:#7dd3fc;margin-bottom:16px}.shn-detail-image{width:100%;max-height:360px;object-fit:cover;border-radius:12px;margin:5px 0 16px}.shn-description{font-size:14px;line-height:1.8;color:#cbd5e1;white-space:pre-line}.shn-video{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:12px;margin:12px 0;background:#000}.shn-read{display:inline-block;margin-top:18px;padding:12px 18px;border-radius:9px;background:#0284c7;color:#fff;text-decoration:none;font-size:13px;font-weight:800}
    @media(max-width:600px){#studyhub-news-center{padding:16px}.shn-card{flex-basis:250px;width:250px}.shn-header p{font-size:11px}.shn-dialog{padding:17px}.shn-refresh{font-size:0}.shn-refresh:first-letter{font-size:16px}}
    @media(prefers-reduced-motion:reduce){.shn-spinner{animation:none}}
  `;
  document.head.appendChild(css);

  function mount() {
    const target = document.getElementById('pageContent');
    if (!target) return;

    // News Center is Dashboard-only. Remove it from every other page.
    if (typeof currentPage !== 'undefined' && currentPage !== 'dashboard') {
      if (root.isConnected) root.remove();
      return;
    }

    if (root.parentElement !== target || target.lastElementChild !== root) {
      target.appendChild(root);
    }
  }

  function syllabusQuery() {
    try {
      if (typeof syllabusData === 'undefined' || !Array.isArray(syllabusData)) return categories[1].query;
      const values = [];
      syllabusData.forEach(subject => {
        if (subject.name) values.push(subject.name);
        (subject.topics || []).forEach(topic => {
          if (topic.name) values.push(topic.name);
          (topic.subtopics || []).forEach(sub => values.push(typeof sub === 'string' ? sub : sub?.name || ''));
        });
      });
      return values.filter(Boolean).slice(0, 15).join(' ') || categories[1].query;
    } catch { return categories[1].query; }
  }

  function categoryQuery(name) {
    return name === 'My Syllabus' ? syllabusQuery() : (categories.find(c => c.name === name)?.query || 'India latest news');
  }

  function safeUrl(value) {
    try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; }
    catch { return ''; }
  }

  function htmlInfo(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    const img = doc.querySelector('img');
    const video = doc.querySelector('video source, video');
    const anchor = doc.querySelector('a[href*="youtube.com"],a[href*="youtu.be"]');
    const image = safeUrl(img?.getAttribute('src') || img?.getAttribute('data-src') || '');
    const videoUrl = safeUrl(video?.getAttribute('src') || '');
    const youtube = safeUrl(anchor?.getAttribute('href') || '');
    doc.querySelectorAll('script,style,iframe,video').forEach(el => el.remove());
    return { text: (doc.body.textContent || '').replace(/\s+/g, ' ').trim(), image, video: videoUrl, youtube };
  }

  function normalize(item) {
    const d = htmlInfo(item.description || '');
    const c = htmlInfo(item.content || '');
    const enclosure = item.enclosure || {};
    const image = safeUrl(item.thumbnail || enclosure.link || enclosure.url || d.image || c.image || item.image || '');
    const video = safeUrl((String(enclosure.type || '').startsWith('video/') ? (enclosure.link || enclosure.url) : '') || c.video || d.video || '');
    return {
      title: String(item.title || 'News update').trim(),
      source: String(item.author || item.source?.title || item.creator || 'News source').trim(),
      date: item.pubDate || item.isoDate || '',
      description: c.text || d.text || 'Open the publisher website to read the full report.',
      image,
      video,
      youtube: c.youtube || d.youtube || '',
      link: safeUrl(item.link || item.guid || '')
    };
  }

  function parseXml(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    if (doc.querySelector('parsererror')) throw new Error('RSS XML could not be parsed');
    return Array.from(doc.querySelectorAll('item')).map(item => {
      const get = name => item.getElementsByTagName(name)[0]?.textContent || '';
      const enclosure = item.querySelector('enclosure');
      const media = item.getElementsByTagName('media:content')[0] || item.getElementsByTagName('content')[0];
      const thumb = item.getElementsByTagName('media:thumbnail')[0];
      const encoded = item.getElementsByTagName('content:encoded')[0]?.textContent || '';
      return {
        title: get('title'), link: get('link'), description: get('description'), content: encoded,
        pubDate: get('pubDate'), author: get('source') || get('author'),
        enclosure: enclosure ? { url: enclosure.getAttribute('url'), type: enclosure.getAttribute('type') } : {},
        thumbnail: thumb?.getAttribute('url') || media?.getAttribute('url') || ''
      };
    });
  }

  async function fetchWithTimeout(url, ms = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response;
    } finally { clearTimeout(timer); }
  }

  async function fetchFeed(query) {
    const rss = 'https://news.google.com/rss/search?q=' + encodeURIComponent(query + ' when:7d') + '&hl=en-IN&gl=IN&ceid=IN:en';
    const encodedRss = encodeURIComponent(rss);
    const errors = [];

    // Provider 1: RSS2JSON (returns browser-readable JSON for the Google News RSS feed).
    try {
      const response = await fetchWithTimeout('https://api.rss2json.com/v1/api.json?rss_url=' + encodedRss, 15000);
      const data = await response.json();
      if (data.status === 'ok' && Array.isArray(data.items) && data.items.length) return data.items;
      throw new Error(data.message || 'RSS2JSON returned no items');
    } catch (error) { errors.push('RSS2JSON: ' + error.message); }

    // Provider 2: AllOrigins JSON endpoint.
    try {
      const response = await fetchWithTimeout('https://api.allorigins.win/get?url=' + encodedRss, 15000);
      const data = await response.json();
      if (typeof data.contents !== 'string' || !data.contents.trim()) throw new Error('Empty proxy response');
      const items = parseXml(data.contents);
      if (items.length) return items;
      throw new Error('Feed contained no items');
    } catch (error) { errors.push('AllOrigins: ' + error.message); }

    // Provider 3: AllOrigins raw endpoint.
    try {
      const response = await fetchWithTimeout('https://api.allorigins.win/raw?url=' + encodedRss, 12000);
      const items = parseXml(await response.text());
      if (items.length) return items;
      throw new Error('Feed contained no items');
    } catch (error) { errors.push('AllOrigins raw: ' + error.message); }

    // Provider 4: corsproxy.io.
    try {
      const response = await fetchWithTimeout('https://corsproxy.io/?url=' + encodedRss, 12000);
      const items = parseXml(await response.text());
      if (items.length) return items;
      throw new Error('Feed contained no items');
    } catch (error) { errors.push('corsproxy.io: ' + error.message); }

    // Provider 5: cors.dev.
    try {
      const response = await fetchWithTimeout('https://proxy.cors.dev/' + rss, 12000);
      const items = parseXml(await response.text());
      if (items.length) return items;
      throw new Error('Feed contained no items');
    } catch (error) { errors.push('cors.dev: ' + error.message); }

    // Provider 6: CodeTabs public proxy fallback.
    try {
      const response = await fetchWithTimeout('https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(rss), 12000);
      const items = parseXml(await response.text());
      if (items.length) return items;
      throw new Error('Feed contained no items');
    } catch (error) { errors.push('CodeTabs: ' + error.message); }

    throw new Error(errors.join(' | '));
  }

  function renderCategories() {
    root.querySelector('#shnCategories').innerHTML = categories.map(c =>
      `<button class="shn-cat ${activeCategory === c.name ? 'active' : ''}" type="button" data-cat="${c.name}">${c.icon} ${c.name}</button>`
    ).join('');
  }

  function cardFor(item, index) {
    const card = document.createElement('article');
    card.className = 'shn-card';
    card.tabIndex = 0;
    card.dataset.index = String(index);
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Open news: ' + item.title);
    if (item.image) {
      const img = document.createElement('img');
      img.className = 'shn-image'; img.src = item.image; img.alt = ''; img.loading = 'lazy';
      img.onerror = () => { const p = document.createElement('div'); p.className = 'shn-placeholder'; p.textContent = '📰'; img.replaceWith(p); };
      card.appendChild(img);
    } else {
      const p = document.createElement('div'); p.className = 'shn-placeholder'; p.textContent = '📰'; card.appendChild(p);
    }
    const body = document.createElement('div'); body.className = 'shn-card-body';
    const meta = document.createElement('div'); meta.className = 'shn-meta';
    const source = document.createElement('span'); source.textContent = item.source;
    const date = document.createElement('span');
    date.textContent = item.date && !Number.isNaN(new Date(item.date).getTime()) ? new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Latest';
    meta.append(source, date);
    const title = document.createElement('h3'); title.textContent = item.title;
    const foot = document.createElement('div'); foot.className = 'shn-source'; foot.textContent = 'Click to read more →';
    body.append(meta, title, foot); card.appendChild(body);
    return card;
  }

  function renderNews(items) {
    newsItems = items;
    const track = root.querySelector('#shnTrack');
    track.innerHTML = '';
    if (!items.length) {
      root.querySelector('#shnStatus').innerHTML = '<div class="shn-empty">Is search ke liye abhi news nahi mili. Dusra keyword try karo.</div>';
      return;
    }
    const fragment = document.createDocumentFragment();
    items.forEach((item, i) => fragment.appendChild(cardFor(item, i)));
    track.appendChild(fragment);
    root.querySelector('#shnStatus').textContent = items.length + ' headlines loaded';
    root.querySelector('#shnWindow').scrollLeft = 0;
    scrollPosition = 0;
    startAutoScroll();
  }

  function startAutoScroll() {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    const win = root.querySelector('#shnWindow');
    const step = () => {
      if (!paused && document.visibilityState === 'visible' && root.isConnected && win.scrollWidth > win.clientWidth) {
        win.scrollLeft += 0.45;
        if (win.scrollLeft + win.clientWidth >= win.scrollWidth - 2) win.scrollLeft = 0;
      }
      scrollFrame = requestAnimationFrame(step);
    };
    scrollFrame = requestAnimationFrame(step);
  }

  async function loadNews(query, force = false) {
    const thisRequest = ++requestId;
    currentQuery = query;
    const status = root.querySelector('#shnStatus');
    status.innerHTML = '<span class="shn-spinner"></span> Fetching latest headlines...';
    if (force) root.querySelector('#shnTrack').innerHTML = '';
    try {
      const rawItems = await fetchFeed(query);
      if (thisRequest !== requestId) return;
      const normalized = rawItems.map(normalize).filter(item => item.title && item.link).slice(0, 24);
      if (!normalized.length) throw new Error('No usable headlines returned by the news feed.');
      renderNews(normalized);
      root.querySelector('#shnUpdated').textContent = 'Updated ' + new Date().toLocaleTimeString('en-IN');
    } catch (error) {
      if (thisRequest !== requestId) return;
      status.innerHTML = '<div class="shn-empty">News service abhi connect nahi ho paayi. Internet connection check karke Refresh dabao.<br><small>Details: ' + String(error.message).replace(/[<>]/g, '') + '</small></div>';
      console.error('[StudyHub News] All feed sources failed:', error);
    }
  }

  function openDetails(index) {
    const item = newsItems[index];
    if (!item) return;
    const details = root.querySelector('#shnDetails');
    details.innerHTML = '';
    const title = document.createElement('h2'); title.textContent = item.title;
    const meta = document.createElement('div'); meta.className = 'shn-detail-meta';
    meta.textContent = [item.source, item.date && !Number.isNaN(new Date(item.date).getTime()) ? new Date(item.date).toLocaleString('en-IN') : ''].filter(Boolean).join(' • ');
    details.append(title, meta);
    if (item.image) { const img = document.createElement('img'); img.className = 'shn-detail-image'; img.src = item.image; img.alt = item.title; details.appendChild(img); }
    const media = item.video || item.youtube;
    if (media) {
      const yt = media.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
      if (yt) { const frame = document.createElement('iframe'); frame.className = 'shn-video'; frame.src = 'https://www.youtube-nocookie.com/embed/' + yt[1]; frame.title = 'News video'; frame.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture'; frame.allowFullscreen = true; details.appendChild(frame); }
      else if (/\.(mp4|webm|ogg)(\?|$)/i.test(media)) { const video = document.createElement('video'); video.className = 'shn-video'; video.src = media; video.controls = true; details.appendChild(video); }
    }
    const description = document.createElement('p'); description.className = 'shn-description'; description.textContent = item.description; details.appendChild(description);
    if (item.link) { const a = document.createElement('a'); a.className = 'shn-read'; a.href = item.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Read Full Article ↗'; details.appendChild(a); }
    const modal = root.querySelector('#shnModal'); modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  }

  function closeDetails() {
    const modal = root.querySelector('#shnModal'); modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }

  root.addEventListener('click', event => {
    const cat = event.target.closest('[data-cat]');
    if (cat) {
      activeCategory = cat.dataset.cat;
      root.querySelector('#shnSearchInput').value = '';
      renderCategories(); loadNews(categoryQuery(activeCategory), true); return;
    }
    const card = event.target.closest('[data-index]');
    if (card) { openDetails(Number(card.dataset.index)); return; }
    if (event.target.closest('[data-shn-close]')) { closeDetails(); return; }
    if (event.target.closest('#shnRefresh')) { loadNews(currentQuery, true); return; }
    if (event.target.closest('#shnPause')) {
      paused = !paused;
      root.querySelector('#shnPause').textContent = paused ? '▶ Resume scrolling' : 'Ⅱ Pause scrolling';
    }
  });

  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDetails();
    const card = event.target.closest('[data-index]');
    if (card && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openDetails(Number(card.dataset.index)); }
  });

  root.querySelector('#shnSearch').addEventListener('submit', event => {
    event.preventDefault();
    const query = root.querySelector('#shnSearchInput').value.trim();
    if (!query) return;
    activeCategory = '';
    renderCategories();
    loadNews(query, true);
  });

  root.querySelector('#shnWindow').addEventListener('mouseenter', () => { paused = true; });
  root.querySelector('#shnWindow').addEventListener('mouseleave', () => { paused = false; });

  renderCategories();
  mount();

  // Wrap page rendering so the news center is restored after every page change.
  if (typeof renderPage === 'function' && !renderPage.__newsWrapped) {
    const originalRenderPage = renderPage;
    const wrappedRenderPage = function (...args) {
      const result = originalRenderPage.apply(this, args);
      mount();
      return result;
    };
    wrappedRenderPage.__newsWrapped = true;
    renderPage = wrappedRenderPage;
  }

  loadNews(currentQuery);
  refreshTimer = setInterval(() => {
    if (root.isConnected && currentPage === 'dashboard') loadNews(currentQuery);
  }, 10 * 60 * 1000);

  window.addEventListener('beforeunload', () => {
    if (refreshTimer) clearInterval(refreshTimer);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
  }, { once: true });
})();
