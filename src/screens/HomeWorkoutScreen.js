import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#2A7A4E', text: '#FFF', sub: '#AAA' };

// ─── Egzersiz Veritabanı ──────────────────────────────────────────────────────
const HOME_EXERCISES = {
  pushup:          { name: 'Şınav',                emoji: '🤸', muscles: 'Göğüs, Triceps, Omuz',       sets: '3', reps: '10-15',  difficulty: 'Başlangıç' },
  wide_pushup:     { name: 'Geniş Şınav',          emoji: '💪', muscles: 'Dış Göğüs, Omuz',            sets: '3', reps: '10-12',  difficulty: 'Başlangıç' },
  diamond_pushup:  { name: 'Elmas Şınav',          emoji: '💎', muscles: 'Triceps, İç Göğüs',          sets: '3', reps: '8-12',   difficulty: 'Orta' },
  pike_pushup:     { name: 'Pike Şınav',           emoji: '🔺', muscles: 'Ön Omuz, Triceps',           sets: '3', reps: '8-10',   difficulty: 'Orta' },
  archer_pushup:   { name: 'Archer Şınav',         emoji: '🏹', muscles: 'Tek Taraflı Göğüs, Triceps', sets: '3', reps: '6-8',    difficulty: 'İleri' },
  pullup:          { name: 'Barfiks',              emoji: '🏋️', muscles: 'Sırt, Biceps',               sets: '4', reps: '5-10',   difficulty: 'Orta' },
  chin_up:         { name: 'Ters Tutuş Barfiks',   emoji: '🔝', muscles: 'Biceps, Alt Sırt',           sets: '3', reps: '6-10',   difficulty: 'Orta' },
  aus_pullup:      { name: 'Yatay Barfiks',        emoji: '📏', muscles: 'Orta Sırt, Biceps',          sets: '3', reps: '10-15',  difficulty: 'Başlangıç' },
  dip:             { name: 'Dips',                 emoji: '⬇️', muscles: 'Triceps, Alt Göğüs',         sets: '3', reps: '10-15',  difficulty: 'Orta' },
  squat:           { name: 'Vücut Ağırlığı Squat', emoji: '🦵', muscles: 'Quadriceps, Glutes',         sets: '4', reps: '15-20',  difficulty: 'Başlangıç' },
  jump_squat:      { name: 'Zıplama Squatı',       emoji: '🦘', muscles: 'Quadriceps, Glutes, Kalp',   sets: '3', reps: '12-15',  difficulty: 'Orta' },
  lunge:           { name: 'Lunge',                emoji: '🚶', muscles: 'Quadriceps, Hamstring',      sets: '3', reps: '10 (her bacak)', difficulty: 'Başlangıç' },
  bulgarian_split: { name: 'Bulgar Split Squat',   emoji: '🇧🇬', muscles: 'Quadriceps, Glutes',        sets: '3', reps: '8-10 (her bacak)', difficulty: 'Orta' },
  pistol_squat:    { name: 'Pistol Squat',         emoji: '🔫', muscles: 'Tek Bacak Quadriceps',       sets: '3', reps: '5-8 (her bacak)',  difficulty: 'İleri' },
  glute_bridge:    { name: 'Gluteus Köprüsü',      emoji: '🌉', muscles: 'Glutes, Hamstring',          sets: '3', reps: '15-20',  difficulty: 'Başlangıç' },
  hip_thrust:      { name: 'Kalça İtişi',          emoji: '🍑', muscles: 'Glutes, Core',               sets: '4', reps: '15-20',  difficulty: 'Başlangıç' },
  nordic_curl:     { name: 'Nordic Curl',          emoji: '🦾', muscles: 'Hamstring',                  sets: '3', reps: '5-8',    difficulty: 'İleri' },
  plank:           { name: 'Plank',                emoji: '🪵', muscles: 'Core, Karın',                sets: '3', reps: '30-60s', difficulty: 'Başlangıç' },
  side_plank:      { name: 'Yan Plank',            emoji: '↔️', muscles: 'Obliques, Core',             sets: '3', reps: '30s (her yan)', difficulty: 'Orta' },
  crunch:          { name: 'Crunch',               emoji: '🎯', muscles: 'Karın (Rectus Abdominis)',   sets: '3', reps: '15-20',  difficulty: 'Başlangıç' },
  leg_raise:       { name: 'Bacak Kaldırma',       emoji: '🦶', muscles: 'Alt Karın',                  sets: '3', reps: '12-15',  difficulty: 'Orta' },
  mountain_climber:{ name: 'Dağcı',                emoji: '⛰️', muscles: 'Core, Omuz, Kalp',          sets: '3', reps: '20-30',  difficulty: 'Orta' },
  burpee:          { name: 'Burpee',               emoji: '💥', muscles: 'Tüm Vücut, Kalp',           sets: '3', reps: '8-12',   difficulty: 'Orta' },
  jumping_jack:    { name: 'Jumping Jack',         emoji: '⭐', muscles: 'Kardiyo, Tüm Vücut',        sets: '3', reps: '30-40',  difficulty: 'Başlangıç' },
  dragon_flag:     { name: 'Dragon Flag',          emoji: '🐉', muscles: 'Core, Tüm Vücut',           sets: '3', reps: '5-8',    difficulty: 'İleri' },
};

// ─── Program Şablonları ────────────────────────────────────────────────────────
const HOME_PROGRAMS = {
  beginner_3day: {
    name: 'Başlangıç Evde Antrenman',
    level: 'Başlangıç',
    days: 3,
    description: 'Ekipman gerektirmeyen 3 günlük temel program',
    schedule: [
      { day: 'Gün 1 — Üst Vücut', focus: 'Göğüs · Omuz · Triceps', exercises: ['pushup', 'wide_pushup', 'pike_pushup', 'dip'] },
      { day: 'Gün 2 — Alt Vücut',  focus: 'Bacak · Glutes',         exercises: ['squat', 'lunge', 'glute_bridge', 'hip_thrust'] },
      { day: 'Gün 3 — Core + Kardiyo', focus: 'Karın · Tam Vücut', exercises: ['plank', 'crunch', 'mountain_climber', 'burpee', 'jumping_jack'] },
    ],
  },
  intermediate_4day: {
    name: 'Orta Kalisteník Program',
    level: 'Orta',
    days: 4,
    description: 'Push/Pull ayrımıyla 4 günlük kalisteník antrenman',
    schedule: [
      { day: 'Gün 1 — Push',        focus: 'Göğüs · Triceps · Omuz', exercises: ['pushup', 'diamond_pushup', 'wide_pushup', 'dip', 'pike_pushup'] },
      { day: 'Gün 2 — Pull + Sırt', focus: 'Sırt · Biceps',          exercises: ['aus_pullup', 'chin_up', 'pullup'] },
      { day: 'Gün 3 — Bacak',       focus: 'Quadriceps · Glutes · Hamstring', exercises: ['jump_squat', 'bulgarian_split', 'glute_bridge', 'lunge'] },
      { day: 'Gün 4 — Core + HIIT', focus: 'Karın · Kardiyo',         exercises: ['plank', 'side_plank', 'leg_raise', 'mountain_climber', 'burpee'] },
    ],
  },
  advanced_5day: {
    name: 'İleri Kalisteník Program',
    level: 'İleri',
    days: 5,
    description: 'Ustalar için 5 günlük yoğun kalisteník program',
    schedule: [
      { day: 'Gün 1 — Göğüs',       focus: 'Göğüs · Triceps',        exercises: ['archer_pushup', 'diamond_pushup', 'wide_pushup', 'dip'] },
      { day: 'Gün 2 — Sırt',        focus: 'Sırt · Biceps',          exercises: ['pullup', 'chin_up', 'aus_pullup'] },
      { day: 'Gün 3 — Bacak',       focus: 'Tek Bacak Güç',          exercises: ['pistol_squat', 'jump_squat', 'nordic_curl', 'bulgarian_split'] },
      { day: 'Gün 4 — Omuz + Kol',  focus: 'Omuz · Triceps · Core',  exercises: ['pike_pushup', 'archer_pushup', 'diamond_pushup', 'dip'] },
      { day: 'Gün 5 — Core + Tam',  focus: 'Core · Tüm Vücut',       exercises: ['dragon_flag', 'plank', 'leg_raise', 'burpee', 'mountain_climber'] },
    ],
  },
  muscle_home: {
    name: 'Evde Kas Geliştirme',
    level: 'Orta',
    days: 4,
    description: 'Kas kütlesi için yoğun vücut ağırlığı programı',
    schedule: [
      { day: 'Gün 1 — Üst Vücut A', focus: 'Göğüs · Omuz',           exercises: ['wide_pushup', 'pushup', 'pike_pushup', 'diamond_pushup'] },
      { day: 'Gün 2 — Alt Vücut A', focus: 'Ön Bacak · Glutes',      exercises: ['squat', 'lunge', 'jump_squat', 'glute_bridge'] },
      { day: 'Gün 3 — Üst Vücut B', focus: 'Sırt · Biceps · Core',   exercises: ['pullup', 'chin_up', 'aus_pullup', 'plank'] },
      { day: 'Gün 4 — Alt Vücut B', focus: 'Güç · Hamstring',        exercises: ['bulgarian_split', 'hip_thrust', 'leg_raise', 'mountain_climber'] },
    ],
  },
  fat_loss_hiit: {
    name: 'Evde Yağ Yakma HIIT',
    level: 'Orta',
    days: 3,
    description: 'Yüksek yoğunluklu evde kardiyo programı',
    schedule: [
      { day: 'Gün 1 — Üst HIIT',   focus: 'Kardiyo · Göğüs · Core', exercises: ['burpee', 'pushup', 'mountain_climber', 'jumping_jack'] },
      { day: 'Gün 2 — Alt HIIT',   focus: 'Kardiyo · Bacak',        exercises: ['jump_squat', 'lunge', 'burpee', 'jumping_jack'] },
      { day: 'Gün 3 — Tam Vücut',  focus: 'Full Body · Core',       exercises: ['burpee', 'mountain_climber', 'plank', 'crunch', 'leg_raise'] },
    ],
  },
};

const GOALS = [
  { id: 'muscle',    label: 'Kas Geliştir',  icon: '💪', template: 'muscle_home' },
  { id: 'fat_loss',  label: 'Yağ Yak',       icon: '🔥', template: 'fat_loss_hiit' },
  { id: 'beginner',  label: 'Başlangıç',     icon: '🌱', template: 'beginner_3day' },
  { id: 'advanced',  label: 'İleri Seviye',  icon: '👑', template: 'advanced_5day' },
];

const LEVELS = [
  { id: 'beginner',     label: 'Başlangıç', icon: '🌱', template: 'beginner_3day' },
  { id: 'intermediate', label: 'Orta',      icon: '🔥', template: 'intermediate_4day' },
  { id: 'advanced',     label: 'İleri',     icon: '👑', template: 'advanced_5day' },
];

const DIFF_COLOR = { 'Başlangıç': '#4CAF50', 'Orta': '#FF9800', 'İleri': '#F44336' };

function ExRow({ exId, index }) {
  const ex = HOME_EXERCISES[exId];
  if (!ex) return null;
  return (
    <View style={styles.exRow}>
      <View style={styles.exNum}><Text style={styles.exNumText}>{index + 1}</Text></View>
      <Text style={styles.exEmoji}>{ex.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.exName}>{ex.name}</Text>
        <Text style={styles.exDetail}>{ex.sets} set × {ex.reps}</Text>
      </View>
      <View style={[styles.diffBadge, { backgroundColor: DIFF_COLOR[ex.difficulty] + '33', borderColor: DIFF_COLOR[ex.difficulty] + '66' }]}>
        <Text style={[styles.diffText, { color: DIFF_COLOR[ex.difficulty] }]}>{ex.difficulty}</Text>
      </View>
    </View>
  );
}

function DayCard({ dayPlan, dayIndex }) {
  const [expanded, setExpanded] = useState(dayIndex === 0);
  return (
    <TouchableOpacity style={styles.dayCard} onPress={() => setExpanded(!expanded)} activeOpacity={0.8}>
      <View style={styles.dayHeader}>
        <View style={styles.dayNum}><Text style={styles.dayNumText}>{dayIndex + 1}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.dayName}>{dayPlan.day}</Text>
          <Text style={styles.dayFocus}>{dayPlan.focus}</Text>
        </View>
        <View style={styles.exCount}>
          <Text style={styles.exCountText}>{dayPlan.exercises.length} hareket</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={C.sub} />
      </View>
      {expanded && (
        <View style={styles.dayBody}>
          {dayPlan.exercises.map((exId, i) => <ExRow key={exId} exId={exId} index={i} />)}
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function HomeWorkoutScreen() {
  const navigation = useNavigation();
  const { setSavedProgram } = useGameStore();

  const [selectedGoal,  setSelectedGoal]  = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [program,       setProgram]       = useState(null);
  const [saved,         setSaved]         = useState(false);

  function buildProgram() {
    if (!selectedGoal && !selectedLevel) { Alert.alert('Seç', 'Hedef veya seviye seç.'); return; }
    let templateKey = 'beginner_3day';
    if (selectedGoal)  templateKey = GOALS.find(g => g.id === selectedGoal)?.template  || templateKey;
    if (selectedLevel) templateKey = LEVELS.find(l => l.id === selectedLevel)?.template || templateKey;
    setProgram({ ...HOME_PROGRAMS[templateKey], goal: selectedGoal, level: selectedLevel });
    setSaved(false);
  }

  function saveProgram() {
    if (!program) return;
    setSavedProgram({ ...program, savedAt: Date.now(), type: 'home' });
    setSaved(true);
    Alert.alert('Kaydedildi! 🏠', 'Program ana ekranda görünecek.');
  }

  async function downloadProgram() {
    if (!program) return;
    let text = `${program.name}\n${'═'.repeat(40)}\nSeviye: ${program.level} | ${program.days} Gün\n${program.description}\n\n`;
    program.schedule.forEach((day, i) => {
      text += `\n${day.day}\n${'-'.repeat(30)}\n`;
      day.exercises.forEach((exId, j) => {
        const ex = HOME_EXERCISES[exId];
        if (ex) text += `  ${j + 1}. ${ex.name} — ${ex.sets} set × ${ex.reps}\n     (${ex.muscles})\n`;
      });
    });
    text += `\nFitQuest tarafından oluşturuldu — ${new Date().toLocaleDateString('tr-TR')}`;
    try {
      const path = FileSystem.documentDirectory + 'fitquest_evde_program.txt';
      await FileSystem.writeAsStringAsync(path, text, { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(path, { mimeType: 'text/plain', dialogTitle: 'Programı Paylaş' });
    } catch (e) { Alert.alert('Hata', e.message); }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#0A1A0F', '#0F0F1A']} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>🏠 Evde & Kalisteník</Text>
          <Text style={styles.headerSub}>Ekipmansız vücut ağırlığı antrenmanı</Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {!program ? (
          <View style={styles.content}>
            {/* Info Banner */}
            <LinearGradient colors={['#0D2E15', '#1A3D20']} style={styles.infoBanner}>
              <Text style={styles.infoEmoji}>🏠</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Ekipman Gerekmez</Text>
                <Text style={styles.infoSub}>Sadece vücut ağırlığınla {Object.keys(HOME_EXERCISES).length}+ hareket, her seviyeye program</Text>
              </View>
            </LinearGradient>

            {/* Hedef */}
            <Text style={styles.sectionTitle}>Hedefin Ne?</Text>
            <View style={styles.chipGrid}>
              {GOALS.map(g => (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.chip, selectedGoal === g.id && styles.chipActive]}
                  onPress={() => setSelectedGoal(prev => prev === g.id ? null : g.id)}
                >
                  <Text style={styles.chipIcon}>{g.icon}</Text>
                  <Text style={[styles.chipLabel, selectedGoal === g.id && styles.chipLabelActive]}>{g.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Seviye */}
            <Text style={styles.sectionTitle}>Seviyeni Seç</Text>
            <View style={styles.levelRow}>
              {LEVELS.map(l => (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.levelCard, selectedLevel === l.id && styles.levelCardActive]}
                  onPress={() => setSelectedLevel(prev => prev === l.id ? null : l.id)}
                >
                  <Text style={styles.levelIcon}>{l.icon}</Text>
                  <Text style={[styles.levelLabel, selectedLevel === l.id && styles.levelLabelActive]}>{l.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Egzersiz Özeti */}
            <Text style={styles.sectionTitle}>Mevcut Hareketler</Text>
            <View style={styles.exPreviewGrid}>
              {Object.entries(HOME_EXERCISES).slice(0, 12).map(([id, ex]) => (
                <View key={id} style={styles.exPreviewChip}>
                  <Text style={styles.exPreviewEmoji}>{ex.emoji}</Text>
                  <Text style={styles.exPreviewName}>{ex.name}</Text>
                </View>
              ))}
              <View style={[styles.exPreviewChip, { backgroundColor: C.accent + '22', borderColor: C.accent + '44' }]}>
                <Text style={styles.exPreviewName}>+{Object.keys(HOME_EXERCISES).length - 12} daha</Text>
              </View>
            </View>

            {/* Oluştur Butonu */}
            <TouchableOpacity
              onPress={buildProgram}
              disabled={!selectedGoal && !selectedLevel}
              style={{ opacity: selectedGoal || selectedLevel ? 1 : 0.4 }}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#1DB954', '#17a348']} style={styles.buildBtn}>
                <Image source={require('../../assets/ai_robot.png')} style={{ width: 26, height: 26 }} resizeMode="contain" />
                <Text style={styles.buildBtnText}>Program Oluştur</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.content}>
            {/* Program Header */}
            <LinearGradient colors={['#0D2E15', '#0F0F1A']} style={styles.programHeader}>
              <Text style={styles.programName}>{program.name}</Text>
              <Text style={styles.programDesc}>{program.description}</Text>
              <View style={styles.programMeta}>
                <View style={styles.metaChip}><Text style={styles.metaText}>📅 {program.days} Gün</Text></View>
                <View style={styles.metaChip}><Text style={styles.metaText}>⭐ {program.level}</Text></View>
                <View style={styles.metaChip}><Text style={styles.metaText}>🏋️ {program.schedule.reduce((a, d) => a + d.exercises.length, 0)} Hareket</Text></View>
              </View>
            </LinearGradient>

            {/* Aksiyon Butonları */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: saved ? '#1A3D20' : C.accent, borderColor: saved ? '#2A7A4E' : C.accent }]}
                onPress={saveProgram}
              >
                <Ionicons name={saved ? 'checkmark-circle' : 'bookmark-outline'} size={18} color="#FFF" />
                <Text style={styles.actionBtnText}>{saved ? 'Kaydedildi' : 'Kaydet'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#1A2E3D', borderColor: '#2A5A7A' }]}
                onPress={downloadProgram}
              >
                <Ionicons name="download-outline" size={18} color="#4AAFFF" />
                <Text style={[styles.actionBtnText, { color: '#4AAFFF' }]}>İndir</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#2E1A1A', borderColor: '#5A2A2A' }]}
                onPress={() => { setProgram(null); setSaved(false); }}
              >
                <Ionicons name="refresh-outline" size={18} color="#FF6B6B" />
                <Text style={[styles.actionBtnText, { color: '#FF6B6B' }]}>Değiştir</Text>
              </TouchableOpacity>
            </View>

            {/* Günler */}
            {program.schedule.map((day, i) => (
              <DayCard key={i} dayPlan={day} dayIndex={i} />
            ))}

            {/* İpuçları */}
            <View style={styles.tipsCard}>
              <Text style={styles.tipsTitle}>💡 Kalisteník İpuçları</Text>
              {[
                'Isınma için 5-10 dk yürüyüş veya jumping jack yap',
                'Her hareketi kontrollü ve yavaş yap — ivme değil kas çalışmalı',
                'Zorlanırsa daha az tekrar, kolaylaştırmak için daha fazla tekrar yap',
                'Barfiks için kapı barı veya park tezgahı kullanabilirsin',
                'Dips için 2 sandalye veya tahta bir masa kenarı yeterli',
              ].map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <Text style={styles.tipDot}>•</Text>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: C.text, fontSize: 20, fontWeight: '900' },
  headerSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  content: { padding: 16 },

  infoBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#2A5A34' },
  infoEmoji: { fontSize: 32 },
  infoTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 3 },
  infoSub: { color: C.sub, fontSize: 12, lineHeight: 18 },

  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12, marginTop: 8 },

  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: '#2A2A3E' },
  chipActive: { backgroundColor: 'rgba(108,99,255,0.15)', borderColor: C.accent },
  chipIcon: { fontSize: 16 },
  chipLabel: { color: C.sub, fontSize: 13, fontWeight: '600' },
  chipLabelActive: { color: C.accent },

  levelRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  levelCard: { flex: 1, alignItems: 'center', padding: 14, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: '#2A2A3E', gap: 6 },
  levelCardActive: { backgroundColor: 'rgba(108,99,255,0.12)', borderColor: C.accent },
  levelIcon: { fontSize: 24 },
  levelLabel: { color: C.sub, fontSize: 12, fontWeight: '700' },
  levelLabelActive: { color: C.accent },

  exPreviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  exPreviewChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#1A2A1E', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: '#2A4A2E' },
  exPreviewEmoji: { fontSize: 14 },
  exPreviewName: { color: C.sub, fontSize: 10, fontWeight: '600' },

  buildBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, padding: 18, marginTop: 4 },
  buildBtnText: { color: C.text, fontSize: 17, fontWeight: '800' },

  programHeader: { borderRadius: 16, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: '#2A5A34' },
  programName: { color: C.text, fontSize: 20, fontWeight: '900', marginBottom: 4 },
  programDesc: { color: C.sub, fontSize: 13, marginBottom: 12 },
  programMeta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaChip: { backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  metaText: { color: C.text, fontSize: 12, fontWeight: '600' },

  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  actionBtnText: { color: C.text, fontSize: 13, fontWeight: '700' },

  dayCard: { backgroundColor: C.card, borderRadius: 14, marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#2A2A3E' },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  dayNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.accent + '33', alignItems: 'center', justifyContent: 'center' },
  dayNumText: { color: C.accent, fontSize: 14, fontWeight: '900' },
  dayName: { color: C.text, fontSize: 14, fontWeight: '800', marginBottom: 2 },
  dayFocus: { color: C.sub, fontSize: 11 },
  exCount: { backgroundColor: '#252540', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginRight: 6 },
  exCountText: { color: C.sub, fontSize: 11 },
  dayBody: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderTopColor: '#252540' },

  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#252540' },
  exNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#252540', alignItems: 'center', justifyContent: 'center' },
  exNumText: { color: C.sub, fontSize: 10, fontWeight: '800' },
  exEmoji: { fontSize: 20, width: 28 },
  exName: { color: C.text, fontSize: 13, fontWeight: '700', marginBottom: 1 },
  exDetail: { color: C.sub, fontSize: 11 },
  diffBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, borderWidth: 1 },
  diffText: { fontSize: 9, fontWeight: '700' },

  tipsCard: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#2A2A3E' },
  tipsTitle: { color: C.text, fontSize: 14, fontWeight: '800', marginBottom: 12 },
  tipRow: { flexDirection: 'row', gap: 8, marginBottom: 7 },
  tipDot: { color: C.accent, fontSize: 16, marginTop: -2 },
  tipText: { color: C.sub, fontSize: 12, lineHeight: 18, flex: 1 },
});
