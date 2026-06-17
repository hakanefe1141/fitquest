import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', green: '#4CAF50', gold: '#FFD700', text: '#FFF', sub: '#AAA' };
const W = Dimensions.get('window').width;

const FIELDS = [
  { key: 'weight',    label: 'Kilo',        unit: 'kg',  icon: '⚖️',  color: '#6C63FF' },
  { key: 'bodyFat',   label: 'Yağ Oranı',   unit: '%',   icon: '🔥',  color: '#FF6584' },
  { key: 'chest',     label: 'Göğüs',       unit: 'cm',  icon: '💪',  color: '#4CAF50' },
  { key: 'waist',     label: 'Bel',         unit: 'cm',  icon: '📏',  color: '#FF9800' },
  { key: 'hip',       label: 'Kalça',       unit: 'cm',  icon: '🍑',  color: '#E91E63' },
  { key: 'arm',       label: 'Kol',         unit: 'cm',  icon: '💪',  color: '#2196F3' },
  { key: 'thigh',     label: 'Uyluk',       unit: 'cm',  icon: '🦵',  color: '#9C27B0' },
  { key: 'shoulder',  label: 'Omuz',        unit: 'cm',  icon: '🏋️',  color: '#00BCD4' },
];

function MiniChart({ data, color }) {
  if (data.length < 2) return null;
  const vals = data.map(d => d.value).filter(Boolean);
  if (vals.length < 2) return null;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const chartW = W - 80;
  const chartH = 50;
  const last5 = vals.slice(-8);
  const step = chartW / (last5.length - 1);

  return (
    <View style={{ height: chartH, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartH, gap: 0 }}>
        {last5.map((v, i) => {
          const h = Math.max(4, ((v - min) / range) * (chartH - 8) + 4);
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
              <View style={{ width: 6, height: h, borderRadius: 3, backgroundColor: i === last5.length - 1 ? color : color + '55' }} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function BodyMeasurementsScreen() {
  const navigation = useNavigation();
  const { bodyMeasurements, addBodyMeasurement } = useGameStore();

  const [form, setForm] = useState({});
  const [showForm, setShowForm] = useState(false);

  function getHistory(key) {
    return bodyMeasurements
      .filter(m => m[key] !== undefined && m[key] !== '')
      .map(m => ({ value: parseFloat(m[key]), date: m.date }))
      .reverse();
  }

  function getLatest(key) {
    const h = getHistory(key);
    return h.length > 0 ? h[h.length - 1].value : null;
  }

  function getDiff(key) {
    const h = getHistory(key);
    if (h.length < 2) return null;
    return (h[h.length - 1].value - h[h.length - 2].value).toFixed(1);
  }

  function save() {
    const hasData = FIELDS.some(f => form[f.key] && form[f.key] !== '');
    if (!hasData) { Alert.alert('Boş form', 'En az bir ölçüm gir.'); return; }
    addBodyMeasurement(form);
    setForm({});
    setShowForm(false);
    Alert.alert('Kaydedildi! ✅', 'Ölçümler güncellendi.');
  }

  const latest = bodyMeasurements[0];
  const dateStr = latest ? new Date(latest.date).toLocaleDateString('tr-TR') : null;

  return (
    <View style={s.container}>
      <LinearGradient colors={['#1A0A2E', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={s.headerTitle}>📏 Vücut Ölçümleri</Text>
          {dateStr && <Text style={s.headerSub}>Son: {dateStr}</Text>}
        </View>
        <TouchableOpacity onPress={() => setShowForm(!showForm)} style={s.addBtn}>
          <Ionicons name={showForm ? 'close' : 'add'} size={22} color={C.accent} />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* Ölçüm Formu */}
        {showForm && (
          <View style={s.formCard}>
            <Text style={s.formTitle}>Yeni Ölçüm Ekle</Text>
            <View style={s.formGrid}>
              {FIELDS.map(f => (
                <View key={f.key} style={s.formField}>
                  <Text style={s.formLabel}>{f.icon} {f.label}</Text>
                  <View style={s.inputRow}>
                    <TextInput
                      style={s.input}
                      value={form[f.key] || ''}
                      onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))}
                      keyboardType="decimal-pad"
                      placeholder={getLatest(f.key)?.toString() || '0'}
                      placeholderTextColor="#444"
                    />
                    <Text style={s.unit}>{f.unit}</Text>
                  </View>
                </View>
              ))}
            </View>
            <TouchableOpacity onPress={save} activeOpacity={0.85}>
              <LinearGradient colors={[C.accent, '#8B5CF6']} style={s.saveBtn}>
                <Text style={s.saveBtnText}>Kaydet</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Mevcut Değerler */}
        {bodyMeasurements.length === 0 ? (
          <View style={s.emptyCard}>
            <Text style={s.emptyIcon}>📏</Text>
            <Text style={s.emptyTitle}>Henüz ölçüm yok</Text>
            <Text style={s.emptySub}>Sağ üstteki + butonuna bas ve ilk ölçümünü ekle</Text>
          </View>
        ) : (
          <>
            <Text style={s.sectionTitle}>Güncel Değerler</Text>
            <View style={s.metricsGrid}>
              {FIELDS.map(f => {
                const val = getLatest(f.key);
                const diff = getDiff(f.key);
                if (val === null) return null;
                const isDown = diff !== null && parseFloat(diff) < 0;
                const isUp = diff !== null && parseFloat(diff) > 0;
                return (
                  <View key={f.key} style={[s.metricCard, { borderColor: f.color + '44' }]}>
                    <Text style={s.metricIcon}>{f.icon}</Text>
                    <Text style={s.metricLabel}>{f.label}</Text>
                    <Text style={[s.metricVal, { color: f.color }]}>{val}<Text style={s.metricUnit}> {f.unit}</Text></Text>
                    {diff !== null && (
                      <Text style={[s.metricDiff, { color: isDown ? C.green : isUp ? '#FF6584' : C.sub }]}>
                        {isUp ? '▲' : isDown ? '▼' : '—'} {Math.abs(diff)} {f.unit}
                      </Text>
                    )}
                    <MiniChart data={getHistory(f.key)} color={f.color} />
                  </View>
                );
              })}
            </View>

            {/* Geçmiş */}
            <Text style={s.sectionTitle}>Kayıt Geçmişi</Text>
            {bodyMeasurements.slice(0, 10).map((m, i) => (
              <View key={i} style={s.historyRow}>
                <Text style={s.historyDate}>{new Date(m.date).toLocaleDateString('tr-TR')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {FIELDS.filter(f => m[f.key]).map(f => (
                      <Text key={f.key} style={s.historyItem}>
                        {f.label}: <Text style={{ color: f.color }}>{m[f.key]}{f.unit}</Text>
                      </Text>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: C.text, fontSize: 18, fontWeight: '900' },
  headerSub: { color: C.sub, fontSize: 11, marginTop: 2 },
  addBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(108,99,255,0.15)', borderRadius: 20 },
  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12, marginTop: 8 },

  formCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(108,99,255,0.3)' },
  formTitle: { color: C.text, fontSize: 16, fontWeight: '800', marginBottom: 14 },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  formField: { width: '47%' },
  formLabel: { color: C.sub, fontSize: 11, marginBottom: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#252540', borderRadius: 10, paddingHorizontal: 10 },
  input: { flex: 1, color: C.text, fontSize: 15, fontWeight: '700', paddingVertical: 10 },
  unit: { color: C.sub, fontSize: 12 },
  saveBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { color: C.text, fontSize: 15, fontWeight: '800' },

  emptyCard: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  emptySub: { color: C.sub, fontSize: 13, textAlign: 'center' },

  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  metricCard: { width: '47%', backgroundColor: C.card, borderRadius: 14, padding: 12, borderWidth: 1 },
  metricIcon: { fontSize: 20, marginBottom: 4 },
  metricLabel: { color: C.sub, fontSize: 11, marginBottom: 2 },
  metricVal: { fontSize: 22, fontWeight: '900' },
  metricUnit: { fontSize: 13, fontWeight: '400' },
  metricDiff: { fontSize: 11, marginTop: 2 },

  historyRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, padding: 12, marginBottom: 8, gap: 10 },
  historyDate: { color: C.sub, fontSize: 11, width: 64 },
  historyItem: { color: C.sub, fontSize: 12 },
});
