import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameStore } from '../store/gameStore';

const { width } = Dimensions.get('window');
const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA' };
const RARITY_COLORS = { common: '#9E9E9E', rare: '#4FC3F7', epic: '#CE93D8', legendary: '#FFD700' };
const RARITY_NAMES = { common: 'Sıradan', rare: 'Nadir', epic: 'Destansı', legendary: 'Efsane' };
const RARITY_BG = { common: 'rgba(158,158,158,0.1)', rare: 'rgba(79,195,247,0.1)', epic: 'rgba(206,147,216,0.1)', legendary: 'rgba(255,215,0,0.15)' };

function ItemCard({ item, isEquipped, onEquip }) {
  const color = RARITY_COLORS[item.rarity];
  return (
    <TouchableOpacity
      style={[styles.itemCard, { borderColor: color + '66', backgroundColor: RARITY_BG[item.rarity] }, isEquipped && styles.itemEquipped]}
      onPress={onEquip}
      activeOpacity={0.8}
    >
      {isEquipped && <View style={styles.equippedBadge}><Text style={styles.equippedText}>Giyili</Text></View>}
      <Text style={styles.itemIcon}>{item.icon}</Text>
      <Text style={[styles.itemName, { color }]}>{item.name}</Text>
      <Text style={styles.itemRarity}>{RARITY_NAMES[item.rarity]}</Text>
      <Text style={styles.itemBonus}>+{item.bonus} {item.stat === 'strength' ? 'Güç' : item.stat === 'speed' ? 'Hız' : 'Dayan.'}</Text>
    </TouchableOpacity>
  );
}

export default function InventoryScreen() {
  const { inventory, equipped, equipItem, character } = useGameStore();

  const equippedIds = new Set(Object.values(equipped).filter(Boolean).map(i => i.uid));

  function handleEquip(item) {
    if (equippedIds.has(item.uid)) return;
    Alert.alert(
      `${item.icon} ${item.name}`,
      `+${item.bonus} ${item.stat} bonusu giyilecek. Devam?`,
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Giy!', onPress: () => equipItem(item) },
      ]
    );
  }

  const equippedItems = Object.values(equipped).filter(Boolean);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={styles.header}>
          <Text style={styles.pageTitle}>Envanter</Text>
          <Text style={styles.headerSub}>{inventory.length} eşya bulundu</Text>
        </LinearGradient>

        <View style={styles.content}>
          {equippedItems.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Giyili Ekipman ⚔️</Text>
              <View style={styles.equippedRow}>
                {equippedItems.map(item => (
                  <View key={item.uid} style={[styles.equippedSlot, { borderColor: RARITY_COLORS[item.rarity] + '88' }]}>
                    <Text style={styles.equippedSlotIcon}>{item.icon}</Text>
                    <Text style={[styles.equippedSlotName, { color: RARITY_COLORS[item.rarity] }]}>{item.name}</Text>
                    <Text style={styles.equippedSlotBonus}>+{item.bonus}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {inventory.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🎁</Text>
              <Text style={styles.emptyTitle}>Henüz eşya yok</Text>
              <Text style={styles.emptyDesc}>Antrenman yap ve şans eseri ekipman düşür!</Text>
              <Text style={styles.emptySmall}>Drop şansı: %30-60 (level ile artar)</Text>
            </View>
          ) : (
            <>
              <Text style={styles.sectionTitle}>Tüm Eşyalar ({inventory.length})</Text>
              <View style={styles.grid}>
                {inventory.map(item => (
                  <ItemCard
                    key={item.uid}
                    item={item}
                    isEquipped={equippedIds.has(item.uid)}
                    onEquip={() => handleEquip(item)}
                  />
                ))}
              </View>
            </>
          )}

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Drop Oranları</Text>
            {[['🩶', 'Sıradan', '50%'], ['💙', 'Nadir', '30%'], ['💜', 'Destansı', '15%'], ['💛', 'Efsane', '5%']].map(([e, name, rate]) => (
              <View key={name} style={styles.infoRow}>
                <Text>{e}</Text>
                <Text style={styles.infoName}>{name}</Text>
                <Text style={styles.infoRate}>{rate}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const CARD_W = (width - 48) / 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 55, paddingBottom: 20, paddingHorizontal: 16 },
  pageTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },
  content: { padding: 16 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 12, marginTop: 4 },
  equippedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  equippedSlot: { backgroundColor: C.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1.5, minWidth: 80 },
  equippedSlotIcon: { fontSize: 28, marginBottom: 4 },
  equippedSlotName: { fontSize: 11, fontWeight: '700', textAlign: 'center', marginBottom: 2 },
  equippedSlotBonus: { color: C.sub, fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  itemCard: { width: CARD_W, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1.5 },
  itemEquipped: { opacity: 0.6 },
  equippedBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: C.accent, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 },
  equippedText: { color: '#FFF', fontSize: 9, fontWeight: '700' },
  itemIcon: { fontSize: 30, marginBottom: 6 },
  itemName: { fontSize: 11, fontWeight: '700', textAlign: 'center', marginBottom: 3 },
  itemRarity: { color: C.sub, fontSize: 10, marginBottom: 4 },
  itemBonus: { color: '#4CAF50', fontSize: 11, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  emptyDesc: { color: C.sub, fontSize: 14, textAlign: 'center', marginBottom: 8 },
  emptySmall: { color: '#555', fontSize: 12 },
  infoCard: { backgroundColor: C.card, borderRadius: 16, padding: 16 },
  infoTitle: { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  infoName: { flex: 1, color: C.sub, fontSize: 13 },
  infoRate: { color: C.accent, fontSize: 13, fontWeight: '700' },
});
