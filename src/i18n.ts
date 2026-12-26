import type { Locale } from './types';

export const DICTIONARY = {
  appName: { ru: 'Iron&Sky Prompt Desk', en: 'Iron&Sky Prompt Desk' },
  appSubtitle: {
    ru: 'Очередь промптов и управление ролями команды',
    en: 'Prompt queue and team role management',
  },
  navQueue: { ru: 'Очередь', en: 'Queue' },
  navTeam: { ru: 'Команда', en: 'Team' },
  navProfile: { ru: 'Профиль', en: 'Profile' },
  actionSignIn: { ru: 'Войти через Google', en: 'Sign in with Google' },
  actionSignOut: { ru: 'Выйти', en: 'Sign out' },
  actionNewPrompt: { ru: 'Новый промпт', en: 'New prompt' },
  actionSubmit: { ru: 'Отправить', en: 'Submit' },
  actionSave: { ru: 'Сохранить', en: 'Save' },
  actionCancel: { ru: 'Отмена', en: 'Cancel' },
  actionEdit: { ru: 'Изменить', en: 'Edit' },
  actionDelete: { ru: 'Удалить', en: 'Delete' },
  actionConfirmDelete: { ru: 'Подтвердить удаление', en: 'Confirm delete' },
  actionMarkDone: { ru: 'Отметить выполненным', en: 'Mark as done' },
  actionReject: { ru: 'Отклонить', en: 'Reject' },
  actionConfirmReject: { ru: 'Подтвердить отклонение', en: 'Confirm rejection' },
  actionReopen: { ru: 'Вернуть в очередь', en: 'Reopen task' },
  actionPromote: { ru: 'Назначить промптером', en: 'Assign as prompter' },
  actionDemote: { ru: 'Снять роль', en: 'Revoke role' },
  actionSaveNote: { ru: 'Сохранить заметку', en: 'Save note' },
  actionAddNote: { ru: 'Заметка', en: 'Note' },
  actionRetry: { ru: 'Повторить', en: 'Retry' },
  actionClearFilters: { ru: 'Сбросить фильтры', en: 'Clear filters' },
  actionCopyPrompt: { ru: 'Копировать', en: 'Copy' },
  actionCopyPromptTitle: { ru: 'Скопировать промпт', en: 'Copy prompt' },
  langToggle: { ru: 'EN', en: 'RU' },
  langLabel: { ru: 'Сменить язык на английский', en: 'Switch language to Russian' },

  authTitle: { ru: 'Вход в рабочее пространство', en: 'Workspace sign-in' },
  authLead: {
    ru: 'Создайте профиль в один клик через Google, выберите имя для отображения в команде и работайте с очередью промптов.',
    en: 'Create a profile in one click with Google, choose your team display name, and collaborate on the prompt queue.',
  },
  authPointChief: {
    ru: 'Главный видит все входящие промпты, назначает промптеров и отмечает выполненные задачи галочкой.',
    en: 'The Chief reviews all incoming prompts, assigns prompters, and checks off completed items.',
  },
  authPointPrompter: {
    ru: 'Назначенные промптеры отправляют задачи в очередь и отслеживают статус выполнения в реальном времени.',
    en: 'Assigned prompters submit tasks to the queue and track completion status in real time.',
  },
  authErrorPopup: {
    ru: 'Окно входа было закрыто до завершения авторизации.',
    en: 'The sign-in window was closed before authentication finished.',
  },
  authErrorGeneric: {
    ru: 'Не удалось выполнить вход. Попробуйте ещё раз.',
    en: 'Sign-in failed. Please try again.',
  },
  authLoading: { ru: 'Проверка сессии...', en: 'Checking session...' },
  authSigningIn: { ru: 'Вход...', en: 'Signing in...' },
  authRegistering: { ru: 'Создание...', en: 'Creating...' },
  authTabPassword: { ru: 'Логин и пароль', en: 'Login & password' },
  authTabGoogle: { ru: 'Google', en: 'Google' },
  authSubLogin: { ru: 'Вход', en: 'Sign in' },
  authSubRegister: { ru: 'Регистрация', en: 'Register' },
  authFieldLogin: { ru: 'Логин (или почта)', en: 'Username (or email)' },
  authFieldLoginPlaceholder: { ru: 'Например: alex_iron', en: 'e.g. alex_iron' },
  authFieldLoginHint: {
    ru: 'Можно просто логин (a–z, 0–9, _, -), почта не обязательна.',
    en: 'Plain username (a–z, 0–9, _, -) works — email is optional.',
  },
  authFieldPassword: { ru: 'Пароль', en: 'Password' },
  authFieldPasswordPlaceholder: { ru: 'Минимум 6 символов', en: 'At least 6 characters' },
  authShowPassword: { ru: 'Показать пароль', en: 'Show password' },
  authHidePassword: { ru: 'Скрыть пароль', en: 'Hide password' },
  authActionLogin: { ru: 'Войти', en: 'Sign in' },
  authActionRegister: { ru: 'Создать аккаунт', en: 'Create account' },
  authGoogleNote: {
    ru: 'Для Главного рекомендуется вход через Google.',
    en: 'Google Sign-In is recommended for the Chief account.',
  },
  authValidationLogin: {
    ru: 'Логин должен быть 3–32 символа (латиница, цифры, _, -) или корректная почта.',
    en: 'Username must be 3–32 chars (letters, digits, _, -) or a valid email.',
  },
  authValidationPassword: {
    ru: 'Пароль должен содержать минимум 6 символов.',
    en: 'Password must be at least 6 characters long.',
  },
  authErrorInvalidCreds: {
    ru: 'Неверный логин или пароль.',
    en: 'Invalid username or password.',
  },
  authErrorAlreadyInUse: {
    ru: 'Такой логин уже занят. Попробуйте войти или выберите другой.',
    en: 'That username is already taken. Sign in or pick another one.',
  },
  authErrorWeakPassword: {
    ru: 'Слишком слабый пароль — введите минимум 6 символов.',
    en: 'Password is too weak — enter at least 6 characters.',
  },
  authErrorTooMany: {
    ru: 'Слишком много попыток. Подождите немного и попробуйте снова.',
    en: 'Too many attempts. Wait a moment and try again.',
  },
  authErrorProviderDisabled: {
    ru: 'Вход по логину и паролю ещё не включён в Firebase Console (Authentication → Sign-in method → Email/Password → Enable).',
    en: 'Login/password auth is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password → Enable).',
  },

  onboardingTitle: { ru: 'Выберите имя в команде', en: 'Choose your display name' },
  onboardingDesc: {
    ru: 'Это имя будет отображаться рядом с вашими промптами и в списке участников.',
    en: 'This name appears next to your prompts and in the team roster.',
  },
  fieldDisplayName: { ru: 'Имя (позывной)', en: 'Display name' },
  fieldDisplayNamePlaceholder: { ru: 'Например: NikiOlee', en: 'e.g. NikiOlee' },
  fieldDisplayNameHint: { ru: 'От 2 до 40 символов', en: '2 to 40 characters' },
  validationDisplayName: {
    ru: 'Введите имя длиной от 2 до 40 символов.',
    en: 'Enter a name between 2 and 40 characters.',
  },
  actionCompleteSetup: { ru: 'Продолжить', en: 'Continue' },

  roleChief: { ru: 'Главный', en: 'Chief' },
  rolePrompter: { ru: 'Промптер', en: 'Prompter' },
  roleMember: { ru: 'Участник', en: 'Member' },

  statusDraft: { ru: 'Черновик', en: 'Draft' },
  statusPending: { ru: 'В очереди', en: 'Pending' },
  statusDone: { ru: 'Выполнено', en: 'Done' },
  statusRejected: { ru: 'Отклонено', en: 'Rejected' },

  filterAll: { ru: 'Все', en: 'All' },
  filterDrafts: { ru: 'Черновики', en: 'Drafts' },
  filterPending: { ru: 'В очереди', en: 'Pending' },
  filterDone: { ru: 'Выполнено', en: 'Done' },
  filterRejected: { ru: 'Отклонено', en: 'Rejected' },
  statDrafts: { ru: 'Черновики', en: 'Drafts' },
  statRejected: { ru: 'Отклонено', en: 'Rejected' },
  searchPlaceholder: { ru: 'Поиск по заголовку или тексту...', en: 'Search title or prompt text...' },
  filterAuthorAll: { ru: 'Все авторы', en: 'All authors' },

  statTotal: { ru: 'Всего промптов', en: 'Total prompts' },
  statPending: { ru: 'В очереди', en: 'Pending' },
  statDone: { ru: 'Выполнено', en: 'Completed' },
  statPrompters: { ru: 'Промптеров', en: 'Prompters' },

  queueHeadingChief: { ru: 'Очередь промптов', en: 'Prompt queue' },
  queueHeadingPrompter: { ru: 'Мои промпты', en: 'My prompts' },
  queueSubChief: {
    ru: 'Отмечайте галочкой выполненные задачи и оставляйте короткие заметки авторам.',
    en: 'Check off completed tasks and leave short notes for authors.',
  },
  queueSubPrompter: {
    ru: 'Отправляйте промпты Главному и следите за отметкой выполнения.',
    en: 'Submit prompts to the Chief and track their completion status.',
  },

  emptyQueueTitle: { ru: 'Очередь пуста', en: 'Queue is empty' },
  emptyQueueDescChief: {
    ru: 'Назначьте промптеров во вкладке «Команда» или добавьте первый промпт самостоятельно.',
    en: 'Assign prompters in the Team tab or add your first prompt directly.',
  },
  emptyQueueDescPrompter: {
    ru: 'Отправьте первый промпт Главному, чтобы он появился здесь.',
    en: 'Submit your first prompt to the Chief to see it listed here.',
  },
  emptyFilterTitle: { ru: 'Ничего не найдено', en: 'No matching prompts' },
  emptyFilterDesc: {
    ru: 'Измените поисковый запрос или сбросьте активные фильтры.',
    en: 'Adjust your search query or clear active filters.',
  },

  memberWaitTitle: { ru: 'Ожидается назначение роли', en: 'Awaiting role assignment' },
  memberWaitDesc: {
    ru: 'Ваш аккаунт создан. Чтобы отправлять промпты, попросите Главного назначить вам роль «Промптер» во вкладке «Команда».',
    en: 'Your account is active. To submit prompts, ask the Chief to assign you the Prompter role in the Team tab.',
  },
  memberCurrentName: { ru: 'Текущее имя', en: 'Current name' },
  memberCurrentRole: { ru: 'Текущая роль', en: 'Current role' },

  formCreateTitle: { ru: 'Новый промпт', en: 'New prompt' },
  formEditTitle: { ru: 'Редактирование промпта', en: 'Edit prompt' },
  fieldTitle: { ru: 'Заголовок', en: 'Title' },
  fieldTitlePlaceholder: {
    ru: 'Короткая суть задачи',
    en: 'Brief summary of the task',
  },
  fieldContent: { ru: 'Текст промпта', en: 'Prompt text' },
  fieldContentPlaceholder: {
    ru: 'Опишите задачу подробно: что нужно сделать, какой результат ожидается...',
    en: 'Describe the request clearly: what needs to be done and expected outcome...',
  },
  fieldCategory: { ru: 'Раздел', en: 'Category' },
  fieldPriority: { ru: 'Приоритет', en: 'Priority' },
  fieldChiefNote: { ru: 'Заметка Главного', en: 'Chief note' },
  fieldChiefNotePlaceholder: {
    ru: 'Например: готово в версии v0.1.1 или нужно уточнение...',
    en: 'e.g. shipped in v0.1.1 or needs clarification...',
  },
  validationTitle: {
    ru: 'Заголовок должен быть от 2 до 200 символов.',
    en: 'Title must be between 2 and 200 characters.',
  },
  validationDraftTitle: {
    ru: 'Укажите хотя бы название для сохранения черновика.',
    en: 'Enter at least a title to save a draft.',
  },
  validationContent: {
    ru: 'Текст промпта должен быть от 5 до 50 000 символов.',
    en: 'Prompt text must be between 5 and 50,000 characters.',
  },
  validationNote: {
    ru: 'Заметка не должна превышать 2000 символов.',
    en: 'Note cannot exceed 2,000 characters.',
  },

  catGameplay: { ru: 'Геймплей', en: 'Gameplay' },
  catUi: { ru: 'UI / UX', en: 'UI / UX' },
  catAudio: { ru: 'Звук', en: 'Audio' },
  catBalance: { ru: 'Баланс', en: 'Balance' },
  catL10n: { ru: 'Локализация', en: 'Localization' },
  catOther: { ru: 'Другое', en: 'Other' },

  prioLow: { ru: 'Низкий', en: 'Low' },
  prioNormal: { ru: 'Обычный', en: 'Normal' },
  prioUrgent: { ru: 'Срочный', en: 'Urgent' },

  teamHeading: { ru: 'Управление командой', en: 'Team management' },
  teamSub: {
    ru: 'Назначайте роль «Промптер» участникам, чтобы они могли отправлять вам промпты. Роль можно отозвать в любой момент.',
    en: 'Assign the Prompter role to members so they can submit prompts. You can revoke access at any time.',
  },
  teamColUser: { ru: 'Участник', en: 'Member' },
  teamColAccount: { ru: 'Аккаунт', en: 'Account' },
  teamColRole: { ru: 'Роль', en: 'Role' },
  teamColJoined: { ru: 'Создан', en: 'Joined' },
  teamColAction: { ru: 'Действие', en: 'Action' },
  teamEmpty: {
    ru: 'Пока нет других участников. Когда пользователи войдут в систему, они появятся здесь.',
    en: 'No other members yet. Users will appear here after signing in.',
  },
  teamSelfLabel: { ru: 'Это вы', en: 'You' },
  teamEmailHidden: { ru: 'Скрыто', en: 'Hidden' },

  profileHeading: { ru: 'Профиль', en: 'Profile' },
  profileSub: {
    ru: 'Управляйте своим отображаемым именем в команде.',
    en: 'Manage your display name across the team.',
  },
  profileSaved: { ru: 'Имя обновлено', en: 'Display name updated' },
  profileEmailLabel: { ru: 'Почта аккаунта', en: 'Account email' },

  labelLockedDone: {
    ru: 'Закрыто после выполнения',
    en: 'Locked after completion',
  },
  labelLockedRejected: {
    ru: 'Закрыто после отклонения',
    en: 'Locked after rejection',
  },
  labelRejectedAt: { ru: 'Отклонено', en: 'Rejected' },
  labelRejectReason: { ru: 'Причина отклонения (необязательно)', en: 'Rejection reason (optional)' },
  labelRejectPlaceholder: {
    ru: 'Например: дубликат, неактуально или нужно переработать идею...',
    en: 'e.g. duplicate, out of scope, or needs rethinking...',
  },
  labelAuthor: { ru: 'Автор', en: 'Author' },
  labelDoneAt: { ru: 'Закрыто', en: 'Completed' },
  labelChiefNotePrefix: { ru: 'Ответ Главного', en: 'Chief reply' },

  toastPromptCreated: { ru: 'Промпт отправлен в очередь', en: 'Prompt sent to queue' },
  toastPromptUpdated: { ru: 'Промпт обновлён', en: 'Prompt updated' },
  toastPromptDeleted: { ru: 'Промпт удалён', en: 'Prompt deleted' },
  toastPromptDone: { ru: 'Отмечено как выполненное', en: 'Marked as done' },
  toastPromptRejected: { ru: 'Промпт отклонён', en: 'Prompt rejected' },
  toastPromptReopened: { ru: 'Возвращено в очередь', en: 'Reopened to queue' },
  toastNoteSaved: { ru: 'Заметка сохранена', en: 'Note saved' },
  toastRolePrompter: { ru: 'Назначена роль «Промптер»', en: 'Assigned Prompter role' },
  toastRoleMember: { ru: 'Роль «Промптер» снята', en: 'Prompter role revoked' },

  errorTitle: { ru: 'Произошла ошибка', en: 'Something went wrong' },
  errorSaveFailed: {
    ru: 'Не удалось сохранить изменения. Проверьте соединение и права доступа.',
    en: 'Failed to save changes. Check your connection and permissions.',
  },
  errorBoundaryDesc: {
    ru: 'Произошёл сбой интерфейса. Попробуйте перезагрузить страницу.',
    en: 'The interface encountered an unexpected error. Try reloading the page.',
  },
  actionReload: { ru: 'Перезагрузить', en: 'Reload' },

  // Full-screen editor
  editorModeWrite: { ru: 'Редактор', en: 'Write' },
  editorModeSplit: { ru: 'Разделить', en: 'Split' },
  editorModePreview: { ru: 'Предпросмотр', en: 'Preview' },
  editorToolBold: { ru: 'Жирный (Ctrl+B)', en: 'Bold (Ctrl+B)' },
  editorToolItalic: { ru: 'Курсив (Ctrl+I)', en: 'Italic (Ctrl+I)' },
  editorToolStrike: { ru: 'Зачёркнутый', en: 'Strikethrough' },
  editorToolInlineCode: { ru: 'Строчный код (Ctrl+E)', en: 'Inline code (Ctrl+E)' },
  editorToolLink: { ru: 'Ссылка (Ctrl+K)', en: 'Link (Ctrl+K)' },
  editorToolHeading: { ru: 'Заголовок H2', en: 'Heading H2' },
  editorToolSubheading: { ru: 'Подзаголовок H3', en: 'Heading H3' },
  editorToolQuote: { ru: 'Цитата', en: 'Quote' },
  editorToolBullet: { ru: 'Список', en: 'List' },
  editorToolNumbered: { ru: 'Шаги', en: 'Steps' },
  editorToolChecklist: { ru: 'Чек-лист', en: 'Checklist' },
  editorToolCode: { ru: 'Блок кода', en: 'Code block' },
  editorToolDivider: { ru: 'Разделитель', en: 'Divider' },
  editorToolTemplate: { ru: 'Шаблон задачи', en: 'Task template' },
  editorPlaceholderBold: { ru: 'жирный текст', en: 'bold text' },
  editorPlaceholderItalic: { ru: 'курсив', en: 'italic text' },
  editorPlaceholderStrike: { ru: 'текст', en: 'text' },
  editorPlaceholderCode: { ru: 'код', en: 'code' },
  editorPlaceholderLink: { ru: 'текст ссылки', en: 'link text' },
  editorToolMono: { ru: 'Моноширинный шрифт', en: 'Monospace font' },
  editorToolCopy: { ru: 'Копировать', en: 'Copy' },
  editorToolCopied: { ru: 'Скопировано', en: 'Copied' },
  editorStatsWords: { ru: 'слов', en: 'words' },
  editorStatsChars: { ru: 'симв.', en: 'chars' },
  editorLimitTitle: { ru: 'Лимит заголовка', en: 'Title length' },
  editorLimitContent: { ru: 'Лимит текста', en: 'Body length' },
  editorShortcutsTitle: { ru: 'Горячие клавиши', en: 'Shortcuts' },
  editorShortcutSave: { ru: 'Отправить / сохранить', en: 'Submit / save' },
  editorShortcutClose: { ru: 'Закрыть редактор', en: 'Close editor' },
  editorShortcutIndent: { ru: 'Отступ в тексте', en: 'Indent text' },
  editorDraftSaved: { ru: 'Черновик сохранён локально', en: 'Draft saved locally' },
  editorDraftClear: { ru: 'Очистить черновик', en: 'Clear draft' },
  editorPreviewEmpty: {
    ru: 'Введите текст промпта, чтобы увидеть предпросмотр.',
    en: 'Start typing prompt text to see the preview.',
  },
  editorTemplateText: {
    ru: '## Цель\nКоротко опишите, что нужно сделать или исправить.\n\n## Детали\n- Где именно в игре или интерфейсе\n- Как должно работать после изменений\n\n## Ожидаемый результат\n1. Чёткий критерий проверки 1\n2. Чёткий критерий проверки 2\n',
    en: '## Goal\nBriefly describe what needs to be built or fixed.\n\n## Details\n- Exact area of the game or interface\n- Expected behavior after the change\n\n## Acceptance Criteria\n1. Clear check item 1\n2. Clear check item 2\n',
  },
  editorTemplateDefaultTitle: {
    ru: 'Новая задача Iron&Sky',
    en: 'New Iron&Sky task',
  },
  editorCloseTitle: { ru: 'Закрыть (Esc)', en: 'Close (Esc)' },
  editorSectionSettings: { ru: 'Параметры задачи', en: 'Task settings' },
  editorSectionCounters: { ru: 'Объём', en: 'Length' },
  editorSaveDraft: { ru: 'Сохранить черновик', en: 'Save draft' },
  editorPublishDraft: { ru: 'Отправить в очередь', en: 'Send to queue' },
  editorContinueWriting: { ru: 'Продолжить', en: 'Continue' },
  editorMoveToDraft: { ru: 'В черновики', en: 'Move to drafts' },
  editorUploadFile: { ru: 'Загрузить файл', en: 'Import file' },
  editorDownloadFile: { ru: 'Скачать .md', en: 'Download .md' },
  editorDropHint: {
    ru: 'Отпустите текстовый файл (.md, .txt, код), чтобы загрузить его в редактор',
    en: 'Drop a text file (.md, .txt, code) to load it into the editor',
  },
  editorFileLoaded: { ru: 'Файл загружен в редактор', en: 'File loaded into editor' },
  editorFileTruncated: {
    ru: 'Файл обрезан до 50 000 символов',
    en: 'File truncated to 50,000 characters',
  },
  editorFileError: {
    ru: 'Не удалось прочитать файл. Поддерживаются текстовые файлы (.md, .txt, код).',
    en: 'Could not read file. Only text files (.md, .txt, code) are supported.',
  },
  toastDraftSaved: { ru: 'Черновик сохранён в аккаунт', en: 'Draft saved to account' },
  toastDraftMoved: { ru: 'Промпт перенесён в черновики', en: 'Moved back to drafts' },
  toastDraftPublished: { ru: 'Черновик отправлен в очередь', en: 'Draft sent to queue' },

  // Image attachments
  attachAddImage: { ru: 'Прикрепить картинку', en: 'Attach image' },
  attachSectionTitle: { ru: 'Прикреплённые изображения', en: 'Attached images' },
  attachHint: {
    ru: 'До 5 картинок (PNG, JPG, WebP, GIF). Можно перетащить или вставить скриншот через Ctrl+V.',
    en: 'Up to 5 images (PNG, JPG, WebP, GIF). Drag & drop or paste screenshots with Ctrl+V.',
  },
  attachShowImages: { ru: 'Показать картинки', en: 'Show images' },
  attachHideImages: { ru: 'Скрыть картинки', en: 'Hide images' },
  attachLoading: { ru: 'Загрузка изображений...', en: 'Loading images...' },
  attachRemove: { ru: 'Убрать картинку', en: 'Remove image' },
  attachProcessing: { ru: 'Сжатие...', en: 'Optimizing...' },
  attachLimitReached: {
    ru: 'Можно прикрепить максимум 5 картинок к одному промпту.',
    en: 'Maximum 5 images can be attached to a single prompt.',
  },
  attachTooLarge: {
    ru: 'Файл слишком большой (максимум 15 МБ до сжатия).',
    en: 'File is too large (maximum 15 MB before compression).',
  },
  attachInvalidType: {
    ru: 'Поддерживаются только изображения (PNG, JPG, WebP, GIF).',
    en: 'Only image files (PNG, JPG, WebP, GIF) are supported.',
  },
  attachFailed: {
    ru: 'Не удалось обработать изображение.',
    en: 'Could not process image.',
  },
  attachDropHint: {
    ru: 'Отпустите картинку или текстовый файл (.md, .txt, код)',
    en: 'Drop an image or text file (.md, .txt, code)',
  },
  attachDownload: { ru: 'Скачать картинку', en: 'Download image' },
  attachCloseViewer: { ru: 'Закрыть просмотр', en: 'Close viewer' },
} as const;

export type DictKey = keyof typeof DICTIONARY;

export function t(key: DictKey, locale: Locale): string {
  return DICTIONARY[key][locale];
}
