import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

const RANK_COLORS = { 1: '#FFD700', 2: '#C0C0C0', 3: '#CD7F32' };
const RANK_ICONS = { 1: '🥇', 2: '🥈', 3: '🥉' };

function PlayerRow({ player, userRank }) {
  const isUser = player.isUser;
  const rankColor = RANK_COLORS[player.rank] || C.sub;
  return (
    <View style={[styles.playerRow, isUser && styles.playerRowUser]}>
      <Text style={[styles.rankNum, { color: rankColor }]}>
        {RANK_ICONS[player.rank] || player.rank}
      </Text>
      <View style={[styles.avatarCircle, isUser && styles.avatarCircleUser]}>
        <Text style={styles.avatarEmoji}>{player.avatar}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.playerName, isUser && { color: C.accent }]}>
          {player.name} {isUser && '(Sen)'}
        </Text>
        <Text style={styles.playerLevel}>Seviye {player.level}</Text>
      </View>
      <View style={styles.xpBadge}>
        <Text style={[styles.xpText, { color: isUser ? C.accent : C.gold }]}>
          {player.totalXp.toLocaleString('tr-TR')} XP
        </Text>
      </View>
    </View>
  );
}

export default function LeaderboardScreen() {
  const { getLeaderboard, character } = useGameStore();
  const board = getLeaderboard();
  const userEntry = board.find(p => p.isUser);
  const top3 = board.slice(0, 3);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Sıralama</Text>
          <Text style={styles.headerSub}>En güçlü kahramanlar</Text>
        </LinearGradient>

        {/* Podium */}
        <View style={styles.podium}>
          {top3[1] && (
            <View style={[styles.podiumSlot, { marginTop: 30 }]}>
              <Text style={styles.podiumAvatar}>{top3[1].avatar}</Text>
              <View style={[styles.podiumBlock, { height: 70, backgroundColor: '#C0C0C0' }]}>
                <Text style={styles.podiumRank}>2</Text>
              </View>
              <Text style={styles.podiumName} numberOfLines={1}>{top3[1].name}</Text>
            </View>
          )}
          {top3[0] && (
            <View style={styles.podiumSlot}>
              <Text style={[styles.podiumAvatar, { fontSize: 36 }]}>{top3[0].avatar}</Text>
              <LinearGradient colors={['#FFD700', '#FFA500']} style={[styles.podiumBlock, { height: 100 }]}>
                <Text style={styles.podiumRank}>1</Text>
              </LinearGradient>
              <Text style={[styles.podiumName, { color: C.gold }]} numberOfLines={1}>{top3[0].name}</Text>
            </View>
          )}
          {top3[2] && (
            <View style={[styles.podiumSlot, { marginTop: 50 }]}>
              <Text style={styles.podiumAvatar}>{top3[2].avatar}</Text>
              <View style={[styles.podiumBlock, { height: 50, backgroundColor: '#CD7F32' }]}>
                <Text style={styles.podiumRank}>3</Text>
              </View>
              <Text style={styles.podiumName} numberOfLines={1}>{top3[2].name}</Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {userEntry && (
            <View style={styles.myRankCard}>
              <Text style={styles.myRankLabel}>Sıralaman</Text>
              <Text style={styles.myRankNum}>#{userEntry.rank}</Text>
              <Text style={styles.myRankXp}>{userEntry.totalXp.toLocaleString('tr-TR')} XP</Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Tüm Sıralama</Text>
          <View style={styles.card}>
            {board.map(player => (
              <PlayerRow key={player.id} player={player} />
            ))}
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoText}>
              💡 Antrenman yap, görev tamamla ve rozet kazan — XP'ni artır ve sıralamada yüksel!
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 16, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  podium: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', paddingHorizontal: 24, paddingBottom: 8, gap: 8 },
  podiumSlot: { alignItems: 'center', flex: 1 },
  podiumAvatar: { fontSize: 28, marginBottom: 6 },
  podiumBlock: { width: '100%', borderTopLeftRadius: 8, borderTopRightRadius: 8, alignItems: 'center', justifyContent: 'center' },
  podiumRank: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  podiumName: { color: C.sub, fontSize: 11, fontWeight: '600', marginTop: 6, textAlign: 'center' },
  content: { padding: 16 },
  myRankCard: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 16, borderWidth: 1.5, borderColor: 'rgba(108,99,255,0.4)' },
  myRankLabel: { flex: 1, color: C.sub, fontSize: 14 },
  myRankNum: { color: C.accent, fontSize: 28, fontWeight: '900', marginRight: 12 },
  myRankXp: { color: C.text, fontSize: 14, fontWeight: '700' },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  card: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  playerRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: '#2A2A3E' },
  playerRowUser: { backgroundColor: 'rgba(108,99,255,0.1)' },
  rankNum: { fontSize: 16, fontWeight: '900', width: 28, textAlign: 'center' },
  avatarCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },
  avatarCircleUser: { backgroundColor: 'rgba(108,99,255,0.3)', borderWidth: 1.5, borderColor: C.accent },
  avatarEmoji: { fontSize: 20 },
  playerName: { color: C.text, fontSize: 14, fontWeight: '700' },
  playerLevel: { color: C.sub, fontSize: 11, marginTop: 2 },
  xpBadge: {},
  xpText: { fontSize: 13, fontWeight: '700' },
  infoCard: { backgroundColor: C.card, borderRadius: 14, padding: 14 },
  infoText: { color: C.sub, fontSize: 13, lineHeight: 20 },
});
