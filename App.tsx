import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Star, ChevronRight, Trophy, Sparkles, Lock, Check, Map, Volume2, VolumeX, Lightbulb, Clock, Calendar, AlertTriangle, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Dices } from 'lucide-react';

import { auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, doc, getDoc, setDoc, onSnapshot, User } from './firebase';

// --- Types & Data ---
type Point = { r: number; c: number };

const DAILY_CHALLENGE_LEVEL = {
  id: 'daily',
  name: "تحدي القمة",
  hint: "مستوى 20 - الجائزة 10 دولار 💰",
  words: ["مستحيل", "عبقري", "تحدي", "صعب", "فوز", "نهاية", "بطل", "اسطورة"],
  grid: [
    ["م", "س", "ت", "ح", "ي", "ل", "ع", "ب"],
    ["ق", "ر", "ي", "ت", "ح", "د", "ي", "ص"],
    ["ع", "ب", "ف", "و", "ز", "ن", "ه", "ا"],
    ["ي", "ة", "ب", "ط", "ل", "ا", "س", "ط"],
    ["و", "ر", "ة", "س", "ت", "ح", "ي", "ل"],
    ["ع", "ب", "ق", "ر", "ي", "ت", "ح", "د"],
    ["ي", "ص", "ع", "ب", "ف", "و", "ز", "ن"],
    ["ه", "ا", "ي", "ة", "ب", "ط", "ل", "ا"]
  ],
  timeLimit: 70, // 1 minute 10 seconds
  reward: "$10"
};

const LEVELS = [
  { id: 1, name: "فواكه", hint: "فواكه 🍎🍌🍉", words: ["تفاح", "موز", "عنب"], grid: [["ت", "ف", "ا", "ح"], ["م", "و", "ز", "ر"], ["ع", "ن", "ب", "ق"], ["س", "ش", "ص", "ض"]] },
  { id: 2, name: "ألوان", hint: "ألوان 🎨", words: ["احمر", "اخضر", "ازرق"], grid: [["ا", "ح", "م", "ر"], ["ا", "خ", "ض", "ر"], ["ا", "ز", "ر", "ق"], ["و", "ن", "ه", "ي"]] },
  { id: 3, name: "حيوانات", hint: "حيوانات 🦁🐘", words: ["اسد", "فيل", "نمر", "قرد"], grid: [["ا", "س", "د", "ف"], ["ي", "ل", "ن", "م"], ["ر", "ق", "ر", "د"], ["ب", "ط", "ة", "ج"]] },
  { id: 4, name: "دول عربية", hint: "دول عربية 🌍", words: ["مصر", "عراق", "يمن", "قطر"], grid: [["م", "ص", "ر", "ع"], ["ق", "ط", "ر", "ر"], ["ي", "م", "ن", "ا"], ["س", "و", "ر", "ق"]] },
  { id: 5, name: "مهن", hint: "مهن 👨‍⚕️👷", words: ["طبيب", "معلم", "نجار"], grid: [["ط", "ب", "ي", "ب"], ["م", "ع", "ل", "م"], ["ن", "ج", "ا", "ر"], ["م", "ه", "ن", "د"]] },
  { id: 6, name: "أجزاء الجسم", hint: "أجزاء الجسم 👁️👂", words: ["عين", "اذن", "انف", "فم"], grid: [["ع", "ي", "ن", "ا"], ["ا", "ذ", "ن", "ن"], ["ف", "م", "س", "ف"], ["ر", "ا", "س", "ق"]] },
  { id: 7, name: "أنبياء", hint: "أنبياء 🕌", words: ["محمد", "موسى", "عيسى"], grid: [["م", "ح", "م", "د"], ["و", "س", "ى", "ع"], ["م", "ي", "س", "ى"], ["ا", "ب", "ر", "ا"]] },
  { id: 8, name: "صلوات", hint: "صلوات 🕋", words: ["فجر", "ظهر", "عصر", "عشاء"], grid: [["ف", "ج", "ر", "ظ"], ["ه", "ر", "ع", "ص"], ["ر", "ع", "ش", "ا"], ["ء", "م", "غ", "ر"]] },
  { id: 9, name: "أركان الإسلام", hint: "أركان الإسلام 🌙", words: ["صلاة", "زكاة", "صوم", "حج"], grid: [["ص", "ل", "ا", "ة"], ["ز", "ك", "ا", "ة"], ["ص", "و", "م", "ح"], ["ج", "ش", "ه", "ا"]] },
  { id: 10, name: "سور القرآن", hint: "سور القرآن 📖", words: ["بقرة", "كهف", "ياسين"], grid: [["ب", "ق", "ر", "ة"], ["ك", "ه", "ف", "ي"], ["ا", "س", "ي", "ن"], ["م", "ل", "ك", "ن"]] },
  { id: 11, name: "غزوات", hint: "غزوات ⚔️", words: ["بدر", "احد", "خندق"], grid: [["ب", "د", "ر", "ا"], ["ح", "د", "خ", "ن"], ["د", "ق", "م", "و"], ["ت", "ة", "ح", "ن"]] },
  { id: 12, name: "خلفاء", hint: "خلفاء راشدون 👑", words: ["عمر", "عثمان", "علي"], grid: [["ع", "م", "ر", "ع"], ["ث", "م", "ا", "ن"], ["ع", "ل", "ي", "ح"], ["س", "ن", "خ", "ا"]] },
  { id: 13, name: "حضارات", hint: "حضارات 🏛️", words: ["فراعنة", "بابل", "رومان"], grid: [["ف", "ر", "ا", "ع"], ["ن", "ة", "ب", "ا"], ["ب", "ل", "ر", "و"], ["م", "ا", "ن", "س"]] },
  { id: 14, name: "علماء", hint: "علماء مسلمون 🔬", words: ["سينا", "رازي", "جابر"], grid: [["س", "ي", "ن", "ا"], ["ر", "ا", "ز", "ي"], ["ج", "ا", "ب", "ر"], ["خ", "و", "ا", "ر"]] },
  { id: 15, name: "دول إسلامية", hint: "دول إسلامية 🏰", words: ["اموية", "عباسية", "عثمانية"], grid: [["ا", "م", "و", "ي", "ة"], ["ع", "ب", "ا", "س", "ي"], ["ة", "ع", "ث", "م", "ا"], ["ن", "ي", "ة", "م", "م"], ["ا", "ل", "ي", "ك", "ا"]] },
  { id: 16, name: "معالم", hint: "معالم تاريخية 🕌", words: ["اقصى", "اموي", "حمراء"], grid: [["ا", "ق", "ص", "ى"], ["ا", "م", "و", "ي"], ["ح", "م", "ر", "ا"], ["ء", "ا", "ن", "د"]] },
  { id: 17, name: "عواصم", hint: "عواصم 🏙️", words: ["رياض", "قاهرة", "بغداد"], grid: [["ر", "ي", "ا", "ض"], ["ق", "ا", "ه", "ر"], ["ة", "ب", "غ", "د"], ["ا", "د", "م", "ن"]] },
  { id: 18, name: "رياضة", hint: "رياضة ⚽", words: ["كرة", "تنس", "سباحة"], grid: [["ك", "ر", "ة", "ت"], ["ن", "س", "ب", "ا"], ["ح", "ة", "م", "ل"], ["ع", "ب", "ق", "ف"]] },
  { id: 19, name: "فضاء", hint: "فضاء 🚀", words: ["شمس", "قمر", "نجم", "كوكب"], grid: [["ش", "م", "س", "ق"], ["م", "ر", "ن", "ج"], ["م", "ك", "و", "ك"], ["ب", "ف", "ض", "ا"]] },
  { id: 20, name: "أدوات", hint: "أدوات 🛠️", words: ["مطرقة", "مسمار", "منشار"], grid: [["م", "ط", "ر", "ق"], ["ة", "م", "س", "م"], ["ا", "ر", "م", "ن"], ["ش", "ا", "ر", "د"]] },
  { id: 21, name: "مطبخ", hint: "أدوات المطبخ 🍳", words: ["سكين", "ملعقة", "شوكة"], grid: [["س", "ك", "ي", "ن"], ["م", "ل", "ع", "ق"], ["ة", "ش", "و", "ك"], ["ة", "ط", "ب", "خ"]] },
  { id: 22, name: "نقل", hint: "وسائل النقل 🚗", words: ["سيارة", "طائرة", "قطار"], grid: [["س", "ي", "ا", "ر"], ["ة", "ط", "ا", "ئ"], ["ر", "ة", "ق", "ط"], ["ا", "ر", "ب", "ا"]] },
  { id: 23, name: "طقس", hint: "حالة الطقس ☀️🌧️", words: ["شمس", "مطر", "ثلج", "ريح"], grid: [["ش", "م", "س", "م"], ["ط", "ر", "ث", "ل"], ["ج", "ر", "ي", "ح"], ["س", "ح", "ا", "ب"]] },
  { id: 24, name: "رياضيات", hint: "أرقام 🔢", words: ["واحد", "اثنان", "ثلاثة"], grid: [["و", "ا", "ح", "د"], ["ا", "ث", "ن", "ا"], ["ن", "ث", "ل", "ا"], ["ث", "ة", "ر", "ب"]] },
  { id: 25, name: "علوم", hint: "مختبر 🧪", words: ["ذرة", "خلية", "طاقة"], grid: [["ذ", "ر", "ة", "خ"], ["ل", "ي", "ة", "ط"], ["ا", "ق", "ة", "م"], ["ج", "ه", "ا", "ز"]] },
  { id: 26, name: "أدب", hint: "كتب 📚", words: ["رواية", "شعر", "قصة"], grid: [["ر", "و", "ا", "ي"], ["ة", "ش", "ع", "ر"], ["ق", "ص", "ة", "ك"], ["ت", "ا", "ب", "ق"]] },
  { id: 27, name: "جغرافيا", hint: "تضاريس 🏔️", words: ["جبل", "نهر", "بحر", "سهل"], grid: [["ج", "ب", "ل", "ن"], ["ه", "ر", "ب", "ح"], ["ر", "س", "ه", "ل"], ["و", "ا", "د", "ي"]] },
  { id: 28, name: "تاريخ", hint: "زمن ⏳", words: ["ماضي", "حاضر", "مستقبل"], grid: [["م", "ا", "ض", "ي"], ["ح", "ا", "ض", "ر"], ["م", "س", "ت", "ق"], ["ب", "ل", "ع", "ص"]] },
  { id: 29, name: "فن", hint: "رسم 🎨", words: ["لوحة", "فرشاة", "لون"], grid: [["ل", "و", "ح", "ة"], ["ف", "ر", "ش", "ا"], ["ة", "ل", "و", "ن"], ["ن", "ح", "ت", "ر"]] },
  { id: 30, name: "موسيقى", hint: "ألحان 🎵", words: ["عود", "ناي", "طبل"], grid: [["ع", "و", "د", "ن"], ["ا", "ي", "ط", "ب"], ["ل", "م", "و", "س"], ["ي", "ق", "ى", "ص"]] },
  { id: 31, name: "ألعاب", hint: "تسلية 🎮", words: ["كرة", "دمية", "لغز"], grid: [["ك", "ر", "ة", "د"], ["م", "ي", "ة", "ل"], ["غ", "ز", "ل", "ع"], ["ب", "ة", "ق", "ف"]] },
  { id: 32, name: "تكنولوجيا", hint: "حاسوب 💻", words: ["شاشة", "لوحة", "فأرة"], grid: [["ش", "ا", "ش", "ة"], ["ل", "و", "ح", "ة"], ["ف", "أ", "ر", "ة"], ["م", "ع", "ا", "ل"]] },
  { id: 33, name: "نباتات", hint: "طبيعة 🌿", words: ["شجرة", "زهرة", "عشب"], grid: [["ش", "ج", "ر", "ة"], ["ز", "ه", "ر", "ة"], ["ع", "ش", "ب", "ن"], ["ب", "ا", "ت", "ق"]] },
  { id: 34, name: "حشرات", hint: "كائنات صغيرة 🐜", words: ["نملة", "نحلة", "ذبابة"], grid: [["ن", "م", "ل", "ة"], ["ن", "ح", "ل", "ة"], ["ذ", "ب", "ا", "ب"], ["ة", "ع", "ن", "ك"]] },
  { id: 35, name: "طيور", hint: "تحليق 🦅", words: ["صقر", "نسر", "حمامة"], grid: [["ص", "ق", "ر", "ن"], ["س", "ر", "ح", "م"], ["ا", "م", "ة", "ب"], ["ب", "غ", "ا", "ء"]] },
  { id: 36, name: "أسماك", hint: "بحر 🐠", words: ["قرش", "حوت", "سلمون"], grid: [["ق", "ر", "ش", "ح"], ["و", "ت", "س", "ل"], ["م", "و", "ن", "د"], ["ل", "ف", "ي", "ن"]] },
  { id: 37, name: "معادن", hint: "صلابة 💎", words: ["حديد", "ذهب", "فضة"], grid: [["ح", "د", "ي", "د"], ["ذ", "ه", "ب", "ف"], ["ض", "ة", "ن", "ح"], ["ا", "س", "ر", "ص"]] },
  { id: 38, name: "أحجار", hint: "كنوز 💍", words: ["ياقوت", "زمرد", "الماس"], grid: [["ي", "ا", "ق", "و"], ["ت", "ز", "م", "ر"], ["د", "ا", "ل", "م"], ["ا", "س", "ل", "ؤ"]] },
  { id: 39, name: "كواكب", hint: "مجرة 🌌", words: ["مريخ", "زحل", "ارض"], grid: [["م", "ر", "ي", "خ"], ["ز", "ح", "ل", "ا"], ["ر", "ض", "م", "ش"], ["ت", "ر", "ي", "ن"]] },
  { id: 40, name: "نجوم", hint: "سماء 🌠", words: ["نجم", "شهاب", "نيزك"], grid: [["ن", "ج", "م", "ش"], ["ه", "ا", "ب", "ن"], ["ي", "ز", "ك", "ف"], ["ل", "ك", "م", "ج"]] },
  { id: 41, name: "أبراج", hint: "فلك ♈", words: ["حمل", "ثور", "جوزاء"], grid: [["ح", "م", "ل", "ث"], ["و", "ر", "ج", "و"], ["ز", "ا", "ء", "س"], ["ر", "ط", "ا", "ن"]] },
  { id: 42, name: "أعياد", hint: "فرح 🎉", words: ["فطر", "اضحى", "ميلاد"], grid: [["ف", "ط", "ر", "ا"], ["ض", "ح", "ى", "م"], ["ي", "ل", "ا", "د"], ["ن", "و", "ر", "و"]] },
  { id: 43, name: "مناسبات", hint: "اجتماع 🤝", words: ["زواج", "نجاح", "حفل"], grid: [["ز", "و", "ا", "ج"], ["ن", "ج", "ا", "ح"], ["ح", "ف", "ل", "ع"], ["ي", "د", "م", "ي"]] },
  { id: 44, name: "مشاعر", hint: "قلب ❤️", words: ["حب", "فرح", "حزن", "خوف"], grid: [["ح", "ب", "ف", "ر"], ["ح", "ح", "ز", "ن"], ["خ", "و", "ف", "غ"], ["ض", "ب", "ق", "ل"]] },
  { id: 45, name: "صفات", hint: "وصف ✨", words: ["جميل", "قوي", "ذكي"], grid: [["ج", "م", "ي", "ل"], ["ق", "و", "ي", "ذ"], ["ك", "ي", "ط", "ي"], ["ب", "ش", "ج", "ا"]] },
  { id: 46, name: "أفعال", hint: "حركة 🏃", words: ["اكل", "شرب", "نام", "مشى"], grid: [["ا", "ك", "ل", "ش"], ["ر", "ب", "ن", "ا"], ["م", "م", "ش", "ى"], ["ق", "ف", "ج", "ل"]] },
  { id: 47, name: "أسماء", hint: "لغة 📖", words: ["كتاب", "قلم", "دفتر"], grid: [["ك", "ت", "ا", "ب"], ["ق", "ل", "م", "د"], ["ف", "ت", "ر", "م"], ["س", "ط", "ر", "ة"]] },
  { id: 48, name: "ظروف", hint: "مكان وزمان 📍", words: ["فوق", "تحت", "قبل", "بعد"], grid: [["ف", "و", "ق", "ت"], ["ح", "ت", "ق", "ب"], ["ل", "ب", "ع", "د"], ["ا", "م", "ا", "م"]] },
  { id: 49, name: "حروف", hint: "ربط 🔗", words: ["من", "الى", "عن", "على"], grid: [["م", "ن", "ا", "ل"], ["ى", "ع", "ن", "ع"], ["ل", "ى", "ف", "ي"], ["ب", "ك", "ل", "م"]] },
  { id: 50, name: "نهاية", hint: "خاتمة 🏁", words: ["فوز", "بطل", "كأس", "نجم"], grid: [["ف", "و", "ز", "ب"], ["ط", "ل", "ك", "أ"], ["س", "ن", "ج", "م"], ["م", "ب", "ر", "و"]] }
];

const LEVEL_REQUIREMENTS = [100, 150, 200, 300, 450, 600, 800, 1000, 1300, 1600, 2000, 2500, 3100, 3800, 4600, 5500, 6500, 7600, 8800, 10100, 11500, 13000, 14600, 16300, 18100, 20000, 22000, 24100, 26300, 28600, 31000];

const getPlayerLevel = (points: number) => {
  let level = 1;
  let required = 0;
  for (let i = 0; i < LEVEL_REQUIREMENTS.length; i++) {
    required += LEVEL_REQUIREMENTS[i];
    if (points >= required) {
      level = i + 2;
    } else {
      break;
    }
  }
  return level;
};

const getPointsForNextLevel = (points: number) => {
  let required = 0;
  for (let i = 0; i < LEVEL_REQUIREMENTS.length; i++) {
    required += LEVEL_REQUIREMENTS[i];
    if (points < required) {
      return { current: points - (required - LEVEL_REQUIREMENTS[i]), target: LEVEL_REQUIREMENTS[i], totalRequired: required };
    }
  }
  return { current: points, target: 9999, totalRequired: 9999 };
};

// --- Components ---

export default function App() {
  const [gameState, setGameState] = useState<'splash' | 'menu' | 'map' | 'playing' | 'level_complete' | 'daily_challenge_failed' | 'daily_challenge_won' | 'snake' | 'ludo'>('splash');
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [isDailyChallenge, setIsDailyChallenge] = useState(false);
  const [points, setPoints] = useState(0);
  const [unlockedStages, setUnlockedStages] = useState<number[]>([1]);
  const [hints, setHints] = useState(3);
  const [lastEarnedStars, setLastEarnedStars] = useState(0);
  const [lastEarnedPoints, setLastEarnedPoints] = useState(0);
  const [dailyChallengeAttempted, setDailyChallengeAttempted] = useState(false);
  const [dailyChallengeDate, setDailyChallengeDate] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  
  const clickSound = useRef<HTMLAudioElement | null>(null);
  const winSound = useRef<HTMLAudioElement | null>(null);
  const loseSound = useRef<HTMLAudioElement | null>(null);

  // --- Firestore Error Handling ---
  const handleFirestoreError = (error: any, operation: string, path: string) => {
    const errInfo = {
      error: error.message || String(error),
      operation,
      path,
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
        providerInfo: auth.currentUser?.providerData.map(p => ({
          providerId: p.providerId,
          displayName: p.displayName,
          email: p.email,
          photoUrl: p.photoURL
        })) || []
      }
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
  };

  // Load progress from Firebase if logged in, otherwise local
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthLoading(false);
      if (u) {
        // Load from Firestore
        const path = `users/${u.uid}`;
        const userDoc = doc(db, 'users', u.uid);
        onSnapshot(userDoc, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.points !== undefined) setPoints(data.points);
            if (data.unlockedStages) setUnlockedStages(data.unlockedStages);
            if (data.hints !== undefined) setHints(data.hints);
            if (data.dailyChallengeAttempted !== undefined) setDailyChallengeAttempted(data.dailyChallengeAttempted);
            if (data.dailyChallengeDate) setDailyChallengeDate(data.dailyChallengeDate);
          }
        }, (error) => {
          handleFirestoreError(error, 'GET', path);
        });
      } else {
        // Load from LocalStorage
        const saved = localStorage.getItem('wamda_save');
        if (saved) {
          try {
            const data = JSON.parse(saved);
            if (data.points) setPoints(data.points);
            if (data.unlockedStages) setUnlockedStages(data.unlockedStages);
            if (data.hints !== undefined) setHints(data.hints);
            if (data.dailyChallengeAttempted !== undefined) setDailyChallengeAttempted(data.dailyChallengeAttempted);
            if (data.dailyChallengeDate) setDailyChallengeDate(data.dailyChallengeDate);
          } catch (e) {}
        }
      }
    });

    // Init sounds
    clickSound.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3');
    winSound.current = new Audio('https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3');
    loseSound.current = new Audio('https://assets.mixkit.co/active_storage/sfx/253/253-preview.mp3');

    return () => unsubscribe();
  }, []);

  // Save progress
  useEffect(() => {
    const data = { points, unlockedStages, hints, dailyChallengeAttempted, dailyChallengeDate };
    localStorage.setItem('wamda_save', JSON.stringify(data));
    
    if (user) {
      const path = `users/${user.uid}`;
      setDoc(doc(db, 'users', user.uid), data, { merge: true })
        .catch(error => handleFirestoreError(error, 'WRITE', path));
    }
  }, [points, unlockedStages, hints, dailyChallengeAttempted, dailyChallengeDate, user]);

  useEffect(() => {
    // Check if it's a new day to reset the daily challenge
    const today = new Date().toISOString().split('T')[0];
    if (dailyChallengeDate && dailyChallengeDate !== today) {
      setDailyChallengeAttempted(false);
      setDailyChallengeDate(today);
    }
  }, [dailyChallengeDate]);

  useEffect(() => {
    if (gameState === 'splash') {
      const timer = setTimeout(() => setGameState('menu'), 3000);
      return () => clearTimeout(timer);
    }
  }, [gameState]);

  const playClick = () => {
    if (clickSound.current) {
      clickSound.current.currentTime = 0;
      clickSound.current.play().catch(() => {});
    }
  };

  const playWin = () => {
    if (winSound.current) {
      winSound.current.currentTime = 0;
      winSound.current.play().catch(() => {});
    }
  };

  const playLose = () => {
    if (loseSound.current) {
      loseSound.current.currentTime = 0;
      loseSound.current.play().catch(() => {});
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const handleStageComplete = (stars: number) => {
    playWin();
    if (isDailyChallenge) {
      setGameState('daily_challenge_won');
      return;
    }

    const stage = LEVELS[currentStageIndex];
    const isSpecial = stage.id % 10 === 0;
    const earnedPoints = isSpecial ? 20 : 10;
    
    setLastEarnedStars(stars);
    setLastEarnedPoints(earnedPoints);
    
    const oldLevel = getPlayerLevel(points);
    const newPoints = points + earnedPoints;
    const newLevel = getPlayerLevel(newPoints);
    
    setPoints(newPoints);
    
    if (newLevel > oldLevel && newLevel % 5 === 0) {
      setHints(h => h + 3); // Reward every 5 levels
    }

    const nextStageId = stage.id + 1;
    if (!unlockedStages.includes(nextStageId) && nextStageId <= LEVELS.length) {
      setUnlockedStages(prev => [...prev, nextStageId]);
    }
    
    setGameState('level_complete');
  };

  const handleDailyChallengeTimeout = () => {
    playLose();
    setDailyChallengeAttempted(true);
    setGameState('daily_challenge_failed');
  };

  const playerLevel = getPlayerLevel(points);

  return (
    <div className="h-[100dvh] w-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-white overflow-hidden flex flex-col font-sans selection:bg-transparent relative">
      {/* Global Header */}
      {gameState !== 'splash' && (
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 pointer-events-none">
          <div className="flex gap-3 pointer-events-auto">
            <div className="bg-black/20 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2 border border-white/10 shadow-lg">
              <Star className="text-yellow-400" size={18} fill="currentColor" />
              <span className="font-bold">{points}</span>
            </div>
            <div className="bg-black/20 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2 border border-white/10 shadow-lg">
              <Trophy className="text-emerald-400" size={18} />
              <span className="font-bold">مستوى {playerLevel}</span>
            </div>
          </div>
          <div className="flex gap-2 pointer-events-auto">
            {user ? (
              <button 
                onClick={handleLogout}
                className="flex items-center gap-2 bg-black/20 backdrop-blur-md px-3 py-2 rounded-full border border-white/10 shadow-lg hover:bg-black/30 transition"
              >
                <img src={user.photoURL || ''} alt="" className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
                <span className="text-xs font-bold hidden sm:inline">خروج</span>
              </button>
            ) : (
              <button 
                onClick={handleLogin}
                className="bg-white text-blue-600 px-4 py-2 rounded-full font-bold text-xs shadow-lg hover:bg-blue-50 transition"
              >
                تسجيل دخول
              </button>
            )}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {gameState === 'splash' && <SplashScreen key="splash" />}
        {gameState === 'menu' && (
          <MainMenu 
            key="menu" 
            dailyChallengeAttempted={dailyChallengeAttempted}
            onPlay={() => {
              playClick();
              setIsDailyChallenge(false);
              setCurrentStageIndex(unlockedStages.length - 1);
              setGameState('playing');
            }} 
            onMap={() => {
              playClick();
              setGameState('map');
            }}
            onDailyChallenge={() => {
              playClick();
              setIsDailyChallenge(true);
              setDailyChallengeAttempted(true);
              setGameState('playing');
            }}
            onSnake={() => {
              playClick();
              setGameState('snake');
            }}
          />
        )}
        {gameState === 'snake' && (
          <SnakeGame 
            onBack={() => setGameState('menu')}
          />
        )}
        {gameState === 'ludo' && (
          <LudoGame 
            onBack={() => setGameState('menu')}
          />
        )}
        {gameState === 'map' && (
          <MapScreen 
            key="map"
            unlockedStages={unlockedStages}
            onSelectStage={(index) => {
              setIsDailyChallenge(false);
              setCurrentStageIndex(index);
              setGameState('playing');
            }}
            onBack={() => setGameState('menu')}
          />
        )}
        {gameState === 'playing' && (
          <GameScreen 
            key={`playing-${isDailyChallenge ? 'daily' : currentStageIndex}`} 
            level={isDailyChallenge ? DAILY_CHALLENGE_LEVEL : LEVELS[currentStageIndex]} 
            hints={hints}
            isDailyChallenge={isDailyChallenge}
            onUseHint={() => setHints(h => Math.max(0, h - 1))}
            onComplete={handleStageComplete}
            onTimeout={handleDailyChallengeTimeout}
            onBack={() => setGameState('menu')}
            playClick={playClick}
          />
        )}
        {gameState === 'level_complete' && (
          <LevelCompleteScreen 
            key="complete"
            stars={lastEarnedStars}
            earnedPoints={lastEarnedPoints}
            totalPoints={points}
            onNext={() => {
              if (currentStageIndex < LEVELS.length - 1) {
                setCurrentStageIndex(prev => prev + 1);
                setGameState('playing');
              } else {
                setGameState('map');
              }
            }}
            onMap={() => setGameState('map')}
          />
        )}
        {gameState === 'daily_challenge_failed' && (
          <DailyChallengeFailedScreen 
            key="daily_failed"
            onMenu={() => setGameState('menu')}
          />
        )}
        {gameState === 'daily_challenge_won' && (
          <DailyChallengeWonScreen 
            key="daily_won"
            onMenu={() => setGameState('menu')}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SplashScreen() {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center w-full h-full absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.2, filter: "blur(20px)" }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
    >
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", damping: 12, stiffness: 100, duration: 1.5 }}
        className="relative"
      >
        <motion.div 
          className="absolute inset-0 bg-yellow-400 blur-[80px] rounded-full"
          animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        ></motion.div>
        <h1 className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-yellow-300 to-yellow-500 drop-shadow-[0_8px_8px_rgba(0,0,0,0.4)] relative z-10">
          ومضة
        </h1>
        <motion.div 
          className="absolute -top-8 -right-8 text-yellow-200"
          animate={{ rotate: 360, scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
        >
          <Sparkles size={64} />
        </motion.div>
      </motion.div>
      <motion.p 
        className="mt-8 text-3xl text-blue-100 font-bold tracking-[0.3em] drop-shadow-lg"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.8, type: "spring" }}
      >
        أشعل عقلك
      </motion.p>
    </motion.div>
  );
}

function MainMenu({ dailyChallengeAttempted, onPlay, onMap, onDailyChallenge, onSnake }: { key?: string, dailyChallengeAttempted: boolean, onPlay: () => void, onMap: () => void, onDailyChallenge: () => void, onSnake: () => void }) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center w-full h-full p-6 absolute inset-0 pt-20"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -50, filter: "blur(10px)" }}
      transition={{ duration: 0.5 }}
    >
      <motion.div 
        className="mb-16 text-center relative"
        animate={{ y: [-5, 5, -5] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.div 
          className="absolute -top-12 -left-12 text-yellow-300 opacity-60"
          animate={{ rotate: -360, scale: [1, 1.2, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        >
          <Sparkles size={72} />
        </motion.div>
        <h1 className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-yellow-300 to-yellow-500 drop-shadow-[0_10px_10px_rgba(0,0,0,0.4)] mb-4">
          ومضة
        </h1>
        <p className="text-blue-100 text-2xl font-medium drop-shadow-md">تحدى ذكائك واكتشف الكلمات</p>
      </motion.div>

      <div className="flex flex-col gap-6 w-full max-w-xs">
        <motion.button
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 100 }}
          whileHover={{ scale: 1.05, boxShadow: "0 15px 25px -5px rgba(0, 0, 0, 0.3)" }}
          whileTap={{ scale: 0.95 }}
          onClick={onPlay}
          className="relative overflow-hidden group bg-gradient-to-r from-yellow-400 via-orange-400 to-orange-500 text-white font-bold text-3xl py-5 px-8 rounded-3xl shadow-[0_8px_0_#c2410c] active:shadow-[0_0px_0_#c2410c] active:translate-y-2 transition-all flex items-center justify-center gap-3"
        >
          <motion.div className="absolute inset-0 bg-white/30 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out skew-x-12"></motion.div>
          <Play fill="currentColor" size={32} />
          <span>العب الآن</span>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, type: "spring", stiffness: 100 }}
          whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.3)" }}
          whileTap={{ scale: 0.95 }}
          onClick={onMap}
          className="bg-white/20 backdrop-blur-md border border-white/40 text-white font-bold text-2xl py-4 px-8 rounded-3xl shadow-[0_8px_0_rgba(0,0,0,0.15)] active:shadow-[0_0px_0_rgba(0,0,0,0.15)] active:translate-y-2 transition-all flex items-center justify-center gap-3"
        >
          <Map size={28} className="text-blue-200 drop-shadow-md" />
          <span>خريطة المراحل</span>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, type: "spring", stiffness: 100 }}
          whileHover={{ scale: 1.05, boxShadow: "0 15px 25px -5px rgba(0, 0, 0, 0.3)" }}
          whileTap={{ scale: 0.95 }}
          onClick={onSnake}
          className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-xl py-4 px-6 rounded-3xl shadow-[0_8px_0_#065f46] active:shadow-[0_0px_0_#065f46] active:translate-y-2 transition-all flex items-center justify-center gap-3"
        >
          <div className="w-8 h-8 bg-black/20 rounded-lg flex items-center justify-center">
            <div className="w-4 h-1 bg-white rounded-full"></div>
          </div>
          <div className="flex flex-col items-start leading-tight">
            <span>لعبة الدودة</span>
            <span className="text-xs text-emerald-100 font-normal">كلاسيك نوكيا 🐍</span>
          </div>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75, type: "spring", stiffness: 100 }}
          className="bg-gray-500/50 text-gray-300 cursor-not-allowed border border-gray-400/30 font-bold text-xl py-4 px-6 rounded-3xl transition-all flex items-center justify-center gap-3 relative overflow-hidden"
        >
          <Calendar size={24} className="opacity-50" />
          <div className="flex flex-col items-start leading-tight">
            <span>التحدي اليومي</span>
            <span className="text-xs text-yellow-200 font-normal">قريباً... ⏳</span>
          </div>
          <Lock size={20} className="ml-auto opacity-50" />
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, type: "spring", stiffness: 100 }}
          className="bg-gray-500/50 text-gray-300 cursor-not-allowed border border-gray-400/30 font-bold text-xl py-4 px-6 rounded-3xl transition-all flex items-center justify-center gap-3 relative overflow-hidden"
        >
          <Dices size={28} className="opacity-50" />
          <div className="flex flex-col items-start leading-tight">
            <span>لودو كلاسيك</span>
            <span className="text-xs text-yellow-200 font-normal">قريباً... ⏳</span>
          </div>
          <Lock size={20} className="ml-auto opacity-50" />
        </motion.button>
      </div>
    </motion.div>
  );
}

function MapScreen({ unlockedStages, onSelectStage, onBack }: { key?: string, unlockedStages: number[], onSelectStage: (index: number) => void, onBack: () => void }) {
  return (
    <motion.div 
      className="flex flex-col w-full h-full absolute inset-0 pt-24 pb-6"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
    >
      <div className="flex items-center justify-between px-6 mb-6">
        <button onClick={onBack} className="p-3 bg-white/20 backdrop-blur-md rounded-full hover:bg-white/30 transition shadow-sm">
          <ChevronRight size={24} />
        </button>
        <h2 className="text-3xl font-bold text-white drop-shadow-md">خريطة المراحل</h2>
        <div className="w-12"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-20 scroll-smooth">
        <div className="flex flex-col items-center relative py-10 max-w-md mx-auto">
          {/* Path Line */}
          <div className="absolute top-0 bottom-0 w-2 bg-white/20 rounded-full left-1/2 -translate-x-1/2 z-0"></div>
          
          {LEVELS.map((level, index) => {
            const isUnlocked = unlockedStages.includes(level.id);
            const isCompleted = unlockedStages.includes(level.id + 1);
            const isSpecial = level.id % 10 === 0;
            const alignLeft = index % 2 === 0;
            
            return (
              <motion.div 
                key={level.id}
                className={`w-full flex ${alignLeft ? 'justify-start' : 'justify-end'} relative z-10 mb-12`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <button
                  onClick={() => isUnlocked && onSelectStage(index)}
                  className={`
                    w-40 p-4 rounded-3xl flex flex-col items-center justify-center gap-2 relative overflow-hidden transition-all
                    ${isUnlocked 
                      ? isSpecial 
                        ? 'bg-gradient-to-br from-yellow-300 to-orange-500 text-white shadow-[0_8px_0_#c2410c] active:translate-y-[8px] active:shadow-none'
                        : 'bg-white text-blue-600 shadow-[0_8px_0_#cbd5e1] active:translate-y-[8px] active:shadow-none' 
                      : 'bg-white/10 text-white/40 border border-white/10 shadow-inner cursor-not-allowed backdrop-blur-sm'}
                    ${alignLeft ? 'ml-4' : 'mr-4'}
                  `}
                >
                  {/* Connector to center line */}
                  <div className={`absolute top-1/2 -translate-y-1/2 w-8 h-2 bg-white/20 ${alignLeft ? '-right-8' : '-left-8'}`}></div>

                  {isUnlocked ? (
                    <>
                      <span className={`text-xl font-bold ${isSpecial ? 'text-white' : 'text-blue-800'}`}>{level.name}</span>
                      <div className="flex items-center gap-1 text-sm font-bold opacity-80">
                        <span>مرحلة {level.id}</span>
                        {isSpecial && <Star size={14} fill="currentColor" className="text-yellow-200" />}
                      </div>
                      {isCompleted && (
                        <div className="absolute -top-2 -right-2 bg-green-500 text-white p-1.5 rounded-full shadow-md border-2 border-white">
                          <Check size={16} strokeWidth={4} />
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <Lock size={28} className="opacity-50 mb-1" />
                      <span className="text-sm font-bold opacity-50">مرحلة {level.id}</span>
                    </>
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

function GameScreen({ level, hints, isDailyChallenge, onUseHint, onComplete, onTimeout, onBack, playClick }: { key?: string, level: any, hints: number, isDailyChallenge?: boolean, onUseHint: () => void, onComplete: (stars: number) => void, onTimeout?: () => void, onBack: () => void, playClick: () => void }) {
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [solvedCells, setSolvedCells] = useState<Point[]>([]);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(level.timeLimit || 0);

  useEffect(() => {
    if (isDailyChallenge) {
      const timer = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            clearInterval(timer);
            if (onTimeout) onTimeout();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    } else {
      const timer = setInterval(() => setTimeElapsed(t => t + 1), 1000);
      return () => clearInterval(timer);
    }
  }, [isDailyChallenge, onTimeout]);

  const handleCellClick = (r: number, c: number) => {
    if (solvedCells.some(p => p.r === r && p.c === c)) return;
    
    playClick();

    const lastIdx = currentPath.findIndex(p => p.r === r && p.c === c);
    
    if (lastIdx !== -1) {
      // If clicked a cell already in path, remove it and everything after it
      setCurrentPath(prev => prev.slice(0, lastIdx));
      return;
    }

    const newPath = [...currentPath, { r, c }];
    setCurrentPath(newPath);

    // Check if the new path forms a word
    const word = newPath.map(p => level.grid[p.r][p.c]).join('');
    const reversedWord = word.split('').reverse().join('');
    
    let foundWord = '';
    if (level.words.includes(word) && !foundWords.includes(word)) {
      foundWord = word;
    } else if (level.words.includes(reversedWord) && !foundWords.includes(reversedWord)) {
      foundWord = reversedWord;
    }

    if (foundWord) {
      setFoundWords(prev => [...prev, foundWord]);
      setSolvedCells(prev => [...prev, ...newPath]);
      setCurrentPath([]);
      
      if (foundWords.length + 1 === level.words.length) {
        let stars = 1;
        if (timeElapsed < 30) stars = 3;
        else if (timeElapsed < 60) stars = 2;
        setTimeout(() => onComplete(stars), 1000);
      }
    }
  };

  const useHint = () => {
    if (hints > 0) {
      const unfound = level.words.find((w: string) => !foundWords.includes(w));
      if (unfound) {
        onUseHint();
        setFoundWords(prev => [...prev, unfound]);
        if (foundWords.length + 1 === level.words.length) {
          let stars = 1;
          if (timeElapsed < 30) stars = 3;
          else if (timeElapsed < 60) stars = 2;
          setTimeout(() => onComplete(stars), 1000);
        }
      }
    }
  };

  const isCellInPath = (r: number, c: number) => currentPath.some(p => p.r === r && p.c === c);
  const isCellSolved = (r: number, c: number) => solvedCells.some(p => p.r === r && p.c === c);

  return (
    <motion.div 
      className="flex flex-col w-full h-full max-w-md mx-auto absolute inset-0 pt-20"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
    >
      <div className="flex items-center justify-between px-6 mb-2">
        <button onClick={onBack} className="p-3 bg-white/20 backdrop-blur-md rounded-full hover:bg-white/30 transition shadow-sm">
          <ChevronRight size={24} />
        </button>
        <div className="text-xl font-bold bg-white/20 backdrop-blur-md px-6 py-2 rounded-full border border-white/30 shadow-sm flex items-center gap-2">
          {level.name}
        </div>
        <button 
          onClick={useHint}
          className={`p-3 rounded-full transition shadow-sm relative ${hints > 0 ? 'bg-yellow-400 text-yellow-900 hover:bg-yellow-300' : 'bg-white/10 text-white/50 cursor-not-allowed'}`}
        >
          <Lightbulb size={24} />
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{hints}</span>
        </button>
      </div>

      <div className="flex justify-center mb-4">
        {isDailyChallenge ? (
          <div className={`px-4 py-1 rounded-full flex items-center gap-2 text-sm font-mono font-bold ${timeLeft <= 10 ? 'bg-red-500/80 text-white animate-pulse' : 'bg-black/20 text-white'}`}>
            <Clock size={16} />
            {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
          </div>
        ) : (
          <div className="bg-black/20 px-4 py-1 rounded-full flex items-center gap-2 text-sm font-mono">
            <Clock size={16} />
            {Math.floor(timeElapsed / 60).toString().padStart(2, '0')}:{(timeElapsed % 60).toString().padStart(2, '0')}
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6">
        <motion.div 
          className="bg-white/20 backdrop-blur-md border border-white/30 rounded-3xl p-6 w-full text-center shadow-xl relative overflow-hidden"
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <h2 className="text-xl font-bold text-yellow-200 mb-2 opacity-90">تلميح</h2>
          <p className="text-3xl font-bold drop-shadow-md">{level.hint}</p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-2 mt-6 min-h-[60px]">
          <AnimatePresence>
            {level.words.map((word: string, i: number) => {
              const isFound = foundWords.includes(word);
              return (
                <motion.div 
                  key={i}
                  layout
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`px-4 py-2 rounded-2xl font-bold text-lg transition-all duration-500 ${isFound ? 'bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-[0_4px_0_#047857]' : 'bg-white/20 text-white/70 border border-white/30 shadow-sm'}`}
                >
                  {isFound ? word : Array(word.length).fill('؟').join(' ')}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      <div className="p-6 pb-12">
        <div className="bg-white/20 backdrop-blur-md border border-white/30 rounded-[2rem] p-4 shadow-2xl">
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${level.grid[0].length}, minmax(0, 1fr))` }}>
            {level.grid.map((row: string[], r: number) => (
              row.map((letter: string, c: number) => {
                const inPath = isCellInPath(r, c);
                const solved = isCellSolved(r, c);
                return (
                  <motion.div
                    key={`${r}-${c}`}
                    onClick={() => handleCellClick(r, c)}
                    className={`
                      aspect-square rounded-2xl flex items-center justify-center text-3xl font-bold cursor-pointer select-none transition-colors duration-150
                      ${solved ? 'bg-green-500/80 text-white shadow-inner scale-95 opacity-60' : 
                        inPath ? 'bg-yellow-400 text-yellow-900 shadow-[0_6px_0_#ca8a04] scale-105 z-10' : 
                        'bg-white text-blue-900 shadow-[0_6px_0_#cbd5e1] active:shadow-[0_0px_0_#cbd5e1] active:translate-y-[6px]'}
                    `}
                    whileHover={!solved ? { scale: 1.05 } : {}}
                    whileTap={!solved ? { scale: 0.95 } : {}}
                  >
                    {letter}
                  </motion.div>
                );
              })
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function LevelCompleteScreen({ stars, earnedPoints, totalPoints, onNext, onMap }: { key?: string, stars: number, earnedPoints: number, totalPoints: number, onNext: () => void, onMap: () => void }) {
  const progress = getPointsForNextLevel(totalPoints);
  const progressPercent = Math.min(100, (progress.current / progress.target) * 100);

  return (
    <motion.div 
      className="flex flex-col items-center justify-center w-full h-full p-6 text-center absolute inset-0 pt-20"
      initial={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
    >
      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map((star) => (
          <motion.div
            key={star}
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: star * 0.2, type: "spring", bounce: 0.6 }}
          >
            <Star 
              size={64} 
              fill={star <= stars ? "#facc15" : "rgba(255,255,255,0.2)"} 
              className={star <= stars ? "text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]" : "text-transparent"} 
            />
          </motion.div>
        ))}
      </div>
      
      <motion.h2 
        className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-blue-100 mb-2 drop-shadow-[0_4px_4px_rgba(0,0,0,0.3)]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        أحسنت!
      </motion.h2>

      <motion.div 
        className="bg-white/20 backdrop-blur-md rounded-3xl p-6 w-full max-w-xs mb-8 border border-white/20 shadow-xl"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1 }}
      >
        <div className="text-4xl font-bold text-yellow-300 mb-4 flex items-center justify-center gap-2">
          +{earnedPoints} <Star size={28} fill="currentColor" />
        </div>
        
        <div className="w-full bg-black/30 rounded-full h-4 mb-2 overflow-hidden relative">
          <motion.div 
            className="bg-gradient-to-r from-yellow-400 to-orange-500 h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ delay: 1.5, duration: 1, ease: "easeOut" }}
          ></motion.div>
        </div>
        <div className="flex justify-between text-sm font-bold text-blue-100">
          <span>{progress.current}</span>
          <span>الهدف: {progress.target}</span>
        </div>
      </motion.div>
      
      <motion.div 
        className="flex flex-col gap-4 w-full max-w-xs"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
      >
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onNext}
          className="bg-gradient-to-r from-green-400 to-emerald-500 text-white font-bold text-2xl py-4 px-8 rounded-3xl shadow-[0_8px_0_#047857] active:shadow-[0_0px_0_#047857] active:translate-y-2 transition-all flex items-center justify-center gap-3"
        >
          <span>التالي</span>
          <ChevronRight size={28} className="rotate-180" />
        </motion.button>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onMap}
          className="bg-white/20 backdrop-blur-md border border-white/30 text-white font-bold text-xl py-4 px-8 rounded-3xl shadow-[0_8px_0_rgba(0,0,0,0.15)] active:shadow-[0_0px_0_rgba(0,0,0,0.15)] active:translate-y-2 transition-all"
        >
          خريطة المراحل
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

function DailyChallengeFailedScreen({ onMenu }: { key?: string, onMenu: () => void }) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center w-full h-full p-6 text-center absolute inset-0 pt-20 bg-red-900/90 backdrop-blur-md z-50"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: 50 }}
      transition={{ duration: 0.5, type: "spring" }}
    >
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.2, type: "spring", bounce: 0.6 }}
        className="mb-8 text-red-400"
      >
        <AlertTriangle size={100} />
      </motion.div>
      
      <motion.h2 
        className="text-5xl font-black text-white mb-4 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        انتهى الوقت!
      </motion.h2>

      <motion.p 
        className="text-xl text-red-200 mb-12 max-w-xs leading-relaxed"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        لقد خسرت التحدي اليومي. لا يمكنك المحاولة مرة أخرى اليوم. حظاً أوفر غداً!
      </motion.p>
      
      <motion.button
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onMenu}
        className="bg-white text-red-900 font-bold text-2xl py-4 px-12 rounded-3xl shadow-[0_8px_0_#cbd5e1] active:shadow-[0_0px_0_#cbd5e1] active:translate-y-2 transition-all"
      >
        العودة للقائمة
      </motion.button>
    </motion.div>
  );
}

function SnakeGame({ onBack }: { onBack: () => void }) {
  const [snake, setSnake] = useState([{ x: 12, y: 12 }]);
  const [food, setFood] = useState({ x: 18, y: 18 });
  const [direction, setDirection] = useState({ x: 0, y: -1 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const gridSize = 25;
  const cellSize = 12;

  useEffect(() => {
    if (gameOver) return;
    const interval = setInterval(() => {
      setSnake(prev => {
        const head = { x: prev[0].x + direction.x, y: prev[0].y + direction.y };
        if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize || prev.some(s => s.x === head.x && s.y === head.y)) {
          setGameOver(true);
          return prev;
        }
        const newSnake = [head, ...prev];
        if (head.x === food.x && head.y === food.y) {
          setScore(s => s + 1);
          setFood({ x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize) });
        } else {
          newSnake.pop();
        }
        return newSnake;
      });
    }, 120);
    return () => clearInterval(interval);
  }, [direction, food, gameOver]);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full absolute inset-0 bg-emerald-950 z-50 p-6">
      <div className="flex items-center justify-between w-full mb-6 max-w-xs">
        <button onClick={onBack} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"><ChevronRight /></button>
        <div className="text-2xl font-black text-emerald-400 drop-shadow-sm">النقاط: {score}</div>
        <div className="w-8"></div>
      </div>
      
      <div 
        className="bg-emerald-900 border-8 border-emerald-800 rounded-xl relative shadow-2xl overflow-hidden" 
        style={{ width: gridSize * cellSize + 16, height: gridSize * cellSize + 16 }}
      >
        {/* Grid Pattern Background */}
        <div className="absolute inset-0 opacity-10" style={{ 
          backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
          backgroundSize: `${cellSize}px ${cellSize}px`
        }}></div>

        {snake.map((s, i) => (
          <motion.div 
            key={i} 
            className={`absolute rounded-sm ${i === 0 ? 'bg-emerald-300 z-10' : 'bg-emerald-500'}`}
            initial={false}
            animate={{ left: s.x * cellSize, top: s.y * cellSize }}
            style={{ width: cellSize, height: cellSize }}
          >
            {i === 0 && (
              <div className="flex justify-around items-center w-full h-full p-[1px]">
                <div className="w-1 h-1 bg-black rounded-full"></div>
                <div className="w-1 h-1 bg-black rounded-full"></div>
              </div>
            )}
          </motion.div>
        ))}
        
        <motion.div 
          className="absolute flex items-center justify-center pointer-events-none"
          animate={{ left: food.x * cellSize, top: food.y * cellSize }}
          style={{ width: cellSize, height: cellSize }}
        >
          <span style={{ fontSize: cellSize }}>🍎</span>
        </motion.div>
        
        {gameOver && (
          <motion.div 
            className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4 z-20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <Trophy size={60} className="text-yellow-400 mb-4" />
            <h2 className="text-3xl font-black text-white mb-2">انتهت اللعبة!</h2>
            <p className="text-emerald-400 font-bold mb-6">لقد جمعت {score} تفاحة</p>
            <button 
              onClick={() => { setSnake([{ x: 12, y: 12 }]); setGameOver(false); setScore(0); }} 
              className="bg-emerald-500 hover:bg-emerald-400 text-white px-8 py-3 rounded-2xl font-black shadow-lg transition-all active:scale-95"
            >
              إعادة المحاولة
            </button>
          </motion.div>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 mt-8" dir="ltr">
        <button 
          onClick={() => setDirection({ x: 0, y: -1 })} 
          className="p-5 bg-blue-500/20 border-2 border-blue-500 rounded-2xl text-blue-400 active:bg-blue-500/40 shadow-lg shadow-blue-500/20"
        >
          <ArrowUp size={32} />
        </button>
        <div className="flex gap-4">
          <button 
            onClick={() => setDirection({ x: -1, y: 0 })} 
            className="p-5 bg-yellow-500/20 border-2 border-yellow-500 rounded-2xl text-yellow-400 active:bg-yellow-500/40 shadow-lg shadow-yellow-500/20"
          >
            <ArrowLeft size={32} />
          </button>
          <button 
            onClick={() => setDirection({ x: 0, y: 1 })} 
            className="p-5 bg-green-500/20 border-2 border-green-500 rounded-2xl text-green-400 active:bg-green-500/40 shadow-lg shadow-green-500/20"
          >
            <ArrowDown size={32} />
          </button>
          <button 
            onClick={() => setDirection({ x: 1, y: 0 })} 
            className="p-5 bg-red-500/20 border-2 border-red-500 rounded-2xl text-red-400 active:bg-red-500/40 shadow-lg shadow-red-500/20"
          >
            <ArrowRight size={32} />
          </button>
        </div>
      </div>
    </div>
  );
}

function LudoGame({ onBack }: { onBack: () => void }) {
  const [diceValue, setDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [turn, setTurn] = useState<'red' | 'blue' | 'yellow' | 'green'>('red');
  const [positions, setPositions] = useState({
    red: [0, 0, 0, 0],
    blue: [0, 0, 0, 0],
    yellow: [0, 0, 0, 0],
    green: [0, 0, 0, 0]
  });
  const [message, setMessage] = useState("اضغط على النرد للبدء");

  const rollDice = () => {
    if (isRolling || hasRolled) return;
    setIsRolling(true);
    let count = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      count++;
      if (count > 10) {
        clearInterval(interval);
        setIsRolling(false);
        setHasRolled(true);
        setMessage("اختر قطعة لتحريكها");
      }
    }, 50);
  };

  const movePiece = (player: keyof typeof positions, index: number) => {
    if (turn !== player || !hasRolled || isRolling) return;
    
    const currentPos = positions[player][index];
    
    // Logic: Need 6 to leave base (0)
    if (currentPos === 0 && diceValue !== 6) {
      setMessage("تحتاج إلى 6 للخروج من القاعدة!");
      return;
    }

    setPositions(prev => {
      const newPositions = { ...prev };
      const playerPositions = [...prev[player]];
      
      let nextPos = currentPos === 0 ? 1 : currentPos + diceValue;
      if (nextPos > 57) return prev; // Cannot move past home

      playerPositions[index] = nextPos;
      newPositions[player] = playerPositions;

      // Check for capture (Simplified: only on common path 1-51)
      let captured = false;
      if (nextPos > 0 && nextPos < 52) {
        const players: (keyof typeof positions)[] = ['red', 'blue', 'yellow', 'green'];
        players.forEach(p => {
          if (p !== player) {
            const otherPlayerPositions = [...newPositions[p]];
            otherPlayerPositions.forEach((pos, idx) => {
              // Simplified capture: if same numeric position (needs real path mapping for accuracy)
              if (pos === nextPos) {
                otherPlayerPositions[idx] = 0;
                captured = true;
              }
            });
            newPositions[p] = otherPlayerPositions;
          }
        });
      }

      // Determine next turn
      if (diceValue === 6 || captured) {
        setMessage(captured ? "رائع! لقد أكلت قطعة الخصم، العب مرة أخرى" : "لقد حصلت على 6، العب مرة أخرى!");
        setHasRolled(false);
      } else {
        const players: (keyof typeof positions)[] = ['red', 'blue', 'yellow', 'green'];
        const nextIndex = (players.indexOf(player) + 1) % 4;
        setTurn(players[nextIndex]);
        setHasRolled(false);
        setMessage(`دور اللاعب ${players[nextIndex] === 'red' ? 'الأحمر' : players[nextIndex] === 'blue' ? 'الأزرق' : players[nextIndex] === 'yellow' ? 'الأصفر' : 'الأخضر'}`);
      }

      return newPositions;
    });
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full absolute inset-0 bg-slate-900 z-50 p-4 overflow-y-auto">
      <div className="flex items-center justify-between w-full mb-4 max-w-md">
        <button onClick={onBack} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"><ChevronRight /></button>
        <h2 className="text-2xl font-black text-white">Ludo Classic</h2>
        <div className="w-8"></div>
      </div>

      <div className="bg-white p-2 rounded-xl shadow-2xl mb-4 aspect-square w-full max-w-[400px] grid grid-cols-15 grid-rows-15 gap-[1px]">
        {Array.from({ length: 225 }).map((_, i) => {
          const r = Math.floor(i / 15);
          const c = i % 15;
          
          let bgColor = "bg-slate-100";
          if (r < 6 && c < 6) bgColor = "bg-red-500";
          else if (r < 6 && c > 8) bgColor = "bg-blue-500";
          else if (r > 8 && c < 6) bgColor = "bg-green-500";
          else if (r > 8 && c > 8) bgColor = "bg-yellow-500";
          else if ((r === 7 && c > 0 && c < 7) || (r === 6 && c === 1)) bgColor = "bg-red-200";
          else if ((c === 7 && r > 0 && r < 7) || (c === 8 && r === 1)) bgColor = "bg-blue-200";
          else if ((r === 7 && c > 7 && c < 14) || (r === 8 && c === 13)) bgColor = "bg-yellow-200";
          else if ((c === 7 && r > 7 && r < 14) || (c === 6 && r === 13)) bgColor = "bg-green-200";
          else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) bgColor = "bg-slate-300";

          return (
            <div key={i} className={`${bgColor} rounded-[1px] flex items-center justify-center relative`}>
              {/* Base circles */}
              {r < 6 && c < 6 && (r === 2 || r === 3) && (c === 2 || c === 3) && <div className="w-2 h-2 bg-white rounded-full opacity-50"></div>}
              {r < 6 && c > 8 && (r === 2 || r === 3) && (c === 11 || c === 12) && <div className="w-2 h-2 bg-white rounded-full opacity-50"></div>}
              {r > 8 && c < 6 && (r === 11 || r === 12) && (c === 2 || c === 3) && <div className="w-2 h-2 bg-white rounded-full opacity-50"></div>}
              {r > 8 && c > 8 && (r === 11 || r === 12) && (c === 11 || c === 12) && <div className="w-2 h-2 bg-white rounded-full opacity-50"></div>}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-4 bg-white/10 p-4 rounded-3xl backdrop-blur-md border border-white/10 w-full max-w-md">
        <div className="text-center">
          <div className="flex items-center justify-center gap-4 mb-2">
            <div className={`w-4 h-4 rounded-full bg-${turn === 'red' ? 'red' : turn === 'blue' ? 'blue' : turn === 'yellow' ? 'yellow' : 'green'}-500 animate-pulse`}></div>
            <span className="font-bold text-white uppercase">دور اللاعب: {turn === 'red' ? 'الأحمر' : turn === 'blue' ? 'الأزرق' : turn === 'yellow' ? 'الأصفر' : 'الأخضر'}</span>
          </div>
          <p className="text-blue-200 text-sm font-bold">{message}</p>
        </div>

        <motion.div 
          className={`w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center cursor-pointer transition-all ${hasRolled ? 'opacity-50 cursor-not-allowed' : 'active:scale-90'}`}
          onClick={rollDice}
          animate={isRolling ? { rotate: [0, 90, 180, 270, 360], scale: [1, 1.1, 1] } : {}}
        >
          <span className="text-3xl font-black text-slate-800">{diceValue}</span>
        </motion.div>

        <div className="w-full space-y-4">
          {['red', 'blue', 'yellow', 'green'].map((p) => (
            <div key={p} className={`p-2 rounded-2xl transition-all ${turn === p ? 'bg-white/10 border border-white/20' : 'opacity-30'}`}>
              <div className="flex gap-2 justify-center">
                {positions[p as keyof typeof positions].map((pos, idx) => (
                  <button
                    key={idx}
                    disabled={turn !== p || !hasRolled || isRolling}
                    onClick={() => movePiece(p as any, idx)}
                    className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center text-[10px] font-bold transition-all
                      ${p === 'red' ? 'bg-red-500' : p === 'blue' ? 'bg-blue-500' : p === 'yellow' ? 'bg-yellow-500' : 'bg-green-500'}
                      ${turn === p && hasRolled ? 'ring-2 ring-white scale-110' : ''}
                    `}
                  >
                    <span>ق{idx + 1}</span>
                    <span>{pos === 0 ? '🏠' : pos === 57 ? '🏆' : pos}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DailyChallengeWonScreen({ onMenu }: { key?: string, onMenu: () => void }) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center w-full h-full p-6 text-center absolute inset-0 pt-20 bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 z-50"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: 50 }}
      transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
    >
      <motion.div
        initial={{ scale: 0, y: -100 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ delay: 0.2, type: "spring", bounce: 0.6 }}
        className="mb-8 relative"
      >
        <motion.div 
          className="absolute inset-0 bg-white blur-[60px] rounded-full opacity-50"
          animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
        ></motion.div>
        <Trophy size={120} className="text-yellow-100 drop-shadow-[0_0_30px_rgba(255,255,255,0.8)] relative z-10" />
      </motion.div>
      
      <motion.h2 
        className="text-6xl font-black text-white mb-4 drop-shadow-[0_4px_4px_rgba(0,0,0,0.3)]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        أسطورة!
      </motion.h2>

      <motion.div 
        className="bg-white/20 backdrop-blur-md rounded-3xl p-6 w-full max-w-xs mb-12 border border-white/40 shadow-2xl"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6 }}
      >
        <p className="text-xl text-white font-bold mb-2">لقد فزت بالتحدي اليومي!</p>
        <div className="text-5xl font-black text-yellow-200 drop-shadow-md">
          10$
        </div>
        <p className="text-sm text-yellow-100 mt-4 opacity-80">(تواصل مع الإدارة لاستلام جائزتك)</p>
      </motion.div>
      
      <motion.button
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onMenu}
        className="bg-white text-orange-600 font-bold text-2xl py-4 px-12 rounded-3xl shadow-[0_8px_0_#cbd5e1] active:shadow-[0_0px_0_#cbd5e1] active:translate-y-2 transition-all"
      >
        العودة للقائمة
      </motion.button>
    </motion.div>
  );
}