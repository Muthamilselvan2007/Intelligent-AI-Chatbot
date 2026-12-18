import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebaseFirestore';

function ensureDb() {
  if (!db) {
    throw new Error('Firestore is not initialized. Check your Firebase configuration.');
  }
  return db;
}

export async function upsertUserProfile(user, { fullName, isNewUser = false } = {}) {
  const firestore = ensureDb();
  const userRef = doc(firestore, 'users', user.uid);
  const existing = isNewUser ? null : await getDoc(userRef);

  const resolvedName =
    fullName ||
    user.displayName ||
    (existing?.exists() ? existing.data().fullName : null) ||
    user.email?.split('@')[0] ||
    'User';

  const payload = {
    userId: user.uid,
    fullName: resolvedName,
    email: user.email || '',
    lastLogin: serverTimestamp(),
  };

  if (isNewUser || !existing?.exists()) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(userRef, payload, { merge: true });
}

export async function getUserProfile(userId) {
  const firestore = ensureDb();
  const snap = await getDoc(doc(firestore, 'users', userId));
  return snap.exists() ? snap.data() : null;
}

export function subscribeToConversations(userId, onData, onError) {
  const firestore = ensureDb();
  const q = query(
    collection(firestore, 'conversations'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function createConversation(userId, title = 'New Chat') {
  const firestore = ensureDb();
  const convRef = doc(collection(firestore, 'conversations'));
  const cleanTitle = String(title || 'New Chat').trim().slice(0, 120) || 'New Chat';

  await setDoc(convRef, {
    conversationId: convRef.id,
    userId,
    title: cleanTitle,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return convRef.id;
}

export async function renameConversation(conversationId, title) {
  const firestore = ensureDb();
  const cleanTitle = String(title || '').trim().slice(0, 120);
  if (!cleanTitle) {
    throw new Error('Conversation title cannot be empty.');
  }

  await updateDoc(doc(firestore, 'conversations', conversationId), {
    title: cleanTitle,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteConversationAndMessages(userId, conversationId) {
  const firestore = ensureDb();
  const messagesQuery = query(
    collection(firestore, 'messages'),
    where('conversationId', '==', conversationId),
    where('userId', '==', userId)
  );

  const msgSnap = await getDocs(messagesQuery);
  const refsToDelete = [...msgSnap.docs.map((d) => d.ref), doc(firestore, 'conversations', conversationId)];

  // Firestore writeBatch supports up to 500 operations per batch
  const CHUNK_SIZE = 450;
  for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
    const batch = writeBatch(firestore);
    for (const ref of refsToDelete.slice(i, i + CHUNK_SIZE)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export function subscribeToMessages(userId, conversationId, onData, onError) {
  const firestore = ensureDb();
  const q = query(
    collection(firestore, 'messages'),
    where('conversationId', '==', conversationId),
    where('userId', '==', userId),
    orderBy('timestamp', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveUserMessage(userId, conversationId, messageText) {
  const firestore = ensureDb();
  const msgRef = doc(collection(firestore, 'messages'));
  const convRef = doc(firestore, 'conversations', conversationId);

  const batch = writeBatch(firestore);
  batch.set(msgRef, {
    messageId: msgRef.id,
    conversationId,
    userId,
    role: 'user',
    message: messageText,
    timestamp: serverTimestamp(),
  });
  batch.update(convRef, {
    updatedAt: serverTimestamp(),
  });
  await batch.commit();

  return msgRef.id;
}
