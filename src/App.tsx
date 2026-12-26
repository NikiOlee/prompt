import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type QuerySnapshot,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore';
import { LogOut, ShieldAlert } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfilePanel } from './components/ProfilePanel';
import { PromptFormModal } from './components/PromptFormModal';
import { PromptList } from './components/PromptList';
import { TeamPanel } from './components/TeamPanel';
import { auth, db, googleProvider, handleFirestoreError } from './firebase';
import { t } from './i18n';
import {
  APP_VERSION,
  CHIEF_EMAIL,
  LIMITS,
  OperationType,
  type EditorAttachment,
  type Locale,
  type PromptAttachment,
  type PromptCategory,
  type PromptPriority,
  type PromptTask,
  type UserProfile,
  type UserRole,
} from './types';
import { getRoleKey } from './utils';

type TabKey = 'queue' | 'team' | 'profile';

interface ToastState {
  message: string;
  tone: 'ok' | 'error';
}

function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem('ironsky_locale');
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'ru';
}

function WorkspaceApp() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('queue');
  const [prompts, setPrompts] = useState<PromptTask[]>([]);
  const [promptsLoading, setPromptsLoading] = useState(false);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [emailMap, setEmailMap] = useState<Record<string, string>>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptTask | null>(null);
  const [editorAttachments, setEditorAttachments] = useState<EditorAttachment[]>([]);
  const [editorAttachmentsLoading, setEditorAttachmentsLoading] = useState(false);
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, PromptAttachment[]>>({});
  const [loadingAttachmentsId, setLoadingAttachmentsId] = useState<string | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [busyPromptId, setBusyPromptId] = useState<string | null>(null);
  const [busyMemberUid, setBusyMemberUid] = useState<string | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === 'ru' ? 'en' : 'ru';
      try {
        localStorage.setItem('ironsky_locale', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setProfileLoaded(false);
        setPrompts([]);
        setAttachmentsMap({});
        setEditorAttachments([]);
        setMembers([]);
        setEmailMap({});
        setActiveTab('queue');
      }
    });
    return unsubscribe;
  }, []);

  // Real-time listener on current user profile document
  useEffect(() => {
    if (!authReady || !user) return;
    setProfileLoaded(false);
    const ref = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            uid: String(data.uid ?? user.uid),
            displayName: String(data.displayName ?? ''),
            role: (data.role as UserRole) || 'member',
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          });
        } else {
          setProfile(null);
        }
        setProfileLoaded(true);
      },
      (error) => {
        setProfileLoaded(true);
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      },
    );
    return unsubscribe;
  }, [authReady, user]);

  // Keep private email doc synced once profile exists
  useEffect(() => {
    if (!authReady || !user || !profile || !user.email) return;
    const syncPrivate = async () => {
      const privatePath = `user_private/${user.uid}`;
      const privateRef = doc(db, 'user_private', user.uid);
      try {
        const snap = await getDoc(privateRef);
        if (!snap.exists()) {
          await setDoc(privateRef, {
            uid: user.uid,
            email: user.email,
            updatedAt: serverTimestamp(),
          });
        } else if (snap.data().email !== user.email) {
          await updateDoc(privateRef, {
            email: user.email,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        console.error(`Failed syncing ${privatePath}:`, error);
      }
    };
    void syncPrivate();
  }, [authReady, user, profile]);

  const role = profile?.role ?? null;
  const isChief = role === 'chief';
  const isPrompter = role === 'prompter';

  // Ensure non-chief cannot stay on team tab if role is revoked
  useEffect(() => {
    if (profile && !isChief && activeTab === 'team') {
      setActiveTab('queue');
    }
  }, [profile, isChief, activeTab]);

  // Real-time prompts subscription (Chief sees all published + own drafts; Prompter sees own all)
  useEffect(() => {
    if (!authReady || !user || !profile) return;
    if (!isChief && !isPrompter) {
      setPrompts([]);
      setPromptsLoading(false);
      return;
    }

    setPromptsLoading(true);
    const mapDocs = (snapshot: QuerySnapshot<DocumentData>): PromptTask[] =>
      snapshot.docs.map((d) => {
        const data = d.data();
        const rawStatus = data.status;
        const status: PromptTask['status'] =
          rawStatus === 'done'
            ? 'done'
            : rawStatus === 'rejected'
              ? 'rejected'
              : rawStatus === 'draft'
                ? 'draft'
                : 'pending';
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? ''),
          title: String(data.title ?? ''),
          content: String(data.content ?? ''),
          category: (data.category as PromptCategory) || 'other',
          priority: (data.priority as PromptPriority) || 'normal',
          status,
          chiefNote: String(data.chiefNote ?? ''),
          completedAt: (data.completedAt as Timestamp | null) ?? null,
          createdAt: (data.createdAt as Timestamp | null) ?? null,
          updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          attachmentCount:
            typeof data.attachmentCount === 'number' ? data.attachmentCount : 0,
        };
      });

    const sortByLatest = (items: PromptTask[]): PromptTask[] =>
      items.sort((a, b) => {
        const ta = a.updatedAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
        const tb = b.updatedAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0;
        return tb - ta;
      });

    if (!isChief) {
      const ownQuery = query(
        collection(db, 'prompts'),
        where('authorId', '==', user.uid),
        limit(100),
      );
      const unsubscribe = onSnapshot(
        ownQuery,
        (snapshot) => {
          setPrompts(sortByLatest(mapDocs(snapshot)));
          setPromptsLoading(false);
        },
        (error) => {
          setPromptsLoading(false);
          handleFirestoreError(error, OperationType.LIST, 'prompts');
        },
      );
      return unsubscribe;
    }

    let publishedList: PromptTask[] = [];
    let ownList: PromptTask[] = [];
    let publishedReady = false;
    let ownReady = false;

    const flushMerged = () => {
      const merged = new Map<string, PromptTask>();
      publishedList.forEach((p) => merged.set(p.id, p));
      ownList.forEach((p) => merged.set(p.id, p));
      setPrompts(sortByLatest(Array.from(merged.values())));
      if (publishedReady && ownReady) {
        setPromptsLoading(false);
      }
    };

    const unsubPublished = onSnapshot(
      query(
        collection(db, 'prompts'),
        where('status', 'in', ['pending', 'done', 'rejected']),
        limit(100),
      ),
      (snapshot) => {
        publishedList = mapDocs(snapshot);
        publishedReady = true;
        flushMerged();
      },
      (error) => {
        setPromptsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'prompts');
      },
    );

    const unsubOwn = onSnapshot(
      query(collection(db, 'prompts'), where('authorId', '==', user.uid), limit(100)),
      (snapshot) => {
        ownList = mapDocs(snapshot);
        ownReady = true;
        flushMerged();
      },
      (error) => {
        setPromptsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'prompts');
      },
    );

    return () => {
      unsubPublished();
      unsubOwn();
    };
  }, [authReady, user, profile, isChief, isPrompter]);

  // Real-time users subscription (Chief only)
  useEffect(() => {
    if (!authReady || !user || !isChief) {
      setMembers([]);
      setMembersLoading(false);
      return;
    }
    setMembersLoading(true);
    const q = query(collection(db, 'users'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: UserProfile[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid ?? d.id),
            displayName: String(data.displayName ?? ''),
            role: (data.role as UserRole) || 'member',
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        next.sort((a, b) => {
          const order: Record<UserRole, number> = { chief: 0, prompter: 1, member: 2 };
          if (order[a.role] !== order[b.role]) return order[a.role] - order[b.role];
          return a.displayName.localeCompare(b.displayName);
        });
        setMembers(next);
        setMembersLoading(false);
      },
      (error) => {
        setMembersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'users');
      },
    );
    return unsubscribe;
  }, [authReady, user, isChief]);

  // One-time fetch of private emails when Chief views Team tab
  useEffect(() => {
    if (!authReady || !user || !isChief || activeTab !== 'team') return;
    const loadEmails = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'user_private'), limit(100)));
        const map: Record<string, string> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          if (typeof data.email === 'string') {
            map[d.id] = data.email;
          }
        });
        setEmailMap(map);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'user_private');
      }
    };
    void loadEmails();
  }, [authReady, user, isChief, activeTab, members.length]);

  const promptersCount = useMemo(
    () => members.filter((m) => m.role === 'prompter').length,
    [members],
  );

  // Handlers
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(t('authErrorPopup', locale));
      } else {
        setAuthError(t('authErrorGeneric', locale));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const mapPasswordAuthError = (error: unknown): string => {
    const code =
      error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return t('authErrorProviderDisabled', locale);
      case 'auth/email-already-in-use':
        return t('authErrorAlreadyInUse', locale);
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
        return t('authErrorInvalidCreds', locale);
      case 'auth/weak-password':
        return t('authErrorWeakPassword', locale);
      case 'auth/too-many-requests':
        return t('authErrorTooMany', locale);
      default:
        return t('authErrorGeneric', locale);
    }
  };

  const handlePasswordSignIn = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      setAuthError(mapPasswordAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordRegister = async (
    email: string,
    password: string,
    displayName: string,
  ) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const createdUser = cred.user;
      await setDoc(doc(db, 'users', createdUser.uid), {
        uid: createdUser.uid,
        displayName,
        role: 'member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (createdUser.email) {
        await setDoc(doc(db, 'user_private', createdUser.uid), {
          uid: createdUser.uid,
          email: createdUser.email,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      setAuthError(mapPasswordAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCompleteOnboarding = async (displayName: string) => {
    if (!user) return;
    setAuthBusy(true);
    setAuthError(null);
    const assignedRole: UserRole =
      user.emailVerified && user.email === CHIEF_EMAIL ? 'chief' : 'member';
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        displayName,
        role: assignedRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (user.email) {
        await setDoc(doc(db, 'user_private', user.uid), {
          uid: user.uid,
          email: user.email,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      setAuthError(t('errorSaveFailed', locale));
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const fetchPromptAttachments = useCallback(
    async (promptId: string, force = false): Promise<PromptAttachment[]> => {
      if (!force && attachmentsMap[promptId]) {
        return attachmentsMap[promptId];
      }
      setLoadingAttachmentsId(promptId);
      const path = `prompts/${promptId}/attachments`;
      try {
        const snap = await getDocs(
          query(collection(db, 'prompts', promptId, 'attachments'), limit(LIMITS.MAX_ATTACHMENTS)),
        );
        const list: PromptAttachment[] = snap.docs.map((d) => {
          const data = d.data();
          const mimeRaw = data.mimeType;
          const mimeType: PromptAttachment['mimeType'] =
            mimeRaw === 'image/jpeg'
              ? 'image/jpeg'
              : mimeRaw === 'image/png'
                ? 'image/png'
                : 'image/webp';
          return {
            id: d.id,
            promptId: String(data.promptId ?? promptId),
            authorId: String(data.authorId ?? ''),
            name: String(data.name ?? 'image'),
            mimeType,
            width: typeof data.width === 'number' ? data.width : 1,
            height: typeof data.height === 'number' ? data.height : 1,
            sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : 0,
            dataUrl: String(data.dataUrl ?? ''),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
          };
        });
        setAttachmentsMap((prev) => ({ ...prev, [promptId]: list }));
        return list;
      } catch (error) {
        showToast(t('attachFailed', locale), 'error');
        handleFirestoreError(error, OperationType.LIST, path);
        return [];
      } finally {
        setLoadingAttachmentsId((prev) => (prev === promptId ? null : prev));
      }
    },
    [attachmentsMap, locale, showToast],
  );

  const handleOpenEdit = useCallback(
    (prompt: PromptTask) => {
      setEditingPrompt(prompt);
      setModalOpen(true);
      if ((prompt.attachmentCount ?? 0) > 0) {
        if (attachmentsMap[prompt.id]) {
          setEditorAttachments(
            attachmentsMap[prompt.id].map((a) => ({
              id: a.id,
              existingId: a.id,
              name: a.name,
              mimeType: a.mimeType,
              width: a.width,
              height: a.height,
              sizeBytes: a.sizeBytes,
              dataUrl: a.dataUrl,
            })),
          );
          setEditorAttachmentsLoading(false);
        } else {
          setEditorAttachments([]);
          setEditorAttachmentsLoading(true);
          void fetchPromptAttachments(prompt.id, true)
            .then((list) => {
              setEditorAttachments(
                list.map((a) => ({
                  id: a.id,
                  existingId: a.id,
                  name: a.name,
                  mimeType: a.mimeType,
                  width: a.width,
                  height: a.height,
                  sizeBytes: a.sizeBytes,
                  dataUrl: a.dataUrl,
                })),
              );
            })
            .finally(() => {
              setEditorAttachmentsLoading(false);
            });
        }
      } else {
        setEditorAttachments([]);
        setEditorAttachmentsLoading(false);
      }
    },
    [attachmentsMap, fetchPromptAttachments],
  );

  const handleSavePrompt = async (payload: {
    title: string;
    content: string;
    category: PromptCategory;
    priority: PromptPriority;
    status: 'draft' | 'pending';
    attachments: EditorAttachment[];
  }) => {
    if (!user || !profile) return;
    setModalBusy(true);
    try {
      const attachmentCount = payload.attachments.length;
      if (editingPrompt) {
        const promptId = editingPrompt.id;
        const nextStatus =
          editingPrompt.status === 'done' ? 'done' : payload.status;
        const updateFields: Record<string, unknown> = {
          title: payload.title,
          content: payload.content,
          category: payload.category,
          priority: payload.priority,
          attachmentCount,
          authorName:
            editingPrompt.authorId === user.uid
              ? profile.displayName
              : editingPrompt.authorName,
          updatedAt: serverTimestamp(),
        };
        if (editingPrompt.authorId === user.uid && editingPrompt.status !== 'done') {
          updateFields.status = nextStatus;
        }
        await updateDoc(doc(db, 'prompts', promptId), updateFields);

        // Diff attachments: delete removed, create new
        const keptIds = new Set(
          payload.attachments
            .map((a) => a.existingId)
            .filter((id): id is string => Boolean(id)),
        );
        const removed = editorAttachments.filter(
          (a) => a.existingId && !keptIds.has(a.existingId),
        );
        for (const rem of removed) {
          if (rem.existingId) {
            await deleteDoc(doc(db, 'prompts', promptId, 'attachments', rem.existingId));
          }
        }
        const added = payload.attachments.filter((a) => !a.existingId);
        for (const img of added) {
          await addDoc(collection(db, 'prompts', promptId, 'attachments'), {
            promptId,
            authorId: user.uid,
            name: img.name,
            mimeType: img.mimeType,
            width: img.width,
            height: img.height,
            sizeBytes: img.sizeBytes,
            dataUrl: img.dataUrl,
            createdAt: serverTimestamp(),
          });
        }

        if (removed.length > 0 || added.length > 0) {
          if (attachmentCount === 0) {
            setAttachmentsMap((prev) => ({ ...prev, [promptId]: [] }));
          } else {
            setAttachmentsMap((prev) => {
              const next = { ...prev };
              delete next[promptId];
              return next;
            });
          }
        }

        if (editingPrompt.status === 'draft' && nextStatus === 'pending') {
          showToast(t('toastDraftPublished', locale));
        } else if (nextStatus === 'draft') {
          showToast(t('toastDraftSaved', locale));
        } else {
          showToast(t('toastPromptUpdated', locale));
        }
      } else {
        const createdRef = await addDoc(collection(db, 'prompts'), {
          authorId: user.uid,
          authorName: profile.displayName,
          title: payload.title,
          content: payload.content,
          category: payload.category,
          priority: payload.priority,
          status: payload.status,
          chiefNote: '',
          attachmentCount,
          completedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        for (const img of payload.attachments) {
          await addDoc(collection(db, 'prompts', createdRef.id, 'attachments'), {
            promptId: createdRef.id,
            authorId: user.uid,
            name: img.name,
            mimeType: img.mimeType,
            width: img.width,
            height: img.height,
            sizeBytes: img.sizeBytes,
            dataUrl: img.dataUrl,
            createdAt: serverTimestamp(),
          });
        }
        showToast(
          payload.status === 'draft'
            ? t('toastDraftSaved', locale)
            : t('toastPromptCreated', locale),
        );
      }
      setModalOpen(false);
      setEditingPrompt(null);
      setEditorAttachments([]);
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(
        error,
        editingPrompt ? OperationType.UPDATE : OperationType.CREATE,
        editingPrompt ? `prompts/${editingPrompt.id}` : 'prompts',
      );
    } finally {
      setModalBusy(false);
    }
  };

  const handlePublishDraft = async (prompt: PromptTask) => {
    setBusyPromptId(prompt.id);
    try {
      await updateDoc(doc(db, 'prompts', prompt.id), {
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
      showToast(t('toastDraftPublished', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `prompts/${prompt.id}`);
    } finally {
      setBusyPromptId(null);
    }
  };

  const handleMoveToDraft = async (prompt: PromptTask) => {
    setBusyPromptId(prompt.id);
    try {
      await updateDoc(doc(db, 'prompts', prompt.id), {
        status: 'draft',
        updatedAt: serverTimestamp(),
      });
      showToast(t('toastDraftMoved', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `prompts/${prompt.id}`);
    } finally {
      setBusyPromptId(null);
    }
  };

  const handleTogglePromptStatus = async (prompt: PromptTask) => {
    if (!isChief) return;
    setBusyPromptId(prompt.id);
    const nextStatus = prompt.status === 'pending' ? 'done' : 'pending';
    const nextDone = nextStatus === 'done';
    try {
      await updateDoc(doc(db, 'prompts', prompt.id), {
        status: nextStatus,
        completedAt: nextDone ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      });
      showToast(nextDone ? t('toastPromptDone', locale) : t('toastPromptReopened', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `prompts/${prompt.id}`);
    } finally {
      setBusyPromptId(null);
    }
  };

  const handleRejectPrompt = async (prompt: PromptTask, reason: string) => {
    if (!isChief) return;
    setBusyPromptId(prompt.id);
    try {
      await updateDoc(doc(db, 'prompts', prompt.id), {
        status: 'rejected',
        chiefNote: reason,
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(t('toastPromptRejected', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `prompts/${prompt.id}`);
    } finally {
      setBusyPromptId(null);
    }
  };

  const handleSaveChiefNote = async (prompt: PromptTask, note: string) => {
    if (!isChief) return;
    setBusyPromptId(prompt.id);
    try {
      await updateDoc(doc(db, 'prompts', prompt.id), {
        chiefNote: note,
        updatedAt: serverTimestamp(),
      });
      showToast(t('toastNoteSaved', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `prompts/${prompt.id}`);
    } finally {
      setBusyPromptId(null);
    }
  };

  const handleDeletePrompt = async (prompt: PromptTask) => {
    setBusyPromptId(prompt.id);
    try {
      // Delete subcollection attachments while parent still exists (required by security rules)
      if ((prompt.attachmentCount ?? 0) > 0) {
        const snap = await getDocs(
          query(collection(db, 'prompts', prompt.id, 'attachments'), limit(LIMITS.MAX_ATTACHMENTS)),
        );
        for (const docSnap of snap.docs) {
          await deleteDoc(doc(db, 'prompts', prompt.id, 'attachments', docSnap.id));
        }
      }
      await deleteDoc(doc(db, 'prompts', prompt.id));
      setAttachmentsMap((prev) => {
        if (!prev[prompt.id]) return prev;
        const next = { ...prev };
        delete next[prompt.id];
        return next;
      });
      showToast(t('toastPromptDeleted', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.DELETE, `prompts/${prompt.id}`);
    } finally {
      setBusyPromptId(null);
    }
  };

  const handleChangeRole = async (
    member: UserProfile,
    nextRole: Exclude<UserRole, 'chief'>,
  ) => {
    if (!isChief || member.role === 'chief') return;
    setBusyMemberUid(member.uid);
    try {
      await updateDoc(doc(db, 'users', member.uid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
      showToast(
        nextRole === 'prompter' ? t('toastRolePrompter', locale) : t('toastRoleMember', locale),
      );
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `users/${member.uid}`);
    } finally {
      setBusyMemberUid(null);
    }
  };

  const handleUpdateProfileName = async (displayName: string) => {
    if (!user) return;
    setProfileBusy(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName,
        updatedAt: serverTimestamp(),
      });
      showToast(t('profileSaved', locale));
    } catch (error) {
      showToast(t('errorSaveFailed', locale), 'error');
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setProfileBusy(false);
    }
  };

  // Boot / Loading gate
  if (!authReady || (user && !profileLoaded)) {
    return (
      <div className="min-h-screen bg-[#181A1D] text-[#9AA3AE] flex items-center justify-center p-6 text-sm font-medium">
        {t('authLoading', locale)}
      </div>
    );
  }

  // Sign-In or Onboarding
  if (!user || !profile) {
    return (
      <>
        <AuthScreen
          locale={locale}
          onToggleLocale={toggleLocale}
          mode={!user ? 'signin' : 'onboarding'}
          defaultName={user?.displayName?.slice(0, 40) ?? ''}
          busy={authBusy}
          error={authError}
          onClearError={() => setAuthError(null)}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onPasswordSignIn={(email, password) => void handlePasswordSignIn(email, password)}
          onPasswordRegister={(email, password, name) =>
            void handlePasswordRegister(email, password, name)
          }
          onCompleteOnboarding={(name) => void handleCompleteOnboarding(name)}
          onSignOut={() => void handleSignOut()}
        />
        <div
          aria-label="Project version"
          className="fixed bottom-3 right-3 px-2 py-1 bg-[#24282E] border border-[#343942] rounded-[2px] text-[11px] font-mono tabular-nums text-[#9AA3AE] select-none pointer-events-none"
        >
          {APP_VERSION}
        </div>
      </>
    );
  }

  const navItems: { key: TabKey; label: string }[] = [
    { key: 'queue', label: t('navQueue', locale) },
    ...(isChief ? [{ key: 'team' as TabKey, label: t('navTeam', locale) }] : []),
    { key: 'profile', label: t('navProfile', locale) },
  ];

  return (
    <div className="min-h-screen bg-[#181A1D] text-[#ECEFF4] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#343942] bg-[#1E2126] px-4 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t('appName', locale)}
        </button>

        <nav className="flex items-center gap-5 lg:gap-7 overflow-x-auto" aria-label="Primary">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#E08E26]' : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E08E26]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={t('langLabel', locale)}
            className="h-8 px-2.5 text-xs font-mono font-semibold text-[#D8DEE9] bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {t('langToggle', locale)}
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={authBusy}
            aria-label={t('actionSignOut', locale)}
            className="h-8 px-3 bg-[#24282E] border border-[#343942] hover:border-[#525A66] text-[#D8DEE9] text-xs font-medium rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('actionSignOut', locale)}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 lg:px-8 py-8 pb-16">
        {/* Quiet Account Line */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3AE] mb-6">
          <span className="font-semibold text-[#ECEFF4]">{profile.displayName}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              isChief
                ? 'text-[#E08E26] font-semibold'
                : isPrompter
                  ? 'text-[#3DA86D] font-semibold'
                  : 'text-[#9AA3AE]'
            }
          >
            {t(getRoleKey(profile.role), locale)}
          </span>
        </div>

        {activeTab === 'queue' &&
          (isChief || isPrompter ? (
            <PromptList
              locale={locale}
              profile={profile}
              prompts={prompts}
              promptersCount={promptersCount}
              loading={promptsLoading}
              busyId={busyPromptId}
              attachmentsMap={attachmentsMap}
              loadingAttachmentsId={loadingAttachmentsId}
              onLoadAttachments={async (promptId) => {
                await fetchPromptAttachments(promptId);
              }}
              onOpenNew={() => {
                setEditingPrompt(null);
                setEditorAttachments([]);
                setEditorAttachmentsLoading(false);
                setModalOpen(true);
              }}
              onEdit={handleOpenEdit}
              onToggleStatus={handleTogglePromptStatus}
              onRejectPrompt={handleRejectPrompt}
              onPublishDraft={handlePublishDraft}
              onMoveToDraft={handleMoveToDraft}
              onSaveChiefNote={handleSaveChiefNote}
              onDelete={handleDeletePrompt}
            />
          ) : (
            <section className="max-w-xl bg-[#24282E] border border-[#343942] rounded-[4px] p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-[#E08E26]">
                <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h1 className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4]">
                  {t('memberWaitTitle', locale)}
                </h1>
              </div>
              <p className="text-sm text-[#9AA3AE] leading-relaxed">
                {t('memberWaitDesc', locale)}
              </p>
              <div className="pt-4 border-t border-[#343942] grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[#7D8794] mb-1">{t('memberCurrentName', locale)}</div>
                  <div className="text-sm font-semibold text-[#ECEFF4]">{profile.displayName}</div>
                </div>
                <div>
                  <div className="text-[#7D8794] mb-1">{t('memberCurrentRole', locale)}</div>
                  <div className="text-sm font-semibold text-[#D8DEE9]">
                    {t(getRoleKey(profile.role), locale)}
                  </div>
                </div>
              </div>
            </section>
          ))}

        {activeTab === 'team' && isChief && (
          <TeamPanel
            locale={locale}
            currentUid={user.uid}
            members={members}
            emailMap={emailMap}
            loading={membersLoading}
            busyUid={busyMemberUid}
            onChangeRole={handleChangeRole}
          />
        )}

        {activeTab === 'profile' && (
          <ProfilePanel
            locale={locale}
            profile={profile}
            email={user.email ?? ''}
            busy={profileBusy}
            onUpdateName={handleUpdateProfileName}
          />
        )}
      </main>

      {/* Prompt Create / Edit Modal */}
      <PromptFormModal
        locale={locale}
        isOpen={modalOpen}
        currentUid={user.uid}
        editingPrompt={editingPrompt}
        initialAttachments={editorAttachments}
        attachmentsLoading={editorAttachmentsLoading}
        busy={modalBusy}
        onClose={() => {
          setModalOpen(false);
          setEditingPrompt(null);
          setEditorAttachments([]);
          setEditorAttachmentsLoading(false);
        }}
        onSave={handleSavePrompt}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-12 right-3 z-50 px-3.5 py-2 border rounded-[2px] text-xs font-medium ${
            toast.tone === 'error'
              ? 'bg-[#2C1E1F] border-[#D9534F] text-[#F2B5B3]'
              : 'bg-[#24282E] border-[#E08E26] text-[#ECEFF4]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Project Version Badge (Bottom-Right Corner) */}
      <div
        aria-label="Project version"
        className="fixed bottom-3 right-3 z-40 px-2 py-1 bg-[#24282E] border border-[#343942] rounded-[2px] text-[11px] font-mono tabular-nums text-[#9AA3AE] select-none pointer-events-none"
      >
        {APP_VERSION}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary locale={getInitialLocale()}>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
