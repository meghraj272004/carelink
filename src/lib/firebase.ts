import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  serverTimestamp,
  collection,
  addDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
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

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  if (user.emailVerified) {
    const userPath = `users/${user.uid}`;
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          fullName: user.displayName || 'CareLink Patient',
          role: user.email === 'meghraj272004@gmail.com' ? 'super_admin' : 'patient',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await setDoc(
        doc(db, 'users', user.uid, 'private', 'info'),
        {
          uid: user.uid,
          email: user.email || '',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }
  return user;
}

export async function signOutUser() {
  await firebaseSignOut(auth);
}

export async function saveContactInquiryToCloud(payload: {
  name: string;
  email: string;
  organization?: string;
  message: string;
}): Promise<string> {
  const id = `inq_${Date.now()}`;
  const path = `contactInquiries/${id}`;
  try {
    await setDoc(doc(db, 'contactInquiries', id), {
      id,
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 160),
      organization: (payload.organization || '').trim().slice(0, 160),
      message: payload.message.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncAppointmentToCloud(appointment: {
  id: string;
  hospitalId: string;
  branchId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  slot: string;
  reason: string;
  fee: number;
  paymentStatus: 'paid' | 'pending' | 'pay_at_hospital' | 'refunded';
  tokenNumber: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `appointments/${appointment.id}`;
  try {
    await setDoc(doc(db, 'appointments', appointment.id), {
      id: appointment.id,
      hospitalId: appointment.hospitalId,
      branchId: appointment.branchId,
      patientUid: user.uid,
      patientName: appointment.patientName.slice(0, 120),
      doctorId: appointment.doctorId,
      doctorName: appointment.doctorName.slice(0, 120),
      department: appointment.department.slice(0, 100),
      date: appointment.date,
      slot: appointment.slot,
      reason: appointment.reason.slice(0, 400),
      fee: appointment.fee,
      status: 'confirmed',
      paymentStatus: appointment.paymentStatus,
      tokenNumber: appointment.tokenNumber,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncUserPrefs(activeHospitalId: string, theme: 'light' | 'dark') {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `userPrefs/${user.uid}`;
  try {
    await setDoc(doc(db, 'userPrefs', user.uid), {
      ownerUid: user.uid,
      activeHospitalId,
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { collection, addDoc };
