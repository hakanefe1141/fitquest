import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Share, Alert, TextInput, Modal, Clipboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', green: '#4CAF50', text: '#FFF', sub: '#AAA' };

const CHALLENGE_TEMPLATES = [
  { id: 'weekly_30', icon: '🔥', title: '30 Dakika Meydan Okuma', desc: 'Bu hafta her gün 30 dk antrenman yap', xp: 500, days: 7 },
  { id: 'streak_5',  icon: '⚡', title: '5 Gün Streak Yarışması', desc: '5 gün üst üste antrenman yapan kazanır', xp: 300, days: 5 },
  { id: 'steps_10k', icon: '👟', title: '10.000 Adım Günlük',     desc: 'Bugün 10.000 adım at', xp: 150, days: 1 },
  { id: 'push_100',  icon: '💪', title: '100 Şınav Günlük',       desc: 'Bugün toplamda 100 şınav çek', xp: 200, days: 1 },
  { id: 'cal_500',   icon: '🔥', title: '500 Kalori Yak',         desc: 'Bugün 500+ kalori yak', xp: 250, days: 1 },
  { id: 'month_20',  icon: '🏆', title: 'Aylık 20 Antrenman',     desc: 'Bu ay 20 antrenman tamamla', xp: 1000, days: 30 },
];

const WORKOUT_ICONS = { gym: '🏋️', running: '🏃', cycling: '🚴', swimming: '🏊', yoga: '🧘', boxing: '🥊', hiit: '⚡', calisthenics: '🤸', home: '🏠', other: '💪' };

function generateInviteCode(name) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return `FQ-${hash.toString(36).toUpperCase().slice(0, 6)}`;
}

function ShareCard({ workout, character }) {
  const icon = WORKOUT_ICONS[workout?.type] || '💪';
  const text = `${icon} ${workout?.name || workout?.type} — ${workout?.duration} dk\n+${workout?.xpGained || 0} XP | Seviye ${character?.level}\n\n⚡ FitQuest ile antrenman yaptım!`;
  return text;
}

export default function SocialScreen() {
  const navigation = useNavigation();
  const { character, workouts, streak, social, addFriend, addChallenge, shareWorkout } = useGameStore();

  const [tab, setTab] = useState('feed'); // feed | challenges | friends
  const [showChallenge, setShowChallenge] = useState(false);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendCode, setFriendCode] = useState('');

  const myCode = generateInviteCode(character.name + character.level);
  const latestWorkout = workouts[0];

  async function shareLatestWorkout() {
    if (!latestWorkout) { Alert.alert('Antrenman yok', 'Önce bir antrenman kaydet.'); return; }
    const text = ShareCard({ workout: latestWorkout, character });
    try {
      await Share.share({ message: text, title: 'FitQuest Antrenmanım' });
      shareWorkout(latestWorkout);
    } catch {}
  }

  async function shareChallenge(tmpl) {
    const text = `🏆 Seni meydan okumaya davet ediyorum!\n\n${tmpl.icon} ${tmpl.title}\n${tmpl.desc}\nÖdül: +${tmpl.xp} XP\n\n📲 FitQuest uygulamasını indir, davet kodum: ${myCode}`;
    try {
      await Share.share({ message: text, title: tmpl.title });
      addChallenge({ ...tmpl, status: 'active', progress: 0, participants: [character.name] });
      setShowChallenge(false);
    } catch {}
  }

  async function shareProfile() {
    const text = `⚡ FitQuest'te ${character.level}. Seviyedeyim!\n\n🔥 ${streak.current} günlük streak\n💪 ${workouts.length} toplam antrenman\n\n📲 FitQuest'e katıl: Davet kodum ${myCode}`;
    try {
      await Share.share({ message: text, title: 'FitQuest Profilim' });
    } catch {}
  }

  function addFriendByCode() {
    const code = friendCode.trim().toUpperCase();
    if (!code.startsWith('FQ-') || code.length < 6) {
      Alert.alert('Geçersiz Kod', 'Kod FQ- ile başlamalı ve en az 6 karakter olmalı.');
      return;
    }
    const mockName = 'Sporcu_' + code.slice(-3);
    addFriend({ id: code, name: mockName, code, level: Math.floor(Math.random() * 20) + 1, streak: Math.floor(Math.random() * 10) });
    Alert.alert('Arkadaş Eklendi! ✅', `${mockName} arkadaş listenize eklendi.`);
    setFriendCode('');
    setShowAddFriend(false);
  }

  function copyCode() {
    Clipboard.setString(myCode);
    Alert.alert('Kopyalandı! 📋', `Davet kodun: ${myCode}`);
  }

  const TABS = [
    { id: 'feed', label: 'Paylaşım', icon: 'share-social' },
    { id: 'challenges', label: 'Yarışmalar', icon: 'trophy' },
    { id: 'friends', label: 'Arkadaşlar', icon: 'people' },
  ];

  return (
    <View style={s.container}>
      <LinearGradient colors={['#0A1A2E', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={s.headerTitle}>👥 Sosyal</Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      {/* Tabs */}
      <View style={s.tabBar}>
        {TABS.map(t => (
          <TouchableOpacity key={t.id} onPress={() => setTab(t.id)} style={[s.tab, tab === t.id && s.tabActive]}>
            <Ionicons name={t.icon} size={16} color={tab === t.id ? C.accent : C.sub} />
            <Text style={[s.tabLabel, tab === t.id && { color: C.accent }]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* FEED TAB */}
        {tab === 'feed' && (
          <>
            {/* Davet Kodu */}
            <View style={s.codeCard}>
              <Text style={s.codeTitle}>📮 Davet Kodun</Text>
              <View style={s.codeRow}>
                <Text style={s.codeValue}>{myCode}</Text>
                <TouchableOpacity onPress={copyCode} style={s.copyBtn}>
                  <Ionicons name="copy-outline" size={18} color={C.accent} />
                  <Text style={s.copyBtnText}>Kopyala</Text>
                </TouchableOpacity>
              </View>
              <Text style={s.codeSub}>Arkadaşlarına bu kodu ver, birbirini ekleyin</Text>
            </View>

            {/* Hızlı Paylaş */}
            <Text style={s.sectionTitle}>Hızlı Paylaş</Text>
            <View style={s.shareGrid}>
              <TouchableOpacity onPress={shareLatestWorkout} activeOpacity={0.85} style={s.shareCard}>
                <LinearGradient colors={['#1A1A3E', '#252540']} style={s.shareCardInner}>
                  <Text style={s.shareCardIcon}>💪</Text>
                  <Text style={s.shareCardTitle}>Son Antrenmanı</Text>
                  <Text style={s.shareCardSub}>Paylaş</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity onPress={shareProfile} activeOpacity={0.85} style={s.shareCard}>
                <LinearGradient colors={['#1A2E1A', '#25401A']} style={s.shareCardInner}>
                  <Text style={s.shareCardIcon}>🏆</Text>
                  <Text style={s.shareCardTitle}>Profilimi</Text>
                  <Text style={s.shareCardSub}>Paylaş</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const text = `🔥 ${streak.current} günlük streakım devam ediyor!\n\n⚡ FitQuest ile antrenman serimde ${streak.current} gün üst üste!\n📲 Davet kodum: ${myCode}`;
                  Share.share({ message: text });
                }}
                activeOpacity={0.85}
                style={s.shareCard}
              >
                <LinearGradient colors={['#2E1A1A', '#40251A']} style={s.shareCardInner}>
                  <Text style={s.shareCardIcon}>🔥</Text>
                  <Text style={s.shareCardTitle}>{streak.current} Günlük</Text>
                  <Text style={s.shareCardSub}>Streakimi Paylaş</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const text = `💪 FitQuest'te ${workouts.length} antrenmanı geride bıraktım!\n\nSeviye ${character.level} | ${streak.longest} en uzun streak\n📲 Davet kodum: ${myCode}`;
                  Share.share({ message: text });
                }}
                activeOpacity={0.85}
                style={s.shareCard}
              >
                <LinearGradient colors={['#1A1A2E', '#1A2540']} style={s.shareCardInner}>
                  <Text style={s.shareCardIcon}>📊</Text>
                  <Text style={s.shareCardTitle}>{workouts.length} Antrenman</Text>
                  <Text style={s.shareCardSub}>İstatistik Paylaş</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Paylaşılan antrenmanlar */}
            {social.sharedWorkouts.length > 0 && (
              <>
                <Text style={s.sectionTitle}>Paylaştıklarım</Text>
                {social.sharedWorkouts.slice(0, 5).map((w, i) => (
                  <View key={i} style={s.sharedRow}>
                    <Text style={s.sharedIcon}>{WORKOUT_ICONS[w.type] || '💪'}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.sharedName}>{w.name || w.type}</Text>
                      <Text style={s.sharedDate}>{new Date(w.sharedAt).toLocaleDateString('tr-TR')}</Text>
                    </View>
                    <Ionicons name="share-social-outline" size={16} color={C.sub} />
                  </View>
                ))}
              </>
            )}
          </>
        )}

        {/* CHALLENGES TAB */}
        {tab === 'challenges' && (
          <>
            <TouchableOpacity onPress={() => setShowChallenge(true)} activeOpacity={0.85} style={{ marginBottom: 16 }}>
              <LinearGradient colors={[C.accent, '#8B5CF6']} style={s.newChallengeBtn}>
                <Ionicons name="add-circle" size={20} color="#FFF" />
                <Text style={s.newChallengeBtnText}>Yeni Meydan Okuma Başlat</Text>
              </LinearGradient>
            </TouchableOpacity>

            {social.challenges.length === 0 ? (
              <View style={s.emptyCard}>
                <Text style={s.emptyIcon}>🏆</Text>
                <Text style={s.emptyTitle}>Henüz meydan okuma yok</Text>
                <Text style={s.emptySub}>Bir meydan okuma başlat ve arkadaşlarına gönder</Text>
              </View>
            ) : (
              social.challenges.map((ch, i) => (
                <View key={i} style={s.challengeCard}>
                  <View style={s.challengeHeader}>
                    <Text style={s.challengeIcon}>{ch.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.challengeTitle}>{ch.title}</Text>
                      <Text style={s.challengeDesc}>{ch.desc}</Text>
                    </View>
                    <View style={s.challengeXp}>
                      <Text style={s.challengeXpText}>+{ch.xp} XP</Text>
                    </View>
                  </View>
                  <View style={s.challengeFooter}>
                    <Text style={s.challengeDate}>{new Date(ch.createdAt).toLocaleDateString('tr-TR')} · {ch.days} gün</Text>
                    <TouchableOpacity onPress={() => {
                      const text = `🏆 ${ch.title}\n${ch.desc}\nÖdül: +${ch.xp} XP\n\n📲 FitQuest'te yarış: ${myCode}`;
                      Share.share({ message: text });
                    }}>
                      <Text style={{ color: C.accent, fontSize: 12, fontWeight: '700' }}>Paylaş →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* FRIENDS TAB */}
        {tab === 'friends' && (
          <>
            <TouchableOpacity onPress={() => setShowAddFriend(true)} activeOpacity={0.85} style={{ marginBottom: 16 }}>
              <LinearGradient colors={[C.green, '#2E7D32']} style={s.newChallengeBtn}>
                <Ionicons name="person-add" size={20} color="#FFF" />
                <Text style={s.newChallengeBtnText}>Arkadaş Ekle (Kod ile)</Text>
              </LinearGradient>
            </TouchableOpacity>

            {social.friends.length === 0 ? (
              <View style={s.emptyCard}>
                <Text style={s.emptyIcon}>👥</Text>
                <Text style={s.emptyTitle}>Henüz arkadaş yok</Text>
                <Text style={s.emptySub}>Davet kodunu arkadaşlarınla paylaş veya onların kodunu gir</Text>
              </View>
            ) : (
              social.friends.map((f, i) => (
                <View key={i} style={s.friendCard}>
                  <View style={s.friendAvatar}>
                    <Text style={{ fontSize: 24 }}>💪</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.friendName}>{f.name}</Text>
                    <Text style={s.friendMeta}>Seviye {f.level} · 🔥 {f.streak} streak</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      const text = `💪 ${f.name}'i yendi! +${Math.floor(Math.random() * 5) + 1} antrenman önde\n\n⚡ FitQuest: ${myCode}`;
                      Share.share({ message: text });
                    }}
                    style={s.friendChallenge}
                  >
                    <Text style={s.friendChallengeText}>Meydan Oku</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Meydan okuma modal */}
      <Modal visible={showChallenge} transparent animationType="slide" onRequestClose={() => setShowChallenge(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <TouchableOpacity onPress={() => setShowChallenge(false)}>
                <Ionicons name="close" size={22} color={C.text} />
              </TouchableOpacity>
              <Text style={s.modalTitle}>Meydan Okuma Seç</Text>
              <View style={{ width: 22 }} />
            </View>
            <ScrollView>
              {CHALLENGE_TEMPLATES.map(tmpl => (
                <TouchableOpacity key={tmpl.id} onPress={() => shareChallenge(tmpl)} style={s.tmplRow}>
                  <Text style={s.tmplIcon}>{tmpl.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.tmplTitle}>{tmpl.title}</Text>
                    <Text style={s.tmplDesc}>{tmpl.desc} · {tmpl.days} gün</Text>
                  </View>
                  <Text style={s.tmplXp}>+{tmpl.xp} XP</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Arkadaş ekle modal */}
      <Modal visible={showAddFriend} transparent animationType="slide" onRequestClose={() => setShowAddFriend(false)}>
        <View style={s.modalOverlay}>
          <View style={[s.modalSheet, { height: 260 }]}>
            <View style={s.modalHeader}>
              <TouchableOpacity onPress={() => setShowAddFriend(false)}>
                <Ionicons name="close" size={22} color={C.text} />
              </TouchableOpacity>
              <Text style={s.modalTitle}>Arkadaş Ekle</Text>
              <View style={{ width: 22 }} />
            </View>
            <View style={{ padding: 16 }}>
              <Text style={{ color: C.sub, fontSize: 13, marginBottom: 12 }}>
                Arkadaşının FitQuest davet kodunu gir (FQ-XXXXXX formatında)
              </Text>
              <View style={s.codeInput}>
                <TextInput
                  style={s.codeInputText}
                  value={friendCode}
                  onChangeText={setFriendCode}
                  placeholder="FQ-ABC123"
                  placeholderTextColor="#444"
                  autoCapitalize="characters"
                />
              </View>
              <TouchableOpacity onPress={addFriendByCode} activeOpacity={0.85}>
                <LinearGradient colors={[C.green, '#2E7D32']} style={[s.newChallengeBtn, { marginTop: 12 }]}>
                  <Text style={s.newChallengeBtnText}>Ekle</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: C.text, fontSize: 18, fontWeight: '900' },
  tabBar: { flexDirection: 'row', backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: '#252540' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: C.accent },
  tabLabel: { color: C.sub, fontSize: 12, fontWeight: '700' },
  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12, marginTop: 4 },
  codeCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  codeTitle: { color: C.sub, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  codeValue: { color: C.accent, fontSize: 24, fontWeight: '900', letterSpacing: 2, flex: 1 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  copyBtnText: { color: C.accent, fontSize: 13, fontWeight: '700' },
  codeSub: { color: C.sub, fontSize: 11, marginTop: 8 },
  shareGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  shareCard: { width: '47%', borderRadius: 14, overflow: 'hidden' },
  shareCardInner: { padding: 16, borderRadius: 14, alignItems: 'center', minHeight: 90, justifyContent: 'center' },
  shareCardIcon: { fontSize: 28, marginBottom: 4 },
  shareCardTitle: { color: C.text, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  shareCardSub: { color: C.sub, fontSize: 10, textAlign: 'center' },
  sharedRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, padding: 12, marginBottom: 8, gap: 10 },
  sharedIcon: { fontSize: 22 },
  sharedName: { color: C.text, fontSize: 13, fontWeight: '600' },
  sharedDate: { color: C.sub, fontSize: 11 },
  newChallengeBtn: { borderRadius: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  newChallengeBtnText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { color: C.text, fontSize: 17, fontWeight: '800', marginBottom: 6 },
  emptySub: { color: C.sub, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  challengeCard: { backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10 },
  challengeHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  challengeIcon: { fontSize: 28 },
  challengeTitle: { color: C.text, fontSize: 14, fontWeight: '800', marginBottom: 2 },
  challengeDesc: { color: C.sub, fontSize: 12 },
  challengeXp: { backgroundColor: 'rgba(255,215,0,0.15)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  challengeXpText: { color: C.gold, fontSize: 12, fontWeight: '800' },
  challengeFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  challengeDate: { color: C.sub, fontSize: 11 },
  friendCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10, gap: 12 },
  friendAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#2A2A4E', alignItems: 'center', justifyContent: 'center' },
  friendName: { color: C.text, fontSize: 14, fontWeight: '700' },
  friendMeta: { color: C.sub, fontSize: 12, marginTop: 2 },
  friendChallenge: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  friendChallengeText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#0F0F1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  modalTitle: { color: C.text, fontSize: 16, fontWeight: '900' },
  tmplRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  tmplIcon: { fontSize: 26 },
  tmplTitle: { color: C.text, fontSize: 14, fontWeight: '700' },
  tmplDesc: { color: C.sub, fontSize: 11, marginTop: 2 },
  tmplXp: { color: C.gold, fontSize: 13, fontWeight: '800' },
  codeInput: { backgroundColor: '#1A1A2E', borderRadius: 12, paddingHorizontal: 16 },
  codeInputText: { color: C.text, fontSize: 18, fontWeight: '800', paddingVertical: 14, letterSpacing: 2 },
});
