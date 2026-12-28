import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { auth, pushFirebaseApp } from './firebase';

const PUSH_WORKER_URL = 'https://gypcraft-push.sabit-193f.workers.dev';
const FIREBASE_VAPID_PUBLIC_KEY = 'BPXgRQhb-Hm7hwhB3_yc7c3kc0XwcWL_b3ugkXZ-qcf7vfx_V0K2FsNWHoLBfjWkhvQjYwhr8BEl-1d590gYGzk';

async function getFcmServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) {
    throw new Error('This browser does not support background notifications.');
  }
  const registration = await navigator.serviceWorker.register(
    '/fcm/firebase-messaging-sw.js',
    { scope: '/fcm/' }
  );
  if (!registration.active) {
    const installing = registration.installing || registration.waiting;
    if (installing) {
      await new Promise<void>((resolve, reject) => {
        if (installing.state === 'activated') return resolve();
        const timer = window.setTimeout(() => {
          reject(new Error('Notification service worker timed out while starting.'));
        }, 12000);
        const onStateChange = () => {
          if (installing.state === 'activated') {
            window.clearTimeout(timer);
            installing.removeEventListener('statechange', onStateChange);
            resolve();
          } else if (installing.state === 'redundant') {
            window.clearTimeout(timer);
            installing.removeEventListener('statechange', onStateChange);
            reject(new Error('Notification service worker could not start.'));
          }
        };
        installing.addEventListener('statechange', onStateChange);
      });
    }
  }
  return registration;
}

export async function checkPushSupport(): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    return await isSupported();
  } catch {
    return false;
  }
}

export async function requestBrowserNotificationPermission(): Promise<{
  granted: boolean;
  token: string | null;
  message: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    const isIOS =
      typeof navigator !== 'undefined' &&
      (/iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    return {
      granted: false,
      token: null,
      message: isIOS
        ? 'On iPhone/iPad (iOS 16.4+), add GypCraft to your Home Screen from Safari to enable push alerts.'
        : 'Notifications are not supported in this browser.',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { granted: false, token: null, message: 'Notification permission was denied.' };
  }

  if (!(await checkPushSupport())) {
    return {
      granted: true,
      token: null,
      message: 'This browser cannot receive background push notifications. Install the app from your browser and try again.',
    };
  }

  try {
    const vapidKey = FIREBASE_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      return {
        granted: true,
        token: null,
        message: 'Notification permission is on. Add the Firebase Web Push VAPID key to the app environment to finish setup.',
      };
    }
    const registration = await getFcmServiceWorker();
    const messaging = getMessaging(pushFirebaseApp);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    return {
      granted: true,
      token: token || null,
      message: token
        ? 'Push notifications are ready on this device.'
        : 'Browser notifications are enabled, but no FCM token was created.',
    };
  } catch (error) {
    return {
      granted: true,
      token: null,
      message: error instanceof Error ? error.message : 'Could not connect background push notifications.',
    };
  }
}

export type OwnerPushEventType = 'registration' | 'sale' | 'correction' | 'restock';

const sentOwnerEvents = new Set<string>();

export async function sendOwnerPushEvent(
  eventType: OwnerPushEventType,
  eventId: string
): Promise<{ sent: boolean; status?: number }> {
  const dedupeKey = `${eventType}:${eventId}`;
  if (!eventId || sentOwnerEvents.has(dedupeKey)) {
    return { sent: false };
  }
  sentOwnerEvents.add(dedupeKey);
  try {
    const user = auth.currentUser;
    if (!user) {
      sentOwnerEvents.delete(dedupeKey);
      return { sent: false };
    }
    const idToken = await user.getIdToken();
    const response = await fetch(PUSH_WORKER_URL + '/owner/notify-admin', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + idToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ eventType, eventId }),
    });
    if (!response.ok) {
      sentOwnerEvents.delete(dedupeKey);
      console.warn('Admin push notification was not delivered:', response.status, (await response.text()).slice(0, 250));
      return { sent: false, status: response.status };
    }
    return { sent: true, status: response.status };
  } catch (error) {
    sentOwnerEvents.delete(dedupeKey);
    console.warn('Admin push request failed; the store action remains saved.', error);
    return { sent: false };
  }
}
