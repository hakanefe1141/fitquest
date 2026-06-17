import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, Modal, Image, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';
import { sendInstantNotification } from '../utils/notifications';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };
const RARITY_COLORS = { common: '#9E9E9E', rare: '#4FC3F7', epic: '#CE93D8', legendary: '#FFD700' };
const RARITY_NAMES = { common: 'Sıradan', rare: 'Nadir', epic: 'Destansı', legendary: 'Efsane' };

const ALL_WORKOUT_TYPES = [
  { id: 'gym', label: 'Gym', icon: '🏋️', stat: 'Güç +' },
  { id: 'running', label: 'Koşu', icon: '🏃', stat: 'Hız +' },
  { id: 'cycling', label: 'Bisiklet', icon: '🚴', stat: 'Hız +' },
  { id: 'swimming', label: 'Yüzme', icon: '🏊', stat: 'Dayanıklılık +' },
  { id: 'boxing', label: 'Boks', icon: '🥊', stat: 'Güç +' },
  { id: 'hiit', label: 'HIIT', icon: '⚡', stat: 'Hız +' },
  { id: 'basketball', label: 'Basketbol', icon: '🏀', stat: 'Hız +' },
  { id: 'football', label: 'Futbol', icon: '⚽', stat: 'Hız +' },
  { id: 'yoga', label: 'Yoga', icon: '🧘', stat: 'Dayanıklılık +' },
  { id: 'calisthenics', label: 'Kalisteník', icon: '🤸', stat: 'Güç +' },
  { id: 'home', label: 'Evde Antrenman', icon: '🏠', stat: 'Genel +' },
  { id: 'other', label: 'Diğer', icon: '💪', stat: 'Genel +' },
];

const DURATIONS = [15, 30, 45, 60, 90, 120];

// Antrenman türüne göre egzersiz önerileri
const EXERCISE_PRESETS = {
  gym: [
    'Bench Press', 'Squat', 'Deadlift', 'Shoulder Press', 'Barbell Row',
    'Incline Press', 'Leg Press', 'Romanian Deadlift', 'Lat Pulldown',
    'Cable Row', 'Dumbbell Curl', 'Skull Crusher', 'Leg Extension',
    'Leg Curl', 'Calf Raise', 'Face Pull', 'Lateral Raise', 'Chest Fly',
  ],
  calisthenics: [
    'Şınav', 'Pull-up', 'Dip', 'Squat', 'Pike Push-up',
    'Muscle-up', 'L-sit', 'Plank', 'Hollow Hold', 'Dragon Flag',
    'Pistol Squat', 'Archer Push-up', 'Australian Pull-up',
  ],
  home: [
    'Şınav', 'Squat', 'Lunge', 'Plank', 'Burpee',
    'Mountain Climber', 'Jump Squat', 'Dumbbell Curl', 'Dumbbell Press',
    'Dumbbell Row', 'Hip Thrust', 'Glute Bridge', 'Superman',
  ],
  boxing: [
    'Jab-Cross', 'Hook', 'Uppercut', 'Şınav', 'Core Rotasyon',
    'Bag Work', 'Speed Bag', 'Jump Rope', 'Squat', 'Burpee',
  ],
  hiit: [
    'Burpee', 'Jump Squat', 'Mountain Climber', 'High Knees',
    'Box Jump', 'Kettlebell Swing', 'Battle Rope', 'Sprint',
    'Thruster', 'Clean & Press',
  ],
};

// Ağırlık gerektirmeyen antrenman türleri
const CARDIO_TYPES = ['running', 'cycling', 'swimming', 'yoga', 'basketball', 'football'];
const STRENGTH_TYPES = ['gym', 'calisthenics', 'home', 'boxing', 'hiit', 'other'];

function newExercise() {
  return { id: Date.now() + Math.random(), name: '', weight: '', sets: '3', reps: '10' };
}

export default function AddWorkoutScreen() {
  const navigation = useNavigation();
  const { addWorkout, getAiSuggestion, character, preferences } = useGameStore();
  const suggestion = getAiSuggestion();
  const preferredSports = preferences?.sports || [];
  const WORKOUT_TYPES = preferredSports.length > 0
    ? [...ALL_WORKOUT_TYPES.filter(t => preferredSports.includes(t.id)), ALL_WORKOUT_TYPES.find(t => t.id === 'other')]
    : ALL_WORKOUT_TYPES;

  const [selectedType, setSelectedType] = useState(null);
  const [duration, setDuration] = useState(30);
  const [customDuration, setCustomDuration] = useState('');
  const [note, setNote] = useState('');
  const [resultModal, setResultModal] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [presetModal, setPresetModal] = useState(null); // exercise id being picked
  const [presetSearch, setPresetSearch] = useState('');

  const finalDuration = customDuration ? parseInt(customDuration) : duration;
  const BASE = { running: 1.5, gym: 2, swimming: 2, cycling: 1.2, yoga: 1, other: 1 };
  const classBonus = character.class?.bonus === selectedType ? 1.25 : 1;
  const xpPreview = selectedType ? Math.round(finalDuration * (BASE[selectedType] || 1) * 10 * classBonus) : 0;

  function applySuggestion() {
    setSelectedType(suggestion.type);
    setDuration(suggestion.duration);
  }

  function addExercise() {
    setExercises(prev => [...prev, newExercise()]);
  }

  function removeExercise(id) {
    setExercises(prev => prev.filter(e => e.id !== id));
  }

  function updateExercise(id, field, value) {
    setExercises(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  }

  function pickPreset(name) {
    if (presetModal) updateExercise(presetModal, 'name', name);
    setPresetModal(null);
    setPresetSearch('');
  }

  const presets = EXERCISE_PRESETS[selectedType] || EXERCISE_PRESETS.gym;
  const filteredPresets = presets.filter(p => p.toLowerCase().includes(presetSearch.toLowerCase()));

  function handleSave() {
    if (!selectedType) return Alert.alert('Antrenman türü seç!');
    if (!finalDuration || finalDuration < 1) return Alert.alert('Süre gir!');
    const validExercises = exercises.filter(e => e.name.trim());
    const result = addWorkout({ type: selectedType, duration: finalDuration, name: WORKOUT_TYPES.find(t => t.id === selectedType)?.label, note, exercises: validExercises });
    setResultModal(result);

    const CONGRATS = [
      `+${result.xpGained} XP kazandın! 🔥`,
      `${finalDuration} dakika antrenman tamamlandı! 💪`,
      `Harika iş! Streak'in devam ediyor. 🏆`,
    ];
    const TITLES = [
      '✅ Antrenman Kaydedildi!',
      '💪 Tebrikler, başardın!',
      '🔥 Harika antrenman!',
    ];
    const idx = Math.floor(Math.random() * CONGRATS.length);
    sendInstantNotification({
      title: TITLES[idx],
      body: CONGRATS[idx],
      data: { screen: 'MainTabs' },
    });
  }

  function handleResultClose() {
    setResultModal(null);
    navigation.goBack();
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color={C.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Antrenman Ekle</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={{ padding: 16 }}>
        {/* AI Öneri */}
        <TouchableOpacity style={styles.aiCard} onPress={applySuggestion} activeOpacity={0.8}>
          <View style={styles.aiLeft}>
            <Image source={require('../../assets/ai_robot.png')} style={styles.aiIcon} resizeMode="contain" />
            <View>
              <Text style={styles.aiLabel}>AI Öneri</Text>
              <Text style={styles.aiText}>{suggestion.reason}</Text>
            </View>
          </View>
          <View style={styles.aiRight}>
            <Text style={styles.aiType}>{WORKOUT_TYPES.find(t => t.id === suggestion.type)?.icon} {suggestion.duration}dk</Text>
            <Text style={styles.aiApply}>Uygula →</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>Antrenman Türü</Text>
        <View style={styles.typeGrid}>
          {WORKOUT_TYPES.map(t => (
            <TouchableOpacity
              key={t.id}
              style={[styles.typeCard, selectedType === t.id && styles.typeCardActive]}
              onPress={() => setSelectedType(t.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.typeIcon}>{t.icon}</Text>
              <Text style={[styles.typeLabel, selectedType === t.id && { color: C.accent }]}>{t.label}</Text>
              <Text style={styles.typeStat}>{t.stat}</Text>
              {character.class?.bonus === t.id && <Text style={styles.classBonusBadge}>+25% XP</Text>}
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Süre (dakika)</Text>
        <View style={styles.durationRow}>
          {DURATIONS.map(d => (
            <TouchableOpacity
              key={d}
              style={[styles.durationChip, duration === d && !customDuration && styles.durationChipActive]}
              onPress={() => { setDuration(d); setCustomDuration(''); }}
            >
              <Text style={[styles.durationText, duration === d && !customDuration && { color: C.accent }]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={styles.input}
          placeholder="Özel süre..."
          placeholderTextColor={C.sub}
          keyboardType="number-pad"
          value={customDuration}
          onChangeText={setCustomDuration}
        />

        {/* Egzersiz & Ağırlık Takibi */}
        {selectedType && STRENGTH_TYPES.includes(selectedType) && (
          <>
            <Text style={styles.sectionLabel}>Egzersizler & Ağırlıklar</Text>

            {exercises.map((ex, idx) => (
              <View key={ex.id} style={styles.exCard}>
                {/* Sıra + kaldır */}
                <View style={styles.exHeader}>
                  <View style={styles.exNumBadge}>
                    <Text style={styles.exNumText}>{idx + 1}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => { setPresetModal(ex.id); setPresetSearch(''); }}
                    style={styles.exNameBtn}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.exNameText, !ex.name && { color: '#555' }]}>
                      {ex.name || 'Hareket seç veya yaz...'}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#555" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => removeExercise(ex.id)} style={styles.exRemoveBtn}>
                    <Ionicons name="close-circle" size={20} color="#444" />
                  </TouchableOpacity>
                </View>

                {/* Manuel isim */}
                <TextInput
                  style={styles.exNameInput}
                  placeholder="veya kendin yaz..."
                  placeholderTextColor="#444"
                  value={ex.name}
                  onChangeText={v => updateExercise(ex.id, 'name', v)}
                />

                {/* Ağırlık / Set / Tekrar */}
                <View style={styles.exRow}>
                  <View style={styles.exField}>
                    <Text style={styles.exFieldLabel}>⚖️ Ağırlık</Text>
                    <View style={styles.exInputRow}>
                      <TextInput
                        style={styles.exInput}
                        value={ex.weight}
                        onChangeText={v => updateExercise(ex.id, 'weight', v)}
                        keyboardType="decimal-pad"
                        placeholder="0"
                        placeholderTextColor="#444"
                      />
                      <Text style={styles.exUnit}>kg</Text>
                    </View>
                  </View>

                  <View style={styles.exField}>
                    <Text style={styles.exFieldLabel}>🔢 Set</Text>
                    <View style={styles.exStepRow}>
                      <TouchableOpacity onPress={() => updateExercise(ex.id, 'sets', String(Math.max(1, parseInt(ex.sets || 1) - 1)))} style={styles.exStepBtn}>
                        <Text style={styles.exStepText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.exStepVal}>{ex.sets}</Text>
                      <TouchableOpacity onPress={() => updateExercise(ex.id, 'sets', String(Math.min(20, parseInt(ex.sets || 1) + 1)))} style={styles.exStepBtn}>
                        <Text style={styles.exStepText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.exField}>
                    <Text style={styles.exFieldLabel}>💪 Tekrar</Text>
                    <View style={styles.exStepRow}>
                      <TouchableOpacity onPress={() => updateExercise(ex.id, 'reps', String(Math.max(1, parseInt(ex.reps || 1) - 1)))} style={styles.exStepBtn}>
                        <Text style={styles.exStepText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.exStepVal}>{ex.reps}</Text>
                      <TouchableOpacity onPress={() => updateExercise(ex.id, 'reps', String(Math.min(100, parseInt(ex.reps || 1) + 1)))} style={styles.exStepBtn}>
                        <Text style={styles.exStepText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Özet etiketi */}
                {ex.name ? (
                  <Text style={styles.exSummary}>
                    {ex.sets} × {ex.reps} tekrar{ex.weight ? ` · ${ex.weight} kg` : ' · Vücut ağırlığı'}
                  </Text>
                ) : null}
              </View>
            ))}

            <TouchableOpacity onPress={addExercise} style={styles.addExBtn} activeOpacity={0.8}>
              <Ionicons name="add-circle-outline" size={20} color={C.accent} />
              <Text style={styles.addExBtnText}>Hareket Ekle</Text>
            </TouchableOpacity>
          </>
        )}

        <Text style={styles.sectionLabel}>Not (opsiyonel)</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Nasıl hissettirdi?"
          placeholderTextColor={C.sub}
          multiline
          value={note}
          onChangeText={setNote}
        />

        {selectedType && (
          <View style={styles.xpPreview}>
            <View>
              <Text style={styles.xpPreviewLabel}>Kazanacağın XP</Text>
              {character.class?.bonus === selectedType && <Text style={styles.bonusNote}>🎯 {character.class.name} bonusu aktif!</Text>}
            </View>
            <Text style={styles.xpPreviewValue}>+{xpPreview} XP</Text>
          </View>
        )}

        {/* Kronometre butonu */}
        <TouchableOpacity
          onPress={() => navigation.navigate('WorkoutTimer')}
          activeOpacity={0.85}
          style={styles.timerBtn}
        >
          <Text style={styles.timerBtnIcon}>⏱️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.timerBtnTitle}>Kronometreyle Ölç</Text>
            <Text style={styles.timerBtnSub}>Antrenmana başla, bitince otomatik kaydet</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#AAA" />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleSave} activeOpacity={0.85} style={{ marginBottom: 40 }}>
          <LinearGradient colors={['#6C63FF', '#8B5CF6']} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>Antrenmanı Kaydet 💪</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Preset Egzersiz Seçici */}
      <Modal visible={!!presetModal} transparent animationType="slide" onRequestClose={() => setPresetModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.presetSheet}>
            <View style={styles.presetHeader}>
              <Text style={styles.presetTitle}>Hareket Seç</Text>
              <TouchableOpacity onPress={() => setPresetModal(null)}>
                <Ionicons name="close" size={22} color={C.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.presetSearchBox}>
              <Ionicons name="search" size={16} color={C.sub} />
              <TextInput
                style={styles.presetSearchInput}
                placeholder="Ara..."
                placeholderTextColor="#555"
                value={presetSearch}
                onChangeText={setPresetSearch}
              />
            </View>
            <FlatList
              data={filteredPresets}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => pickPreset(item)} style={styles.presetItem}>
                  <Text style={styles.presetItemText}>{item}</Text>
                  <Ionicons name="add-circle-outline" size={18} color={C.accent} />
                </TouchableOpacity>
              )}
              style={{ maxHeight: 380 }}
            />
          </View>
        </View>
      </Modal>

      {/* Result Modal */}
      <Modal visible={!!resultModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.modal}>
            {resultModal?.leveledUp ? (
              <>
                <Text style={styles.resultEmoji}>🎉</Text>
                <Text style={styles.resultTitle}>SEVİYE ATLADIN!</Text>
                <Text style={styles.resultSub}>Seviye {resultModal && useGameStore.getState().character.level}</Text>
              </>
            ) : (
              <>
                <Text style={styles.resultEmoji}>💪</Text>
                <Text style={styles.resultTitle}>Harika!</Text>
              </>
            )}

            <Text style={styles.resultXp}>+{resultModal?.xpGained} XP</Text>

            {resultModal?.lootDrop && (
              <View style={[styles.lootCard, { borderColor: RARITY_COLORS[resultModal.lootDrop.rarity] + '88' }]}>
                <Text style={styles.lootEmoji}>🎁 Loot Düştü!</Text>
                <Text style={styles.lootIcon}>{resultModal.lootDrop.icon}</Text>
                <Text style={[styles.lootName, { color: RARITY_COLORS[resultModal.lootDrop.rarity] }]}>{resultModal.lootDrop.name}</Text>
                <Text style={styles.lootRarity}>{RARITY_NAMES[resultModal.lootDrop.rarity]}</Text>
                <Text style={styles.lootBonus}>+{resultModal.lootDrop.bonus} {resultModal.lootDrop.stat}</Text>
              </View>
            )}

            {resultModal?.newBadges?.length > 0 && (
              <View style={styles.badgesRow}>
                {resultModal.newBadges.map(b => (
                  <View key={b.id} style={styles.badgePill}>
                    <Text>{b.icon} {b.name}</Text>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity onPress={handleResultClose} style={styles.resultCloseWrap}>
              <LinearGradient colors={['#6C63FF', '#8B5CF6']} style={styles.resultClose}>
                <Text style={styles.resultCloseText}>Devam Et →</Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 55 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16 },
  title: { color: C.text, fontSize: 18, fontWeight: '800' },
  aiCard: { backgroundColor: '#1A1A2E', borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: 'rgba(108,99,255,0.4)' },
  aiLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  aiIcon: { width: 44, height: 44 },
  aiLabel: { color: C.accent, fontSize: 11, fontWeight: '700', marginBottom: 2 },
  aiText: { color: C.sub, fontSize: 12, flex: 1 },
  aiRight: { alignItems: 'flex-end' },
  aiType: { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  aiApply: { color: C.accent, fontSize: 12, fontWeight: '600' },
  sectionLabel: { color: C.sub, fontSize: 13, fontWeight: '600', marginBottom: 10, marginTop: 20, textTransform: 'uppercase', letterSpacing: 1 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  typeCard: { width: '30%', backgroundColor: C.card, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  typeCardActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.1)' },
  typeIcon: { fontSize: 26, marginBottom: 5 },
  typeLabel: { color: C.text, fontSize: 12, fontWeight: '700' },
  typeStat: { color: C.sub, fontSize: 10, marginTop: 2 },
  classBonusBadge: { backgroundColor: 'rgba(255,215,0,0.2)', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2, color: C.gold, fontSize: 9, fontWeight: '700', marginTop: 4 },
  durationRow: { flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  durationChip: { backgroundColor: C.card, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5, borderColor: 'transparent' },
  durationChipActive: { borderColor: C.accent },
  durationText: { color: C.text, fontSize: 14, fontWeight: '600' },
  input: { backgroundColor: C.card, borderRadius: 12, padding: 14, color: C.text, fontSize: 15, marginBottom: 4 },
  xpPreview: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  xpPreviewLabel: { color: C.sub, fontSize: 14 },
  bonusNote: { color: C.gold, fontSize: 11, marginTop: 3 },
  xpPreviewValue: { color: C.accent, fontSize: 24, fontWeight: '900' },
  timerBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#1A1A2E', borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1.5, borderColor: 'rgba(76,175,80,0.35)' },
  timerBtnIcon: { fontSize: 28 },
  timerBtnTitle: { color: '#FFF', fontSize: 14, fontWeight: '800', marginBottom: 2 },
  timerBtnSub: { color: '#AAA', fontSize: 11 },
  saveBtn: { borderRadius: 14, padding: 18, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: C.text, fontSize: 17, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 24 },
  modal: { borderRadius: 24, padding: 28, alignItems: 'center' },
  resultEmoji: { fontSize: 52, marginBottom: 8 },
  resultTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  resultSub: { color: C.sub, fontSize: 14, marginBottom: 8 },
  resultXp: { color: C.accent, fontSize: 32, fontWeight: '900', marginBottom: 16 },
  lootCard: { backgroundColor: '#2A2A3E', borderRadius: 16, padding: 16, alignItems: 'center', width: '100%', borderWidth: 2, marginBottom: 16 },
  lootEmoji: { color: C.gold, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  lootIcon: { fontSize: 40, marginBottom: 6 },
  lootName: { fontSize: 16, fontWeight: '800', marginBottom: 3 },
  lootRarity: { color: C.sub, fontSize: 12, marginBottom: 4 },
  lootBonus: { color: '#4CAF50', fontSize: 13, fontWeight: '700' },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 16 },
  badgePill: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  resultCloseWrap: { width: '100%' },
  resultClose: { borderRadius: 14, padding: 16, alignItems: 'center' },
  resultCloseText: { color: C.text, fontSize: 16, fontWeight: '800' },

  // Egzersiz kartı
  exCard: { backgroundColor: C.card, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(108,99,255,0.2)' },
  exHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  exNumBadge: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  exNumText: { color: '#FFF', fontSize: 12, fontWeight: '900' },
  exNameBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#252540', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  exNameText: { color: C.text, fontSize: 13, fontWeight: '700' },
  exRemoveBtn: { padding: 2 },
  exNameInput: { backgroundColor: '#1A1A30', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, color: C.text, fontSize: 13, marginBottom: 10, borderWidth: 1, borderColor: '#252540' },
  exRow: { flexDirection: 'row', gap: 8 },
  exField: { flex: 1 },
  exFieldLabel: { color: C.sub, fontSize: 10, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  exInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#252540', borderRadius: 10, paddingHorizontal: 10 },
  exInput: { flex: 1, color: C.text, fontSize: 16, fontWeight: '800', paddingVertical: 10, textAlign: 'center' },
  exUnit: { color: C.sub, fontSize: 11 },
  exStepRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#252540', borderRadius: 10 },
  exStepBtn: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  exStepText: { color: C.accent, fontSize: 20, fontWeight: '700' },
  exStepVal: { flex: 1, color: C.text, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  exSummary: { color: C.accent, fontSize: 11, fontWeight: '700', marginTop: 8, textAlign: 'center' },
  addExBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: 'rgba(108,99,255,0.4)', borderRadius: 12, paddingVertical: 13, marginBottom: 4, borderStyle: 'dashed' },
  addExBtnText: { color: C.accent, fontSize: 14, fontWeight: '700' },

  // Preset modal
  presetSheet: { backgroundColor: '#0F0F1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40, maxHeight: '65%' },
  presetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  presetTitle: { color: C.text, fontSize: 16, fontWeight: '900' },
  presetSearchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#1A1A2E', borderRadius: 12, margin: 12, paddingHorizontal: 12 },
  presetSearchInput: { flex: 1, color: C.text, paddingVertical: 10, fontSize: 14 },
  presetItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  presetItemText: { color: C.text, fontSize: 14, fontWeight: '600' },
});
