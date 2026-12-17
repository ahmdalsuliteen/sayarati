// طبقة البيانات: Firebase Auth + Firestore
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signOut, updateProfile
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, setDoc, onSnapshot, collection, addDoc, updateDoc, deleteDoc, query, orderBy, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
let db;
try {
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
} catch (e) {
  db = initializeFirestore(app, {});
}

export const onAuth = cb => onAuthStateChanged(auth, cb);
export const login = (email, pass) => signInWithEmailAndPassword(auth, email, pass);
export async function register(name, email, pass) {
  const cred = await createUserWithEmailAndPassword(auth, email, pass);
  if (name) await updateProfile(cred.user, { displayName: name });
  return cred;
}
export const resetPassword = email => sendPasswordResetEmail(auth, email);
export const logout = () => signOut(auth);

const userDoc = uid => doc(db, 'users', uid);
const invCol = uid => collection(db, 'users', uid, 'invoices');

export function watchProfile(uid, cb, onErr) {
  return onSnapshot(userDoc(uid), s => cb(s.exists() ? s.data() : null), onErr);
}
export const saveProfile = (uid, data) => setDoc(userDoc(uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });

export function watchInvoices(uid, cb, onErr) {
  return onSnapshot(query(invCol(uid), orderBy('date', 'desc')), s => {
    cb(s.docs.map(d => ({ id: d.id, ...d.data() })));
  }, onErr);
}
export const addInvoice = (uid, data) => addDoc(invCol(uid), { ...data, createdAt: serverTimestamp() });
export const updateInvoice = (uid, id, data) => updateDoc(doc(db, 'users', uid, 'invoices', id), { ...data, updatedAt: serverTimestamp() });
export const deleteInvoice = (uid, id) => deleteDoc(doc(db, 'users', uid, 'invoices', id));
