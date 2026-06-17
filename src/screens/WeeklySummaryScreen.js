import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

const DAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function ActivityDot({ hasWorkout, hasRecovery, dayLabel }) {
  const bg = hasWorkout ? C.accent : hasRecovery ? C.green : '#2A2A3E';
  return (
    <View style={styles.dotCol}>
      <View style={[styles.dot, { backgroundColor: bg }]}>
        {hasWorkout && <Text style={styles.dotIcon}>💪</Text>}
        {hasRecovery && !hasWorkout && <Text style={styles.dotIcon}>😴</Text>}
      </View>
      <Text style={styles.dotLabel}>{dayLabel}</Text>
    </View>
  );
}

function StatBox({ label, value, unit, color }) {
  return (
    <View style={[styles.statBox, { borderColor: color + '44' }]}>
      <Text style={[styles.statVal, { color }]}>{value}</Text>
      <Text style={styles.statUnit}>{unit}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const WORKOUT_ICONS = { running: '🏃', gym: '🏋️', swimming: '🏊', cycling: '🚴', yoga: '🧘', other: '💪' };
const WORKOUT_NAMES = { running: 'Koşu', gym: 'Gym', swimming: 'Yüzme', cycling: 'Bisiklet', yoga: 'Yoga', other: 'Diğer' };

export default function WeeklySummaryScreen() {
  const { getWeeklySummary, streak } = useGameStore();
  const { weeklyWorkouts, totalDuration, totalXp, byType, dailyActivity, recoveryCount } = getWeeklySummary();

  const activityScore = Math.min(Math.round(((weeklyWorkouts.length + recoveryCount) / 7) * 100), 100);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Haftalık Özet</Text>
          <Text style={styles.headerSub}>Son 7 günün performansı</Text>
        </LinearGradient>

        <View style={styles.content}>
          {/* Activity Grid */}
          <Text style={styles.sectionTitle}>Bu Hafta</Text>
          <View style={styles.card}>
            <View style={styles.dotsRow}>
              {dailyActivity.map((d, i) => (
                <ActivityDot
                  key={i}
                  hasWorkout={d.hasWorkout}
                  hasRecovery={d.hasRecovery}
                  dayLabel={DAY_LABELS[new Date(Date.now() - (6 - i) * 86400000).getDay() === 0 ? 6 : new Date(Date.now() - (6 - i) * 86400000).getDay() - 1]}
                />
              ))}
            </View>
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: C.accent }]} />
                <Text style={styles.legendText}>Antrenman</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: C.green }]} />
                <Text style={styles.legendText}>Dinlenme</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#2A2A3E' }]} />
                <Text style={styles.legendText}>Boş</Text>
              </View>
            </View>
          </View>

          {/* Score */}
          <View style={[styles.card, styles.scoreCard]}>
            <View>
              <Text style={styles.scoreLabel}>Aktivite Skoru</Text>
              <Text style={styles.scoreValue}>{activityScore}%</Text>
              <Text style={styles.scoreSub}>{weeklyWorkouts.length} antrenman · {recoveryCount} dinlenme</Text>
            </View>
            <View style={styles.scoreCircle}>
              <LinearGradient colors={['#6C63FF', '#FF6584']} style={styles.scoreCircleGrad}>
                <Text style={styles.scoreCircleText}>{activityScore}</Text>
              </LinearGradient>
            </View>
          </View>

          {/* Stats */}
          <Text style={styles.sectionTitle}>İstatistikler</Text>
          <View style={styles.statsRow}>
            <StatBox label="Toplam Süre" value={totalDuration} unit="dk" color="#FFD700" />
            <StatBox label="Kazanılan XP" value={totalXp} unit="xp" color={C.accent} />
            <StatBox label="Streak" value={streak.current} unit="gün 🔥" color="#FF6584" />
          </View>

          {/* By Type */}
          {Object.keys(byType).length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Aktivite Dağılımı</Text>
              <View style={styles.card}>
                {Object.entries(byType).map(([type, count]) => (
                  <View key={type} style={styles.typeRow}>
                    <Text style={styles.typeIcon}>{WORKOUT_ICONS[type] || '💪'}</Text>
                    <Text style={styles.typeName}>{WORKOUT_NAMES[type] || type}</Text>
                    <View style={styles.typeBarBg}>
                      <LinearGradient
                        colors={['#6C63FF', '#8B5CF6']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={[styles.typeBarFill, { width: `${(count / weeklyWorkouts.length) * 100}%` }]}
                      />
                    </View>
                    <Text style={styles.typeCount}>{count}x</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {weeklyWorkouts.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📊</Text>
              <Text style={styles.emptyText}>Bu hafta henüz antrenman yok</Text>
              <Text style={styles.emptySubText}>Antrenman ekle ve burada görünsün!</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 20, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  content: { padding: 16 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  dotsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  dotCol: { alignItems: 'center', flex: 1 },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  dotIcon: { fontSize: 16 },
  dotLabel: { color: C.sub, fontSize: 10, fontWeight: '600' },
  legendRow: { flexDirection: 'row', gap: 16, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: C.sub, fontSize: 11 },
  scoreCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scoreLabel: { color: C.sub, fontSize: 12, marginBottom: 4 },
  scoreValue: { color: C.text, fontSize: 32, fontWeight: '900', marginBottom: 4 },
  scoreSub: { color: C.sub, fontSize: 12 },
  scoreCircle: { width: 70, height: 70, borderRadius: 35, overflow: 'hidden' },
  scoreCircleGrad: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scoreCircleText: { color: C.text, fontSize: 22, fontWeight: '900' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1 },
  statVal: { fontSize: 22, fontWeight: '900' },
  statUnit: { color: C.sub, fontSize: 11, marginTop: 2 },
  statLabel: { color: C.sub, fontSize: 10, marginTop: 4, textAlign: 'center' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  typeIcon: { fontSize: 20, width: 28 },
  typeName: { color: C.text, fontSize: 13, fontWeight: '600', width: 72 },
  typeBarBg: { flex: 1, height: 8, backgroundColor: '#2A2A3E', borderRadius: 4, overflow: 'hidden' },
  typeBarFill: { height: '100%', borderRadius: 4 },
  typeCount: { color: C.accent, fontSize: 13, fontWeight: '700', width: 24, textAlign: 'right' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptySubText: { color: C.sub, fontSize: 13 },
});
