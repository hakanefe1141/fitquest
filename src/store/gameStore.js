import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

const XP_PER_LEVEL = 500;

const SEASONS = [
  { id: 'summer_2026', name: 'Yaz Sezonu', icon: '☀️', color: '#FF6B35', endDate: '2026-09-01',
    tiers: [
      { level: 1, reward: 'Yaz Savaşçısı Rozeti 🏖️', xpRequired: 500 },
      { level: 2, reward: 'Güneş Kalkanı 🛡️', xpRequired: 1000 },
      { level: 3, reward: 'Alev Avatar Çerçevesi 🔥', xpRequired: 2000 },
      { level: 4, reward: 'Yaz Efsanesi Unvanı 👑', xpRequired: 3500 },
      { level: 5, reward: 'Ejderha Kostümü 🐉', xpRequired: 5000 },
    ],
  },
];

const CHARACTER_CLASSES = [
  { id: 'warrior', name: 'Savaşçı', icon: '⚔️', desc: 'Güç odaklı. Gym antrenmanlarından bonus XP.', bonus: 'gym' },
  { id: 'runner', name: 'Koşucu', icon: '🏃', desc: 'Hız odaklı. Koşu antrenmanlarından bonus XP.', bonus: 'running' },
  { id: 'ninja', name: 'Ninja', icon: '🥷', desc: 'Dengeli. Streak bonusları daha yüksek.', bonus: 'streak' },
  { id: 'swimmer', name: 'Yüzücü', icon: '🏊', desc: 'Dayanıklılık odaklı. Uzun antrenmanlarda bonus.', bonus: 'endurance' },
];

const LOOT_TABLE = [
  { id: 'iron_sword', name: 'Demir Kılıç', icon: '🗡️', rarity: 'common', stat: 'strength', bonus: 0.5, type: 'weapon' },
  { id: 'speed_boots', name: 'Hız Çizmeleri', icon: '👟', rarity: 'common', stat: 'speed', bonus: 0.5, type: 'boots' },
  { id: 'iron_shield', name: 'Demir Kalkan', icon: '🛡️', rarity: 'common', stat: 'endurance', bonus: 0.5, type: 'shield' },
  { id: 'silver_sword', name: 'Gümüş Kılıç', icon: '⚔️', rarity: 'rare', stat: 'strength', bonus: 1.5, type: 'weapon' },
  { id: 'wind_boots', name: 'Rüzgar Çizmeleri', icon: '💨', rarity: 'rare', stat: 'speed', bonus: 1.5, type: 'boots' },
  { id: 'dragon_shield', name: 'Ejderha Kalkanı', icon: '🔰', rarity: 'rare', stat: 'endurance', bonus: 1.5, type: 'shield' },
  { id: 'gold_sword', name: 'Altın Kılıç', icon: '✨', rarity: 'epic', stat: 'strength', bonus: 3, type: 'weapon' },
  { id: 'thunder_boots', name: 'Şimşek Çizmeleri', icon: '⚡', rarity: 'epic', stat: 'speed', bonus: 3, type: 'boots' },
  { id: 'legend_ring', name: 'Efsane Yüzüğü', icon: '💍', rarity: 'legendary', stat: 'strength', bonus: 5, type: 'ring' },
  { id: 'phoenix_armor', name: 'Anka Zırhı', icon: '🦅', rarity: 'legendary', stat: 'endurance', bonus: 5, type: 'armor' },
];

const STORY_CHAPTERS = [
  { id: 1, title: 'Uyanış', icon: '🌅', desc: 'Karanlık bir dünyada gözlerini açıyorsun. Bedeni güçlendirmek, ruhunu kurtaracak...', requiredLevel: 1, reward: 200 },
  { id: 2, title: 'İlk Sınav', icon: '⚔️', desc: 'Köy koruyucusu seni sınıyor. Antrenmanın gerçek bir savaşa dönüşüyor.', requiredLevel: 3, reward: 300 },
  { id: 3, title: 'Ormanın Sırrı', icon: '🌲', desc: 'Antik ormanın derinliklerinde, güç taşları arıyorsun. Yol uzun ve zorlu.', requiredLevel: 5, reward: 400 },
  { id: 4, title: 'Dağ Titani', icon: '🏔️', desc: 'Karın zirvesinde seni bekleyen dev, bugüne kadar hiç yenilmedi.', requiredLevel: 8, reward: 600 },
  { id: 5, title: 'Son Savaş', icon: '👑', desc: 'Karanlık lord tüm gücüyle karşında. Tüm antrenmanların bu an için vardı.', requiredLevel: 15, reward: 1000 },
];

const SIMULATED_LEADERBOARD = [
  { id: 'user', name: 'Sen', level: 1, totalXp: 0, avatar: '⚔️', isUser: true },
  { id: 'ali', name: 'Ali K.', level: 4, totalXp: 2100, avatar: '🏃' },
  { id: 'zeynep', name: 'Zeynep M.', level: 7, totalXp: 4800, avatar: '🥷' },
  { id: 'mehmet', name: 'Mehmet T.', level: 2, totalXp: 850, avatar: '🏊' },
  { id: 'ayse', name: 'Ayşe N.', level: 10, totalXp: 8200, avatar: '⚔️' },
  { id: 'can', name: 'Can B.', level: 5, totalXp: 3100, avatar: '🏃' },
  { id: 'elif', name: 'Elif S.', level: 3, totalXp: 1600, avatar: '🥷' },
];

const INITIAL_STATE = {
  isOnboarded: false,
  character: {
    name: '',
    class: null,
    level: 1,
    xp: 0,
    xpToNext: XP_PER_LEVEL,
    totalXp: 0,
    stats: { strength: 1, speed: 1, endurance: 1 },
  },
  preferences: {
    sports: [],        // ['gym', 'running', 'cycling', 'swimming', 'boxing', 'hiit']
    goal: null,        // 'muscle' | 'fat_loss' | 'endurance' | 'general'
    level: null,       // 'beginner' | 'intermediate' | 'advanced'
    daysPerWeek: 3,
  },
  profile: {
    gender: 'male',   // 'male' | 'female'
    age: null,        // number
    height: null,     // cm
    weight: null,     // kg
    avatar: null,     // local image URI
  },
  streak: { current: 0, longest: 0, lastActivityDate: null, shields: 2 },
  badges: [],
  workouts: [],
  recoveryDays: [],
  plannedWorkouts: [],
  inventory: [],
  equipped: { weapon: null, boots: null, shield: null, ring: null, armor: null },
  story: { currentChapter: 1, completedChapters: [] },
  season: { current: SEASONS[0], seasonXp: 0, unlockedTiers: [], claimedRewards: [] },
  notifications: {
    enabled: true,
    reminderHour: 19,
    reminderMinute: 0,
    workoutDays: [1, 2, 3, 4, 5],
    streakWarning: true,
    streakWarningHour: 20,
    waterReminder: false,
    waterIntervalHours: 3,
    weeklySummary: true,
    questReminder: true,
    levelUp: true,
  },
  aiQuests: { daily: [], weekly: [], lastDailyGen: null, lastWeeklyGen: null },
  savedProgram: null,
  aiWeeklyPlan: { plan: null, lastGen: null },
  bodyMeasurements: [],
  nutritionLog: [],
  premium: { isActive: false, plan: null, expiresAt: null, aiPlansUsed: 0, aiPlansLimit: 3 },
  social: { friends: [], challenges: [], sharedWorkouts: [] },
};

const BADGES = [
  { id: 'first_workout', name: 'İlk Adım', desc: 'İlk antrenmanını tamamla', icon: '🥊', xp: 100 },
  { id: 'first_recovery', name: 'Akıllı Sporcu', desc: 'İlk dinlenme gününü kaydet', icon: '😴', xp: 50 },
  { id: 'streak_3', name: '3 Gün Streak', desc: '3 gün üst üste aktif ol', icon: '🔥', xp: 150 },
  { id: 'streak_7', name: 'Haftalık Savaşçı', desc: '7 gün üst üste aktif ol', icon: '⚡', xp: 300 },
  { id: 'streak_30', name: 'Demir İrade', desc: '30 gün üst üste aktif ol', icon: '💎', xp: 1000 },
  { id: 'shield_used', name: 'Kalkan Ustası', desc: 'Streak kalkanı kullan', icon: '🛡️', xp: 75 },
  { id: 'level_5', name: 'Acemi Savaşçı', desc: '5. seviyeye ulaş', icon: '⚔️', xp: 200 },
  { id: 'level_10', name: 'Usta Savaşçı', desc: '10. seviyeye ulaş', icon: '🗡️', xp: 500 },
  { id: 'total_10', name: '10 Antrenman', desc: '10 antrenman tamamla', icon: '🏋️', xp: 250 },
  { id: 'first_loot', name: 'Şanslı Avcı', desc: 'İlk ekipmanı bul', icon: '🎁', xp: 100 },
  { id: 'legendary_loot', name: 'Efsane Güç', desc: 'Efsane ekipman bul', icon: '✨', xp: 500 },
  { id: 'story_ch1', name: 'Kahraman Yolculuğu', desc: 'Hikaye bölüm 1\'i tamamla', icon: '📖', xp: 200 },
  { id: 'boss_first', name: 'İlk Boss', desc: 'İlk boss\'u yen', icon: '👑', xp: 400 },
];

const BOSSES = [
  { id: 'sloth_demon', name: 'Tembellik Canavarı', hp: 100, requiredWorkouts: 3, reward: 500, icon: '😴' },
  { id: 'sugar_dragon', name: 'Şeker Ejderhası', hp: 200, requiredWorkouts: 5, reward: 800, icon: '🐉' },
  { id: 'fatigue_titan', name: 'Yorgunluk Titani', hp: 400, requiredWorkouts: 10, reward: 1500, icon: '💀' },
];

function calcLevel(xp) { return Math.floor(xp / XP_PER_LEVEL) + 1; }
function calcXpInLevel(xp) { return xp % XP_PER_LEVEL; }

function getWorkoutXp(type, duration, charClass) {
  const BASE = { running: 1.5, gym: 2, swimming: 2, cycling: 1.2, yoga: 1, other: 1 };
  let base = Math.round(duration * (BASE[type] || 1) * 10);
  if (charClass?.bonus === type) base = Math.round(base * 1.25);
  if (charClass?.bonus === 'endurance' && duration >= 60) base = Math.round(base * 1.2);
  return base;
}

function updateStats(stats, type, equipped) {
  const u = { ...stats };
  if (type === 'running' || type === 'cycling') u.speed += 0.1;
  if (type === 'gym') u.strength += 0.1;
  if (type === 'swimming' || type === 'yoga') u.endurance += 0.1;
  else u.endurance += 0.05;
  const eq = Object.values(equipped).filter(Boolean);
  const bonuses = eq.reduce((acc, item) => {
    if (item) acc[item.stat] = (acc[item.stat] || 0) + item.bonus;
    return acc;
  }, {});
  return {
    strength: Math.round((u.strength + (bonuses.strength || 0)) * 10) / 10,
    speed: Math.round((u.speed + (bonuses.speed || 0)) * 10) / 10,
    endurance: Math.round((u.endurance + (bonuses.endurance || 0)) * 10) / 10,
  };
}

function rollLoot(workoutType, level) {
  const roll = Math.random();
  let dropChance = 0.3 + level * 0.01;
  if (dropChance > 0.6) dropChance = 0.6;
  if (roll > dropChance) return null;
  const rarityRoll = Math.random();
  let pool;
  if (rarityRoll < 0.05) pool = LOOT_TABLE.filter(i => i.rarity === 'legendary');
  else if (rarityRoll < 0.2) pool = LOOT_TABLE.filter(i => i.rarity === 'epic');
  else if (rarityRoll < 0.5) pool = LOOT_TABLE.filter(i => i.rarity === 'rare');
  else pool = LOOT_TABLE.filter(i => i.rarity === 'common');
  return { ...pool[Math.floor(Math.random() * pool.length)], foundAt: Date.now(), uid: Date.now() };
}

function checkBadges(state, earnedIds) {
  const already = new Set(earnedIds);
  const newIds = [];
  if (!already.has('first_workout') && state.workouts.length >= 1) newIds.push('first_workout');
  if (!already.has('first_recovery') && state.recoveryDays.length >= 1) newIds.push('first_recovery');
  if (!already.has('streak_3') && state.streak.current >= 3) newIds.push('streak_3');
  if (!already.has('streak_7') && state.streak.current >= 7) newIds.push('streak_7');
  if (!already.has('streak_30') && state.streak.current >= 30) newIds.push('streak_30');
  if (!already.has('level_5') && state.character.level >= 5) newIds.push('level_5');
  if (!already.has('level_10') && state.character.level >= 10) newIds.push('level_10');
  if (!already.has('total_10') && state.workouts.length >= 10) newIds.push('total_10');
  if (!already.has('first_loot') && state.inventory.length >= 1) newIds.push('first_loot');
  if (!already.has('legendary_loot') && state.inventory.some(i => i.rarity === 'legendary')) newIds.push('legendary_loot');
  if (!already.has('story_ch1') && state.story.completedChapters.includes(1)) newIds.push('story_ch1');
  return newIds.map(id => ({ ...BADGES.find(b => b.id === id), earnedAt: Date.now() }));
}

const SPORT_NAMES = { gym: 'Gym', running: 'Koşu', cycling: 'Bisiklet', swimming: 'Yüzme', boxing: 'Boks', hiit: 'HIIT', other: 'Diğer' };

function getAiSuggestion(workouts, charClass, preferences) {
  const preferredSports = (preferences?.sports?.length > 0) ? preferences.sports : ['gym', 'running'];
  const goal = preferences?.goal || 'general';
  const level = preferences?.level || 'beginner';

  const durationMap = { beginner: 30, intermediate: 45, advanced: 60 };
  const baseDuration = durationMap[level] || 40;

  if (workouts.length === 0) {
    const first = preferredSports[0];
    return { type: first, duration: baseDuration, reason: `${SPORT_NAMES[first]} ile başlamak için harika bir gün! Hedefin: ${goal === 'muscle' ? 'kas kütlesi' : goal === 'fat_loss' ? 'yağ yakma' : goal === 'endurance' ? 'dayanıklılık' : 'genel form'} 💪` };
  }

  const last = workouts[0];
  const daySince = (Date.now() - last.date) / 86400000;

  if (daySince > 2) {
    const pick = preferredSports[0];
    return { type: pick, duration: baseDuration, reason: `${Math.floor(daySince)} gündür antrenman yok! ${SPORT_NAMES[pick]} ile geri dön 🔥` };
  }

  const typeCounts = workouts.slice(0, 7).reduce((acc, w) => { acc[w.type] = (acc[w.type] || 0) + 1; return acc; }, {});
  const leastDone = [...preferredSports].sort((a, b) => (typeCounts[a] || 0) - (typeCounts[b] || 0))[0];

  if (goal === 'muscle') {
    if (last.type === 'gym') {
      const cardio = preferredSports.find(s => s !== 'gym') || 'running';
      return { type: cardio, duration: baseDuration, reason: 'Dün kas çalıştırdın, bugün hafif kardiyo yağ yakar ve toparlanmayı hızlandırır' };
    }
    return { type: 'gym', duration: baseDuration, reason: 'Kas hedefin için bugün ağırlık günü! Progressive overload uygula' };
  }

  if (goal === 'fat_loss') {
    const cardioOptions = preferredSports.filter(s => ['running', 'cycling', 'hiit', 'swimming'].includes(s));
    const pick = cardioOptions.length > 0 ? cardioOptions[Math.floor(Math.random() * cardioOptions.length)] : preferredSports[0];
    return { type: pick, duration: Math.round(baseDuration * 1.2), reason: 'Yağ yakma için kardiyo en etkili yöntem! Kalp atış hızını %70-80 bölgesinde tut' };
  }

  if (goal === 'endurance') {
    const enduranceSports = preferredSports.filter(s => ['running', 'cycling', 'swimming'].includes(s));
    const pick = enduranceSports.length > 0 ? enduranceSports[0] : preferredSports[0];
    return { type: pick, duration: Math.round(baseDuration * 1.3), reason: 'Dayanıklılık için uzun tempolu antrenman. Zone 2 kalp atışında kal' };
  }

  return { type: leastDone, duration: baseDuration, reason: `Bu hafta ${SPORT_NAMES[leastDone] || leastDone} az yaptın, dengeli gelişim için bugün dene!` };
}

export const useGameStore = create(
  persist(
    (set, get) => ({
  ...INITIAL_STATE,

  completeOnboarding: (name, charClassId, preferences, profile) => {
    const charClass = CHARACTER_CLASSES.find(c => c.id === charClassId);
    set(s => ({
      isOnboarded: true,
      character: { ...s.character, name, class: charClass },
      preferences: { ...s.preferences, ...preferences },
      profile: { ...s.profile, ...(profile || {}) },
    }));
  },

  addWorkout: (workout) => {
    const state = get();
    const xpGained = getWorkoutXp(workout.type, workout.duration, state.character.class);
    const newTotalXp = state.character.totalXp + xpGained;
    const newStats = updateStats(state.character.stats, workout.type, state.equipped);
    const today = new Date().toDateString();
    const lastDate = state.streak.lastActivityDate;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    let newStreak = state.streak.current;
    if (lastDate !== today) newStreak = lastDate === yesterday ? newStreak + 1 : 1;
    const lootDrop = rollLoot(workout.type, state.character.level);
    const newInventory = lootDrop ? [lootDrop, ...state.inventory] : state.inventory;
    const newWorkouts = [{ ...workout, id: Date.now(), xpGained, date: Date.now() }, ...state.workouts];
    const newSeasonXp = state.season.seasonXp + xpGained;
    const newUnlocked = state.season.current.tiers
      .filter(t => !state.season.unlockedTiers.includes(t.level) && newSeasonXp >= t.xpRequired)
      .map(t => t.level);
    const tempState = { ...state, workouts: newWorkouts, inventory: newInventory, character: { ...state.character, level: calcLevel(newTotalXp), totalXp: newTotalXp }, streak: { ...state.streak, current: newStreak } };
    const newBadges = checkBadges(tempState, state.badges.map(b => b.id));
    const badgeXp = newBadges.reduce((s, b) => s + b.xp, 0);
    const finalXp = newTotalXp + badgeXp;
    const leveledUp = calcLevel(finalXp) > state.character.level;
    set({
      workouts: newWorkouts,
      inventory: newInventory,
      character: { ...state.character, level: calcLevel(finalXp), xp: calcXpInLevel(finalXp), totalXp: finalXp, xpToNext: XP_PER_LEVEL, stats: newStats },
      streak: { current: newStreak, longest: Math.max(newStreak, state.streak.longest), lastActivityDate: today, shields: state.streak.shields },
      badges: [...state.badges, ...newBadges],
      season: { ...state.season, seasonXp: newSeasonXp + badgeXp, unlockedTiers: [...state.season.unlockedTiers, ...newUnlocked] },
    });
    return { xpGained, leveledUp, newBadges, lootDrop, newSeasonTiers: newUnlocked };
  },

  addRecoveryDay: (note = '') => {
    const state = get();
    const today = new Date().toDateString();
    if (state.streak.lastActivityDate === today) return { alreadyLogged: true };
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    let newStreak = state.streak.current;
    if (state.streak.lastActivityDate === yesterday) newStreak += 1;
    else if (!state.streak.lastActivityDate) newStreak = 0;
    const newRecovery = [{ id: Date.now(), note, date: Date.now(), dateStr: today }, ...state.recoveryDays];
    const newBadges = checkBadges({ ...state, recoveryDays: newRecovery, streak: { ...state.streak, current: newStreak } }, state.badges.map(b => b.id));
    set({ recoveryDays: newRecovery, streak: { current: newStreak, longest: Math.max(newStreak, state.streak.longest), lastActivityDate: today, shields: state.streak.shields }, badges: [...state.badges, ...newBadges] });
    return { success: true, newBadges };
  },

  useStreakShield: () => {
    const state = get();
    if (state.streak.shields <= 0) return { failed: true, reason: 'Kalkanın kalmadı!' };
    const today = new Date().toDateString();
    if (state.streak.lastActivityDate === today) return { failed: true, reason: 'Bugün zaten aktifsin!' };
    const alreadyHasBadge = state.badges.some(b => b.id === 'shield_used');
    const newBadges = alreadyHasBadge ? [] : [{ ...BADGES.find(b => b.id === 'shield_used'), earnedAt: Date.now() }];
    set(s => ({ streak: { ...s.streak, shields: s.streak.shields - 1, lastActivityDate: today }, badges: [...s.badges, ...newBadges] }));
    return { success: true, shieldsLeft: state.streak.shields - 1, newBadges };
  },

  equipItem: (item) => {
    set(s => ({ equipped: { ...s.equipped, [item.type]: item } }));
  },

  completeStoryChapter: (chapterId) => {
    const state = get();
    if (state.story.completedChapters.includes(chapterId)) return;
    const chapter = STORY_CHAPTERS.find(c => c.id === chapterId);
    if (!chapter) return;
    const newTotalXp = state.character.totalXp + chapter.reward;
    set(s => ({
      story: { currentChapter: chapterId + 1, completedChapters: [...s.story.completedChapters, chapterId] },
      character: { ...s.character, totalXp: newTotalXp, level: calcLevel(newTotalXp), xp: calcXpInLevel(newTotalXp) },
    }));
  },

  addPlannedWorkout: (planned) => set(s => ({ plannedWorkouts: [...s.plannedWorkouts, { ...planned, id: Date.now() }] })),
  removePlannedWorkout: (id) => set(s => ({ plannedWorkouts: s.plannedWorkouts.filter(p => p.id !== id) })),
  updateNotifications: (prefs) => set(s => ({ notifications: { ...s.notifications, ...prefs } })),
  setCharacterName: (name) => set(s => ({ character: { ...s.character, name } })),

  getBossProgress: () => {
    const state = get();
    const boss = BOSSES[0];
    const weekAgo = Date.now() - 7 * 86400000;
    const weeklyWorkouts = state.workouts.filter(w => w.date > weekAgo).length;
    return { boss, progress: Math.min(weeklyWorkouts / boss.requiredWorkouts, 1), workoutsDone: weeklyWorkouts, workoutsNeeded: boss.requiredWorkouts };
  },

  getWeeklySummary: () => {
    const state = get();
    const weekAgo = Date.now() - 7 * 86400000;
    const weeklyWorkouts = state.workouts.filter(w => w.date > weekAgo);
    const weeklyRecovery = state.recoveryDays.filter(r => r.date > weekAgo);
    return {
      weeklyWorkouts,
      totalDuration: weeklyWorkouts.reduce((s, w) => s + w.duration, 0),
      totalXp: weeklyWorkouts.reduce((s, w) => s + w.xpGained, 0),
      byType: weeklyWorkouts.reduce((acc, w) => { acc[w.type] = (acc[w.type] || 0) + 1; return acc; }, {}),
      dailyActivity: Array.from({ length: 7 }, (_, i) => {
        const day = new Date(Date.now() - (6 - i) * 86400000).toDateString();
        return { day, hasWorkout: weeklyWorkouts.some(w => new Date(w.date).toDateString() === day), hasRecovery: weeklyRecovery.some(r => new Date(r.date).toDateString() === day) };
      }),
      recoveryCount: weeklyRecovery.length,
    };
  },

  getAiSuggestion: () => {
    const state = get();
    return getAiSuggestion(state.workouts, state.character.class, state.preferences);
  },

  getLeaderboard: () => {
    const state = get();
    const board = SIMULATED_LEADERBOARD.map(p =>
      p.isUser ? { ...p, name: state.character.name || 'Sen', level: state.character.level, totalXp: state.character.totalXp, avatar: state.character.class?.icon || '⚔️' } : p
    );
    return board.sort((a, b) => b.totalXp - a.totalXp).map((p, i) => ({ ...p, rank: i + 1 }));
  },

  setAiQuests: (type, quests) => set(s => ({
    aiQuests: {
      ...s.aiQuests,
      [type]: quests,
      [type === 'daily' ? 'lastDailyGen' : 'lastWeeklyGen']: Date.now(),
    },
  })),

  setSavedProgram: (program) => set({ savedProgram: program }),
  setAiWeeklyPlan: (plan) => set({ aiWeeklyPlan: { plan, lastGen: Date.now() } }),
  addBodyMeasurement: (entry) => set(s => ({ bodyMeasurements: [{ ...entry, date: Date.now() }, ...s.bodyMeasurements].slice(0, 365) })),
  addNutritionLog: (entry) => set(s => ({ nutritionLog: [{ ...entry, date: Date.now() }, ...s.nutritionLog].slice(0, 365) })),
  activatePremium: (plan) => set({ premium: { isActive: true, plan, expiresAt: Date.now() + (plan === 'annual' ? 365 : 30) * 86400000, aiPlansUsed: 0, aiPlansLimit: 999 } }),
  deactivatePremium: () => set(s => ({ premium: { ...s.premium, isActive: false, plan: null } })),
  incrementAiPlans: () => set(s => ({ premium: { ...s.premium, aiPlansUsed: s.premium.aiPlansUsed + 1 } })),
  addFriend: (friend) => set(s => ({ social: { ...s.social, friends: [...s.social.friends.filter(f => f.id !== friend.id), friend] } })),
  addChallenge: (challenge) => set(s => ({ social: { ...s.social, challenges: [{ ...challenge, id: Date.now(), createdAt: Date.now() }, ...s.social.challenges].slice(0, 20) } })),
  shareWorkout: (workout) => set(s => ({ social: { ...s.social, sharedWorkouts: [{ ...workout, sharedAt: Date.now() }, ...s.social.sharedWorkouts].slice(0, 50) } })),

  updateProfile: ({ name, profile, preferences }) => set(s => ({
    character: { ...s.character, ...(name !== undefined ? { name } : {}) },
    profile: { ...s.profile, ...profile },
    preferences: { ...s.preferences, ...preferences },
  })),

  getAllBadges: () => BADGES,
  getAllBosses: () => BOSSES,
  getStoryChapters: () => STORY_CHAPTERS,
  getCharacterClasses: () => CHARACTER_CLASSES,
  getLootTable: () => LOOT_TABLE,
    }),
    {
      name: 'fitquest-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // Deep merge so new fields added to INITIAL_STATE aren't lost when
      // old persisted data doesn't have them yet.
      merge: (persisted, initial) => {
        const merged = { ...initial };
        for (const key of Object.keys(persisted)) {
          if (
            persisted[key] !== null &&
            typeof persisted[key] === 'object' &&
            !Array.isArray(persisted[key]) &&
            typeof initial[key] === 'object' &&
            !Array.isArray(initial[key]) &&
            initial[key] !== null
          ) {
            merged[key] = { ...initial[key], ...persisted[key] };
          } else {
            merged[key] = persisted[key];
          }
        }
        return merged;
      },
      version: 2,
    }
  )
);
