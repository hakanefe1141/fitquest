import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Show notification immediately when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function requestNotificationPermission() {
  if (!Device.isDevice) return false;

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('fitquest', {
      name: 'FitQuest Bildirimleri',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default',
    });
  }
  return true;
}

// Cancel all scheduled notifications with a given identifier prefix
export async function cancelNotifications(prefix) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const toCancel = all.filter(n => n.identifier.startsWith(prefix));
  await Promise.all(toCancel.map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

// Schedule a repeating daily workout reminder
export async function scheduleWorkoutReminder({ hour, minute, days }) {
  await cancelNotifications('workout-reminder');

  const MESSAGES = [
    { title: '💪 Antrenman Zamanı!', body: 'Bugünkü hedefine ulaşmak için hareket et. Sen yapabilirsin!' },
    { title: '🔥 Streak Devam Ediyor!', body: 'Serisini kırmamak için bugün de antrenmana başla.' },
    { title: '⚡ FitQuest Seni Bekliyor', body: 'Karakterin güçlenmek için sabırsızlanıyor. Haydi!' },
    { title: '🏆 Bugün Kazanmak Zamanı', body: 'Küçük bir adım bile fark yaratır. Başla!' },
    { title: '🎯 Günlük Görev Seni Bekliyor', body: 'Antrenmanını tamamla, XP kazan ve seviye atla!' },
  ];

  // Schedule one per selected day (0=Sun … 6=Sat)
  const scheduled = [];
  for (const weekday of days) {
    const msg = MESSAGES[weekday % MESSAGES.length];
    const id = await Notifications.scheduleNotificationAsync({
      identifier: `workout-reminder-day${weekday}`,
      content: {
        title: msg.title,
        body: msg.body,
        sound: 'default',
        data: { screen: 'AddWorkout' },
      },
      trigger: {
        type: 'weekly',
        weekday: weekday === 0 ? 1 : weekday + 1, // expo uses 1=Sun … 7=Sat
        hour,
        minute,
        repeats: true,
      },
    });
    scheduled.push(id);
  }
  return scheduled;
}

// Schedule rest-day motivation
export async function scheduleRestReminder({ hour, minute, days }) {
  await cancelNotifications('rest-reminder');
  for (const weekday of days) {
    await Notifications.scheduleNotificationAsync({
      identifier: `rest-reminder-day${weekday}`,
      content: {
        title: '😴 Dinlenme Günü',
        body: 'Bugün dinlen, kasların büyüsün. Beslenmeye ve uykuya dikkat et!',
        sound: 'default',
        data: { screen: 'MainTabs' },
      },
      trigger: {
        type: 'weekly',
        weekday: weekday === 0 ? 1 : weekday + 1,
        hour,
        minute,
        repeats: true,
      },
    });
  }
}

// Send an instant local notification (e.g. after saving workout)
export async function sendInstantNotification({ title, body, data = {} }) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default', data },
    trigger: null, // fire immediately
  });
}

// Schedule streak warning — fires at 20:00 if no workout logged today
export async function scheduleStreakWarning(hour = 20, minute = 0) {
  await cancelNotifications('streak-warning');
  await Notifications.scheduleNotificationAsync({
    identifier: 'streak-warning',
    content: {
      title: '⚠️ Streak Tehlikede!',
      body: 'Bugün henüz antrenman yapmadın. Streakini kırmadan bir egzersiz ekle!',
      sound: 'default',
      data: { screen: 'AddWorkout' },
    },
    trigger: {
      type: 'daily',
      hour,
      minute,
      repeats: true,
    },
  });
}

// Schedule hydration reminders every N hours between start-end
export async function scheduleHydrationReminders(startHour = 8, endHour = 22, intervalHours = 3) {
  await cancelNotifications('hydration');
  const WATER_MSGS = [
    '💧 Su İçme Zamanı! Günde 2-3 litre hedefle.',
    '💧 Hidrasyon Hatırlatması! Bir bardak su iç.',
    '💧 Kasların için su iç! Performansını koruyorsun.',
    '💧 Su İç! Vücudun %60 su, onu beslemeyi unutma.',
  ];
  let idx = 0;
  for (let h = startHour; h <= endHour; h += intervalHours) {
    const msg = WATER_MSGS[idx % WATER_MSGS.length];
    await Notifications.scheduleNotificationAsync({
      identifier: `hydration-${h}`,
      content: { title: msg.split('!')[0] + '!', body: msg.split('!')[1]?.trim() || 'Sağlıklı kal!', sound: 'default' },
      trigger: { type: 'daily', hour: h, minute: 0, repeats: true },
    });
    idx++;
  }
}

// Schedule weekly progress summary — Sunday 19:00
export async function scheduleWeeklySummary() {
  await cancelNotifications('weekly-summary');
  await Notifications.scheduleNotificationAsync({
    identifier: 'weekly-summary',
    content: {
      title: '📊 Haftalık Rapor Hazır!',
      body: 'Bu haftaki antrenman özetini görüntüle ve gelecek haftayı planla.',
      sound: 'default',
      data: { screen: 'WeeklySummary' },
    },
    trigger: {
      type: 'weekly',
      weekday: 1, // Sunday in expo = 1
      hour: 19,
      minute: 0,
      repeats: true,
    },
  });
}

export async function getAllScheduled() {
  return Notifications.getAllScheduledNotificationsAsync();
}

export async function cancelAll() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
