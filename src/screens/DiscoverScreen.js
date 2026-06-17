import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

const CATEGORIES = [
  {
    title: '🏋️ Antrenman',
    color: '#6C63FF',
    items: [
      { icon: '⏱️', label: 'Zamanlayıcı & Set Takibi', sub: 'Kronometre, set sayacı, dinlenme', screen: 'WorkoutTimer' },
      { icon: '📋', label: 'Gym Programı', sub: 'AI destekli haftalık program oluştur', screen: 'GymProgram' },
      { icon: '🏠', label: 'Evde & Kalisteník', sub: '25+ ekipmansız egzersiz', screen: 'HomeWorkout' },
      { icon: '📚', label: 'Egzersiz Kütüphanesi', sub: 'Tüm hareketleri keşfet', screen: 'ExerciseLibrary' },
    ],
  },
  {
    title: '📊 Sağlık & Takip',
    color: '#4CAF50',
    items: [
      { icon: '🥗', label: 'Kalori & Makro Takibi', sub: 'Günlük beslenme ve besin değerleri', screen: 'Nutrition' },
      { icon: '📏', label: 'Vücut Ölçümleri', sub: 'Kilo, yağ oranı, çevre ölçümleri', screen: 'BodyMeasurements' },
      { icon: '📊', label: 'Haftalık Özet', sub: 'Aktivite raporu ve ilerleme', screen: 'WeeklySummary' },
      { icon: '🍎', label: 'Apple Health', sub: 'Adım, nabız, uyku senkronu', screen: 'AppleHealth' },
      { icon: '⌚', label: 'Apple Watch', sub: 'Gerçek zamanlı Watch verileri', screen: 'AppleWatch' },
    ],
  },
  {
    title: '🎮 Oyun & Ödüller',
    color: '#FF9800',
    items: [
      { icon: '🎯', label: 'Görevler', sub: 'Günlük ve haftalık AI görevleri', screen: 'QuestsTab', isTab: true },
      { icon: '🏅', label: 'Rozetler', sub: 'Kazandığın başarımlar', screen: 'BadgesTab', isTab: true },
      { icon: '☀️', label: 'Battle Pass', sub: 'Sezon ödülleri ve XP yolculuğu', screen: 'BattlePass' },
      { icon: '📖', label: 'Hikaye Modu', sub: 'FitQuest dünyasının hikayesi', screen: 'Story' },
      { icon: '🎒', label: 'Envanter', sub: 'Kazandığın teçhizat ve itemlar', screen: 'Inventory' },
      { icon: '🏆', label: 'Sıralama', sub: 'Diğer oyuncularla yarış', screen: 'Leaderboard' },
    ],
  },
  {
    title: '👥 Sosyal & Premium',
    color: '#FF6584',
    items: [
      { icon: '👥', label: 'Sosyal & Meydan Okuma', sub: 'Arkadaş ekle, meydan oku, paylaş', screen: 'Social' },
      { icon: '🎵', label: 'Müzik', sub: 'Spotify ve Apple Music kontrolü', screen: 'MuzikTab', isTab: true },
      { icon: '🔔', label: 'Bildirimler', sub: 'Hatırlatıcı ve uyarı ayarları', screen: 'Notifications' },
      { icon: '👑', label: 'FitQuest Premium', sub: 'Sınırsız AI, gelişmiş analitik', screen: 'Premium', gold: true },
    ],
  },
];

function CategorySection({ cat, navigation }) {
  return (
    <View style={s.catSection}>
      <View style={[s.catHeader, { borderLeftColor: cat.color }]}>
        <Text style={s.catTitle}>{cat.title}</Text>
      </View>
      <View style={s.catGrid}>
        {cat.items.map((item, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => {
              if (item.isTab) {
                navigation.navigate(item.screen);
              } else {
                navigation.navigate(item.screen);
              }
            }}
            activeOpacity={0.8}
            style={s.itemCard}
          >
            {item.gold
              ? (
                <LinearGradient colors={['#2A1A00', '#1A1200']} style={[s.itemCardInner, { borderColor: '#B8860B55' }]}>
                  <Text style={s.itemIcon}>{item.icon}</Text>
                  <Text style={[s.itemLabel, { color: C.gold }]}>{item.label}</Text>
                  <Text style={s.itemSub}>{item.sub}</Text>
                </LinearGradient>
              )
              : (
                <View style={[s.itemCardInner, { borderColor: cat.color + '22' }]}>
                  <Text style={s.itemIcon}>{item.icon}</Text>
                  <Text style={s.itemLabel}>{item.label}</Text>
                  <Text style={s.itemSub}>{item.sub}</Text>
                </View>
              )
            }
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function DiscoverScreen() {
  const navigation = useNavigation();
  const { workouts, streak, premium } = useGameStore();

  return (
    <View style={s.container}>
      <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={s.header}>
        <Text style={s.headerTitle}>Keşfet</Text>
        <Text style={s.headerSub}>Tüm özellikler bir arada</Text>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* Hızlı istatistik */}
        <View style={s.statsRow}>
          <View style={s.statCard}>
            <Text style={s.statVal}>{workouts.length}</Text>
            <Text style={s.statLabel}>Antrenman</Text>
          </View>
          <View style={s.statCard}>
            <Text style={[s.statVal, { color: '#FF9800' }]}>{streak.current} 🔥</Text>
            <Text style={s.statLabel}>Streak</Text>
          </View>
          <View style={s.statCard}>
            <Text style={[s.statVal, { color: premium.isActive ? C.gold : C.sub }]}>
              {premium.isActive ? '👑' : '—'}
            </Text>
            <Text style={s.statLabel}>Premium</Text>
          </View>
        </View>

        {CATEGORIES.map((cat, i) => (
          <CategorySection key={i} cat={cat} navigation={navigation} />
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16 },
  headerTitle: { color: C.text, fontSize: 28, fontWeight: '900' },
  headerSub: { color: C.sub, fontSize: 13, marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: 'center' },
  statVal: { color: C.accent, fontSize: 22, fontWeight: '900', marginBottom: 3 },
  statLabel: { color: C.sub, fontSize: 11 },

  catSection: { marginBottom: 20 },
  catHeader: { borderLeftWidth: 3, paddingLeft: 10, marginBottom: 12 },
  catTitle: { color: C.text, fontSize: 16, fontWeight: '800' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  itemCard: { width: '47%' },
  itemCardInner: { backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1, minHeight: 90 },
  itemIcon: { fontSize: 24, marginBottom: 6 },
  itemLabel: { color: C.text, fontSize: 13, fontWeight: '800', marginBottom: 3 },
  itemSub: { color: C.sub, fontSize: 10, lineHeight: 14 },
});
