// ==============================================================================
// File: src/lib/firebase.ts | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Firebase Auth (Gmail, GitHub, Microsoft) + Firestore client with
//              connection validation and structured FirestoreErrorInfo handler.
// ==============================================================================

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  GithubAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { StudioBackupSnapshot, ToolPackage, UserStudioProfile } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Mandatory startup connectivity check
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type AuthProviderKind = 'google' | 'github' | 'microsoft';

export async function signInWithStudioProvider(kind: AuthProviderKind): Promise<User> {
  if (kind === 'google') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    return result.user;
  }
  if (kind === 'github') {
    const provider = new GithubAuthProvider();
    provider.addScope('user:email');
    const result = await signInWithPopup(auth, provider);
    return result.user;
  }
  const msProvider = new OAuthProvider('microsoft.com');
  msProvider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, msProvider);
  return result.user;
}

export async function signOutStudio(): Promise<void> {
  await signOut(auth);
}

const clampStr = (value: unknown, maxLen: number, fallback = ''): string => {
  const str = String(value ?? fallback).trim();
  return str.slice(0, maxLen);
};

export const LEGAL_VERSION = '2026.1-INTL';

export async function fetchUserProfile(uid: string): Promise<UserStudioProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid || uid),
      displayName: String(d.displayName || ''),
      email: String(d.email || ''),
      providerId: String(d.providerId || 'google.com'),
      photoURL: String(d.photoURL || ''),
      legalAccepted: Boolean(d.legalAccepted),
      legalVersion: String(d.legalVersion || LEGAL_VERSION),
      guidesCollapsed: Boolean(d.guidesCollapsed),
      autoCloudBackup: d.autoCloudBackup !== false,
      defaultF0Method: (['rmvpe', 'fcpe', 'harvest', 'crepe', 'pm'].includes(d.defaultF0Method)
        ? d.defaultF0Method
        : 'rmvpe') as UserStudioProfile['defaultF0Method'],
      preferredLanguage: (['th-EN', 'th', 'en'].includes(d.preferredLanguage)
        ? d.preferredLanguage
        : 'th-EN') as UserStudioProfile['preferredLanguage'],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const profileSyncLocks = new Map<string, Promise<unknown>>();

function withProfileLock<T>(uid: string, fn: () => Promise<T>): Promise<T> {
  const prev = profileSyncLocks.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  profileSyncLocks.set(uid, next);
  void next.finally(() => {
    if (profileSyncLocks.get(uid) === next) {
      profileSyncLocks.delete(uid);
    }
  });
  return next;
}

export async function ensureAndSyncUserProfile(
  user: User,
  overrides?: Partial<Omit<UserStudioProfile, 'uid'>>,
): Promise<UserStudioProfile> {
  return withProfileLock(user.uid, async () => {
    const path = `users/${user.uid}`;
    try {
      // Ensure verified Auth ID token is hydrated on the Firestore client before write
      await user.getIdToken();

      const ref = doc(db, 'users', user.uid);
      const providerId = clampStr(user.providerData?.[0]?.providerId || 'google.com', 64);

      return await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);

        if (!snap.exists()) {
          const payload = {
            uid: clampStr(user.uid, 128),
            displayName: clampStr(overrides?.displayName ?? user.displayName ?? 'DELTA Creator', 120),
            email: clampStr(overrides?.email ?? user.email ?? '', 254),
            providerId,
            photoURL: clampStr(overrides?.photoURL ?? user.photoURL ?? '', 1024),
            legalAccepted: Boolean(overrides?.legalAccepted ?? false),
            legalVersion: clampStr(overrides?.legalVersion ?? LEGAL_VERSION, 32),
            guidesCollapsed: Boolean(overrides?.guidesCollapsed ?? false),
            autoCloudBackup: overrides?.autoCloudBackup ?? true,
            defaultF0Method: overrides?.defaultF0Method ?? 'rmvpe',
            preferredLanguage: overrides?.preferredLanguage ?? 'th-EN',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          tx.set(ref, payload);
          return {
            uid: payload.uid,
            displayName: payload.displayName,
            email: payload.email,
            providerId: payload.providerId,
            photoURL: payload.photoURL,
            legalAccepted: payload.legalAccepted,
            legalVersion: payload.legalVersion,
            guidesCollapsed: payload.guidesCollapsed,
            autoCloudBackup: payload.autoCloudBackup,
            defaultF0Method: payload.defaultF0Method,
            preferredLanguage: payload.preferredLanguage,
          };
        }

        const current = snap.data();
        const nextProfile: UserStudioProfile = {
          uid: user.uid,
          displayName: clampStr(overrides?.displayName ?? current.displayName ?? user.displayName ?? 'DELTA Creator', 120),
          email: clampStr(overrides?.email ?? current.email ?? user.email ?? '', 254),
          providerId: clampStr(overrides?.providerId ?? current.providerId ?? providerId, 64),
          photoURL: clampStr(overrides?.photoURL ?? current.photoURL ?? user.photoURL ?? '', 1024),
          legalAccepted: overrides?.legalAccepted ?? Boolean(current.legalAccepted),
          legalVersion: clampStr(overrides?.legalVersion ?? current.legalVersion ?? LEGAL_VERSION, 32),
          guidesCollapsed: overrides?.guidesCollapsed ?? Boolean(current.guidesCollapsed),
          autoCloudBackup: overrides?.autoCloudBackup ?? (current.autoCloudBackup !== false),
          defaultF0Method: (overrides?.defaultF0Method ?? current.defaultF0Method ?? 'rmvpe') as UserStudioProfile['defaultF0Method'],
          preferredLanguage: (overrides?.preferredLanguage ?? current.preferredLanguage ?? 'th-EN') as UserStudioProfile['preferredLanguage'],
        };

        const patch: Record<string, unknown> = {};
        const mutableKeys: (keyof Omit<UserStudioProfile, 'uid'>)[] = [
          'displayName',
          'email',
          'providerId',
          'photoURL',
          'legalAccepted',
          'legalVersion',
          'guidesCollapsed',
          'autoCloudBackup',
          'defaultF0Method',
          'preferredLanguage',
        ];
        for (const key of mutableKeys) {
          if (current[key] !== nextProfile[key]) {
            patch[key] = nextProfile[key];
          }
        }

        // Skip no-op writes to avoid redundant Firestore write quota & rule churn
        if (Object.keys(patch).length > 0) {
          patch.updatedAt = serverTimestamp();
          tx.update(ref, patch);
        }

        return nextProfile;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  });
}

export async function saveToolManifestToCloud(uid: string, tool: ToolPackage): Promise<void> {
  const path = `users/${uid}/toolManifest/${tool.id}`;
  try {
    const ref = doc(db, 'users', uid, 'toolManifest', tool.id);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          ownerId: clampStr(uid, 128),
          toolId: clampStr(tool.id, 64),
          name: clampStr(tool.name, 160),
          category: clampStr(tool.category, 64),
          version: clampStr(tool.version, 32),
          sizeMb: Math.max(0, Math.min(50000, Number(tool.sizeMb) || 0)),
          status: 'completed',
          checksumVerified: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (snap.data()?.status !== 'completed') {
        tx.update(ref, {
          status: 'completed',
          checksumVerified: true,
          version: clampStr(tool.version, 32),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCloudToolIds(uid: string): Promise<string[]> {
  const path = `users/${uid}/toolManifest`;
  try {
    const q = query(collection(db, 'users', uid, 'toolManifest'), where('ownerId', '==', uid));
    const snaps = await getDocs(q);
    return snaps.docs.filter((d) => d.data().status === 'completed').map((d) => String(d.data().toolId || d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudBackup(
  uid: string,
  input: Omit<StudioBackupSnapshot, 'id' | 'ownerId' | 'createdAtLabel'>,
): Promise<StudioBackupSnapshot> {
  const backupId = `bkp_${Date.now()}`;
  const path = `users/${uid}/backups/${backupId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'backups', backupId), {
      ownerId: clampStr(uid, 128),
      label: clampStr(input.label || 'Studio Snapshot', 120),
      notes: clampStr(input.notes || '', 500),
      activeModel: clampStr(input.activeModel || '', 160),
      inferenceSettings: {
        pitch: Math.max(-24, Math.min(24, Number(input.inferenceSettings.pitch) || 0)),
        f0Method: input.inferenceSettings.f0Method,
        indexRate: Math.max(0, Math.min(1, Number(input.inferenceSettings.indexRate) || 0.75)),
        protect: Math.max(0, Math.min(0.5, Number(input.inferenceSettings.protect) || 0.45)),
        rmsMixRate: Math.max(0, Math.min(1, Number(input.inferenceSettings.rmsMixRate) || 0.25)),
        filterRadius: Math.max(0, Math.min(7, Number(input.inferenceSettings.filterRadius) || 1)),
      },
      bridgeSettings: {
        sampleRate: Math.max(16000, Math.min(192000, Number(input.bridgeSettings.sampleRate) || 48000)),
        blockMs: Math.max(20, Math.min(1000, Number(input.bridgeSettings.blockMs) || 130)),
        crossfadeMs: Math.max(10, Math.min(250, Number(input.bridgeSettings.crossfadeMs) || 80)),
        extraMs: Math.max(200, Math.min(5000, Number(input.bridgeSettings.extraMs) || 2000)),
        f0Method: input.bridgeSettings.f0Method,
      },
      openUtauCount: Math.max(0, Math.min(1000, Number(input.openUtauCount) || 0)),
      experimentsCount: Math.max(0, Math.min(1000, Number(input.experimentsCount) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: backupId,
      ownerId: uid,
      ...input,
      createdAtLabel: new Date().toLocaleString('th-TH'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listCloudBackups(uid: string): Promise<StudioBackupSnapshot[]> {
  const path = `users/${uid}/backups`;
  try {
    const q = query(collection(db, 'users', uid, 'backups'), where('ownerId', '==', uid));
    const snaps = await getDocs(q);
    return snaps.docs
      .map((snap) => {
        const d = snap.data();
        const ts = d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date();
        return {
          id: snap.id,
          ownerId: String(d.ownerId || uid),
          label: String(d.label || 'Backup'),
          notes: String(d.notes || ''),
          activeModel: String(d.activeModel || ''),
          inferenceSettings: d.inferenceSettings,
          bridgeSettings: d.bridgeSettings,
          openUtauCount: Number(d.openUtauCount || 0),
          experimentsCount: Number(d.experimentsCount || 0),
          createdAtLabel: ts.toLocaleString('th-TH'),
          sortTime: ts.getTime(),
        };
      })
      .sort((a, b) => b.sortTime - a.sortTime)
      .map(({ sortTime: _s, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCloudBackup(uid: string, backupId: string): Promise<void> {
  const path = `users/${uid}/backups/${backupId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'backups', backupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
