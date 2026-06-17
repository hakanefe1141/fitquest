import 'react-native-gesture-handler';
import React, { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import AppNavigator from './src/navigation/AppNavigator';
import { requestNotificationPermission, scheduleWorkoutReminder, scheduleStreakWarning, scheduleWeeklySummary } from './src/utils/notifications';
import { useGameStore } from './src/store/gameStore';

function NotificationBootstrap() {
  const notifRef = useRef(null);
  const { notifications } = useGameStore();

  useEffect(() => {
    async function init() {
      const granted = await requestNotificationPermission();
      if (!granted || !notifications.enabled) return;

      // Re-schedule on each cold start so triggers stay fresh
      if (notifications.workoutDays?.length > 0) {
        await scheduleWorkoutReminder({
          hour: notifications.reminderHour,
          minute: notifications.reminderMinute,
          days: notifications.workoutDays,
        });
      }
      if (notifications.streakWarning) {
        await scheduleStreakWarning(notifications.streakWarningHour || 20, 0);
      }
      if (notifications.weeklySummary) {
        await scheduleWeeklySummary();
      }
    }
    init();

    // Listen for taps on notifications (deep link to screen)
    notifRef.current = Notifications.addNotificationResponseReceivedListener(response => {
      const screen = response.notification.request.content.data?.screen;
      // Navigation handled via ref if needed — currently just logs
      console.log('[FitQuest] Notification tapped → screen:', screen);
    });

    return () => {
      if (notifRef.current) notifRef.current.remove();
    };
  }, []);

  return null;
}

export default function App() {
  return (
    <>
      <NotificationBootstrap />
      <AppNavigator />
    </>
  );
}
