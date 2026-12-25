import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { firebaseApp } from './firebase';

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

  const supported = await checkPushSupport();
  if (!supported) {
    return {
      granted: true,
      token: null,
      message: 'In-app and browser alerts are enabled. Firebase Cloud Messaging requires HTTPS push support.',
    };
  }

  try {
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      return {
        granted: true,
        token: null,
        message: 'Browser alerts enabled. Add VITE_FIREBASE_VAPID_KEY for background FCM push delivery.',
      };
    }
    const messaging = getMessaging(firebaseApp);
    const token = await getToken(messaging, { vapidKey });
    return {
      granted: true,
      token: token || null,
      message: token ? 'Push notifications connected via Firebase Cloud Messaging.' : 'Browser notifications enabled.',
    };
  } catch {
    return {
      granted: true,
      token: null,
      message: 'In-app alerts enabled. Background push requires a configured VAPID key.',
    };
  }
}
