import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useGameStore } from '../store/gameStore';

const C = { bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF', gold: '#FFD700', text: '#FFF', sub: '#AAA', green: '#4CAF50' };

// RevenueCat lazy load — only works after npx expo run:ios with native build
function getPurchases() {
  try {
    return require('react-native-purchases').default;
  } catch {
    return null;
  }
}

const PLANS = [
  {
    id: 'monthly',
    label: 'Aylık',
    price: '₺99',
    period: '/ ay',
    rcId: 'fitquest_premium_monthly',
    tag: null,
    colors: ['#2A1A4E', '#1A1A2E'],
    border: '#6C63FF66',
  },
  {
    id: 'annual',
    label: 'Yıllık',
    price: '₺599',
    period: '/ yıl',
    rcId: 'fitquest_premium_annual',
    tag: '🔥 %50 İndirim',
    colors: ['#2A1A00', '#1A1200'],
    border: '#FFD70088',
  },
];

const FEATURES = [
  { icon: '🤖', title: 'Sınırsız AI Haftalık Plan', desc: 'Her hafta sınırsız kişisel antrenman programı oluştur', free: '3 plan/ay', premium: 'Sınırsız' },
  { icon: '💬', title: 'Öncelikli AI Koç Chat', desc: 'AI koçunla sınırsız sohbet, kişiselleştirilmiş öneri', free: '10 mesaj/gün', premium: 'Sınırsız' },
  { icon: '📊', title: 'Gelişmiş Analitik', desc: 'Detaylı ilerleme grafikleri, performans trendleri', free: '7 gün', premium: '1 yıl' },
  { icon: '🏆', title: 'Özel Rozetler & Teçhizat', desc: 'Premium üyelere özel efsane item ve rozetler', free: '❌', premium: '✅' },
  { icon: '📤', title: 'Antrenman Dışa Aktarım', desc: 'PDF/Excel olarak tüm antrenman geçmişini indir', free: '❌', premium: '✅' },
  { icon: '🎯', title: 'AI Beslenme Analizi', desc: 'Yediğin besinleri AI ile analiz et, öneri al', free: '❌', premium: '✅' },
  { icon: '👥', title: 'Sosyal Özellikler', desc: 'Arkadaş ekle, grup meydan okumaları başlat', free: 'Sınırlı', premium: 'Tam erişim' },
  { icon: '⌚', title: 'Apple Watch Senkron', desc: 'Gerçek zamanlı kalp hızı ve kalori verisi', free: '❌', premium: '✅' },
];

function PlanCard({ plan, selected, onSelect }) {
  return (
    <TouchableOpacity onPress={() => onSelect(plan.id)} activeOpacity={0.85}>
      <LinearGradient colors={plan.colors} style={[s.planCard, { borderColor: plan.border }, selected === plan.id && { borderWidth: 2 }]}>
        {plan.tag && (
          <View style={s.planTag}>
            <Text style={s.planTagText}>{plan.tag}</Text>
          </View>
        )}
        <View style={s.planRow}>
          <View style={[s.planRadio, selected === plan.id && s.planRadioActive]}>
            {selected === plan.id && <View style={s.planRadioDot} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.planLabel}>{plan.label}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[s.planPrice, plan.id === 'annual' && { color: C.gold }]}>{plan.price}</Text>
            <Text style={s.planPeriod}>{plan.period}</Text>
          </View>
        </View>
        {plan.id === 'annual' && (
          <Text style={s.planSavings}>Aylık ₺49,9 — Aylığa göre ₺49,1 tasarruf</Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default function PremiumScreen() {
  const navigation = useNavigation();
  const { premium, activatePremium } = useGameStore();
  const [selected, setSelected] = useState('annual');
  const [loading, setLoading] = useState(false);
  const [rcAvailable, setRcAvailable] = useState(false);

  useEffect(() => {
    const Purchases = getPurchases();
    if (Purchases && Platform.OS === 'ios') {
      try {
        Purchases.configure({ apiKey: 'YOUR_REVENUECAT_IOS_KEY' });
        setRcAvailable(true);
      } catch {
        setRcAvailable(false);
      }
    }
  }, []);

  async function handlePurchase() {
    if (premium.isActive) {
      Alert.alert('Zaten Premium!', 'Aktif bir premium üyeliğin var.');
      return;
    }

    const Purchases = getPurchases();

    if (!Purchases || !rcAvailable) {
      // Dev/simulator fallback — simulate purchase
      Alert.alert(
        'Geliştirici Modu',
        'App Store bağlantısı yok. Premium aktif edilsin mi? (Gerçek uygulama RevenueCat ile ödeme alır.)',
        [
          { text: 'İptal', style: 'cancel' },
          {
            text: 'Aktif Et',
            onPress: () => {
              activatePremium(selected);
              Alert.alert('Premium Aktif! 🎉', 'FitQuest Premium üyeliğin başladı. Tüm özellikler açıldı!');
              navigation.goBack();
            },
          },
        ],
      );
      return;
    }

    setLoading(true);
    try {
      const plan = PLANS.find(p => p.id === selected);
      const offerings = await Purchases.getOfferings();
      const pkg = offerings.current?.availablePackages?.find(p => p.product.productIdentifier === plan.rcId);
      if (!pkg) throw new Error('Paket bulunamadı');
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      if (customerInfo.entitlements.active?.premium) {
        activatePremium(selected);
        Alert.alert('Premium Aktif! 🎉', 'FitQuest Premium başladı. Tüm özellikler açıldı!');
        navigation.goBack();
      }
    } catch (e) {
      if (!e.userCancelled) Alert.alert('Satın Alma Hatası', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRestore() {
    const Purchases = getPurchases();
    if (!Purchases || !rcAvailable) {
      Alert.alert('Bilgi', 'Gerçek cihazda App Store üzerinden geri yükleme yapılır.');
      return;
    }
    setLoading(true);
    try {
      const { customerInfo } = await Purchases.restorePurchases();
      if (customerInfo.entitlements.active?.premium) {
        activatePremium('restored');
        Alert.alert('Geri Yüklendi ✅', 'Premium üyeliğin geri yüklendi.');
        navigation.goBack();
      } else {
        Alert.alert('Premium Bulunamadı', 'Bu hesapta aktif premium üyelik yok.');
      }
    } catch (e) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  }

  if (premium.isActive) {
    const exp = new Date(premium.expiresAt).toLocaleDateString('tr-TR');
    return (
      <View style={s.container}>
        <LinearGradient colors={['#1A1200', '#0F0F1A']} style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>⭐ FitQuest Premium</Text>
          <View style={{ width: 40 }} />
        </LinearGradient>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Text style={{ fontSize: 64, marginBottom: 16 }}>👑</Text>
          <Text style={{ color: C.gold, fontSize: 24, fontWeight: '900', marginBottom: 8 }}>Premium Aktif!</Text>
          <Text style={{ color: C.sub, fontSize: 14, textAlign: 'center', lineHeight: 22 }}>
            Tüm premium özellikler açık.{'\n'}Plan: {premium.plan}{'\n'}Bitiş: {exp}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <LinearGradient colors={['#1A1200', '#0F0F1A']} style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>⭐ FitQuest Premium</Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Hero */}
        <LinearGradient colors={['#2A1A00', '#1A1200', '#0F0F1A']} style={s.hero}>
          <Text style={s.heroEmoji}>👑</Text>
          <Text style={s.heroTitle}>Fitness'ını Bir Üst Seviyeye Taşı</Text>
          <Text style={s.heroSub}>AI koç, sınırsız plan, gelişmiş analitik ve çok daha fazlası</Text>
        </LinearGradient>

        {/* Plan seçimi */}
        <View style={{ padding: 16 }}>
          <Text style={s.sectionTitle}>Plan Seç</Text>
          {PLANS.map(plan => (
            <PlanCard key={plan.id} plan={plan} selected={selected} onSelect={setSelected} />
          ))}

          {/* Özellikler */}
          <Text style={[s.sectionTitle, { marginTop: 8 }]}>Ne Kazanırsın?</Text>
          <View style={s.featuresCard}>
            <View style={s.featureHeader}>
              <Text style={[s.featureCol, { flex: 2 }]}>Özellik</Text>
              <Text style={s.featureCol}>Ücretsiz</Text>
              <Text style={[s.featureCol, { color: C.gold }]}>Premium</Text>
            </View>
            {FEATURES.map((f, i) => (
              <View key={i} style={[s.featureRow, i % 2 === 1 && s.featureRowAlt]}>
                <View style={{ flex: 2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 16 }}>{f.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.featureName}>{f.title}</Text>
                    <Text style={s.featureDesc}>{f.desc}</Text>
                  </View>
                </View>
                <Text style={[s.featureVal, { color: C.sub }]}>{f.free}</Text>
                <Text style={[s.featureVal, { color: C.gold }]}>{f.premium}</Text>
              </View>
            ))}
          </View>

          {/* Güven rozetleri */}
          <View style={s.trustRow}>
            {['🔒 Güvenli Ödeme', '↩️ İptal İstediğinde', '🍎 App Store'].map((t, i) => (
              <View key={i} style={s.trustChip}>
                <Text style={s.trustText}>{t}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Satın Al butonu — bottom fixed */}
      <View style={s.buyFooter}>
        <TouchableOpacity onPress={handlePurchase} disabled={loading} activeOpacity={0.85}>
          <LinearGradient colors={['#B8860B', '#FFD700', '#B8860B']} style={s.buyBtn}>
            {loading
              ? <ActivityIndicator color="#000" />
              : <Text style={s.buyBtnText}>
                  {selected === 'annual' ? '₺599 / Yıl — Premium Başlat' : '₺99 / Ay — Premium Başlat'}
                </Text>
            }
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleRestore} style={{ marginTop: 12, alignItems: 'center' }}>
          <Text style={{ color: C.sub, fontSize: 12 }}>Satın Alımı Geri Yükle</Text>
        </TouchableOpacity>
        <Text style={s.legalText}>
          Ödeme Apple ID'ne faturalanır. Abonelik yenilenebilir. İptal için Ayarlar &gt; Apple ID &gt; Abonelikler.
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: C.text, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  hero: { padding: 32, alignItems: 'center' },
  heroEmoji: { fontSize: 56, marginBottom: 12 },
  heroTitle: { color: C.gold, fontSize: 22, fontWeight: '900', textAlign: 'center', marginBottom: 8 },
  heroSub: { color: C.sub, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  sectionTitle: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 12 },
  planCard: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, position: 'relative' },
  planTag: { position: 'absolute', top: -10, right: 16, backgroundColor: C.gold, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  planTagText: { color: '#000', fontSize: 11, fontWeight: '800' },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  planRadio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#444', alignItems: 'center', justifyContent: 'center' },
  planRadioActive: { borderColor: C.gold },
  planRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.gold },
  planLabel: { color: C.text, fontSize: 16, fontWeight: '700' },
  planPrice: { color: C.accent, fontSize: 22, fontWeight: '900' },
  planPeriod: { color: C.sub, fontSize: 11 },
  planSavings: { color: C.green, fontSize: 11, marginTop: 8 },
  featuresCard: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  featureHeader: { flexDirection: 'row', padding: 12, backgroundColor: '#252540' },
  featureCol: { flex: 1, color: C.sub, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  featureRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 4 },
  featureRowAlt: { backgroundColor: '#0F0F20' },
  featureName: { color: C.text, fontSize: 12, fontWeight: '600' },
  featureDesc: { color: C.sub, fontSize: 10, marginTop: 1 },
  featureVal: { flex: 1, fontSize: 11, textAlign: 'center', fontWeight: '700' },
  trustRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 16 },
  trustChip: { backgroundColor: C.card, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  trustText: { color: C.sub, fontSize: 11 },
  buyFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: C.bg, padding: 16, borderTopWidth: 1, borderTopColor: '#1A1A2E' },
  buyBtn: { borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  buyBtnText: { color: '#000', fontSize: 15, fontWeight: '900' },
  legalText: { color: '#333', fontSize: 10, textAlign: 'center', marginTop: 10, lineHeight: 14 },
});
