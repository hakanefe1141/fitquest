import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

const STORY_TEXTS = {
  1: `Karanlık bir odada gözlerini açıyorsun.\n\nSes duyuyorsun: "Kahraman... Dünya seni bekliyor. Ama önce kendini kanıtlamalısın."\n\nAynaya bakıyorsun. Zayıfsın. Ama içinde bir ateş var.\n\n"Bu güç antrenmanlarla gelir," diyor ses. "Her ter damlası seni güçlendirir."`,
  2: `Köy meydanında yaşlı bir savaşçı seni karşılıyor.\n\n"Seni duydum, genç kahraman. Söylentiler güçlü geliyor — ama söylentiler savaş kazanmaz."\n\nSana bakıyor. Gözleri sert, deneyimli.\n\n"Antrenmanların başladığı gün gerçek gücün başlar. Bugün ilk adım atılıyor."`,
  3: `Ormanın içine daldın. Ağaçlar dev, hava ağır.\n\nYolun ortasında parlayan bir taş görüyorsun. Gücün taşı.\n\nAma etrafında sessizlik var. Çok sessiz.\n\n"Bu orman güçsüzleri yutar," diyor rüzgar. "Sadece antrenman yapmış olanlar çıkabilir."`,
  4: `Dağın zirvesi görünüyor. Kar fırtınası başlamak üzere.\n\nYukarıda bir şey var — devasa, güçlü. Titanın gölgesi.\n\n"Buraya kadar geldin," diye güldüyor Titan. "Ama bu zirve benim. Ve ben hiç yenilmedim."\n\nEllerini sıkıyorsun. Bütün antrenmanlar bu an için vardı.`,
  5: `Karanlık kale. Kapıda duruyorsun.\n\nİçeriden ses: "Nihayet. Seni bekliyordum, küçük kahraman."\n\nLord ortaya çıkıyor — siyah zırh, kırmızı gözler.\n\n"Her terin, her antrenmanın, her gözyaşının sonu bu. Hazır mısın?"\n\nGülümsüyorsun. "Hayatımda hazır olmak için bu kadar çalışmadım."`,
};

function ChapterCard({ chapter, isCompleted, isUnlocked, isActive, charLevel, onPress }) {
  const locked = !isUnlocked;
  return (
    <TouchableOpacity
      onPress={isUnlocked ? onPress : null}
      style={[styles.chapterCard, isCompleted && styles.chapterCompleted, isActive && styles.chapterActive, locked && styles.chapterLocked]}
      activeOpacity={isUnlocked ? 0.8 : 1}
    >
      <View style={styles.chapterLeft}>
        <Text style={[styles.chapterIcon, locked && { opacity: 0.3 }]}>{chapter.icon}</Text>
        <View style={styles.chapterNumWrap}>
          <Text style={styles.chapterNum}>{chapter.id}</Text>
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.chapterTitle, locked && { color: '#444' }]}>{chapter.title}</Text>
        <Text style={[styles.chapterDesc, locked && { color: '#333' }]} numberOfLines={2}>{chapter.desc}</Text>
        {locked && <Text style={styles.chapterLockText}>🔒 Seviye {chapter.requiredLevel} gerekli (şu an: {charLevel})</Text>}
      </View>
      <View style={styles.chapterRight}>
        {isCompleted ? (
          <Text style={{ fontSize: 22 }}>✅</Text>
        ) : isActive ? (
          <View style={styles.rewardBadge}><Text style={styles.rewardText}>+{chapter.reward} XP</Text></View>
        ) : locked ? (
          <Text style={{ fontSize: 22, opacity: 0.3 }}>🔒</Text>
        ) : (
          <View style={styles.rewardBadge}><Text style={styles.rewardText}>+{chapter.reward} XP</Text></View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function StoryScreen() {
  const { story, character, getStoryChapters, completeStoryChapter } = useGameStore();
  const chapters = getStoryChapters();
  const [activeChapter, setActiveChapter] = useState(null);
  const [reading, setReading] = useState(false);

  function handleChapterPress(chapter) {
    setActiveChapter(chapter);
    setReading(true);
  }

  function handleComplete() {
    if (activeChapter) completeStoryChapter(activeChapter.id);
    setReading(false);
    setActiveChapter(null);
  }

  const isCompleted = (id) => story.completedChapters.includes(id);
  const isUnlocked = (ch) => character.level >= ch.requiredLevel;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A0A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Hikaye Modu</Text>
          <Text style={styles.headerSub}>{story.completedChapters.length} / {chapters.length} bölüm tamamlandı</Text>
          <View style={styles.progressBg}>
            <LinearGradient
              colors={['#6C63FF', '#FF6584']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${(story.completedChapters.length / chapters.length) * 100}%` }]}
            />
          </View>
        </LinearGradient>

        <View style={styles.content}>
          {chapters.map((ch, i) => (
            <View key={ch.id}>
              <ChapterCard
                chapter={ch}
                isCompleted={isCompleted(ch.id)}
                isUnlocked={isUnlocked(ch)}
                isActive={story.currentChapter === ch.id}
                charLevel={character.level}
                onPress={() => handleChapterPress(ch)}
              />
              {i < chapters.length - 1 && (
                <View style={[styles.connector, isCompleted(ch.id) && styles.connectorActive]} />
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={reading} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient colors={['#1A0A2E', '#0F0F1A']} style={styles.modal}>
            <Text style={styles.modalChapterNum}>Bölüm {activeChapter?.id}</Text>
            <Text style={styles.modalTitle}>{activeChapter?.icon} {activeChapter?.title}</Text>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalText}>{STORY_TEXTS[activeChapter?.id] || activeChapter?.desc}</Text>
            </ScrollView>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setReading(false)}>
                <Text style={styles.closeBtnText}>Kapat</Text>
              </TouchableOpacity>
              {!isCompleted(activeChapter?.id) && isUnlocked(activeChapter || {}) && (
                <TouchableOpacity onPress={handleComplete} style={{ flex: 1 }}>
                  <LinearGradient colors={['#6C63FF', '#8B5CF6']} style={styles.completeBtn}>
                    <Text style={styles.completeBtnText}>Tamamla +{activeChapter?.reward} XP</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 24, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13, marginBottom: 12 },
  progressBg: { height: 6, backgroundColor: '#2A2A3E', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  content: { padding: 16 },
  chapterCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: 'transparent' },
  chapterCompleted: { borderColor: 'rgba(76,175,80,0.4)', opacity: 0.8 },
  chapterActive: { borderColor: C.accent },
  chapterLocked: { opacity: 0.5 },
  chapterLeft: { alignItems: 'center', gap: 4 },
  chapterIcon: { fontSize: 28 },
  chapterNumWrap: { backgroundColor: '#2A2A3E', borderRadius: 10, width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  chapterNum: { color: C.sub, fontSize: 11, fontWeight: '700' },
  chapterTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  chapterDesc: { color: C.sub, fontSize: 12, lineHeight: 17 },
  chapterLockText: { color: '#666', fontSize: 11, marginTop: 4 },
  chapterRight: { alignItems: 'center' },
  rewardBadge: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  rewardText: { color: C.accent, fontSize: 11, fontWeight: '700' },
  connector: { width: 2, height: 20, backgroundColor: '#2A2A3E', marginLeft: 30, marginVertical: 2 },
  connectorActive: { backgroundColor: '#4CAF50' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 },
  modal: { borderRadius: 24, padding: 24, maxHeight: '80%' },
  modalChapterNum: { color: C.accent, fontSize: 12, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 },
  modalTitle: { color: C.text, fontSize: 22, fontWeight: '900', marginBottom: 20 },
  modalScroll: { maxHeight: 300, marginBottom: 20 },
  modalText: { color: '#CCC', fontSize: 16, lineHeight: 28 },
  modalBtns: { flexDirection: 'row', gap: 10 },
  closeBtn: { backgroundColor: '#2A2A3E', borderRadius: 12, padding: 16, alignItems: 'center', minWidth: 80 },
  closeBtnText: { color: C.sub, fontSize: 14, fontWeight: '700' },
  completeBtn: { borderRadius: 12, padding: 16, alignItems: 'center' },
  completeBtnText: { color: C.text, fontSize: 14, fontWeight: '800' },
});
