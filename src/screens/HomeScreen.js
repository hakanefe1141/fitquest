import React from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, StatusBar, Dimensions, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const C = {
  bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF',
  gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA',
};

function XPBar({ xp, xpToNext }) {
  const pct = Math.min(xp / xpToNext, 1);
  return (
    <View style={styles.xpBarBg}>
      <LinearGradient
        colors={['#6C63FF', '#FF6584']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.xpBarFill, { width: `${pct * 100}%` }]}
      />
    </View>
  );
}

function StatChip({ icon, label, value, color }) {
  return (
    <View style={[styles.statChip, { borderColor: color + '44' }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, { color }]}>{typeof value === 'number' ? value.toFixed(1) : value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function BossCard({ bossData, onPress }) {
  const { boss, progress, workoutsDone, workoutsNeeded } = bossData;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <LinearGradient colors={['#2D1B4E', '#1A1A2E']} style={styles.bossCard}>
        <View style={styles.bossHeader}>
          <Text style={styles.bossEmoji}>{boss.icon}</Text>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.bossTitle}>Haftalık Boss</Text>
            <Text style={styles.bossName}>{boss.name}</Text>
          </View>
          <View style={styles.bossReward}>
            <Text style={styles.bossRewardText}>+{boss.reward} XP</Text>
          </View>
        </View>
        <View style={styles.bossProgressBg}>
          <LinearGradient
            colors={['#FF4444', '#FF6584']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[styles.bossProgressFill, { width: `${progress * 100}%` }]}
          />
        </View>
        <Text style={styles.bossProgressText}>
          {workoutsDone}/{workoutsNeeded} antrenman — {Math.round(progress * 100)}% hasar verildi
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

function WorkoutItem({ workout }) {
  const ICONS = { running: '🏃', gym: '🏋️', swimming: '🏊', cycling: '🚴', yoga: '🧘', other: '💪', calisthenics: '🤸', home: '🏠', boxing: '🥊', hiit: '⚡', basketball: '🏀', football: '⚽' };
  const date = new Date(workout.date);
  const exs = workout.exercises?.filter(e => e.name) || [];
  return (
    <View style={styles.workoutItem}>
      <Text style={styles.workoutIcon}>{ICONS[workout.type] || '💪'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.workoutName}>{workout.name || workout.type}</Text>
        <Text style={styles.workoutMeta}>{workout.duration} dk · {date.toLocaleDateString('tr-TR')}</Text>
        {exs.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 5 }}>
            {exs.slice(0, 4).map((e, i) => (
              <View key={i} style={styles.exChip}>
                <Text style={styles.exChipText}>
                  {e.name}{e.weight ? ` ${e.weight}kg` : ''} {e.sets}×{e.reps}
                </Text>
              </View>
            ))}
            {exs.length > 4 && (
              <View style={styles.exChip}>
                <Text style={styles.exChipText}>+{exs.length - 4} daha</Text>
              </View>
            )}
          </View>
        )}
      </View>
      <View style={styles.workoutXp}>
        <Text style={styles.workoutXpText}>+{workout.xpGained} XP</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const { character, streak, workouts, getBossProgress, savedProgram } = useGameStore();
  const bossData = getBossProgress();

  const avatarEmoji = ['⚔️', '🗡️', '🏹', '🛡️', '👑'][Math.min(Math.floor(character.level / 3), 4)];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Merhaba,</Text>
              <Text style={styles.heroName}>{character.name} {avatarEmoji}</Text>
            </View>
            <View style={styles.streakBadge}>
              <Text style={styles.streakFire}>🔥</Text>
              <Text style={styles.streakNum}>{streak.current}</Text>
            </View>
          </View>

          <View style={styles.levelRow}>
            <Text style={styles.levelText}>Seviye {character.level}</Text>
            <Text style={styles.xpText}>{character.xp} / {character.xpToNext} XP</Text>
          </View>
          <XPBar xp={character.xp} xpToNext={character.xpToNext} />

          <View style={styles.statsRow}>
            <StatChip icon="⚡" label="Hız" value={character.stats.speed} color="#FFD700" />
            <StatChip icon="💪" label="Güç" value={character.stats.strength} color="#FF6584" />
            <StatChip icon="❤️" label="Dayan." value={character.stats.endurance} color="#4CAF50" />
          </View>
        </LinearGradient>

        <View style={styles.content}>
          {/* Boss */}
          <Text style={styles.sectionTitle}>Bu Haftanın Bossu</Text>
          <BossCard bossData={bossData} onPress={() => {}} />

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate('AddWorkout')}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#6C63FF', '#8B5CF6']} style={styles.addBtnGrad}>
                <Ionicons name="add-circle-outline" size={22} color="#FFF" />
                <Text style={styles.addBtnText}>Antrenman Ekle</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Shortcuts */}
          <View style={styles.shortcutsRow}>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('WeeklySummary')}>
              <Text style={styles.shortcutIcon}>📊</Text>
              <Text style={styles.shortcutLabel}>Haftalık Özet</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Story')}>
              <Text style={styles.shortcutIcon}>📖</Text>
              <Text style={styles.shortcutLabel}>Hikaye</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Leaderboard')}>
              <Text style={styles.shortcutIcon}>🏆</Text>
              <Text style={styles.shortcutLabel}>Sıralama</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Inventory')}>
              <Text style={styles.shortcutIcon}>🎒</Text>
              <Text style={styles.shortcutLabel}>Envanter</Text>
            </TouchableOpacity>
          </View>
          {/* AI Koç Banner */}
          <TouchableOpacity onPress={() => navigation.navigate('AiTab')} activeOpacity={0.85}>
            <LinearGradient colors={['#1A0A2E', '#2A1A4E']} style={styles.aiBanner}>
              <Image source={require('../../assets/ai_robot.png')} style={styles.aiBannerEmoji} resizeMode="contain" />
              <View style={{ flex: 1 }}>
                <Text style={styles.aiBannerTitle}>AI Koç</Text>
                <Text style={styles.aiBannerSub}>Bugün ne yapmalısın? Kişisel analiz ve öneri</Text>
              </View>
              <Text style={styles.aiBannerArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Hızlı Erişim — 2. satır */}
          <View style={styles.shortcutsRow}>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('WorkoutTimer')}>
              <Text style={styles.shortcutIcon}>⏱️</Text>
              <Text style={styles.shortcutLabel}>Zamanlayıcı</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Nutrition')}>
              <Text style={styles.shortcutIcon}>🥗</Text>
              <Text style={styles.shortcutLabel}>Kalori</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('BodyMeasurements')}>
              <Text style={styles.shortcutIcon}>📏</Text>
              <Text style={styles.shortcutLabel}>Ölçüm</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('KesfetTab')}>
              <Text style={styles.shortcutIcon}>🔍</Text>
              <Text style={styles.shortcutLabel}>Tümü</Text>
            </TouchableOpacity>
          </View>

          {/* Saved Program */}
          {savedProgram && (
            <>
              <Text style={styles.sectionTitle}>Aktif Program</Text>
              <TouchableOpacity onPress={() => navigation.navigate('GymProgram')} activeOpacity={0.85}>
                <LinearGradient colors={['#1A1A2E', '#252540']} style={styles.savedProgramCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.savedProgramName}>{savedProgram.name}</Text>
                    <Text style={styles.savedProgramMeta}>{savedProgram.schedule?.length || 0} günlük program · {savedProgram.goal}</Text>
                    <Text style={styles.savedProgramDate}>
                      {savedProgram.savedAt ? new Date(savedProgram.savedAt).toLocaleDateString('tr-TR') : ''} tarihinde kaydedildi
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={C.accent} />
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}

          {/* Recent Workouts */}
          {workouts.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Son Antrenmanlar</Text>
              <View style={styles.card}>
                {workouts.slice(0, 5).map((w, i) => (
                  <WorkoutItem key={w.id} workout={w} />
                ))}
              </View>
            </>
          )}

          {workouts.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🏆</Text>
              <Text style={styles.emptyTitle}>Maceraya Başla!</Text>
              <Text style={styles.emptyDesc}>İlk antrenmana ekle ve XP kazanmaya başla</Text>
            </View>
          )}
        </View>
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { padding: 20, paddingTop: 55, paddingBottom: 24 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  greeting: { color: C.sub, fontSize: 14 },
  heroName: { color: C.text, fontSize: 24, fontWeight: '800' },
  streakBadge: { backgroundColor: '#2D1B00', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  streakFire: { fontSize: 18 },
  streakNum: { color: C.gold, fontSize: 18, fontWeight: '800' },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  levelText: { color: C.accent, fontSize: 14, fontWeight: '700' },
  xpText: { color: C.sub, fontSize: 12 },
  xpBarBg: { height: 8, backgroundColor: '#2A2A3E', borderRadius: 4, overflow: 'hidden', marginBottom: 16 },
  xpBarFill: { height: '100%', borderRadius: 4 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  statChip: { flex: 1, backgroundColor: '#0F0F1A', borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 1 },
  statIcon: { fontSize: 16, marginBottom: 2 },
  statValue: { fontSize: 14, fontWeight: '800' },
  statLabel: { color: C.sub, fontSize: 10, marginTop: 2 },
  content: { padding: 16 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  bossCard: { borderRadius: 16, padding: 16, marginBottom: 16 },
  bossHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  bossEmoji: { fontSize: 36 },
  bossTitle: { color: C.sub, fontSize: 11, fontWeight: '600' },
  bossName: { color: C.text, fontSize: 16, fontWeight: '800' },
  bossReward: { backgroundColor: 'rgba(255,215,0,0.15)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  bossRewardText: { color: C.gold, fontSize: 12, fontWeight: '700' },
  bossProgressBg: { height: 10, backgroundColor: '#0F0F1A', borderRadius: 5, overflow: 'hidden', marginBottom: 6 },
  bossProgressFill: { height: '100%', borderRadius: 5 },
  bossProgressText: { color: C.sub, fontSize: 11 },
  quickActions: { marginBottom: 12 },
  addBtn: { borderRadius: 14, overflow: 'hidden' },
  addBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  addBtnText: { color: C.text, fontSize: 16, fontWeight: '700' },
  shortcutsRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  aiBanner: { borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(108,99,255,0.5)' },
  aiBannerEmoji: { width: 52, height: 52 },
  aiBannerTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', marginBottom: 2 },
  aiBannerSub: { color: '#AAA', fontSize: 12 },
  aiBannerArrow: { color: '#6C63FF', fontSize: 20, fontWeight: '700' },
  homeBanner: { borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, borderWidth: 1, borderColor: '#2A5A34' },
  homeBannerEmoji: { fontSize: 36 },
  homeBannerTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', marginBottom: 2 },
  homeBannerSub: { color: '#AAA', fontSize: 12 },
  shortcut: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: 'center', gap: 6 },
  shortcutIcon: { fontSize: 22 },
  shortcutLabel: { color: C.sub, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 4, marginBottom: 16 },
  workoutItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  workoutIcon: { fontSize: 24 },
  workoutName: { color: C.text, fontSize: 14, fontWeight: '600', textTransform: 'capitalize' },
  workoutMeta: { color: C.sub, fontSize: 12 },
  workoutXp: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  workoutXpText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  exChip: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(108,99,255,0.25)' },
  exChipText: { color: C.accent, fontSize: 10, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: 48 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { color: C.text, fontSize: 20, fontWeight: '800', marginBottom: 8 },
  emptyDesc: { color: C.sub, fontSize: 14, textAlign: 'center' },
  savedProgramCard: { borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(108,99,255,0.4)' },
  savedProgramName: { color: C.text, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  savedProgramMeta: { color: C.accent, fontSize: 12, fontWeight: '600', marginBottom: 2 },
  savedProgramDate: { color: C.sub, fontSize: 11 },
});
