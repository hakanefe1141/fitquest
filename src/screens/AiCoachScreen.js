import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';
import { GROQ_API_KEY } from '../config/ai';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

const WORKOUT_NAMES = { running: 'Koşu', gym: 'Gym', swimming: 'Yüzme', cycling: 'Bisiklet', yoga: 'Yoga', calisthenics: 'Kalisteník', home: 'Evde', other: 'Diğer', rest: 'Dinlenme' };
const WORKOUT_ICONS = { running: '🏃', gym: '🏋️', swimming: '🏊', cycling: '🚴', yoga: '🧘', calisthenics: '🤸', home: '🏠', other: '💪', rest: '😴' };

function InsightCard({ icon, title, value, color, sub }) {
  return (
    <View style={[styles.insightCard, { borderColor: color + '44' }]}>
      <Text style={styles.insightIcon}>{icon}</Text>
      <Text style={styles.insightTitle}>{title}</Text>
      <Text style={[styles.insightValue, { color }]}>{value}</Text>
      {sub && <Text style={styles.insightSub}>{sub}</Text>}
    </View>
  );
}

function WeekBar({ day, hasActivity, duration }) {
  return (
    <View style={styles.barCol}>
      <View style={[styles.bar, { height: Math.max(duration * 0.8, hasActivity ? 8 : 4), backgroundColor: hasActivity ? C.accent : '#2A2A3E' }]} />
      <Text style={styles.barLabel}>{day}</Text>
    </View>
  );
}

const SYSTEM_PROMPT = `Sen FitQuest uygulamasının Türkçe konuşan AI fitness koçusun.
Kullanıcılara spor, antrenman, beslenme, egzersiz tekniği ve sağlıklı yaşam konularında yardım ediyorsun.
Cevapların kısa (2-4 cümle), pratik ve motive edici olsun. Emoji kullanabilirsin.
Spor dışı konularda "Bu konuda yardımcı olamam, fitness ile ilgili sorular sorabilirsin 💪" de.`;

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export default function AiCoachScreen() {
  const navigation = useNavigation();
  const { workouts, character, streak, preferences, getAiSuggestion, getWeeklySummary, aiWeeklyPlan, setAiWeeklyPlan } = useGameStore();
  const suggestion = getAiSuggestion();

  const [messages, setMessages] = useState([
    { id: '0', from: 'ai', text: 'Merhaba! Ben FitQuest AI Koçun 🤖 Spor, beslenme, egzersiz tekniği veya antrenman programı hakkında her şeyi sorabilirsin.' },
  ]);
  const [input, setInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [weeklyPlanLoading, setWeeklyPlanLoading] = useState(false);
  const chatRef = useRef(null);
  const apiConfigured = GROQ_API_KEY !== 'YOUR_GROQ_API_KEY';

  useEffect(() => {
    const needsRefresh = !aiWeeklyPlan?.lastGen || Date.now() - aiWeeklyPlan.lastGen > SEVEN_DAYS;
    if (needsRefresh && apiConfigured) generateWeeklyPlan();
  }, []);

  async function generateWeeklyPlan() {
    setWeeklyPlanLoading(true);
    try {
      const sports = preferences?.sports?.length > 0 ? preferences.sports.join(', ') : 'gym, koşu';
      const goal = preferences?.goal || 'general';
      const days = preferences?.daysPerWeek || 4;
      const level = preferences?.level || 'beginner';
      const goalMap = { muscle: 'kas kütlesi', fat_loss: 'yağ yakma', endurance: 'dayanıklılık', general: 'genel form' };
      const levelMap = { beginner: 'başlangıç', intermediate: 'orta', advanced: 'ileri' };

      const restDayCount = 7 - days;
      const prompt = `Kullanıcı için 7 günlük haftalık fitness planı oluştur.
Sporlar: ${sports}
Hedef: ${goalMap[goal] || 'genel form'}
Seviye: ${levelMap[level] || 'başlangıç'}
Haftada antrenman günü: ${days} (geri kalan ${restDayCount} gün DİNLENME günü olmalı)

ÖNEMLİ KURAL: 7 günün tam olarak ${days} tanesinde antrenman yap, ${restDayCount} tanesinde dinlenme ver.
Dinlenme günleri için type: "rest" ve note: "Dinlenme ve toparlanma günü" kullan.
Antrenman günlerini haftaya yay, arka arkaya çok fazla yoğun gün koyma.

Tam olarak 7 obje içeren JSON array döndür. Her obje:
{ "day": "Pazartesi", "type": "gym", "note": "Üst vücut güç antrenmanı - göğüs ve sırt" }

Geçerli type değerleri: gym, running, cycling, swimming, yoga, calisthenics, home, other, rest
Kullanıcının sporlarına göre uygun type seç. Kalisteník veya evde antrenman tercih ediyorsa calisthenics veya home kullan.
Günler sırasıyla: Pazartesi, Salı, Çarşamba, Perşembe, Cuma, Cumartesi, Pazar
Sadece JSON array döndür, başka metin ekleme.`;

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 600,
          temperature: 0.6,
          messages: [
            { role: 'system', content: 'Sen bir fitness koçusun. Sadece geçerli JSON döndür, başka metin ekleme.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const plan = JSON.parse(jsonMatch[0]);
        if (Array.isArray(plan) && plan.length === 7) setAiWeeklyPlan(plan);
      }
    } catch {}
    setWeeklyPlanLoading(false);
  }

  // Mesajlar güncellenince otomatik sona kaydır
  useEffect(() => {
    setTimeout(() => chatRef.current?.scrollToEnd({ animated: true }), 150);
  }, [messages, aiLoading]);

  async function sendMessage(directText) {
    const q = (typeof directText === 'string' ? directText : input).trim();
    if (!q || aiLoading) return;
    setMessages(prev => [...prev, { id: Date.now() + 'u', from: 'user', text: q }]);
    setInput('');
    setAiLoading(true);

    if (!apiConfigured) {
      setMessages(prev => [...prev, { id: Date.now() + 'a', from: 'ai', text: '⚙️ API anahtarı eksik. src/config/ai.js dosyasına Groq API anahtarını ekle.' }]);
      setAiLoading(false);
      return;
    }

    try {
      const history = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.slice(-10).map(m => ({
          role: m.from === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: q },
      ];

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 350,
          temperature: 0.7,
          messages: history,
        }),
      });
      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content || 'Bir hata oluştu, tekrar dene.';
      setMessages(prev => [...prev, { id: Date.now() + 'a', from: 'ai', text: reply }]);
    } catch {
      setMessages(prev => [...prev, { id: Date.now() + 'e', from: 'ai', text: 'İnternet bağlantını kontrol et ve tekrar dene.' }]);
    }
    setAiLoading(false);
  }

  const QUICK = ['Protein ne kadar almalıyım?', 'Yağ yakmak için ne yapmalıyım?', 'Squat formu nasıl olmalı?', 'Kas yapmak için program öner'];
  const { weeklyWorkouts, totalDuration, dailyActivity } = getWeeklySummary();

  const DAY_SHORT = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pa'];

  const avgDuration = weeklyWorkouts.length > 0
    ? Math.round(totalDuration / weeklyWorkouts.length)
    : 0;

  const mostDoneType = weeklyWorkouts.length > 0
    ? Object.entries(weeklyWorkouts.reduce((acc, w) => { acc[w.type] = (acc[w.type] || 0) + 1; return acc; }, {}))
        .sort((a, b) => b[1] - a[1])[0]?.[0]
    : null;

  const restDays = 7 - weeklyWorkouts.length;

  function getMotivation() {
    if (weeklyWorkouts.length === 0) return { msg: 'Bu hafta henüz antrenman yapılmadı. Hadi başlayalım! 💪', color: '#FF6584' };
    if (weeklyWorkouts.length >= 5) return { msg: 'Muhteşem bir hafta! Seni durduracak hiçbir şey yok! 🔥', color: C.gold };
    if (weeklyWorkouts.length >= 3) return { msg: 'Harika gidiyorsun! Haftayı güçlü bitir! ⚡', color: C.green };
    return { msg: 'İyi başlangıç! Biraz daha it kendini! 🎯', color: C.accent };
  }
  const motivation = getMotivation();

  function getRecoveryAdvice() {
    if (!workouts[0]) return null;
    const last = workouts[0];
    const hoursSince = (Date.now() - last.date) / 3600000;
    const sports = preferences?.sports || [];
    const altSport = sports.find(s => s !== last.type) || 'yürüyüş';
    if (last.type === 'gym' && last.duration >= 60 && hoursSince < 24) return `💤 Son gym seansın 60+ dakikaydı. Kaslar dinlenmeye ihtiyaç duyuyor. Bugün ${altSport} önerilir.`;
    if (last.type === 'running' && last.duration >= 45 && hoursSince < 24) return `🦵 Uzun koşu sonrası bacak kasları yüklü. Hafif esneme veya ${altSport} ideal.`;
    if (hoursSince > 48) return '⚠️ 48 saatten fazla antrenman yapılmadı! Kısa bir seans bile momentum sağlar.';
    return null;
  }
  const recoveryAdvice = getRecoveryAdvice();

  const [tab, setTab] = useState('analytics'); // 'analytics' | 'chat'

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#1A0A2E', '#0F0F1A']} style={styles.header}>
        <Image source={require('../../assets/ai_robot.png')} style={styles.headerRobot} resizeMode="contain" />
        <Text style={styles.pageTitle}>AI Koç</Text>
        <View style={styles.tabRow}>
          <TouchableOpacity style={[styles.tabBtn, tab === 'analytics' && styles.tabBtnActive]} onPress={() => setTab('analytics')}>
            <Text style={[styles.tabBtnText, tab === 'analytics' && { color: C.accent }]}>📊 Analiz</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tabBtn, tab === 'chat' && styles.tabBtnActive]} onPress={() => setTab('chat')}>
            <Text style={[styles.tabBtnText, tab === 'chat' && { color: C.accent }]}>💬 Sohbet</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* ANALİZ sekmesi */}
      {tab === 'analytics' && (
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ height: 0 }} />

        <View style={styles.content}>
          {/* Motivasyon */}
          <View style={[styles.motivationCard, { borderColor: motivation.color + '66' }]}>
            <Text style={[styles.motivationText, { color: motivation.color }]}>{motivation.msg}</Text>
          </View>

          {/* Bu Haftanın Grafiği */}
          <Text style={styles.sectionTitle}>Bu Hafta Aktivite</Text>
          <View style={styles.card}>
            <View style={styles.barsRow}>
              {dailyActivity.map((d, i) => (
                <WeekBar
                  key={i}
                  day={DAY_SHORT[new Date(Date.now() - (6 - i) * 86400000).getDay() === 0 ? 6 : new Date(Date.now() - (6 - i) * 86400000).getDay() - 1]}
                  hasActivity={d.hasWorkout || d.hasRecovery}
                  duration={weeklyWorkouts.find(w => new Date(w.date).toDateString() === d.day)?.duration || 0}
                />
              ))}
            </View>
            <View style={styles.barStats}>
              <Text style={styles.barStatText}>{weeklyWorkouts.length} antrenman</Text>
              <Text style={styles.barStatText}>{totalDuration} dk toplam</Text>
            </View>
          </View>

          {/* Insight Kartları */}
          <Text style={styles.sectionTitle}>Performans Analizi</Text>
          <View style={styles.insightGrid}>
            <InsightCard icon="⚡" title="Ort. Süre" value={`${avgDuration}dk`} color={C.gold} sub="antrenman başına" />
            <InsightCard icon="🔥" title="Streak" value={`${streak.current} gün`} color="#FF6584" sub={`en uzun: ${streak.longest}`} />
            <InsightCard icon="🏅" title="En Çok" value={mostDoneType ? WORKOUT_ICONS[mostDoneType] : '—'} color={C.green} sub={mostDoneType ? WORKOUT_NAMES[mostDoneType] : 'henüz yok'} />
            <InsightCard icon="😴" title="Dinlenme" value={`${restDays} gün`} color={C.accent} sub="bu hafta" />
          </View>

          {/* Recovery Uyarısı */}
          {recoveryAdvice && (
            <View style={styles.recoveryCard}>
              <Text style={styles.recoveryText}>{recoveryAdvice}</Text>
            </View>
          )}

          {/* AI Öneri */}
          <Text style={styles.sectionTitle}>Bugün Ne Yapmalısın?</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('AddWorkout')}
            activeOpacity={0.85}
          >
            <LinearGradient colors={['#1A0A2E', '#2A1A4E']} style={styles.suggestionCard}>
              <View style={styles.suggestionLeft}>
                <Text style={styles.suggestionIcon}>{WORKOUT_ICONS[suggestion.type]}</Text>
                <View>
                  <Text style={styles.suggestionType}>{WORKOUT_NAMES[suggestion.type]}</Text>
                  <Text style={styles.suggestionDuration}>{suggestion.duration} dakika</Text>
                  <Text style={styles.suggestionReason}>{suggestion.reason}</Text>
                </View>
              </View>
              <View style={styles.startBtnSmall}>
                <Text style={styles.startBtnText}>Başla →</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Haftalık Plan */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, marginTop: 8 }}>
            <Text style={[styles.sectionTitle, { flex: 1, marginBottom: 0, marginTop: 0 }]}>AI Haftalık Plan</Text>
            <TouchableOpacity onPress={generateWeeklyPlan} disabled={weeklyPlanLoading} style={{ padding: 4 }}>
              {weeklyPlanLoading
                ? <ActivityIndicator size="small" color={C.accent} />
                : <Text style={{ color: C.accent, fontSize: 13, fontWeight: '700' }}>🔄 Yenile</Text>
              }
            </TouchableOpacity>
          </View>
          <View style={styles.card}>
            {weeklyPlanLoading && <ActivityIndicator color={C.accent} style={{ marginVertical: 20 }} />}
            {!weeklyPlanLoading && (aiWeeklyPlan?.plan || []).map((p, i) => (
              <View key={i} style={[styles.planRow, i < 6 && styles.planRowBorder, p.type === 'rest' && styles.planRowRest]}>
                <Text style={[styles.planDay, p.type === 'rest' && { color: '#555' }]}>{p.day}</Text>
                <Text style={styles.planIcon}>{WORKOUT_ICONS[p.type] || '💪'}</Text>
                <Text style={[styles.planType, p.type === 'rest' && { color: '#555' }]}>{WORKOUT_NAMES[p.type] || p.type}</Text>
                <Text style={[styles.planNote, p.type === 'rest' && { color: '#444' }]}>{p.note}</Text>
              </View>
            ))}
            {!weeklyPlanLoading && !aiWeeklyPlan?.plan && (
              <Text style={{ color: C.sub, textAlign: 'center', paddingVertical: 16 }}>Plan yükleniyor...</Text>
            )}
          </View>

          {/* Gym Araçları */}
          <Text style={styles.sectionTitle}>Gym Araçları</Text>
          <View style={styles.gymToolsRow}>
            <TouchableOpacity style={styles.gymTool} onPress={() => navigation.navigate('ExerciseLibrary')}>
              <Text style={styles.gymToolIcon}>📚</Text>
              <Text style={styles.gymToolLabel}>Egzersiz Kütüphanesi</Text>
              <Text style={styles.gymToolSub}>62 egzersiz, video rehber</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.gymTool} onPress={() => navigation.navigate('GymProgram')}>
              <Text style={styles.gymToolIcon}>📋</Text>
              <Text style={styles.gymToolLabel}>Gym Programı</Text>
              <Text style={styles.gymToolSub}>Hedefine özel program</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.gymToolsRow, { marginTop: -6 }]}>
            <TouchableOpacity style={[styles.gymTool, { borderColor: '#2A5A34' }]} onPress={() => navigation.navigate('HomeWorkout')}>
              <Text style={styles.gymToolIcon}>🏠</Text>
              <Text style={styles.gymToolLabel}>Evde & Kalisteník</Text>
              <Text style={styles.gymToolSub}>Ekipmansız vücut ağırlığı</Text>
            </TouchableOpacity>
          </View>

          {/* Sınıf önerisi */}
          {character.class && (
            <View style={styles.classCard}>
              <Text style={styles.classIcon}>{character.class.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.classTitle}>{character.class.name} Bonusu Aktif</Text>
                <Text style={styles.classDesc}>{character.class.desc}</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
      )}

      {/* SOHBET sekmesi — ScrollView yok, flex layout */}
      {tab === 'chat' && (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          {/* Mesajlar */}
          <ScrollView
            ref={chatRef}
            style={{ flex: 1 }}
            contentContainerStyle={styles.chatMessages}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map(m => (
              <View key={m.id} style={[styles.bubble, m.from === 'user' ? styles.bubbleUser : styles.bubbleAi]}>
                {m.from === 'ai' && <Image source={require('../../assets/ai_robot.png')} style={styles.bubbleBot} resizeMode="contain" />}
                <Text style={[styles.bubbleText, m.from === 'ai' && { flex: 1 }, m.from === 'user' && { color: '#FFF' }]}>{m.text}</Text>
              </View>
            ))}
            {aiLoading && (
              <View style={[styles.bubbleAi, { alignItems: 'center' }]}>
                <Image source={require('../../assets/ai_robot.png')} style={styles.bubbleBot} resizeMode="contain" />
                <ActivityIndicator size="small" color={C.accent} style={{ marginLeft: 8 }} />
              </View>
            )}
          </ScrollView>

          {/* Hızlı sorular */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickRow}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}
            keyboardShouldPersistTaps="handled"
          >
            {QUICK.map((q, i) => (
              <TouchableOpacity
                key={i}
                style={styles.quickChip}
                onPress={() => sendMessage(q)}
              >
                <Text style={styles.quickChipText}>{q}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Giriş */}
          <View style={styles.chatInputRow}>
            <TextInput
              style={styles.chatInput}
              value={input}
              onChangeText={setInput}
              placeholder="Spor hakkında bir şey sor..."
              placeholderTextColor="#555"
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              multiline={false}
            />
            <TouchableOpacity style={[styles.sendBtn, aiLoading && { opacity: 0.5 }]} onPress={sendMessage} disabled={aiLoading}>
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  header: { paddingTop: 55, paddingBottom: 12, paddingHorizontal: 16, alignItems: 'center' },
  headerRobot: { width: 72, height: 72, marginBottom: 6 },
  tabRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, padding: 3, marginTop: 10, marginBottom: 4, width: '100%' },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 11 },
  tabBtnActive: { backgroundColor: '#1A1A2E' },
  tabBtnText: { color: '#666', fontSize: 13, fontWeight: '700' },
  chatMessages: { padding: 14, gap: 10, paddingBottom: 8 },
  aiEmoji: { fontSize: 48, marginBottom: 8 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  content: { padding: 16 },
  motivationCard: { borderRadius: 16, padding: 16, borderWidth: 1.5, marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.03)' },
  motivationText: { fontSize: 15, fontWeight: '700', lineHeight: 22, textAlign: 'center' },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 80, marginBottom: 12 },
  barCol: { alignItems: 'center', flex: 1 },
  bar: { width: 20, borderRadius: 4, marginBottom: 6 },
  barLabel: { color: C.sub, fontSize: 10, fontWeight: '600' },
  barStats: { flexDirection: 'row', justifyContent: 'space-between' },
  barStatText: { color: C.sub, fontSize: 12 },
  insightGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  insightCard: { width: '47%', backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1 },
  insightIcon: { fontSize: 24, marginBottom: 6 },
  insightTitle: { color: C.sub, fontSize: 11, marginBottom: 4 },
  insightValue: { fontSize: 22, fontWeight: '900', marginBottom: 2 },
  insightSub: { color: C.sub, fontSize: 10, textAlign: 'center' },
  recoveryCard: { backgroundColor: 'rgba(255,193,7,0.1)', borderRadius: 14, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,193,7,0.3)' },
  recoveryText: { color: '#FFC107', fontSize: 13, lineHeight: 20 },
  suggestionCard: { borderRadius: 16, padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(108,99,255,0.5)' },
  suggestionLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  suggestionIcon: { fontSize: 36 },
  suggestionType: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 2 },
  suggestionDuration: { color: C.accent, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  suggestionReason: { color: C.sub, fontSize: 12, lineHeight: 17, maxWidth: 180 },
  startBtnSmall: { backgroundColor: C.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  startBtnText: { color: C.text, fontSize: 13, fontWeight: '800' },
  planRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 },
  planRowBorder: { borderBottomWidth: 1, borderBottomColor: '#2A2A3E' },
  planDay: { color: C.sub, fontSize: 12, width: 72 },
  planIcon: { fontSize: 18, width: 24 },
  planType: { color: C.text, fontSize: 13, fontWeight: '700', width: 72 },
  planNote: { color: C.sub, fontSize: 11, flex: 1 },
  planRowRest: { opacity: 0.5 },
  classCard: { backgroundColor: 'rgba(108,99,255,0.1)', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)', marginBottom: 16 },
  classIcon: { fontSize: 28 },
  classTitle: { color: C.accent, fontSize: 14, fontWeight: '700', marginBottom: 3 },
  classDesc: { color: C.sub, fontSize: 12, lineHeight: 17 },
  gymToolsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  gymTool: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#2A2A3E' },
  gymToolIcon: { fontSize: 28, marginBottom: 4 },
  gymToolLabel: { color: C.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  gymToolSub: { color: C.sub, fontSize: 10, textAlign: 'center' },

  // Chat
  chatBox: { backgroundColor: C.card, borderRadius: 18, marginBottom: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(108,99,255,0.2)' },
  chatScroll: { maxHeight: 300 },
  bubble: { borderRadius: 14, padding: 12, maxWidth: '88%' },
  bubbleAi: { backgroundColor: '#1E1E36', alignSelf: 'flex-start', flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  bubbleUser: { backgroundColor: C.accent, alignSelf: 'flex-end' },
  bubbleBot: { width: 28, height: 28, marginTop: 1 },
  bubbleText: { color: '#DDD', fontSize: 13, lineHeight: 20 },
  quickRow: { flexGrow: 0, paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', backgroundColor: C.bg },
  quickChip: { backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  quickChipText: { color: C.accent, fontSize: 12, fontWeight: '600' },
  chatInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, paddingBottom: 28, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', backgroundColor: C.bg },
  chatInput: { flex: 1, backgroundColor: '#0F0F1A', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, color: C.text, fontSize: 14, borderWidth: 1, borderColor: '#2A2A3E' },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
});
