import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', red: '#FF2D55', green: '#4CAF50', text: '#FFF', sub: '#AAA', gold: '#FFD700' };

// Watch connectivity lazy loader
function getWatchConnectivity() {
  try {
    const mod = require('react-native-watch-connectivity');
    return mod?.default || mod;
  } catch {
    return null;
  }
}

const SYNC_ITEMS = [
  { icon: '❤️', label: 'Anlık Nabız',        color: '#FF2D55', key: 'heartRate', unit: 'bpm' },
  { icon: '🔥', label: 'Günlük Kalori',       color: '#FF9800', key: 'calories', unit: 'kal' },
  { icon: '👟', label: 'Adım Sayısı',         color: '#4CAF50', key: 'steps',    unit: 'adım' },
  { icon: '⏱️', label: 'Aktif Süre',          color: '#2196F3', key: 'activeMin', unit: 'dk' },
  { icon: '😴', label: 'Uyku',                color: '#9C27B0', key: 'sleep',    unit: 'saat' },
  { icon: '🩸', label: 'Oksijen Satürasyonu', color: '#00BCD4', key: 'spo2',     unit: '%' },
];

const WATCH_FEATURES = [
  { icon: '🏋️', title: 'Antrenman Başlat/Durdur', desc: 'Watch\'tan antrenman başlat, FitQuest\'e otomatik kaydet' },
  { icon: '❤️', title: 'Gerçek Zamanlı Nabız', desc: 'Antrenman sırasında nabzın anlık izlenir' },
  { icon: '🔔', title: 'Watch Bildirimleri', desc: 'Streak uyarısı ve antrenman hatırlatıcısı Watch\'a gelir' },
  { icon: '💊', title: 'Kalori Takibi', desc: 'Günlük aktif ve toplam kalori Watch\'ta görünür' },
  { icon: '🏆', title: 'XP & Seviye Gösterge', desc: 'Watch yüzünde FitQuest XP ve seviye göster' },
  { icon: '💧', title: 'Su İçme Hatırlatıcısı', desc: 'Watch\'tan su içme alarmı alırsın' },
];

export default function AppleWatchScreen() {
  const navigation = useNavigation();
  const { workouts, character, streak } = useGameStore();

  const [paired, setPaired] = useState(false);
  const [reachable, setReachable] = useState(false);
  const [watchData, setWatchData] = useState({});
  const [connecting, setConnecting] = useState(false);
  const subRef = useRef([]);

  const wc = getWatchConnectivity();
  const canUse = Platform.OS === 'ios' && wc !== null;

  useEffect(() => {
    if (!canUse || !wc) return;
    try {
      // Check paired & reachable
      wc.getPairedDeviceIsPaired((err, p) => { if (!err) setPaired(!!p); });
      wc.getReachability((err, r) => { if (!err) setReachable(!!r); });

      // Subscribe to incoming messages from Watch
      const msgSub = wc.watchEvents.on('message', (msg) => {
        if (msg.heartRate) setWatchData(d => ({ ...d, heartRate: msg.heartRate }));
        if (msg.steps)     setWatchData(d => ({ ...d, steps: msg.steps }));
        if (msg.calories)  setWatchData(d => ({ ...d, calories: msg.calories }));
        if (msg.activeMin) setWatchData(d => ({ ...d, activeMin: msg.activeMin }));
        if (msg.sleep)     setWatchData(d => ({ ...d, sleep: msg.sleep }));
        if (msg.spo2)      setWatchData(d => ({ ...d, spo2: msg.spo2 }));
      });

      // Reachability changes
      const reachSub = wc.watchEvents.on('reachability', (r) => setReachable(r));

      subRef.current = [msgSub, reachSub];
    } catch {}

    return () => {
      subRef.current.forEach(s => { try { s?.remove?.(); } catch {} });
    };
  }, [canUse]);

  function sendToWatch() {
    if (!wc || !reachable) {
      Alert.alert('Watch Erişilemiyor', 'Apple Watch bağlı ve erişilebilir değil.');
      return;
    }
    setConnecting(true);
    try {
      wc.sendMessage(
        {
          type: 'fitquest_sync',
          level: character.level,
          xp: character.xp,
          streak: streak.current,
          totalWorkouts: workouts.length,
          latestWorkout: workouts[0] || null,
        },
        (reply) => {
          setConnecting(false);
          Alert.alert('Senkronize Edildi ✅', 'FitQuest verileri Apple Watch\'a gönderildi.');
        },
        (err) => {
          setConnecting(false);
          Alert.alert('Hata', 'Watch\'a mesaj gönderilemedi: ' + err?.message);
        },
      );
    } catch (e) {
      setConnecting(false);
      Alert.alert('Hata', e.message);
    }
  }

  const statusColor = !canUse ? C.sub : paired && reachable ? C.green : paired ? C.gold : C.red;
  const statusText = !canUse
    ? 'Apple Watch desteği yüklenmedi'
    : paired && reachable
    ? 'Bağlı ve Erişilebilir'
    : paired
    ? 'Eşleşti — Watch menzil dışı'
    : 'Watch eşleşmedi';

  return (
    <View style={s.container}>
      <LinearGradient colors={['#0A0A1E', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={s.headerTitle}>⌚ Apple Watch</Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* Durum Kartı */}
        <View style={[s.statusCard, { borderColor: statusColor + '44' }]}>
          <View style={s.statusRow}>
            <View style={[s.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[s.statusText, { color: statusColor }]}>{statusText}</Text>
          </View>
          {!canUse && (
            <Text style={s.statusHint}>
              Apple Watch için "npx expo run:ios" ile native build gerekli. Expo Go'da çalışmaz.
            </Text>
          )}
          {canUse && paired && reachable && (
            <TouchableOpacity onPress={sendToWatch} disabled={connecting} activeOpacity={0.85} style={{ marginTop: 12 }}>
              <LinearGradient colors={[C.accent, '#8B5CF6']} style={s.syncBtn}>
                <Ionicons name="sync" size={18} color="#FFF" />
                <Text style={s.syncBtnText}>{connecting ? 'Gönderiliyor...' : 'Watch\'a Senkronize Et'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        {/* Canlı Veriler */}
        {canUse && paired && (
          <>
            <Text style={s.sectionTitle}>Canlı Watch Verileri</Text>
            <View style={s.metricsGrid}>
              {SYNC_ITEMS.map(item => (
                <View key={item.key} style={[s.metricCard, { borderColor: item.color + '33' }]}>
                  <Text style={s.metricIcon}>{item.icon}</Text>
                  <Text style={s.metricLabel}>{item.label}</Text>
                  {watchData[item.key] !== undefined ? (
                    <Text style={[s.metricVal, { color: item.color }]}>
                      {watchData[item.key]}<Text style={s.metricUnit}> {item.unit}</Text>
                    </Text>
                  ) : (
                    <Text style={s.metricEmpty}>—</Text>
                  )}
                </View>
              ))}
            </View>
          </>
        )}

        {/* FitQuest Watch Özeti */}
        <Text style={s.sectionTitle}>Watch'ta Göründüğünde</Text>
        <View style={s.watchFaceCard}>
          <LinearGradient colors={['#1A1A3E', '#0F0F2A']} style={s.watchFace}>
            <Text style={s.watchFaceTime}>10:09</Text>
            <View style={s.watchFaceRow}>
              <Text style={s.watchFaceVal}>Lv.{character.level}</Text>
              <Text style={s.watchFaceDot}>·</Text>
              <Text style={s.watchFaceStreak}>🔥 {streak.current}</Text>
            </View>
            <View style={s.watchFaceXpBar}>
              <View style={[s.watchFaceXpFill, { width: `${Math.min(character.xp / character.xpToNext * 100, 100)}%` }]} />
            </View>
            <Text style={s.watchFaceLabel}>FitQuest</Text>
          </LinearGradient>
          <Text style={s.watchFaceHint}>Seviye, streak ve XP bar Watch yüzünde görünür</Text>
        </View>

        {/* Özellik Listesi */}
        <Text style={s.sectionTitle}>Watch Özellikleri</Text>
        <View style={s.featuresCard}>
          {WATCH_FEATURES.map((f, i) => (
            <View key={i} style={[s.featureRow, i > 0 && { borderTopWidth: 1, borderTopColor: '#252540' }]}>
              <Text style={s.featureIcon}>{f.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.featureTitle}>{f.title}</Text>
                <Text style={s.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Kurulum adımları */}
        <Text style={s.sectionTitle}>Kurulum</Text>
        <View style={s.stepsCard}>
          {[
            'Xcode\'da "fitquest" projesini aç',
            'File → New → Target → watchOS → Watch App seç',
            'Target adı "fitquest Watch" yap',
            'ios/fitquest\\ Watch/ klasörüne Watch kaynak kodlarını koy',
            '"npx expo run:ios" ile derle ve iPhone\'a yükle',
            'Apple Watch\'ta FitQuest uygulamasını aç',
          ].map((step, i) => (
            <View key={i} style={s.stepRow}>
              <View style={s.stepNum}><Text style={s.stepNumText}>{i + 1}</Text></View>
              <Text style={s.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: C.text, fontSize: 18, fontWeight: '900' },
  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12, marginTop: 8 },

  statusCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 14, fontWeight: '700' },
  statusHint: { color: C.sub, fontSize: 12, marginTop: 10, lineHeight: 18 },
  syncBtn: { borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  syncBtnText: { color: '#FFF', fontSize: 14, fontWeight: '800' },

  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  metricCard: { width: '47%', backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1 },
  metricIcon: { fontSize: 22, marginBottom: 4 },
  metricLabel: { color: C.sub, fontSize: 11, marginBottom: 4 },
  metricVal: { fontSize: 20, fontWeight: '900' },
  metricUnit: { fontSize: 11, fontWeight: '400' },
  metricEmpty: { color: '#444', fontSize: 20, fontWeight: '700' },

  watchFaceCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16, alignItems: 'center' },
  watchFace: { width: 140, height: 170, borderRadius: 36, padding: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  watchFaceTime: { color: '#FFF', fontSize: 32, fontWeight: '900' },
  watchFaceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  watchFaceVal: { color: C.accent, fontSize: 13, fontWeight: '700' },
  watchFaceDot: { color: C.sub, fontSize: 13 },
  watchFaceStreak: { color: C.gold, fontSize: 13, fontWeight: '700' },
  watchFaceXpBar: { width: 100, height: 4, backgroundColor: '#2A2A4E', borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  watchFaceXpFill: { height: '100%', backgroundColor: C.accent, borderRadius: 2 },
  watchFaceLabel: { color: C.sub, fontSize: 10, marginTop: 6 },
  watchFaceHint: { color: C.sub, fontSize: 11, textAlign: 'center' },

  featuresCard: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  featureIcon: { fontSize: 22, width: 32, textAlign: 'center' },
  featureTitle: { color: C.text, fontSize: 13, fontWeight: '700', marginBottom: 2 },
  featureDesc: { color: C.sub, fontSize: 11 },

  stepsCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepNumText: { color: '#FFF', fontSize: 12, fontWeight: '900' },
  stepText: { flex: 1, color: C.sub, fontSize: 12, lineHeight: 18 },
});
