import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', green: '#4CAF50', gold: '#FFD700', text: '#FFF', sub: '#AAA' };

const QUICK_FOODS = [
  { name: 'Yumurta (1 adet)', cal: 77, protein: 6, carb: 1, fat: 5 },
  { name: 'Tavuk Göğsü (100g)', cal: 165, protein: 31, carb: 0, fat: 4 },
  { name: 'Pirinç (100g pişmiş)', cal: 130, protein: 3, carb: 28, fat: 0 },
  { name: 'Yulaf Ezmesi (50g)', cal: 190, protein: 6, carb: 32, fat: 4 },
  { name: 'Muz (1 adet)', cal: 89, protein: 1, carb: 23, fat: 0 },
  { name: 'Süt (200ml)', cal: 120, protein: 7, carb: 10, fat: 5 },
  { name: 'Peynir (30g)', cal: 100, protein: 7, carb: 0, fat: 8 },
  { name: 'Ekmek (1 dilim)', cal: 80, protein: 3, carb: 15, fat: 1 },
  { name: 'Salata (büyük kase)', cal: 50, protein: 2, carb: 8, fat: 1 },
  { name: 'Protein Tozu (1 ölçek)', cal: 120, protein: 25, carb: 3, fat: 1 },
  { name: 'Zeytinyağı (1 yemek kaşığı)', cal: 120, protein: 0, carb: 0, fat: 14 },
  { name: 'Mercimek Çorbası (1 kase)', cal: 150, protein: 9, carb: 24, fat: 2 },
  { name: 'Somon (100g)', cal: 208, protein: 20, carb: 0, fat: 13 },
  { name: 'Badem (30g)', cal: 173, protein: 6, carb: 6, fat: 15 },
  { name: 'Elma (1 adet)', cal: 52, protein: 0, carb: 14, fat: 0 },
];

const MEAL_TYPES = [
  { id: 'breakfast', label: 'Kahvaltı', icon: '🌅' },
  { id: 'lunch', label: 'Öğle', icon: '☀️' },
  { id: 'dinner', label: 'Akşam', icon: '🌙' },
  { id: 'snack', label: 'Ara Öğün', icon: '🍎' },
];

function MacroBar({ label, value, max, color }) {
  const pct = Math.min(value / (max || 1), 1);
  return (
    <View style={s.macroBarRow}>
      <Text style={s.macroBarLabel}>{label}</Text>
      <View style={s.macroBarBg}>
        <View style={[s.macroBarFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={[s.macroBarVal, { color }]}>{value}g</Text>
    </View>
  );
}

function CalRing({ value, max, color }) {
  const pct = Math.min(value / (max || 1), 1);
  const remain = max - value;
  return (
    <View style={s.ringWrap}>
      <View style={[s.ringOuter, { borderColor: color + '33' }]}>
        <View style={[s.ringInner, { borderColor: color, borderTopColor: value > 0 ? color : 'transparent' }]} />
        <View style={s.ringCenter}>
          <Text style={[s.ringVal, { color }]}>{value}</Text>
          <Text style={s.ringUnit}>kal</Text>
        </View>
      </View>
      <Text style={s.ringRemain}>{remain > 0 ? `${remain} kal kaldı` : 'Hedef doldu!'}</Text>
    </View>
  );
}

export default function NutritionScreen() {
  const navigation = useNavigation();
  const { nutritionLog, addNutritionLog, profile, preferences } = useGameStore();

  const [addModal, setAddModal] = useState(false);
  const [mealType, setMealType] = useState('breakfast');
  const [search, setSearch] = useState('');
  const [custom, setCustom] = useState({ name: '', cal: '', protein: '', carb: '', fat: '' });
  const [showCustom, setShowCustom] = useState(false);

  const todayKey = new Date().toDateString();
  const todayLog = nutritionLog.filter(e => new Date(e.date).toDateString() === todayKey);

  const totals = todayLog.reduce(
    (acc, e) => ({ cal: acc.cal + (e.cal || 0), protein: acc.protein + (e.protein || 0), carb: acc.carb + (e.carb || 0), fat: acc.fat + (e.fat || 0) }),
    { cal: 0, protein: 0, carb: 0, fat: 0 }
  );

  const calGoal = useMemo(() => {
    const w = profile?.weight || 75;
    const goal = preferences?.goal;
    if (goal === 'fat_loss') return Math.round(w * 28);
    if (goal === 'muscle') return Math.round(w * 35);
    return Math.round(w * 31);
  }, [profile, preferences]);

  const proteinGoal = Math.round((profile?.weight || 75) * 1.8);
  const carbGoal = Math.round(calGoal * 0.45 / 4);
  const fatGoal = Math.round(calGoal * 0.25 / 9);

  const filtered = QUICK_FOODS.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));

  function addFood(food) {
    addNutritionLog({ ...food, mealType });
    setAddModal(false);
    setSearch('');
  }

  function addCustom() {
    if (!custom.name || !custom.cal) { Alert.alert('Eksik bilgi', 'İsim ve kalori zorunlu.'); return; }
    addNutritionLog({
      name: custom.name,
      cal: parseFloat(custom.cal) || 0,
      protein: parseFloat(custom.protein) || 0,
      carb: parseFloat(custom.carb) || 0,
      fat: parseFloat(custom.fat) || 0,
      mealType,
    });
    setCustom({ name: '', cal: '', protein: '', carb: '', fat: '' });
    setShowCustom(false);
    setAddModal(false);
  }

  const byMeal = MEAL_TYPES.map(m => ({
    ...m,
    items: todayLog.filter(e => e.mealType === m.id),
    total: todayLog.filter(e => e.mealType === m.id).reduce((a, e) => a + (e.cal || 0), 0),
  }));

  return (
    <View style={s.container}>
      <LinearGradient colors={['#0A1A1E', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={s.headerTitle}>🥗 Kalori & Makro</Text>
          <Text style={s.headerSub}>{new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</Text>
        </View>
        <TouchableOpacity onPress={() => setAddModal(true)} style={s.addBtn}>
          <Ionicons name="add" size={22} color={C.green} />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* Kalori Halkası + Makrolar */}
        <View style={s.summaryRow}>
          <CalRing value={totals.cal} max={calGoal} color={C.green} />
          <View style={s.macrosBox}>
            <MacroBar label="Protein" value={totals.protein} max={proteinGoal} color="#FF6584" />
            <MacroBar label="Karbonhidrat" value={totals.carb} max={carbGoal} color={C.gold} />
            <MacroBar label="Yağ" value={totals.fat} max={fatGoal} color="#64B5F6" />
          </View>
        </View>

        {/* Hedef özeti */}
        <View style={s.goalRow}>
          <View style={s.goalChip}><Text style={s.goalChipLabel}>🎯 {calGoal} kal hedef</Text></View>
          <View style={s.goalChip}><Text style={s.goalChipLabel}>💪 {proteinGoal}g protein</Text></View>
          <View style={s.goalChip}><Text style={s.goalChipLabel}>🍞 {carbGoal}g karb</Text></View>
        </View>

        {/* Öğünler */}
        {byMeal.map(m => (
          <View key={m.id} style={s.mealSection}>
            <View style={s.mealHeader}>
              <Text style={s.mealIcon}>{m.icon}</Text>
              <Text style={s.mealTitle}>{m.label}</Text>
              <Text style={s.mealCal}>{m.total} kal</Text>
              <TouchableOpacity onPress={() => { setMealType(m.id); setAddModal(true); }} style={s.mealAddBtn}>
                <Ionicons name="add-circle" size={20} color={C.accent} />
              </TouchableOpacity>
            </View>
            {m.items.length === 0 ? (
              <Text style={s.mealEmpty}>Henüz yemek yok</Text>
            ) : (
              m.items.map((item, i) => (
                <View key={i} style={s.foodRow}>
                  <Text style={s.foodName}>{item.name}</Text>
                  <Text style={s.foodCal}>{item.cal} kal</Text>
                  <Text style={s.foodMacro}>P:{item.protein}g K:{item.carb}g Y:{item.fat}g</Text>
                </View>
              ))
            )}
          </View>
        ))}

        {/* Son 7 günlük özet */}
        {nutritionLog.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Geçmiş (Son 7 Gün)</Text>
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(); d.setDate(d.getDate() - i);
              const key = d.toDateString();
              const dayLog = nutritionLog.filter(e => new Date(e.date).toDateString() === key);
              const cal = dayLog.reduce((a, e) => a + (e.cal || 0), 0);
              if (cal === 0 && i > 0) return null;
              return (
                <View key={key} style={s.historyRow}>
                  <Text style={s.historyDate}>{i === 0 ? 'Bugün' : d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric' })}</Text>
                  <View style={s.historyBarWrap}>
                    <View style={[s.historyBar, { width: `${Math.min(cal / calGoal, 1) * 100}%`, backgroundColor: cal > calGoal ? '#FF6584' : C.green }]} />
                  </View>
                  <Text style={[s.historyCal, { color: cal > calGoal ? '#FF6584' : C.green }]}>{cal}</Text>
                </View>
              );
            }).filter(Boolean)}
          </>
        )}
      </ScrollView>

      {/* Yemek Ekle Modal */}
      <Modal visible={addModal} transparent animationType="slide" onRequestClose={() => setAddModal(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <TouchableOpacity onPress={() => { setAddModal(false); setShowCustom(false); setSearch(''); }}>
                <Ionicons name="close" size={22} color={C.text} />
              </TouchableOpacity>
              <Text style={s.modalTitle}>Yemek Ekle</Text>
              <TouchableOpacity onPress={() => setShowCustom(!showCustom)}>
                <Text style={{ color: C.accent, fontWeight: '700', fontSize: 13 }}>{showCustom ? 'Listeye Dön' : '+ Özel'}</Text>
              </TouchableOpacity>
            </View>

            {/* Öğün seç */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}>
                {MEAL_TYPES.map(m => (
                  <TouchableOpacity key={m.id} onPress={() => setMealType(m.id)} style={[s.mealTypeChip, mealType === m.id && s.mealTypeChipActive]}>
                    <Text style={{ fontSize: 12 }}>{m.icon} {m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {showCustom ? (
              <View style={{ padding: 16 }}>
                <Text style={s.customLabel}>Yemek Adı</Text>
                <TextInput style={s.customInput} value={custom.name} onChangeText={v => setCustom(p => ({ ...p, name: v }))} placeholder="Örn: Tavuk döner" placeholderTextColor="#444" />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[['cal', 'Kalori (kal)'], ['protein', 'Protein (g)'], ['carb', 'Karb (g)'], ['fat', 'Yağ (g)']].map(([k, lbl]) => (
                    <View key={k} style={{ flex: 1 }}>
                      <Text style={s.customLabel}>{lbl}</Text>
                      <TextInput style={s.customInput} value={custom[k]} onChangeText={v => setCustom(p => ({ ...p, [k]: v }))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor="#444" />
                    </View>
                  ))}
                </View>
                <TouchableOpacity onPress={addCustom} activeOpacity={0.85} style={{ marginTop: 12 }}>
                  <LinearGradient colors={[C.green, '#2E7D32']} style={s.addFoodBtn}>
                    <Text style={s.addFoodBtnText}>Ekle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={s.searchBox}>
                  <Ionicons name="search" size={16} color={C.sub} />
                  <TextInput
                    style={s.searchInput}
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Yemek ara..."
                    placeholderTextColor="#555"
                  />
                </View>
                <ScrollView style={{ maxHeight: 360 }}>
                  {filtered.map((food, i) => (
                    <TouchableOpacity key={i} onPress={() => addFood(food)} style={s.quickFoodRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.quickFoodName}>{food.name}</Text>
                        <Text style={s.quickFoodMacro}>P:{food.protein}g · K:{food.carb}g · Y:{food.fat}g</Text>
                      </View>
                      <Text style={s.quickFoodCal}>{food.cal} kal</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}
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
  headerSub: { color: C.sub, fontSize: 11, marginTop: 2 },
  addBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(76,175,80,0.15)', borderRadius: 20 },

  summaryRow: { flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 12 },
  ringWrap: { alignItems: 'center' },
  ringOuter: { width: 100, height: 100, borderRadius: 50, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
  ringInner: { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 6, borderLeftColor: 'transparent', borderBottomColor: 'transparent', transform: [{ rotate: '-45deg' }] },
  ringCenter: { alignItems: 'center' },
  ringVal: { fontSize: 20, fontWeight: '900' },
  ringUnit: { color: C.sub, fontSize: 10 },
  ringRemain: { color: C.sub, fontSize: 10, marginTop: 6, textAlign: 'center' },
  macrosBox: { flex: 1 },
  macroBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  macroBarLabel: { color: C.sub, fontSize: 11, width: 80 },
  macroBarBg: { flex: 1, height: 6, backgroundColor: '#2A2A3E', borderRadius: 3, overflow: 'hidden' },
  macroBarFill: { height: '100%', borderRadius: 3 },
  macroBarVal: { fontSize: 11, fontWeight: '700', width: 32, textAlign: 'right' },

  goalRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  goalChip: { backgroundColor: '#1A1A2E', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  goalChipLabel: { color: C.sub, fontSize: 11 },

  mealSection: { backgroundColor: C.card, borderRadius: 14, marginBottom: 12, overflow: 'hidden' },
  mealHeader: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8 },
  mealIcon: { fontSize: 18 },
  mealTitle: { flex: 1, color: C.text, fontSize: 14, fontWeight: '800' },
  mealCal: { color: C.green, fontSize: 13, fontWeight: '700' },
  mealAddBtn: { padding: 4 },
  mealEmpty: { color: '#444', fontSize: 12, textAlign: 'center', paddingVertical: 8, paddingHorizontal: 14 },
  foodRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#252540' },
  foodName: { flex: 1, color: C.text, fontSize: 13 },
  foodCal: { color: C.green, fontSize: 12, fontWeight: '700', width: 54, textAlign: 'right' },
  foodMacro: { color: '#555', fontSize: 10, width: 100, textAlign: 'right' },

  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 10, marginTop: 8 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  historyDate: { color: C.sub, fontSize: 11, width: 56 },
  historyBarWrap: { flex: 1, height: 6, backgroundColor: '#1A1A2E', borderRadius: 3, overflow: 'hidden' },
  historyBar: { height: '100%', borderRadius: 3 },
  historyCal: { fontSize: 11, fontWeight: '700', width: 36, textAlign: 'right' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#0F0F1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  modalTitle: { color: C.text, fontSize: 16, fontWeight: '900' },

  mealTypeChip: { backgroundColor: '#1A1A2E', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'transparent' },
  mealTypeChipActive: { borderColor: C.accent, backgroundColor: 'rgba(108,99,255,0.15)' },

  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#1A1A2E', borderRadius: 12, marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 12 },
  searchInput: { flex: 1, color: C.text, paddingVertical: 10, fontSize: 14 },

  quickFoodRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1A1A2E' },
  quickFoodName: { color: C.text, fontSize: 13, fontWeight: '600', marginBottom: 2 },
  quickFoodMacro: { color: C.sub, fontSize: 11 },
  quickFoodCal: { color: C.green, fontSize: 14, fontWeight: '900' },

  customLabel: { color: C.sub, fontSize: 11, marginBottom: 4, marginTop: 10 },
  customInput: { backgroundColor: '#1A1A2E', borderRadius: 10, padding: 10, color: C.text, fontSize: 14, borderWidth: 1, borderColor: '#2A2A3E' },
  addFoodBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  addFoodBtnText: { color: C.text, fontSize: 15, fontWeight: '800' },
});
