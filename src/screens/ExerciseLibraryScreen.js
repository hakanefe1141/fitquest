import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Linking, Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { EXERCISE_DB } from '../data/exercises';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

const DIFF_COLORS = { 'Başlangıç': '#4CAF50', 'Orta': '#FF9800', 'İleri': '#FF4444' };

function ExerciseCard({ exercise, catColor, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.exCard, { borderColor: catColor + '44' }]} activeOpacity={0.8}>
      <View style={styles.exLeft}>
        <Text style={styles.exEmoji}>{exercise.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.exName}>{exercise.name}</Text>
        <Text style={styles.exMuscles}>{exercise.muscles.join(' · ')}</Text>
        <View style={styles.exTags}>
          <View style={[styles.diffBadge, { backgroundColor: DIFF_COLORS[exercise.difficulty] + '22' }]}>
            <Text style={[styles.diffText, { color: DIFF_COLORS[exercise.difficulty] }]}>{exercise.difficulty}</Text>
          </View>
          <Text style={styles.setsReps}>{exercise.sets} set · {exercise.reps} tekrar</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.sub} />
    </TouchableOpacity>
  );
}

function VideoGuide({ steps }) {
  const [activeStep, setActiveStep] = useState(0);
  return (
    <View style={styles.videoGuide}>
      <View style={styles.videoScreen}>
        <LinearGradient colors={['#1A1A2E', '#0A0A14']} style={styles.videoScreenInner}>
          <View style={styles.videoStepNumWrap}>
            <Text style={styles.videoStepNum}>{activeStep + 1}/{steps.length}</Text>
          </View>
          <Text style={styles.videoStepText}>{steps[activeStep]}</Text>
          <View style={styles.videoProgressBar}>
            {steps.map((_, i) => (
              <View
                key={i}
                style={[styles.videoProgressSegment, { backgroundColor: i <= activeStep ? C.accent : '#2A2A3E' }]}
              />
            ))}
          </View>
        </LinearGradient>
      </View>
      <View style={styles.videoControls}>
        <TouchableOpacity
          style={[styles.videoNavBtn, activeStep === 0 && { opacity: 0.3 }]}
          onPress={() => setActiveStep(s => Math.max(0, s - 1))}
          disabled={activeStep === 0}
        >
          <Ionicons name="chevron-back" size={22} color={C.text} />
          <Text style={styles.videoNavLabel}>Önceki</Text>
        </TouchableOpacity>
        <View style={styles.videoStepDots}>
          {steps.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => setActiveStep(i)}>
              <View style={[styles.videoStepDot, i === activeStep && styles.videoStepDotActive]} />
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={[styles.videoNavBtn, activeStep === steps.length - 1 && { opacity: 0.3 }]}
          onPress={() => setActiveStep(s => Math.min(steps.length - 1, s + 1))}
          disabled={activeStep === steps.length - 1}
        >
          <Text style={styles.videoNavLabel}>Sonraki</Text>
          <Ionicons name="chevron-forward" size={22} color={C.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function ExerciseDetailModal({ exercise, visible, onClose }) {
  const [tab, setTab] = useState('guide');
  React.useEffect(() => { if (visible) setTab('guide'); }, [visible]);
  if (!exercise) return null;
  const openVideo = () => {
    Linking.openURL(`https://www.youtube.com/watch?v=${exercise.videoId}`);
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.detailOverlay}>
        <View style={styles.detailModal}>
          <View style={styles.detailHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={C.text} />
            </TouchableOpacity>
            <Text style={styles.detailTitle} numberOfLines={1}>{exercise.name}</Text>
            <TouchableOpacity onPress={openVideo} style={styles.ytBtn}>
              <Ionicons name="logo-youtube" size={18} color="#FF0000" />
              <Text style={styles.ytBtnText}>YT</Text>
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.tabBar}>
            {[{ id: 'guide', label: '▶ Video Rehber' }, { id: 'info', label: '📋 Detaylar' }, { id: 'science', label: '🔬 Bilim' }].map(t => (
              <TouchableOpacity
                key={t.id}
                style={[styles.tabItem, tab === t.id && styles.tabItemActive]}
                onPress={() => setTab(t.id)}
              >
                <Text style={[styles.tabLabel, tab === t.id && { color: C.accent }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            {/* — Tab: Video Rehber — */}
            {tab === 'guide' && (
              <View style={styles.tabContent}>
                <View style={styles.exerciseHero}>
                  <Text style={styles.heroEmoji}>{exercise.emoji}</Text>
                  <View>
                    <View style={[styles.diffBadge, { backgroundColor: DIFF_COLORS[exercise.difficulty] + '33' }]}>
                      <Text style={[styles.diffText, { color: DIFF_COLORS[exercise.difficulty] }]}>{exercise.difficulty}</Text>
                    </View>
                    <Text style={styles.heroEquip}>🏗️ {exercise.equipment}</Text>
                  </View>
                </View>
                <View style={styles.setsBox}>
                  <View style={styles.setsItem}><Text style={styles.setsVal}>{exercise.sets}</Text><Text style={styles.setsLabel}>Set</Text></View>
                  <View style={styles.setsDivider} />
                  <View style={styles.setsItem}><Text style={styles.setsVal}>{exercise.reps}</Text><Text style={styles.setsLabel}>Tekrar</Text></View>
                  <View style={styles.setsDivider} />
                  <View style={styles.setsItem}><Text style={styles.setsVal}>75</Text><Text style={styles.setsLabel}>sn dinlenme</Text></View>
                </View>
                <Text style={styles.detailSectionTitle}>🎬 Adım Adım Rehber</Text>
                <VideoGuide steps={exercise.steps} />
                <View style={styles.tipsCard}>
                  <Text style={styles.tipsTitle}>💡 Pro İpucu</Text>
                  <Text style={styles.tipsText}>{exercise.tips}</Text>
                </View>
              </View>
            )}

            {/* — Tab: Detaylar — */}
            {tab === 'info' && (
              <View style={styles.tabContent}>
                <Text style={styles.detailDesc}>{exercise.desc}</Text>
                <Text style={styles.detailSectionTitle}>❌ Sık Yapılan Hatalar</Text>
                {exercise.mistakes.map((m, i) => (
                  <View key={i} style={styles.mistakeRow}>
                    <View style={styles.mistakeIconWrap}><Text style={styles.mistakeIcon}>✗</Text></View>
                    <Text style={styles.mistakeText}>{m}</Text>
                  </View>
                ))}
                <Text style={styles.detailSectionTitle}>🎯 Hedef Kaslar</Text>
                <View style={styles.musclesRow}>
                  {exercise.muscles.map((m, i) => (
                    <View key={i} style={styles.muscleBadge}><Text style={styles.muscleBadgeText}>{m}</Text></View>
                  ))}
                </View>
              </View>
            )}

            {/* — Tab: Bilim — */}
            {tab === 'science' && (
              <View style={styles.tabContent}>
                <Text style={styles.detailSectionTitle}>📖 Bilimsel Bilgi</Text>
                <Text style={styles.articleText}>{exercise.article}</Text>
                <TouchableOpacity onPress={openVideo} style={styles.videoLinkBtn} activeOpacity={0.8}>
                  <LinearGradient colors={['#FF0000', '#CC0000']} style={styles.videoLinkGrad}>
                    <Ionicons name="logo-youtube" size={20} color="#FFF" />
                    <Text style={styles.videoLinkText}>YouTube'da Egzersizi İzle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function ExerciseLibraryScreen() {
  const [selectedCat, setSelectedCat] = useState('chest');
  const [selectedEx, setSelectedEx] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const cat = EXERCISE_DB[selectedCat];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
        <Text style={styles.pageTitle}>Egzersiz Kütüphanesi</Text>
        <Text style={styles.headerSub}>Detaylı rehber, set/tekrar ve video</Text>
      </LinearGradient>

      {/* Kategori Tab */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catScrollContent}>
        {Object.entries(EXERCISE_DB).map(([key, val]) => (
          <TouchableOpacity
            key={key}
            style={[styles.catTab, selectedCat === key && { backgroundColor: val.color + '33', borderColor: val.color }]}
            onPress={() => setSelectedCat(key)}
          >
            <Text style={styles.catTabIcon}>{val.icon}</Text>
            <Text style={[styles.catTabLabel, selectedCat === key && { color: val.color }]}>{val.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
        <View style={styles.listContent}>
          {cat.exercises.map(ex => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              catColor={cat.color}
              onPress={() => { setSelectedEx(ex); setDetailVisible(true); }}
            />
          ))}
        </View>
      </ScrollView>

      <ExerciseDetailModal
        exercise={selectedEx}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 16, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 24, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  catScroll: { maxHeight: 70, flexGrow: 0 },
  catScrollContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  catTab: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1.5, borderColor: 'transparent' },
  catTabIcon: { fontSize: 16 },
  catTabLabel: { color: C.sub, fontSize: 13, fontWeight: '600' },
  list: { flex: 1 },
  listContent: { padding: 16, gap: 10 },
  exCard: { backgroundColor: C.card, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5 },
  exLeft: { width: 44, height: 44, backgroundColor: '#2A2A3E', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  exEmoji: { fontSize: 24 },
  exName: { color: C.text, fontSize: 15, fontWeight: '700', marginBottom: 3 },
  exMuscles: { color: C.sub, fontSize: 11, marginBottom: 6 },
  exTags: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  diffBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  diffText: { fontSize: 11, fontWeight: '700' },
  setsReps: { color: C.sub, fontSize: 11 },
  detailOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'flex-end' },
  detailModal: { backgroundColor: '#0F0F1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '93%', paddingBottom: 30 },
  detailHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },
  detailTitle: { flex: 1, color: C.text, fontSize: 16, fontWeight: '900', textAlign: 'center', marginHorizontal: 8 },
  ytBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#1A0000', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  ytBtnText: { color: '#FF0000', fontSize: 11, fontWeight: '800' },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  tabItem: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabItemActive: { borderBottomColor: C.accent },
  tabLabel: { color: C.sub, fontSize: 12, fontWeight: '700' },
  tabContent: { padding: 16, paddingBottom: 20 },
  exerciseHero: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  heroEmoji: { fontSize: 52 },
  heroEquip: { color: C.sub, fontSize: 12, marginTop: 6 },
  setsBox: { backgroundColor: C.card, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  setsItem: { alignItems: 'center' },
  setsVal: { color: C.accent, fontSize: 24, fontWeight: '900' },
  setsLabel: { color: C.sub, fontSize: 11, marginTop: 3 },
  setsDivider: { width: 1, backgroundColor: '#2A2A3E' },
  detailSectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12, marginTop: 8 },
  videoGuide: { backgroundColor: C.card, borderRadius: 18, overflow: 'hidden', marginBottom: 16 },
  videoScreen: { height: 160 },
  videoScreenInner: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, position: 'relative' },
  videoStepNumWrap: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(108,99,255,0.3)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  videoStepNum: { color: C.accent, fontSize: 12, fontWeight: '800' },
  videoStepText: { color: C.text, fontSize: 15, fontWeight: '700', textAlign: 'center', lineHeight: 22 },
  videoProgressBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: 2, padding: 0 },
  videoProgressSegment: { flex: 1, height: 3 },
  videoControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  videoNavBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8 },
  videoNavLabel: { color: C.sub, fontSize: 12, fontWeight: '600' },
  videoStepDots: { flexDirection: 'row', gap: 6 },
  videoStepDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#2A2A3E' },
  videoStepDotActive: { backgroundColor: C.accent, width: 18 },
  tipsCard: { backgroundColor: 'rgba(255,193,7,0.1)', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: 'rgba(255,193,7,0.3)' },
  tipsTitle: { color: '#FFC107', fontSize: 13, fontWeight: '800', marginBottom: 6 },
  tipsText: { color: '#FFC107', fontSize: 13, lineHeight: 20 },
  detailDesc: { color: '#CCC', fontSize: 14, lineHeight: 22, marginBottom: 16 },
  mistakeRow: { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  mistakeIconWrap: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,68,68,0.15)', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
  mistakeIcon: { color: '#FF4444', fontSize: 12, fontWeight: '900' },
  mistakeText: { color: '#CCC', fontSize: 13, flex: 1, lineHeight: 19 },
  musclesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  muscleBadge: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  muscleBadgeText: { color: C.accent, fontSize: 12, fontWeight: '600' },
  articleText: { color: '#AAA', fontSize: 13, lineHeight: 22, marginBottom: 20 },
  videoLinkBtn: { borderRadius: 14, overflow: 'hidden', marginBottom: 4 },
  videoLinkGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16 },
  videoLinkText: { color: C.text, fontSize: 15, fontWeight: '800' },
});
