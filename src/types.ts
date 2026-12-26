import type { Timestamp } from 'firebase/firestore';

export type Locale = 'ru' | 'en';

export type UserRole = 'member' | 'prompter' | 'chief';

export type PromptCategory =
  | 'gameplay'
  | 'ui'
  | 'audio'
  | 'balance'
  | 'l10n'
  | 'other';

export type PromptPriority = 'low' | 'normal' | 'urgent';

export type PromptStatus = 'draft' | 'pending' | 'done' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserPrivate {
  uid: string;
  email: string;
  updatedAt: Timestamp | null;
}

export interface PromptTask {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  category: PromptCategory;
  priority: PromptPriority;
  status: PromptStatus;
  chiefNote: string;
  completedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  attachmentCount?: number;
}

export interface PromptAttachment {
  id: string;
  promptId: string;
  authorId: string;
  name: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  sizeBytes: number;
  dataUrl: string;
  createdAt: Timestamp | null;
}

export interface EditorAttachment {
  id: string;
  existingId?: string;
  name: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  sizeBytes: number;
  dataUrl: string;
}

export const APP_VERSION = 'v0.7.1';
export const CHIEF_EMAIL = 'nikitakorch08@gmail.com';
export const SYNTHETIC_EMAIL_DOMAIN = 'ironsky.local';

export const LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 40,
  LOGIN_MIN: 3,
  LOGIN_MAX: 32,
  PASSWORD_MIN: 6,
  TITLE_MIN: 2,
  TITLE_DRAFT_MIN: 1,
  TITLE_MAX: 200,
  CONTENT_MIN: 5,
  CONTENT_MAX: 50000,
  CHIEF_NOTE_MAX: 2000,
  MAX_ATTACHMENTS: 5,
  MAX_ATTACHMENT_BYTES: 600000,
  MAX_RAW_IMAGE_BYTES: 15 * 1024 * 1024,
} as const;

export const CATEGORIES: readonly PromptCategory[] = [
  'gameplay',
  'ui',
  'audio',
  'balance',
  'l10n',
  'other',
] as const;

export const PRIORITIES: readonly PromptPriority[] = [
  'low',
  'normal',
  'urgent',
] as const;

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
