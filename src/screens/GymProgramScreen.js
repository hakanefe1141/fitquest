import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { PROGRAM_TEMPLATES, getExerciseById } from '../data/exercises';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

const GOALS = [
  { id: 'muscle', label: 'Kas Kütlesi', icon: '💪', template: 'intermediate_4day' },
  { id: 'strength', label: 'Maksimum Güç', icon: '⚡', template: 'strength_5day' },
  { id: 'general', label: 'Genel Form', icon: '🏃', template: 'beginner_3day' },
];

const LEVELS = [
  { id: 'beginner', label: 'Başlangıç', icon: '🌱', template: 'beginner_3day' },
  { id: 'intermediate', label: 'Orta', icon: '🔥', template: 'intermediate_4day' },
  { id: 'advanced', label: 'İleri', icon: '👑', template: 'strength_5day' },
];

function ExerciseRow({ exId, index }) {
  const ex = getExerciseById(exId);
  if (!ex) return null;
  return (
    <View style={styles.exRow}>
      <View style={styles.exNumWrap}><Text style={styles.exNum}>{index + 1}</Text></View>
      <Text style={styles.exEmoji}>{ex.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.exName}>{ex.name}</Text>
        <Text style={styles.exDetail}>{ex.sets} set × {ex.reps} tekrar</Text>
      </View>
      <View style={styles.exMuscleWrap}>
        <Text style={styles.exMuscle}>{ex.muscles[0]}</Text>
      </View>
    </View>
  );
}

function DayCard({ dayPlan, dayIndex }) {
  const [expanded, setExpanded] = useState(dayIndex === 0);
  return (
    <TouchableOpacity style={styles.dayCard} onPress={() => setExpanded(!expanded)} activeOpacity={0.8}>
      <View style={styles.dayHeader}>
        <View style={styles.dayNumWrap}>
          <Text style={styles.dayNum}>{dayIndex + 1}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.dayName}>{dayPlan.day}</Text>
          <Text style={styles.dayFocus}>{dayPlan.focus}</Text>
        </View>
        <View style={styles.exerciseCount}>
          <Text style={styles.exerciseCountText}>{dayPlan.exercises.length} hareket</Text>
        </View>
        <Text style={styles.expandIcon}>{expanded ? '▲' : '▼'}</Text>
      </View>
      {expanded && (
        <View style={styles.dayExercises}>
          {dayPlan.exercises.map((exId, i) => (
            <ExerciseRow key={exId} exId={exId} index={i} />
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function GymProgramScreen() {
  const { character, setSavedProgram } = useGameStore();
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [program, setProgram] = useState(null);
  const [saved, setSaved] = useState(false);

  function saveProgram() {
    setSavedProgram({ ...program, goal: selectedGoal, level: selectedLevel, savedAt: Date.now() });
    setSaved(true);
    Alert.alert('Kaydedildi!', 'Program ana sayfanda görüntülenecek.');
  }

  async function downloadProgram() {
    try {
      let text = `${program.name}\nHedef: ${program.goal}\n\n`;
      program.schedule.forEach((day, i) => {
        text += `Gün ${i + 1}: ${day.day} — ${day.focus}\n`;
        day.exercises.forEach((exId, j) => {
          const ex = getExerciseById(exId);
          if (ex) text += `  ${j + 1}. ${ex.name} — ${ex.sets} set × ${ex.reps} tekrar\n`;
        });
        text += '\n';
      });
      const path = FileSystem.documentDirectory + 'fitquest_program.txt';
      await FileSystem.writeAsStringAsync(path, text, { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(path, { mimeType: 'text/plain', dialogTitle: 'Programı Paylaş' });
    } catch (e) {
      Alert.alert('Hata', 'Program indirilemedi: ' + e.message);
    }
  }

  function generateProgram() {
    let templateKey = 'beginner_3day';
    if (selectedLevel === 'advanced' || selectedGoal === 'strength') templateKey = 'strength_5day';
    else if (selectedLevel === 'intermediate' || selectedGoal === 'muscle') templateKey = 'intermediate_4day';
    setProgram(PROGRAM_TEMPLATES[templateKey]);
  }

  const charClass = character.class;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>AI Gym Programı</Text>
          <Text style={styles.headerSub}>Seviyene ve hedefine göre özel program</Text>
        </LinearGradient>

        <View style={styles.content}>
          {!program ? (
            <>
              {charClass && (
                <View style={styles.classHint}>
                  <Text style={styles.classHintIcon}>{charClass.icon}</Text>
                  <Text style={styles.classHintText}>
                    {charClass.name} sınıfısın — sana özel program oluşturulacak!
                  </Text>
                </View>
              )}

              <Text style={styles.sectionTitle}>Hedefin Ne?</Text>
              <View style={styles.optionGrid}>
                {GOALS.map(g => (
                  <TouchableOpacity
                    key={g.id}
                    style={[styles.optionCard, selectedGoal === g.id && styles.optionCardActive]}
                    onPress={() => setSelectedGoal(g.id)}
                  >
                    <Text style={styles.optionIcon}>{g.icon}</Text>
                    <Text style={[styles.optionLabel, selectedGoal === g.id && { color: C.accent }]}>{g.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Seviye</Text>
              <View style={styles.optionGrid}>
                {LEVELS.map(l => (
                  <TouchableOpacity
                    key={l.id}
                    style={[styles.optionCard, selectedLevel === l.id && styles.optionCardActive]}
                    onPress={() => setSelectedLevel(l.id)}
                  >
                    <Text style={styles.optionIcon}>{l.icon}</Text>
                    <Text style={[styles.optionLabel, selectedLevel === l.id && { color: C.accent }]}>{l.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                onPress={generateProgram}
                disabled={!selectedGoal || !selectedLevel}
                style={{ opacity: selectedGoal && selectedLevel ? 1 : 0.4 }}
              >
                <LinearGradient colors={['#6C63FF', '#8B5CF6']} style={styles.generateBtn}>
                  <Image source={require('../../assets/ai_robot.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
                  <Text style={styles.generateBtnText}>Program Oluştur</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.programHeader}>
                <Text style={styles.programName}>{program.name}</Text>
                <Text style={styles.programGoal}>Hedef: {program.goal}</Text>
                <Text style={styles.programDays}>{program.schedule.length} günlük program</Text>
              </View>

              <View style={styles.rulesCard}>
                <Text style={styles.rulesTitle}>⚡ Program Kuralları</Text>
                {[
                  'Setler arası 60-90 saniye dinlen',
                  'Her antrenman öncesi 5 dk ısınma yap',
                  'Ağırlığı her 2 haftada %5 artır (progressive overload)',
                  'Formdan ödün verme, ağırlıktan değil',
                  'Haftada en az 7-8 saat uy',
                ].map((r, i) => (
                  <View key={i} style={styles.ruleRow}>
                    <Text style={styles.ruleDot}>•</Text>
                    <Text style={styles.ruleText}>{r}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Haftalık Program</Text>
              {program.schedule.map((day, i) => (
                <DayCard key={i} dayPlan={day} dayIndex={i} />
              ))}

              <View style={styles.actionBtns}>
                <TouchableOpacity style={[styles.actionBtn, styles.saveBtn, saved && { opacity: 0.6 }]} onPress={saveProgram} disabled={saved}>
                  <Ionicons name="bookmark" size={18} color="#FFF" />
                  <Text style={styles.actionBtnText}>{saved ? 'Kaydedildi ✓' : 'Kaydet'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.downloadBtn]} onPress={downloadProgram}>
                  <Ionicons name="download-outline" size={18} color="#FFF" />
                  <Text style={styles.actionBtnText}>İndir</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={() => { setProgram(null); setSelectedGoal(null); setSelectedLevel(null); setSaved(false); }} style={styles.resetBtn}>
                <Text style={styles.resetBtnText}>Yeni Program Oluştur</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 20, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 24, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  content: { padding: 16 },
  classHint: { backgroundColor: 'rgba(108,99,255,0.1)', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  classHintIcon: { fontSize: 24 },
  classHintText: { color: C.sub, fontSize: 13, flex: 1, lineHeight: 18 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  optionGrid: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  optionCard: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: 'transparent' },
  optionCardActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.1)' },
  optionIcon: { fontSize: 28 },
  optionLabel: { color: C.sub, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  generateBtn: { borderRadius: 16, padding: 18, alignItems: 'center', marginTop: 8, marginBottom: 20, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  generateBtnText: { color: C.text, fontSize: 17, fontWeight: '800' },
  programHeader: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(108,99,255,0.4)' },
  programName: { color: C.text, fontSize: 20, fontWeight: '900', marginBottom: 4 },
  programGoal: { color: C.accent, fontSize: 14, fontWeight: '600', marginBottom: 2 },
  programDays: { color: C.sub, fontSize: 13 },
  rulesCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  rulesTitle: { color: C.text, fontSize: 14, fontWeight: '800', marginBottom: 12 },
  ruleRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  ruleDot: { color: C.accent, fontSize: 16, width: 16 },
  ruleText: { color: C.sub, fontSize: 13, flex: 1, lineHeight: 18 },
  dayCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 10 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayNumWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  dayNum: { color: C.text, fontSize: 14, fontWeight: '900' },
  dayName: { color: C.text, fontSize: 15, fontWeight: '700' },
  dayFocus: { color: C.accent, fontSize: 12, marginTop: 2 },
  exerciseCount: { backgroundColor: '#2A2A3E', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  exerciseCountText: { color: C.sub, fontSize: 11 },
  expandIcon: { color: C.sub, fontSize: 12, marginLeft: 4 },
  dayExercises: { marginTop: 14, borderTopWidth: 1, borderTopColor: '#2A2A3E', paddingTop: 12 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  exNumWrap: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },
  exNum: { color: C.sub, fontSize: 11, fontWeight: '700' },
  exEmoji: { fontSize: 20, width: 28 },
  exName: { color: C.text, fontSize: 13, fontWeight: '700' },
  exDetail: { color: C.accent, fontSize: 11, marginTop: 2 },
  exMuscleWrap: { backgroundColor: '#2A2A3E', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  exMuscle: { color: C.sub, fontSize: 10 },
  resetBtn: { backgroundColor: '#2A2A3E', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  resetBtnText: { color: C.sub, fontSize: 15, fontWeight: '700' },
  actionBtns: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 8 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, padding: 16 },
  saveBtn: { backgroundColor: C.accent },
  downloadBtn: { backgroundColor: '#2A7A4E' },
  actionBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
