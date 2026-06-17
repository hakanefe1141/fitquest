import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Animated, Dimensions, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA', red: '#FF4444', green: '#4CAF50' };

const CHARACTER_CLASSES = [
  { id: 'warrior', name: 'Savaşçı', icon: '⚔️', desc: 'Gym ve ağırlık antrenmanlarından +%25 XP', color: '#FF6B35' },
  { id: 'runner', name: 'Koşucu', icon: '🏃', desc: 'Koşu ve kardiyo antrenmanlarından +%25 XP', color: '#4CAF50' },
  { id: 'ninja', name: 'Ninja', icon: '🥷', desc: 'Streak bonusları ikiye katlanır', color: '#9C27B0' },
  { id: 'swimmer', name: 'Yüzücü', icon: '🏊', desc: 'Uzun antrenmanlarda +%20 dayanıklılık XP', color: '#2196F3' },
];

const SPORT_OPTIONS = [
  { id: 'gym', label: 'Gym / Ağırlık', icon: '🏋️', desc: 'Kas ve güç odaklı' },
  { id: 'running', label: 'Koşu', icon: '🏃', desc: 'Kardiyo ve kondisyon' },
  { id: 'cycling', label: 'Bisiklet', icon: '🚴', desc: 'Düşük etki, yüksek kardiyo' },
  { id: 'swimming', label: 'Yüzme', icon: '🏊', desc: 'Tam vücut antrenman' },
  { id: 'boxing', label: 'Boks / Dövüş Sanatı', icon: '🥊', desc: 'Güç ve refleks' },
  { id: 'hiit', label: 'HIIT', icon: '⚡', desc: 'Hızlı yağ yakma' },
  { id: 'basketball', label: 'Basketbol', icon: '🏀', desc: 'Takım sporu' },
  { id: 'football', label: 'Futbol', icon: '⚽', desc: 'Kardiyo ve çeviklik' },
  { id: 'yoga', label: 'Yoga / Pilates', icon: '🧘', desc: 'Esneklik ve denge' },
  { id: 'calisthenics', label: 'Kalisteník', icon: '🤸', desc: 'Vücut ağırlığı, park antrenmanı' },
  { id: 'home', label: 'Evde Antrenman', icon: '🏠', desc: 'Ekipmansız ev egzersizleri' },
  { id: 'other', label: 'Diğer', icon: '💪', desc: 'Başka aktiviteler' },
];

const GOALS = [
  { id: 'muscle', label: 'Kas Kütlesi', icon: '💪', desc: 'Kas geliştirmek ve güçlenmek istiyorum', color: '#FF6B35' },
  { id: 'fat_loss', label: 'Yağ Yakmak', icon: '🔥', desc: 'Kilo vermek ve yağ oranımı düşürmek istiyorum', color: '#FF4444' },
  { id: 'endurance', label: 'Dayanıklılık', icon: '🏆', desc: 'Kondisyonumu ve dayanıklılığımı artırmak istiyorum', color: '#2196F3' },
  { id: 'general', label: 'Genel Sağlık', icon: '❤️', desc: 'Sağlıklı kalmak ve formda olmak istiyorum', color: '#4CAF50' },
];

const LEVELS = [
  { id: 'beginner', label: 'Başlangıç', icon: '🌱', desc: 'Spora yeni başlıyorum veya düzensiz yapıyorum', sessions: '30 dk / antrenman' },
  { id: 'intermediate', label: 'Orta Seviye', icon: '🔥', desc: '6 aydan fazla düzenli spor yapıyorum', sessions: '45 dk / antrenman' },
  { id: 'advanced', label: 'İleri Seviye', icon: '👑', desc: '2+ yıldır düzenli ve yoğun antrenman yapıyorum', sessions: '60+ dk / antrenman' },
];

const DAYS_OPTIONS = [3, 4, 5, 6];
const TOTAL_STEPS = 6;

function ProgressDots({ current, total }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[styles.dot, i === current && styles.dotActive, i < current && styles.dotDone]} />
      ))}
    </View>
  );
}

export default function OnboardingScreen() {
  const { completeOnboarding } = useGameStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSports, setSelectedSports] = useState([]);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [gender, setGender] = useState('male');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const fadeAnim = useRef(new Animated.Value(1)).current;

  function goNext() {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setStep(s => s + 1), 150);
  }

  function goBack() {
    if (step === 0) return;
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setStep(s => s - 1), 150);
  }

  function toggleSport(id) {
    setSelectedSports(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  }

  function handleFinish() {
    completeOnboarding(
      name.trim(),
      selectedClass,
      { sports: selectedSports, goal: selectedGoal, level: selectedLevel, daysPerWeek },
      { gender, age: parseInt(age) || null, height: parseInt(height) || null, weight: parseFloat(weight) || null }
    );
  }

  const ageNum = parseInt(age);
  const heightNum = parseInt(height);
  const weightNum = parseFloat(weight);
  const profileValid =
    ageNum >= 10 && ageNum <= 100 &&
    heightNum >= 100 && heightNum <= 250 &&
    weightNum >= 30 && weightNum <= 300;

  const canNext = [
    name.trim().length >= 2,
    !!selectedClass,
    selectedSports.length >= 1,
    !!selectedGoal,
    !!selectedLevel,
    profileValid,
  ][step];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={StyleSheet.absoluteFill} />

      <View style={styles.header}>
        {step > 0 ? (
          <TouchableOpacity onPress={goBack} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={C.sub} />
          </TouchableOpacity>
        ) : <View style={styles.backBtn} />}
        <ProgressDots current={step} total={TOTAL_STEPS} />
        <View style={styles.backBtn} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim }]}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >

            {/* STEP 0 — İsim */}
            {step === 0 && (
              <View style={styles.stepWrap}>
                <Text style={styles.stepEmoji}>👋</Text>
                <Text style={styles.stepTitle}>Merhaba, kahraman!</Text>
                <Text style={styles.stepSub}>
                  Birkaç soruda sana özel antrenman programı ve öneri hazırlayacağız.
                </Text>
                <Text style={styles.fieldLabel}>İsmin Ne?</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Adını gir..."
                  placeholderTextColor={C.sub}
                  value={name}
                  onChangeText={setName}
                  maxLength={20}
                  autoFocus
                />
                {name.length > 0 && name.length < 2 && (
                  <Text style={styles.errorText}>En az 2 karakter gir</Text>
                )}
              </View>
            )}

            {/* STEP 1 — Karakter Sınıfı */}
            {step === 1 && (
              <View style={styles.stepWrap}>
                <Text style={styles.stepEmoji}>⚔️</Text>
                <Text style={styles.stepTitle}>Kahraman Sınıfını Seç</Text>
                <Text style={styles.stepSub}>Her sınıfın farklı XP bonusları var. Favori sporuna göre seç!</Text>
                <View style={styles.classGrid}>
                  {CHARACTER_CLASSES.map(cls => (
                    <TouchableOpacity
                      key={cls.id}
                      style={[styles.classCard, selectedClass === cls.id && { borderColor: cls.color, backgroundColor: cls.color + '15' }]}
                      onPress={() => setSelectedClass(cls.id)}
                      activeOpacity={0.8}
                    >
                      {selectedClass === cls.id && (
                        <View style={[styles.selectedBadge, { backgroundColor: cls.color }]}>
                          <Ionicons name="checkmark" size={12} color="#FFF" />
                        </View>
                      )}
                      <Text style={styles.classIcon}>{cls.icon}</Text>
                      <Text style={[styles.className, selectedClass === cls.id && { color: cls.color }]}>{cls.name}</Text>
                      <Text style={styles.classDesc}>{cls.desc}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* STEP 2 — Spor Seçimi */}
            {step === 2 && (
              <View style={styles.stepWrap}>
                <Text style={styles.stepEmoji}>🏆</Text>
                <Text style={styles.stepTitle}>Hangi Sporları Seviyorsun?</Text>
                <Text style={styles.stepSub}>
                  İstediğin kadar seç. AI önerileri ve programlar sadece seçtiklerinden oluşacak.
                </Text>
                <View style={styles.sportsGrid}>
                  {SPORT_OPTIONS.map(sport => {
                    const selected = selectedSports.includes(sport.id);
                    return (
                      <TouchableOpacity
                        key={sport.id}
                        style={[styles.sportCard, selected && styles.sportCardActive]}
                        onPress={() => toggleSport(sport.id)}
                        activeOpacity={0.8}
                      >
                        {selected && (
                          <View style={styles.sportCheck}>
                            <Ionicons name="checkmark" size={11} color="#FFF" />
                          </View>
                        )}
                        <Text style={styles.sportIcon}>{sport.icon}</Text>
                        <Text style={[styles.sportLabel, selected && { color: C.accent }]}>{sport.label}</Text>
                        <Text style={styles.sportDesc}>{sport.desc}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {selectedSports.length > 0 && (
                  <Text style={styles.selectedCount}>{selectedSports.length} spor seçildi ✓</Text>
                )}
              </View>
            )}

            {/* STEP 3 — Hedef */}
            {step === 3 && (
              <View style={styles.stepWrap}>
                <Text style={styles.stepEmoji}>🎯</Text>
                <Text style={styles.stepTitle}>Hedefin Ne?</Text>
                <Text style={styles.stepSub}>AI antrenman önerilerini hedefine göre kişiselleştirecek.</Text>
                {GOALS.map(goal => (
                  <TouchableOpacity
                    key={goal.id}
                    style={[styles.goalCard, selectedGoal === goal.id && { borderColor: goal.color, backgroundColor: goal.color + '12' }]}
                    onPress={() => setSelectedGoal(goal.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.goalIcon}>{goal.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.goalLabel, selectedGoal === goal.id && { color: goal.color }]}>{goal.label}</Text>
                      <Text style={styles.goalDesc}>{goal.desc}</Text>
                    </View>
                    {selectedGoal === goal.id && <Ionicons name="checkmark-circle" size={22} color={goal.color} />}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* STEP 4 — Seviye + Gün */}
            {step === 4 && (
              <View style={styles.stepWrap}>
                <Text style={styles.stepEmoji}>📊</Text>
                <Text style={styles.stepTitle}>Spor Deneyimin?</Text>
                <Text style={styles.stepSub}>Program zorluğu ve antrenman süreleri buna göre ayarlanacak.</Text>

                {LEVELS.map(lvl => (
                  <TouchableOpacity
                    key={lvl.id}
                    style={[styles.levelCard, selectedLevel === lvl.id && styles.levelCardActive]}
                    onPress={() => setSelectedLevel(lvl.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.levelIcon}>{lvl.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.levelLabel, selectedLevel === lvl.id && { color: C.accent }]}>{lvl.label}</Text>
                      <Text style={styles.levelDesc}>{lvl.desc}</Text>
                      <Text style={styles.levelSessions}>{lvl.sessions}</Text>
                    </View>
                    {selectedLevel === lvl.id && <Ionicons name="checkmark-circle" size={22} color={C.accent} />}
                  </TouchableOpacity>
                ))}

                <Text style={[styles.fieldLabel, { marginTop: 24 }]}>Haftada Kaç Gün?</Text>
                <View style={styles.daysRow}>
                  {DAYS_OPTIONS.map(d => (
                    <TouchableOpacity
                      key={d}
                      style={[styles.dayBtn, daysPerWeek === d && styles.dayBtnActive]}
                      onPress={() => setDaysPerWeek(d)}
                    >
                      <Text style={[styles.dayBtnText, daysPerWeek === d && { color: C.accent }]}>{d} Gün</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* STEP 5 — Vücut Ölçüleri */}
            {step === 5 && (
              <View style={styles.stepWrap}>
                <Text style={styles.stepEmoji}>📏</Text>
                <Text style={styles.stepTitle}>Vücut Bilgilerin</Text>
                <Text style={styles.stepSub}>
                  Gerçek kalori yakımını hesaplamak için kullanılır. Kimseyle paylaşılmaz.
                </Text>

                {/* Cinsiyet */}
                <Text style={styles.fieldLabel}>Cinsiyet</Text>
                <View style={styles.genderRow}>
                  <TouchableOpacity
                    style={[styles.genderBtn, gender === 'male' && styles.genderBtnActive]}
                    onPress={() => setGender('male')}
                  >
                    <Text style={styles.genderIcon}>👨</Text>
                    <Text style={[styles.genderLabel, gender === 'male' && { color: C.accent }]}>Erkek</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.genderBtn, gender === 'female' && styles.genderBtnActive]}
                    onPress={() => setGender('female')}
                  >
                    <Text style={styles.genderIcon}>👩</Text>
                    <Text style={[styles.genderLabel, gender === 'female' && { color: '#FF6584' }]}>Kadın</Text>
                  </TouchableOpacity>
                </View>

                {/* Yaş */}
                <Text style={[styles.fieldLabel, { marginTop: 20 }]}>Yaş</Text>
                <View style={styles.measureRow}>
                  <TextInput
                    style={styles.measureInput}
                    placeholder="25"
                    placeholderTextColor={C.sub}
                    keyboardType="number-pad"
                    value={age}
                    onChangeText={setAge}
                    maxLength={3}
                  />
                  <View style={styles.measureUnit}><Text style={styles.measureUnitText}>yaş</Text></View>
                </View>

                {/* Boy */}
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Boy</Text>
                <View style={styles.measureRow}>
                  <TextInput
                    style={styles.measureInput}
                    placeholder="175"
                    placeholderTextColor={C.sub}
                    keyboardType="number-pad"
                    value={height}
                    onChangeText={setHeight}
                    maxLength={3}
                  />
                  <View style={styles.measureUnit}><Text style={styles.measureUnitText}>cm</Text></View>
                </View>

                {/* Kilo */}
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Kilo</Text>
                <View style={styles.measureRow}>
                  <TextInput
                    style={styles.measureInput}
                    placeholder="75"
                    placeholderTextColor={C.sub}
                    keyboardType="decimal-pad"
                    value={weight}
                    onChangeText={setWeight}
                    maxLength={5}
                  />
                  <View style={styles.measureUnit}><Text style={styles.measureUnitText}>kg</Text></View>
                </View>

                {/* BMI önizleme */}
                {profileValid && (
                  <View style={styles.bmiCard}>
                    <Text style={styles.bmiLabel}>Vücut Kitle İndeksi (BMI)</Text>
                    <Text style={styles.bmiValue}>
                      {(weightNum / ((heightNum / 100) ** 2)).toFixed(1)}
                    </Text>
                    <Text style={styles.bmiNote}>
                      {(() => {
                        const bmi = weightNum / ((heightNum / 100) ** 2);
                        if (bmi < 18.5) return '📉 Zayıf';
                        if (bmi < 25) return '✅ Normal kilolu';
                        if (bmi < 30) return '⚠️ Fazla kilolu';
                        return '🔴 Obez';
                      })()}
                    </Text>
                  </View>
                )}

                {!profileValid && (age || height || weight) && (
                  <Text style={styles.errorText}>Geçerli değerler gir (Yaş: 10-100, Boy: 100-250 cm, Kilo: 30-300 kg)</Text>
                )}
              </View>
            )}

          </ScrollView>

          <View style={styles.ctaWrap}>
            <TouchableOpacity
              disabled={!canNext}
              onPress={step === TOTAL_STEPS - 1 ? handleFinish : goNext}
              style={{ opacity: canNext ? 1 : 0.35 }}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#6C63FF', '#8B5CF6']}
                style={styles.ctaBtn}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              >
                <Text style={styles.ctaBtnText}>
                  {step === TOTAL_STEPS - 1 ? '🚀 Maceraya Başla!' : 'Devam Et'}
                </Text>
                {step < TOTAL_STEPS - 1 && <Ionicons name="arrow-forward" size={20} color="#FFF" />}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 55, paddingBottom: 8 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2A2A3E' },
  dotActive: { width: 24, backgroundColor: C.accent },
  dotDone: { backgroundColor: C.accent + '66' },
  scroll: { padding: 20, paddingBottom: 16 },
  stepWrap: { alignItems: 'center' },
  stepEmoji: { fontSize: 56, marginBottom: 16, marginTop: 8 },
  stepTitle: { color: C.text, fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 10, lineHeight: 30 },
  stepSub: { color: C.sub, fontSize: 14, textAlign: 'center', lineHeight: 21, marginBottom: 28, paddingHorizontal: 8 },
  fieldLabel: { color: C.text, fontSize: 15, fontWeight: '700', marginBottom: 12, alignSelf: 'flex-start' },
  textInput: { width: '100%', backgroundColor: C.card, borderRadius: 16, padding: 18, color: C.text, fontSize: 18, fontWeight: '700', borderWidth: 1.5, borderColor: '#2A2A3E' },
  errorText: { color: C.red, fontSize: 12, marginTop: 6, alignSelf: 'flex-start' },
  classGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, width: '100%' },
  classCard: { width: '47%', backgroundColor: C.card, borderRadius: 18, padding: 16, alignItems: 'center', borderWidth: 2, borderColor: 'transparent', gap: 6, position: 'relative' },
  classIcon: { fontSize: 36 },
  className: { color: C.text, fontSize: 15, fontWeight: '800' },
  classDesc: { color: C.sub, fontSize: 11, textAlign: 'center', lineHeight: 16 },
  selectedBadge: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sportsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: '100%' },
  sportCard: { width: '47%', backgroundColor: C.card, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: 'transparent', gap: 4, position: 'relative' },
  sportCardActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.12)' },
  sportIcon: { fontSize: 26 },
  sportLabel: { color: C.text, fontSize: 13, fontWeight: '700' },
  sportDesc: { color: C.sub, fontSize: 11 },
  sportCheck: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  selectedCount: { color: C.accent, fontSize: 13, fontWeight: '700', marginTop: 14, alignSelf: 'flex-start' },
  goalCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 18, padding: 18, marginBottom: 10, borderWidth: 2, borderColor: 'transparent', width: '100%' },
  goalIcon: { fontSize: 32 },
  goalLabel: { color: C.text, fontSize: 16, fontWeight: '800', marginBottom: 3 },
  goalDesc: { color: C.sub, fontSize: 12, lineHeight: 17 },
  levelCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 18, padding: 18, marginBottom: 10, borderWidth: 2, borderColor: 'transparent', width: '100%' },
  levelCardActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.10)' },
  levelIcon: { fontSize: 28 },
  levelLabel: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 2 },
  levelDesc: { color: C.sub, fontSize: 12, lineHeight: 17, marginBottom: 3 },
  levelSessions: { color: C.accent, fontSize: 11, fontWeight: '700' },
  daysRow: { flexDirection: 'row', gap: 10, width: '100%' },
  dayBtn: { flex: 1, backgroundColor: C.card, borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  dayBtnActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.12)' },
  dayBtnText: { color: C.sub, fontSize: 14, fontWeight: '700' },
  ctaWrap: { padding: 20, paddingBottom: 36 },
  ctaBtn: { borderRadius: 18, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  ctaBtnText: { color: C.text, fontSize: 18, fontWeight: '900' },
  genderRow: { flexDirection: 'row', gap: 12, width: '100%' },
  genderBtn: { flex: 1, backgroundColor: C.card, borderRadius: 16, paddingVertical: 16, alignItems: 'center', gap: 6, borderWidth: 2, borderColor: 'transparent' },
  genderBtnActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.12)' },
  genderIcon: { fontSize: 30 },
  genderLabel: { color: C.sub, fontSize: 15, fontWeight: '700' },
  measureRow: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%' },
  measureInput: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 16, color: C.text, fontSize: 22, fontWeight: '800', borderWidth: 1.5, borderColor: '#2A2A3E', textAlign: 'center' },
  measureUnit: { backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 16, borderWidth: 1.5, borderColor: '#2A2A3E' },
  measureUnitText: { color: C.sub, fontSize: 15, fontWeight: '700' },
  bmiCard: { marginTop: 20, backgroundColor: 'rgba(108,99,255,0.12)', borderRadius: 16, padding: 16, width: '100%', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  bmiLabel: { color: C.sub, fontSize: 12, marginBottom: 4 },
  bmiValue: { color: C.accent, fontSize: 32, fontWeight: '900', marginBottom: 4 },
  bmiNote: { color: C.text, fontSize: 13, fontWeight: '700' },
});
