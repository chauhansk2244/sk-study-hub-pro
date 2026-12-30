StudyHub Pro v35  |  30 December 2026

Update
Export a full backup first on each device that has unique records. Use the
same site address and account. For GitHub Pages, copy the contents of dist/
to the directory that currently serves index.html. Include all scripts, CSS,
images, PDF.js and vendor assets. Keep existing server and Firebase settings.
Use HTTPS or localhost. Opening index.html directly can block module loading.

Study history
Weeks run Monday through Sunday. Select History for older weeks and use the
date under the greeting for individual days. A bar fills at the daily goal.
Hover or tap it for the actual time, including time beyond the goal.
Running and paused sessions are previews. Resetting an incomplete countdown
discards it. A completed countdown is saved once automatically. Done closes
that session. For the stopwatch, choose Stop & save to record elapsed time.
Analytics lists weeks with activity. Expand each day to see the time slots.
Task progress counts completed tasks across the entire task list.

Sync
Guest work stays in this browser. For shared history, use the same Firebase
user on each device and check the sync status. A refresh cannot recover a
record that no device or backup still contains. A running timer stays on the
device where it was started. Saved sessions sync when the connection works.
Storage limits still apply. Export backups periodically.

Writing Pad and timer
Swipe the toolbar horizontally for more controls on narrow screens. Scroll
the paper with two fingers or use Fit page. Save to Notes keeps editable ink
and a PDF. The fullscreen timer has 11 scenes plus the current app theme.
Use the browser or device Back action to revisit pages.

Quiz and media
Choose English or Hindi before starting. HTML ID and class, forms, basic
HTML and JavaScript arrays include interview practice. Other topics depend
on available Wikipedia extracts and saved explanations. Results may be
shorter than the selected count. Standard trivia categories use Open Trivia
DB in English. Hindi uses Hindi Wikipedia. Online searches send topic names
to Wikipedia. The selector example lookup uses public MDN documentation.
Offline mode skips these lookups.
Projects use the GitHub preview or a Wikimedia image selected by project
category. Built-in covers remain if unavailable. Video and remote PDF
previews depend on the provider's permissions. Local PDF previews use PDF.js.

Checks
From the extracted directory run node tests/functional.cjs, node tests/progress.cjs
and node tests/v35.cjs. Browser checks used Chromium viewports at 390, 820
and 1366 pixels with sample records. Additional width checks covered 320,
768, 1024, 1440 and 1920 pixels. Cloud merge and external preview responses
were simulated. Physical device behavior and production accounts were not tested.

Earlier release notes follow. The v35 behavior above takes precedence.

StudyHub v34 | Live dashboard
Start focus begins a 25-minute General session immediately. Tap Study Timer
for custom timings and subjects. Pause or resume directly on the dashboard.
The dashboard shows running and paused time as an unsaved preview.
Reset discards the preview. Save Session records a completed countdown once.
Task and syllabus totals show active work separately from completed work.
Topic and subject scroll positions stay in place during edits.
Analytics and exports use saved records. Open the timer in the same browser
to follow a running session across tabs.
On screens up to 950px, Back returns to the last page. Browser history
works on desktop as well. The sidebar menu scrolls above the fixed image.
Each new visit and refresh starts in Neumorphism Light. Settings > Theme
offers ten styles for the current tab. Tap the active style to restore the
original design. The day/night control works within each style.
Weather banners follow the district clock and rotate by day and section.
Haze is an estimate based on the provider and available visibility data.

Quick start

1. ZIP extract karo. VS Code me wahi folder open karo jisme index.html hai.
2. index.html par right-click karke Open with Live Server select karo.
3. Purane guest records ke liye pehle wala browser, host aur port use karo.
   localhost aur 127.0.0.1 ka browser storage alag hota hai.
4. Update se pehle purana folder aur study data ka backup rakhna.
   Settings > Backup & Sync > Export se v21 me saved PDFs aur drawings bhi aati hain.
   Drawing ko pehle Save to Notes karo. Restore current records replace karta hai.

v30 | Analytics
Analytics shows one card for each week with recorded study time or completed
tasks or revisions. The latest six appear first. Show older weeks loads more.
The seven chart columns follow Analytics week-start setting. Tap a day to
see the four time slots. The main bar uses that day's saved goal or a 24h
scale when no goal was set. Older days without a goal snapshot use the
current goal. Draft time is excluded until the full countdown finishes and Save Session is selected.
Completion counts use recorded changes to Completed, at most once per item
per day. Undoing that day’s completion removes it from the count. A due date
alone is not evidence of completion. Old records without dated completion
history cannot be assigned to a day. The details view still shows record dates.

v29 | Phone, tablet and laptop voice setup

Laptop
Open the full folder using Live Server. Use http://localhost:5500 or
http://127.0.0.1:5500 with your usual path and port. Allow mic and sound.
Open AI Assistant > Settings. Turn on Voice replies and try Preview.
If it says Playing but you hear nothing, enable Compatibility player and try
Preview again. Check the tab mute button, Windows volume mixer and sound output.
If a browser blocks playback, tap Play reply. You can also tap a reply's speaker.

Phone or tablet on http://192.168...:5500
Direct browser mic access is blocked on a plain HTTP LAN address.
The mic no longer opens the keyboard. To use keyboard dictation, tap the text box,
dictate, review and tap Send. Dictation depends on the keyboard and OS.
The page cannot turn on your keyboard mic automatically.

Direct mic on mobile
Use a trusted HTTPS deployment with mic permission and a compatible browser.
For Android you can also keep Live Server running on your laptop via USB:
1. Use only your trusted laptop. Connect Android by USB, enable USB debugging
   in developer options and approve the connection to your computer.
2. In laptop Chrome open chrome://inspect/#devices and enable Discover USB devices.
3. Click Port forwarding. Set device port 5500 and address localhost:5500.
   Enable port forwarding and click Done. Use your actual Live Server port.
4. Open http://localhost:5500 on Android Chrome, keeping the same path after
   the port as on your laptop. Allow Microphone. Disable debugging when done.
   Changing host or port changes local storage. Back up guest data first.
Chrome guide: https://developer.chrome.com/docs/devtools/remote-debugging/local-server/
Mic access: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia

v27 | Assistant and dashboard
Serve the complete folder via Live Server on localhost or HTTPS. Allow sound and microphone.
The four built-in synthetic voices run locally. Keep voice-worker.js and vendor/espeak.
The first use loads a roughly 18 MB speech engine. Asha is the new default. In AI settings,
select a sample, adjust the rate, turn reading typed replies off or enable Auto-send.
Auto-send defaults to on for completed voice-only questions. Disable Auto-send
to review first. Drafts, attachments and dashboard sharing need manual Send.
Browser recognition may need internet. If unavailable, sign in and optionally switch on
Gemini microphone to send short audio clips to Gemini. Tap Stop or pause for 3 seconds with Auto-send on.
The date under the greeting selects the progress day, including saved days.

Bundled eSpeak NG 1.0.2 npm distribution (unmodified). See vendor/espeak/LICENSE
and vendor/espeak/README.md for the license and build instructions.
Source: https://github.com/ianmarmour/espeak-ng.js and https://github.com/espeak-ng/espeak-ng

v26 | One StudyHub login
Navbar ke Profile se Log in karo. AI automatically wahi account use karega. Voice select karte hi demo bajega. Online voice unavailable ho to built-in voice chalegi.
Ek jagah sign in ya log out karne par Dashboard aur AI ka session saath badlega.
Guest mode me local commands, saved guest progress aur Device voice available hain.
Guest data aur signed-in user ka data alag hai. Login ke baad file dobara attach karo.
AI service ke liye website owner ko neeche ka setup sirf ek baar karna hai.

Owner setup • Firebase project studyhub-7c95b
1. https://console.firebase.google.com/project/studyhub-7c95b/overview kholo.
   Existing Authentication > Email/Password aur authorized domains check karo.
2. AI Services > AI Logic > Get started > Gemini Developer API select karo.
   Setup complete karo. Gemini API key HTML ya app.js me paste mat karo.
3. AI Logic > Settings me Enforce authenticated-users mode ko Enforced karo.
   This protects the service beyond the UI login check. Check quotas, billing
   and model availability before going live. For a public deployment configure
   Firebase App Check for your own domain before enforcing App Check.
4. Same hosting origin par poora folder upload karo, including vendor/. Publish
   karne se pehle real test account se online chat aur voice preview check karo.
   Models used here are gemini-3.5-flash-lite and gemini-3.8-flash-tts.
   Free quotas and service availability depend on your project.
   The website does not need a separate AI account for visitors.
   https://firebase.google.com/docs/ai-logic/get-started?api=dev
   https://firebase.google.com/docs/ai-logic/auth-mode?api=dev

Notifications
Bell me All, Unread aur Upcoming dekho. Task ya revision par tap karne se uski entry khulegi.
Settings > Notifications me daily time set karo aur Test notification dabao.
Sound ke liye pehle page par tap karo. Device alerts chahiye to Enable device alerts
daba kar permission do. HTTPS ya localhost aur supported browser chahiye.
Live Server par tab khula rakho. Tab band, sleep ya lock hone par alert miss ya late ho sakta hai.
Daily study ka default 8 AM hai. Task aur revision ka time edit kar sakte ho.
Monday report me pichhle week ke saved sessions aate hain. Daily goal me live time bhi count hota hai.
Bell ka number unread count hai. Last 200 notifications har browser aur workspace me local hain.
Clear all history hatata hai. Tasks, revision, sessions aur aage ke reminders safe rehte hain.
History aur device preferences backup me nahi hain. Alarm ka sound alag hai.

Optional background push for one person
App band hone par daily study, scheduled task, revision aur weekly report alerts ke liye
push-server folder me terminal kholo. Node.js 20+ aur npm chahiye. Run these commands

  npm ci
  npm start

Desktop par http://127.0.0.1:8787/ kholo. Naye port par data alag rahega.
Mobile ke liye server ko chalu rakho aur dedicated HTTPS domain ke root par reverse proxy
se port 8787 ko serve karo. VAPID_SUBJECT environment variable me apna mailto address set karo.
Supported phone par zarurat ho to app home screen par install karke wahan se kholo.
Settings > Notifications me terminal ka private pairing code daal kar Enable background push dabao.
Ek browser me ek workspace pair karo. Static hosting par pairing section nahi aayega.
Server ko subscription, reminder type, sound preference aur times milte hain. Notes aur task titles nahi.
Server ki ~/.studyhub16 directory private aur persistent rakho. Code share mat karo.
Internet aur OS permissions chahiye. Push delivery guaranteed nahi hai. Agle 31 din ke max 500
alerts sync hote hain. Har mahine app dobara kholo, changes ke baad online sync hone do.
App delete ya site data clear karne se pehle Disable background push dabao.
Timer aur goal alerts ke liye tab khula rakho. Close karne par timer pause hota hai.

Timer
Timer me hours, minutes aur seconds enter karo. Start dabao. Countdown poora hone par
Save Session dabao. Stopwatch ko Stop & save se record karo. Dashboard current session
bhi dikhata hai. Timer aur Stopwatch ka time alag rehta hai. Doosra start karne se pehla pause hota hai.
Reset stopwatch se sirf uska unsaved time hatega. Saved sessions par asar nahi padega.
Clock tab me 12 hour ya 24 hour select karo. Browser ye setting yaad rakhega.
Tab close ya reload hone par timer pause hoga. Background me running timer ka elapsed time count hota hai.
Break ya phone lock karne se pehle Pause dabao. 24 hours se zyada interruption par
session pause hoga. Clock aur alarm device ka local time use karte hain. Alarm ke liye
tab khula aur sound enabled rakho. Sleep ya background restrictions se delay ho sakta hai.

Mobile aur tablet
Logo alag hai aur navbar ka outer box hata diya hai. Thoda neeche scroll karne par top logo hide hota hai. Upar wapas aane par phir dikhega.
Sun ya moon se light aur dark mode badlo. Settings > Theme me Chart bars, Progress,
Chart lines aur Track ka color change karke Apply Theme dabao.

Dashboard
Study Time Analytics selected din ke 4 time slots ka alag time dikhata hai. Morning me 2 hours aur
afternoon me 2 hours padhne par total 4 hours hai. Agar goal 8 hours hai to har bar 25%
aur daily goal 50% dikhega. Manual entry ka time selected start hour me count hota hai.
Timer ka session poora hona aur daily goal poora hona alag hai.
Analytics me By subject ka progress selected period ke goal se nikalta hai.
Goal set nahi hone par time charts ka scale 24h hai.
Target icon dabakar daily hours set karo. Settings > General me Daily hours save karte hi monthly goal daily hours
x month ke total days use honge. Goal poora hone par percentage 100 par rukega.
Actual time alag dikhega. Lambi date range me chart daily averages dikhata hai.
Analytics > Year view me year select karo. Har week ka card daily breakdown kholta hai.
Weekly target current daily goal se calculate hota hai.

Weather
Weather > Use current location. Location permission allow karo. GPS ke saath village name
na mile to Save village me sahi naam likho. Ye label 1.5 km ke andar isi browser me rahega.
Label badalne se coordinates nahi badalte. GPS galat ho to village aur district search karo.
Forecast Open-Meteo ke regional grid par based hai. Mobile par HTTPS use karo.

Quiz
All subjects, One subject ya Selected topics choose karo. Online practice me Wikipedia
se related text lekar fill-in-the-blank questions bante hain. Answer ke baad article link
milta hai. Standard trivia ke liye Open Trivia DB hai. Search ya custom categories ke liye
Wikipedia use hoti hai. Internet aur matching articles par questions ki count aur relevance
depend karti hai. Offline practice saved syllabus aur built-in questions se chalti hai.
Quiz complete karne ke baad history me result milega. Trash icon se delete kar sakte ho.

Notes
Writing Pad se saved note ke title par click karke Open as PDF ya Open in Writing Pad chuno.
Scanned roadmap PDF ke liye OCR text paste karo. PDF modules ke liye Live Server ya HTTPS use karo.
Firebase configuration original project wali hai. Example rules automatically deploy nahi hoti.

Video ke liye StudyHub player ke neeche Fullscreen dabao. Landscape lock unavailable ho to player rotate hota hai. Exit ke liye X dabao.

v19
Dashboard shows the daily goal line even when recorded study time exceeds the goal.
Bars show actual hours. The completion meter stops at 100%. The subject list shows completed and total topics.
Timer and stopwatch time counts in current totals and the date range CSV. Use Save Session or Stop & save to retain it in history.

v21
Dashboard me Progress date se saved din dekho. Kal ki history hai to aaj ka pehla timer,
stopwatch ya manual study entry aane tak kal ka progress dikhega. Notes, quick actions,
upcoming tasks aur weather live rahenge. Purane sessions se study time milta hai.
Subject, goal aur task snapshots is version se save hote hain. Snapshot ke bina purani
date par subject aur task figures current hain. Timer reset unsaved time discard karta hai.
Daily history ko full backup me include kiya hai. Storage clear karne se pehle backup lo.

Notes > New Note me subject aur optional topic choose karo. New Folder se syllabus
subject ya custom folder banao. Star se item Bookmarks me milega. Original delete
karne se linked bookmark bhi hatega. Bookmark hatane se original delete nahi hota.
Quiz > Browse syllabus > topics choose karo > OK. Select all bhi available hai.

AI Assistant uses the same Firebase Authentication session as the Dashboard.
Online chat uses Gemini via Firebase AI Logic. Prompts, selected attachments and
up to six previous online messages may be sent. Start a new chat to reset context.
This ZIP contains the website. Keep your existing Firebase settings and push server.

v22 | Weekly dashboard and chat
Study Overview > 7 Days now uses a calendar week. Default Sun–Sat. Use Mon–Sun
to match Analytics. Choose History to review another week. Your local calendar
controls midnight. Prior-day timer minutes are retained even if you reset today.
Use Save Session or Stop & save for today's time. Reset discards unsaved time today.
Deleted data needs an older backup or a manual entry. Use the same site and account.

Weather > Use current location needs permission and HTTPS or localhost.
The location name uses Photon and BigDataCloud. Nearby names are suggestions.
Pick your village or enter it and use Save village if GPS is approximate.
The name is a local label. It does not move the GPS point. Search to change the point.

Chat examples
  Kal kitna time padha tha?
  Mere pending tasks dikhao
  HTML subject me ID name ka topic add kar de
  HTML me kal 5 pm 45 min practice task add kar do
  Add subject CSS
  CSS me Flexbox note add kar do
  CSS me Flexbox revision add kar do
Review and press Add. Local commands work without online AI and can be reworded.
If wording is unclear, edit the form before saving. Use YYYY-MM-DD for dates.
Share dashboard summary is optional for online advice. It includes 7 daily totals,
monthly study minutes, streak, goal, up to 50 subject names and completion counts,
20 pending task titles and times, and collection counts. Private entries are not
used to execute commands. Signed-in records including chats may sync to Firebase.

Paperclip accepts one photo, PDF or browser-readable video per message, up to 100 MB.
Images are resized. PDFs use extracted text (40 pages, 48,000 characters max)
and up to 6 low-text pages as images. Video uses up to 8 frames without audio.
Images and text use Gemini. Only attach material
you want processed online. Attachment contents are not saved as chat files. Send
the file again for another analysis. Sign-in and provider charges may apply.

v23 | Chat commands and voice
Try "HTML me ye topics add kar do: ID, Class aur Forms" or paste a numbered list.
Use Shift + Enter for a new line and Enter to send. Put a name in double quotes
to keep "Input and Output" as one topic. If the previous assistant reply has a
numbered or bulleted list, try "HTML me ye topics add kar". Always check the
subject and editable preview. One line creates one topic. Existing names in that
subject and repeated lines are skipped. Without clear names, fill the empty field.
Earlier incorrect topic names can be edited in Syllabus.

Use HTTPS or localhost. Select Hindi or English IN, tap the microphone, allow
access, speak, check the transcript and press Send. Auto-send is optional. With
Auto-send, a pause ends a spoken turn and sends the transcript if the composer
was empty, no file was selected and dashboard sharing was off. Saving topics
and tasks still requires Add. Tap a reply's speaker button to hear it or Stop
to interrupt it. Escape stops listening and playback. Voice replies apply to
spoken prompts. Your browser may send audio to its speech service. Voice quality
and availability depend on your device, language, internet and browser.

v24 | Chat, voice settings and layout
AI Assistant > Settings (gear) or Settings > AI Assistant. Device is the default
voice. Preview Kore, Puck and Aoede, adjust speed and choose Hindi or English.
These three online voices use Gemini via Firebase AI Logic. Choosing one sends text for
speech playback to those services. Previews can also count against your quota.
Use Device to keep the browser's default speech option. Mic and voice availability
depend on browser and device. Use HTTPS or localhost and allow microphone access.

Use History to search, reopen, rename or delete a conversation. Replies have
copy and speaker buttons. On small screens the plus button starts a new chat.
History actions and real account sync are separate. Back up before updating.

The date on the mobile/tablet dashboard shows the selected progress day in
DD/MM/YY. Yesterday remains selected until the first study session if applicable.
On desktop click the progress history label below your name to change the day.
Syllabus chapters scroll inside a capped area on screens up to 1024 CSS pixels.
Phone menu placement follows the menu button as the top logo moves. Reduced
motion preferences are respected. Upload studio.css and art/cap-clean.png with
the other files. Keep the same account, browser and origin for existing data.
