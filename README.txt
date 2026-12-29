StudyHub v23 | Quick start

1. ZIP extract karo. VS Code me wahi folder open karo jisme index.html hai.
2. index.html par right-click karke Open with Live Server select karo.
3. Purane guest records ke liye pehle wala browser, host aur port use karo.
   localhost aur 127.0.0.1 ka browser storage alag hota hai.
4. Update se pehle purana folder aur study data ka backup rakhna.
   Settings > Backup & Sync > Export se v21 me saved PDFs aur drawings bhi aati hain.
   Drawing ko pehle Save to Notes karo. Restore current records replace karta hai.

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

AI Assistant uses Puter.js and openai/gpt-oss-20b. Open the site over HTTPS or localhost.
Allow sign-in popups for Puter. Sending a question shares it and up to six prior online
messages from that conversation with the service. Check your Puter account allowance
and charges. New chat starts without previous context. Basic offline answers are labeled.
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
Review and press Add. Local commands work without Puter and can be reworded.
If wording is unclear, edit the form before saving. Use YYYY-MM-DD for dates.
Share dashboard summary is optional for online advice. It includes 7 daily totals,
monthly study minutes, streak, goal, up to 50 subject names and completion counts,
20 pending task titles and times, and collection counts. Private entries are not
used to execute commands. Signed-in records including chats may sync to Firebase.

Paperclip accepts one photo, PDF or browser-readable video per message, up to 100 MB.
Images are resized. PDFs use extracted text (40 pages, 48,000 characters max)
and up to 6 low-text pages as images. Video uses up to 8 frames without audio.
Images use GPT-4.1 Mini through Puter. Text uses GPT-OSS 20B. Only attach material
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
