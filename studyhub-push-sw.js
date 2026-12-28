importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js','./firebase-push-config.js');
firebase.initializeApp(self.STUDYHUB_FIREBASE);
firebase.messaging();
// FCM notification messages display automatically in the background.
// The backend uses a fixed HTTPS link to the student site and generic content.
