// =====================================
// STUDYHUB - FRESH FIRST-RUN STATE
// Clear old demo/user state once for this clean release. New customizations
// are then stored normally and survive every later reload.
// =====================================
const STUDYHUB_FRESH_START_MARKER = "sh_studyhub_fresh_start_v3";
let STUDYHUB_FRESH_START_RESET = false;
try {
    if (localStorage.getItem(STUDYHUB_FRESH_START_MARKER) !== "done") {
        const keysToClear = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith("studyhub_")) keysToClear.push(key);
        }
        keysToClear.forEach(key => localStorage.removeItem(key));
        localStorage.setItem(STUDYHUB_FRESH_START_MARKER, "done");
        STUDYHUB_FRESH_START_RESET = true;
    }
} catch (error) {
    console.warn("StudyHub fresh-start cleanup could not complete:", error);
}
const STUDYHUB_NOTES_DB_CLEANUP = STUDYHUB_FRESH_START_RESET && window.indexedDB
    ? new Promise(resolve => {
        try {
            const request = indexedDB.deleteDatabase("StudyHubNotesDB");
            request.onsuccess = request.onerror = request.onblocked = () => resolve();
        } catch (_) { resolve(); }
    })
    : Promise.resolve();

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
  return STUDYHUB_NOTES_DB_CLEANUP.then(() => new Promise((resolve, reject) => {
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
  }));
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
      "The notes database could not be opened. Check your browser storage permissions.",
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

const DEFAULT_SYLLABUS = [];

// Load saved data

function loadSyllabusData() {
  try {
    const savedData = localStorage.getItem(SYLLABUS_STORAGE_KEY);

    if (savedData !== null) {
      const parsedData = JSON.parse(savedData);

      if (Array.isArray(parsedData)) {
        // Remove only the app's old demo subjects; keep anything the user created.
        const demoSubjectIds = new Set(["html", "css", "javascript", "react", "node"]);
        const cleanedData = parsedData.filter((subject) => !demoSubjectIds.has(String(subject?.id || "").toLowerCase()));
        if (cleanedData.length !== parsedData.length) {
          localStorage.setItem(SYLLABUS_STORAGE_KEY, JSON.stringify(cleanedData));
        }
        return cleanedData;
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

    alert("Data could not be saved. Check your browser storage.");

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
                    <h2>0m</h2>
                    <small>No sessions yet</small>
                </div>

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">☑</div>
                    <p>Completed Tasks</p>
                    <h2>0 / 0</h2>
                    <small>0 tasks remaining</small>
                </div>

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">▤</div>
                    <p>Syllabus Progress</p>
                    <h2>0%</h2>
                    <small>Add subjects to begin</small>
                </div>

                <div class="stat-card" data-searchable>
                    <div class="stat-icon">🔥</div>
                    <p>Study Streak</p>
                    <h2>0 Days</h2>
                    <small>Start studying today</small>
                </div>

            </div>

        `,
  },

  // 2. SYLLABUS
  syllabus: {
    title: "My Syllabus",
    subtitle: "Manage your subjects, topics and learning progress.",

    html: `

            <div class="empty-syllabus">
                <h3>No Syllabus Added Yet</h3>
                <p>Click Add Syllabus to add your first subject.</p>
            </div>

        `,
  },

  // 3. NOTES
  notes: {
    title: "My Notes",
    subtitle: "Your personal study notes in one place.",

    html: `

            <div class="empty-syllabus">
                <h3>No Notes Added Yet</h3>
                <p>Create your first note to get started.</p>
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
                    <h2 id="taskTotal">0</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Completed Tasks</p>
                    <h2 id="completedTasks">0</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Pending Tasks</p>
                    <h2 id="pendingTasks">0</h2>
                </div>

                <div class="stat-card" data-searchable>
                    <p>Task Progress</p>
                    <h2 id="taskPercent">0%</h2>
                </div>

            </div>


            <div class="panel">

                <h3 class="panel-title">Today's Tasks</h3>

                <div class="task-list"></div>

            </div>

        `,
  },

  // 5. STUDY TIMER
  timer: {
    title: "Study Timer",
    subtitle: "Choose your timer mode and start whenever you are ready.",

    html: `

            <div class="panel timer-panel">

                <span class="badge">TIMER READY</span>

                <div class="timer-display" id="timerDisplay">
                    00:00
                </div>

                <p class="page-subtitle" id="timerStatus">
                    Timer is clear. Choose a mode or set a duration, then press Start.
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

            <div class="empty-syllabus">
                <h3>No Calendar Events Yet</h3>
                <p>Add your first event or schedule.</p>
            </div>

        `,
  },

  // 7. REVISION
  revision: {
    title: "Revision Center",
    subtitle: "Revise your completed topics regularly.",

    html: `

            <div class="empty-syllabus">
                <h3>No Completed Topics Yet</h3>
                <p>Complete topics in Syllabus to review them here.</p>
            </div>

        `,
  },

  // 8. QUIZ
  quiz: {
    title: "Quiz Center",
    subtitle: "Test your knowledge with quick practice questions.",

    html: `

            <div class="empty-syllabus">
                <h3>No Quiz Loaded</h3>
                <p>Select options above to start a quiz.</p>
            </div>

        `,
  },

  // 9. RESOURCES
  resources: {
    title: "Learning Resources",
    subtitle: "Useful learning materials and study resources.",

    html: `

            <div class="empty-syllabus">
                <h3>No Resources Added Yet</h3>
                <p>Add your own learning links or videos.</p>
            </div>

        `,
  },

  // 10. PROGRESS
  progress: {
    title: "My Progress",
    subtitle: "Analyze your learning performance.",

    html: `

            <div class="empty-syllabus">
                <h3>No Progress Data Yet</h3>
                <p>Start adding subjects, tasks, or study sessions.</p>
            </div>

        `,
  },

  // 11. BOOKMARK
  bookmark: {
    title: "My Bookmarks",
    subtitle: "Your saved topics and important materials.",

    html: `

            <div class="empty-syllabus">
                <h3>No Bookmarks Yet</h3>
                <p>Save useful learning resources to view them here.</p>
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

                        <button class="theme-option" data-theme-choice="light">Light</button>
                        <button class="theme-option" data-theme-choice="orange">Sunset</button>
                        <button class="theme-option" data-theme-choice="pink">Rose</button>
                        <button class="theme-option" data-theme-choice="cyan">Ocean</button>
                        <button class="theme-option" data-theme-choice="red">Ruby</button>
                        <button class="theme-option" data-theme-choice="midnight">Midnight</button>
                    </div>

                    <div class="custom-theme-editor">
                        <h4>Custom RGB Theme</h4>
                        <p>Set your accent color using RGB values (0–255).</p>
                        <div class="rgb-controls">
                            <label>R <input id="customThemeR" type="number" min="0" max="255" value="168"></label>
                            <label>G <input id="customThemeG" type="number" min="0" max="255" value="85"></label>
                            <label>B <input id="customThemeB" type="number" min="0" max="255" value="247"></label>
                            <label class="rgb-picker-label">Colour <input id="customThemeColorPicker" type="color" value="#a855f7" aria-label="Choose custom theme colour"></label>
                            <button class="action-btn" id="applyCustomTheme" type="button">Apply RGB</button>
                        </div>
                        <small id="customThemePreview" aria-live="polite"><span class="rgb-preview-swatch" style="background:#a855f7"></span> Selected colour</small>
                    </div>

                    <div class="custom-appearance-editor">
                        <h4>Background Customizer</h4>
                        <p>Choose a solid background color or create an advanced gradient.</p>
                        <div class="appearance-control-grid">
                            <label>Background style <select id="customBgMode"><option value="gradient">Advanced Gradient</option><option value="solid">Solid Colour</option></select></label>
                            <label>Gradient angle <input id="customBgAngle" type="number" min="0" max="360" value="135"></label>
                            <label>Background colour 1 <input id="customBgColor1" type="color" value="#080516"></label>
                            <label>Background colour 2 <input id="customBgColor2" type="color" value="#19233b"></label>
                            <button class="action-btn" id="applyCustomBackground" type="button">Apply Background</button>
                        </div>
                        <div id="customBgPreview" class="appearance-live-preview">Background preview</div>
                    </div>

                    <div class="custom-appearance-editor">
                        <h4>Text Colour Customizer</h4>
                        <p>Select the RGB text color and preview your changes instantly.</p>
                        <div class="appearance-control-grid">
                            <label>Text colour <input id="customTextColor" type="color" value="#f1f5ff"></label>
                            <label>R <input id="customTextR" type="number" min="0" max="255" value="241"></label>
                            <label>G <input id="customTextG" type="number" min="0" max="255" value="245"></label>
                            <label>B <input id="customTextB" type="number" min="0" max="255" value="255"></label>
                            <button class="action-btn" id="applyCustomText" type="button">Apply Text Colour</button>
                        </div>
                        <div id="customTextPreview" class="appearance-live-preview text-live-preview">StudyHub Text Preview — Aa Bb 123</div>
                    </div>
                    <div class="custom-appearance-editor">
                        <h4>Layout & Cards Background Customizer</h4>
                        <p>Set separate background colors for the navbar, sidebar, main area, and cards.</p>
                        <div class="appearance-control-grid">
                            <label>Navbar background <input id="customNavbarBg" type="color" value="#10172b"></label>
                            <label>Sidebar background <input id="customSidebarBg" type="color" value="#10172b"></label>
                            <label>Main box background <input id="customMainBg" type="color" value="#080516"></label>
                            <label>All cards background <input id="customCardsBg" type="color" value="#19233b"></label>
                            <button class="action-btn" id="applyLayoutBackgrounds" type="button">Apply Layout Colours</button>
                        </div>
                        <div class="appearance-live-preview layout-live-preview" id="layoutBgPreview">
                            <span class="layout-preview-navbar">Navbar</span><span class="layout-preview-sidebar">Sidebar</span><span class="layout-preview-main">Main Box</span><span class="layout-preview-card">Cards</span>
                        </div>
                    </div>

                    <div class="appearance-reset-row">
                        <button class="action-btn" id="resetAppearance" type="button">Reset All Appearance</button>
                        <small>Resetting restores the default theme, background, and text colors.</small>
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
                                <span class="topic-name-text">${escapeHTML(subtopic.name)}</span>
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
                                <span class="topic-name-text">${escapeHTML(topic.name)}</span>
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
                            No topics have been added yet.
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
                        Add your first subject by
                        clicking the Add Syllabus button.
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
        : (Array.isArray(note.writingPages) ? `Handwritten notebook • ${note.writingPages.length} pages` : "No description added.");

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

            <div class="notes-toolbar-actions">
                <button class="secondary-btn" type="button" data-note-action="write">✍️ Writing Pad</button>
                <button
                    class="add-syllabus-btn"
                    type="button"
                    data-note-action="add">
                    + Add Notes
                </button>
            </div>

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
                        Upload your first note or PDF by
                        clicking the Add Notes button.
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

        alert("Calendar data could not be saved. Check your browser storage.");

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
                        There are no events on this date.
                        <br><br>
                        Select Add Event to create a new event.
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
                    No events are scheduled for today.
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
            No events were found in the next 45 days.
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
                    No study schedule has been added yet.
                    <br><br>
                    Select Add Study Slot to create your weekly timetable.
                </div>

            `}

        </div>

    `;

}


// =====================================
// WEEKLY STUDY ANALYTICS DATA
// =====================================

function getWeeklyStudyAnalytics() {
    // Use the same rolling 7-day records as the Dashboard so both views match.
    const recentDays = typeof getStudyHubRecentStudyDays === "function"
        ? getStudyHubRecentStudyDays(7)
        : [];
    const days = recentDays.map(day => ({
        date: day.key,
        day: day.label,
        seconds: Math.max(0, Number(day.seconds) || 0),
        hours: Math.max(0, Number(day.seconds) || 0) / 3600
    }));
    const totalSeconds = days.reduce((sum, day) => sum + day.seconds, 0);
    const bestDay = [...days].sort((a, b) => b.seconds - a.seconds)[0] || {
        seconds: 0,
        day: "—"
    };
    const dailyGoalHours = typeof window !== "undefined" &&
        typeof window.getStudyHubDailyStudyGoalHours === "function"
        ? window.getStudyHubDailyStudyGoalHours()
        : 16;
    const weeklyGoal = dailyGoalHours * 7 * 3600;
    const dailyAverage = totalSeconds / 7;
    const goalPercent = weeklyGoal > 0
        ? Math.min(100, Math.round((totalSeconds / weeklyGoal) * 100))
        : 0;

    return {
        days,
        totalSeconds,
        dailyAverage,
        bestDay,
        goalPercent,
        weeklyGoal,
        dailyGoalHours
    };
}


// =====================================
// RENDER ADVANCED WEEKLY CHART
// =====================================

function renderCalendarWeeklyChart() {

    const report = getWeeklyStudyAnalytics();


    const dailyGoalHours = Math.max(1, Number(report.dailyGoalHours) || 16);

    const columns = report.days.map(day => {

        const dailyPercent = Math.min(100, (day.hours / dailyGoalHours) * 100);
        const barHeight = day.hours > 0
            ? Math.max(4, (dailyPercent / 100) * 125)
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
                        ${report.dailyGoalHours}-hour daily × 7 = ${report.dailyGoalHours * 7}-hour weekly target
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

                <span>Weekly Target Progress · ${formatStudyDuration(report.totalSeconds)} / ${formatStudyDuration(report.weeklyGoal)}</span>

                <span>${report.goalPercent}%</span>

            </div>


            <p class="page-subtitle" style="margin-top:13px">

                Study sessions recorded by the Study Timer will appear here
                automatically.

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

                        Browser permission must be enabled for reminder notifications. Editing a recurring event
                        updates the entire series.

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

        alert("Event not found. Please try again.");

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

        alert("Event title and date are required.");

        return;

    }


    if (
        startTime &&
        endTime &&
        startTime >= endTime
    ) {

        alert("The end time must be later than the start time.");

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

        alert("Notifications are not supported in this browser.");

        return;

    }


    if (Notification.permission === "granted") {

        alert("Calendar reminders are already enabled.");

        return;

    }


    const permission = await Notification.requestPermission();


    if (permission === "granted") {

        alert("Calendar reminders enabled! 🔔");

    }

    else {

        alert("Allow notification permission in your browser settings.");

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

        alert("There are no events to export.");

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

                `Are you sure you want to delete the event "${item.title}"?` +

                (item.repeat !== "none"

                    ? " The entire recurring series will be deleted."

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
            alert("No importable events were found in this ICS file.");
            return;
        }

        const previousEvents = [...calendarEvents];
        const existingIds = new Set(calendarEvents.map(item => item.id));

        const uniqueImportedEvents = importedEvents.filter(
            item => !existingIds.has(item.id)
        );

        if (uniqueImportedEvents.length === 0) {
            alert("These events are already in your calendar.");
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
        alert("The ICS file could not be imported. Check the file format.");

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

    const subjectsWithLearningItems = subjects.filter(subject => Number(subject.total) > 0);
    const subjectRows = subjectsWithLearningItems.length
        ? subjectsWithLearningItems.map(subject => `
            <div class="progress-item" data-searchable>
                <div class="progress-info"><span>${escapeHTML(subject.name)}</span><strong>${subject.percent}%</strong></div>
                <div class="progress-track"><div class="progress-fill" style="width:${subject.percent}%"></div></div>
            </div>
        `).join("")
        : `<p class="empty-state">Add a subject in Syllabus to see your progress here.</p>`;

    const todayTaskRows = todayTasks.length
        ? todayTasks.slice(0, 4).map(task => `
            <div class="list-item" data-searchable>
                <div class="item-info"><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.category || "Task")} · ${(task.priority || "medium").toUpperCase()} priority</small></div>
                <span class="badge">Pending</span>
            </div>
        `).join("")
        : `<p class="empty-state">There are no pending tasks due today.</p>`;

    const upcomingRows = upcoming.length
        ? upcoming.map(item => `
            <div class="list-item" data-searchable>
                <div class="item-info"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(formatCalendarDate(item.date, { day: "numeric", month: "short" }))} · ${escapeHTML(item.kind)}</small></div>
                <span class="badge">Upcoming</span>
            </div>
        `).join("")
        : `<p class="empty-state">There are no upcoming deadlines or calendar events.</p>`;

    const notesRows = recentNotes.length
        ? recentNotes.map(note => `
            <div class="list-item" data-searchable>
                <div class="item-info"><strong>${escapeHTML(note.title || "Untitled note")}</strong><small>${escapeHTML(formatNoteDate(note.updatedAt || note.createdAt || new Date()))}</small></div>
                <span class="badge">${note.pdfBlob ? "PDF" : "Note"}</span>
            </div>
        `).join("")
        : `<p class="empty-state">There are no notes yet. You can manage your notes here.</p>`;

    return `
        <div class="stats-grid">
            <div class="stat-card" data-searchable><div class="stat-icon">◷</div><p>Today's Study Time</p><h2 id="dashboardTodayStudyTime">${escapeHTML(formatStudyDuration(todaySeconds))}</h2><small>Recorded by timer</small></div>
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

        <div class="panel dashboard-learning-progress-panel">
            <div class="calendar-heading-row"><h3 class="panel-title">Learning Progress</h3><button class="action-btn" type="button" data-dashboard-go="progress">Detailed report</button></div>
            ${syllabus.total > 0 ? subjectRows : '<p class="empty-state dashboard-learning-empty">No learning topics yet. Add subjects and topics in Syllabus to see your progress here.</p>'}
            ${syllabus.total > 0 ? `<div class="progress-info" style="margin-top:12px"><span>Overall completion</span><strong>${syllabus.percent}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${syllabus.percent}%"></div></div>` : ''}
        </div>

        <div class="content-grid dashboard-lower-grid">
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
    }).join("") : `<div class="empty-syllabus"><h3>No completed topics yet</h3><p>Complete topics in Syllabus to add them to your revision queue.</p><button class="action-btn" type="button" data-dashboard-go="syllabus">Open Syllabus</button></div>`;

    return `
        <div class="stats-grid">
            <div class="stat-card"><p>Completed Topics</p><h2>${units.length}</h2></div>
            <div class="stat-card"><p>Revision Due</p><h2>${due.length}</h2></div>
            <div class="stat-card"><p>Revised At Least Once</p><h2>${units.filter(unit => unit.record?.revisionCount > 0).length}</h2></div>
            <div class="stat-card"><p>Revision System</p><h2>Active</h2><small>Spaced repetition</small></div>
        </div>
        <div class="panel">
            <div class="calendar-heading-row"><div><h3 class="panel-title">Revision Queue</h3><p class="panel-description">Completed syllabus topics appear here automatically. Each revision updates the next review date.</p></div><select id="revisionFilter" class="task-filter-select"><option value="due">Due now</option><option value="all">All completed</option></select></div>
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

const STUDYHUB_DEFAULT_QUIZ_QUESTIONS = [];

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
            <p class="panel-description">Choose a category. Each question includes an answer and explanation. Results are saved automatically.</p>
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
            `).join("") : `<p class="empty-state">No quiz attempts yet.</p>`}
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
                <p class="quiz-feedback ${quizState.selectedIndex === question.answer ? "correct" : "wrong"}">${quizState.selectedIndex === question.answer ? "Correct answer! " : "Wrong answer! "}${escapeHTML(question.explain)}</p>
                <button class="primary-btn" type="button" data-quiz-action="next">${quizState.index === quizState.questions.length - 1 ? "Show Result" : "Next Question"}</button>
            ` : `<p class="page-subtitle">Select an option to see the explanation after answering.</p>`}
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

const STUDYHUB_DEFAULT_RESOURCES = [];

const STUDYHUB_CUSTOM_RESOURCES_KEY = "studyhub_custom_video_resources_v1";
let customVideoResources = readStudyHubStorage(STUDYHUB_CUSTOM_RESOURCES_KEY, []);
if (!Array.isArray(customVideoResources)) customVideoResources = [];
let STUDYHUB_RESOURCES = [...customVideoResources];
let editingCustomVideoId = null;

function saveCustomVideoResources() {
    const saved = writeStudyHubStorage(STUDYHUB_CUSTOM_RESOURCES_KEY, customVideoResources);
    if (saved) STUDYHUB_RESOURCES = [...customVideoResources];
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
    `).join("") : `<p class="empty-state">Subject reports will appear here after you add syllabus data.</p>`;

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
        <div class="panel"><div class="calendar-heading-row"><div><h3 class="panel-title">Saved Learning Resources</h3><p class="panel-description">Resources saved on the Resources page will appear here.</p></div><span class="badge">${savedResources.length} Saved</span></div></div>
        <div class="bookmark-list">${cards || `<div class="empty-syllabus"><h3>No bookmarks yet</h3><p>Save useful learning links on the Resources page to access them here.</p><button class="action-btn" type="button" data-dashboard-go="resources">Browse Resources</button></div>`}</div>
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

  // Sidebar stays open during background/cloud re-renders.
  // It is closed explicitly when the user selects a navigation item.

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
    workspace?.classList.remove("sidebar-open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
});

// =====================================
// MOBILE SIDEBAR
// =====================================

if (menuToggle && workspace) {
  menuToggle.setAttribute("type", "button");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.addEventListener("click", (event) => {
    // Keep this click away from any parent navigation/click handlers.
    event.preventDefault();
    event.stopPropagation();
    const isOpen = !workspace.classList.contains("sidebar-open");
    workspace.classList.toggle("sidebar-open", isOpen);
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

const themes = ["purple", "blue", "green", "light", "orange", "pink", "cyan", "red", "midnight", "custom"];

let currentTheme = "midnight";

const themeToggle = document.getElementById("themeToggle");
const themeName = document.getElementById("themeName");

function applyTheme(theme) {
  if (!themes.includes(theme)) return;

  currentTheme = theme;
  document.documentElement.dataset.theme = theme;

  // Keep the logo tint aligned with the active accent theme.
  const logoHueByTheme = { purple: "0deg", blue: "55deg", green: "105deg", light: "0deg", orange: "155deg", pink: "315deg", cyan: "75deg", red: "270deg", midnight: "35deg", custom: "0deg" };
  document.documentElement.style.setProperty("--logo-hue", logoHueByTheme[theme] || "0deg");

  if (theme === "custom") {
    let rgb = { r: 168, g: 85, b: 247 };
    try { rgb = JSON.parse(localStorage.getItem("studyhub_custom_rgb_v1") || "null") || rgb; } catch (_) {}
    const clamp = (value) => Math.max(0, Math.min(255, Number(value) || 0));
    const r = clamp(rgb.r), g = clamp(rgb.g), b = clamp(rgb.b);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    let hue = 0;
    if (delta) {
      if (max === r) hue = 60 * (((g - b) / delta) % 6);
      else if (max === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
    }
    document.documentElement.style.setProperty("--logo-hue", `${(hue + 360) % 360}deg`);
    document.documentElement.style.setProperty("--accent", `rgb(${r}, ${g}, ${b})`);
    document.documentElement.style.setProperty("--accent2", `rgb(${Math.round(r*.72)}, ${Math.round(g*.72)}, ${Math.round(b*.72)})`);
    document.documentElement.style.setProperty("--accent-soft", `rgba(${r}, ${g}, ${b}, .14)`);
  } else {
    ["--accent", "--accent2", "--accent-soft"].forEach((name) => document.documentElement.style.removeProperty(name));
  }
  if (themeToggle) themeToggle.setAttribute("aria-label", `Change color theme. Current theme: ${theme}`);

  if (themeName) themeName.textContent = theme === "custom" ? "" : theme.charAt(0).toUpperCase() + theme.slice(1);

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

// Custom RGB theme controls
function updateCustomColourPreview() {
  const values = ["customThemeR", "customThemeG", "customThemeB"].map((id) => {
    const input = document.getElementById(id);
    return Math.max(0, Math.min(255, Number(input?.value ?? 0)));
  });
  const hex = "#" + values.map((value) => value.toString(16).padStart(2, "0")).join("");
  const picker = document.getElementById("customThemeColorPicker");
  if (picker) picker.value = hex;
  const swatch = document.querySelector("#customThemePreview .rgb-preview-swatch");
  if (swatch) swatch.style.backgroundColor = hex;
}

document.addEventListener("fullscreenchange", () => {
  const modal = document.querySelector(".writing-pad-modal");
  const overlay = document.querySelector(".writing-pad-overlay");
  const button = document.querySelector('[data-writing-action="fullscreen"]');
  const active = !!modal && document.fullscreenElement === modal;
  modal?.classList.toggle("writing-pad-fullscreen", active);
  overlay?.classList.toggle("writing-pad-fullscreen-overlay", active);
  if (button) { button.textContent = active ? "⤢" : "⛶"; button.title = active ? "Exit full screen" : "Full screen"; }
});

pageContent.addEventListener("input", (event) => {
  if (event.target.matches("#customThemeR, #customThemeG, #customThemeB")) updateCustomColourPreview();
  if (event.target.matches("#customThemeColorPicker")) {
    const hex = event.target.value;
    const rgb = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
    ["customThemeR", "customThemeG", "customThemeB"].forEach((id, index) => {
      const input = document.getElementById(id);
      if (input) input.value = rgb[index];
    });
    const swatch = document.querySelector("#customThemePreview .rgb-preview-swatch");
    if (swatch) swatch.style.backgroundColor = hex;
  }
});

pageContent.addEventListener("click", (event) => {
  if (!event.target.closest("#applyCustomTheme")) return;
  const values = ["customThemeR", "customThemeG", "customThemeB"].map((id) => {
    const input = document.getElementById(id);
    return Math.max(0, Math.min(255, Number(input?.value ?? 0)));
  });
  const rgb = { r: values[0], g: values[1], b: values[2] };
  try { localStorage.setItem("studyhub_custom_rgb_v1", JSON.stringify(rgb)); } catch (error) { console.warn("Custom theme could not be saved:", error); }
  applyTheme("custom");
});

// Custom background and text appearance controls
const APPEARANCE_DEFAULTS = { bgMode: "gradient", bg1: "#080516", bg2: "#19233b", angle: 135, text: "#f1f5ff", navbar: "#10172b", sidebar: "#10172b", main: "#080516", cards: "#19233b" };
function setRgbInputs(prefix, hex) {
  const value = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
  [`${prefix}R`, `${prefix}G`, `${prefix}B`].forEach((id, i) => { const el = document.getElementById(id); if (el) el.value = rgb[i]; });
}
function getRgbHex(prefix) {
  const rgb = [`${prefix}R`, `${prefix}G`, `${prefix}B`].map((id) => Math.max(0, Math.min(255, Number(document.getElementById(id)?.value ?? 0))));
  return "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
}
function makeBackgroundValue(mode, first, second, angle) {
  return mode === "solid" ? first : `linear-gradient(${Math.max(0, Math.min(360, Number(angle) || 0))}deg, ${first}, ${second})`;
}
function applyCustomBackground(save = true) {
  const mode = document.getElementById("customBgMode")?.value || APPEARANCE_DEFAULTS.bgMode;
  const first = document.getElementById("customBgColor1")?.value || APPEARANCE_DEFAULTS.bg1;
  const second = document.getElementById("customBgColor2")?.value || APPEARANCE_DEFAULTS.bg2;
  const angle = Math.max(0, Math.min(360, Number(document.getElementById("customBgAngle")?.value ?? APPEARANCE_DEFAULTS.angle)));
  const background = makeBackgroundValue(mode, first, second, angle);
  document.documentElement.style.setProperty("--bg", background);
  document.body.style.background = background;
  const preview = document.getElementById("customBgPreview"); if (preview) preview.style.background = background;
  if (save) { try { localStorage.setItem("studyhub_custom_background_v1", JSON.stringify({ mode, first, second, angle })); } catch (e) { console.warn(e); } }
}
function applyCustomText(save = true) {
  const hex = document.getElementById("customTextColor")?.value || getRgbHex("customText");
  document.documentElement.style.setProperty("--text", hex);
  const preview = document.getElementById("customTextPreview"); if (preview) preview.style.color = hex;
  if (save) { try { localStorage.setItem("studyhub_custom_text_v1", hex); } catch (e) { console.warn(e); } }
}
function applyLayoutBackgrounds(save = true) {
  const values = {
    navbar: document.getElementById("customNavbarBg")?.value || APPEARANCE_DEFAULTS.navbar,
    sidebar: document.getElementById("customSidebarBg")?.value || APPEARANCE_DEFAULTS.sidebar,
    main: document.getElementById("customMainBg")?.value || APPEARANCE_DEFAULTS.main,
    cards: document.getElementById("customCardsBg")?.value || APPEARANCE_DEFAULTS.cards
  };
  const root = document.documentElement;
  root.style.setProperty("--custom-navbar-bg", values.navbar);
  root.style.setProperty("--custom-sidebar-bg", values.sidebar);
  root.style.setProperty("--custom-main-bg", values.main);
  root.style.setProperty("--custom-cards-bg", values.cards);
  const preview = document.getElementById("layoutBgPreview");
  if (preview) {
    preview.querySelector(".layout-preview-navbar").style.background = values.navbar;
    preview.querySelector(".layout-preview-sidebar").style.background = values.sidebar;
    preview.querySelector(".layout-preview-main").style.background = values.main;
    preview.querySelector(".layout-preview-card").style.background = values.cards;
  }
  if (save) { try { localStorage.setItem("studyhub_custom_layout_backgrounds_v1", JSON.stringify(values)); } catch (e) { console.warn(e); } }
}
function restoreAppearanceControls() {
  try {
    const bg = JSON.parse(localStorage.getItem("studyhub_custom_background_v1") || "null");
    if (bg) {
      const mode = document.getElementById("customBgMode"); if (mode) mode.value = bg.mode || APPEARANCE_DEFAULTS.bgMode;
      const c1 = document.getElementById("customBgColor1"); if (c1) c1.value = bg.first || APPEARANCE_DEFAULTS.bg1;
      const c2 = document.getElementById("customBgColor2"); if (c2) c2.value = bg.second || APPEARANCE_DEFAULTS.bg2;
      const angle = document.getElementById("customBgAngle"); if (angle) angle.value = bg.angle ?? APPEARANCE_DEFAULTS.angle;
      const preview = document.getElementById("customBgPreview"); if (preview) preview.style.background = makeBackgroundValue(bg.mode, bg.first, bg.second, bg.angle);
    }
    const savedLayouts = JSON.parse(localStorage.getItem("studyhub_custom_layout_backgrounds_v1") || "null");
    if (savedLayouts) {
      [["customNavbarBg", savedLayouts.navbar], ["customSidebarBg", savedLayouts.sidebar], ["customMainBg", savedLayouts.main], ["customCardsBg", savedLayouts.cards]].forEach(([id, value]) => { const el = document.getElementById(id); if (el && value) el.value = value; });
      applyLayoutBackgrounds(false);
    }
    const savedText = localStorage.getItem("studyhub_custom_text_v1");
    if (savedText) {
      const picker = document.getElementById("customTextColor"); if (picker) picker.value = savedText;
      setRgbInputs("customText", savedText);
      const preview = document.getElementById("customTextPreview"); if (preview) preview.style.color = savedText;
    }
  } catch (e) { console.warn("Appearance preferences could not be loaded:", e); }
}
document.addEventListener("fullscreenchange", () => {
  const modal = document.querySelector(".writing-pad-modal");
  const overlay = document.querySelector(".writing-pad-overlay");
  const button = document.querySelector('[data-writing-action="fullscreen"]');
  const active = !!modal && document.fullscreenElement === modal;
  modal?.classList.toggle("writing-pad-fullscreen", active);
  overlay?.classList.toggle("writing-pad-fullscreen-overlay", active);
  if (button) { button.textContent = active ? "⤢" : "⛶"; button.title = active ? "Exit full screen" : "Full screen"; }
});

pageContent.addEventListener("input", (event) => {
  if (event.target.matches("#customTextColor")) {
    setRgbInputs("customText", event.target.value);
    const preview = document.getElementById("customTextPreview"); if (preview) preview.style.color = event.target.value;
  }
  if (event.target.matches("#customTextR, #customTextG, #customTextB")) {
    const hex = getRgbHex("customText");
    const picker = document.getElementById("customTextColor"); if (picker) picker.value = hex;
    const preview = document.getElementById("customTextPreview"); if (preview) preview.style.color = hex;
  }
  if (event.target.matches("#customNavbarBg, #customSidebarBg, #customMainBg, #customCardsBg")) applyLayoutBackgrounds(false);
  if (event.target.matches("#customBgColor1, #customBgColor2, #customBgMode, #customBgAngle")) {
    const mode = document.getElementById("customBgMode")?.value || "gradient";
    const first = document.getElementById("customBgColor1")?.value || APPEARANCE_DEFAULTS.bg1;
    const second = document.getElementById("customBgColor2")?.value || APPEARANCE_DEFAULTS.bg2;
    const angle = document.getElementById("customBgAngle")?.value || 135;
    const preview = document.getElementById("customBgPreview"); if (preview) preview.style.background = makeBackgroundValue(mode, first, second, angle);
  }
});
pageContent.addEventListener("click", (event) => {
  if (event.target.closest("#applyCustomBackground")) applyCustomBackground(true);
  if (event.target.closest("#applyCustomText")) applyCustomText(true);
  if (event.target.closest("#applyLayoutBackgrounds")) applyLayoutBackgrounds(true);
  if (event.target.closest("#resetAppearance")) {
    ["studyhub_theme_v1", "studyhub_custom_rgb_v1", "studyhub_custom_background_v1", "studyhub_custom_text_v1", "studyhub_custom_layout_backgrounds_v1"].forEach((key) => { try { localStorage.removeItem(key); } catch (_) {} });
    ["--accent", "--accent2", "--accent-soft", "--bg", "--text", "--custom-navbar-bg", "--custom-sidebar-bg", "--custom-main-bg", "--custom-cards-bg"].forEach((name) => document.documentElement.style.removeProperty(name));
    document.body.style.removeProperty("background");
    applyTheme("midnight");
    const bgMode = document.getElementById("customBgMode"); if (bgMode) bgMode.value = APPEARANCE_DEFAULTS.bgMode;
    const bg1 = document.getElementById("customBgColor1"); if (bg1) bg1.value = APPEARANCE_DEFAULTS.bg1;
    const bg2 = document.getElementById("customBgColor2"); if (bg2) bg2.value = APPEARANCE_DEFAULTS.bg2;
    const angle = document.getElementById("customBgAngle"); if (angle) angle.value = APPEARANCE_DEFAULTS.angle;
    [["customNavbarBg", APPEARANCE_DEFAULTS.navbar], ["customSidebarBg", APPEARANCE_DEFAULTS.sidebar], ["customMainBg", APPEARANCE_DEFAULTS.main], ["customCardsBg", APPEARANCE_DEFAULTS.cards]].forEach(([id, value]) => { const el = document.getElementById(id); if (el) el.value = value; });
    const layoutPreview = document.getElementById("layoutBgPreview"); if (layoutPreview) { layoutPreview.querySelector(".layout-preview-navbar").style.background = APPEARANCE_DEFAULTS.navbar; layoutPreview.querySelector(".layout-preview-sidebar").style.background = APPEARANCE_DEFAULTS.sidebar; layoutPreview.querySelector(".layout-preview-main").style.background = APPEARANCE_DEFAULTS.main; layoutPreview.querySelector(".layout-preview-card").style.background = APPEARANCE_DEFAULTS.cards; }
    const textPicker = document.getElementById("customTextColor"); if (textPicker) textPicker.value = APPEARANCE_DEFAULTS.text;
    setRgbInputs("customText", APPEARANCE_DEFAULTS.text);
    const bgPreview = document.getElementById("customBgPreview"); if (bgPreview) bgPreview.style.background = makeBackgroundValue(APPEARANCE_DEFAULTS.bgMode, APPEARANCE_DEFAULTS.bg1, APPEARANCE_DEFAULTS.bg2, APPEARANCE_DEFAULTS.angle);
    const textPreview = document.getElementById("customTextPreview"); if (textPreview) textPreview.style.color = APPEARANCE_DEFAULTS.text;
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

const DEFAULT_TASKS = [];


// LOAD TASKS

function loadTaskData() {

    try {

        const savedTasks = localStorage.getItem(TASK_STORAGE_KEY);

        if (savedTasks !== null) {

            const parsed = JSON.parse(savedTasks);

            if (Array.isArray(parsed)) {
                const demoTaskIds = new Set([
                    "task-demo-1", "task-demo-2", "task-demo-3", "task-demo-4", "task-demo-5"
                ]);
                const cleanedTasks = parsed.filter((task) => !demoTaskIds.has(String(task?.id || "")));
                if (cleanedTasks.length !== parsed.length) {
                    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(cleanedTasks));
                }
                return cleanedTasks;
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

        alert("The task could not be saved. Check your browser storage.");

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
                    Change your search or filters,
                    or add a new task.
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


        if (!confirm(`Are you sure you want to delete the task "${task.title}"?`)) {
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

        alert("Task not found. Refresh the page and try again.");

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

        alert("A task title is required.");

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

        mode: "stopwatch",

        duration: 0,

        remaining: 0,

        isRunning: false,

        endsAt: null,

        stopwatchElapsed: 0,

        stopwatchStartedAt: null,

        lastTickAt: null,

        todaySeconds: 0,

        studyHistory: {},

        completedSessions: 0,

        todayDate: getStudyTimerDate(),

        statusMessage: "Timer is clear. Choose a mode or set a duration, then press Start."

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


            // A page reload must never auto-start the timer.
            // Freeze any previously running session and require an explicit Start click.
            if (state.isRunning) {
                if (state.mode === "stopwatch") {
                    const startedAt = Number(state.stopwatchStartedAt);
                    if (Number.isFinite(startedAt) && startedAt > 0) {
                        state.stopwatchElapsed = Math.max(
                            0,
                            Number(state.stopwatchElapsed) || 0,
                            Math.floor((Date.now() - startedAt) / 1000) +
                                (Number(state.stopwatchElapsed) || 0)
                        );
                    }
                    state.stopwatchStartedAt = null;
                } else {
                    const endsAt = Number(state.endsAt);
                    if (Number.isFinite(endsAt) && endsAt > 0) {
                        state.remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
                    }
                    if (state.remaining <= 0) {
                        state.remaining = 0;
                        state.statusMessage = "Session completed! Great work.";
                        if (["pomodoro", "deepFocus", "custom"].includes(state.mode)) {
                            state.completedSessions++;
                        }
                    } else {
                        state.statusMessage = "Timer paused after page reload. Press Start to continue.";
                    }
                    state.endsAt = null;
                }
                state.isRunning = false;
                state.lastTickAt = null;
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
                                STOPWATCH
                            </small>

                            <div
                                class="timer-display"
                                id="timerDisplay">

                                00:00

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

                            value=""

                        >


                        <button

                            class="small-button"

                            id="timerApplyCustom"

                            type="button">

                            Set Custom Time

                        </button>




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

        alert("Enter a time between 1 and 600 minutes.");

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
// TIMER START REQUIRES AN EXPLICIT USER ACTION
// =====================================
// Running state is intentionally paused by loadStudyTimerState() after reload.
// Do not start the ticker automatically during application startup.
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

document.addEventListener("click", (event) => {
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
    event.preventDefault();
    event.stopPropagation();
    openSubjectModal();
    return;
  }

  // EDIT SUBJECT
  else if (action === "edit-subject") {
    event.preventDefault();
    event.stopPropagation();
    openSubjectModal(subjectId);
    return;
  }

  // DELETE SUBJECT
  else if (action === "delete-subject") {
    const subject = getSyllabusSubject(subjectId);

    if (!subject) return;

    const confirmed = confirm(
      `Are you sure you want to delete the syllabus "${subject.name}"? All of its topics and subtopics will also be deleted.`,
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
      `Are you sure you want to delete the topic "${topic.name}"?`,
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
      `Are you sure you want to delete the subtopic "${subtopic.name}"?`,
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

document.addEventListener("submit", (event) => {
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
    alert("The name field cannot be empty.");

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

                ${Array.isArray(note.writingPages) ? `<div class="saved-writing-pages">${note.writingPages.map((src, i) => `<div class="saved-writing-page"><small>Page ${i + 1}</small><img src="${src}" alt="Handwritten page ${i + 1}"></div>`).join("")}</div>` : ""}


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
// STUDYHUB MULTI-PAGE WRITING PAD
// =====================================
let studyHubWritingPages = [];
let studyHubWritingUndo = [];
let studyHubWritingTool = "pen";
let studyHubWritingColor = "#172033";
let studyHubWritingSize = 3;
let studyHubWritingTitle = "My Handwritten Notes";
let studyHubWritingPageStyle = "ruled";
let studyHubWritingPageTheme = "light";
let studyHubWritingActivePage = 0;

function openStudyHubWritingPad() {
  const root = document.getElementById("notesModalRoot");
  if (!root) return;
  studyHubWritingPages = [];
  studyHubWritingUndo = [];
  studyHubWritingTool = "pen";
  studyHubWritingColor = "#172033";
  studyHubWritingSize = 3;
  studyHubWritingPageStyle = "ruled";
  studyHubWritingPageTheme = "light";
  studyHubWritingActivePage = 0;
  root.innerHTML = `
    <div class="modal-overlay writing-pad-overlay">
      <section class="writing-pad-modal" role="dialog" aria-modal="true" aria-label="Writing Pad">
        <header class="writing-pad-header">
          <div><h2>✍️ Writing Pad</h2><p>Write, scroll through pages and save your notebook as PDF.</p></div>
          <div class="writing-header-actions"><button type="button" class="writing-tool writing-tools-toggle" data-writing-action="toggle-tools" aria-expanded="true" title="Hide tools">Hide tools</button><button type="button" class="writing-tool" data-writing-action="fullscreen" title="Full screen" aria-label="Full screen">⛶</button><button type="button" class="modal-close" data-writing-action="close">×</button></div>
        </header>
        <div class="writing-pad-tools">
          <input id="writingNoteTitle" type="text" maxlength="100" value="My Handwritten Notes" aria-label="Notebook title">
          <button type="button" class="writing-tool active" data-writing-tool="pen">✏️ Pen</button>
          <button type="button" class="writing-tool" data-writing-tool="highlighter">🖍️ Highlight</button>
          <button type="button" class="writing-tool" data-writing-tool="eraser">🧽 Eraser</button>
          <label class="writing-color-label">Colour <input type="color" id="writingPenColor" value="${studyHubWritingColor}"></label>
          <label class="writing-size-label">Size <input type="range" id="writingPenSize" min="1" max="18" value="3"></label>
          <label class="writing-page-style-label">Style <select id="writingPageStyle"><option value="ruled">Ruled</option><option value="plain">Plain</option><option value="grid">Grid</option><option value="dotted">Dotted</option></select></label>
          <label class="writing-page-style-label">Page colour <select id="writingPageTheme"><option value="light">White</option><option value="dark">Dark</option></select></label>
          <button type="button" class="writing-tool" data-writing-action="undo">↶ Undo</button>
          <button type="button" class="writing-tool" data-writing-action="clear">Clear page</button>
          <button type="button" class="writing-tool" data-writing-action="add-page">＋ Add page</button>
        </div>
        <div class="writing-pages-scroll" id="writingPagesScroll" aria-label="Notebook pages"></div>
        <footer class="writing-pad-footer">
          <div class="writing-page-navigation"><button type="button" class="writing-tool" data-writing-action="previous-page" aria-label="Previous page">← Previous</button><span id="writingPageCount">Page 1 / 1</span><button type="button" class="writing-tool" data-writing-action="next-page" aria-label="Next page">Next →</button></div>
          <span>Swipe or use Previous / Next</span>
          <div><button type="button" class="secondary-btn" data-writing-action="close">Cancel</button>
          <button type="button" class="secondary-btn" data-writing-action="pdf">⬇ Save PDF</button>
          <button type="button" class="primary-btn" data-writing-action="save">Save Notebook</button></div>
        </footer>
      </section>
    </div>`;
  addStudyHubWritingPage();
  const holder = document.getElementById("writingPagesScroll");
  holder?.addEventListener("scroll", () => {
    if (!studyHubWritingPages.length) return;
    const center = holder.scrollLeft + holder.clientWidth / 2;
    let nearest = 0, distance = Infinity;
    studyHubWritingPages.forEach(({page}, index) => {
      const pageCenter = page.offsetLeft + page.offsetWidth / 2;
      const delta = Math.abs(center - pageCenter);
      if (delta < distance) { distance = delta; nearest = index; }
    });
    studyHubWritingActivePage = nearest;
    updateStudyHubWritingPageNavigation();
  }, {passive:true});
}

function addStudyHubWritingPage() {
  const holder = document.getElementById("writingPagesScroll");
  if (!holder) return;
  const pageNo = studyHubWritingPages.length + 1;
  const page = document.createElement("section");
  page.className = `writing-paper-page writing-style-${studyHubWritingPageStyle} writing-theme-${studyHubWritingPageTheme}`;
  page.innerHTML = `<div class="writing-paper-heading"><span class="writing-page-title">${escapeHTML(studyHubWritingTitle)}</span><span>Page ${pageNo}</span></div><canvas class="writing-paper-canvas" width="900" height="1120" aria-label="Writing page ${pageNo}"></canvas>`;
  holder.appendChild(page);
  const canvas = page.querySelector("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  studyHubWritingPages.push({canvas, page});
  studyHubWritingUndo.push([]);
  bindStudyHubWritingCanvas(canvas, ctx, pageNo - 1);
  const count = document.getElementById("writingPageCount");
  studyHubWritingActivePage = pageNo - 1;
  updateStudyHubWritingPageNavigation();
  requestAnimationFrame(() => holder.scrollTo({left: page.offsetLeft - holder.offsetLeft, behavior:"smooth"}));
}

function updateStudyHubWritingPageNavigation() {
  const count = document.getElementById("writingPageCount");
  const previous = document.querySelector('[data-writing-action="previous-page"]');
  const next = document.querySelector('[data-writing-action="next-page"]');
  if (count) count.textContent = `Page ${studyHubWritingActivePage + 1} / ${studyHubWritingPages.length}`;
  if (previous) previous.disabled = studyHubWritingActivePage <= 0;
  if (next) next.disabled = studyHubWritingActivePage >= studyHubWritingPages.length - 1;
}

function goToStudyHubWritingPage(index) {
  const holder = document.getElementById("writingPagesScroll");
  const target = studyHubWritingPages[index]?.page;
  if (!holder || !target) return;
  studyHubWritingActivePage = Math.max(0, Math.min(index, studyHubWritingPages.length - 1));
  holder.scrollTo({left: target.offsetLeft - holder.offsetLeft, behavior: "smooth"});
  updateStudyHubWritingPageNavigation();
}

function bindStudyHubWritingCanvas(canvas, ctx, pageIndex) {
  let drawing = false;
  let last = null;
  let needsNextPage = false;
  const snapshot = () => {
    const stack = studyHubWritingUndo[pageIndex];
    stack.push(canvas.toDataURL("image/png"));
    if (stack.length > 25) stack.shift();
  };
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    last = {x:(event.clientX-rect.left)*canvas.width/rect.width, y:(event.clientY-rect.top)*canvas.height/rect.height};
    needsNextPage = last.y >= canvas.height - 120;
    snapshot();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing || !last) return;
    const rect = canvas.getBoundingClientRect();
    const point = {x:(event.clientX-rect.left)*canvas.width/rect.width, y:(event.clientY-rect.top)*canvas.height/rect.height};
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = studyHubWritingTool === "eraser" ? studyHubWritingSize * 7 : studyHubWritingSize;
    ctx.globalCompositeOperation = studyHubWritingTool === "eraser" ? "destination-out" : "source-over";
    ctx.strokeStyle = studyHubWritingTool === "highlighter" ? studyHubWritingColor + "55" : studyHubWritingColor;
    if (studyHubWritingTool === "highlighter") ctx.lineWidth = Math.max(12, studyHubWritingSize * 4);
    ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(point.x,point.y); ctx.stroke(); ctx.restore();
    last = point;
    if (point.y >= canvas.height - 120) needsNextPage = true;
  });
  const stop = () => {
    if (!drawing) return;
    drawing = false; last = null;
    // Add a fresh page automatically when handwriting reaches the bottom edge.
    if (needsNextPage && pageIndex === studyHubWritingPages.length - 1) addStudyHubWritingPage();
    needsNextPage = false;
  };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
  canvas.addEventListener("pointerleave", stop);
}

function getStudyHubWritingPageImages() {
  return studyHubWritingPages.map(({canvas, page}) => {
    // Export the visible page background together with handwriting so the
    // saved notebook/PDF keeps the exact light/dark page appearance.
    const output = document.createElement("canvas");
    output.width = canvas.width;
    output.height = canvas.height;
    const ctx = output.getContext("2d");
    const isDark = page?.classList.contains("writing-theme-dark");
    const style = ["ruled", "grid", "dotted", "plain"].find(name => page?.classList.contains(`writing-style-${name}`)) || "ruled";
    const bg = isDark ? "#111827" : "#ffffff";
    const line = isDark ? (style === "dotted" ? "#64748b" : "#374151") : (style === "dotted" ? "#b9c7d9" : "#dce5f0");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.save();
    ctx.strokeStyle = line;
    ctx.fillStyle = line;
    ctx.lineWidth = 1;
    if (style === "ruled") {
      for (let y = 42; y < output.height; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(output.width, y); ctx.stroke(); }
    } else if (style === "grid") {
      for (let x = 28; x < output.width; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, output.height); ctx.stroke(); }
      for (let y = 28; y < output.height; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(output.width, y); ctx.stroke(); }
    } else if (style === "dotted") {
      for (let y = 11; y < output.height; y += 22) for (let x = 11; x < output.width; x += 22) { ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    ctx.drawImage(canvas, 0, 0);
    return output.toDataURL("image/png");
  });
}

function exportStudyHubWritingPDF() {
  const images = getStudyHubWritingPageImages();
  const title = (document.getElementById("writingNoteTitle")?.value || "My Handwritten Notes").trim() || "My Handwritten Notes";
  const printWindow = window.open("", "_blank");
  if (!printWindow) { alert("Allow pop-ups to create the PDF."); return; }
  const pages = images.map((src, i) => `<section class="page"><img src="${src}"><small>${i+1} / ${images.length}</small></section>`).join("");
  printWindow.document.write(`<!doctype html><html><head><title>${escapeHTML(title)}</title><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial}.page{width:210mm;height:297mm;position:relative;page-break-after:always;display:flex;align-items:center;justify-content:center;padding:8mm}.page img{width:100%;height:100%;object-fit:contain}.page small{position:absolute;bottom:3mm;right:8mm;color:#777}@media print{.page:last-child{page-break-after:auto}}</style></head><body>${pages}<script>window.onload=()=>{setTimeout(()=>window.print(),350)};<\/script></body></html>`);
  printWindow.document.close();
}

async function saveStudyHubWritingNotebook() {
  const title = (document.getElementById("writingNoteTitle")?.value || "My Handwritten Notes").trim();
  if (!title) { alert("Enter a notebook title."); return; }
  const pages = getStudyHubWritingPageImages();
  const note = {id:createSyllabusId("note"), title, content:`Handwritten notebook • ${pages.length} pages`, writingPages:pages, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()};
  try {
    await saveNoteToDB(note);
    notesData = await getAllNotesFromDB();
    closeNotesModal();
    renderPage("notes");
  } catch (error) {
    console.error("Writing notebook save error:", error);
    alert("The notebook could not be saved. Check your browser storage space.");
  }
}

document.addEventListener("click", async (event) => {
  const button = event.target.closest("#notesModalRoot [data-writing-action], #notesModalRoot [data-writing-tool]");
  if (!button) return;
  if (button.dataset.writingTool) {
    studyHubWritingTool = button.dataset.writingTool;
    document.querySelectorAll("[data-writing-tool]").forEach(el => el.classList.toggle("active", el === button));
    return;
  }
  const action = button.dataset.writingAction;
  if (action === "close") closeNotesModal();
  if (action === "add-page") addStudyHubWritingPage();
  if (action === "toggle-tools") {
    const modal = document.querySelector(".writing-pad-modal");
    const toggle = document.querySelector('[data-writing-action="toggle-tools"]');
    if (modal && toggle) {
      const hidden = modal.classList.toggle("writing-tools-hidden");
      toggle.textContent = hidden ? "Show tools" : "Hide tools";
      toggle.title = hidden ? "Show writing tools" : "Hide writing tools";
      toggle.setAttribute("aria-expanded", String(!hidden));
    }
    return;
  }
  if (action === "fullscreen") {
    const modal = document.querySelector(".writing-pad-modal");
    const overlay = document.querySelector(".writing-pad-overlay");
    if (modal) {
      if (document.fullscreenElement === modal) {
        document.exitFullscreen?.();
      } else if (modal.requestFullscreen) {
        modal.requestFullscreen().catch(() => {
          modal.classList.toggle("writing-pad-fullscreen");
          overlay?.classList.toggle("writing-pad-fullscreen-overlay", modal.classList.contains("writing-pad-fullscreen"));
        });
      } else {
        modal.classList.toggle("writing-pad-fullscreen");
        overlay?.classList.toggle("writing-pad-fullscreen-overlay", modal.classList.contains("writing-pad-fullscreen"));
      }
      const isFull = document.fullscreenElement === modal || modal.classList.contains("writing-pad-fullscreen");
      button.textContent = isFull ? "⤢" : "⛶";
      button.title = isFull ? "Exit full screen" : "Full screen";
    }
  }
  if (action === "previous-page") goToStudyHubWritingPage(studyHubWritingActivePage - 1);
  if (action === "next-page") goToStudyHubWritingPage(studyHubWritingActivePage + 1);
  if (action === "save") await saveStudyHubWritingNotebook();
  if (action === "pdf") exportStudyHubWritingPDF();
  if (action === "clear") {
    const canvas = studyHubWritingPages[studyHubWritingPages.length - 1]?.canvas;
    if (canvas && confirm("Are you sure you want to clear the current page?")) {
      const ctx = canvas.getContext("2d"); ctx.clearRect(0,0,canvas.width,canvas.height);
    }
  }
  if (action === "undo") {
    const index = studyHubWritingPages.length - 1;
    const canvas = studyHubWritingPages[index]?.canvas;
    const previous = studyHubWritingUndo[index]?.pop();
    if (canvas && previous) { const img = new Image(); img.onload=()=>canvas.getContext("2d").drawImage(img,0,0); img.src=previous; }
  }
});
document.addEventListener("fullscreenchange", () => {
  const modal = document.querySelector(".writing-pad-modal");
  const overlay = document.querySelector(".writing-pad-overlay");
  const button = document.querySelector('[data-writing-action="fullscreen"]');
  const active = !!modal && document.fullscreenElement === modal;
  modal?.classList.toggle("writing-pad-fullscreen", active);
  overlay?.classList.toggle("writing-pad-fullscreen-overlay", active);
  if (button) { button.textContent = active ? "⤢" : "⛶"; button.title = active ? "Exit full screen" : "Full screen"; }
});

pageContent.addEventListener("input", (event) => {
  if (event.target.id === "writingPenColor") studyHubWritingColor = event.target.value;
  if (event.target.id === "writingPageStyle") {
    studyHubWritingPageStyle = event.target.value;
    const current = studyHubWritingPages[studyHubWritingActivePage];
    if (current) current.page.className = `writing-paper-page writing-style-${studyHubWritingPageStyle} writing-theme-${studyHubWritingPageTheme}`;
  }
  if (event.target.id === "writingPageTheme") {
    studyHubWritingPageTheme = event.target.value;
    const current = studyHubWritingPages[studyHubWritingActivePage];
    if (current) current.page.className = `writing-paper-page writing-style-${studyHubWritingPageStyle} writing-theme-${studyHubWritingPageTheme}`;
    const colorInput = document.getElementById("writingPenColor");
    if (colorInput) {
      const nextColor = studyHubWritingPageTheme === "dark" ? "#f8fafc" : "#172033";
      studyHubWritingColor = nextColor; colorInput.value = nextColor;
    }
  }
  if (event.target.id === "writingPenSize") studyHubWritingSize = Number(event.target.value);
  if (event.target.id === "writingNoteTitle") {
    studyHubWritingTitle = event.target.value;
    document.querySelectorAll(".writing-page-title").forEach(el => el.textContent = studyHubWritingTitle);
  }
});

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

  // OPEN MULTI-PAGE HANDWRITING PAD

  if (action === "write") {
    openStudyHubWritingPad();
  }

  // ADD NOTES

  else if (action === "add") {
    event.preventDefault();
    event.stopPropagation();
    showNotesModal();
    return;
  }

  // EDIT NOTES
  else if (action === "edit") {
    event.preventDefault();
    event.stopPropagation();
    showNotesModal(noteId);
    return;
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
      `Are you sure you want to delete the note "${note.title}"? The attached PDF will also be deleted.`,
    );

    if (!confirmed) return;

    try {
      await deleteNoteFromDB(noteId);

      notesData = await getAllNotesFromDB();

      renderPage("notes");
    } catch (error) {
      console.error(error);

      alert("The note could not be deleted.");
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
    alert("Note not found. Refresh the notes list.");

    return;
  }

  const formData = new FormData(form);

  const title = String(formData.get("title") || "").trim();

  const content = String(formData.get("content") || "").trim();

  const fileInput = form.querySelector('input[name="pdf"]');

  const file = fileInput.files[0] || null;

  const removePdf = formData.get("removePdf") === "on";

  if (!title) {
    alert("A note title is required.");

    return;
  }

  // Check file type

  if (file) {
    const validPDF =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!validPDF) {
      alert("Only PDF files can be uploaded.");

      return;
    }

    // Maximum 50 MB

    if (file.size > 50 * 1024 * 1024) {
      alert("The PDF file must be smaller than 50 MB.");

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
    alert("Enter note content or upload a PDF.");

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

    alert("The note could not be saved. Your browser storage may be full.");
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
let activePDFEditMode = false;
let activePDFEditTool = "pen";
let activePDFEditColor = "#e53935";
let activePDFEditDrawing = false;
let activePDFEditLastPoint = null;

// =====================================
// OPEN PDF
// =====================================

async function openNotesPDF(noteId) {
  const note = getNoteById(noteId);

  if (!note || !note.pdfBlob) {
    alert("PDF file not found.");

    return;
  }

  if (!window.pdfjsLib) {
    alert(
      "PDF.js could not be loaded. Check your internet connection and refresh the page.",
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
  activePDFEditMode = false;

  root.innerHTML = `

        <div class="pdf-viewer-overlay">

            <div class="pdf-viewer-shell">


                <div class="pdf-toolbar">


                    <div class="pdf-toolbar-title"
                         title="${escapeHTML(note.pdfName)}">

                        📄 ${escapeHTML(note.pdfName)}

                    </div>

                    <div class="pdf-toolbar-group pdf-edit-toolbar">
                        <button class="pdf-control-btn" type="button" data-pdf-action="edit-toggle">✎ Edit</button>
                        <span class="pdf-edit-tools-wrap" id="pdfEditToolsWrap">
                            <select id="pdfEditTool" class="pdf-edit-select" aria-label="Edit tool">
                                <option value="pen">Pen</option>
                                <option value="highlighter">Highlight</option>
                                <option value="text">Add text</option>
                                <option value="eraser">Eraser</option>
                            </select>
                            <input id="pdfEditColor" type="color" value="#e53935" title="Edit colour">
                            <button class="pdf-control-btn" type="button" data-pdf-action="edit-save">Save edits</button>
                        </span>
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


                    <button class="pdf-control-btn pdf-toolbar-tools-toggle" type="button" data-pdf-action="fullscreen-tools-toggle" aria-expanded="true" title="Hide tools">↓ Hide tools</button>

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

                <button class="pdf-fullscreen-tools-toggle" type="button" data-pdf-action="fullscreen-tools-toggle" aria-expanded="true" title="Hide tools">↓ Hide tools</button>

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
                        The PDF could not be opened.
                        The file may be damaged, password-protected, or unsupported.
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

    const fullscreenOverlay = document.querySelector("#pdfViewerRoot .pdf-viewer-overlay");
    const isFullscreenFit = !!fullscreenOverlay && (
        document.fullscreenElement === fullscreenOverlay ||
        fullscreenOverlay.classList.contains("pdf-expanded")
    );
    const fitScale = Math.min(
        widthScale,
        heightScale,
        isFullscreenFit ? Infinity : 2.5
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

    const isFullscreen = !!document.fullscreenElement || document.querySelector("#pdfViewerRoot .pdf-viewer-overlay")?.classList.contains("pdf-expanded");
    const edgeSpace = isFullscreen ? 12 : 36;
    const maxWidth = Math.max(1, area.clientWidth - edgeSpace);
    const maxHeight = Math.max(1, area.clientHeight - edgeSpace);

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
        await ensurePDFEditCanvas();
        updatePDFZoomLabel();

    }

    catch (error) {

        if (error.name !== "RenderingCancelledException") {

            console.error(error);

        }

    }

}


// =====================================
// PDF PAGE EDITING (ANNOTATIONS)
// =====================================
async function ensurePDFEditCanvas() {
    const stage = document.getElementById("pdfStage");
    const pdfCanvas = document.getElementById("pdfSlideCanvas");
    if (!stage || !pdfCanvas) return;
    let layer = document.getElementById("pdfEditCanvas");
    if (!layer) {
        layer = document.createElement("canvas");
        layer.id = "pdfEditCanvas";
        layer.className = "pdf-edit-canvas";
        stage.appendChild(layer);
        layer.addEventListener("pointerdown", startPDFAnnotation);
        layer.addEventListener("pointermove", movePDFAnnotation);
        layer.addEventListener("pointerup", endPDFAnnotation);
        layer.addEventListener("pointercancel", endPDFAnnotation);
        layer.addEventListener("pointerleave", endPDFAnnotation);
    }
    layer.width = pdfCanvas.width;
    layer.height = pdfCanvas.height;
    layer.style.width = pdfCanvas.style.width;
    layer.style.height = pdfCanvas.style.height;
    const left = pdfCanvas.offsetLeft;
    const top = pdfCanvas.offsetTop;
    layer.style.left = `${left}px`;
    layer.style.top = `${top}px`;
    layer.style.pointerEvents = activePDFEditMode ? "auto" : "none";
    const note = getNoteById(activePDFNoteId);
    const saved = note?.pdfAnnotations?.[activePDFPage];
    const ctx = layer.getContext("2d");
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (saved) {
        const image = new Image();
        image.onload = () => ctx.drawImage(image, 0, 0, layer.width, layer.height);
        image.src = saved;
    }
}

function getPDFEditPoint(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
}

function startPDFAnnotation(event) {
    const layer = event.currentTarget;
    if (!activePDFEditMode) return;
    const tool = document.getElementById("pdfEditTool")?.value || activePDFEditTool;
    activePDFEditTool = tool;
    const point = getPDFEditPoint(event, layer);
    const ctx = layer.getContext("2d");
    if (tool === "text") {
        openPDFTextEditor(layer, point);
        return;
    }
    activePDFEditDrawing = true;
    activePDFEditLastPoint = point;
    layer.setPointerCapture?.(event.pointerId);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    ctx.strokeStyle = activePDFEditColor;
    ctx.lineWidth = tool === "highlighter" ? Math.max(12, layer.width / 70) : (tool === "eraser" ? Math.max(20, layer.width / 35) : Math.max(2, layer.width / 350));
    ctx.globalAlpha = tool === "highlighter" ? 0.28 : 1;
}

function openPDFTextEditor(layer, point) {
    document.getElementById("pdfTextEditor")?.remove();
    const editor = document.createElement("div");
    editor.id = "pdfTextEditor";
    editor.className = "pdf-text-editor";
    editor.innerHTML = `
      <div class="pdf-text-editor-head"><span>✎ Add PDF Text</span><button type="button" data-text-editor="close" aria-label="Close">×</button></div>
      <textarea class="pdf-text-editor-input" placeholder="Enter your text..." rows="3"></textarea>
      <div class="pdf-text-editor-controls">
        <label>Size <input type="range" min="12" max="96" value="28" data-text-size></label>
        <strong data-text-size-label>28 px</strong>
        <button type="button" data-text-editor="smaller">A−</button>
        <button type="button" data-text-editor="larger">A+</button>
        <button type="button" data-text-editor="apply">Add</button>
      </div>`;
    const stage = document.getElementById("pdfStage");
    stage.appendChild(editor);
    const x = Math.max(8, Math.min(point.x * (layer.clientWidth / layer.width), layer.clientWidth - 260));
    const y = Math.max(8, Math.min(point.y * (layer.clientHeight / layer.height), layer.clientHeight - 150));
    editor.style.left = `${x}px`;
    editor.style.top = `${y}px`;
    const input = editor.querySelector("textarea");
    const sizeInput = editor.querySelector("[data-text-size]");
    const sizeLabel = editor.querySelector("[data-text-size-label]");
    input.focus();
    sizeInput.addEventListener("input", () => sizeLabel.textContent = `${sizeInput.value} px`);
    editor.addEventListener("click", (e) => {
      const action = e.target.closest("[data-text-editor]")?.dataset.textEditor;
      if (!action) return;
      if (action === "close") editor.remove();
      if (action === "smaller" || action === "larger") {
        sizeInput.value = Math.max(12, Math.min(96, Number(sizeInput.value) + (action === "larger" ? 4 : -4)));
        sizeLabel.textContent = `${sizeInput.value} px`;
      }
      if (action === "apply") {
        const value = input.value.trim();
        if (!value) { input.focus(); return; }
        const ctx = layer.getContext("2d");
        const rect = editor.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        const scaleX = layer.width / layer.getBoundingClientRect().width;
        const scaleY = layer.height / layer.getBoundingClientRect().height;
        const drawX = (rect.left - stageRect.left + 10) * scaleX;
        const drawY = (rect.top - stageRect.top + editor.querySelector(".pdf-text-editor-head").offsetHeight + 8) * scaleY;
        const fontSize = Number(sizeInput.value) * scaleY;
        const availableWidth = Math.max(40, (editor.clientWidth - 20) * scaleX);
        ctx.save();
        ctx.fillStyle = activePDFEditColor;
        ctx.font = `${fontSize}px Arial`;
        ctx.textBaseline = "top";
        let lineY = drawY;
        const lineHeight = fontSize * 1.25;
        value.split(/\r?\n/).forEach((paragraph) => {
          const words = paragraph.split(/\s+/);
          let line = "";
          words.forEach((word) => {
            const testLine = line ? `${line} ${word}` : word;
            if (line && ctx.measureText(testLine).width > availableWidth) {
              ctx.fillText(line, drawX, lineY);
              lineY += lineHeight;
              line = word;
            } else line = testLine;
          });
          ctx.fillText(line, drawX, lineY);
          lineY += lineHeight;
        });
        ctx.restore();
        editor.remove();
      }
    });
    const head = editor.querySelector(".pdf-text-editor-head");
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      const startLeft = editor.offsetLeft, startTop = editor.offsetTop;
      const move = (ev) => {
        editor.style.left = `${Math.max(0, Math.min(stage.clientWidth - editor.offsetWidth, startLeft + ev.clientX - startX))}px`;
        editor.style.top = `${Math.max(0, Math.min(stage.clientHeight - 70, startTop + ev.clientY - startY))}px`;
      };
      const stop = () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", stop); };
      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", stop, { once: true });
    });
}

function movePDFAnnotation(event) {
    if (!activePDFEditDrawing) return;
    const layer = event.currentTarget;
    const point = getPDFEditPoint(event, layer);
    const ctx = layer.getContext("2d");
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    activePDFEditLastPoint = point;
}

function endPDFAnnotation() {
    if (!activePDFEditDrawing) return;
    activePDFEditDrawing = false;
    activePDFEditLastPoint = null;
    const layer = document.getElementById("pdfEditCanvas");
    if (layer) {
        const ctx = layer.getContext("2d");
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
    }
}

async function savePDFAnnotations() {
    const layer = document.getElementById("pdfEditCanvas");
    const note = getNoteById(activePDFNoteId);
    if (!layer || !note) return;
    note.pdfAnnotations = note.pdfAnnotations || {};
    note.pdfAnnotations[activePDFPage] = layer.toDataURL("image/png");
    note.updatedAt = new Date().toISOString();
    try {
        await saveNoteToDB(note);
        alert("PDF edits saved successfully!");
    } catch (error) {
        console.error("PDF annotation save error:", error);
        alert("The edits could not be saved. Check your storage.");
    }
}

function setPDFEditMode(enabled) {
    activePDFEditMode = !!enabled;
    const button = document.querySelector('[data-pdf-action="edit-toggle"]');
    const layer = document.getElementById("pdfEditCanvas");
    if (button) {
        button.classList.toggle("active", activePDFEditMode);
        button.textContent = activePDFEditMode ? "✓ Editing" : "✎ Edit";
    }
    if (layer) layer.style.pointerEvents = activePDFEditMode ? "auto" : "none";
    const tool = document.getElementById("pdfEditTool");
    const color = document.getElementById("pdfEditColor");
    [tool, color].forEach((el) => { if (el) el.disabled = !activePDFEditMode; });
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

  // Animate the current page out before drawing the next page.
  const renderToken = ++activePDFRenderToken;
  const stage = document.getElementById("pdfStage");
  const directionClass = direction > 0 ? "pdf-slide-out-next" : "pdf-slide-out-prev";

  if (stage) {
    stage.classList.remove("pdf-slide-in-next", "pdf-slide-in-prev", "pdf-slide-out-next", "pdf-slide-out-prev");
    stage.classList.add(directionClass);
  }

  if (activePDFRenderTask) {
    activePDFRenderTask.cancel();
    activePDFRenderTask = null;
  }

  // Give the outgoing page time to slide away, then render and slide in the new page.
  await new Promise((resolve) => setTimeout(resolve, 150));
  if (renderToken !== activePDFRenderToken) return;

  await renderPDFSlidePage(renderToken);
  if (renderToken !== activePDFRenderToken) return;

  if (stage && stage.isConnected) {
    stage.classList.remove("pdf-slide-out-next", "pdf-slide-out-prev");
    stage.classList.add(direction > 0 ? "pdf-slide-in-next" : "pdf-slide-in-prev");
    const clearSlideClass = () => {
      stage.classList.remove("pdf-slide-in-next", "pdf-slide-in-prev");
    };
    stage.addEventListener("animationend", clearSlideClass, { once: true });
  }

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
    const hidden = overlay.classList.contains("pdf-tools-hidden");
    const toolsToggle = document.querySelector(".pdf-fullscreen-tools-toggle");
    if (toolsToggle) {
        toolsToggle.style.display = (isFull || hidden) ? "inline-flex" : "none";
        toolsToggle.setAttribute("aria-expanded", String(!hidden));
        toolsToggle.textContent = hidden ? "↑ Show tools" : "↓ Hide tools";
        toolsToggle.title = hidden ? "Show tools" : "Hide tools";
    }
    const toolbarToggle = document.querySelector(".pdf-toolbar-tools-toggle");
    if (toolbarToggle) {
        toolbarToggle.setAttribute("aria-expanded", String(!hidden));
        toolbarToggle.textContent = hidden ? "↑ Show tools" : "↓ Hide tools";
        toolbarToggle.title = hidden ? "Show tools" : "Hide tools";
    }

}


document.addEventListener("fullscreenchange", () => {
    updatePDFFullscreenButton();
    if (activePDFMode === "slide" && activePDFDocument) {
        requestAnimationFrame(() => {
            activePDFRenderToken++;
            renderPDFSlidePage(activePDFRenderToken);
        });
    }
});

window.addEventListener("resize", () => {
    if (activePDFMode === "slide" && activePDFDocument) {
        clearTimeout(window.__studyHubPdfFitTimer);
        window.__studyHubPdfFitTimer = setTimeout(() => {
            activePDFRenderToken++;
            renderPDFSlidePage(activePDFRenderToken);
        }, 120);
    }
});

window.addEventListener("orientationchange", () => {
    if (activePDFMode === "slide" && activePDFDocument) {
        setTimeout(() => {
            activePDFRenderToken++;
            renderPDFSlidePage(activePDFRenderToken);
        }, 180);
    }
});


// =====================================
// PDF BUTTON EVENTS
// =====================================

document.addEventListener("click", async (event) => {

    const button = event.target.closest("#pdfViewerRoot [data-pdf-action]");

    if (!button) return;

    const action = button.dataset.pdfAction;

    if (action === "fullscreen-tools-toggle") {
        const overlay = document.querySelector("#pdfViewerRoot .pdf-viewer-overlay");
        if (!overlay) return;
        const hidden = overlay.classList.toggle("pdf-tools-hidden");
        button.textContent = hidden ? "↑ Show tools" : "↓ Hide tools";
        button.title = hidden ? "Show tools" : "Hide tools";
        button.setAttribute("aria-expanded", String(!hidden));
        updatePDFFullscreenButton();
        if (activePDFMode === "slide" && activePDFDocument) {
            requestAnimationFrame(() => {
                activePDFRenderToken++;
                renderPDFSlidePage(activePDFRenderToken);
            });
        }
        return;
    }
    if (action === "edit-toggle") {
        setPDFEditMode(!activePDFEditMode);
        return;
    }
    if (action === "edit-save") {
        await savePDFAnnotations();
        return;
    }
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

pageContent.addEventListener("change", (event) => {
    if (event.target.id === "pdfEditTool") activePDFEditTool = event.target.value;
    if (event.target.id === "pdfEditColor") activePDFEditColor = event.target.value;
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
// Profile menu and local email profiles.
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
    `).join("") : `<p class="empty-state">You have not added any custom questions yet.</p>`;

    return `
        <div class="panel" id="customQuizManager">
            <div class="calendar-heading-row">
                <div><h3 class="panel-title">Create & Manage Questions</h3><p class="panel-description">Create, edit, or delete your own questions. Each new category becomes available as a quiz category.</p></div>
                <span class="badge">${customQuizQuestions.length} Custom</span>
            </div>
            <form id="customQuizForm" class="studyhub-manager-form">
                <input type="hidden" name="questionId" id="customQuizQuestionId" value="">
                <label>Category<input class="task-filter-input" name="category" id="customQuizCategory" maxlength="40" required placeholder="Enter a category"></label>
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
        alert("Category, question, and all four options are required.");
        return;
    }
    const existingId = String(data.get("questionId") || "");
    const question = {
        id: existingId || createSyllabusId("quiz-question"),
        category,
        q: questionText,
        options,
        answer: Math.min(3, Math.max(0, Number(data.get("answer")) || 0)),
        explain: String(data.get("explain") || "").trim() || "Review the correct answer to reinforce the concept."
    };
    if (existingId) {
        const index = customQuizQuestions.findIndex(item => item.id === existingId);
        if (index < 0) return;
        customQuizQuestions[index] = question;
    } else {
        customQuizQuestions.unshift(question);
    }
    if (!saveCustomQuizQuestions()) {
        alert("The question could not be saved. Check your browser storage space.");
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
    `).join("") : `<p class="empty-state">No custom videos have been added yet.</p>`;

    return `
        <div class="panel" id="customVideoManager">
            <div class="calendar-heading-row"><div><h3 class="panel-title">Add Your Study Videos</h3><p class="panel-description">Save a YouTube, Vimeo, or any valid HTTPS video link to your resource library.</p></div><span class="badge">${customVideoResources.length} Videos</span></div>
            <form id="customVideoForm" class="studyhub-manager-form">
                <input type="hidden" name="resourceId" id="customVideoId" value="">
                <div class="studyhub-form-grid">
                    <label>Video title<input class="task-filter-input" name="title" id="customVideoTitle" maxlength="100" required placeholder="Enter video title"></label>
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
    try { parsedURL = new URL(urlText); } catch (_) { alert("Enter a valid video URL."); return; }
    if (!title || !["https:", "http:"].includes(parsedURL.protocol)) {
        alert("A video title and a valid HTTP/HTTPS URL are required.");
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
        alert("The video could not be saved. Check your browser storage.");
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
const STUDYHUB_ACCOUNTS_KEY = "studyhub_local_accounts_v1";
const STUDYHUB_SESSION_KEY = "studyhub_local_session_v1";

function readStudyHubAccounts() {
    try {
        const value = JSON.parse(localStorage.getItem(STUDYHUB_ACCOUNTS_KEY) || "{}");
        return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (_) { return {}; }
}

let studyHubAccounts = readStudyHubAccounts();
let studyHubActiveEmail = "";
try {
    const sessionValue = sessionStorage.getItem(STUDYHUB_SESSION_KEY) || "";
    studyHubActiveEmail = sessionValue.includes("@") ? sessionValue.trim().toLowerCase() : "";
} catch (_) {}

let studyHubProfile = studyHubActiveEmail
    ? (studyHubAccounts[studyHubActiveEmail] || null)
    : readStudyHubStorage(STUDYHUB_PROFILE_KEY, null);
if (!studyHubProfile || typeof studyHubProfile !== "object") studyHubProfile = null;
let studyHubSignedIn = Boolean(studyHubActiveEmail && studyHubProfile);
let studyHubProfileMenuOpen = false;

function saveStudyHubProfile(profile) {
    const email = String(profile?.email || "").trim().toLowerCase();
    if (!email) return false;

    studyHubAccounts = readStudyHubAccounts();
    studyHubAccounts[email] = { ...profile, email };

    try {
        localStorage.setItem(STUDYHUB_ACCOUNTS_KEY, JSON.stringify(studyHubAccounts));
        localStorage.setItem(STUDYHUB_PROFILE_KEY, JSON.stringify(studyHubAccounts[email]));
    } catch (_) {
        alert("The profile could not be saved. Check your browser storage.");
        return false;
    }

    studyHubActiveEmail = email;
    studyHubProfile = studyHubAccounts[email];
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
        const name = studyHubProfile.name || "StudyHub User";
        const email = studyHubProfile.email || "";

        const avatar = studyHubProfile.photo
            ? `<img src="${studyHubProfile.photo}" alt="Profile" class="studyhub-profile-photo">`
            : `<span class="studyhub-profile-initials">${escapeHTML(studyHubProfileInitials())}</span>`;

        button.innerHTML = `
            <span class="studyhub-avatar-wrap">${avatar}
                <span class="studyhub-online-dot"></span>
            </span>
            <span class="studyhub-profile-button-info">
                <strong>${escapeHTML(name)}</strong>
                <small>My Account</small>
            </span>
            <span class="studyhub-profile-chevron">⌄</span>
        `;

        button.setAttribute("aria-label", "Open profile menu");

        menu.innerHTML = `
            <div class="studyhub-menu-top">
                <div class="studyhub-menu-cover"></div>

                <div class="studyhub-menu-user">
                    <div class="studyhub-menu-avatar">${avatar}</div>

                    <div class="studyhub-menu-user-info">
                        <strong>${escapeHTML(name)}</strong>
                        <small>${escapeHTML(email)}</small>
                        <span class="studyhub-account-status">
                            <i></i> Active Account
                        </span>
                    </div>
                </div>
            </div>

            <div class="studyhub-menu-label">ACCOUNT SETTINGS</div>

            <button type="button" class="studyhub-menu-item"
                data-profile-action="edit">
                <span class="studyhub-menu-icon">✎</span>
                <span>
                    <strong>Edit Profile</strong>
                    <small>Update your personal details</small>
                </span>
                <b>›</b>
            </button>

            <button type="button" class="studyhub-menu-item"
                data-profile-action="photo">
                <span class="studyhub-menu-icon">▧</span>
                <span>
                    <strong>Profile Photo</strong>
                    <small>Change your profile picture</small>
                </span>
                <b>›</b>
            </button>

            ${studyHubProfile.photo ? `
                <button type="button" class="studyhub-menu-item"
                    data-profile-action="remove-photo">
                    <span class="studyhub-menu-icon">×</span>
                    <span>
                        <strong>Remove Photo</strong>
                        <small>Use your initials instead</small>
                    </span>
                    <b>›</b>
                </button>
            ` : ""}

            <div class="studyhub-menu-divider"></div>

            <button type="button"
                class="studyhub-menu-item studyhub-logout-item"
                data-profile-action="logout">
                <span class="studyhub-menu-icon">↪</span>
                <span>
                    <strong>Logout</strong>
                    <small>Sign out from this browser</small>
                </span>
                <b>›</b>
            </button>

            <div class="studyhub-menu-footer">
                <span>STUDYHUB</span>
                <span>Personal Learning Space</span>
            </div>
        `;
    } else {
        button.innerHTML = `
            <span class="studyhub-avatar-wrap">
                <span class="studyhub-profile-initials">S</span>
            </span>
            <span class="studyhub-profile-button-info">
                <strong>Welcome</strong>
                <small>Sign in to continue</small>
            </span>
            <span class="studyhub-profile-chevron">⌄</span>
        `;

        button.setAttribute("aria-label", "Sign in to StudyHub");

        menu.innerHTML = `
            <div class="studyhub-login-prompt">
                <div class="studyhub-login-icon">✦</div>
                <h3>Welcome to StudyHub</h3>
                <p>Sign in to access your personal learning space.</p>

                <button type="button"
                    class="studyhub-login-main-btn"
                    data-profile-action="login">
                    Sign In / Create Account <span>→</span>
                </button>

                <small>Your profile is saved in this browser.</small>
            </div>
        `;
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

            <form class="studyhub-profile-modal"
                id="studyHubProfileForm"
                role="dialog"
                aria-modal="true"
                aria-labelledby="studyHubProfileTitle">

                <button type="button"
                    class="studyhub-modal-close"
                    data-profile-close
                    aria-label="Close">×</button>

                <div class="studyhub-modal-visual">
                    <div class="studyhub-modal-orb orb-one"></div>
                    <div class="studyhub-modal-orb orb-two"></div>

                    <div class="studyhub-modal-brand">
                        <span class="studyhub-brand-symbol">S</span>
                        <span>STUDYHUB</span>
                    </div>

                    <div class="studyhub-modal-visual-content">
                        <span class="studyhub-modal-tag">
                            YOUR PERSONAL SPACE
                        </span>

                        <h2>Learn. Grow.<br>Achieve More.</h2>

                        <p>
                            Your learning journey, progress and goals
                            — all in one place.
                        </p>
                    </div>

                    <div class="studyhub-modal-visual-bottom">
                        <span>✦</span> Your future starts here
                    </div>
                </div>

                <div class="studyhub-modal-content">

                    <div class="studyhub-modal-heading">
                        <span class="studyhub-form-eyebrow">
                            ${editing ? "ACCOUNT SETTINGS" : "GET STARTED"}
                        </span>

                        <h2 id="studyHubProfileTitle">
                            ${editing ? "Edit your profile" : "Welcome back!"}
                        </h2>

                        <p>
                            ${editing
                                ? "Keep your personal information up to date."
                                : "Enter your details to access your StudyHub profile."}
                        </p>
                    </div>

                    <label class="studyhub-form-label">
                        <span>Full Name</span>

                        <div class="studyhub-input-wrap">
                            <span class="studyhub-input-icon">♙</span>
                            <input
                                name="name"
                                type="text"
                                maxlength="60"
                                value="${escapeHTML(studyHubProfile?.name || "")}"
                                placeholder="Enter your full name"
                                ${editing ? "" : "required"}
                            >
                        </div>
                    </label>

                    <label class="studyhub-form-label">
                        <span>Email Address</span>

                        <div class="studyhub-input-wrap">
                            <span class="studyhub-input-icon">✉</span>
                            <input
                                name="email"
                                type="email"
                                maxlength="120"
                                required
                                value="${escapeHTML(studyHubProfile?.email || "")}"
                                placeholder="name@example.com"
                                ${editing ? "readonly" : ""}
                            >
                        </div>
                    </label>

                    <div class="studyhub-security-note">
                        <span>ⓘ</span>
                        <p>
                            Signing in with the same email in this browser loads your saved profile. Secure password authentication
                            and cloud sync require a backend.
                        </p>
                    </div>

                    <button class="studyhub-submit-btn" type="submit">
                        <span>${editing ? "Save Changes" : "Continue to StudyHub"}</span>
                        <span>→</span>
                    </button>

                    <button type="button"
                        class="studyhub-cancel-btn"
                        data-profile-close>
                        Cancel
                    </button>

                    <div class="studyhub-modal-terms">
                        PERSONAL LEARNING SPACE · STUDYHUB
                    </div>
                </div>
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
                const confirmed = window.confirm("Are you sure you want to log out of StudyHub? Your account data will be saved online and cleared from this browser.");
                if (!confirmed) return;
                try {
                    if (studyHubFirestore && !studyHubCloudReadyForWrites) throw new Error("Account data is still syncing. Please try logging out again in a moment.");
                    clearTimeout(window.__studyHubCloudSaveTimer);
                    await studyHubPushCloudData();
                    if (typeof window.studyHubPushNotesCloud === "function") await window.studyHubPushNotesCloud();
                    if (studyHubCloudUnsubscribe) studyHubCloudUnsubscribe();
                    studyHubCloudUnsubscribe = null;
                    if (typeof window.studyHubStopNotesCloudSync === "function") window.studyHubStopNotesCloudSync();
                    await studyHubFirebaseAuth?.signOut();
                    await window.studyHubClearLocalUserData?.({ clearNotes: true });
                    studyHubSignedIn = false;
                    studyHubActiveEmail = "";
                    studyHubProfile = null;
                    try { sessionStorage.removeItem(STUDYHUB_SESSION_KEY); } catch (_) {}
                    window.location.reload();
                } catch (error) {
                    console.error("StudyHub logout failed:", error);
                    alert("Logout could not be completed. Your data has not been cleared. Please try again.");
                }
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
        if (!file.type.startsWith("image/")) { alert("Select an image file."); return; }
        if (file.size > 2 * 1024 * 1024) { alert("The profile photo must be smaller than 2 MB."); return; }
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                const source = new Image();
                source.onload = async () => {
                    const canvas = document.createElement("canvas");
                    const scale = Math.min(1, 256 / Math.max(source.width, source.height));
                    canvas.width = Math.max(1, Math.round(source.width * scale));
                    canvas.height = Math.max(1, Math.round(source.height * scale));
                    canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
                    const photoData = canvas.toDataURL("image/jpeg", 0.68);
                    const user = studyHubFirebaseAuth?.currentUser;
                    if (!user || !studyHubFirestore) throw new Error("Sign in to your StudyHub account first.");
                    await studyHubFirestore.collection("users").doc(user.uid).set({ photoData, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
                    studyHubProfile = { ...(studyHubProfile || {}), photo: photoData };
                    saveStudyHubProfile(studyHubProfile);
                    renderStudyHubProfileControl();
                    studyHubSetCloudStatus("Profile photo saved to your account", true);
                };
                source.onerror = () => alert("The image could not be opened. Try another photo.");
                source.src = String(reader.result || "");
            } catch (error) { console.error(error); alert(error.message || "The photo could not be saved."); }
        };
        reader.onerror = () => alert("The photo could not be read.");
        reader.readAsDataURL(file);
        event.target.value = "";
    });
}

// Profile form is attached to the page root so the rest of the app shell is untouched.
document.addEventListener("submit", event => {
    if (event.target.id !== "studyHubProfileForm") return;
    event.preventDefault();
    const data = new FormData(event.target);
    const name = studyHubFormatProfileName(data.get("name"));
    const email = String(data.get("email") || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Enter a valid email address.");
        return;
    }
    const knownAccount = readStudyHubAccounts()[email.toLowerCase()];
    if (!knownAccount && !name) {
        alert("Enter your name to create a new profile.");
        return;
    }
    const normalizedEmail = email.toLowerCase();
    studyHubAccounts = readStudyHubAccounts();
    const existingAccount = studyHubAccounts[normalizedEmail];
    const profileToSave = existingAccount
        ? { ...existingAccount, email: normalizedEmail }
        : { name, email: normalizedEmail, photo: "" };

    if (saveStudyHubProfile(profileToSave)) {
        studyHubSignedIn = true;
        try { sessionStorage.setItem(STUDYHUB_SESSION_KEY, normalizedEmail); } catch (_) {}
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

// Weather section removed as requested.

// ---------- ADDED STYLES: scoped only to new components ----------
(function addStudyHubEnhancementStyles() {
    if (typeof document === "undefined" || !document.head || document.getElementById("studyhub-enhancement-styles")) return;
    const style = document.createElement("style");
    style.id = "studyhub-enhancement-styles";
    style.textContent = `
        .studyhub-date-label { display:block; font-size:1.12rem; font-weight:750; line-height:1.4; }
    `;
    document.head.appendChild(style);
})();

// =====================================
// FIREBASE AUTH + CLOUD SYNC
// =====================================
const studyHubFirebaseConfig = {
  apiKey: "AIzaSyDfm1l5ZKLRB9T03IaEnc479VjW9DBVDjI",
  authDomain: "studyhub-7c95b.firebaseapp.com",
  projectId: "studyhub-7c95b",
  storageBucket: "studyhub-7c95b.firebasestorage.app",
  messagingSenderId: "347406033560",
  appId: "1:347406033560:web:697df5b70c514568efe6ed"
};

let studyHubFirebaseAuth = null;
let studyHubFirestore = null;
let studyHubCloudUnsubscribe = null;
let studyHubApplyingCloudData = false;
let studyHubCloudReadyForWrites = false;
let studyHubAuthMode = "login";

try {
  if (window.firebase && !firebase.apps.length) firebase.initializeApp(studyHubFirebaseConfig);
  if (window.firebase) {
    studyHubFirebaseAuth = firebase.auth();
    studyHubFirestore = firebase.firestore();
  }
} catch (error) {
  console.error("StudyHub Firebase initialization failed:", error);
}

function studyHubGetSyncData() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith("studyhub_") || key === STUDYHUB_ACCOUNTS_KEY || key === STUDYHUB_PROFILE_KEY || key === STUDYHUB_SESSION_KEY || key === "studyhub_sync_owner_uid_v1") continue;
    try { data[key] = localStorage.getItem(key); } catch (_) {}
  }
  return data;
}

async function studyHubPushCloudData() {
  const user = studyHubFirebaseAuth?.currentUser;
  if (!user || !studyHubFirestore || studyHubApplyingCloudData || !studyHubCloudReadyForWrites) return;
  try {
    await studyHubFirestore.collection("users").doc(user.uid).collection("appData").doc("main")
      .set({ values: studyHubGetSyncData(), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    studyHubSetCloudStatus("Synced across devices", true);
  } catch (error) {
    console.error("StudyHub cloud save failed:", error);
    studyHubSetCloudStatus("Sync error — check connection", false);
  }
}

function studyHubSetCloudStatus(message, success) {
  // Cloud sync runs silently; no floating status badge is shown in the UI.
  const status = document.getElementById("studyHubCloudStatus");
  if (status) status.remove();
}

function studyHubStartCloudSync(user) {
  if (studyHubCloudUnsubscribe) studyHubCloudUnsubscribe();
  studyHubCloudReadyForWrites = false;
  const ref = studyHubFirestore.collection("users").doc(user.uid).collection("appData").doc("main");
  studyHubSetCloudStatus("Connecting your StudyHub data…", true);
  studyHubCloudUnsubscribe = ref.onSnapshot(async snapshot => {
    if (!snapshot.exists || !snapshot.data()?.values) {
      studyHubCloudReadyForWrites = true;
      await studyHubPushCloudData();
      return;
    }
    const values = snapshot.data().values || {};
    studyHubApplyingCloudData = true;
    let cloudDataChanged = false;
    try {
      const preservedKeys = new Set([STUDYHUB_FRESH_START_MARKER, STUDYHUB_PROFILE_KEY, STUDYHUB_ACCOUNTS_KEY, "studyhub_sync_owner_uid_v1"]);
      const remoteKeys = new Set(Object.keys(values).filter(key => key.startsWith("studyhub_") && !preservedKeys.has(key) && typeof values[key] === "string"));
      const localKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("studyhub_") && !preservedKeys.has(key)) localKeys.push(key);
      }
      localKeys.forEach(key => {
        if (!remoteKeys.has(key)) { localStorage.removeItem(key); cloudDataChanged = true; }
      });
      remoteKeys.forEach(key => {
        const value = values[key];
        if (localStorage.getItem(key) !== value) { localStorage.setItem(key, value); cloudDataChanged = true; }
      });
      if (cloudDataChanged) {
        // Rebuild module-level arrays, objects and timer state from the restored account data.
        const reloadMarker = `studyhub_cloud_hydrated_${user.uid}`;
        const fingerprintSource = Object.keys(values).sort().map(key => `${key}:${values[key]}`).join("|");
        let fingerprint = 0;
        for (let i = 0; i < fingerprintSource.length; i++) fingerprint = ((fingerprint << 5) - fingerprint + fingerprintSource.charCodeAt(i)) | 0;
        const fingerprintText = String(fingerprint);
        if (sessionStorage.getItem(reloadMarker) !== fingerprintText) {
          sessionStorage.setItem(reloadMarker, fingerprintText);
          // Cloud hydration normally reloads once so module-level data arrays
          // are rebuilt. Never do that while a timer is running: a hard reload
          // sends the user back to Dashboard and interrupts the live session.
          if (studyTimerState?.isRunning) {
            console.info("StudyHub cloud data hydrated without reloading because the study timer is running.");
            if (typeof currentPage !== "undefined" && typeof renderPage === "function") {
              renderPage(currentPage);
            }
          } else {
            setTimeout(() => window.location.reload(), 80);
          }
        } else {
          const isModalOpen = Boolean(document.querySelector(".modal-overlay, .pdf-viewer-overlay"));
          if (!isModalOpen && typeof currentPage !== "undefined" && typeof renderPage === "function") renderPage(currentPage);
        }
      } else {
        if (typeof loadSyllabusData === "function") { try { syllabusData = loadSyllabusData(); } catch (_) {} }
        const isModalOpen = Boolean(document.querySelector(".modal-overlay, .pdf-viewer-overlay"));
        if (!isModalOpen && typeof currentPage !== "undefined" && typeof renderPage === "function") renderPage(currentPage);
      }
      studyHubSetCloudStatus("Synced across devices", true);
    } finally {
      studyHubApplyingCloudData = false;
      studyHubCloudReadyForWrites = true;
    }
  }, error => {
    studyHubCloudReadyForWrites = false;
    console.error("StudyHub cloud listener error:", error);
    studyHubSetCloudStatus("Sync error — check Firebase Rules", false);
  });
}

// Observe app data saved by existing StudyHub modules; do not alter their storage logic.
const studyHubOriginalLocalStorageSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function(key, value) {
  studyHubOriginalLocalStorageSetItem.call(this, key, value);
  if (this === window.localStorage && String(key).startsWith("studyhub_") && !studyHubApplyingCloudData && studyHubCloudReadyForWrites && ![STUDYHUB_ACCOUNTS_KEY, STUDYHUB_PROFILE_KEY, "studyhub_sync_owner_uid_v1"].includes(String(key))) {
    clearTimeout(window.__studyHubCloudSaveTimer);
    window.__studyHubCloudSaveTimer = setTimeout(studyHubPushCloudData, 700);
  }
};

function studyHubFormatProfileName(value) {
  const cleaned = String(value || "").trim().replace(/\s+/g, " ").slice(0, 15).toLowerCase();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "";
}

function openStudyHubProfileModal() {
  let root = document.getElementById("studyHubProfileModalRoot");
  if (!root) { root = document.createElement("div"); root.id = "studyHubProfileModalRoot"; document.body.appendChild(root); }

  // Signed-in users get a real profile editor (name is saved to Firebase Auth + Firestore).
  if (studyHubSignedIn && studyHubFirebaseAuth?.currentUser && studyHubFirestore) {
    const currentName = studyHubFormatProfileName(studyHubProfile?.name || studyHubFirebaseAuth.currentUser.displayName || "");
    root.innerHTML = `
      <div class="studyhub-modal-backdrop" data-profile-close>
        <form class="studyhub-profile-modal" id="studyHubEditProfileForm" role="dialog" aria-modal="true">
          <button type="button" class="studyhub-modal-close" data-profile-close aria-label="Close">×</button>
          <div class="studyhub-modal-visual"><div class="studyhub-modal-brand"><span class="studyhub-brand-symbol">S</span><span>STUDYHUB</span></div><div class="studyhub-modal-visual-content"><span class="studyhub-modal-tag">ACCOUNT SETTINGS</span><h2>Edit your profile</h2><p>Update your name shown on your StudyHub account.</p></div></div>
          <div class="studyhub-modal-content">
            <div class="studyhub-modal-heading"><span class="studyhub-form-eyebrow">PROFILE DETAILS</span><h2>Edit Profile</h2><p>Your changes will sync to your account.</p></div>
            <label class="studyhub-form-label"><span>Full Name (max 15 characters)</span><div class="studyhub-input-wrap"><span class="studyhub-input-icon">♙</span><input name="name" type="text" maxlength="15" minlength="2" required autocomplete="name" value="${escapeHTML(currentName)}" placeholder="Enter your name"></div></label>
            <label class="studyhub-form-label"><span>Email Address</span><div class="studyhub-input-wrap"><span class="studyhub-input-icon">✉</span><input type="email" readonly value="${escapeHTML(studyHubProfile?.email || studyHubFirebaseAuth.currentUser.email || "")}"></div></label>
            <p id="studyHubEditProfileError" role="alert" style="color:#dc2626;font-size:13px;min-height:18px"></p>
            <button class="studyhub-submit-btn" type="submit"><span>Save Changes</span><span>→</span></button>
            <button type="button" class="studyhub-cancel-btn" data-profile-close>Cancel</button>
            <div class="studyhub-modal-terms">PERSONAL LEARNING SPACE · STUDYHUB</div>
          </div>
        </form>
      </div>`;
    const editForm = root.querySelector("#studyHubEditProfileForm");
    const nameInput = editForm.querySelector("input[name='name']");
    nameInput?.focus();
    nameInput?.addEventListener("blur", () => { nameInput.value = studyHubFormatProfileName(nameInput.value); });
    editForm.addEventListener("submit", async event => {
      event.preventDefault();
      const saveButton = editForm.querySelector("button[type='submit']");
      const errorBox = root.querySelector("#studyHubEditProfileError");
      const updatedName = studyHubFormatProfileName(nameInput.value);
      if (updatedName.length < 2) { errorBox.textContent = "Name must be between 2 and 15 characters."; return; }
      saveButton.disabled = true;
      errorBox.textContent = "Saving…";
      try {
        const user = studyHubFirebaseAuth.currentUser;
        if (!user) throw new Error("Your session has expired. Please sign in again.");
        await user.updateProfile({ displayName: updatedName });
        await studyHubFirestore.collection("users").doc(user.uid).set({ name: updatedName, email: user.email || "", updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        studyHubProfile = { ...(studyHubProfile || {}), name: updatedName, email: user.email || "", photo: studyHubProfile?.photo || "" };
        saveStudyHubProfile(studyHubProfile);
        renderStudyHubProfileControl();
        closeStudyHubProfileModal();
        studyHubSetCloudStatus("Profile name updated", true);
      } catch (error) {
        console.error("StudyHub profile name update failed:", error);
        errorBox.textContent = error.message || "The name could not be updated. Please try again.";
      } finally { saveButton.disabled = false; }
    });
    return;
  }

  root.innerHTML = `
    <div class="studyhub-modal-backdrop" data-profile-close>
      <form class="studyhub-profile-modal" id="studyHubFirebaseAuthForm" role="dialog" aria-modal="true">
        <button type="button" class="studyhub-modal-close" data-profile-close aria-label="Close">×</button>
        <div class="studyhub-modal-visual"><div class="studyhub-modal-brand"><span class="studyhub-brand-symbol">S</span><span>STUDYHUB</span></div><div class="studyhub-modal-visual-content"><span class="studyhub-modal-tag">YOUR PERSONAL SPACE</span><h2>Learn. Grow.<br>Achieve More.</h2><p>Your study progress, synced securely across your devices.</p></div></div>
        <div class="studyhub-modal-content">
          <div class="studyhub-modal-heading"><span class="studyhub-form-eyebrow">FIREBASE ACCOUNT</span><h2 id="studyHubFirebaseAuthTitle">Sign in to StudyHub</h2><p id="studyHubFirebaseAuthDescription">Welcome back! Sign in to continue your learning journey.</p></div>
          <label class="studyhub-form-label" id="studyHubNameField"><span>Full Name</span><div class="studyhub-input-wrap"><span class="studyhub-input-icon">♙</span><input name="name" type="text" maxlength="15" minlength="2" placeholder="Your name (max 15 characters)" autocomplete="name"></div></label>
          <label class="studyhub-form-label"><span>Email Address</span><div class="studyhub-input-wrap"><span class="studyhub-input-icon">✉</span><input name="email" type="email" required maxlength="120" placeholder="you@example.com" autocomplete="email"></div></label>
          <label class="studyhub-form-label" style="margin-bottom:6px"><span>Password</span><div class="studyhub-input-wrap"><span class="studyhub-input-icon">●</span><input name="password" type="password" required minlength="6" autocomplete="current-password" placeholder="Enter your password"><button type="button" class="studyhub-password-toggle" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label>
          <div class="studyhub-forgot-row" id="studyHubForgotRow">
            <button type="button" id="studyHubForgotPasswordBtn" class="studyhub-forgot-link">Forgot password?</button>
          </div>
          <p id="studyHubAuthError" role="alert" style="color:#dc2626;font-size:13px;min-height:18px"></p>
          <button class="studyhub-submit-btn" type="submit"><span id="studyHubAuthSubmitText">Sign In</span><span>→</span></button>
          <button type="button" id="studyHubAuthSwitch" class="studyhub-cancel-btn">New here? Create account</button>
          <div class="studyhub-modal-terms">PASSWORDS ARE SECURELY HANDLED BY FIREBASE AUTHENTICATION</div>
        </div>
      </form>
    </div>`;
  studyHubAuthMode = "login";
  root.querySelector("#studyHubNameField").hidden = true;
  root.querySelector("#studyHubNameField input").required = false;
  const form = root.querySelector("form");

  // Password visibility toggle (bind after each modal render).
  const passwordInput = form.querySelector("input[name='password']");
  const passwordToggle = form.querySelector(".studyhub-password-toggle");
  if (passwordInput && passwordToggle) {
    passwordToggle.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const willShow = passwordInput.type === "password";
      passwordInput.type = willShow ? "text" : "password";
      passwordToggle.classList.toggle("is-visible", willShow);
      passwordToggle.setAttribute("aria-label", willShow ? "Hide password" : "Show password");
      passwordToggle.setAttribute("aria-pressed", String(willShow));
      passwordInput.focus({ preventScroll: true });
    });
  }

  const forgotRow = root.querySelector("#studyHubForgotRow");
  const forgotBtn = root.querySelector("#studyHubForgotPasswordBtn");

  const switchMode = () => {
    studyHubAuthMode = studyHubAuthMode === "login" ? "register" : "login";
    root.querySelector("#studyHubFirebaseAuthTitle").textContent = studyHubAuthMode === "login" ? "Sign in to StudyHub" : "Create your account";
    root.querySelector("#studyHubFirebaseAuthDescription").textContent = studyHubAuthMode === "login" ? "Use the same email and password on every device." : "Join StudyHub and keep your learning progress synced across devices.";
    root.querySelector("#studyHubNameField").hidden = studyHubAuthMode !== "register";
    root.querySelector("#studyHubNameField input").required = studyHubAuthMode === "register";
    if (forgotRow) forgotRow.hidden = studyHubAuthMode !== "login";
    root.querySelector("#studyHubAuthSubmitText").textContent = studyHubAuthMode === "login" ? "Sign In" : "Create Account";
    root.querySelector("#studyHubAuthSwitch").textContent = studyHubAuthMode === "login" ? "New here? Create account" : "Already have an account? Sign in";
    const errEl = root.querySelector("#studyHubAuthError");
    errEl.style.color = "#dc2626";
    errEl.textContent = "";
  };
  root.querySelector("#studyHubAuthSwitch").addEventListener("click", switchMode);

  if (forgotBtn) {
    forgotBtn.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();
      const errorBox = root.querySelector("#studyHubAuthError");
    errorBox.style.color = "#dc2626";
      const emailInput = form.querySelector("input[name='email']");
      const email = String(emailInput?.value || "").trim().toLowerCase();
      errorBox.style.color = "#dc2626";

      if (!studyHubFirebaseAuth) {
        errorBox.textContent = "Firebase Authentication could not connect. Check your internet connection.";
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errorBox.textContent = "Enter your registered email address to reset your password.";
        emailInput?.focus();
        return;
      }

      forgotBtn.disabled = true;
      errorBox.style.color = "var(--muted, #64748b)";
      errorBox.textContent = "Sending the password reset link…";
      try {
        await studyHubFirebaseAuth.sendPasswordResetEmail(email);
        errorBox.style.color = "#16a34a";
        errorBox.textContent = `The password reset link has been sent to ${email}. Check your inbox or spam folder.`;
      } catch (error) {
        console.error("StudyHub password reset error:", error);
        const resetMessages = {
          "auth/user-not-found": "No account is registered with this email address.",
          "auth/invalid-email": "Enter a valid email address.",
          "auth/too-many-requests": "There have been too many attempts. Please try again later.",
          "auth/network-request-failed": "Network error. Check your internet connection."
        };
        errorBox.style.color = "#dc2626";
        errorBox.textContent = resetMessages[error.code] || error.message || "The reset email could not be sent. Please try again.";
      } finally {
        forgotBtn.disabled = false;
      }
    });
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button[type='submit']");
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim().toLowerCase();
    const password = String(data.get("password") || "");
    const name = String(data.get("name") || "").trim();
    const errorBox = root.querySelector("#studyHubAuthError");
    if (!studyHubFirebaseAuth) {
      errorBox.textContent = "Firebase Authentication could not connect. Check your internet connection and Firebase SDK scripts.";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { errorBox.textContent = "Enter a valid email address."; return; }
    if (password.length < 6) { errorBox.textContent = "Password must be at least 6 characters long."; return; }
    if (studyHubAuthMode === "register" && (name.length < 2 || name.length > 15)) { errorBox.textContent = "Name must be between 2 and 15 characters."; return; }
    button.disabled = true;
    errorBox.textContent = "Please wait…";
    try {
      let credential;
      let profileName = name;
      if (studyHubAuthMode === "register") {
        credential = await studyHubFirebaseAuth.createUserWithEmailAndPassword(email, password);
        await credential.user.updateProfile({ displayName: name });
        if (studyHubFirestore) {
          try {
            await studyHubFirestore.collection("users").doc(credential.user.uid).set({
              name, email: credential.user.email, createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
          } catch (profileSaveError) {
            console.warn("StudyHub profile document could not be saved; authentication will continue.", profileSaveError);
          }
        }
      } else {
        credential = await studyHubFirebaseAuth.signInWithEmailAndPassword(email, password);
        let savedName = "";
        if (studyHubFirestore) {
          try {
            const profileSnap = await studyHubFirestore.collection("users").doc(credential.user.uid).get();
            savedName = profileSnap.exists ? String(profileSnap.data().name || "").trim() : "";
          } catch (profileReadError) {
            console.warn("StudyHub profile document could not be read; using Firebase account details.", profileReadError);
          }
        }
        profileName = String(credential.user.displayName || savedName || email.split("@")[0] || "StudyHub User").trim();
        if (!credential.user.displayName) {
          try { await credential.user.updateProfile({ displayName: profileName }); } catch (_) {}
        }
        if (studyHubFirestore) {
          try {
            await studyHubFirestore.collection("users").doc(credential.user.uid).set({
              name: profileName, email: credential.user.email || email,
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
          } catch (profileSaveError) {
            console.warn("StudyHub profile document could not be updated; authentication will continue.", profileSaveError);
          }
        }
      }
      closeStudyHubProfileModal();
    } catch (error) {
      console.error("StudyHub authentication error:", error);
      const messages = {
        "auth/email-already-in-use": "An account already exists with this email. Please sign in.",
        "auth/invalid-email": "The email address is invalid.",
        "auth/weak-password": "Password must be at least 6 characters long.",
        "auth/user-not-found": "Account not found. Please create an account first.",
        "auth/wrong-password": "Incorrect password.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/too-many-requests": "Too many attempts. Please try again later."
      };
      errorBox.textContent = messages[error.code] || error.message || "Sign-in failed. Please try again.";
    } finally { button.disabled = false; }
  });
}

if (studyHubFirebaseAuth) {
  studyHubFirebaseAuth.onAuthStateChanged(async user => {
    if (!user) {
      if (studyHubCloudUnsubscribe) studyHubCloudUnsubscribe();
      studyHubCloudUnsubscribe = null;
      studyHubCloudReadyForWrites = false;
      if (typeof window.studyHubStopNotesCloudSync === "function") window.studyHubStopNotesCloudSync();
      // A signed-out browser must never keep the previous account's dashboard cache visible.
      if (localStorage.getItem("studyhub_sync_owner_uid_v1") && typeof window.studyHubClearLocalUserData === "function") {
        await window.studyHubClearLocalUserData({ clearNotes: true });
      }
      studyHubSignedIn = false;
      studyHubActiveEmail = "";
      studyHubProfile = null;
      try { sessionStorage.removeItem(STUDYHUB_SESSION_KEY); } catch (_) {}
      renderStudyHubProfileControl();
      studyHubSetCloudStatus("Sign in to sync your data", false);
      return;
    }
    try {
      const lastOwnerUid = localStorage.getItem("studyhub_sync_owner_uid_v1") || "";
      if (lastOwnerUid && lastOwnerUid !== user.uid && typeof window.studyHubClearLocalUserData === "function") {
        await window.studyHubClearLocalUserData({ preserveOwner: true, clearNotes: true });
      }
      try { localStorage.setItem("studyhub_sync_owner_uid_v1", user.uid); } catch (_) {}
      let profileData = {};
      if (studyHubFirestore) {
        try {
          const profileSnap = await studyHubFirestore.collection("users").doc(user.uid).get();
          if (profileSnap.exists) profileData = profileSnap.data() || {};
        } catch (profileReadError) {
          console.warn("StudyHub profile read failed; using Firebase account details.", profileReadError);
        }
      }
      const displayName = studyHubFormatProfileName(user.displayName || profileData.name || (user.email || "").split("@")[0] || "StudyHub User");
      if (!user.displayName) {
        try { await user.updateProfile({ displayName }); } catch (profileUpdateError) {
          console.warn("Firebase display name update failed.", profileUpdateError);
        }
      }
      studyHubActiveEmail = user.email || "";
      studyHubProfile = { name: displayName, email: user.email || "", photo: String(profileData.photoData || profileData.photo || user.photoURL || "") };
      saveStudyHubProfile(studyHubProfile);
      studyHubSignedIn = true;
      try { sessionStorage.setItem(STUDYHUB_SESSION_KEY, user.email || ""); } catch (_) {}
      renderStudyHubProfileControl();
      if (studyHubFirestore) studyHubStartCloudSync(user);
      if (typeof window.studyHubStartNotesCloudSync === "function") window.studyHubStartNotesCloudSync(user);
    } catch (error) {
      console.error("StudyHub profile load failed:", error);
      // Authentication remains valid even if optional profile/cloud data cannot load.
      studyHubActiveEmail = user.email || "";
      studyHubProfile = { name: studyHubFormatProfileName(user.displayName || (user.email || "").split("@")[0] || "StudyHub User"), email: user.email || "", photo: user.photoURL || "" };
      saveStudyHubProfile(studyHubProfile);
      studyHubSignedIn = true;
      try { sessionStorage.setItem(STUDYHUB_SESSION_KEY, user.email || ""); } catch (_) {}
      renderStudyHubProfileControl();
      studyHubSetCloudStatus("Signed in — cloud sync unavailable", false);
      if (typeof window.studyHubStartNotesCloudSync === "function") window.studyHubStartNotesCloudSync(user);
    }
  });
}

// The profile button sits beside the existing global search in the existing navbar.
setupStudyHubProfileControl();

// =====================================
// INITIAL PAGE
// =====================================

let savedTheme = "midnight";
try {
    const storedTheme = localStorage.getItem("studyhub_theme_v1");
    if (storedTheme && themes.includes(storedTheme)) savedTheme = storedTheme;
} catch (error) {
    console.warn("Theme preference could not be loaded:", error);
}

applyTheme(savedTheme);
try {
  const savedBg = JSON.parse(localStorage.getItem("studyhub_custom_background_v1") || "null");
  if (savedBg) {
    const bgValue = savedBg.mode === "solid" ? savedBg.first : `linear-gradient(${Math.max(0, Math.min(360, Number(savedBg.angle) || 0))}deg, ${savedBg.first}, ${savedBg.second})`;
    document.documentElement.style.setProperty("--bg", bgValue);
    document.body.style.background = bgValue;
  }
  const savedText = localStorage.getItem("studyhub_custom_text_v1");
  if (savedText) document.documentElement.style.setProperty("--text", savedText);
} catch (e) { console.warn("Saved appearance could not be restored:", e); }

renderPage("dashboard");

initializeNotesDatabase();

startCalendarReminderChecker();


// =====================================
// STUDYHUB FINAL FIXES
// Online Quiz API, Projects page, Wake Lock,
// single profile control.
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
let studyHubWakeLockStatusMessage = "The screen will be kept awake while the timer is running.";

function updateStudyHubWakeStatus() {
    const status = document.getElementById("studyHubWakeLockStatus");
    if (!status) return;

    if (!studyTimerState?.isRunning) {
        studyHubWakeLockStatusMessage = "The screen will be kept awake while the timer is running.";
    } else if (!window.isSecureContext) {
        studyHubWakeLockStatusMessage = "Open the app over HTTPS or localhost to use the screen wake-lock feature.";
    } else if (!navigator.wakeLock?.request) {
        studyHubWakeLockStatusMessage = "Screen Wake Lock is not supported in this browser. Update your browser.";
    } else if (document.visibilityState !== "visible") {
        studyHubWakeLockStatusMessage = "The timer is running in the background. The screen wake-lock request will resume when you return to this tab.";
    } else if (studyHubScreenWakeLock && !studyHubScreenWakeLock.released) {
        studyHubWakeLockStatusMessage = "";
    } else {
        studyHubWakeLockStatusMessage = "Requesting permission to keep the screen awake…";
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
    // Keep the timer display clean by removing the extra status/helper copy.
    html = html.replace(/<p\s+class="timer-status"\s+id="timerStatus">[\s\S]*?<\/p>/i, "");
    html = html.replace(/<small\s+id="studyHubWakeLockStatus"[^>]*><\/small>/i, "");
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
    catch (_) { throw new Error("The quiz API returned an unreadable response."); }
    if (!response.ok) throw new Error(`Quiz API error (${response.status}). Please try again later.`);
    if (typeof data.response_code === "number" && data.response_code !== 0) {
        const messages = {
            1: "No questions are currently available for this category and difficulty. Try a different category.",
            2: "The quiz filter is invalid. Please try again.",
            3: "The quiz session token could not be created. Please try again.",
            4: "There are no questions left in this session. Please try again.",
            5: "The quiz server is busy. Wait five seconds and try again."
        };
        throw new Error(messages[data.response_code] || "Quiz questions could not be loaded.");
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
            studyHubOpenTDBError = error.message || "Quiz categories could not be loaded.";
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
            <p class="panel-description">Questions and answer options will load online from the Open Trivia Database. Select a category, difficulty, and question count.</p>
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
            <p class="quiz-feedback" id="studyHubOnlineQuizMessage" role="status">${escapeHTML(studyHubOpenTDBError || (studyHubOpenTDBCategories.length ? "Categories are ready. Start the quiz whenever you are ready." : "Loading online categories…"))}</p>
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
            `).join("") : `<p class="empty-state">No quiz attempts yet.</p>`}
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
    if (root) root.innerHTML = `<div class="panel"><h3 class="panel-title">Loading online questions…</h3><p class="page-subtitle">Questions and answer options are loading. Please wait.</p></div>`;

    try {
        const params = new URLSearchParams({ amount: String(settings.amount), type: "multiple", encode: "url3986" });
        if (settings.categoryId) params.set("category", settings.categoryId);
        if (settings.difficulty !== "any") params.set("difficulty", settings.difficulty);
        const data = await requestStudyHubOpenTDB(`https://opentdb.com/api.php?${params.toString()}`);
        if (!Array.isArray(data.results) || !data.results.length) throw new Error("No questions were found for these filters. Try another category or difficulty.");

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

        if (!questions.length) throw new Error("The online questions had an invalid format. Please try again.");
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
        studyHubOpenTDBError = error.message || "The online quiz could not be loaded.";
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
        alert("The project could not be saved. Check your browser storage.");
        return false;
    }
    return true;
}

function renderProjectsPage() {
    const projects = studyHubProjects.map(project => `
        <article class="panel studyhub-project-card" data-searchable>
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
            <div class="calendar-heading-row"><div><h3 class="panel-title">Project Manager</h3><p class="panel-description">Track your portfolio and practice projects.</p></div><span class="badge">${studyHubProjects.length} Projects</span></div>
            <form id="studyHubProjectForm" class="studyhub-manager-form">
                <input type="hidden" name="projectId" id="studyHubProjectId" value="">
                <label>Project name<input class="task-filter-input" name="title" id="studyHubProjectTitle" maxlength="100" required placeholder="Enter project name"></label>
                <label>Description<textarea class="task-filter-input" name="description" id="studyHubProjectDescription" rows="3" maxlength="500" placeholder="Describe the project and its features"></textarea></label>
                <div class="studyhub-form-grid">
                    <label>Tech stack<input class="task-filter-input" name="stack" id="studyHubProjectStack" maxlength="160" placeholder="Enter technologies or tools"></label>
                    <label>Status<select class="task-filter-select" name="status" id="studyHubProjectStatus"><option>Planning</option><option>In Progress</option><option>On Hold</option><option>Completed</option></select></label>
                </div>
                <div class="studyhub-form-grid">
                    <label>Target date<input class="task-filter-input" name="dueDate" id="studyHubProjectDueDate" type="date"></label>
                    <label>Project URL<input class="task-filter-input" name="url" id="studyHubProjectUrl" type="url" maxlength="1000" placeholder="https://..."></label>
                </div>
                <div class="topic-actions"><button class="primary-btn" type="submit" id="studyHubProjectSubmit">Add Project</button><button class="action-btn" type="button" id="studyHubProjectCancel" hidden>Cancel Edit</button></div>
            </form>
        </div>
        <div class="studyhub-project-grid">${projects || `<div class="empty-syllabus"><h3>No Projects Yet</h3><p>Use the form above to add your first project.</p></div>`}</div>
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
        } catch (_) { alert("Enter a valid HTTP/HTTPS project URL."); return; }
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

// Dashboard weather removed as requested.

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
        button.innerHTML = `${avatar}<span class="studyhub-profile-name">${escapeHTML(String(studyHubProfile.name || "Profile").slice(0, 15))}</span><span aria-hidden="true">▾</span>`;
        button.setAttribute("aria-label", "Open profile menu");
        menu.innerHTML = `
            <div class="studyhub-profile-summary">${avatar}<div><strong>${escapeHTML(String(studyHubProfile.name || "User").slice(0, 15))}</strong><small>${escapeHTML(studyHubProfile.email || "Local profile")}</small></div></div>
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
        profileControl.addEventListener("click", async event => {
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
                studyHubProfile = { ...studyHubProfile, photo: "" };
                saveStudyHubProfile(studyHubProfile);
                try { const user = studyHubFirebaseAuth?.currentUser; if (user && studyHubFirestore) await studyHubFirestore.collection("users").doc(user.uid).set({ photoData: "", updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }); } catch (error) { console.error("Photo removal failed:", error); }
                renderStudyHubProfileControl();
            } else if (action === "logout") {
                const confirmed = window.confirm("Are you sure you want to log out of StudyHub? Your account data will be saved online and cleared from this browser.");
                if (!confirmed) {
                    studyHubProfileMenuOpen = false;
                    renderStudyHubProfileControl();
                    return;
                }
                try {
                    if (studyHubFirestore && !studyHubCloudReadyForWrites) throw new Error("Account data is still syncing. Please try logging out again in a moment.");
                    clearTimeout(window.__studyHubCloudSaveTimer);
                    await studyHubPushCloudData();
                    if (typeof window.studyHubPushNotesCloud === "function") await window.studyHubPushNotesCloud();
                    if (studyHubCloudUnsubscribe) studyHubCloudUnsubscribe();
                    studyHubCloudUnsubscribe = null;
                    if (typeof window.studyHubStopNotesCloudSync === "function") window.studyHubStopNotesCloudSync();
                    await studyHubFirebaseAuth?.signOut();
                    await window.studyHubClearLocalUserData?.({ clearNotes: true });
                    studyHubSignedIn = false;
                    try { sessionStorage.removeItem(STUDYHUB_SESSION_KEY); } catch (_) {}
                    studyHubActiveEmail = "";
                    studyHubProfile = null;
                    window.location.reload();
                } catch (error) {
                    console.error("StudyHub logout failed:", error);
                    alert("Logout could not be completed. Your data has not been cleared. Please try again.");
                }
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

// Weather search extension removed as requested.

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
            const roundedPercent = Math.floor(progressPercent);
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
    const DEFAULT_GOAL_HOURS = 0;

    function getDailyStudyGoalHours() {
        let value = DEFAULT_GOAL_HOURS;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const saved = raw === null || raw.trim() === "" ? 0 : Number(raw);
            if (Number.isInteger(saved) && saved >= 1 && saved <= 24) value = saved;
        } catch (error) {
            console.warn("Could not read daily study goal setting:", error);
        }
        return value;
    }

    if (typeof window !== "undefined") window.getStudyHubDailyStudyGoalHours = getDailyStudyGoalHours;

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
        const settingMarkup = `                <div class="setting-row" id="dailyStudyGoalSettingRow">\n                    <div>\n                        <h3>Daily Study Progress Target</h3>\n                        <p>Set your own daily study target. No target is selected by default (1–24 hours).</p>\n                    </div>\n                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">\n                        <label for="dailyStudyGoalHours" style="font-size:13px;opacity:.8">Hours/day</label>\n                        <input id="dailyStudyGoalHours" type="number" min="1" max="24" step="1" value="${getDailyStudyGoalHours() || ""}" placeholder="Not set" inputmode="numeric" style="width:88px;min-height:40px;padding:8px 10px;border-radius:9px;border:1px solid var(--border-color,rgba(255,255,255,.18));background:var(--card-bg,var(--panel-bg,transparent));color:var(--text-color,inherit);font:inherit">\n                        <button type="button" id="saveDailyStudyGoal" class="btn btn-primary" style="min-height:40px;padding:8px 14px">Save Target</button>\n                    </div>\n                    <p id="dailyStudyGoalFeedback" role="status" aria-live="polite" style="flex-basis:100%;margin:4px 0 0;font-size:12px;opacity:.8"></p>\n                </div>\n\n`;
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
            const goalHours = getDailyStudyGoalHours();
            const goalSeconds = goalHours * 3600;
            const days = getStudyHubRecentStudyDays(7);
            return days.map(day => {
                const recordedSeconds = Math.max(0, Number(day.seconds) || 0);
                const progressPercent = goalSeconds > 0 ? Math.min(100, (recordedSeconds / goalSeconds) * 100) : 0;
                const barHeight = recordedSeconds > 0 ? Math.max(2, progressPercent) : 2;
                const timeLabel = formatStudyDuration(recordedSeconds);
                const roundedPercent = Math.round(progressPercent);
                const goalLabel = goalHours > 0 ? `${goalHours}h` : "goal not set";
                return `
                    <div class="chart-column dashboard-weekly-column"
                        title="${escapeHTML(day.label)}: ${escapeHTML(timeLabel)} of ${goalLabel} goal (${roundedPercent}%)">
                        <small class="dashboard-weekly-time"
                            style="display:block;white-space:nowrap;font-size:11px;line-height:1.2;margin-bottom:3px;font-variant-numeric:tabular-nums">
                            ${escapeHTML(timeLabel)}
                        </small>
                        <div class="chart-bar" style="height:${barHeight}%;max-height:100%"></div>
                        <small>${escapeHTML(day.label)}</small>
                        <small style="font-size:10px;opacity:.72;font-variant-numeric:tabular-nums">${goalHours > 0 ? `${roundedPercent}%` : "—"}</small>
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
            html = html.replace(/Daily goal: 16h/g, goal ? `Daily goal: ${goal}h` : "Daily goal: not set");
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
            if (summary) summary.textContent = getDailyStudyGoalHours() ? `Total this week · Daily goal: ${getDailyStudyGoalHours()}h` : "Total this week · Daily goal: not set";
        }
    }

    if (typeof pageContent !== "undefined" && pageContent && !pageContent.__dailyGoalSettingsBound) {
        pageContent.__dailyGoalSettingsBound = true;
        pageContent.addEventListener("click", function (event) {
            const saveButton = event.target.closest("#saveDailyStudyGoal");
            if (!saveButton) return;
            const input = document.getElementById("dailyStudyGoalHours");
            const feedback = document.getElementById("dailyStudyGoalFeedback");
            const rawValue = String(input?.value ?? "").trim();
            const value = rawValue === "" ? 0 : Number(rawValue);
            if (rawValue !== "" && (!Number.isInteger(value) || value < 1 || value > 24)) {
                if (feedback) feedback.textContent = "Enter a whole number from 1 to 24, or leave it blank.";
                if (input) input.focus();
                return;
            }
            try {
                if (value === 0) localStorage.removeItem(STORAGE_KEY);
                else if (!saveDailyStudyGoalHours(value)) throw new Error("Save failed");
            } catch (error) {
                if (feedback) feedback.textContent = "Could not save. Please check browser storage settings.";
                return;
            }
            if (feedback) feedback.textContent = value ? `Daily progress target saved: ${value} hours.` : "Daily goal cleared.";
            // Keep the Settings template in sync so reopening the page shows the saved value.
            if (typeof pages !== "undefined" && pages.settings) {
                pages.settings.html = pages.settings.html.replace(
                    /(<input id="dailyStudyGoalHours"[^>]*value=")[^"]*(")/,
                    `$1${value || ""}$2`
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



// Live News section removed as requested.




// Account data reset controls are intentionally separate from the appearance reset.
if (typeof pages !== "undefined" && pages.settings && !pages.settings.html.includes("studyHubClearAllDashboardData")) {
  pages.settings.html += `
    <div class="panel studyhub-clear-all-panel" style="margin-top:18px;border:1px solid rgba(239,68,68,.35)">
      <div class="setting-row" style="align-items:center;gap:16px;flex-wrap:wrap">
        <div style="flex:1;min-width:220px">
          <h3 class="panel-title" style="margin:0 0 6px">Clear All Settings and Dashboard</h3>
          <p class="panel-description" style="margin:0">Permanently remove your saved syllabus, topics, tasks, study history, notes, resources, quiz history, and custom settings from this account.</p>
        </div>
        <button type="button" id="studyHubClearAllDashboardData" class="action-btn delete-btn">Clear All Settings and Dashboard</button>
      </div>
    </div>`;
}

// =====================================
// SYLLABUS TOPIC LIST: HIDDEN SCROLL + LONG-NAME MARQUEE
// =====================================
(() => {
    const updateSyllabusTopicMarquees = () => {
        document.querySelectorAll(".topic-name").forEach((container) => {
            const text = container.querySelector(".topic-name-text");
            if (!text) return;
            const overflow = Math.ceil(text.scrollWidth - container.clientWidth);
            if (overflow > 2) {
                container.classList.add("is-overflowing");
                text.style.setProperty("--topic-scroll-distance", `-${overflow}px`);
                text.style.animationDuration = `${Math.max(5, overflow / 24)}s`;
            } else {
                container.classList.remove("is-overflowing");
                text.style.removeProperty("--topic-scroll-distance");
                text.style.removeProperty("animation-duration");
            }
        });
    };

    let topicMeasureFrame = 0;
    const scheduleTopicMeasure = () => {
        if (topicMeasureFrame) cancelAnimationFrame(topicMeasureFrame);
        topicMeasureFrame = requestAnimationFrame(() => {
            topicMeasureFrame = 0;
            updateSyllabusTopicMarquees();
        });
    };

    const syllabusObserver = new MutationObserver(scheduleTopicMeasure);
    syllabusObserver.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", scheduleTopicMeasure, { passive: true });
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", scheduleTopicMeasure, { once: true });
    } else {
        scheduleTopicMeasure();
    }
})();


// FINAL AUTH SAFETY: Firebase is the only source of signed-in state.
// Old browser-local profile/session values are intentionally not treated as login.
try { sessionStorage.removeItem(STUDYHUB_SESSION_KEY); } catch (_) {}
studyHubSignedIn = Boolean(studyHubFirebaseAuth && studyHubFirebaseAuth.currentUser);


// =====================================
// FINAL CLEAN-START + DAILY GOAL ENFORCEMENT
// =====================================
(function studyHubFinalCleanStartAndDailyGoal() {
    const goalHours = () => {
        const value = Number(window.getStudyHubDailyStudyGoalHours?.() || 0);
        return Number.isInteger(value) && value >= 1 && value <= 24 ? value : 0;
    };
    const goalSeconds = () => goalHours() * 3600;

    // Dashboard: show actual daily goal completion, not a preset/demo value.
    if (typeof renderDashboardPage === "function" && !renderDashboardPage.__dailyGoalCardAdded) {
        const previousDashboardRenderer = renderDashboardPage;
        const dashboardWithDailyGoal = function () {
            let html = previousDashboardRenderer.apply(this, arguments);
            const goal = goalHours();
            const studied = Math.max(0, Number(studyTimerState?.todaySeconds) || 0);
            const percent = goal ? Math.min(100, Math.floor((studied / (goal * 3600)) * 100)) : 0;
            const remaining = goal ? Math.max(0, goal * 3600 - studied) : 0;
            const card = `
                <section class="panel studyhub-daily-goal-panel" id="studyhubDailyGoalPanel" style="margin:0 0 18px">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                        <div><h3 class="panel-title" style="margin:0 0 5px">Daily Study Goal</h3>
                        <p class="panel-description" style="margin:0">${goal ? `${escapeHTML(formatStudyDuration(studied))} studied · ${escapeHTML(formatStudyDuration(remaining))} remaining of ${goal}h` : "Set your daily target in Settings to track your percentage."}</p></div>
                        <strong id="dashboardDailyGoalPercent" style="font-size:28px;font-variant-numeric:tabular-nums">${goal ? `${percent}%` : "—"}</strong>
                    </div>
                    <div role="progressbar" aria-label="Daily study goal progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${goal ? percent : 0}" style="height:10px;border-radius:999px;background:var(--border-color,rgba(255,255,255,.14));overflow:hidden;margin-top:14px">
                        <div id="dashboardDailyGoalFill" style="height:100%;width:${goal ? percent : 0}%;border-radius:inherit;background:var(--accent,var(--primary,#8b5cf6));transition:width .25s ease"></div>
                    </div>
                    <small id="dashboardDailyGoalStatus" style="display:block;margin-top:8px;opacity:.75">${goal ? (percent >= 100 ? "Daily goal completed! Timer will stop automatically." : "Timer automatically stops when this goal is reached.") : "No daily goal selected."}</small>
                </section>`;
            return html.replace('<div class="stats-grid">', card + '<div class="stats-grid">');
        };
        dashboardWithDailyGoal.__dailyGoalCardAdded = true;
        renderDashboardPage = dashboardWithDailyGoal;
    }

    // Update the dashboard goal card live while the timer is running.
    function refreshGoalCard() {
        if (typeof currentPage === "undefined" || currentPage !== "dashboard") return;
        const goal = goalHours();
        const studied = Math.max(0, Number(studyTimerState?.todaySeconds) || 0);
        const percent = goal ? Math.min(100, Math.floor((studied / (goal * 3600)) * 100)) : 0;
        const percentEl = document.getElementById("dashboardDailyGoalPercent");
        const fill = document.getElementById("dashboardDailyGoalFill");
        const panel = document.getElementById("studyhubDailyGoalPanel");
        const status = document.getElementById("dashboardDailyGoalStatus");
        if (!panel) return;
        if (percentEl) percentEl.textContent = goal ? `${percent}%` : "—";
        if (fill) fill.style.width = `${percent}%`;
        const bar = panel.querySelector('[role="progressbar"]');
        if (bar) bar.setAttribute("aria-valuenow", String(percent));
        if (status) status.textContent = goal ? (percent >= 100 ? "Daily goal completed! Timer stopped automatically." : "Timer automatically stops when this goal is reached.") : "No daily goal selected.";
        const description = panel.querySelector(".panel-description");
        if (description) description.textContent = goal
            ? `${formatStudyDuration(studied)} studied · ${formatStudyDuration(Math.max(0, goal * 3600 - studied))} remaining of ${goal}h`
            : "Set your daily target in Settings to track your percentage.";
    }

    // The final timer tick wrapper runs after all existing accounting code.
    // Once the user-selected daily target is reached, stop the active study timer.
    if (typeof tickStudyTimer === "function" && !tickStudyTimer.__dailyGoalStopGuard) {
        const previousTick = tickStudyTimer;
        const tickWithDailyGoalStop = function () {
            const result = previousTick.apply(this, arguments);
            const goal = goalSeconds();
            if (goal > 0 && studyTimerState?.isRunning && isStudyFocusMode() &&
                (Number(studyTimerState.todaySeconds) || 0) >= goal) {
                if (studyTimerState.mode === "stopwatch") {
                    studyTimerState.stopwatchElapsed = getStopwatchSeconds();
                    studyTimerState.stopwatchStartedAt = null;
                } else {
                    const end = Number(studyTimerState.endsAt);
                    if (Number.isFinite(end) && end > 0) {
                        studyTimerState.remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
                    }
                    studyTimerState.endsAt = null;
                }
                studyTimerState.isRunning = false;
                studyTimerState.lastTickAt = null;
                studyTimerState.statusMessage = "Daily study goal completed. Timer stopped automatically.";
                stopStudyTimerTicker();
                saveStudyTimerState();
                updateTimerDisplay();
            }
            refreshGoalCard();
            return result;
        };
        tickWithDailyGoalStop.__dailyGoalStopGuard = true;
        tickStudyTimer = tickWithDailyGoalStop;
    }

    // Do not allow starting another focus session after today's target is complete.
    if (typeof startStudyTimer === "function" && !startStudyTimer.__dailyGoalStartGuard) {
        const previousStart = startStudyTimer;
        const startWithDailyGoalGuard = function () {
            const goal = goalSeconds();
            if (goal > 0 && isStudyFocusMode() &&
                (Number(studyTimerState?.todaySeconds) || 0) >= goal) {
                studyTimerState.isRunning = false;
                studyTimerState.statusMessage = "Daily study goal already completed for today.";
                saveStudyTimerState();
                updateTimerDisplay();
                return;
            }
            return previousStart.apply(this, arguments);
        };
        startWithDailyGoalGuard.__dailyGoalStartGuard = true;
        startStudyTimer = startWithDailyGoalGuard;
    }

    if (typeof pageContent !== "undefined" && !pageContent.__dailyGoalLiveRefreshBound) {
        pageContent.__dailyGoalLiveRefreshBound = true;
        pageContent.addEventListener("click", event => {
            if (event.target.closest("#saveDailyStudyGoal")) {
                setTimeout(() => {
                    if (currentPage === "dashboard") renderPage("dashboard");
                }, 0);
            }
        });
    }
    if (typeof currentPage !== "undefined" && currentPage === "dashboard") renderPage("dashboard");
})();


// =====================================
// USER REQUESTED FINAL POLISH
// Guest sign-in control, resource spacing, and topic-based daily quizzes.
// =====================================
(function studyHubRequestedProfileVisibilityFix() {
    // Remove the static placeholder identity from the original HTML navbar.
    document.querySelectorAll('.navbar .profile, .topbar .profile, .top-navbar .profile, header .profile').forEach(node => node.remove());

    const priorRenderer = renderStudyHubProfileControl;
    renderStudyHubProfileControl = function () {
        priorRenderer.apply(this, arguments);
        const button = document.getElementById('studyHubProfileButton');
        const menu = document.getElementById('studyHubProfileMenu');
        if (!button || !menu) return;

        const isAuthenticated = Boolean(studyHubSignedIn && studyHubProfile && studyHubFirebaseAuth?.currentUser);
        if (!isAuthenticated) {
            studyHubProfileMenuOpen = false;
            button.classList.add('studyhub-sign-in-only');
            button.innerHTML = '<span class="studyhub-sign-in-label">Sign In</span>';
            button.setAttribute('aria-label', 'Sign in to StudyHub');
            button.setAttribute('aria-expanded', 'false');
            menu.innerHTML = '';
            menu.hidden = true;
            return;
        }

        button.classList.remove('studyhub-sign-in-only');
        button.setAttribute('aria-label', 'Open profile menu');
        button.setAttribute('aria-expanded', String(Boolean(studyHubProfileMenuOpen)));
        menu.hidden = !studyHubProfileMenuOpen;
    };

    // A guest's Sign In control opens authentication directly, without displaying a guest profile/menu.
    document.addEventListener('click', event => {
        const trigger = event.target.closest?.('#studyHubProfileButton');
        if (!trigger || (studyHubSignedIn && studyHubProfile && studyHubFirebaseAuth?.currentUser)) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        studyHubProfileMenuOpen = false;
        openStudyHubProfileModal();
    }, true);

    if (!document.getElementById('studyHubGuestSignInOnlyStyles')) {
        const style = document.createElement('style');
        style.id = 'studyHubGuestSignInOnlyStyles';
        style.textContent = `
            #studyHubProfileButton.studyhub-sign-in-only {
                min-width: 88px !important;
                min-height: 38px !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 0 14px !important;
                border-radius: 10px !important;
                font-weight: 700 !important;
            }
            #studyHubProfileButton .studyhub-sign-in-label { display:inline-block; }
        `;
        document.head.appendChild(style);
    }

    // Apply the correct initial state immediately; Firebase's auth-state listener refreshes it after login.
    renderStudyHubProfileControl();
})();

// =====================================
// DAILY QUIZ FROM THE USER'S SAVED SYLLABUS
// Topics and subtopics are read dynamically; no sample syllabus is inserted.
// =====================================
(function studyHubDailySyllabusQuiz() {
    const getTopicPool = () => {
        const pool = [];
        (Array.isArray(syllabusData) ? syllabusData : []).forEach(subject => {
            (Array.isArray(subject.topics) ? subject.topics : []).forEach(topic => {
                const topicName = String(topic?.name || '').trim();
                if (topicName) pool.push({
                    unitId: `${String(subject.id || '')}::${String(topic.id || '')}`,
                    subjectId: String(subject.id || ''),
                    subjectName: String(subject.name || 'General'),
                    topicName,
                    completed: Boolean(topic.completed)
                });
                (Array.isArray(topic.subtopics) ? topic.subtopics : []).forEach(subtopic => {
                    const subtopicName = String(subtopic?.name || '').trim();
                    if (subtopicName) pool.push({
                        unitId: `${String(subject.id || '')}::${String(topic.id || '')}::${String(subtopic.id || '')}`,
                        subjectId: String(subject.id || ''),
                        subjectName: String(subject.name || 'General'),
                        topicName: subtopicName,
                        parentTopic: topicName,
                        completed: Boolean(subtopic.completed)
                    });
                });
            });
        });
        return pool;
    };

    const getTodayKey = () => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };

    const getTodayTopicSet = (pool, subjectId = 'all') => {
        const filtered = subjectId === 'all' ? pool : pool.filter(item => item.subjectId === subjectId);
        if (!filtered.length) return [];
        const dateNumber = Number(getTodayKey().replace(/-/g, '')) || 0;
        const start = dateNumber % filtered.length;
        const rotated = filtered.slice(start).concat(filtered.slice(0, start));
        return rotated.slice(0, Math.min(10, rotated.length));
    };

    const shuffleAnswers = (question, correctAnswer, distractors, explanation, topicLabel, subjectName) => {
        const options = [correctAnswer, ...distractors].slice(0, 4);
        for (let i = options.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [options[i], options[j]] = [options[j], options[i]];
        }
        return {
            category: subjectName,
            q: question,
            options,
            answer: options.indexOf(correctAnswer),
            explain: explanation,
            topicLabel,
            subjectName
        };
    };

    // Built-in fact questions cover common concepts. Unrecognized syllabus topics use
    // topic-aware understanding and application questions instead of invented facts.
    const factRules = [
        { re: /\b(flexbox|flex box)\b/i, q: 'Which CSS layout model is designed primarily for arranging items along one dimension?', a: 'Flexbox', d: ['CSS Grid', 'The box model', 'A media query'], e: 'Flexbox is a one-dimensional layout system for arranging items in a row or column.' },
        { re: /\b(css grid|grid layout|css grid layout)\b/i, q: 'What is CSS Grid mainly designed to manage?', a: 'Two-dimensional row and column layouts', d: ['Only inline text formatting', 'Only image compression', 'Browser authentication'], e: 'CSS Grid manages layouts across both rows and columns.' },
        { re: /\b(box model|css box)\b/i, q: 'Which layers are part of the CSS box model?', a: 'Content, padding, border, and margin', d: ['Header, body, footer, and script', 'Rows, columns, and cells', 'State, props, and effects'], e: 'The CSS box model consists of content, padding, border, and margin.' },
        { re: /\b(dom|document object model)\b/i, q: 'What does the DOM represent in a web page?', a: 'A tree-like object representation of the document', d: ['A database server', 'A CSS color palette', 'A network security certificate'], e: 'The DOM represents the document as objects that scripts can read and modify.' },
        { re: /\b(event delegation|event bubbling)\b/i, q: 'What makes event delegation useful?', a: 'A parent can handle events from matching child elements', d: ['It disables all child events', 'It replaces HTML forms', 'It stores data permanently'], e: 'Event delegation uses event propagation so a parent can handle events from descendants.' },
        { re: /\b(promise|promises|async javascript|async\/await|asynchronous javascript)\b/i, q: 'What does a JavaScript Promise represent?', a: 'The eventual result of an asynchronous operation', d: ['A CSS layout rule', 'A permanent browser cookie', 'A synchronous loop counter'], e: 'A Promise represents the future fulfillment or rejection of an asynchronous operation.' },
        { re: /\b(fetch api|fetch\(\)|http request|rest api|api integration)\b/i, q: 'What is the Fetch API commonly used for?', a: 'Making network requests and handling responses', d: ['Drawing CSS borders', 'Creating database tables locally', 'Changing a file extension'], e: 'Fetch is used to make network requests and process the returned Response.' },
        { re: /\b(array|arrays)\b/i, q: 'What is a JavaScript array used for?', a: 'Storing an ordered collection of values', d: ['Defining a CSS animation only', 'Creating a web server', 'Declaring an HTML heading'], e: 'An array stores an ordered collection of values and supports indexed access.' },
        { re: /\b(object|objects)\b/i, q: 'How are values commonly organized in a JavaScript object?', a: 'As properties with key-value pairs', d: ['As CSS grid tracks only', 'As rows in an HTML list only', 'As URL fragments'], e: 'JavaScript objects organize data through named properties and their values.' },
        { re: /\b(function|functions)\b/i, q: 'What is the main purpose of a function?', a: 'To group reusable instructions that can be called', d: ['To store only image files', 'To define a page color', 'To replace the browser engine'], e: 'Functions package reusable instructions and can accept inputs and return results.' },
        { re: /\b(loop|loops|for loop|while loop)\b/i, q: 'When is a loop most useful?', a: 'When instructions need to run repeatedly', d: ['When a single static title is required', 'When choosing a domain name', 'When creating a color palette'], e: 'Loops repeat instructions while a condition or iteration rule allows them to continue.' },
        { re: /\b(react state|usestate|state hook)\b/i, q: 'What is the purpose of React useState?', a: 'To add state to a function component', d: ['To define a server route', 'To style an HTML table', 'To connect a SQL database directly'], e: 'useState returns a state value and a setter that schedules an update.' },
        { re: /\b(useeffect|effect hook|react effect)\b/i, q: 'When is React useEffect commonly used?', a: 'To synchronize a component with external systems', d: ['To declare CSS variables', 'To create HTML attributes automatically', 'To replace component props'], e: 'useEffect is used for side effects such as subscriptions, timers, and external synchronization.' },
        { re: /\b(props|react props)\b/i, q: 'What are props in React?', a: 'Inputs passed from a parent component to a child', d: ['Global CSS selectors', 'Database indexes', 'Browser cache entries'], e: 'Props let a parent pass data and callbacks to a child component.' },
        { re: /\b(node\.js|nodejs|node js)\b/i, q: 'What is Node.js?', a: 'A JavaScript runtime that runs outside the browser', d: ['A CSS framework', 'A document database', 'An HTML validation rule'], e: 'Node.js runs JavaScript using the V8 engine outside the browser.' },
        { re: /\b(express(\.js)?|express js)\b/i, q: 'What is Express commonly used for in Node.js projects?', a: 'Building web servers and API routes', d: ['Designing CSS animations', 'Editing PDF pages', 'Managing browser bookmarks'], e: 'Express is a web framework for handling HTTP requests, routes, and middleware.' },
        { re: /\b(mongodb|mongo db)\b/i, q: 'How does MongoDB primarily store records?', a: 'As documents in collections', d: ['As CSS declarations', 'As browser tabs', 'As HTML comments'], e: 'MongoDB is a document database that stores BSON documents in collections.' },
        { re: /\b(sql|relational database|database normalization)\b/i, q: 'What is SQL primarily used for?', a: 'Querying and managing relational databases', d: ['Styling web pages', 'Rendering images', 'Handling keyboard shortcuts'], e: 'SQL is used to define, query, and manage data in relational databases.' },
        { re: /\b(git|github|version control)\b/i, q: 'What is the main purpose of version control?', a: 'Tracking changes and coordinating work on files', d: ['Increasing monitor refresh rate', 'Compressing images automatically', 'Replacing database backups'], e: 'Version control records changes so work can be reviewed, compared, and restored.' },
        { re: /\b(semantic html|semantic elements|html semantics)\b/i, q: 'Why are semantic HTML elements useful?', a: 'They communicate the meaning and structure of content', d: ['They automatically encrypt the website', 'They replace CSS completely', 'They store application passwords'], e: 'Semantic elements improve document structure, accessibility, and meaning.' },
        { re: /\b(accounting equation|accounting equation)\b/i, q: 'What is the basic accounting equation?', a: 'Assets = Liabilities + Equity', d: ['Assets = Revenue - Expenses', 'Liabilities = Assets + Equity', 'Equity = Assets + Liabilities'], e: 'The accounting equation states that assets equal liabilities plus owner equity.' },
        { re: /\b(balance sheet|statement of financial position)\b/i, q: 'What does a balance sheet report?', a: 'Assets, liabilities, and equity at a point in time', d: ['Only cash received during a week', 'Only sales forecasts', 'Only employee attendance'], e: 'A balance sheet presents an entity’s financial position at a specific date.' },
        { re: /\b(journal entries|journal entry|bookkeeping)\b/i, q: 'What is the purpose of a journal entry?', a: 'To record a financial transaction using debits and credits', d: ['To calculate screen resolution', 'To create a marketing slogan', 'To schedule a meeting'], e: 'Journal entries record business transactions in the accounting records.' },
        { re: /\b(trial balance)\b/i, q: 'What is the main purpose of a trial balance?', a: 'To check whether total debits equal total credits', d: ['To calculate market share', 'To list only fixed assets', 'To forecast customer demand'], e: 'A trial balance lists ledger balances and checks debit-credit equality.' },
        { re: /\b(demand and supply|law of demand|law of supply)\b/i, q: 'According to the law of demand, what generally happens when price rises, other things being equal?', a: 'Quantity demanded tends to fall', d: ['Quantity demanded always doubles', 'Supply becomes zero', 'Demand becomes perfectly inelastic'], e: 'The law of demand describes an inverse relationship between price and quantity demanded, other things equal.' },
        { re: /\b(depreciation)\b/i, q: 'What does depreciation generally represent in accounting?', a: 'Allocating an asset’s depreciable cost over its useful life', d: ['Recording a new liability only', 'Increasing cash receipts', 'Removing all operating expenses'], e: 'Depreciation allocates the cost of a tangible asset over its useful life.' },
    ];

    const genericTemplates = [
        (topic, subject) => ({
            q: `Which statement best describes the role of "${topic}" in ${subject}?`,
            a: `A concept or skill used to understand and solve problems in ${subject}.`,
            d: ['A decorative label with no practical meaning.', 'A replacement for every other concept in the subject.', 'A task that never needs explanation or practice.'],
            e: `The topic "${topic}" should be understood in the context of ${subject} and connected to practical examples.`
        }),
        (topic) => ({
            q: `Which action best demonstrates practical understanding of "${topic}"?`,
            a: 'Apply the concept to a new example and explain each step.',
            d: ['Memorize the topic name without understanding it.', 'Copy one answer without checking the reasoning.', 'Skip practice and rely only on recognition.'],
            e: `Being able to apply and explain "${topic}" is a stronger sign of understanding than memorizing its name.`
        }),
        (topic) => ({
            q: `You get a question about "${topic}" wrong. What should you review first?`,
            a: 'The core idea, relevant rules, and a worked example.',
            d: ['Only the question number.', 'An unrelated topic from another subject.', 'The page color and layout of your notes.'],
            e: `Reviewing the core idea and a worked example helps identify the gap in your understanding of "${topic}".`
        }),
        (topic) => ({
            q: `Which result is the strongest evidence that you have learned "${topic}"?`,
            a: 'You can solve a fresh question and explain why the solution works.',
            d: ['You recognize the topic name when you see it.', 'You can copy a familiar example only.', 'You have opened the notes once.'],
            e: `Independent practice and clear explanation are useful checks of mastery for "${topic}".`
        })
    ];

    const buildQuestionForTopic = (unit, index) => {
        const rule = factRules.find(item => item.re.test(unit.topicName));
        const context = unit.parentTopic ? `${unit.parentTopic} · ${unit.topicName}` : unit.topicName;
        if (rule && index % 2 === 0) {
            return shuffleAnswers(rule.q, rule.a, rule.d, rule.e, context, unit.subjectName);
        }
        const template = genericTemplates[index % genericTemplates.length];
        const data = template(unit.topicName, unit.subjectName);
        return shuffleAnswers(data.q, data.a, data.d, data.e, context, unit.subjectName);
    };

    const getDailyQuizQuestions = (subjectId, amount) => {
        let pool = getTopicPool();
        const selectedUnitIds = Array.isArray(window.studyHubQuizSelectedTopicIds) ? window.studyHubQuizSelectedTopicIds : [];
        if (selectedUnitIds.length) pool = pool.filter(item => selectedUnitIds.includes(item.unitId));
        const todayUnits = getTodayTopicSet(pool, subjectId);
        if (!todayUnits.length) return [];
        const dateNumber = Number(getTodayKey().replace(/-/g, '')) || 0;
        const questions = [];
        for (let i = 0; i < amount; i++) {
            const unit = todayUnits[i % todayUnits.length];
            questions.push(buildQuestionForTopic(unit, i + dateNumber));
        }
        return questions;
    };

    const getSyllabusSubjectOptions = () => {
        const selectedUnitIds = Array.isArray(window.studyHubQuizSelectedTopicIds) ? window.studyHubQuizSelectedTopicIds : [];
        const subjects = (Array.isArray(syllabusData) ? syllabusData : []).filter(subject =>
            (Array.isArray(subject.topics) ? subject.topics : []).some(topic => {
                const topicId = `${String(subject.id || '')}::${String(topic.id || '')}`;
                const subtopicIds = (topic.subtopics || []).map(sub => `${topicId}::${String(sub.id || '')}`);
                const hasSelected = !selectedUnitIds.length || selectedUnitIds.includes(topicId) || subtopicIds.some(id => selectedUnitIds.includes(id));
                return hasSelected && (String(topic?.name || '').trim() || (Array.isArray(topic.subtopics) && topic.subtopics.some(sub => String(sub?.name || '').trim())));
            })
        );
        return subjects.map(subject => `<option value="${escapeHTML(subject.id)}">${escapeHTML(subject.name || 'Untitled Subject')}</option>`).join('');
    };

    const getDailyTopicPreview = () => {
        let previewPool = getTopicPool();
        const selectedUnitIds = Array.isArray(window.studyHubQuizSelectedTopicIds) ? window.studyHubQuizSelectedTopicIds : [];
        if (selectedUnitIds.length) previewPool = previewPool.filter(item => selectedUnitIds.includes(item.unitId));
        const todayTopics = getTodayTopicSet(previewPool);
        if (!todayTopics.length) {
            return `<div class="empty-syllabus"><h3>No Syllabus Topics Yet</h3><p>Add subjects and topics in the Syllabus section. Your daily quiz will be built from those topics automatically.</p><button class="action-btn" type="button" data-dashboard-go="syllabus">Open Syllabus</button></div>`;
        }
        return `<div class="studyhub-daily-topic-list">${todayTopics.slice(0, 6).map(item => `<span class="badge">${escapeHTML(item.subjectName)} · ${escapeHTML(item.topicName)}</span>`).join('')}</div>`;
    };

    const originalOnlineQuizIntro = renderQuizIntro;
    renderQuizIntro = function () {
        const subjects = getSyllabusSubjectOptions();
        const topicCount = getTopicPool().length;
        const available = studyHubOpenTDBCategories.map(category => `<option value="${Number(category.id)}">${escapeHTML(category.name)}</option>`).join('');
        const attempts = quizAttempts.length;
        const best = attempts.length ? Math.max(...attempts.map(item => Number(item.percent) || 0)) : 0;
        return `
            <div class="panel studyhub-daily-quiz-panel">
                <div class="calendar-heading-row"><div><span class="badge">DAILY SYLLABUS QUIZ</span><h3 class="panel-title" style="margin-top:12px">Practice Today's Topics</h3><p class="panel-description">A fresh daily quiz is built from the topics and subtopics saved in your Syllabus.</p></div><span class="badge">${escapeHTML(getTodayKey())}</span></div>
                <div class="topic-actions" style="margin:12px 0"><button class="action-btn" type="button" data-quiz-action="open-syllabus">Open Syllabus & Select Topics</button>${Array.isArray(window.studyHubQuizSelectedTopicIds) && window.studyHubQuizSelectedTopicIds.length ? `<button class="action-btn" type="button" data-quiz-action="clear-topic-selection">Clear Selection (${window.studyHubQuizSelectedTopicIds.length})</button>` : ''}</div>
                ${Array.isArray(window.studyHubQuizSelectedTopicIds) && window.studyHubQuizSelectedTopicIds.length ? `<p class="page-subtitle">Quiz is limited to ${window.studyHubQuizSelectedTopicIds.length} selected syllabus topics.</p>` : ''}
                <div class="studyhub-daily-quiz-controls">
                    <label>Subject<select id="studyHubDailyQuizSubject" class="task-filter-select"><option value="all">All Subjects</option>${subjects}</select></label>
                    <label>Question Count<select id="studyHubDailyQuizAmount" class="task-filter-select"><option value="5">5 Questions</option><option value="10" selected>10 Questions</option><option value="15">15 Questions</option></select></label>
                    <button class="primary-btn" type="button" data-quiz-action="start-daily" ${topicCount ? '' : 'disabled'}>Start Daily Quiz</button>
                </div>
                <div class="progress-info" style="margin:14px 0 8px"><span>Topics in your syllabus</span><strong>${topicCount}</strong></div>
                ${getDailyTopicPreview()}
                <small class="studyhub-api-credit">Questions are generated from your saved topic list. The topic selection changes each day.</small>
            </div>
            <div class="stats-grid" style="margin-top:16px">
                <div class="stat-card"><p>Syllabus Topics</p><h2>${topicCount}</h2></div>
                <div class="stat-card"><p>Quiz Attempts</p><h2>${attempts}</h2></div>
                <div class="stat-card"><p>Best Score</p><h2>${best}%</h2></div>
            </div>
            <div class="panel">
                <span class="badge">GENERAL KNOWLEDGE</span>
                <h3 class="panel-title" style="margin-top:12px">Online Trivia Quiz</h3>
                <p class="panel-description">Load additional general-knowledge questions from the Open Trivia Database.</p>
                <div class="studyhub-form-grid">
                    <label>Category<select id="quizCategory" class="task-filter-select"><option value="">Any Category</option>${available}</select></label>
                    <label>Difficulty<select id="quizDifficulty" class="task-filter-select"><option value="any">Any Difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
                    <label>Questions<select id="quizAmount" class="task-filter-select"><option value="5">5 Questions</option><option value="10" selected>10 Questions</option><option value="15">15 Questions</option><option value="20">20 Questions</option></select></label>
                </div>
                <div class="topic-actions" style="margin-top:14px"><button class="primary-btn" type="button" data-quiz-action="start">Load Online Trivia</button></div>
                <p class="quiz-feedback" id="studyHubOnlineQuizMessage" role="status">${escapeHTML(studyHubOpenTDBError || (studyHubOpenTDBCategories.length ? 'Categories are ready.' : 'Loading online categories…'))}</p>
                <small class="studyhub-api-credit">Question source: Open Trivia Database · Internet connection required.</small>
            </div>
            <div class="panel">
                <h3 class="panel-title">Recent Quiz Attempts</h3>
                ${attempts ? quizAttempts.slice(0, 5).map(item => `<div class="list-item"><div class="item-info"><strong>${escapeHTML(item.category)}</strong><small>${escapeHTML(new Date(item.date).toLocaleString('en-IN'))}</small></div><span class="badge">${item.score}/${item.total} · ${item.percent}%</span></div>`).join('') : '<p class="empty-state">No quiz attempts yet.</p>'}
            </div>
        `;
    };

    const previousRenderQuizSession = renderQuizSession;
    renderQuizSession = function () {
        let html = previousRenderQuizSession.apply(this, arguments);
        const question = quizState?.questions?.[quizState.index];
        if (quizState?.mode === 'daily-syllabus' && question?.topicLabel) {
            const marker = '<h3 class="panel-title">';
            html = html.replace(marker, `<small class="studyhub-quiz-topic-label">${escapeHTML(question.subjectName || '')} · ${escapeHTML(question.topicLabel)}</small>${marker}`);
        }
        return html;
    };

    const originalOnlineStart = startStudyHubQuiz;
    const startDailySyllabusQuiz = () => {
        const subjectId = document.getElementById('studyHubDailyQuizSubject')?.value || 'all';
        const amount = Math.min(15, Math.max(5, Number(document.getElementById('studyHubDailyQuizAmount')?.value || 10)));
        const questions = getDailyQuizQuestions(subjectId, amount);
        const root = document.getElementById('quizWorkspace');
        if (!questions.length) {
            if (root) root.innerHTML = '<div class="panel"><h3 class="panel-title">No topics available</h3><p class="page-subtitle">Add at least one topic in Syllabus before starting a daily quiz.</p><button class="action-btn" type="button" data-dashboard-go="syllabus">Open Syllabus</button></div>';
            return;
        }
        quizState = {
            started: true,
            mode: 'daily-syllabus',
            category: 'Daily Syllabus',
            questions,
            index: 0,
            score: 0,
            answered: false,
            selectedIndex: null,
            completed: false
        };
        if (root) root.innerHTML = renderQuizSession();
    };

    startStudyHubQuiz = function () {
        // The existing Try Again button repeats the current quiz mode.
        if (quizState?.mode === 'daily-syllabus' && !document.getElementById('quizDifficulty')) {
            startDailySyllabusQuiz();
            return;
        }
        quizState.mode = 'online-trivia';
        return originalOnlineStart.apply(this, arguments);
    };

    pageContent.addEventListener('click', event => {
        const button = event.target.closest?.('[data-quiz-action="start-daily"]');
        if (!button || currentPage !== 'quiz') return;
        event.preventDefault();
        event.stopPropagation();
        startDailySyllabusQuiz();
    });

    if (!document.getElementById('studyHubDailyQuizStyles')) {
        const style = document.createElement('style');
        style.id = 'studyHubDailyQuizStyles';
        style.textContent = `
            .studyhub-daily-quiz-controls { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; align-items:end; }
            .studyhub-daily-quiz-controls label { display:flex; flex-direction:column; gap:7px; font-size:12px; color:var(--muted); }
            .studyhub-daily-topic-list { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0; }
            .studyhub-quiz-topic-label { display:block; color:var(--muted); font-size:11px; margin:12px 0 8px; }
            @media(max-width:700px) { .studyhub-daily-quiz-controls { grid-template-columns:minmax(0,1fr); } }
        `;
        document.head.appendChild(style);
    }
})();


// ============================================================================
// ACCOUNT-SCOPED DATA: CLOUD RESTORE, LOGOUT CLEANUP, NOTES BACKUP, FULL RESET
// ============================================================================
(function studyHubAccountDataAndReset() {
    const OWNER_KEY = "studyhub_sync_owner_uid_v1";
    const PRESERVE_LOCAL_KEYS = new Set([
        STUDYHUB_FRESH_START_MARKER,
        STUDYHUB_PROFILE_KEY,
        STUDYHUB_ACCOUNTS_KEY,
        OWNER_KEY
    ]);

    async function clearNotesDatabase() {
        try {
            const db = await notesDBPromise;
            await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_STORE_NAME, "readwrite");
                tx.objectStore(NOTES_STORE_NAME).clear();
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error);
            });
            notesData = [];
            notesReady = true;
        } catch (error) {
            console.warn("StudyHub notes could not be cleared:", error);
        }
    }

    window.studyHubClearLocalUserData = async function ({ preserveOwner = false, clearNotes = true } = {}) {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith("studyhub_") && !PRESERVE_LOCAL_KEYS.has(key) && !(preserveOwner && key === OWNER_KEY)) keys.push(key);
        }
        keys.forEach(key => { try { localStorage.removeItem(key); } catch (_) {} });
        if (!preserveOwner) { try { localStorage.removeItem(OWNER_KEY); } catch (_) {} }
        if (clearNotes) await clearNotesDatabase();
    };

    // Notes and attached PDFs / handwritten pages are backed up in small Firestore chunks.
    const NOTES_META_ID = "notes";
    const NOTE_CHUNK_SIZE = 420000;
    let notesSyncUnsubscribe = null;
    let notesSyncUserId = "";
    let notesPushInProgress = false;
    let applyingRemoteNotes = false;
    let notesPushTimer = null;

    function bytesToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = "";
        for (let i = 0; i < bytes.length; i += 0x8000) {
            binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
        }
        return btoa(binary);
    }

    function base64ToBytes(base64) {
        const binary = atob(base64 || "");
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes;
    }

    async function serializeNotesForCloud(notes) {
        const list = [];
        for (const note of notes || []) {
            const item = { ...note };
            if (item.pdfBlob instanceof Blob) {
                item.pdfBlob = {
                    __studyHubBlob: true,
                    type: item.pdfBlob.type || "application/pdf",
                    base64: bytesToBase64(await item.pdfBlob.arrayBuffer())
                };
            } else if (item.pdfBlob && typeof item.pdfBlob === "object" && item.pdfBlob.__studyHubBlob) {
                // Already serialized.
            } else if (item.pdfBlob) {
                item.pdfBlob = null;
            }
            list.push(item);
        }
        return JSON.stringify(list);
    }

    function deserializeNotesFromCloud(json) {
        const list = JSON.parse(json || "[]");
        return (Array.isArray(list) ? list : []).map(item => {
            const note = { ...item };
            if (note.pdfBlob && note.pdfBlob.__studyHubBlob) {
                const bytes = base64ToBytes(note.pdfBlob.base64);
                note.pdfBlob = new Blob([bytes], { type: note.pdfBlob.type || "application/pdf" });
            }
            return note;
        });
    }

    async function replaceLocalNotes(notes) {
        applyingRemoteNotes = true;
        try {
            const db = await notesDBPromise;
            await new Promise((resolve, reject) => {
                const tx = db.transaction(NOTES_STORE_NAME, "readwrite");
                const store = tx.objectStore(NOTES_STORE_NAME);
                store.clear();
                (notes || []).forEach(note => store.put(note));
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error);
            });
            notesData = await getAllNotesFromDB();
            notesReady = true;
            if (typeof currentPage !== "undefined" && (currentPage === "notes" || currentPage === "dashboard")) renderPage(currentPage);
        } finally {
            applyingRemoteNotes = false;
        }
    }

    window.studyHubPushNotesCloud = async function () {
        const user = studyHubFirebaseAuth?.currentUser;
        if (!user || !studyHubFirestore || notesPushInProgress || applyingRemoteNotes) return;
        notesPushInProgress = true;
        try {
            const notes = await getAllNotesFromDB();
            const json = await serializeNotesForCloud(notes);
            const chunks = [];
            for (let i = 0; i < json.length; i += NOTE_CHUNK_SIZE) chunks.push(json.slice(i, i + NOTE_CHUNK_SIZE));
            const metaRef = studyHubFirestore.collection("users").doc(user.uid).collection("appData").doc(NOTES_META_ID);
            const chunksRef = metaRef.collection("chunks");
            const existing = await chunksRef.get();
            const batch = studyHubFirestore.batch();
            chunks.forEach((data, index) => batch.set(chunksRef.doc(String(index).padStart(5, "0")), { index, data }));
            existing.docs.forEach(doc => {
                const index = Number(doc.data()?.index);
                if (!Number.isInteger(index) || index >= chunks.length) batch.delete(doc.ref);
            });
            await batch.commit();
            await metaRef.set({ chunkCount: chunks.length, noteCount: notes.length, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
        } catch (error) {
            console.error("StudyHub notes cloud backup failed:", error);
            studyHubSetCloudStatus("Notes cloud backup failed", false);
        } finally {
            notesPushInProgress = false;
        }
    };

    window.studyHubClearNotesCloud = async function () {
        const user = studyHubFirebaseAuth?.currentUser;
        if (!user || !studyHubFirestore) return;
        const metaRef = studyHubFirestore.collection("users").doc(user.uid).collection("appData").doc(NOTES_META_ID);
        const chunks = await metaRef.collection("chunks").get();
        let batch = studyHubFirestore.batch();
        let count = 0;
        for (const doc of chunks.docs) {
            batch.delete(doc.ref);
            count++;
            if (count >= 450) { await batch.commit(); batch = studyHubFirestore.batch(); count = 0; }
        }
        if (count) await batch.commit();
        await metaRef.set({ chunkCount: 0, noteCount: 0, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    };

    async function applyNotesSnapshot(snapshot) {
        if (!snapshot.exists) {
            await window.studyHubPushNotesCloud();
            return;
        }
        const meta = snapshot.data() || {};
        const chunkCount = Math.max(0, Number(meta.chunkCount) || 0);
        if (!chunkCount) {
            const local = await getAllNotesFromDB();
            if (local.length) await replaceLocalNotes([]);
            return;
        }
        const user = studyHubFirebaseAuth?.currentUser;
        if (!user) return;
        const chunksSnap = await studyHubFirestore.collection("users").doc(user.uid).collection("appData").doc(NOTES_META_ID).collection("chunks").get();
        const parts = chunksSnap.docs.map(doc => doc.data()).filter(item => Number.isInteger(Number(item.index)) && typeof item.data === "string").sort((a, b) => a.index - b.index);
        if (parts.length !== chunkCount) return;
        const json = parts.map(item => item.data).join("");
        const remoteNotes = deserializeNotesFromCloud(json);
        const localNotes = await getAllNotesFromDB();
        const localJson = await serializeNotesForCloud(localNotes);
        if (localJson !== json) await replaceLocalNotes(remoteNotes);
    }

    window.studyHubStartNotesCloudSync = function (user) {
        if (!studyHubFirestore || !user) return;
        if (notesSyncUserId === user.uid && notesSyncUnsubscribe) return;
        if (notesSyncUnsubscribe) notesSyncUnsubscribe();
        notesSyncUserId = user.uid;
        const metaRef = studyHubFirestore.collection("users").doc(user.uid).collection("appData").doc(NOTES_META_ID);
        notesSyncUnsubscribe = metaRef.onSnapshot(snapshot => {
            if (notesPushInProgress || applyingRemoteNotes) return;
            applyNotesSnapshot(snapshot).catch(error => console.error("StudyHub notes restore failed:", error));
        }, error => console.error("StudyHub notes cloud listener failed:", error));
    };

    window.studyHubStopNotesCloudSync = function () {
        if (notesSyncUnsubscribe) notesSyncUnsubscribe();
        notesSyncUnsubscribe = null;
        notesSyncUserId = "";
        clearTimeout(notesPushTimer);
    };

    // Any note create/edit/delete queues a cloud backup for the currently signed-in account.
    const originalSaveNoteToDB = saveNoteToDB;
    saveNoteToDB = async function (note) {
        const result = await originalSaveNoteToDB(note);
        if (!applyingRemoteNotes && studyHubFirebaseAuth?.currentUser) {
            clearTimeout(notesPushTimer);
            notesPushTimer = setTimeout(() => window.studyHubPushNotesCloud(), 900);
        }
        return result;
    };
    const originalDeleteNoteFromDB = deleteNoteFromDB;
    deleteNoteFromDB = async function (noteId) {
        const result = await originalDeleteNoteFromDB(noteId);
        if (!applyingRemoteNotes && studyHubFirebaseAuth?.currentUser) {
            clearTimeout(notesPushTimer);
            notesPushTimer = setTimeout(() => window.studyHubPushNotesCloud(), 900);
        }
        return result;
    };

    // Keep every user's local cache isolated. The remote snapshot supplies the account's copy.
    const currentAuthUser = studyHubFirebaseAuth?.currentUser;
    if (currentAuthUser) {
        const owner = localStorage.getItem(OWNER_KEY) || "";
        if (owner && owner !== currentAuthUser.uid) window.studyHubClearLocalUserData({ preserveOwner: true, clearNotes: true });
        try { localStorage.setItem(OWNER_KEY, currentAuthUser.uid); } catch (_) {}
    }

    // Full reset affects only app data; the user's login/account remains active.
    pageContent.addEventListener("click", async event => {
        const clearButton = event.target.closest?.("#studyHubClearAllDashboardData");
        if (!clearButton) return;
        event.preventDefault();
        if (clearButton.disabled) return;
        const confirmed = window.confirm("Are you sure about clearing all StudyHub settings and dashboard data? This will permanently delete your syllabus, topics, tasks, notes, PDFs, study time, quiz history, resources, and customizations. Your account and login will remain active.");
        if (!confirmed) return;
        clearButton.disabled = true;
        clearButton.textContent = "Clearing...";
        try {
            clearTimeout(window.__studyHubCloudSaveTimer);
            if (studyHubCloudUnsubscribe) studyHubCloudUnsubscribe();
            studyHubCloudUnsubscribe = null;
            if (typeof window.studyHubStopNotesCloudSync === "function") window.studyHubStopNotesCloudSync();
            await window.studyHubClearNotesCloud?.();
            const activeUser = studyHubFirebaseAuth?.currentUser;
            if (activeUser && studyHubFirestore) {
                await studyHubFirestore.collection("users").doc(activeUser.uid).collection("appData").doc("main").set({ values: {}, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
            }
            await window.studyHubClearLocalUserData({ preserveOwner: true, clearNotes: true });
            try { if (activeUser) localStorage.setItem(OWNER_KEY, activeUser.uid); } catch (_) {}
            window.location.reload();
        } catch (error) {
            console.error("StudyHub full reset failed:", error);
            alert("The dashboard could not be fully cleared. Check your internet connection and try again.");
            clearButton.disabled = false;
            clearButton.textContent = "Clear All Settings and Dashboard";
            if (studyHubFirebaseAuth?.currentUser) studyHubStartCloudSync(studyHubFirebaseAuth.currentUser);
            if (studyHubFirebaseAuth?.currentUser) window.studyHubStartNotesCloudSync(studyHubFirebaseAuth.currentUser);
        }
    });
})();

// ============================================================================
// QUIZ ↔ SYLLABUS TOPIC PICKER
// ============================================================================
window.studyHubQuizSelectedTopicIds = Array.isArray(window.studyHubQuizSelectedTopicIds) ? window.studyHubQuizSelectedTopicIds : [];
let studyHubQuizSelectionMode = false;

(function studyHubQuizSyllabusPicker() {
    const originalSyllabusRenderer = renderSyllabusPage;
    renderSyllabusPage = function () {
        const html = originalSyllabusRenderer.apply(this, arguments);
        if (!studyHubQuizSelectionMode) return html;
        const groups = (Array.isArray(syllabusData) ? syllabusData : []).map(subject => {
            const topics = (subject.topics || []).map(topic => {
                const topicId = `${String(subject.id || '')}::${String(topic.id || '')}`;
                const topicChecked = window.studyHubQuizSelectedTopicIds.includes(topicId) ? 'checked' : '';
                const subItems = (topic.subtopics || []).map(subtopic => {
                    const subId = `${topicId}::${String(subtopic.id || '')}`;
                    const checked = window.studyHubQuizSelectedTopicIds.includes(subId) ? 'checked' : '';
                    return `<label class="studyhub-quiz-picker-item studyhub-quiz-picker-sub"><input type="checkbox" data-studyhub-quiz-pick value="${escapeHTML(subId)}" ${checked}><span>${escapeHTML(subtopic.name || 'Untitled subtopic')}</span></label>`;
                }).join('');
                return `<div class="studyhub-quiz-picker-topic"><label class="studyhub-quiz-picker-item"><input type="checkbox" data-studyhub-quiz-pick value="${escapeHTML(topicId)}" ${topicChecked}><strong>${escapeHTML(topic.name || 'Untitled topic')}</strong></label>${subItems}</div>`;
            }).join('');
            return `<section class="studyhub-quiz-picker-subject"><h4>${escapeHTML(subject.name || 'Untitled Subject')}</h4>${topics || '<p class="empty-state">No topics in this subject yet.</p>'}</section>`;
        }).join('');
        const picker = `<div class="panel studyhub-quiz-topic-picker"><div class="calendar-heading-row"><div><h3 class="panel-title">Select Syllabus Topics for Quiz</h3><p class="panel-description">Choose the topics and subtopics you want to practise. Your selection will be used in the Quiz section.</p></div><span class="badge">${syllabusData.reduce((total, subject) => total + (subject.topics || []).length + (subject.topics || []).reduce((n, topic) => n + (topic.subtopics || []).length, 0), 0)} Topics</span></div><div class="studyhub-quiz-picker-list">${groups || '<p class="empty-state">Add a subject and topics first.</p>'}</div><div class="topic-actions" style="margin-top:16px"><button type="button" class="primary-btn" data-studyhub-quiz-picker-action="use">Use Selected Topics in Quiz</button><button type="button" class="action-btn" data-studyhub-quiz-picker-action="all">Use All Topics</button><button type="button" class="action-btn" data-studyhub-quiz-picker-action="cancel">Cancel</button></div></div>`;
        return html.replace('<div class="syllabus-toolbar">', picker + '<div class="syllabus-toolbar">');
    };

    // Quiz's Open Syllabus control enters a dedicated topic-selection mode.
    pageContent.addEventListener('click', event => {
        const openButton = event.target.closest?.('[data-quiz-action="open-syllabus"]');
        if (openButton && currentPage === 'quiz') {
            event.preventDefault();
            event.stopPropagation();
            studyHubQuizSelectionMode = true;
            renderPage('syllabus');
            return;
        }
        const pickerAction = event.target.closest?.('[data-studyhub-quiz-picker-action]');
        if (!pickerAction || currentPage !== 'syllabus' || !studyHubQuizSelectionMode) return;
        const action = pickerAction.dataset.studyhubQuizPickerAction;
        if (action === 'cancel') {
            studyHubQuizSelectionMode = false;
            renderPage('quiz');
            return;
        }
        if (action === 'all') {
            window.studyHubQuizSelectedTopicIds = [];
        } else {
            const selected = Array.from(pageContent.querySelectorAll('[data-studyhub-quiz-pick]:checked')).map(input => input.value);
            if (!selected.length) {
                alert('Select at least one syllabus topic or subtopic, or choose Use All Topics.');
                return;
            }
            window.studyHubQuizSelectedTopicIds = selected;
        }
        studyHubQuizSelectionMode = false;
        renderPage('quiz');
    });

    // Allow the legacy empty-state Open Syllabus button to enter the same selection flow.
    pageContent.addEventListener('click', event => {
        const button = event.target.closest?.('.studyhub-daily-quiz-panel [data-dashboard-go="syllabus"]');
        if (!button || currentPage !== 'quiz') return;
        event.preventDefault();
        event.stopPropagation();
        studyHubQuizSelectionMode = true;
        renderPage('syllabus');
    }, true);

    if (!document.getElementById('studyHubQuizPickerStyles')) {
        const style = document.createElement('style');
        style.id = 'studyHubQuizPickerStyles';
        style.textContent = `
            .studyhub-quiz-topic-picker { margin-bottom:18px; border-color:var(--accent,rgba(139,92,246,.45)); }
            .studyhub-quiz-picker-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:12px; margin-top:14px; }
            .studyhub-quiz-picker-subject { padding:14px; border:1px solid var(--border-color,rgba(255,255,255,.12)); border-radius:12px; min-width:0; }
            .studyhub-quiz-picker-subject h4 { margin:0 0 10px; }
            .studyhub-quiz-picker-topic { padding:9px 0; border-top:1px solid var(--border-color,rgba(255,255,255,.1)); }
            .studyhub-quiz-picker-item { display:flex; align-items:flex-start; gap:9px; padding:5px 0; cursor:pointer; line-height:1.45; }
            .studyhub-quiz-picker-item input { flex:0 0 auto; margin-top:3px; accent-color:var(--accent,#8b5cf6); }
            .studyhub-quiz-picker-sub { padding-left:24px; opacity:.88; font-size:13px; }
            @media(max-width:600px) { .studyhub-quiz-picker-list { grid-template-columns:1fr; } }
        `;
        document.head.appendChild(style);
    }

    // Preserve the user's topic selection when navigating to Quiz; remove it only on request.
    pageContent.addEventListener('click', event => {
        const clear = event.target.closest?.('[data-quiz-action="clear-topic-selection"]');
        if (!clear || currentPage !== 'quiz') return;
        window.studyHubQuizSelectedTopicIds = [];
        renderPage('quiz');
    });
})();


// =====================================
// FINAL BUG FIXES — TIMER ROUTING + EMPTY LEARNING PROGRESS
// =====================================
(function studyHubFinalTimerAndDashboardFixes() {
    if (typeof attachTimerEvents === "function" && !attachTimerEvents.__isolatesTimerControls) {
        const previousAttachTimerEvents = attachTimerEvents;
        const safeAttachTimerEvents = function () {
            previousAttachTimerEvents.apply(this, arguments);
            ["timerStart", "timerReset", "timerApplyCustom", "timerFullscreenBtn"].forEach(id => {
                const control = document.getElementById(id);
                if (!control || control.dataset.studyHubClickIsolated === "true") return;
                control.dataset.studyHubClickIsolated = "true";
                control.addEventListener("click", event => {
                    // The control's own click handler has already run on the
                    // same element; prevent unrelated page-level click routers.
                    event.stopPropagation();
                });
            });
        };
        safeAttachTimerEvents.__isolatesTimerControls = true;
        attachTimerEvents = safeAttachTimerEvents;
    }

    // Keep dashboard progress empty when no syllabus topics/subtopics exist,
    // including when a subject shell remains after its last topic is deleted.
    if (typeof renderDashboardPage === "function" && !renderDashboardPage.__emptyLearningProgressFixed) {
        const previousDashboardRenderer = renderDashboardPage;
        const emptySafeDashboardRenderer = function () {
            const html = previousDashboardRenderer.apply(this, arguments);
            const stats = typeof getStudyHubSyllabusStats === "function" ? getStudyHubSyllabusStats() : { total: 0 };
            if (stats.total > 0) return html;
            return html.replace(
                /<div class="panel dashboard-learning-progress-panel">[\s\S]*?<\/div>\s*(?=<div class="content-grid dashboard-lower-grid">)/,
                '<div class="panel dashboard-learning-progress-panel"><div class="calendar-heading-row"><h3 class="panel-title">Learning Progress</h3><button class="action-btn" type="button" data-dashboard-go="progress">View Projects</button></div><p class="empty-state dashboard-learning-empty">No learning topics yet. Add subjects and topics in Syllabus to see your progress here.</p></div>'
            );
        };
        emptySafeDashboardRenderer.__emptyLearningProgressFixed = true;
        renderDashboardPage = emptySafeDashboardRenderer;
    }
})();
