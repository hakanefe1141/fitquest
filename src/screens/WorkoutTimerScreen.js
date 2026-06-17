import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Modal, Animated, Dimensions, Vibration, TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const RING       = width * 0.72;
const RING_INNER = RING - 28;

const C = {
  bg: '#080810', accent: '#6C63FF', green: '#00E676',
  orange: '#FF9800', red: '#FF4444', gold: '#FFD700',
  text: '#FFF', sub: 'rgba(255,255,255,0.45)', dim: 'rgba(255,255,255,0.1)',
};

// MET değerleri → gerçek kalori hesabı
const MET = {
  gym: 5.0, running: 9.8, swimming: 8.0, cycling: 7.5,
  boxing: 10.0, hiit: 10.3, basketball: 7.5, football: 8.0,
  yoga: 3.0, other: 5.0,
};
function calcCalPerMin(type, weightKg) {
  return ((MET[type] || 5.0) * (weightKg || 70) * 3.5) / 200;
}

const ALL_TYPES = [
  { id: 'gym',        label: 'Gym',       icon: '🏋️',  femaleIcon: '🏋️‍♀️', xpRate: 2.0 },
  { id: 'running',    label: 'Koşu',      icon: '🏃',  femaleIcon: '🏃‍♀️', xpRate: 1.5 },
  { id: 'swimming',   label: 'Yüzme',     icon: '🏊',  femaleIcon: '🏊‍♀️', xpRate: 2.0 },
  { id: 'cycling',    label: 'Bisiklet',  icon: '🚴',  femaleIcon: '🚴‍♀️', xpRate: 1.2 },
  { id: 'boxing',     label: 'Boks',      icon: '🥊',  femaleIcon: '🥊',   xpRate: 2.2 },
  { id: 'hiit',       label: 'HIIT',      icon: '⚡',  femaleIcon: '⚡',   xpRate: 2.5 },
  { id: 'basketball', label: 'Basketbol', icon: '🏀',  femaleIcon: '🏀',   xpRate: 1.5 },
  { id: 'football',   label: 'Futbol',    icon: '⚽',  femaleIcon: '⚽',   xpRate: 1.5 },
  { id: 'yoga',       label: 'Yoga',      icon: '🧘',  femaleIcon: '🧘‍♀️', xpRate: 1.0 },
  { id: 'other',      label: 'Diğer',     icon: '💪',  femaleIcon: '💪',   xpRate: 1.0 },
];

function pad(n) { return String(n).padStart(2, '0'); }
function fmt(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

// ──────────────────────────────────────────────────────────────
// Ana ekran
// ──────────────────────────────────────────────────────────────
export default function WorkoutTimerScreen() {
  const navigation = useNavigation();
  const { addWorkout, preferences, profile } = useGameStore();

  const isFemale = profile?.gender === 'female';
  const preferred = preferences?.sports || [];
  const TYPES = preferred.length > 0
    ? [...ALL_TYPES.filter(t => preferred.includes(t.id)), ALL_TYPES.find(t => t.id === 'other')].filter(Boolean)
    : ALL_TYPES;

  const [sel, setSel]     = useState(preferred[0] || 'gym');
  const [status, setStatus] = useState('idle');
  const [elapsed, setElap]  = useState(0);
  const [laps, setLaps]     = useState([]);
  const [modal, setModal]   = useState(false);

  // Set takibi
  const [setMode, setSetMode]           = useState(false);
  const [exName, setExName]             = useState('');
  const [targetSets, setTargetSets]     = useState(3);
  const [completedSets, setCompletedSets] = useState(0);
  const [restActive, setRestActive]     = useState(false);
  const [restDuration, setRestDuration] = useState(90);
  const [restLeft, setRestLeft]         = useState(90);
  const [setLog, setSetLog]             = useState([]);
  const restRef = useRef(null);

  const intervalRef = useRef(null);
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const glowAnim    = useRef(new Animated.Value(0)).current;

  const type = TYPES.find(t => t.id === sel) || TYPES[0];
  const typeIcon = isFemale ? (type?.femaleIcon || type?.icon) : type?.icon;
  const mins = Math.floor(elapsed / 60);
  const xp   = Math.round(mins * (type?.xpRate || 1) * 10);
  const calPerMin = calcCalPerMin(sel, profile?.weight);
  const cal  = Math.round(mins * calPerMin);

  useEffect(() => {
    if (status === 'running') {
      intervalRef.current = setInterval(() => setElap(e => e + 1), 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [status]);

  useEffect(() => {
    let loop;
    if (status === 'running') {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 1000, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.00, duration: 1000, useNativeDriver: true }),
        ])
      );
      loop.start();
      Animated.timing(glowAnim, { toValue: 1, duration: 400, useNativeDriver: false }).start();
    } else {
      pulseAnim.setValue(1);
      Animated.timing(glowAnim, { toValue: 0, duration: 300, useNativeDriver: false }).start();
    }
    return () => loop?.stop();
  }, [status]);

  // Rest timer
  useEffect(() => {
    if (restActive) {
      setRestLeft(restDuration);
      restRef.current = setInterval(() => {
        setRestLeft(prev => {
          if (prev <= 1) {
            clearInterval(restRef.current);
            setRestActive(false);
            Vibration.vibrate([0, 300, 100, 300]);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(restRef.current);
    }
    return () => clearInterval(restRef.current);
  }, [restActive]);

  function completeSet() {
    const newCount = completedSets + 1;
    setCompletedSets(newCount);
    setSetLog(prev => [...prev, { name: exName || 'Egzersiz', setNum: newCount, time: elapsed }]);
    if (newCount < targetSets) {
      setRestActive(true);
    } else {
      Vibration.vibrate([0, 200, 100, 200, 100, 400]);
      Alert.alert('🎉 Tüm Setler Tamamlandı!', `${exName || 'Egzersiz'}: ${targetSets} set bitti!`, [
        { text: 'Devam', onPress: () => { setCompletedSets(0); setRestActive(false); } },
      ]);
    }
  }

  function skipRest() {
    clearInterval(restRef.current);
    setRestActive(false);
  }

  function reset() {
    setStatus('idle'); setElap(0); setLaps([]);
    setCompletedSets(0); setRestActive(false); setSetLog([]);
  }

  function stop() {
    if (elapsed < 60) {
      Alert.alert('Çok kısa!', 'En az 1 dakika olmalı.', [
        { text: 'Devam Et', onPress: () => setStatus('running') },
        { text: 'Sıfırla', style: 'destructive', onPress: reset },
      ]);
      return;
    }
    setStatus('paused');
    setModal(true);
  }

  function save() {
    const res = addWorkout({ type: sel, duration: Math.round(elapsed / 60), name: type?.label });
    setModal(false);
    Alert.alert(
      '🎉 Kaydedildi!',
      `+${res.xpGained} XP${res.leveledUp ? '\n⬆️ Seviye Atladın!' : ''}${res.lootDrop ? `\n🎁 ${res.lootDrop.name}` : ''}`,
      [{ text: 'Harika!', onPress: () => { reset(); navigation.goBack(); } }]
    );
  }

  const ringColor  = status === 'running' ? C.accent : status === 'paused' ? C.orange : C.dim;
  const glowOpacity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] });

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={
          status === 'running' ? ['#0A0817', '#0D0A1F', '#080810']
          : status === 'paused' ? ['#100A00', '#1A1000', '#080810']
          : ['#080810', '#0A0A14', '#080810']
        }
        style={StyleSheet.absoluteFill}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (status === 'running') {
              Alert.alert('Antrenman devam ediyor', 'Çıkmak istiyor musun?', [
                { text: 'Hayır' },
                { text: 'Evet, Çık', style: 'destructive', onPress: () => { reset(); navigation.goBack(); } },
              ]);
            } else navigation.goBack();
          }}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kronometre</Text>
        {elapsed > 0
          ? <TouchableOpacity onPress={reset} style={styles.resetBtn}>
              <Text style={styles.resetText}>Sıfırla</Text>
            </TouchableOpacity>
          : <View style={{ width: 64 }} />
        }
      </View>

      {/* Spor türü şeridi — sadece idle */}
      {status === 'idle' && (
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          style={styles.typeBar} contentContainerStyle={styles.typeBarContent}
        >
          {TYPES.map(t => {
            const tIcon = isFemale ? (t.femaleIcon || t.icon) : t.icon;
            return (
              <TouchableOpacity
                key={t.id} onPress={() => setSel(t.id)}
                style={[styles.typeChip, sel === t.id && styles.typeChipOn]}
              >
                <Text style={styles.typeEmoji}>{tIcon}</Text>
                <Text style={[styles.typeLabel, sel === t.id && { color: C.accent }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Halka */}
      <View style={styles.center}>
        <Animated.View style={[styles.glowRing, { opacity: glowOpacity, borderColor: C.accent }]} />
        <Animated.View style={[styles.outerRing, { borderColor: ringColor, transform: [{ scale: pulseAnim }] }]}>
          <LinearGradient
            colors={
              status === 'running' ? ['#100E1F', '#0A0817']
              : status === 'paused' ? ['#1A1000', '#0F0A00']
              : ['#0E0E1A', '#080810']
            }
            style={styles.innerCircle}
          >
            <Text style={styles.sportEmoji}>{typeIcon}</Text>
            <Text style={[
              styles.timeText,
              status === 'running' && { color: '#E8E4FF' },
              status === 'paused'  && { color: '#FFB347' },
            ]}>
              {fmt(elapsed)}
            </Text>
            <Text style={styles.statusText}>
              {status === 'idle' ? type?.label || 'Hazır'
               : status === 'running' ? 'Devam ediyor'
               : 'Duraklatıldı'}
            </Text>
          </LinearGradient>
        </Animated.View>
      </View>

      {/* Alt bilgi alanı */}
      <View style={styles.infoArea}>
        {elapsed > 0 ? (
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statVal}>{mins}</Text>
              <Text style={styles.statLbl}>dakika</Text>
            </View>
            <View style={styles.statDiv} />
            <View style={styles.stat}>
              <Text style={[styles.statVal, { color: C.accent }]}>~{xp}</Text>
              <Text style={styles.statLbl}>XP</Text>
            </View>
            <View style={styles.statDiv} />
            <View style={styles.stat}>
              <Text style={[styles.statVal, { color: C.gold }]}>{cal}</Text>
              <Text style={styles.statLbl}>{profile?.weight ? 'kcal' : '~kcal'}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.statsRowPlaceholder} />
        )}

        {laps.length > 0 && (
          <View style={styles.lapsBox}>
            {[...laps].reverse().slice(0, 3).map((l, ri) => {
              const i = laps.length - 1 - ri;
              const prev = i > 0 ? laps[i - 1] : 0;
              return (
                <View key={i} style={styles.lapRow}>
                  <Text style={styles.lapN}>Tur {i + 1}</Text>
                  <Text style={styles.lapSplit}>+{fmt(l - prev)}</Text>
                  <Text style={styles.lapTotal}>{fmt(l)}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Set Takibi Paneli */}
      {status === 'running' && (
        <View style={styles.setPanel}>
          {!setMode ? (
            <TouchableOpacity style={styles.setModeBtn} onPress={() => setSetMode(true)}>
              <Ionicons name="barbell-outline" size={16} color={C.accent} />
              <Text style={styles.setModeBtnText}>Set Takibini Aç</Text>
            </TouchableOpacity>
          ) : (
            <>
              {/* Rest Timer */}
              {restActive ? (
                <View style={styles.restBox}>
                  <Text style={styles.restLabel}>Dinlenme</Text>
                  <Text style={styles.restCount}>{restLeft}s</Text>
                  <View style={styles.restBar}>
                    <View style={[styles.restBarFill, { width: `${(restLeft / restDuration) * 100}%` }]} />
                  </View>
                  <TouchableOpacity onPress={skipRest} style={styles.skipBtn}>
                    <Text style={styles.skipBtnText}>Geç →</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.setTrackerBox}>
                  {/* Egzersiz adı */}
                  <TextInput
                    style={styles.exInput}
                    value={exName}
                    onChangeText={setExName}
                    placeholder="Egzersiz adı (isteğe bağlı)"
                    placeholderTextColor="rgba(255,255,255,0.25)"
                  />
                  {/* Set hedefi */}
                  <View style={styles.setTargetRow}>
                    <Text style={styles.setTargetLabel}>Hedef Set:</Text>
                    {[2, 3, 4, 5, 6].map(n => (
                      <TouchableOpacity
                        key={n}
                        style={[styles.setNumBtn, targetSets === n && styles.setNumBtnActive]}
                        onPress={() => setTargetSets(n)}
                      >
                        <Text style={[styles.setNumText, targetSets === n && { color: C.accent }]}>{n}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {/* Set ilerleme */}
                  <View style={styles.setProgressRow}>
                    {Array.from({ length: targetSets }).map((_, i) => (
                      <View key={i} style={[styles.setDot, i < completedSets && styles.setDotDone]} />
                    ))}
                  </View>
                  <Text style={styles.setCountText}>{completedSets}/{targetSets} set</Text>
                  {/* Dinlenme süresi */}
                  <View style={styles.restDurRow}>
                    <Text style={styles.restDurLabel}>Dinlenme:</Text>
                    {[60, 90, 120, 180].map(s => (
                      <TouchableOpacity
                        key={s}
                        style={[styles.restDurBtn, restDuration === s && styles.restDurBtnActive]}
                        onPress={() => setRestDuration(s)}
                      >
                        <Text style={[styles.restDurText, restDuration === s && { color: C.green }]}>{s}s</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {/* Set tamamla */}
                  <TouchableOpacity style={styles.completeSetBtn} onPress={completeSet}>
                    <Ionicons name="checkmark-circle" size={18} color="#000" />
                    <Text style={styles.completeSetText}>Set Tamamlandı</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>
      )}

      {/* Kontroller */}
      <View style={styles.controls}>
        {status === 'idle' && (
          <TouchableOpacity onPress={() => setStatus('running')} activeOpacity={0.85}>
            <LinearGradient colors={[C.green, '#00C853']} style={styles.mainBtn}>
              <Ionicons name="play" size={32} color="#000" />
              <Text style={[styles.mainBtnLbl, { color: '#000' }]}>Başlat</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {status === 'running' && (
          <View style={styles.btnRow}>
            <TouchableOpacity onPress={() => setLaps(l => [...l, elapsed])} style={styles.sideWrap}>
              <View style={[styles.sideBtn, { borderColor: C.gold }]}>
                <Ionicons name="flag-outline" size={22} color={C.gold} />
              </View>
              <Text style={[styles.sideLbl, { color: C.gold }]}>Tur</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setStatus('paused')} activeOpacity={0.85}>
              <LinearGradient colors={[C.orange, '#E65100']} style={styles.mainBtn}>
                <Ionicons name="pause" size={32} color="#FFF" />
                <Text style={styles.mainBtnLbl}>Duraklat</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={stop} style={styles.sideWrap}>
              <View style={[styles.sideBtn, { borderColor: C.red }]}>
                <Ionicons name="stop-outline" size={22} color={C.red} />
              </View>
              <Text style={[styles.sideLbl, { color: C.red }]}>Bitir</Text>
            </TouchableOpacity>
          </View>
        )}

        {status === 'paused' && (
          <View style={styles.btnRow}>
            <TouchableOpacity onPress={reset} style={styles.sideWrap}>
              <View style={[styles.sideBtn, { borderColor: C.sub }]}>
                <Ionicons name="refresh-outline" size={22} color={C.sub} />
              </View>
              <Text style={styles.sideLbl}>Sıfırla</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setStatus('running')} activeOpacity={0.85}>
              <LinearGradient colors={[C.accent, '#8B5CF6']} style={styles.mainBtn}>
                <Ionicons name="play" size={32} color="#FFF" />
                <Text style={styles.mainBtnLbl}>Devam</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={stop} style={styles.sideWrap}>
              <View style={[styles.sideBtn, { borderColor: C.green }]}>
                <Ionicons name="checkmark-outline" size={22} color={C.green} />
              </View>
              <Text style={[styles.sideLbl, { color: C.green }]}>Bitir</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Kaydet Modal */}
      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => { setModal(false); setStatus('paused'); }}>
        <View style={styles.modalBg}>
          <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.modalBox}>
            <Text style={styles.modalEmoji}>{typeIcon}</Text>
            <Text style={styles.modalTitle}>Antrenman Bitti!</Text>
            <Text style={styles.modalTime}>{fmt(elapsed)}</Text>
            <Text style={styles.modalSub}>{mins} dakika · {type?.label}</Text>

            {setLog.length > 0 && (
              <View style={{ width: '100%', backgroundColor: C.dim, borderRadius: 12, padding: 12, marginBottom: 12 }}>
                <Text style={{ color: C.sub, fontSize: 11, marginBottom: 6, fontWeight: '700' }}>TAMAMLANAN SETLER</Text>
                {Object.entries(setLog.reduce((acc, s) => { acc[s.name] = (acc[s.name] || 0) + 1; return acc; }, {})).map(([name, count]) => (
                  <Text key={name} style={{ color: C.text, fontSize: 13, marginBottom: 3 }}>• {name}: {count} set</Text>
                ))}
              </View>
            )}

            <View style={styles.modalStats}>
              <View style={styles.mStat}>
                <Text style={[styles.mStatVal, { color: C.accent }]}>~{xp}</Text>
                <Text style={styles.mStatLbl}>XP</Text>
              </View>
              <View style={styles.mStat}>
                <Text style={[styles.mStatVal, { color: C.gold }]}>{cal}</Text>
                <Text style={styles.mStatLbl}>{profile?.weight ? 'kcal' : '~kcal'}</Text>
              </View>
              {laps.length > 0 && (
                <View style={styles.mStat}>
                  <Text style={[styles.mStatVal, { color: C.green }]}>{laps.length}</Text>
                  <Text style={styles.mStatLbl}>Tur</Text>
                </View>
              )}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.discardBtn} onPress={() => { setModal(false); setStatus('paused'); }}>
                <Text style={styles.discardLbl}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={save} style={{ flex: 1 }}>
                <LinearGradient colors={[C.green, '#00C853']} style={styles.saveBtn}>
                  <Text style={styles.saveLbl}>Kaydet & XP Kazan</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: C.bg },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 56, paddingBottom: 8 },
  backBtn:     { width: 40, height: 40, borderRadius: 20, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: C.text, fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },
  resetBtn:    { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, backgroundColor: C.dim },
  resetText:   { color: C.sub, fontSize: 13, fontWeight: '700' },

  typeBar:        { flexGrow: 0, marginTop: 4 },
  typeBarContent: { paddingHorizontal: 20, gap: 8 },
  typeChip:       { alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, backgroundColor: C.dim, borderWidth: 1.5, borderColor: 'transparent' },
  typeChipOn:     { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.14)' },
  typeEmoji:      { fontSize: 20, marginBottom: 3 },
  typeLabel:      { color: C.sub, fontSize: 11, fontWeight: '700' },

  center:      { height: RING + 60, alignItems: 'center', justifyContent: 'center' },
  glowRing:    { position: 'absolute', width: RING + 40, height: RING + 40, borderRadius: (RING + 40) / 2, borderWidth: 1 },
  outerRing:   { width: RING, height: RING, borderRadius: RING / 2, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  innerCircle: { width: RING_INNER, height: RING_INNER, borderRadius: RING_INNER / 2, alignItems: 'center', justifyContent: 'center', gap: 2 },
  sportEmoji:  { fontSize: 40, marginBottom: 6 },
  timeText:    { color: 'rgba(255,255,255,0.85)', fontSize: 54, fontWeight: '200', letterSpacing: 2, marginBottom: 4 },
  statusText:  { color: C.sub, fontSize: 13, fontWeight: '600', letterSpacing: 1 },

  infoArea:            { height: 140, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 24 },
  statsRow:            { flexDirection: 'row', alignItems: 'center', backgroundColor: C.dim, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 28, width: '100%' },
  statsRowPlaceholder: { height: 56 },
  stat:        { flex: 1, alignItems: 'center' },
  statVal:     { color: C.text, fontSize: 20, fontWeight: '800' },
  statLbl:     { color: C.sub, fontSize: 10, marginTop: 2 },
  statDiv:     { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.08)' },
  lapsBox:     { marginTop: 10, width: '100%', backgroundColor: C.dim, borderRadius: 12, padding: 10 },
  lapRow:      { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  lapN:        { color: C.sub, fontSize: 12, width: 52 },
  lapSplit:    { flex: 1, color: C.accent, fontSize: 12, fontWeight: '600' },
  lapTotal:    { color: C.text, fontSize: 12, fontWeight: '700' },

  controls:    { flex: 1, justifyContent: 'flex-end', paddingBottom: 44, paddingHorizontal: 32, alignItems: 'center' },
  btnRow:      { flexDirection: 'row', alignItems: 'center', gap: 32 },
  mainBtn:     { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', gap: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 12 },
  mainBtnLbl:  { color: '#FFF', fontSize: 12, fontWeight: '800' },
  sideWrap:    { alignItems: 'center', gap: 7 },
  sideBtn:     { width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: C.dim },
  sideLbl:     { color: C.sub, fontSize: 11, fontWeight: '700' },

  // Set Paneli
  setPanel:         { marginHorizontal: 20, marginBottom: 8 },
  setModeBtn:       { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', backgroundColor: 'rgba(108,99,255,0.12)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  setModeBtnText:   { color: C.accent, fontSize: 13, fontWeight: '700' },
  setTrackerBox:    { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 14, gap: 10 },
  exInput:          { color: C.text, fontSize: 13, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.15)', paddingBottom: 6 },
  setTargetRow:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  setTargetLabel:   { color: C.sub, fontSize: 12, marginRight: 4 },
  setNumBtn:        { width: 30, height: 30, borderRadius: 15, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center' },
  setNumBtnActive:  { backgroundColor: 'rgba(108,99,255,0.2)', borderWidth: 1, borderColor: C.accent },
  setNumText:       { color: C.sub, fontSize: 13, fontWeight: '700' },
  setProgressRow:   { flexDirection: 'row', gap: 8, alignItems: 'center' },
  setDot:           { width: 28, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)' },
  setDotDone:       { backgroundColor: C.green },
  setCountText:     { color: C.text, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  restDurRow:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
  restDurLabel:     { color: C.sub, fontSize: 12 },
  restDurBtn:       { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: C.dim },
  restDurBtnActive: { backgroundColor: 'rgba(0,230,118,0.15)', borderWidth: 1, borderColor: C.green },
  restDurText:      { color: C.sub, fontSize: 12, fontWeight: '600' },
  completeSetBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.green, borderRadius: 12, paddingVertical: 12 },
  completeSetText:  { color: '#000', fontSize: 14, fontWeight: '800' },
  // Rest countdown
  restBox:          { backgroundColor: 'rgba(0,230,118,0.08)', borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(0,230,118,0.25)', gap: 8 },
  restLabel:        { color: C.green, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  restCount:        { color: C.text, fontSize: 48, fontWeight: '200', letterSpacing: 2 },
  restBar:          { width: '100%', height: 4, backgroundColor: C.dim, borderRadius: 2 },
  restBarFill:      { height: 4, backgroundColor: C.green, borderRadius: 2 },
  skipBtn:          { backgroundColor: C.dim, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 8 },
  skipBtnText:      { color: C.sub, fontSize: 13, fontWeight: '700' },

  modalBg:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', justifyContent: 'flex-end' },
  modalBox:    { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, alignItems: 'center', paddingBottom: 48 },
  modalEmoji:  { fontSize: 52, marginBottom: 6 },
  modalTitle:  { color: C.text, fontSize: 20, fontWeight: '900', marginBottom: 4 },
  modalTime:   { color: C.text, fontSize: 52, fontWeight: '200', letterSpacing: 3, marginBottom: 4 },
  modalSub:    { color: C.sub, fontSize: 13, marginBottom: 20 },
  modalStats:  { flexDirection: 'row', gap: 28, marginBottom: 24 },
  mStat:       { alignItems: 'center' },
  mStatVal:    { fontSize: 28, fontWeight: '900' },
  mStatLbl:    { color: C.sub, fontSize: 11, marginTop: 2 },
  modalBtns:   { flexDirection: 'row', gap: 10, width: '100%' },
  discardBtn:  { backgroundColor: C.dim, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center' },
  discardLbl:  { color: C.sub, fontSize: 14, fontWeight: '700' },
  saveBtn:     { borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  saveLbl:     { color: '#000', fontSize: 15, fontWeight: '900' },
});
