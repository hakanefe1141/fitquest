import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions,
  TouchableOpacity, Modal, TextInput, Image, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

const AVATARS = ['🧑', '💪', '⚔️', '🗡️', '👑'];
const TITLES = ['Acemi', 'Savaşçı', 'Usta', 'Kahraman', 'Efsane'];

const GOALS = [
  { id: 'muscle', label: 'Kas Kütlesi', icon: '💪' },
  { id: 'fat_loss', label: 'Yağ Yakmak', icon: '🔥' },
  { id: 'endurance', label: 'Dayanıklılık', icon: '🏆' },
  { id: 'general', label: 'Genel Sağlık', icon: '❤️' },
];
const LEVELS = [
  { id: 'beginner', label: 'Başlangıç', icon: '🌱' },
  { id: 'intermediate', label: 'Orta Seviye', icon: '🔥' },
  { id: 'advanced', label: 'İleri Seviye', icon: '👑' },
];
const SPORT_OPTIONS = [
  { id: 'gym', label: 'Gym', icon: '🏋️' },
  { id: 'running', label: 'Koşu', icon: '🏃' },
  { id: 'cycling', label: 'Bisiklet', icon: '🚴' },
  { id: 'swimming', label: 'Yüzme', icon: '🏊' },
  { id: 'boxing', label: 'Boks', icon: '🥊' },
  { id: 'hiit', label: 'HIIT', icon: '⚡' },
  { id: 'basketball', label: 'Basketbol', icon: '🏀' },
  { id: 'football', label: 'Futbol', icon: '⚽' },
  { id: 'yoga', label: 'Yoga', icon: '🧘' },
  { id: 'other', label: 'Diğer', icon: '💪' },
];
const DAYS = [3, 4, 5, 6];

function StatBar({ label, value, max = 20, color }) {
  const pct = Math.min(value / max, 1);
  return (
    <View style={styles.statBarRow}>
      <Text style={styles.statBarLabel}>{label}</Text>
      <View style={styles.statBarBg}>
        <LinearGradient
          colors={[color, color + 'AA']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.statBarFill, { width: `${pct * 100}%` }]}
        />
      </View>
      <Text style={[styles.statBarValue, { color }]}>{value.toFixed(1)}</Text>
    </View>
  );
}

function SkillNode({ icon, label, unlocked }) {
  return (
    <View style={[styles.skillNode, !unlocked && styles.skillNodeLocked]}>
      <Text style={[styles.skillIcon, !unlocked && { opacity: 0.3 }]}>{icon}</Text>
      <Text style={[styles.skillLabel, !unlocked && { color: '#444' }]}>{label}</Text>
    </View>
  );
}

function EditProfileModal({ visible, onClose, character, profile, preferences, updateProfile }) {
  const [name, setName] = useState(character.name);
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [height, setHeight] = useState(profile.height ? String(profile.height) : '');
  const [weight, setWeight] = useState(profile.weight ? String(profile.weight) : '');
  const [gender, setGender] = useState(profile.gender || 'male');
  const [goal, setGoal] = useState(preferences.goal || null);
  const [level, setLevel] = useState(preferences.level || null);
  const [days, setDays] = useState(preferences.daysPerWeek || 4);
  const [sports, setSports] = useState(preferences.sports || []);

  function toggleSport(id) {
    setSports(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  }

  function save() {
    if (name.trim().length < 2) { Alert.alert('Hata', 'İsim en az 2 karakter olmalı.'); return; }
    const ageN = parseInt(age);
    const heightN = parseInt(height);
    const weightN = parseFloat(weight);
    if (age && (ageN < 10 || ageN > 100)) { Alert.alert('Hata', 'Geçerli bir yaş gir.'); return; }
    if (height && (heightN < 100 || heightN > 250)) { Alert.alert('Hata', 'Geçerli bir boy gir (cm).'); return; }
    if (weight && (weightN < 30 || weightN > 300)) { Alert.alert('Hata', 'Geçerli bir kilo gir (kg).'); return; }
    updateProfile({
      name: name.trim(),
      profile: { gender, age: ageN || null, height: heightN || null, weight: weightN || null },
      preferences: { goal, level, daysPerWeek: days, sports },
    });
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
          <View style={styles.editModal}>
            {/* Header */}
            <View style={styles.editModalHeader}>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={C.text} />
              </TouchableOpacity>
              <Text style={styles.editModalTitle}>Profili Düzenle</Text>
              <TouchableOpacity onPress={save} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Kaydet</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.editModalContent}>
              {/* Ad */}
              <Text style={styles.editLabel}>İsim</Text>
              <TextInput
                style={styles.editInput}
                value={name}
                onChangeText={setName}
                placeholder="Adın"
                placeholderTextColor="#555"
              />

              {/* Cinsiyet */}
              <Text style={styles.editLabel}>Cinsiyet</Text>
              <View style={styles.rowOpts}>
                {[{ id: 'male', label: 'Erkek', icon: '👨' }, { id: 'female', label: 'Kadın', icon: '👩' }].map(g => (
                  <TouchableOpacity
                    key={g.id}
                    style={[styles.rowOpt, gender === g.id && styles.rowOptActive]}
                    onPress={() => setGender(g.id)}
                  >
                    <Text style={styles.rowOptIcon}>{g.icon}</Text>
                    <Text style={[styles.rowOptLabel, gender === g.id && { color: C.accent }]}>{g.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Yaş / Boy / Kilo */}
              <Text style={styles.editLabel}>Fiziksel Bilgiler</Text>
              <View style={styles.triRow}>
                <View style={styles.triInput}>
                  <Text style={styles.triLabel}>Yaş</Text>
                  <TextInput style={styles.editInputSmall} value={age} onChangeText={setAge} keyboardType="numeric" placeholder="—" placeholderTextColor="#555" />
                </View>
                <View style={styles.triInput}>
                  <Text style={styles.triLabel}>Boy (cm)</Text>
                  <TextInput style={styles.editInputSmall} value={height} onChangeText={setHeight} keyboardType="numeric" placeholder="—" placeholderTextColor="#555" />
                </View>
                <View style={styles.triInput}>
                  <Text style={styles.triLabel}>Kilo (kg)</Text>
                  <TextInput style={styles.editInputSmall} value={weight} onChangeText={setWeight} keyboardType="numeric" placeholder="—" placeholderTextColor="#555" />
                </View>
              </View>

              {/* Hedef */}
              <Text style={styles.editLabel}>Hedef</Text>
              <View style={styles.chipRow}>
                {GOALS.map(g => (
                  <TouchableOpacity key={g.id} style={[styles.chip, goal === g.id && styles.chipActive]} onPress={() => setGoal(g.id)}>
                    <Text style={styles.chipIcon}>{g.icon}</Text>
                    <Text style={[styles.chipLabel, goal === g.id && { color: C.accent }]}>{g.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Seviye */}
              <Text style={styles.editLabel}>Seviye</Text>
              <View style={styles.chipRow}>
                {LEVELS.map(l => (
                  <TouchableOpacity key={l.id} style={[styles.chip, level === l.id && styles.chipActive]} onPress={() => setLevel(l.id)}>
                    <Text style={styles.chipIcon}>{l.icon}</Text>
                    <Text style={[styles.chipLabel, level === l.id && { color: C.accent }]}>{l.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Günler */}
              <Text style={styles.editLabel}>Haftada Kaç Gün?</Text>
              <View style={styles.chipRow}>
                {DAYS.map(d => (
                  <TouchableOpacity key={d} style={[styles.chip, styles.chipSm, days === d && styles.chipActive]} onPress={() => setDays(d)}>
                    <Text style={[styles.chipLabel, days === d && { color: C.accent }]}>{d} Gün</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Sporlar */}
              <Text style={styles.editLabel}>Spor Dalları</Text>
              <View style={styles.chipRow}>
                {SPORT_OPTIONS.map(sp => (
                  <TouchableOpacity key={sp.id} style={[styles.chip, sports.includes(sp.id) && styles.chipActive]} onPress={() => toggleSport(sp.id)}>
                    <Text style={styles.chipIcon}>{sp.icon}</Text>
                    <Text style={[styles.chipLabel, sports.includes(sp.id) && { color: C.accent }]}>{sp.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export default function CharacterScreen() {
  const navigation = useNavigation();
  const { character, streak, workouts, profile, preferences, updateProfile } = useGameStore();
  const [editVisible, setEditVisible] = useState(false);

  const titleIndex = Math.min(Math.floor(character.level / 3), TITLES.length - 1);
  const avatarIndex = Math.min(Math.floor(character.level / 3), AVATARS.length - 1);

  const strengthSkills = [
    { icon: '💪', label: 'Güç I', unlocked: character.stats.strength >= 2 },
    { icon: '🔨', label: 'Güç II', unlocked: character.stats.strength >= 5 },
    { icon: '⚡', label: 'Güç III', unlocked: character.stats.strength >= 10 },
  ];
  const speedSkills = [
    { icon: '🏃', label: 'Hız I', unlocked: character.stats.speed >= 2 },
    { icon: '💨', label: 'Hız II', unlocked: character.stats.speed >= 5 },
    { icon: '🌪️', label: 'Hız III', unlocked: character.stats.speed >= 10 },
  ];
  const enduranceSkills = [
    { icon: '❤️', label: 'Dayan. I', unlocked: character.stats.endurance >= 2 },
    { icon: '🛡️', label: 'Dayan. II', unlocked: character.stats.endurance >= 5 },
    { icon: '👑', label: 'Dayan. III', unlocked: character.stats.endurance >= 10 },
  ];

  async function pickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin gerekli', 'Fotoğraf seçmek için galeri erişimine izin ver.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      updateProfile({ profile: { avatar: result.assets[0].uri } });
    }
  }

  const avatarUri = profile?.avatar;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <TouchableOpacity style={styles.notifBtn} onPress={() => navigation.getParent()?.navigate('Notifications') || navigation.navigate('Notifications')}>
            <Ionicons name="notifications-outline" size={22} color="#AAA" />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Karakterim</Text>

          {/* Avatar with photo picker */}
          <TouchableOpacity onPress={pickPhoto} style={styles.avatarWrap} activeOpacity={0.85}>
            {avatarUri
              ? <Image source={{ uri: avatarUri }} style={styles.avatarCircle} />
              : (
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarEmoji}>{AVATARS[avatarIndex]}</Text>
                </View>
              )
            }
            <View style={styles.cameraBtn}>
              <Ionicons name="camera" size={14} color="#FFF" />
            </View>
          </TouchableOpacity>

          <Text style={styles.charName}>{character.name}</Text>
          <View style={styles.titleBadge}>
            <Text style={styles.titleText}>{TITLES[titleIndex]} · Seviye {character.level}</Text>
          </View>
          <Text style={styles.totalXp}>Toplam: {character.totalXp.toLocaleString('tr-TR')} XP</Text>

          {/* Profile info row */}
          {(profile?.age || profile?.height || profile?.weight) && (
            <View style={styles.profileInfoRow}>
              {profile.age ? <Text style={styles.profileInfoItem}>🎂 {profile.age} yaş</Text> : null}
              {profile.height ? <Text style={styles.profileInfoItem}>📏 {profile.height} cm</Text> : null}
              {profile.weight ? <Text style={styles.profileInfoItem}>⚖️ {profile.weight} kg</Text> : null}
            </View>
          )}

          <TouchableOpacity style={styles.editProfileBtn} onPress={() => setEditVisible(true)}>
            <Ionicons name="create-outline" size={16} color={C.accent} />
            <Text style={styles.editProfileBtnText}>Profili Düzenle</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View style={styles.content}>
          {/* Stats */}
          <Text style={styles.sectionTitle}>Özellikler</Text>
          <View style={styles.card}>
            <StatBar label="⚡ Hız" value={character.stats.speed} color="#FFD700" />
            <StatBar label="💪 Güç" value={character.stats.strength} color="#FF6584" />
            <StatBar label="❤️ Dayanıklılık" value={character.stats.endurance} color="#4CAF50" />
          </View>

          {/* Summary */}
          <Text style={styles.sectionTitle}>İstatistikler</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryVal}>{workouts.length}</Text>
              <Text style={styles.summaryLabel}>Toplam Antrenman</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={[styles.summaryVal, { color: C.gold }]}>{streak.current}</Text>
              <Text style={styles.summaryLabel}>Aktif Streak 🔥</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={[styles.summaryVal, { color: '#4CAF50' }]}>{streak.longest}</Text>
              <Text style={styles.summaryLabel}>En Uzun Streak</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={[styles.summaryVal, { color: C.accent }]}>{character.level}</Text>
              <Text style={styles.summaryLabel}>Seviye</Text>
            </View>
          </View>

          {/* Skill Tree */}
          <Text style={styles.sectionTitle}>Beceri Ağacı</Text>
          <View style={styles.card}>
            <Text style={styles.skillTreeLabel}>Güç Dalı</Text>
            <View style={styles.skillRow}>{strengthSkills.map((s, i) => <SkillNode key={i} {...s} />)}</View>
            <Text style={styles.skillTreeLabel}>Hız Dalı</Text>
            <View style={styles.skillRow}>{speedSkills.map((s, i) => <SkillNode key={i} {...s} />)}</View>
            <Text style={styles.skillTreeLabel}>Dayanıklılık Dalı</Text>
            <View style={styles.skillRow}>{enduranceSkills.map((s, i) => <SkillNode key={i} {...s} />)}</View>
          </View>

          {/* Hızlı Linkler */}
          <Text style={styles.sectionTitle}>Hızlı Erişim</Text>
          <View style={styles.quickLinksGrid}>
            {[
              { icon: '📏', label: 'Vücut Ölçümleri', screen: 'BodyMeasurements', color: '#6C63FF' },
              { icon: '👑', label: 'Premium', screen: 'Premium', color: '#FFD700' },
              { icon: '👥', label: 'Sosyal', screen: 'Social', color: '#4CAF50' },
              { icon: '🔔', label: 'Bildirimler', screen: 'Notifications', color: '#FF9800' },
              { icon: '🍎', label: 'Apple Health', screen: 'AppleHealth', color: '#FF2D55' },
              { icon: '⌚', label: 'Apple Watch', screen: 'AppleWatch', color: '#2196F3' },
            ].map((item, i) => (
              <TouchableOpacity key={i} onPress={() => navigation.navigate(item.screen)} style={[styles.quickLink, { borderColor: item.color + '33' }]}>
                <Text style={styles.quickLinkIcon}>{item.icon}</Text>
                <Text style={[styles.quickLinkLabel, { color: item.color }]}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Hakkında */}
          <View style={styles.aboutCard}>
            <Text style={styles.aboutTitle}>⚡ FitQuest</Text>
            <Text style={styles.aboutVersion}>Versiyon 1.0.0</Text>
            <View style={styles.aboutDivider} />
            <Text style={styles.aboutDev}>Geliştirici</Text>
            <Text style={styles.aboutDevName}>Hakan Efe</Text>
            <Text style={styles.aboutDesc}>
              FitQuest; antrenmanlarını oyunlaştıran, seni motive eden ve
              gelişimini takip eden kişisel fitness asistanın.
            </Text>
            <View style={styles.aboutDivider} />
            <Text style={styles.aboutCopy}>© 2024 Hakan Efe. Tüm hakları saklıdır.</Text>
          </View>
        </View>
      </ScrollView>

      <EditProfileModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        character={character}
        profile={profile || {}}
        preferences={preferences || {}}
        updateProfile={updateProfile}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { alignItems: 'center', paddingTop: 55, paddingBottom: 28, paddingHorizontal: 16 },
  notifBtn: { position: 'absolute', top: 55, right: 16, padding: 8 },
  pageTitle: { color: C.sub, fontSize: 13, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 16 },

  avatarWrap: { position: 'relative', marginBottom: 12 },
  avatarCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#2A2A4E', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.accent },
  avatarEmoji: { fontSize: 52 },
  cameraBtn: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#0F0F1A' },

  charName: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 6 },
  titleBadge: { backgroundColor: 'rgba(108,99,255,0.2)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5, marginBottom: 6 },
  titleText: { color: C.accent, fontSize: 13, fontWeight: '700' },
  totalXp: { color: C.sub, fontSize: 13, marginBottom: 8 },

  profileInfoRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  profileInfoItem: { color: C.sub, fontSize: 12, fontWeight: '600' },

  editProfileBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)', marginTop: 4 },
  editProfileBtnText: { color: C.accent, fontSize: 13, fontWeight: '700' },

  content: { padding: 16 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 16 },
  statBarRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  statBarLabel: { color: C.sub, fontSize: 13, width: 110 },
  statBarBg: { flex: 1, height: 8, backgroundColor: '#2A2A3E', borderRadius: 4, overflow: 'hidden' },
  statBarFill: { height: '100%', borderRadius: 4 },
  statBarValue: { fontSize: 13, fontWeight: '700', width: 36, textAlign: 'right' },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  summaryCard: { flex: 1, minWidth: '45%', backgroundColor: C.card, borderRadius: 14, padding: 16, alignItems: 'center' },
  summaryVal: { color: C.text, fontSize: 28, fontWeight: '900' },
  summaryLabel: { color: C.sub, fontSize: 11, marginTop: 4, textAlign: 'center' },
  skillTreeLabel: { color: C.sub, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, marginTop: 4 },
  skillRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  skillNode: { flex: 1, backgroundColor: '#2A2A4E', borderRadius: 12, padding: 12, alignItems: 'center' },
  skillNodeLocked: { backgroundColor: '#1A1A2A' },
  skillIcon: { fontSize: 24, marginBottom: 4 },
  skillLabel: { color: C.text, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  quickLinksGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  quickLink: { width: '30.5%', backgroundColor: C.card, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1 },
  quickLinkIcon: { fontSize: 22, marginBottom: 4 },
  quickLinkLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  measureBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, marginBottom: 16, gap: 12, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  measureBannerIcon: { fontSize: 28 },
  measureBannerTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', marginBottom: 2 },
  measureBannerSub: { color: '#AAA', fontSize: 11 },
  aboutCard: { backgroundColor: C.card, borderRadius: 18, padding: 20, marginBottom: 32, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(108,99,255,0.2)' },
  aboutTitle: { color: C.text, fontSize: 22, fontWeight: '900', marginBottom: 2 },
  aboutVersion: { color: C.sub, fontSize: 12, marginBottom: 12 },
  aboutDivider: { width: '100%', height: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginVertical: 12 },
  aboutDev: { color: C.sub, fontSize: 12, marginBottom: 3 },
  aboutDevName: { color: C.accent, fontSize: 18, fontWeight: '900', marginBottom: 10 },
  aboutDesc: { color: C.sub, fontSize: 13, textAlign: 'center', lineHeight: 20, paddingHorizontal: 8 },
  aboutCopy: { color: '#444', fontSize: 11 },

  // Edit Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
  editModal: { backgroundColor: '#0F0F1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '92%', paddingBottom: 20 },
  editModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },
  editModalTitle: { color: C.text, fontSize: 17, fontWeight: '900' },
  saveBtn: { backgroundColor: C.accent, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  saveBtnText: { color: C.text, fontSize: 14, fontWeight: '800' },
  editModalContent: { padding: 16, paddingBottom: 40 },
  editLabel: { color: C.sub, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 16 },
  editInput: { backgroundColor: '#1A1A2E', borderRadius: 14, padding: 14, color: C.text, fontSize: 15, borderWidth: 1, borderColor: '#2A2A3E' },
  editInputSmall: { backgroundColor: '#1A1A2E', borderRadius: 12, padding: 12, color: C.text, fontSize: 15, borderWidth: 1, borderColor: '#2A2A3E', textAlign: 'center' },
  triRow: { flexDirection: 'row', gap: 10 },
  triInput: { flex: 1 },
  triLabel: { color: C.sub, fontSize: 11, marginBottom: 6, textAlign: 'center' },
  rowOpts: { flexDirection: 'row', gap: 10 },
  rowOpt: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#1A1A2E', borderRadius: 14, padding: 12, borderWidth: 1.5, borderColor: 'transparent' },
  rowOptActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.1)' },
  rowOptIcon: { fontSize: 20 },
  rowOptLabel: { color: C.sub, fontSize: 14, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1A1A2E', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1.5, borderColor: 'transparent' },
  chipSm: { paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.1)' },
  chipIcon: { fontSize: 14 },
  chipLabel: { color: C.sub, fontSize: 13, fontWeight: '600' },
});
