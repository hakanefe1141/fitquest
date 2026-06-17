import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, Alert, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';
import {
  requestNotificationPermission,
  scheduleWorkoutReminder,
  scheduleStreakWarning,
  scheduleHydrationReminders,
  scheduleWeeklySummary,
  cancelNotifications,
  sendInstantNotification,
  cancelAll,
} from '../utils/notifications';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAYS_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

function padZero(n) { return n < 10 ? `0${n}` : `${n}`; }

function SectionTitle({ children }) {
  return <Text style={s.sectionTitle}>{children}</Text>;
}

function ToggleRow({ icon, label, desc, value, onToggle, color }) {
  return (
    <View style={s.toggleRow}>
      <Text style={s.toggleIcon}>{icon}</Text>
      <View style={s.toggleText}>
        <Text style={s.toggleLabel}>{label}</Text>
        {desc ? <Text style={s.toggleDesc}>{desc}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: '#2A2A3E', true: color || C.accent }}
        thumbColor={value ? '#FFF' : '#888'}
      />
    </View>
  );
}

function HourPicker({ value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
        {HOURS.map(h => (
          <TouchableOpacity
            key={h}
            onPress={() => onChange(h)}
            style={[s.hourChip, value === h && s.hourChipActive]}
          >
            <Text style={[s.hourText, value === h && { color: C.accent }]}>{padZero(h)}:00</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

function DayPicker({ selected, onChange }) {
  return (
    <View style={s.dayRow}>
      {DAYS_TR.map((d, i) => {
        const on = selected.includes(i);
        return (
          <TouchableOpacity
            key={i}
            onPress={() => {
              const next = on ? selected.filter(x => x !== i) : [...selected, i];
              onChange(next);
            }}
            style={[s.dayChip, on && s.dayChipActive]}
          >
            <Text style={[s.dayText, on && { color: C.accent }]}>{d}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const { notifications, updateNotifications } = useGameStore();
  const [permGranted, setPermGranted] = useState(false);
  const [showWorkoutHour, setShowWorkoutHour] = useState(false);
  const [showStreakHour, setShowStreakHour] = useState(false);

  useEffect(() => {
    requestNotificationPermission().then(setPermGranted);
  }, []);

  async function applyAll(overrides = {}) {
    const prefs = { ...notifications, ...overrides };
    if (!prefs.enabled) { await cancelAll(); return; }

    if (prefs.workoutDays?.length > 0) {
      await scheduleWorkoutReminder({ hour: prefs.reminderHour, minute: prefs.reminderMinute, days: prefs.workoutDays });
    } else {
      await cancelNotifications('workout-reminder');
    }

    if (prefs.streakWarning) {
      await scheduleStreakWarning(prefs.streakWarningHour, 0);
    } else {
      await cancelNotifications('streak-warning');
    }

    if (prefs.waterReminder) {
      await scheduleHydrationReminders(8, 22, prefs.waterIntervalHours || 3);
    } else {
      await cancelNotifications('hydration');
    }

    if (prefs.weeklySummary) {
      await scheduleWeeklySummary();
    } else {
      await cancelNotifications('weekly-summary');
    }
  }

  function toggle(key, val) {
    const next = { [key]: val };
    updateNotifications(next);
    applyAll(next);
  }

  async function requestPerm() {
    const ok = await requestNotificationPermission();
    setPermGranted(ok);
    if (ok) {
      Alert.alert('İzin Verildi ✅', 'Bildirimler artık aktif.');
      applyAll();
    } else {
      Alert.alert('İzin Reddedildi', 'Ayarlar > FitQuest > Bildirimler kısmından açabilirsin.');
    }
  }

  async function testNotification() {
    const ok = await requestNotificationPermission();
    if (!ok) { Alert.alert('İzin yok', 'Önce izin ver.'); return; }
    await sendInstantNotification({
      title: '💪 Test Bildirimi',
      body: 'FitQuest bildirimleri çalışıyor! Antrenman zamanı.',
    });
    Alert.alert('Gönderildi!', 'Birkaç saniye içinde bildirim gelecek.');
  }

  return (
    <View style={s.container}>
      <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.pageTitle}>🔔 Bildirimler</Text>
          <Text style={s.headerSub}>Hatırlatıcıları istediğin gibi ayarla</Text>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* İzin durumu */}
        {!permGranted && (
          <TouchableOpacity onPress={requestPerm} activeOpacity={0.85} style={{ marginBottom: 16 }}>
            <LinearGradient colors={['#3A1A00', '#2A1200']} style={s.permCard}>
              <Text style={s.permIcon}>⚠️</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.permTitle}>Bildirim İzni Gerekiyor</Text>
                <Text style={s.permSub}>İzin vermek için buraya dokun</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#FF9800" />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {permGranted && (
          <View style={s.permOkCard}>
            <View style={[s.statusDot, { backgroundColor: C.green }]} />
            <Text style={{ color: C.green, fontSize: 13, fontWeight: '700' }}>Bildirim izni aktif</Text>
          </View>
        )}

        {/* Genel açma/kapama */}
        <SectionTitle>Genel</SectionTitle>
        <View style={s.card}>
          <ToggleRow
            icon="🔔"
            label="Tüm Bildirimleri Etkinleştir"
            desc="Hepsini tek seferde aç/kapat"
            value={notifications.enabled}
            onToggle={v => toggle('enabled', v)}
          />
        </View>

        {/* Antrenman Hatırlatıcısı */}
        <SectionTitle>Antrenman Hatırlatıcısı</SectionTitle>
        <View style={s.card}>
          <ToggleRow
            icon="💪"
            label="Günlük Antrenman Hatırlatıcısı"
            desc="Seçili günlerde belirlediğin saatte bildir"
            value={notifications.enabled}
            onToggle={v => toggle('enabled', v)}
            color="#6C63FF"
          />

          <View style={s.divider} />

          <TouchableOpacity onPress={() => setShowWorkoutHour(!showWorkoutHour)} style={s.timeRow}>
            <Text style={s.timeLabel}>⏰ Hatırlatma Saati</Text>
            <View style={s.timeBadge}>
              <Text style={s.timeValue}>{padZero(notifications.reminderHour)}:00</Text>
              <Ionicons name={showWorkoutHour ? 'chevron-up' : 'chevron-down'} size={14} color={C.accent} />
            </View>
          </TouchableOpacity>
          {showWorkoutHour && (
            <HourPicker
              value={notifications.reminderHour}
              onChange={h => { toggle('reminderHour', h); setShowWorkoutHour(false); }}
            />
          )}

          <View style={s.divider} />
          <Text style={s.subLabel}>📅 Hangi Günler?</Text>
          <DayPicker
            selected={notifications.workoutDays || [1, 2, 3, 4, 5]}
            onChange={days => toggle('workoutDays', days)}
          />
          <Text style={s.dayHint}>
            {(notifications.workoutDays || [1, 2, 3, 4, 5]).map(d => DAYS_FULL[d]).join(', ')}
          </Text>
        </View>

        {/* Streak & Uyarılar */}
        <SectionTitle>Uyarılar</SectionTitle>
        <View style={s.card}>
          <ToggleRow
            icon="🔥"
            label="Streak Uyarısı"
            desc="Günün sonunda antrenman yapılmamışsa bildir"
            value={notifications.streakWarning}
            onToggle={v => toggle('streakWarning', v)}
            color="#FF6584"
          />
          {notifications.streakWarning && (
            <>
              <TouchableOpacity onPress={() => setShowStreakHour(!showStreakHour)} style={[s.timeRow, { marginTop: 8 }]}>
                <Text style={s.timeLabel}>⏰ Uyarı Saati</Text>
                <View style={s.timeBadge}>
                  <Text style={s.timeValue}>{padZero(notifications.streakWarningHour || 20)}:00</Text>
                  <Ionicons name={showStreakHour ? 'chevron-up' : 'chevron-down'} size={14} color={C.accent} />
                </View>
              </TouchableOpacity>
              {showStreakHour && (
                <HourPicker
                  value={notifications.streakWarningHour || 20}
                  onChange={h => { toggle('streakWarningHour', h); setShowStreakHour(false); }}
                />
              )}
            </>
          )}

          <View style={s.divider} />
          <ToggleRow
            icon="📊"
            label="Haftalık Özet"
            desc="Pazar 19:00'da haftalık rapor bildirimi"
            value={notifications.weeklySummary}
            onToggle={v => toggle('weeklySummary', v)}
            color={C.gold}
          />
          <View style={s.divider} />
          <ToggleRow
            icon="🎯"
            label="Görev Hatırlatıcısı"
            desc="Tamamlanmamış günlük görevler için bildir"
            value={notifications.questReminder}
            onToggle={v => toggle('questReminder', v)}
          />
        </View>

        {/* Su İçme Hatırlatıcısı */}
        <SectionTitle>Sağlık</SectionTitle>
        <View style={s.card}>
          <ToggleRow
            icon="💧"
            label="Su İçme Hatırlatıcısı"
            desc="08:00–22:00 arasında periyodik su hatırlatması"
            value={notifications.waterReminder}
            onToggle={v => toggle('waterReminder', v)}
            color="#2196F3"
          />
          {notifications.waterReminder && (
            <>
              <View style={s.divider} />
              <Text style={s.subLabel}>Her kaç saatte bir?</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                {[2, 3, 4].map(h => (
                  <TouchableOpacity
                    key={h}
                    onPress={() => toggle('waterIntervalHours', h)}
                    style={[s.intervalChip, (notifications.waterIntervalHours || 3) === h && s.intervalChipActive]}
                  >
                    <Text style={[s.intervalText, (notifications.waterIntervalHours || 3) === h && { color: '#2196F3' }]}>
                      {h} saat
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>

        {/* Test & Sıfırla */}
        <SectionTitle>Araçlar</SectionTitle>
        <View style={s.card}>
          <TouchableOpacity onPress={testNotification} style={s.toolBtn}>
            <Text style={s.toolBtnIcon}>🔔</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.toolBtnLabel}>Test Bildirimi Gönder</Text>
              <Text style={s.toolBtnDesc}>Bildirimlerin çalışıp çalışmadığını test et</Text>
            </View>
            <Ionicons name="send" size={16} color={C.accent} />
          </TouchableOpacity>
          <View style={s.divider} />
          <TouchableOpacity
            onPress={async () => {
              await applyAll();
              Alert.alert('Yenilendi ✅', 'Tüm bildirimler ayarlarına göre yeniden programlandı.');
            }}
            style={s.toolBtn}
          >
            <Text style={s.toolBtnIcon}>🔄</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.toolBtnLabel}>Bildirimleri Yenile</Text>
              <Text style={s.toolBtnDesc}>Tüm bildirimleri sıfırla ve yeniden programla</Text>
            </View>
            <Ionicons name="refresh" size={16} color={C.green} />
          </TouchableOpacity>
        </View>

        <View style={s.infoCard}>
          <Text style={s.infoIcon}>💡</Text>
          <Text style={s.infoText}>
            Bildirimler arka planda bile çalışır. Streak'ini korumak için akşam uyarısını açık tut!
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { color: C.text, fontSize: 22, fontWeight: '900' },
  headerSub: { color: C.sub, fontSize: 12, marginTop: 2 },

  permCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: '#FF980044' },
  permIcon: { fontSize: 22 },
  permTitle: { color: '#FF9800', fontSize: 14, fontWeight: '800' },
  permSub: { color: C.sub, fontSize: 12 },
  permOkCard: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(76,175,80,0.1)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(76,175,80,0.3)' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },

  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 10, marginTop: 8 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 14 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  toggleIcon: { fontSize: 22, width: 30, textAlign: 'center' },
  toggleText: { flex: 1 },
  toggleLabel: { color: C.text, fontSize: 14, fontWeight: '600' },
  toggleDesc: { color: C.sub, fontSize: 11, marginTop: 2 },
  divider: { height: 1, backgroundColor: '#252540', marginVertical: 10 },

  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeLabel: { color: C.sub, fontSize: 13 },
  timeBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  timeValue: { color: C.accent, fontSize: 15, fontWeight: '800' },

  hourChip: { backgroundColor: '#252540', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  hourChipActive: { backgroundColor: 'rgba(108,99,255,0.2)', borderWidth: 1.5, borderColor: C.accent },
  hourText: { color: C.sub, fontSize: 13, fontWeight: '600' },

  subLabel: { color: C.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  dayRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  dayChip: { backgroundColor: '#252540', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, minWidth: 40, alignItems: 'center' },
  dayChipActive: { backgroundColor: 'rgba(108,99,255,0.2)', borderWidth: 1.5, borderColor: C.accent },
  dayText: { color: C.sub, fontSize: 12, fontWeight: '700' },
  dayHint: { color: '#444', fontSize: 10, marginTop: 8 },

  intervalChip: { backgroundColor: '#252540', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  intervalChipActive: { backgroundColor: 'rgba(33,150,243,0.15)', borderWidth: 1.5, borderColor: '#2196F3' },
  intervalText: { color: C.sub, fontSize: 13, fontWeight: '600' },

  toolBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  toolBtnIcon: { fontSize: 22, width: 30, textAlign: 'center' },
  toolBtnLabel: { color: C.text, fontSize: 14, fontWeight: '600' },
  toolBtnDesc: { color: C.sub, fontSize: 11, marginTop: 1 },

  infoCard: { backgroundColor: 'rgba(108,99,255,0.08)', borderRadius: 14, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderWidth: 1, borderColor: 'rgba(108,99,255,0.2)', marginTop: 4 },
  infoIcon: { fontSize: 18 },
  infoText: { flex: 1, color: C.sub, fontSize: 12, lineHeight: 18 },
});
