importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDJm6L8q4V60P-_0NMk7ojoSZSgnFSfKCE",
  authDomain: "gypcraft-push.firebaseapp.com",
  projectId: "gypcraft-push",
  storageBucket: "gypcraft-push.firebasestorage.app",
  messagingSenderId: "71353446943",
  appId: "1:71353446943:web:17b937b6209c89a4e3db2a",
  measurementId: "G-D5QX6155FB"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  const title = notification.title || "GypCraft Update";
  const options = {
    body: notification.body || "You have a new update.",
    icon: "/pwa-192x192.png",
    badge: "/pwa-192x192.png",
    tag: notification.tag || "gypcraft-update",
    data: { url: payload.fcmOptions?.link || payload.data?.link || "/" }
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ("focus" in client) {
          if ("navigate" in client) client.navigate(target);
          return client.focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});