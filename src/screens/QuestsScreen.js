import React, { useMemo, useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';
import { GROQ_API_KEY } from '../config/ai';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

const SPORT_TR = { running: 'Koşu', gym: 'Gym', swimming: 'Yüzme', cycling: 'Bisiklet', yoga: 'Yoga', other: 'Diğer', boxing: 'Boks', hiit: 'HIIT' };
const GOAL_TR = { muscle: 'Kas Geliştirme', fat_loss: 'Yağ Yakma', endurance: 'Dayanıklılık', general: 'Genel Fitness' };

const MS_PER_DAY = 86400000;
const MS_PER_WEEK = 7 * MS_PER_DAY;

function calcProgress(quest, workouts, streak) {
  const now = Date.now();
  const todayStr = new Date().toDateString();
  const weekAgo = now - MS_PER_WEEK;

  switch (quest.metric) {
    case 'today_count':
      return workouts.filter(w => new Date(w.date).toDateString() === todayStr).length;
    case 'today_duration':
      return workouts.filter(w => new Date(w.date).toDateString() === todayStr).reduce((s, w) => s + w.duration, 0);
    case 'today_type':
      return workouts.filter(w => new Date(w.date).toDateString() === todayStr && w.type === quest.workoutType).length;
    case 'week_count':
      return workouts.filter(w => w.date > weekAgo).length;
    case 'week_type':
      return workouts.filter(w => w.date > weekAgo && w.type === quest.workoutType).length;
    case 'week_duration':
      return workouts.filter(w => w.date > weekAgo).reduce((s, w) => s + w.duration, 0);
    case 'streak':
      return streak.current;
    default:
      return 0;
  }
}

function QuestCard({ quest, progress }) {
  const pct = Math.min(progress / quest.target, 1);
  const done = pct >= 1;
  return (
    <View style={[styles.questCard, done && styles.questCardDone]}>
      <View style={styles.questHeader}>
        <Text style={styles.questIcon}>{quest.icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[styles.questTitle, done && { color: C.green }]}>{quest.title}</Text>
          <Text style={styles.questDesc}>{quest.desc}</Text>
        </View>
        <View style={styles.questReward}>
          <Text style={styles.questRewardText}>+{quest.xp} XP</Text>
        </View>
      </View>
      <View style={styles.questProgressBg}>
        <LinearGradient
          colors={done ? ['#4CAF50', '#81C784'] : ['#6C63FF', '#8B5CF6']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.questProgressFill, { width: `${pct * 100}%` }]}
        />
      </View>
      <Text style={styles.questProgressText}>
        {done ? '✅ Tamamlandı!' : `${Math.min(progress, quest.target)} / ${quest.target}`}
      </Text>
    </View>
  );
}

function countdownLabel(lastGen, interval) {
  if (!lastGen) return null;
  const remaining = interval - (Date.now() - lastGen);
  if (remaining <= 0) return 'Yenileniyor...';
  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  return h > 0 ? `${h}s ${m}dk sonra yenilenir` : `${m}dk sonra yenilenir`;
}

async function callGroq(prompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      max_tokens: 800,
      temperature: 0.8,
      messages: [
        { role: 'system', content: 'Sen bir fitness oyunu görev tasarımcısısın. Sadece geçerli JSON döndür, başka hiçbir şey yazma.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('JSON bulunamadı');
  return JSON.parse(match[0]);
}

export default function QuestsScreen() {
  const { workouts, streak, character, preferences, aiQuests, setAiQuests } = useGameStore();
  const [loadingDaily, setLoadingDaily] = useState(false);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  const todayStr = new Date().toDateString();
  const weekAgo = Date.now() - MS_PER_WEEK;
  const weeklyWorkouts = workouts.filter(w => w.date > weekAgo);
  const todayWorkouts = workouts.filter(w => new Date(w.date).toDateString() === todayStr);

  const needsDailyRefresh = !aiQuests.lastDailyGen || (Date.now() - aiQuests.lastDailyGen) > MS_PER_DAY;
  const needsWeeklyRefresh = !aiQuests.lastWeeklyGen || (Date.now() - aiQuests.lastWeeklyGen) > MS_PER_WEEK;

  const userContext = useMemo(() => {
    const sports = preferences?.sports?.map(s => SPORT_TR[s] || s).join(', ') || 'belirtilmemiş';
    const goal = GOAL_TR[preferences?.goal] || 'Genel Fitness';
    const level = preferences?.level || 'beginner';
    const weekCount = weeklyWorkouts.length;
    const todayCount = todayWorkouts.length;
    const streakVal = streak.current;
    const charLevel = character.level;
    return { sports, goal, level, weekCount, todayCount, streakVal, charLevel };
  }, [preferences, weeklyWorkouts, todayWorkouts, streak, character]);

  const generateDaily = useCallback(async () => {
    setLoadingDaily(true);
    try {
      const { sports, goal, level, todayCount, streakVal, charLevel } = userContext;
      const prompt = `Bir fitness oyunu için kullanıcıya özel GÜNLÜK görevler üret.

Kullanıcı profili:
- Spor dalları: ${sports}
- Hedef: ${goal}
- Seviye: ${level}
- Karakter seviyesi: ${charLevel}
- Bugün yapılan antrenman: ${todayCount}
- Streak: ${streakVal} gün

3 adet günlük görev üret. Her görev bugün tamamlanabilir olsun.
metric alanı şunlardan biri olmalı: "today_count", "today_duration", "today_type"
today_type için workoutType alanı da ekle (gym, running, swimming, cycling, yoga, boxing, hiit, other).

JSON formatı (tam liste döndür):
[
  {"id":"d1","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"today_count","target":1,"xp":50},
  {"id":"d2","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"today_duration","target":30,"xp":80},
  {"id":"d3","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"today_type","workoutType":"gym","target":1,"xp":70}
]`;

      const quests = await callGroq(prompt);
      setAiQuests('daily', quests);
    } catch {
      // sessizce hata yut, fallback görevler gösterilir
    }
    setLoadingDaily(false);
  }, [userContext, setAiQuests]);

  const generateWeekly = useCallback(async () => {
    setLoadingWeekly(true);
    try {
      const { sports, goal, level, weekCount, streakVal, charLevel } = userContext;
      const prompt = `Bir fitness oyunu için kullanıcıya özel HAFTALIK görevler üret.

Kullanıcı profili:
- Spor dalları: ${sports}
- Hedef: ${goal}
- Seviye: ${level}
- Karakter seviyesi: ${charLevel}
- Bu hafta yapılan antrenman: ${weekCount}
- Streak: ${streakVal} gün

4 adet haftalık görev üret. Bu hafta boyunca tamamlanabilir olsun.
metric alanı şunlardan biri olmalı: "week_count", "week_type", "week_duration", "streak"
week_type için workoutType alanı da ekle.

JSON formatı (tam liste döndür):
[
  {"id":"w1","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"week_count","target":3,"xp":150},
  {"id":"w2","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"week_type","workoutType":"gym","target":2,"xp":200},
  {"id":"w3","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"week_duration","target":180,"xp":300},
  {"id":"w4","icon":"emoji","title":"Başlık","desc":"Kısa açıklama","metric":"streak","target":5,"xp":350}
]`;

      const quests = await callGroq(prompt);
      setAiQuests('weekly', quests);
    } catch {
      // sessizce hata yut
    }
    setLoadingWeekly(false);
  }, [userContext, setAiQuests]);

  useEffect(() => {
    if (needsDailyRefresh && !loadingDaily) generateDaily();
  }, []);

  useEffect(() => {
    if (needsWeeklyRefresh && !loadingWeekly) generateWeekly();
  }, []);

  const dailyQuests = aiQuests.daily.length > 0 ? aiQuests.daily : [
    { id: 'daily_workout', icon: '🏋️', title: 'Günlük Antrenman', desc: 'Bugün 1 antrenman yap', metric: 'today_count', target: 1, xp: 50 },
    { id: 'daily_30min', icon: '⏱️', title: '30 Dakika', desc: 'Bugün toplamda 30 dk antrenman yap', metric: 'today_duration', target: 30, xp: 80 },
  ];

  const weeklyQuests = aiQuests.weekly.length > 0 ? aiQuests.weekly : [
    { id: 'weekly_3', icon: '🎯', title: '3 Antrenman', desc: 'Bu hafta 3 antrenman tamamla', metric: 'week_count', target: 3, xp: 150 },
    { id: 'weekly_5', icon: '🏆', title: '5 Antrenman', desc: 'Bu hafta 5 antrenman tamamla', metric: 'week_count', target: 5, xp: 300 },
    { id: 'weekly_streak', icon: '🔥', title: 'Streak Ustası', desc: '5 gün üst üste antrenman yap', metric: 'streak', target: 5, xp: 350 },
  ];

  const dailyCountdown = countdownLabel(aiQuests.lastDailyGen, MS_PER_DAY);
  const weeklyCountdown = countdownLabel(aiQuests.lastWeeklyGen, MS_PER_WEEK);

  const bossQuest = {
    id: 'boss_weekly', icon: '😴', title: "Tembellik Canavarı'nı Yen",
    desc: 'Bu hafta 3 antrenman yaparak boss\'u mağlup et',
    metric: 'week_count', target: 3, xp: 500,
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Görevler</Text>
          <Text style={styles.headerSub}>Görevleri tamamla, XP kazan, boss'ları yen!</Text>
        </LinearGradient>

        <View style={styles.content}>
          {/* Boss */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Boss Görevi</Text>
            <View style={styles.sectionBadge}><Text style={styles.sectionBadgeText}>Haftalık</Text></View>
          </View>
          <QuestCard quest={bossQuest} progress={calcProgress(bossQuest, workouts, streak)} />

          {/* Günlük */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Günlük Görevler</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {loadingDaily
                ? <ActivityIndicator size="small" color={C.accent} />
                : <TouchableOpacity onPress={generateDaily} style={styles.refreshBtn}>
                    <Text style={styles.refreshBtnText}>🔄 Yenile</Text>
                  </TouchableOpacity>
              }
              <View style={[styles.sectionBadge, { backgroundColor: 'rgba(76,175,80,0.2)' }]}>
                <Text style={[styles.sectionBadgeText, { color: '#4CAF50' }]}>Bugün</Text>
              </View>
            </View>
          </View>
          {dailyCountdown && !loadingDaily && (
            <Text style={styles.countdown}>{dailyCountdown}</Text>
          )}
          {loadingDaily
            ? <View style={styles.loadingCard}><ActivityIndicator color={C.accent} /><Text style={styles.loadingText}>AI görevlerin hazırlanıyor...</Text></View>
            : dailyQuests.map(q => <QuestCard key={q.id} quest={q} progress={calcProgress(q, workouts, streak)} />)
          }

          {/* Haftalık */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Haftalık Görevler</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {loadingWeekly
                ? <ActivityIndicator size="small" color={C.accent} />
                : <TouchableOpacity onPress={generateWeekly} style={styles.refreshBtn}>
                    <Text style={styles.refreshBtnText}>🔄 Yenile</Text>
                  </TouchableOpacity>
              }
              <View style={styles.sectionBadge}><Text style={styles.sectionBadgeText}>Bu Hafta</Text></View>
            </View>
          </View>
          {weeklyCountdown && !loadingWeekly && (
            <Text style={styles.countdown}>{weeklyCountdown}</Text>
          )}
          {loadingWeekly
            ? <View style={styles.loadingCard}><ActivityIndicator color={C.accent} /><Text style={styles.loadingText}>AI görevlerin hazırlanıyor...</Text></View>
            : weeklyQuests.map(q => <QuestCard key={q.id} quest={q} progress={calcProgress(q, workouts, streak)} />)
          }
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 20, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  content: { padding: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, marginTop: 12 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  sectionBadge: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  sectionBadgeText: { color: C.accent, fontSize: 11, fontWeight: '600' },
  refreshBtn: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  refreshBtnText: { color: C.accent, fontSize: 11, fontWeight: '600' },
  countdown: { color: C.sub, fontSize: 11, marginBottom: 8, marginLeft: 2 },
  loadingCard: { backgroundColor: C.card, borderRadius: 16, padding: 24, marginBottom: 10, alignItems: 'center', gap: 10 },
  loadingText: { color: C.sub, fontSize: 13 },
  questCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 10 },
  questCardDone: { borderWidth: 1, borderColor: 'rgba(76,175,80,0.4)' },
  questHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  questIcon: { fontSize: 28 },
  questTitle: { color: C.text, fontSize: 14, fontWeight: '700' },
  questDesc: { color: C.sub, fontSize: 12, marginTop: 2 },
  questReward: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  questRewardText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  questProgressBg: { height: 6, backgroundColor: '#2A2A3E', borderRadius: 3, overflow: 'hidden', marginBottom: 6 },
  questProgressFill: { height: '100%', borderRadius: 3 },
  questProgressText: { color: C.sub, fontSize: 11 },
});
