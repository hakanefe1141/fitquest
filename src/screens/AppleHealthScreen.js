import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', red: '#FF2D55', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

const HEALTH_PERMISSIONS = {
  permissions: {
    read: ['HeartRate', 'ActiveEnergyBurned', 'StepCount', 'DistanceWalkingRunning', 'SleepAnalysis', 'BodyMass', 'BodyFatPercentage'],
    write: ['ActiveEnergyBurned', 'Workout', 'BodyMass'],
  },
};

const HEALTH_METRICS = [
  { key: 'steps',     label: 'Adım Sayısı',    icon: '👟', color: '#4CAF50', unit: 'adım' },
  { key: 'calories',  label: 'Yakılan Kalori',  icon: '🔥', color: '#FF9800', unit: 'kal'  },
  { key: 'heartRate', label: 'Nabız',           icon: '❤️', color: '#FF2D55', unit: 'bpm'  },
  { key: 'distance',  label: 'Mesafe',          icon: '📍', color: '#2196F3', unit: 'km'   },
  { key: 'weight',    label: 'Kilo',            icon: '⚖️', color: '#9C27B0', unit: 'kg'   },
  { key: 'sleep',     label: 'Uyku',            icon: '😴', color: '#00BCD4', unit: 'saat' },
];

function getHealthKit() {
  try {
    // eslint-disable-next-line
    const mod = require('react-native-health');
    return mod?.default || mod;
  } catch {
    return null;
  }
}

export default function AppleHealthScreen() {
  const navigation = useNavigation();
  const { workouts } = useGameStore();

  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [healthData, setHealthData] = useState({});
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);

  // Only attempt on real iOS device
  const canUse = Platform.OS === 'ios';

  function connect() {
    const hk = getHealthKit();
    if (!hk) {
      Alert.alert(
        'Uygulama Yeniden Derlenmeli',
        'react-native-health modülü aktif değil. Terminal\'de "npx expo run:ios" komutunu çalıştır, ardından tekrar dene.',
      );
      return;
    }

    setLoading(true);
    try {
      hk.isAvailable((err, available) => {
        if (err || !available) {
          setLoading(false);
          Alert.alert('Apple Health Kullanılamıyor', 'Bu cihazda Apple Health desteklenmiyor.');
          return;
        }
        hk.initHealthKit(HEALTH_PERMISSIONS, (initErr) => {
          setLoading(false);
          if (initErr) {
            Alert.alert('İzin Hatası', 'Apple Health izni alınamadı.');
            return;
          }
          setAuthorized(true);
          fetchData(hk);
        });
      });
    } catch (e) {
      setLoading(false);
      Alert.alert('Hata', 'Apple Health modülü yüklenemedi. Uygulamayı yeniden derle.');
    }
  }

  function fetchData(hkInstance) {
    const hk = hkInstance || getHealthKit();
    if (!hk || !authorized) return;

    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const opts = { startDate: startOfDay.toISOString(), endDate: today.toISOString() };

    try {
      hk.getStepCount(opts, (e, r) => {
        if (!e && r) setHealthData(p => ({ ...p, steps: Math.round(r.value || 0) }));
      });
      hk.getActiveEnergyBurned(opts, (e, r) => {
        if (!e && r?.length) setHealthData(p => ({ ...p, calories: Math.round(r.reduce((a, x) => a + (x.value || 0), 0)) }));
      });
      hk.getHeartRateSamples({ ...opts, limit: 1, ascending: false }, (e, r) => {
        if (!e && r?.length) setHealthData(p => ({ ...p, heartRate: Math.round(r[0].value) }));
      });
      hk.getDistanceWalkingRunning(opts, (e, r) => {
        if (!e && r) setHealthData(p => ({ ...p, distance: ((r.value || 0) / 1000).toFixed(2) }));
      });
      hk.getLatestWeight({}, (e, r) => {
        if (!e && r) setHealthData(p => ({ ...p, weight: r.value?.toFixed(1) }));
      });
      hk.getSleepSamples(
        { startDate: new Date(Date.now() - 86400000).toISOString(), endDate: today.toISOString(), limit: 10 },
        (e, r) => {
          if (!e && r?.length) {
            const ms = r.filter(x => x.value === 'ASLEEP').reduce((a, x) => a + (new Date(x.endDate) - new Date(x.startDate)), 0);
            setHealthData(p => ({ ...p, sleep: (ms / 3600000).toFixed(1) }));
          }
        },
      );
      setLastSync(new Date());
    } catch {
      // silently ignore individual metric errors
    }
  }

  function syncWorkouts() {
    const hk = getHealthKit();
    if (!hk) return;
    setSyncing(true);
    const toSync = workouts.slice(0, 5);
    if (toSync.length === 0) { setSyncing(false); Alert.alert('Hazır', 'Senkronize edilecek antrenman yok.'); return; }
    let done = 0;
    toSync.forEach(w => {
      try {
        hk.saveWorkout({
          type: 'TraditionalStrengthTraining',
          startDate: new Date(w.date).toISOString(),
          endDate: new Date(w.date + (w.duration || 30) * 60000).toISOString(),
          duration: (w.duration || 30) * 60,
          energyBurned: w.calories || Math.round((w.duration || 30) * 7),
          energyBurnedUnit: 'kilocalorie',
        }, () => {
          done++;
          if (done === toSync.length) { setSyncing(false); Alert.alert('Senkronize Edildi ✅', `${done} antrenman Apple Health'e gönderildi.`); }
        });
      } catch { done++; }
    });
  }

  return (
    <View style={s.container}>
      <LinearGradient colors={['#1A0A0E', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={s.headerTitle}>🍎 Apple Health</Text>
          {lastSync && <Text style={s.headerSub}>Son sync: {lastSync.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</Text>}
        </View>
        {authorized && (
          <TouchableOpacity onPress={() => fetchData()} style={s.refreshBtn}>
            <Ionicons name="refresh" size={20} color={C.text} />
          </TouchableOpacity>
        )}
        {!authorized && <View style={{ width: 40 }} />}
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {!canUse && (
          <View style={s.warningCard}>
            <Text style={s.warningIcon}>⚠️</Text>
            <Text style={s.warningTitle}>Yalnızca iOS</Text>
            <Text style={s.warningSub}>Apple Health yalnızca iPhone'da çalışır.</Text>
          </View>
        )}

        {canUse && !authorized && (
          <View style={s.connectCard}>
            <Text style={s.connectIcon}>🍎</Text>
            <Text style={s.connectTitle}>Apple Health'e Bağlan</Text>
            <Text style={s.connectSub}>
              Adım sayısı, nabız, yakılan kalori ve uyku verilerini otomatik çek.{'\n\n'}
              <Text style={{ color: '#FF9800', fontSize: 11 }}>
                Not: İlk kez bağlanmak için uygulamanın "npx expo run:ios" ile derlenmiş olması gerekir.
              </Text>
            </Text>
            <TouchableOpacity onPress={connect} activeOpacity={0.85} disabled={loading}>
              <LinearGradient colors={[C.red, '#C62828']} style={s.connectBtn}>
                <Text style={s.connectBtnText}>{loading ? 'Bağlanıyor...' : 'Bağlan'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {authorized && (
          <>
            <View style={s.statusRow}>
              <View style={[s.statusDot, { backgroundColor: C.green }]} />
              <Text style={s.statusText}>Apple Health bağlı</Text>
            </View>

            <Text style={s.sectionTitle}>Bugünkü Veriler</Text>
            <View style={s.metricsGrid}>
              {HEALTH_METRICS.map(m => (
                <View key={m.key} style={[s.metricCard, { borderColor: m.color + '44' }]}>
                  <Text style={s.metricIcon}>{m.icon}</Text>
                  <Text style={s.metricLabel}>{m.label}</Text>
                  {healthData[m.key] !== undefined ? (
                    <Text style={[s.metricVal, { color: m.color }]}>
                      {healthData[m.key]}<Text style={s.metricUnit}> {m.unit}</Text>
                    </Text>
                  ) : (
                    <Text style={s.metricEmpty}>—</Text>
                  )}
                </View>
              ))}
            </View>

            <Text style={s.sectionTitle}>Antrenman Senkronizasyonu</Text>
            <View style={s.syncCard}>
              <Text style={s.syncDesc}>
                FitQuest antrenmanlarını Apple Health'e gönder. Son 5 antrenman gönderilir.
              </Text>
              <TouchableOpacity onPress={syncWorkouts} activeOpacity={0.85} disabled={syncing}>
                <LinearGradient colors={[C.red, '#C62828']} style={s.syncBtn}>
                  <Ionicons name="sync" size={18} color="#FFF" />
                  <Text style={s.syncBtnText}>{syncing ? 'Gönderiliyor...' : 'Antrenmanları Gönder'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Bilgi kartı — her zaman göster */}
        <Text style={s.sectionTitle}>Desteklenen Veriler</Text>
        <View style={s.infoCard}>
          {[
            ['👟 Adım Sayısı', 'iPhone otomatik sayar'],
            ['❤️ Nabız', 'Apple Watch veya iPhone'],
            ['😴 Uyku', 'Apple Watch uyku takibi'],
            ['⚖️ Kilo', 'Health app\'e manuel giriş'],
            ['🔥 Kalori', 'Apple Watch veya egzersiz'],
          ].map(([k, v], i) => (
            <View key={i} style={[s.infoRow, i > 0 && { borderTopWidth: 1, borderTopColor: '#252540' }]}>
              <Text style={s.infoKey}>{k}</Text>
              <Text style={s.infoVal}>{v}</Text>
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
  headerSub: { color: C.sub, fontSize: 11, marginTop: 2 },
  refreshBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12, marginTop: 8 },

  warningCard: { backgroundColor: '#1A1208', borderRadius: 16, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#FF980044', marginBottom: 16 },
  warningIcon: { fontSize: 36, marginBottom: 8 },
  warningTitle: { color: '#FF9800', fontSize: 16, fontWeight: '800', marginBottom: 6 },
  warningSub: { color: C.sub, fontSize: 13, textAlign: 'center' },

  connectCard: { backgroundColor: C.card, borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: C.red + '44', marginBottom: 16 },
  connectIcon: { fontSize: 52, marginBottom: 12 },
  connectTitle: { color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 10 },
  connectSub: { color: C.sub, fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  connectBtn: { borderRadius: 14, paddingHorizontal: 40, paddingVertical: 14 },
  connectBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },

  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, backgroundColor: 'rgba(76,175,80,0.1)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(76,175,80,0.2)' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: C.green, fontSize: 13, fontWeight: '700' },

  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  metricCard: { width: '47%', backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1 },
  metricIcon: { fontSize: 22, marginBottom: 4 },
  metricLabel: { color: C.sub, fontSize: 11, marginBottom: 4 },
  metricVal: { fontSize: 22, fontWeight: '900' },
  metricUnit: { fontSize: 12, fontWeight: '400' },
  metricEmpty: { color: '#444', fontSize: 22, fontWeight: '700' },

  syncCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  syncDesc: { color: C.sub, fontSize: 13, lineHeight: 18, marginBottom: 14 },
  syncBtn: { borderRadius: 12, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  syncBtnText: { color: '#FFF', fontSize: 14, fontWeight: '800' },

  infoCard: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  infoKey: { color: C.text, fontSize: 13, fontWeight: '600' },
  infoVal: { color: C.sub, fontSize: 12 },
});
