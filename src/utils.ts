import type { Timestamp } from 'firebase/firestore';
import type { DictKey } from './i18n';
import { LIMITS, type Locale, type PromptCategory, type PromptPriority, type UserRole } from './types';

export function formatDateTime(ts: Timestamp | null | undefined, locale: Locale): string {
  if (!ts) return '—';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}

export function formatDateShort(ts: Timestamp | null | undefined, locale: Locale): string {
  if (!ts) return '—';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

export function getCategoryKey(category: PromptCategory): DictKey {
  switch (category) {
    case 'gameplay':
      return 'catGameplay';
    case 'ui':
      return 'catUi';
    case 'audio':
      return 'catAudio';
    case 'balance':
      return 'catBalance';
    case 'l10n':
      return 'catL10n';
    default:
      return 'catOther';
  }
}

export function getPriorityKey(priority: PromptPriority): DictKey {
  switch (priority) {
    case 'low':
      return 'prioLow';
    case 'urgent':
      return 'prioUrgent';
    default:
      return 'prioNormal';
  }
}

export function getRoleKey(role: UserRole): DictKey {
  switch (role) {
    case 'chief':
      return 'roleChief';
    case 'prompter':
      return 'rolePrompter';
    default:
      return 'roleMember';
  }
}

export function downloadMarkdownFile(title: string, content: string): void {
  const cleanTitle = title.trim() || 'prompt';
  const safeBase = cleanTitle
    .toLowerCase()
    .replace(/[^a-z0-9а-яё_-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'prompt';
  const fileText = title.trim() ? `# ${title.trim()}\n\n${content}` : content;
  const blob = new Blob([fileText], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBase}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const SYNTHETIC_DOMAIN = 'ironsky.local';
const PLAIN_LOGIN_RE = /^[a-zA-Z0-9_-]{3,32}$/;
const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeLoginToEmail(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.includes('@')) {
    return BASIC_EMAIL_RE.test(trimmed) ? trimmed : null;
  }
  if (PLAIN_LOGIN_RE.test(trimmed)) {
    return `${trimmed}@${SYNTHETIC_DOMAIN}`;
  }
  return null;
}

export function formatAccountIdentifier(email: string): string {
  if (!email) return '';
  const suffix = `@${SYNTHETIC_DOMAIN}`;
  if (email.toLowerCase().endsWith(suffix)) {
    return `@${email.slice(0, -suffix.length)}`;
  }
  return email;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const safeName = filename.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 120) || 'image';
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export type ImageCompressErrorCode = 'invalid_type' | 'too_large' | 'failed';

export class ImageCompressError extends Error {
  code: ImageCompressErrorCode;
  constructor(code: ImageCompressErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface CompressedImageResult {
  name: string;
  mimeType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  sizeBytes: number;
  dataUrl: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ImageCompressError('failed'));
    img.src = src;
  });
}

export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  const lowerType = (file.type || '').toLowerCase();
  const isAllowedByExt = /\.(png|jpe?g|webp|gif)$/i.test(file.name);
  if (!ALLOWED_IMAGE_TYPES.has(lowerType) && !(lowerType === '' && isAllowedByExt)) {
    throw new ImageCompressError('invalid_type');
  }
  if (file.size > LIMITS.MAX_RAW_IMAGE_BYTES) {
    throw new ImageCompressError('too_large');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const natW = Math.max(1, img.naturalWidth || img.width);
    const natH = Math.max(1, img.naturalHeight || img.height);

    const maxSides = [1280, 960, 720, 560];
    const qualities = [0.8, 0.65, 0.5];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new ImageCompressError('failed');

    const rawBaseName = (file.name || 'screenshot.png').replace(/[\\/:*?"<>|]+/g, '_');
    const safeBase = rawBaseName.replace(/\.[^.]+$/, '') || 'screenshot';

    for (const maxSide of maxSides) {
      const scale = Math.min(1, maxSide / Math.max(natW, natH));
      const width = Math.max(1, Math.min(4096, Math.round(natW * scale)));
      const height = Math.max(1, Math.min(4096, Math.round(natH * scale)));
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of qualities) {
        let dataUrl = canvas.toDataURL('image/webp', quality);
        let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
        let ext = 'webp';

        if (!dataUrl.startsWith('data:image/webp;base64,')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          mimeType = 'image/jpeg';
          ext = 'jpg';
        }

        if (dataUrl.length <= LIMITS.MAX_ATTACHMENT_BYTES) {
          const finalName = `${safeBase.slice(0, 110)}.${ext}`;
          return {
            name: finalName,
            mimeType,
            width,
            height,
            sizeBytes: dataUrl.length,
            dataUrl,
          };
        }
      }
    }

    throw new ImageCompressError('too_large');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
