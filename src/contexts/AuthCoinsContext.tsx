import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { soundFx } from '../utils/soundFx';

export interface PlayerWalletProfile {
  uid: string;
  displayName: string;
  coins: number;
  welcomeBonusClaimed: boolean;
  matchesPlayed: number;
  matchesWon: number;
}

export type StakeTier = 0 | 100 | 250;

interface AuthCoinsContextValue {
  authReady: boolean;
  user: FirebaseUser | null;
  profile: PlayerWalletProfile | null;
  walletLoading: boolean;
  authBusy: boolean;
  authError: string | null;
  justClaimedBonus: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  dismissBonusNotice: () => void;
  enterStakedMatch: (stake: number) => Promise<boolean>;
  awardMatchWin: (prize: number) => Promise<void>;
  claimFreeCoinRefill: () => Promise<boolean>;
}

const AuthCoinsContext = createContext<AuthCoinsContextValue | null>(null);

function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? 'Royal Player').trim().slice(0, 64);
  return cleaned.length > 0 ? cleaned : 'Royal Player';
}

export const AuthCoinsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<PlayerWalletProfile | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [justClaimedBonus, setJustClaimedBonus] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setWalletLoading(false);
        setJustClaimedBonus(false);
      }
    });
    return unsubscribe;
  }, []);

  // Ensure first-login 1,000 coin profile exists and subscribe to live wallet updates
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const playerPath = `players/${uid}`;
    const playerRef = doc(db, 'players', uid);
    let cancelled = false;
    let unsubscribeSnapshot: (() => void) | null = null;

    const initAndSubscribe = async () => {
      setWalletLoading(true);
      try {
        const existingSnap = await getDoc(playerRef);
        if (cancelled) return;

        if (!existingSnap.exists()) {
          const initialName = sanitizeDisplayName(user.displayName);
          try {
            await setDoc(playerRef, {
              uid,
              displayName: initialName,
              coins: 1000,
              welcomeBonusClaimed: true,
              matchesPlayed: 0,
              matchesWon: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            if (!cancelled) {
              setJustClaimedBonus(true);
              soundFx.unlock();
              soundFx.playHomeGoal();
            }
          } catch (writeErr) {
            handleFirestoreError(writeErr, OperationType.CREATE, playerPath);
          }
        }

        if (cancelled) return;

        unsubscribeSnapshot = onSnapshot(
          playerRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              setProfile({
                uid: String(data.uid ?? uid),
                displayName: String(data.displayName ?? 'Royal Player'),
                coins: Number(data.coins ?? 0),
                welcomeBonusClaimed: Boolean(data.welcomeBonusClaimed ?? true),
                matchesPlayed: Number(data.matchesPlayed ?? 0),
                matchesWon: Number(data.matchesWon ?? 0),
              });
            }
            setWalletLoading(false);
          },
          (snapErr) => {
            handleFirestoreError(snapErr, OperationType.GET, playerPath);
          }
        );
      } catch (err) {
        if (!cancelled) {
          setWalletLoading(false);
        }
        handleFirestoreError(err, OperationType.GET, playerPath);
      }
    };

    initAndSubscribe();

    return () => {
      cancelled = true;
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
      }
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    soundFx.unlock();
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to complete sign-in.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const dismissBonusNotice = useCallback(() => {
    setJustClaimedBonus(false);
  }, []);

  const enterStakedMatch = useCallback(
    async (stake: number): Promise<boolean> => {
      if (!user || !profile || stake <= 0) return false;
      if (profile.coins < stake) return false;
      const path = `players/${user.uid}`;
      try {
        await updateDoc(doc(db, 'players', user.uid), {
          coins: increment(-stake),
          matchesPlayed: increment(1),
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [profile, user]
  );

  const awardMatchWin = useCallback(
    async (prize: number): Promise<void> => {
      if (!user || prize <= 0) return;
      const path = `players/${user.uid}`;
      try {
        await updateDoc(doc(db, 'players', user.uid), {
          coins: increment(prize),
          matchesWon: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const claimFreeCoinRefill = useCallback(async (): Promise<boolean> => {
    if (!user || !profile || profile.coins >= 500) return false;
    const path = `players/${user.uid}`;
    try {
      await updateDoc(doc(db, 'players', user.uid), {
        coins: increment(500),
        updatedAt: serverTimestamp(),
      });
      soundFx.unlock();
      soundFx.playHomeGoal();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }, [profile, user]);

  return (
    <AuthCoinsContext.Provider
      value={{
        authReady,
        user,
        profile,
        walletLoading,
        authBusy,
        authError,
        justClaimedBonus,
        signInWithGoogle,
        signOutUser,
        dismissBonusNotice,
        enterStakedMatch,
        awardMatchWin,
        claimFreeCoinRefill,
      }}
    >
      {children}
    </AuthCoinsContext.Provider>
  );
};

export function useAuthCoins() {
  const ctx = useContext(AuthCoinsContext);
  if (!ctx) {
    throw new Error('useAuthCoins must be used within AuthCoinsProvider');
  }
  return ctx;
}
