import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  onSnapshot,
  getDoc,
  runTransaction,
} from 'firebase/firestore';

// --- Firebase Configuration & Initialization ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'betaswap-closed-testing';
const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: 'AIzaSyBd4R38Dv43WkKHsXPbVTmJ4nof94QGEgY',
        authDomain: 'betaswap-tester-apps.firebaseapp.com',
        projectId: 'betaswap-tester-apps',
        storageBucket: 'betaswap-tester-apps.firebasestorage.app',
        messagingSenderId: '943448814748',
        appId: '1:943448814748:web:151dc14aae01a0c86b6959',
        measurementId: 'G-XVJKZN0CM0',
      };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Seed Data (pre-populated if marketplace is empty) ---
const SEED_APPS = [
  {
    id: 'seed-sermon-pro',
    appName: 'Sermon Generator Pro',
    packageId: 'com.rexcelmark.sermonpro',
    groupLink: 'https://groups.google.com/g/sermon-generator-pro',
    optInLink: 'https://play.google.com/apps/testing/com.rexcelmark.sermonpro',
    storeLink: 'https://play.google.com/store/apps/details?id=com.rexcelmark.sermonpro',
    description:
      'Helps pastors, preachers, and Bible study leaders quickly create structured sermon outlines, study notes, and teaching points right from Android.',
    testerNotes:
      'No login needed. Please open every 1–2 days, generate a sermon outline, edit/save a draft, and submit private feedback on Play Store.',
    testersNeeded: 15,
    testersJoined: 12,
    ownerId: 'seed-owner-1',
    ownerName: 'rexcelmark',
    category: 'Productivity',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'seed-jd-store-pro',
    appName: 'JD Store Pro',
    packageId: 'com.jd.storepro',
    groupLink: 'https://groups.google.com/g/jd-store-pro-testers',
    optInLink: 'https://play.google.com/apps/testing/com.jd.storepro',
    storeLink: 'https://play.google.com/store/apps/details?id=com.jd.storepro',
    description:
      'Offline-capable store management app for small shops and sari-sari stores. Track inventory, receipts, sales, and customer credit (utang) balances.',
    testerNotes:
      'Works offline. Try adding a product, creating a sample receipt, updating an utang balance, and checking screen layout responsiveness.',
    testersNeeded: 15,
    testersJoined: 7,
    ownerId: 'seed-owner-2',
    ownerName: 'jd_dev',
    category: 'Business',
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    id: 'seed-habit-pulse',
    appName: 'HabitPulse Daily',
    packageId: 'com.devcraft.habitpulse',
    groupLink: 'https://groups.google.com/g/habitpulse-beta',
    optInLink: 'https://play.google.com/apps/testing/com.devcraft.habitpulse',
    storeLink: 'https://play.google.com/store/apps/details?id=com.devcraft.habitpulse',
    description:
      'Minimalist daily habit tracker with streak heatmaps, gentle smart reminders, and local CSV backup—zero ads and privacy-first.',
    testerNotes:
      'Create 2 habits, mark them complete, and verify the notification toggle in Settings. Report any dark mode contrast issues.',
    testersNeeded: 16,
    testersJoined: 9,
    ownerId: 'seed-owner-3',
    ownerName: 'devcraft_studio',
    category: 'Lifestyle',
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'seed-pesobudget',
    appName: 'PesoBudget Tracker',
    packageId: 'com.pinoydev.pesobudget',
    groupLink: 'https://groups.google.com/g/pesobudget-testers',
    optInLink: 'https://play.google.com/apps/testing/com.pinoydev.pesobudget',
    storeLink: 'https://play.google.com/store/apps/details?id=com.pinoydev.pesobudget',
    description:
      'Simple personal expense and salary budget tracker tailored for freelancers and daily earners with monthly visual breakdowns.',
    testerNotes:
      'Add an income entry and 3 expenses across categories. Let us know if the monthly chart renders smoothly on your screen size.',
    testersNeeded: 14,
    testersJoined: 11,
    ownerId: 'seed-owner-4',
    ownerName: 'pinoydev_labs',
    category: 'Finance',
    createdAt: Date.now() - 86400000 * 3,
  },
];

// --- Inline SVG Icons (Clean & Lightweight) ---
const Icon = {
  Logo: () => (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  ),
  Dashboard: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  Market: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  Check: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  Apps: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  ),
  Plus: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Coins: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="8" cy="8" r="6" />
      <path d="M18.09 10.37A6 6 0 1 1 10.34 18" />
      <path d="M7 6h1v4" />
      <path d="m16.71 13.88.7.71-2.82 2.82" />
    </svg>
  ),
  External: () => (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  Copy: () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
  Flame: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  ),
  X: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Send: () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Logout: () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

// --- Utility Helpers ---
const todayKey = () => new Date().toISOString().split('T')[0];

const copyToClipboard = (text) => {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
};

const LISTING_COST = 20;
const JOIN_REWARD = 15;
const CHECKIN_REWARD = 5;

const WELCOME_CREDITS = 10;
const BASE_LISTING_STAKE = 25;
const PER_TESTER_ESCROW = 2;
const JOIN_REWARD_CREDITS = 8;
const CHECKIN_REWARD_CREDITS = 3;
const MIN_FEEDBACK_CHARS = 25;
const MIN_UNIQUE_APPS_FOR_LISTING = 3;
const MAX_CONCURRENT_ACTIVE_TESTS = 5;
const DAILY_CREDIT_EARN_CAP = 15;
const CHECKIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const SPAM_PHRASES = ['nice app', 'good app', 'test', 'asdf', 'first', 'great app', 'ok', 'cool'];

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }

    match /artifacts/{appId}/users/{userId}/profile/{docId} {
      allow read, create: if signedIn() && request.auth.uid == userId;
      allow update: if signedIn() && request.auth.uid == userId
        && request.resource.data.credits is number
        && request.resource.data.credits >= 0
        && request.resource.data.trustScore >= 0
        && request.resource.data.trustScore <= 100;
    }

    match /artifacts/{appId}/users/{userId}/activeTests/{testId} {
      allow read, write: if signedIn() && request.auth.uid == userId;
    }

    match /artifacts/{appId}/public/data/apps/{appIdDoc} {
      allow read: if signedIn();
      allow create: if signedIn()
        && request.resource.data.ownerId == request.auth.uid
        && request.resource.data.testersNeeded >= 12
        && request.resource.data.escrowCredits >= 25;
      allow update: if signedIn();
    }

    match /artifacts/{appId}/public/data/feedback/{fbId} {
      allow read: if signedIn();
      allow create: if signedIn()
        && request.resource.data.testerId == request.auth.uid
        && request.resource.data.note.size() >= 25;
    }
  }
}`;

const normalizeNote = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isLowEffortNote = (rawNote, priorNotes) => {
  const clean = rawNote.trim();
  if (clean.length < MIN_FEEDBACK_CHARS) {
    return `Note must be at least ${MIN_FEEDBACK_CHARS} characters (currently ${clean.length}).`;
  }
  const norm = normalizeNote(clean);
  if (SPAM_PHRASES.includes(norm) || new Set(norm.split(' ')).size < 3) {
    return 'Note looks too generic or repetitive. Describe a specific screen, flow, or bug.';
  }
  if (priorNotes.some((prev) => normalizeNote(prev) === norm)) {
    return 'Duplicate feedback detected. Submit a new observation for this check-in.';
  }
  return null;
};

export default function App() {
  // Auth & User Profile
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [credits, setCredits] = useState(30);
  const [displayName, setDisplayName] = useState('Android Dev');
  const [testerEmail, setTesterEmail] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [verificationCodeSent, setVerificationCodeSent] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [trustScore, setTrustScore] = useState(80);
  const [strikes, setStrikes] = useState(0);
  const [earnedToday, setEarnedToday] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [appsList, setAppsList] = useState(SEED_APPS);
  const [myTests, setMyTests] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [showListModal, setShowListModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    appName: '',
    packageId: '',
    groupLink: '',
    optInLink: '',
    storeLink: '',
    description: '',
    testerNotes: '',
    testersNeeded: 15,
    category: 'Productivity',
  });

  const notify = (message, type = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSendVerificationCode = () => {
    const cleanEmail = testerEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      notify('Please enter a valid email address.', 'error');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedCode(code);
    setEnteredCode('');
    setVerificationCodeSent(true);
    notify(`Verification code sent to ${cleanEmail}: ${code}`, 'info');
  };

  const handleSaveVerification = async (e) => {
    e.preventDefault();
    if (!user) return;
    const cleanEmail = testerEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      notify('Please enter a valid email address.', 'error');
      return;
    }
    if (!verificationCodeSent || !generatedCode) {
      notify('Click "Send Code" first to receive your 6-digit email code.', 'error');
      return;
    }
    if (enteredCode.trim() !== generatedCode) {
      notify('Invalid verification code. Check the 6-digit code and try again.', 'error');
      return;
    }
    const derivedName = cleanEmail.split('@')[0];

    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
    await setDoc(
      profileRef,
      {
        email: cleanEmail,
        displayName: derivedName,
        isEmailVerified: true,
        verifiedAt: Date.now(),
      },
      { merge: true }
    );
    setDisplayName(derivedName);
    setIsEmailVerified(true);
    setVerificationCodeSent(false);
    setGeneratedCode('');
    setEnteredCode('');
    setShowVerifyModal(false);
    notify('Email verified! You can now swap tests and leave feedback.');
  };

  // --- 1. Auth First (Rule 3) ---
  useEffect(() => {
    let unsub = () => {};
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
      }
      unsub = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (currentUser?.email) {
          setDisplayName(currentUser.email.split('@')[0]);
          setTesterEmail(currentUser.email);
          setIsEmailVerified(true);
        }
        setAuthReady(true);
      });
    };
    initAuth();
    return () => unsub();
  }, []);

  // --- 2. Load User Profile (Credits) ---
  useEffect(() => {
    if (!user) return;
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
    const ensureProfile = async () => {
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            credits: 30,
            displayName: user.email ? user.email.split('@')[0] : 'Developer',
            createdAt: Date.now(),
          });
        }
      } catch (err) {
        console.error('Profile init error:', err);
      }
    };
    ensureProfile();

    const unsub = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setCredits(typeof data.credits === 'number' ? data.credits : 30);
          if (data.displayName) setDisplayName(data.displayName);
          if (typeof data.email === 'string' && data.email.trim()) {
            setTesterEmail(data.email.trim());
          }
          setIsEmailVerified(Boolean(data.isEmailVerified || data.email));
          if (typeof data.trustScore === 'number') setTrustScore(data.trustScore);
          if (typeof data.strikes === 'number') setStrikes(data.strikes);
          if (data.earnedTodayDate === todayKey() && typeof data.earnedToday === 'number') {
            setEarnedToday(data.earnedToday);
          } else {
            setEarnedToday(0);
          }
        }
      },
      (err) => console.error('Profile listener error:', err)
    );
    return () => unsub();
  }, [user]);

  // --- 3. Public Marketplace Apps Listener ---
  useEffect(() => {
    if (!user) return;
    const appsCol = collection(db, 'artifacts', appId, 'public', 'data', 'apps');
    const unsub = onSnapshot(
      appsCol,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (items.length === 0) {
          // Pre-seed in-memory display so the dashboard looks rich immediately
          setAppsList(SEED_APPS);
        } else {
          // Merge seed apps that haven't been overwritten + user listed apps
          const ids = new Set(items.map((i) => i.id));
          const merged = [...items, ...SEED_APPS.filter((s) => !ids.has(s.id))];
          merged.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          setAppsList(merged);
        }
      },
      (err) => {
        console.error('Apps listener error:', err);
        setAppsList(SEED_APPS);
      }
    );
    return () => unsub();
  }, [user]);

  // --- 4. User's Active 14-Day Tests Listener ---
  useEffect(() => {
    if (!user) return;
    const testsCol = collection(db, 'artifacts', appId, 'users', user.uid, 'activeTests');
    const unsub = onSnapshot(
      testsCol,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        items.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
        setMyTests(items);
      },
      (err) => console.error('Active tests listener error:', err)
    );
    return () => unsub();
  }, [user]);

  // --- 5. Public Feedback Feed Listener ---
  useEffect(() => {
    if (!user) return;
    const fbCol = collection(db, 'artifacts', appId, 'public', 'data', 'feedback');
    const unsub = onSnapshot(
      fbCol,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setFeedbackList(items);
      },
      (err) => console.error('Feedback listener error:', err)
    );
    return () => unsub();
  }, [user]);

  // --- Derived Metrics ---
  const myListedApps = useMemo(
    () => appsList.filter((a) => user && a.ownerId === user.uid),
    [appsList, user]
  );

  const testedAppIds = useMemo(() => new Set(myTests.map((t) => t.appId)), [myTests]);

  const qualifiedUniqueAppsTested = useMemo(
    () =>
      myTests.filter(
        (t) => (t.checkInCount || 0) >= 1 && (t.feedbackCount || 0) >= 1
      ).length,
    [myTests]
  );

  const listingGateUnlocked = qualifiedUniqueAppsTested >= MIN_UNIQUE_APPS_FOR_LISTING;
  const remainingDailyCap = Math.max(0, DAILY_CREDIT_EARN_CAP - earnedToday);
  const estimatedListingStake =
    BASE_LISTING_STAKE + Math.max(12, Math.min(50, Number(form.testersNeeded) || 15)) * PER_TESTER_ESCROW;

  const activeStreakCount = useMemo(
    () => myTests.reduce((acc, t) => Math.max(acc, t.checkInCount || 0), 0),
    [myTests]
  );

  const filteredMarketApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appsList.filter((a) => {
      if (!q) return true;
      return (
        (a.appName || '').toLowerCase().includes(q) ||
        (a.packageId || '').toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q)
      );
    });
  }, [appsList, searchQuery]);

  // --- Actions ---
  const updateCredits = async (delta) => {
    if (!user) return;
    const next = Math.max(0, credits + delta);
    setCredits(next);
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
    await setDoc(profileRef, { credits: next }, { merge: true });
  };

  const applyTrustPenalty = async (reason) => {
    if (!user) return;
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(profileRef);
      const cur = snap.exists() ? snap.data() : { credits: WELCOME_CREDITS, trustScore: 80, strikes: 0 };
      const nextStrikes = (cur.strikes || 0) + 1;
      const nextTrust = Math.max(0, (cur.trustScore ?? 80) - 15);
      tx.set(
        profileRef,
        {
          strikes: nextStrikes,
          trustScore: nextTrust,
          lastPenaltyReason: reason,
        },
        { merge: true }
      );
    });
    notify(`Anti-spam strike recorded (-15 Trust): ${reason}`, 'error');
  };

  const handleListApp = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!listingGateUnlocked) {
      notify(
        `Test at least ${MIN_UNIQUE_APPS_FOR_LISTING} distinct apps with 1+ check-in & feedback each first.`,
        'error'
      );
      return;
    }
    if (!form.appName.trim() || !form.packageId.trim()) {
      notify('Please enter an App Name and Package ID.', 'error');
      return;
    }

    const targetTesters = Math.max(12, Math.min(50, Number(form.testersNeeded) || 15));
    const totalStake = BASE_LISTING_STAKE + targetTesters * PER_TESTER_ESCROW;

    setSubmitting(true);
    try {
      const cleanPkg = form.packageId.trim();
      const appsCol = collection(db, 'artifacts', appId, 'public', 'data', 'apps');
      const newAppRef = doc(appsCol);
      const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');

      await runTransaction(db, async (tx) => {
        const pSnap = await tx.get(profileRef);
        const pData = pSnap.exists() ? pSnap.data() : { credits: WELCOME_CREDITS, trustScore: 80 };
        const currentCredits = pData.credits ?? 0;
        if (currentCredits < totalStake) {
          throw new Error(`INSUFFICIENT_CREDITS:${totalStake}`);
        }
        tx.set(
          profileRef,
          { credits: currentCredits - totalStake },
          { merge: true }
        );
        tx.set(newAppRef, {
          appName: form.appName.trim(),
          packageId: cleanPkg,
          groupLink: form.groupLink.trim(),
          optInLink: form.optInLink.trim() || `https://play.google.com/apps/testing/${cleanPkg}`,
          storeLink:
            form.storeLink.trim() || `https://play.google.com/store/apps/details?id=${cleanPkg}`,
          description: form.description.trim() || 'Android app looking for 14-day closed testers.',
          testerNotes:
            form.testerNotes.trim() ||
            'Please keep installed for 14 days, open regularly, and leave detailed feedback.',
          testersNeeded: targetTesters,
          testersJoined: 0,
          escrowCredits: totalStake,
          flaggedLowTrust: (pData.trustScore ?? 80) < 45,
          category: form.category || 'Productivity',
          ownerId: user.uid,
          ownerName: displayName,
          createdAt: Date.now(),
        });
      });

      setForm({
        appName: '',
        packageId: '',
        groupLink: '',
        optInLink: '',
        storeLink: '',
        description: '',
        testerNotes: '',
        testersNeeded: 15,
        category: 'Productivity',
      });
      setShowListModal(false);
      setActiveTab('my-apps');
      notify(`Listed "${form.appName.trim()}" (${totalStake} credits locked in escrow).`);
    } catch (err) {
      if (String(err?.message || '').startsWith('INSUFFICIENT_CREDITS:')) {
        notify(`You need ${totalStake} credits (${BASE_LISTING_STAKE} stake + ${targetTesters * PER_TESTER_ESCROW} escrow).`, 'error');
      } else {
        console.error('List app error:', err);
        notify('Could not list app. Please try again.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartTest = async (appItem) => {
    if (!user) return;
    if (!isEmailVerified || !testerEmail.trim()) {
      setShowVerifyModal(true);
      notify('Enter and save your email address first to join tests.', 'error');
      return;
    }
    if (appItem.ownerId === user.uid) {
      notify('Self-testing is blocked: you cannot earn credits testing your own app.', 'error');
      return;
    }
    if (testedAppIds.has(appItem.id)) {
      notify('You are already testing this app.', 'info');
      setActiveTab('active-tests');
      return;
    }
    if (myTests.length >= MAX_CONCURRENT_ACTIVE_TESTS) {
      notify(`Concurrent active test cap reached (max ${MAX_CONCURRENT_ACTIVE_TESTS} apps).`, 'error');
      return;
    }

    try {
      const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
      const testRef = doc(db, 'artifacts', appId, 'users', user.uid, 'activeTests', appItem.id);
      const isRealApp = !String(appItem.id).startsWith('seed-');
      const appRef = isRealApp ? doc(db, 'artifacts', appId, 'public', 'data', 'apps', appItem.id) : null;

      let awarded = 0;
      await runTransaction(db, async (tx) => {
        const pSnap = await tx.get(profileRef);
        const pData = pSnap.exists()
          ? pSnap.data()
          : { credits: WELCOME_CREDITS, trustScore: 80, earnedToday: 0, earnedTodayDate: todayKey() };

        const today = todayKey();
        const usedToday = pData.earnedTodayDate === today ? pData.earnedToday || 0 : 0;
        const trustMultiplier = (pData.trustScore ?? 80) < 40 ? 0.5 : 1;
        const rawReward = Math.round(JOIN_REWARD_CREDITS * trustMultiplier);
        awarded = Math.min(rawReward, Math.max(0, DAILY_CREDIT_EARN_CAP - usedToday));

        tx.set(testRef, {
          appId: appItem.id,
          appName: appItem.appName,
          packageId: appItem.packageId,
          groupLink: appItem.groupLink || '',
          optInLink: appItem.optInLink || '',
          storeLink: appItem.storeLink || '',
          testerNotes: appItem.testerNotes || '',
          startedAt: Date.now(),
          checkInCount: 0,
          feedbackCount: 0,
          lastCheckInAt: 0,
          lastCheckInDate: '',
        });

        if (appRef) {
          const aSnap = await tx.get(appRef);
          if (aSnap.exists()) {
            tx.update(appRef, { testersJoined: (aSnap.data().testersJoined || 0) + 1 });
          }
        }

        tx.set(
          profileRef,
          {
            credits: (pData.credits ?? 0) + awarded,
            earnedTodayDate: today,
            earnedToday: usedToday + awarded,
          },
          { merge: true }
        );
      });

      notify(`Joined "${appItem.appName}"! +${awarded} credits (daily cap ${DAILY_CREDIT_EARN_CAP}/day).`);
      setActiveTab('active-tests');
    } catch (err) {
      console.error('Start test error:', err);
      notify('Failed to start test.', 'error');
    }
  };

  const handleDailyCheckIn = async (testItem) => {
    if (!user) return;
    const note = (feedbackDrafts[testItem.id] || '').trim();
    const priorNotes = feedbackList
      .filter((f) => f.testerId === user.uid && f.appId === testItem.appId)
      .map((f) => f.note || '');
    const spamReason = isLowEffortNote(note, priorNotes);
    if (spamReason) {
      await applyTrustPenalty(spamReason);
      return;
    }

    const testRef = doc(db, 'artifacts', appId, 'users', user.uid, 'activeTests', testItem.id);
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
    const fbCol = collection(db, 'artifacts', appId, 'public', 'data', 'feedback');
    const fbRef = doc(fbCol);

    try {
      let awarded = 0;
      let nextDay = 1;
      await runTransaction(db, async (tx) => {
        const tSnap = await tx.get(testRef);
        const tData = tSnap.exists() ? tSnap.data() : testItem;
        const now = Date.now();
        if (tData.lastCheckInAt && now - tData.lastCheckInAt < CHECKIN_COOLDOWN_MS) {
          throw new Error('COOLDOWN_ACTIVE');
        }

        const pSnap = await tx.get(profileRef);
        const pData = pSnap.exists()
          ? pSnap.data()
          : { credits: WELCOME_CREDITS, trustScore: 80, earnedToday: 0, earnedTodayDate: todayKey() };
        const today = todayKey();
        const usedToday = pData.earnedTodayDate === today ? pData.earnedToday || 0 : 0;
        const trustMultiplier = (pData.trustScore ?? 80) < 40 ? 0.5 : 1;
        awarded = Math.min(
          Math.round(CHECKIN_REWARD_CREDITS * trustMultiplier),
          Math.max(0, DAILY_CREDIT_EARN_CAP - usedToday)
        );

        nextDay = Math.min(14, (tData.checkInCount || 0) + 1);
        tx.set(
          testRef,
          {
            checkInCount: nextDay,
            feedbackCount: (tData.feedbackCount || 0) + 1,
            lastCheckInAt: now,
            lastCheckInDate: today,
          },
          { merge: true }
        );
        tx.set(fbRef, {
          appId: testItem.appId,
          appName: testItem.appName,
          packageId: testItem.packageId,
          testerId: user.uid,
          testerName: displayName,
          testerEmail: testerEmail.trim(),
          testerVerified: isEmailVerified,
          note,
          dayNumber: nextDay,
          createdAt: now,
        });
        tx.set(
          profileRef,
          {
            credits: (pData.credits ?? 0) + awarded,
            trustScore: Math.min(100, (pData.trustScore ?? 80) + 2),
            earnedTodayDate: today,
            earnedToday: usedToday + awarded,
          },
          { merge: true }
        );
      });

      setFeedbackDrafts((prev) => ({ ...prev, [testItem.id]: '' }));
      notify(`Day ${nextDay}/14 verified + feedback saved! +${awarded} credits.`);
    } catch (err) {
      if (err?.message === 'COOLDOWN_ACTIVE') {
        notify('24-hour check-in cooldown is still active for this app.', 'info');
      } else {
        console.error('Check-in error:', err);
        notify('Could not complete check-in.', 'error');
      }
    }
  };

  const handleSubmitFeedback = async (testItem) => {
    if (!user) return;
    const note = (feedbackDrafts[testItem.id] || '').trim();
    const priorNotes = feedbackList
      .filter((f) => f.testerId === user.uid && f.appId === testItem.appId)
      .map((f) => f.note || '');
    const spamReason = isLowEffortNote(note, priorNotes);
    if (spamReason) {
      await applyTrustPenalty(spamReason);
      return;
    }

    try {
      const fbCol = collection(db, 'artifacts', appId, 'public', 'data', 'feedback');
      await addDoc(fbCol, {
        appId: testItem.appId,
        appName: testItem.appName,
        packageId: testItem.packageId,
        testerId: user.uid,
        testerName: displayName,
        testerEmail: testerEmail.trim(),
        testerVerified: isEmailVerified,
        note,
        dayNumber: testItem.checkInCount || 1,
        createdAt: Date.now(),
      });
      setFeedbackDrafts((prev) => ({ ...prev, [testItem.id]: '' }));
      notify('Feedback submitted for Play Console review notes.');
    } catch (err) {
      console.error('Feedback error:', err);
      notify('Could not submit feedback.', 'error');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      notify('Signed out.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyPlayConsoleSummary = (appItem) => {
    const appFb = feedbackList.filter((f) => f.appId === appItem.id);
    const summary = [
      `App: ${appItem.appName} (${appItem.packageId})`,
      `Testers Joined: ${appItem.testersJoined || 0} / ${appItem.testersNeeded || 15}`,
      `Total Feedback Entries: ${appFb.length}`,
      '',
      ...appFb.map(
        (fb, idx) => `${idx + 1}. [Day ${fb.dayNumber || 1}] ${fb.testerName || 'Tester'}: ${fb.note}`
      ),
    ].join('\n');

    if (copyToClipboard(summary)) {
      notify('Play Console feedback summary copied to clipboard!');
    } else {
      notify('Could not copy summary.', 'error');
    }
  };

  // --- Loading State ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Loading BetaSwap Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500/30">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium flex items-center gap-2 transition-all ${
            toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : toast.type === 'info'
              ? 'bg-slate-800/95 border-slate-600 text-slate-100'
              : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              toast.type === 'error'
                ? 'bg-rose-400'
                : toast.type === 'info'
                ? 'bg-sky-400'
                : 'bg-emerald-400'
            }`}
          />
          {toast.message}
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-slate-900/85 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Icon.Logo />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white leading-none">
                BetaSwap
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
                14-Day Closed Testing Exchange
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowVerifyModal(true)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                isEmailVerified
                  ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border-amber-500/40'
              }`}
            >
              <span>{isEmailVerified ? testerEmail || displayName : 'Verify Email'}</span>
            </button>
            <button
              onClick={() => setShowRulesModal(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              Trust {trustScore}/100 · Rules
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-semibold">
              <Icon.Coins />
              <span>{credits} Credits</span>
            </div>
            <button
              onClick={() => setShowListModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <Icon.Plus />
              <span>List App</span>
            </button>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition cursor-pointer"
            >
              <Icon.Logout />
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar / Tab Navigation */}
        <aside className="lg:w-60 flex-shrink-0">
          <nav className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
            {[
              { id: 'overview', label: 'Overview', icon: <Icon.Dashboard /> },
              {
                id: 'market',
                label: 'Test Apps',
                badge: appsList.length,
                icon: <Icon.Market />,
              },
              {
                id: 'active-tests',
                label: 'My Active Tests',
                badge: myTests.length,
                icon: <Icon.Check />,
              },
              {
                id: 'my-apps',
                label: 'My Apps & Feedback',
                badge: myListedApps.length,
                icon: <Icon.Apps />,
              },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition cursor-pointer border ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900/50 border-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        active ? 'bg-emerald-500/20 text-emerald-200' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Credits Guide Card */}
          <div className="hidden lg:block mt-6 p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Strict Anti-Spam Limits
            </h3>
            <div className="text-xs text-slate-300 flex justify-between">
              <span>Unique apps tested</span>
              <span className={listingGateUnlocked ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {qualifiedUniqueAppsTested}/{MIN_UNIQUE_APPS_FOR_LISTING}
              </span>
            </div>
            <div className="text-xs text-slate-300 flex justify-between">
              <span>Daily earn cap</span>
              <span className="text-emerald-400 font-semibold">
                {earnedToday}/{DAILY_CREDIT_EARN_CAP}
              </span>
            </div>
            <div className="text-xs text-slate-300 flex justify-between">
              <span>Active test slots</span>
              <span className="text-slate-200 font-semibold">
                {myTests.length}/{MAX_CONCURRENT_ACTIVE_TESTS}
              </span>
            </div>
            <div className="text-xs text-slate-300 flex justify-between pt-2 border-t border-slate-800">
              <span>Trust / Strikes</span>
              <span className={trustScore < 45 ? 'text-rose-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                {trustScore} ({strikes})
              </span>
            </div>
            <div className="pt-2 text-[11px] text-slate-500">
              Signed in ID:{' '}
              <span className="font-mono text-slate-400 break-all">{user?.uid}</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* --- TAB 1: OVERVIEW --- */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 rounded-2xl border border-slate-800">
                <div>
                  <h2 className="text-2xl font-bold text-white">Welcome back, {displayName}</h2>
                  <p className="text-sm text-slate-400 mt-1 max-w-xl">
                    Swap Google Play 14-day closed tests with fellow Android developers, collect real
                    feedback, and pass production review with confidence.
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => setShowListModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
                  >
                    <Icon.Plus />
                    List an App
                  </button>
                  <button
                    onClick={() => setActiveTab('market')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition cursor-pointer"
                  >
                    Earn Credits
                  </button>
                </div>
              </div>

              {/* KPI Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
                    <span>Credit Balance</span>
                    <span className="text-emerald-400">
                      <Icon.Coins />
                    </span>
                  </div>
                  <p className="text-3xl font-bold text-white mt-2">{credits}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Daily cap left: <span className="text-emerald-400 font-semibold">{remainingDailyCap} cr</span>
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
                    <span>Listing Gate (3+ Apps)</span>
                    <span className="text-sky-400">
                      <Icon.Apps />
                    </span>
                  </div>
                  <p className="text-3xl font-bold text-white mt-2">
                    {qualifiedUniqueAppsTested} / {MIN_UNIQUE_APPS_FOR_LISTING}
                  </p>
                  <p className={`text-xs mt-1 ${listingGateUnlocked ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {listingGateUnlocked ? 'Unlocked for listing' : 'Needs check-in + feedback/app'}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
                    <span>Active Tests</span>
                    <span className="text-indigo-400">
                      <Icon.Check />
                    </span>
                  </div>
                  <p className="text-3xl font-bold text-white mt-2">
                    {myTests.length} / {MAX_CONCURRENT_ACTIVE_TESTS}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    +{CHECKIN_REWARD_CREDITS} cr/24h w/ {MIN_FEEDBACK_CHARS}+ char note
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
                    <span>Trust Score</span>
                    <span className="text-amber-400">
                      <Icon.Flame />
                    </span>
                  </div>
                  <p className="text-3xl font-bold text-white mt-2">
                    {trustScore} <span className="text-lg text-slate-500">/ 100</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {strikes} strike{strikes === 1 ? '' : 's'} · {trustScore < 40 ? '50% payout throttle' : 'Full payout'}
                  </p>
                </div>
              </div>

              {/* Quick Preview of Marketplace */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">Apps Seeking Testers</h3>
                  <button
                    onClick={() => setActiveTab('market')}
                    className="text-sm text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
                  >
                    View all →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {appsList.slice(0, 2).map((appItem) => (
                    <div
                      key={appItem.id}
                      className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-semibold text-white">{appItem.appName}</h4>
                            <p className="text-xs font-mono text-slate-400 mt-0.5">
                              {appItem.packageId}
                            </p>
                          </div>
                          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                            +{JOIN_REWARD} cr
                          </span>
                        </div>
                        <p className="text-sm text-slate-300 mt-3 line-clamp-2">
                          {appItem.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                        <span className="text-xs text-slate-400">
                          {appItem.testersJoined || 0}/{appItem.testersNeeded || 15} testers joined
                        </span>
                        <button
                          onClick={() => handleStartTest(appItem)}
                          disabled={testedAppIds.has(appItem.id)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            testedAppIds.has(appItem.id)
                              ? 'bg-slate-800 text-slate-400 cursor-default'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          }`}
                        >
                          {testedAppIds.has(appItem.id) ? 'Testing Active' : 'Start 14-Day Test'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* --- TAB 2: TEST APPS MARKETPLACE --- */}
          {activeTab === 'market' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Test Apps (Earn Credits)</h2>
                  <p className="text-sm text-slate-400">
                    Join a Google Group, opt in on the web, and keep testing for 14 days.
                  </p>
                </div>
                <input
                  type="text"
                  placeholder="Search app name or package ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {filteredMarketApps.length === 0 ? (
                <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center">
                  <p className="text-slate-300 font-medium">No matching apps found.</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Try another search term or list your own app!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredMarketApps.map((appItem) => {
                    const spotsLeft = Math.max(
                      0,
                      (appItem.testersNeeded || 15) - (appItem.testersJoined || 0)
                    );
                    const pct = Math.min(
                      100,
                      Math.round(((appItem.testersJoined || 0) / (appItem.testersNeeded || 15)) * 100)
                    );
                    const alreadyTesting = testedAppIds.has(appItem.id);
                    return (
                      <div
                        key={appItem.id}
                        className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="text-base font-bold text-white">{appItem.appName}</h3>
                              <p className="text-xs font-mono text-slate-400">
                                {appItem.packageId}
                              </p>
                            </div>
                            <span className="shrink-0 text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                              +{JOIN_REWARD} Join / +{CHECKIN_REWARD} Day
                            </span>
                          </div>

                          <p className="text-sm text-slate-300 leading-relaxed">
                            {appItem.description}
                          </p>

                          {appItem.testerNotes && (
                            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
                              <span className="text-slate-300 font-semibold">Tester Notes: </span>
                              {appItem.testerNotes}
                            </div>
                          )}

                          {/* Direct Links */}
                          <div className="flex flex-wrap gap-2">
                            {appItem.groupLink && (
                              <a
                                href={appItem.groupLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
                              >
                                Google Group <Icon.External />
                              </a>
                            )}
                            {appItem.optInLink && (
                              <a
                                href={appItem.optInLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
                              >
                                Web Opt-In <Icon.External />
                              </a>
                            )}
                            {appItem.storeLink && (
                              <a
                                href={appItem.storeLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
                              >
                                Play Store <Icon.External />
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3 pt-3 border-t border-slate-800">
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-slate-400">
                                {appItem.testersJoined || 0} / {appItem.testersNeeded || 15} opted in
                              </span>
                              <span className="text-emerald-400 font-medium">
                                {spotsLeft} spots left
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <button
                            onClick={() => handleStartTest(appItem)}
                            disabled={alreadyTesting || appItem.ownerId === user?.uid}
                            className={`w-full py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                              appItem.ownerId === user?.uid
                                ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                : alreadyTesting
                                ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-default'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/15'
                            }`}
                          >
                            {appItem.ownerId === user?.uid
                              ? 'Self-Test Blocked (Your App)'
                              : alreadyTesting
                              ? 'Already in My Active Tests'
                              : `Start 14-Day Test (+${JOIN_REWARD_CREDITS} Credits)`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* --- TAB 3: MY ACTIVE TESTS & DAILY CHECK-IN --- */}
          {activeTab === 'active-tests' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-white">My Active Tests & Daily Check-In</h2>
                <p className="text-sm text-slate-400">
                  Requires a {MIN_FEEDBACK_CHARS}+ char unique note per 24h check-in to earn +{CHECKIN_REWARD_CREDITS} credits (daily cap {DAILY_CREDIT_EARN_CAP}).
                </p>
              </div>

              {myTests.length === 0 ? (
                <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
                  <p className="text-slate-200 font-semibold">No active 14-day tests yet</p>
                  <p className="text-sm text-slate-400">
                    Head to the marketplace, join a Google Group, and start testing an app to earn
                    credits.
                  </p>
                  <button
                    onClick={() => setActiveTab('market')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold cursor-pointer"
                  >
                    Browse Test Apps
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {myTests.map((testItem) => {
                    const day = testItem.checkInCount || 1;
                    const pct = Math.min(100, Math.round((day / 14) * 100));
                    const checkedToday = testItem.lastCheckInDate === todayKey();
                    return (
                      <div
                        key={testItem.id}
                        className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold text-white">{testItem.appName}</h3>
                            <p className="text-xs font-mono text-slate-400">{testItem.packageId}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700">
                              Day {day} / 14
                            </span>
                            <button
                              onClick={() => handleDailyCheckIn(testItem)}
                              disabled={checkedToday || day >= 14}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                day >= 14
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                                  : checkedToday
                                  ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-default'
                                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              }`}
                            >
                              {day >= 14
                                ? '14-Day Completed'
                                : checkedToday
                                ? 'Checked In Today ✓'
                                : `Daily Check-In (+${CHECKIN_REWARD} Credits)`}
                            </button>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {/* Feedback Box (Required for 24h Check-In Credit) */}
                        <div className="pt-2 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder={`Required for check-in (${MIN_FEEDBACK_CHARS}+ chars, no duplicates)...`}
                            value={feedbackDrafts[testItem.id] || ''}
                            onChange={(e) =>
                              setFeedbackDrafts((prev) => ({
                                ...prev,
                                [testItem.id]: e.target.value,
                              }))
                            }
                            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                          />
                          <button
                            onClick={() => handleDailyCheckIn(testItem)}
                            disabled={checkedToday || day >= 14}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold transition cursor-pointer"
                          >
                            <Icon.Send /> Verify Check-In
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* --- TAB 4: MY APPS & FEEDBACK --- */}
          {activeTab === 'my-apps' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">My Apps & Feedback</h2>
                  <p className="text-sm text-slate-400">
                    Track progress toward your 12–20 tester buffer and copy feedback summaries for
                    Google Play&apos;s production access form.
                  </p>
                </div>
                <button
                  onClick={() => setShowListModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  <Icon.Plus /> List New App
                </button>
              </div>

              {myListedApps.length === 0 ? (
                <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
                  <p className="text-slate-200 font-semibold">You haven&apos;t listed an app yet</p>
                  <p className="text-sm text-slate-400">
                    Use {LISTING_COST} credits to list your Android app (e.g., Sermon Generator Pro
                    or JD Store Pro) and start collecting testers.
                  </p>
                  <button
                    onClick={() => setShowListModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold cursor-pointer"
                  >
                    <Icon.Plus /> List Your First App
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {myListedApps.map((appItem) => {
                    const appFb = feedbackList.filter((f) => f.appId === appItem.id);
                    const pct = Math.min(
                      100,
                      Math.round(((appItem.testersJoined || 0) / (appItem.testersNeeded || 15)) * 100)
                    );
                    return (
                      <div
                        key={appItem.id}
                        className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold text-white">{appItem.appName}</h3>
                            <p className="text-xs font-mono text-slate-400">{appItem.packageId}</p>
                          </div>
                          <button
                            onClick={() => handleCopyPlayConsoleSummary(appItem)}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-semibold transition cursor-pointer"
                          >
                            <Icon.Copy /> Copy Summary for Play Console
                          </button>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-slate-300 font-medium">
                              Tester Goal Progress: {appItem.testersJoined || 0} /{' '}
                              {appItem.testersNeeded || 15}
                            </span>
                            <span className="text-emerald-400 font-semibold">{pct}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Collected Feedback Feed */}
                        <div className="pt-3 border-t border-slate-800 space-y-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Collected Tester Feedback ({appFb.length})
                          </h4>
                          {appFb.length === 0 ? (
                            <p className="text-xs text-slate-500 italic">
                              No feedback notes submitted yet. Ask active testers to leave notes
                              from their Active Tests tab.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {appFb.map((fb) => (
                                <div
                                  key={fb.id}
                                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                                >
                                  <div className="flex items-center justify-between text-slate-400 mb-1.5 gap-2">
                                    <span className="flex items-center gap-2 font-semibold text-emerald-300">
                                      <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-[10px]">
                                        {(fb.testerEmail || fb.testerName || 'T').slice(0, 1).toUpperCase()}
                                      </span>
                                      <span>{fb.testerEmail || fb.testerName || 'Tester'}</span>
                                      {fb.testerVerified && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                                          Email Verified
                                        </span>
                                      )}
                                    </span>
                                    <span>Day {fb.dayNumber || 1}</span>
                                  </div>
                                  <p className="text-slate-200">{fb.note}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* --- MODAL: EMAIL VERIFICATION --- */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Email Verification</h3>
                <p className="text-xs text-slate-400">
                  Request a 6-digit email code and confirm it to verify your account.
                </p>
              </div>
              <button
                onClick={() => {
                  setVerificationCodeSent(false);
                  setGeneratedCode('');
                  setEnteredCode('');
                  setShowVerifyModal(false);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <Icon.X />
              </button>
            </div>
            <form onSubmit={handleSaveVerification} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email Address *</label>
                <div className="flex gap-2">
                  <input
                    required
                    type="email"
                    placeholder="you@example.com"
                    value={testerEmail}
                    onChange={(e) => {
                      setTesterEmail(e.target.value);
                      if (verificationCodeSent) {
                        setVerificationCodeSent(false);
                        setGeneratedCode('');
                      }
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={handleSendVerificationCode}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {verificationCodeSent ? 'Resend Code' : 'Send Code'}
                  </button>
                </div>
              </div>
              {verificationCodeSent && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    6-Digit Verification Code *
                  </label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={enteredCode}
                    onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono tracking-widest text-white"
                  />
                  <p className="text-[11px] text-emerald-300">
                    Demo code (connect EmailJS/Firebase Function for real inbox delivery):{' '}
                    <span className="font-mono font-bold">{generatedCode}</span>
                  </p>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setVerificationCodeSent(false);
                    setGeneratedCode('');
                    setEnteredCode('');
                    setShowVerifyModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!verificationCodeSent || enteredCode.length !== 6}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  Verify Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: LIST YOUR APP --- */}
      {showListModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">List Your Android App</h3>
                <p className="text-xs text-slate-400">
                  Costs <span className="text-emerald-400 font-semibold">{LISTING_COST} credits</span>{' '}
                  (you have {credits}). Minimum 12 testers recommended (default 15).
                </p>
              </div>
              <button
                onClick={() => setShowListModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <Icon.X />
              </button>
            </div>

            <form onSubmit={handleListApp} className="space-y-4">
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-300">
                  Gate: <strong className={listingGateUnlocked ? 'text-emerald-400' : 'text-amber-400'}>{qualifiedUniqueAppsTested}/{MIN_UNIQUE_APPS_FOR_LISTING}</strong> qualified apps tested
                </span>
                <span className="text-slate-300">
                  Escrow Stake: <strong className="text-emerald-400">{estimatedListingStake} credits</strong> ({BASE_LISTING_STAKE} base + {PER_TESTER_ESCROW}/slot)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    App Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Sermon Generator Pro"
                    value={form.appName}
                    onChange={(e) => setForm({ ...form, appName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Package ID *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. com.rexcelmark.sermonpro"
                    value={form.packageId}
                    onChange={(e) => setForm({ ...form, packageId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Google Group Link (set to &quot;Anyone can join&quot;)
                </label>
                <input
                  type="url"
                  placeholder="https://groups.google.com/g/your-group"
                  value={form.groupLink}
                  onChange={(e) => setForm({ ...form, groupLink: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Web Opt-In Link
                  </label>
                  <input
                    type="url"
                    placeholder="https://play.google.com/apps/testing/..."
                    value={form.optInLink}
                    onChange={(e) => setForm({ ...form, optInLink: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Play Store Link
                  </label>
                  <input
                    type="url"
                    placeholder="https://play.google.com/store/apps/details?id=..."
                    value={form.storeLink}
                    onChange={(e) => setForm({ ...form, storeLink: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="What does your app do?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Tester Notes / Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="Test account credentials, specific flows to test, or feedback instructions..."
                  value={form.testerNotes}
                  onChange={(e) => setForm({ ...form, testerNotes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="w-36">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Testers Needed
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={50}
                    value={form.testersNeeded}
                    onChange={(e) => setForm({ ...form, testersNeeded: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex gap-2 pt-5">
                  <button
                    type="button"
                    onClick={() => setShowListModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !listingGateUnlocked}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Locking Escrow...' : `Lock ${estimatedListingStake} cr & Publish`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: RULES & FIRESTORE SECURITY --- */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Anti-Spam Rules & Firestore Rules</h3>
                <p className="text-xs text-slate-400">
                  Deploy this snippet to Firebase Console → Firestore → Rules for server-side enforcement.
                </p>
              </div>
              <button
                onClick={() => setShowRulesModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <Icon.X />
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-emerald-300 overflow-x-auto font-mono">
              {FIRESTORE_RULES_SNIPPET}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  if (copyToClipboard(FIRESTORE_RULES_SNIPPET)) {
                    notify('Copied firestore.rules to clipboard!');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                <Icon.Copy /> Copy Rules
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
