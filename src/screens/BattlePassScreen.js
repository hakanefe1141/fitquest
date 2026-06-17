import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

function TierRow({ tier, seasonXp, isUnlocked, isClaimed }) {
  const progress = Math.min(seasonXp / tier.xpRequired, 1);
  const canClaim = isUnlocked && !isClaimed;

  return (
    <View style={[styles.tierRow, isUnlocked && styles.tierRowUnlocked]}>
      <View style={[styles.tierBadge, isUnlocked && styles.tierBadgeUnlocked]}>
        <Text style={[styles.tierNum, isUnlocked && { color: C.gold }]}>{tier.level}</Text>
      </View>

      <View style={styles.tierContent}>
        <Text style={[styles.tierReward, !isUnlocked && { color: '#555' }]}>{tier.reward}</Text>
        <View style={styles.tierProgressBg}>
          <LinearGradient
            colors={isUnlocked ? ['#FFD700', '#FFA500'] : ['#6C63FF', '#8B5CF6']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[styles.tierProgressFill, { width: `${progress * 100}%` }]}
          />
        </View>
        <Text style={styles.tierXpText}>{Math.min(seasonXp, tier.xpRequired).toLocaleString('tr-TR')} / {tier.xpRequired.toLocaleString('tr-TR')} XP</Text>
      </View>

      {canClaim ? (
        <View style={styles.claimBtn}>
          <Text style={styles.claimBtnText}>Al!</Text>
        </View>
      ) : isClaimed ? (
        <View style={styles.claimedBadge}>
          <Text style={styles.claimedText}>✅</Text>
        </View>
      ) : (
        <View style={styles.lockedBadge}>
          <Text style={styles.lockedText}>🔒</Text>
        </View>
      )}
    </View>
  );
}

export default function BattlePassScreen() {
  const { season } = useGameStore();
  const { current, seasonXp, unlockedTiers, claimedRewards } = season;

  const endDate = new Date(current.endDate);
  const today = new Date();
  const daysLeft = Math.max(0, Math.ceil((endDate - today) / 86400000));

  const overallProgress = Math.min(seasonXp / current.tiers[current.tiers.length - 1].xpRequired, 1);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#2D1B00', '#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.seasonIcon}>{current.icon}</Text>
          <Text style={styles.seasonName}>{current.name}</Text>
          <Text style={styles.daysLeft}>{daysLeft} gün kaldı</Text>

          <View style={styles.overallRow}>
            <Text style={styles.overallXp}>{seasonXp.toLocaleString('tr-TR')} Sezon XP</Text>
            <Text style={styles.unlockedCount}>{unlockedTiers.length}/{current.tiers.length} tier açıldı</Text>
          </View>
          <View style={styles.overallProgressBg}>
            <LinearGradient
              colors={['#FFD700', '#FF6B35']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[styles.overallProgressFill, { width: `${overallProgress * 100}%` }]}
            />
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Battle Pass Ödülleri</Text>
          <Text style={styles.sectionSub}>Antrenman yaptıkça Sezon XP kazan ve ödülleri aç</Text>

          <View style={styles.card}>
            {current.tiers.map(tier => (
              <TierRow
                key={tier.level}
                tier={tier}
                seasonXp={seasonXp}
                isUnlocked={unlockedTiers.includes(tier.level)}
                isClaimed={claimedRewards.includes(tier.level)}
              />
            ))}
          </View>

          {/* How to earn */}
          <Text style={styles.sectionTitle}>Nasıl XP Kazanırsın?</Text>
          <View style={styles.card}>
            {[
              { icon: '🏃', label: 'Koşu antrenmanı (30dk)', xp: '+450 XP' },
              { icon: '🏋️', label: 'Gym antrenmanı (60dk)', xp: '+1200 XP' },
              { icon: '😴', label: 'Dinlenme günü', xp: 'Streak korunur' },
              { icon: '🏅', label: 'Rozet kazanmak', xp: '+50-1000 XP' },
              { icon: '🎯', label: 'Görev tamamlamak', xp: '+50-500 XP' },
            ].map((item, i) => (
              <View key={i} style={styles.earnRow}>
                <Text style={styles.earnIcon}>{item.icon}</Text>
                <Text style={styles.earnLabel}>{item.label}</Text>
                <Text style={styles.earnXp}>{item.xp}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 24, paddingHorizontal: 16, alignItems: 'center' },
  seasonIcon: { fontSize: 56, marginBottom: 8 },
  seasonName: { color: C.text, fontSize: 24, fontWeight: '900', marginBottom: 4 },
  daysLeft: { color: C.gold, fontSize: 13, fontWeight: '600', marginBottom: 16 },
  overallRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 8 },
  overallXp: { color: C.text, fontSize: 13, fontWeight: '700' },
  unlockedCount: { color: C.sub, fontSize: 13 },
  overallProgressBg: { width: '100%', height: 10, backgroundColor: '#2A2A3E', borderRadius: 5, overflow: 'hidden' },
  overallProgressFill: { height: '100%', borderRadius: 5 },
  content: { padding: 16 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 4, marginTop: 8 },
  sectionSub: { color: C.sub, fontSize: 12, marginBottom: 12 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  tierRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2A2A3E' },
  tierRowUnlocked: { opacity: 1 },
  tierBadge: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },
  tierBadgeUnlocked: { backgroundColor: 'rgba(255,215,0,0.2)', borderWidth: 1.5, borderColor: C.gold },
  tierNum: { color: C.sub, fontSize: 14, fontWeight: '800' },
  tierContent: { flex: 1 },
  tierReward: { color: C.text, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  tierProgressBg: { height: 5, backgroundColor: '#2A2A3E', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  tierProgressFill: { height: '100%', borderRadius: 3 },
  tierXpText: { color: C.sub, fontSize: 10 },
  claimBtn: { backgroundColor: C.gold, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  claimBtnText: { color: '#000', fontSize: 12, fontWeight: '800' },
  claimedBadge: { paddingHorizontal: 8 },
  claimedText: { fontSize: 18 },
  lockedBadge: { paddingHorizontal: 8 },
  lockedText: { fontSize: 18, opacity: 0.4 },
  earnRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#2A2A3E' },
  earnIcon: { fontSize: 20, width: 28 },
  earnLabel: { flex: 1, color: C.text, fontSize: 13 },
  earnXp: { color: C.accent, fontSize: 12, fontWeight: '700' },
});
