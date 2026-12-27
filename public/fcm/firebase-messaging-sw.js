importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDb-nzfPZASKI2JeINXCPgwSWsrfHKiX4",
  authDomain: "upheld-glyph-lpz3c.firebaseapp.com",
  projectId: "upheld-glyph-lpz3c",
  storageBucket: "upheld-glyph-lpz3c.firebasestorage.app",
  messagingSenderId: "1036473679968",
  appId: "1:1036473679968:web:05324d96a08a790e0fc305"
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