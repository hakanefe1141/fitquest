import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

function BadgeCard({ badge, earned }) {
  return (
    <View style={[styles.badgeCard, !earned && styles.badgeCardLocked]}>
      <View style={[styles.badgeIconWrap, earned && styles.badgeIconWrapEarned]}>
        <Text style={[styles.badgeIcon, !earned && { opacity: 0.3 }]}>{badge.icon}</Text>
      </View>
      <Text style={[styles.badgeName, !earned && { color: '#444' }]}>{badge.name}</Text>
      <Text style={[styles.badgeDesc, !earned && { color: '#333' }]}>{badge.desc}</Text>
      {earned ? (
        <View style={styles.badgeXpBadge}>
          <Text style={styles.badgeXpText}>+{badge.xp} XP</Text>
        </View>
      ) : (
        <View style={styles.badgeLockBadge}>
          <Text style={styles.badgeLockText}>🔒</Text>
        </View>
      )}
    </View>
  );
}

export default function BadgesScreen() {
  const { badges, getAllBadges } = useGameStore();

  const allBadges = getAllBadges();
  const earnedIds = new Set(badges.map(b => b.id));
  const earnedCount = earnedIds.size;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Rozetlerim</Text>
          <Text style={styles.headerSub}>{earnedCount} / {allBadges.length} rozet kazanıldı</Text>
          <View style={styles.progressBg}>
            <LinearGradient
              colors={['#FFD700', '#FFA500']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${(earnedCount / allBadges.length) * 100}%` }]}
            />
          </View>
        </LinearGradient>

        <View style={styles.content}>
          {earnedCount > 0 && (
            <>
              <Text style={styles.sectionTitle}>Kazanılan Rozetler 🏅</Text>
              <View style={styles.grid}>
                {allBadges.filter(b => earnedIds.has(b.id)).map(b => (
                  <BadgeCard key={b.id} badge={b} earned />
                ))}
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>Kilitli Rozetler 🔒</Text>
          <View style={styles.grid}>
            {allBadges.filter(b => !earnedIds.has(b.id)).map(b => (
              <BadgeCard key={b.id} badge={b} earned={false} />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const CARD_WIDTH = (width - 48) / 2;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 24, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13, marginBottom: 12 },
  progressBg: { height: 8, backgroundColor: '#2A2A3E', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  content: { padding: 16 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 12, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  badgeCard: { width: CARD_WIDTH, backgroundColor: C.card, borderRadius: 16, padding: 16, alignItems: 'center' },
  badgeCardLocked: { opacity: 0.6 },
  badgeIconWrap: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  badgeIconWrapEarned: { backgroundColor: 'rgba(255,215,0,0.15)', borderWidth: 2, borderColor: 'rgba(255,215,0,0.4)' },
  badgeIcon: { fontSize: 30 },
  badgeName: { color: C.text, fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  badgeDesc: { color: C.sub, fontSize: 11, textAlign: 'center', marginBottom: 8, lineHeight: 16 },
  badgeXpBadge: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeXpText: { color: C.accent, fontSize: 11, fontWeight: '700' },
  badgeLockBadge: { paddingVertical: 4 },
  badgeLockText: { fontSize: 14 },
});
