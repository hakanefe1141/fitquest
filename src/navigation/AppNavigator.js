import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet } from 'react-native';

import { useGameStore } from '../store/gameStore';

import OnboardingScreen       from '../screens/OnboardingScreen';
import HomeScreen             from '../screens/HomeScreen';
import CharacterScreen        from '../screens/CharacterScreen';
import QuestsScreen           from '../screens/QuestsScreen';
import BadgesScreen           from '../screens/BadgesScreen';
import AddWorkoutScreen       from '../screens/AddWorkoutScreen';
import WeeklySummaryScreen    from '../screens/WeeklySummaryScreen';
import MusicScreen            from '../screens/MusicScreen';
import BattlePassScreen       from '../screens/BattlePassScreen';
import NotificationsScreen    from '../screens/NotificationsScreen';
import InventoryScreen        from '../screens/InventoryScreen';
import StoryScreen            from '../screens/StoryScreen';
import LeaderboardScreen      from '../screens/LeaderboardScreen';
import AiCoachScreen          from '../screens/AiCoachScreen';
import WorkoutScreen          from '../screens/WorkoutScreen';
import WorkoutTimerScreen     from '../screens/WorkoutTimerScreen';
import ExerciseLibraryScreen  from '../screens/ExerciseLibraryScreen';
import GymProgramScreen       from '../screens/GymProgramScreen';
import HomeWorkoutScreen      from '../screens/HomeWorkoutScreen';
import BodyMeasurementsScreen from '../screens/BodyMeasurementsScreen';
import NutritionScreen        from '../screens/NutritionScreen';
import AppleHealthScreen      from '../screens/AppleHealthScreen';
import AppleWatchScreen       from '../screens/AppleWatchScreen';
import SocialScreen           from '../screens/SocialScreen';
import PremiumScreen          from '../screens/PremiumScreen';
import DiscoverScreen         from '../screens/DiscoverScreen';

const Tab   = createBottomTabNavigator();
const Stack = createStackNavigator();
const C     = { tab: '#0F0F1A', accent: '#6C63FF', border: '#1A1A2E' };

function TabIcon({ name, focused }) {
  return (
    <View style={[styles.tabIcon, focused && styles.tabIconActive]}>
      <Ionicons name={name} size={22} color={focused ? C.accent : '#555'} />
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: '#555',
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ tabBarLabel: 'Ana Sayfa', tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} /> }}
      />
      <Tab.Screen
        name="AiTab"
        component={AiCoachScreen}
        options={{ tabBarLabel: 'AI Koç', tabBarIcon: ({ focused }) => <TabIcon name="bulb" focused={focused} /> }}
      />
      <Tab.Screen
        name="KesfetTab"
        component={DiscoverScreen}
        options={{ tabBarLabel: 'Keşfet', tabBarIcon: ({ focused }) => <TabIcon name="compass" focused={focused} /> }}
      />
      <Tab.Screen
        name="QuestsTab"
        component={QuestsScreen}
        options={{ tabBarLabel: 'Görevler', tabBarIcon: ({ focused }) => <TabIcon name="list" focused={focused} /> }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={CharacterScreen}
        options={{ tabBarLabel: 'Profil', tabBarIcon: ({ focused }) => <TabIcon name="person" focused={focused} /> }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const isOnboarded = useGameStore(s => s.isOnboarded);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Timeout fallback: 1 saniye içinde hydrate olmazsa yine de göster
    const timeout = setTimeout(() => setHydrated(true), 1000);

    try {
      if (useGameStore.persist?.hasHydrated?.()) {
        clearTimeout(timeout);
        setHydrated(true);
        return;
      }
      const unsub = useGameStore.persist?.onFinishHydration?.(() => {
        clearTimeout(timeout);
        setHydrated(true);
      });
      return () => { unsub?.(); clearTimeout(timeout); };
    } catch {
      clearTimeout(timeout);
      setHydrated(true);
    }
  }, []);

  if (!hydrated) return <View style={{ flex: 1, backgroundColor: '#0F0F1A' }} />;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isOnboarded ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs"        component={MainTabs} />
            {/* Modals */}
            <Stack.Screen name="AddWorkout"      component={AddWorkoutScreen}       options={{ presentation: 'modal' }} />
            {/* Antrenman */}
            <Stack.Screen name="WorkoutDetail"   component={WorkoutScreen} />
            <Stack.Screen name="WorkoutTimer"    component={WorkoutTimerScreen} />
            <Stack.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} />
            <Stack.Screen name="GymProgram"      component={GymProgramScreen} />
            <Stack.Screen name="HomeWorkout"     component={HomeWorkoutScreen} />
            {/* Sağlık & Takip */}
            <Stack.Screen name="BodyMeasurements" component={BodyMeasurementsScreen} />
            <Stack.Screen name="Nutrition"        component={NutritionScreen} />
            <Stack.Screen name="WeeklySummary"    component={WeeklySummaryScreen} />
            <Stack.Screen name="AppleHealth"      component={AppleHealthScreen} />
            <Stack.Screen name="AppleWatch"       component={AppleWatchScreen} />
            {/* Oyun */}
            <Stack.Screen name="BattlePass"  component={BattlePassScreen} />
            <Stack.Screen name="Story"       component={StoryScreen} />
            <Stack.Screen name="Inventory"   component={InventoryScreen} />
            <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
            <Stack.Screen name="BadgesTab"   component={BadgesScreen} />
            {/* Sosyal & Premium */}
            <Stack.Screen name="Social"         component={SocialScreen} />
            <Stack.Screen name="Premium"        component={PremiumScreen} />
            <Stack.Screen name="MuzikTab"       component={MusicScreen} />
            <Stack.Screen name="Notifications"  component={NotificationsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: C.tab,
    borderTopWidth: 1,
    borderTopColor: C.border,
    height: 65,
    paddingBottom: 8,
    paddingTop: 6,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  tabLabel: { fontSize: 10, fontWeight: '600' },
  tabIcon: { padding: 2, borderRadius: 8 },
  tabIconActive: { backgroundColor: 'rgba(108,99,255,0.15)', padding: 4 },
});
