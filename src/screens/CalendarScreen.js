import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Modal, TextInput, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', red: '#FF4444', text: '#FFF', sub: '#AAA' };

const WORKOUT_TYPES = [
  { id: 'running', label: 'Koşu', icon: '🏃' },
  { id: 'gym', label: 'Gym', icon: '🏋️' },
  { id: 'swimming', label: 'Yüzme', icon: '🏊' },
  { id: 'cycling', label: 'Bisiklet', icon: '🚴' },
  { id: 'yoga', label: 'Yoga', icon: '🧘' },
  { id: 'recovery', label: 'Dinlenme', icon: '😴' },
  { id: 'other', label: 'Diğer', icon: '💪' },
];

const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function getMonthDays(year, month) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startDay = (first.getDay() + 6) % 7;
  const days = [];
  for (let i = 0; i < startDay; i++) days.push(null);
  for (let d = 1; d <= last.getDate(); d++) days.push(new Date(year, month, d));
  return days;
}

export default function CalendarScreen() {
  const { workouts, recoveryDays, plannedWorkouts, addPlannedWorkout, removePlannedWorkout, addRecoveryDay, useStreakShield, streak } = useGameStore();

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [planType, setPlanType] = useState('gym');
  const [planNote, setPlanNote] = useState('');
  const [shieldModalVisible, setShieldModalVisible] = useState(false);

  const days = getMonthDays(viewYear, viewMonth);

  function getDateKey(date) {
    return date ? `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` : null;
  }

  function getActivitiesForDate(date) {
    if (!date) return { workouts: [], recovery: [], planned: [] };
    const ds = date.toDateString();
    return {
      workouts: workouts.filter(w => new Date(w.date).toDateString() === ds),
      recovery: recoveryDays.filter(r => new Date(r.date).toDateString() === ds),
      planned: plannedWorkouts.filter(p => new Date(p.plannedDate).toDateString() === ds),
    };
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  }

  function handleDayPress(date) {
    if (!date) return;
    setSelectedDate(date);
  }

  function handleAddPlan() {
    if (!selectedDate) return;
    const dateObj = new Date(selectedDate);
    if (planType === 'recovery') {
      const todayStr = today.toDateString();
      if (dateObj.toDateString() === todayStr) {
        const result = addRecoveryDay(planNote);
        if (result.alreadyLogged) Alert.alert('Bugün zaten kayıt var!');
        else Alert.alert('Dinlenme Günü Kaydedildi! 😴', result.newBadges.length > 0 ? `Yeni rozet: ${result.newBadges.map(b => b.name).join(', ')}` : 'Streak korundu ✅');
      } else {
        addPlannedWorkout({ type: 'recovery', note: planNote, plannedDate: selectedDate.getTime() });
        Alert.alert('Planlandı!', 'Dinlenme günü takvime eklendi.');
      }
    } else {
      addPlannedWorkout({ type: planType, note: planNote, plannedDate: selectedDate.getTime() });
      Alert.alert('Planlandı! 📅', 'Antrenman takvime eklendi.');
    }
    setPlanNote('');
    setModalVisible(false);
  }

  function handleUseShield() {
    const result = useStreakShield();
    if (result.failed) Alert.alert('Hata', result.reason);
    else Alert.alert('Kalkan Kullanıldı! 🛡️', `Streak korundu! Kalan kalkan: ${result.shieldsLeft}`);
    setShieldModalVisible(false);
  }

  const selectedActivities = selectedDate ? getActivitiesForDate(selectedDate) : null;
  const MONTH_NAMES = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Takvim</Text>
          {/* Streak Shield Button */}
          <TouchableOpacity style={styles.shieldBtn} onPress={() => setShieldModalVisible(true)}>
            <Text style={styles.shieldBtnIcon}>🛡️</Text>
            <Text style={styles.shieldBtnText}>{streak.shields} Kalkan</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View style={styles.content}>
          {/* Month nav */}
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
              <Ionicons name="chevron-back" size={20} color={C.text} />
            </TouchableOpacity>
            <Text style={styles.monthTitle}>{MONTH_NAMES[viewMonth]} {viewYear}</Text>
            <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
              <Ionicons name="chevron-forward" size={20} color={C.text} />
            </TouchableOpacity>
          </View>

          {/* Day headers */}
          <View style={styles.dayHeaders}>
            {DAY_NAMES.map(d => (
              <Text key={d} style={styles.dayHeader}>{d}</Text>
            ))}
          </View>

          {/* Calendar grid */}
          <View style={styles.grid}>
            {days.map((date, i) => {
              if (!date) return <View key={`empty-${i}`} style={styles.dayCell} />;
              const acts = getActivitiesForDate(date);
              const isToday = date.toDateString() === today.toDateString();
              const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
              const hasWorkout = acts.workouts.length > 0;
              const hasRecovery = acts.recovery.length > 0;
              const hasPlanned = acts.planned.length > 0;
              return (
                <TouchableOpacity
                  key={date.toISOString()}
                  style={[
                    styles.dayCell,
                    isToday && styles.dayCellToday,
                    isSelected && styles.dayCellSelected,
                  ]}
                  onPress={() => handleDayPress(date)}
                >
                  <Text style={[styles.dayNum, isToday && styles.dayNumToday, isSelected && { color: '#FFF' }]}>
                    {date.getDate()}
                  </Text>
                  <View style={styles.dayDots}>
                    {hasWorkout && <View style={[styles.dayDot, { backgroundColor: C.accent }]} />}
                    {hasRecovery && <View style={[styles.dayDot, { backgroundColor: C.green }]} />}
                    {hasPlanned && <View style={[styles.dayDot, { backgroundColor: C.gold }]} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            {[['💜', C.accent, 'Antrenman'], ['💚', C.green, 'Dinlenme'], ['💛', C.gold, 'Planlandı']].map(([e, c, l]) => (
              <View key={l} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: c }]} />
                <Text style={styles.legendText}>{l}</Text>
              </View>
            ))}
          </View>

          {/* Selected day info */}
          {selectedDate && selectedActivities && (
            <View style={styles.selectedCard}>
              <View style={styles.selectedHeader}>
                <Text style={styles.selectedTitle}>
                  {selectedDate.getDate()} {MONTH_NAMES[selectedDate.getMonth()]}
                </Text>
                <TouchableOpacity
                  style={styles.addDayBtn}
                  onPress={() => setModalVisible(true)}
                >
                  <Ionicons name="add" size={18} color={C.text} />
                  <Text style={styles.addDayBtnText}>Ekle / Planla</Text>
                </TouchableOpacity>
              </View>

              {selectedActivities.workouts.length === 0 && selectedActivities.recovery.length === 0 && selectedActivities.planned.length === 0 && (
                <Text style={styles.noActivity}>Bu gün için kayıt yok</Text>
              )}

              {selectedActivities.workouts.map(w => (
                <View key={w.id} style={styles.activityItem}>
                  <Text style={styles.activityIcon}>💪</Text>
                  <Text style={styles.activityText}>{w.name} · {w.duration}dk · +{w.xpGained}XP</Text>
                </View>
              ))}
              {selectedActivities.recovery.map(r => (
                <View key={r.id} style={styles.activityItem}>
                  <Text style={styles.activityIcon}>😴</Text>
                  <Text style={styles.activityText}>Dinlenme Günü {r.note ? `· ${r.note}` : ''}</Text>
                </View>
              ))}
              {selectedActivities.planned.map(p => (
                <View key={p.id} style={[styles.activityItem, styles.plannedItem]}>
                  <Text style={styles.activityIcon}>{p.type === 'recovery' ? '😴' : '📅'}</Text>
                  <Text style={styles.activityText}>
                    {WORKOUT_TYPES.find(t => t.id === p.type)?.label || p.type}
                    {p.note ? ` · ${p.note}` : ''} (Planlandı)
                  </Text>
                  <TouchableOpacity onPress={() => removePlannedWorkout(p.id)}>
                    <Ionicons name="close-circle" size={18} color={C.red} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Plan Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Aktivite Ekle / Planla</Text>
            <Text style={styles.modalSub}>
              {selectedDate?.getDate()} {selectedDate ? MONTH_NAMES[selectedDate.getMonth()] : ''}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
              {WORKOUT_TYPES.map(t => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.typeChip, planType === t.id && styles.typeChipActive]}
                  onPress={() => setPlanType(t.id)}
                >
                  <Text style={styles.typeChipIcon}>{t.icon}</Text>
                  <Text style={[styles.typeChipLabel, planType === t.id && { color: C.accent }]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TextInput
              style={styles.noteInput}
              placeholder="Not ekle (opsiyonel)..."
              placeholderTextColor={C.sub}
              value={planNote}
              onChangeText={setPlanNote}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAddPlan} style={{ flex: 1 }}>
                <LinearGradient colors={['#6C63FF', '#8B5CF6']} style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Ekle</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Shield Modal */}
      <Modal visible={shieldModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={{ fontSize: 48, textAlign: 'center', marginBottom: 12 }}>🛡️</Text>
            <Text style={styles.modalTitle}>Streak Kalkanı</Text>
            <Text style={[styles.modalSub, { textAlign: 'center', marginBottom: 12 }]}>
              Bugün antrenman yapamıyorsan kalkanını kullan ve streak'ini koru!
            </Text>
            <Text style={[styles.modalSub, { color: C.gold, textAlign: 'center', marginBottom: 20 }]}>
              Kalan kalkan: {streak.shields}
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShieldModalVisible(false)}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleUseShield} style={{ flex: 1 }} disabled={streak.shields <= 0}>
                <LinearGradient
                  colors={streak.shields > 0 ? ['#6C63FF', '#8B5CF6'] : ['#444', '#333']}
                  style={styles.confirmBtn}
                >
                  <Text style={styles.confirmBtnText}>Kullan 🛡️</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 20, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900' },
  shieldBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  shieldBtnIcon: { fontSize: 16 },
  shieldBtnText: { color: C.accent, fontSize: 13, fontWeight: '700' },
  content: { padding: 16 },
  monthNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  navBtn: { padding: 8, backgroundColor: C.card, borderRadius: 10 },
  monthTitle: { color: C.text, fontSize: 18, fontWeight: '800' },
  dayHeaders: { flexDirection: 'row', marginBottom: 8 },
  dayHeader: { flex: 1, color: C.sub, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', padding: 2 },
  dayCellToday: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 10 },
  dayCellSelected: { backgroundColor: C.accent, borderRadius: 10 },
  dayNum: { color: C.sub, fontSize: 13, fontWeight: '600' },
  dayNumToday: { color: C.accent, fontWeight: '900' },
  dayDots: { flexDirection: 'row', gap: 2, marginTop: 2 },
  dayDot: { width: 5, height: 5, borderRadius: 2.5 },
  legend: { flexDirection: 'row', gap: 16, justifyContent: 'center', marginTop: 12, marginBottom: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: C.sub, fontSize: 11 },
  selectedCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginTop: 4 },
  selectedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  selectedTitle: { color: C.text, fontSize: 16, fontWeight: '800' },
  addDayBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  addDayBtnText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  noActivity: { color: C.sub, fontSize: 13, textAlign: 'center', paddingVertical: 12 },
  activityItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  plannedItem: { opacity: 0.7 },
  activityIcon: { fontSize: 18 },
  activityText: { flex: 1, color: C.text, fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#1A1A2E', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { color: C.text, fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  modalSub: { color: C.sub, fontSize: 13, marginBottom: 16 },
  typeScroll: { marginBottom: 16 },
  typeChip: { backgroundColor: '#2A2A3E', borderRadius: 12, padding: 12, alignItems: 'center', marginRight: 8, minWidth: 68 },
  typeChipActive: { backgroundColor: 'rgba(108,99,255,0.2)', borderWidth: 1.5, borderColor: C.accent },
  typeChipIcon: { fontSize: 22, marginBottom: 4 },
  typeChipLabel: { color: C.sub, fontSize: 11, fontWeight: '600' },
  noteInput: { backgroundColor: '#2A2A3E', borderRadius: 12, padding: 14, color: C.text, fontSize: 14, marginBottom: 16 },
  modalBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, backgroundColor: '#2A2A3E', borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 16 },
  cancelBtnText: { color: C.sub, fontSize: 15, fontWeight: '700' },
  confirmBtn: { borderRadius: 12, padding: 16, alignItems: 'center' },
  confirmBtnText: { color: C.text, fontSize: 15, fontWeight: '800' },
});
