// 界面文案目录（六语：zh-CN / zh-TW / en / ja / de / es）。
//
// 2026-12-26 多语言镜像波（方案 A：只翻译 UI chrome，测试/演示数据保持中文）。
// 默认 zh-CN，保持既有测试断言与选择器不变；键集合由 zh-CN 类型强制对齐，
// 占位符集合由 tests/unit/i18n.test.ts 钉住。

export const LOCALES = ["zh-CN", "zh-TW", "en", "ja", "de", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "zh-CN";

export const LANGUAGE_NAMES: Record<Locale, string> = {
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
  en: "English",
  ja: "日本語",
  de: "Deutsch",
  es: "Español",
};

const zhCN = {
  "language.switch": "界面语言",
  "backend.switch": "切换后端",
  "login.title": "SaaS 多租户多应用身份平台",
  "login.description.default": "使用账号密码登录管理控制台",
  "login.username": "用户名",
  "login.password": "密码",
  "login.passwordPlaceholder": "请输入密码",
  "login.submitting": "登录中…",
  "login.submit": "登录",
  "login.demoTitle": "🔐 演示账号",
  "login.demoAccount": "账号",
  "login.demoPassword": "密码",
  "login.backendModeHint": "后端模式（切换后下一个请求即生效）",
  "login.error.missingClientId":
    "缺少 clientId：请通过 OAuth 跳转访问，或配置 VITE_LOGIN_CLIENT_ID",
  "login.error.missingToken": "登录响应缺少 token，请联系管理员",
  "login.error.oauthReturnUrl": "OAuth 回跳 URL 构造失败",
  "login.error.locked": "账号已被锁定，请 15 分钟后再试",
  "login.error.lockedUntil": "账号已被锁定，请 {remaining} 后再试",
  "login.lockoutDefault": "15 分钟",
  "login.lockoutCountdown": "账号已锁定，剩余 {remaining} 后可重试",
  "login.error.invalidCredentials": "用户名或密码错误",
  "login.error.backendUnreachable": "后端不可达（{target}）：{message}",
} as const;

export type MessageKey = keyof typeof zhCN;

const zhTW: Record<MessageKey, string> = {
  "language.switch": "介面語言",
  "backend.switch": "切換後端",
  "login.title": "SaaS 多租戶多應用身分平台",
  "login.description.default": "使用帳號密碼登入管理主控台",
  "login.username": "使用者名稱",
  "login.password": "密碼",
  "login.passwordPlaceholder": "請輸入密碼",
  "login.submitting": "登入中…",
  "login.submit": "登入",
  "login.demoTitle": "🔐 示範帳號",
  "login.demoAccount": "帳號",
  "login.demoPassword": "密碼",
  "login.backendModeHint": "後端模式（切換後下一個請求即生效）",
  "login.error.missingClientId":
    "缺少 clientId：請透過 OAuth 跳轉存取，或設定 VITE_LOGIN_CLIENT_ID",
  "login.error.missingToken": "登入回應缺少 token，請聯絡管理員",
  "login.error.oauthReturnUrl": "OAuth 回跳 URL 建構失敗",
  "login.error.locked": "帳號已被鎖定，請 15 分鐘後再試",
  "login.error.lockedUntil": "帳號已被鎖定，請 {remaining} 後再試",
  "login.lockoutDefault": "15 分鐘",
  "login.lockoutCountdown": "帳號已鎖定，剩餘 {remaining} 後可重試",
  "login.error.invalidCredentials": "使用者名稱或密碼錯誤",
  "login.error.backendUnreachable": "後端無法連線（{target}）：{message}",
};

const en: Record<MessageKey, string> = {
  "language.switch": "Language",
  "backend.switch": "Switch backend",
  "login.title": "SaaS Multi-Tenant Multi-App Identity Platform",
  "login.description.default": "Sign in to the admin console with your username and password",
  "login.username": "Username",
  "login.password": "Password",
  "login.passwordPlaceholder": "Enter password",
  "login.submitting": "Signing in…",
  "login.submit": "Sign in",
  "login.demoTitle": "🔐 Demo accounts",
  "login.demoAccount": "Account",
  "login.demoPassword": "Password",
  "login.backendModeHint": "Backend mode (takes effect on the next request after switching)",
  "login.error.missingClientId":
    "Missing clientId: access this page via OAuth redirect or configure VITE_LOGIN_CLIENT_ID",
  "login.error.missingToken":
    "Login response is missing a token. Please contact your administrator.",
  "login.error.oauthReturnUrl": "Failed to build the OAuth return URL",
  "login.error.locked": "Account is locked. Please try again in 15 minutes.",
  "login.error.lockedUntil": "Account is locked. Please try again in {remaining}.",
  "login.lockoutDefault": "15 minutes",
  "login.lockoutCountdown": "Account locked. You can retry in {remaining}.",
  "login.error.invalidCredentials": "Incorrect username or password",
  "login.error.backendUnreachable": "Backend unreachable ({target}): {message}",
};

const ja: Record<MessageKey, string> = {
  "language.switch": "表示言語",
  "backend.switch": "バックエンドを切り替え",
  "login.title": "SaaS マルチテナント・マルチアプリ ID プラットフォーム",
  "login.description.default": "ユーザー名とパスワードで管理コンソールにログイン",
  "login.username": "ユーザー名",
  "login.password": "パスワード",
  "login.passwordPlaceholder": "パスワードを入力",
  "login.submitting": "ログイン中…",
  "login.submit": "ログイン",
  "login.demoTitle": "🔐 デモアカウント",
  "login.demoAccount": "アカウント",
  "login.demoPassword": "パスワード",
  "login.backendModeHint": "バックエンドモード（切り替え後、次のリクエストから有効）",
  "login.error.missingClientId":
    "clientId がありません。OAuth リダイレクト経由でアクセスするか、VITE_LOGIN_CLIENT_ID を設定してください",
  "login.error.missingToken":
    "ログイン応答に token が含まれていません。管理者にお問い合わせください。",
  "login.error.oauthReturnUrl": "OAuth リダイレクト URL の生成に失敗しました",
  "login.error.locked": "アカウントはロックされています。15 分後にもう一度お試しください。",
  "login.error.lockedUntil":
    "アカウントはロックされています。{remaining} 後にもう一度お試しください。",
  "login.lockoutDefault": "15 分",
  "login.lockoutCountdown": "アカウントはロック中です。{remaining} 後に再試行できます。",
  "login.error.invalidCredentials": "ユーザー名またはパスワードが正しくありません",
  "login.error.backendUnreachable": "バックエンドに接続できません（{target}）：{message}",
};

const de: Record<MessageKey, string> = {
  "language.switch": "Sprache",
  "backend.switch": "Backend wechseln",
  "login.title": "SaaS Identity-Plattform für mehrere Mandanten und Apps",
  "login.description.default":
    "Melden Sie sich mit Benutzername und Passwort an der Verwaltungskonsole an",
  "login.username": "Benutzername",
  "login.password": "Passwort",
  "login.passwordPlaceholder": "Passwort eingeben",
  "login.submitting": "Anmeldung läuft…",
  "login.submit": "Anmelden",
  "login.demoTitle": "🔐 Demo-Konten",
  "login.demoAccount": "Konto",
  "login.demoPassword": "Passwort",
  "login.backendModeHint": "Backend-Modus (wirkt ab dem nächsten Request nach dem Wechsel)",
  "login.error.missingClientId":
    "clientId fehlt: Öffnen Sie diese Seite über eine OAuth-Weiterleitung oder konfigurieren Sie VITE_LOGIN_CLIENT_ID",
  "login.error.missingToken":
    "In der Anmeldeantwort fehlt ein Token. Bitte wenden Sie sich an Ihren Administrator.",
  "login.error.oauthReturnUrl": "OAuth-Rücksprung-URL konnte nicht erstellt werden",
  "login.error.locked": "Das Konto ist gesperrt. Bitte versuchen Sie es in 15 Minuten erneut.",
  "login.error.lockedUntil":
    "Das Konto ist gesperrt. Bitte versuchen Sie es in {remaining} erneut.",
  "login.lockoutDefault": "15 Minuten",
  "login.lockoutCountdown": "Konto gesperrt. Erneuter Versuch in {remaining} möglich.",
  "login.error.invalidCredentials": "Benutzername oder Passwort ist falsch",
  "login.error.backendUnreachable": "Backend nicht erreichbar ({target}): {message}",
};

const es: Record<MessageKey, string> = {
  "language.switch": "Idioma",
  "backend.switch": "Cambiar backend",
  "login.title": "Plataforma de identidad SaaS multiinquilino y multiaplicación",
  "login.description.default":
    "Inicie sesión en la consola de administración con su usuario y contraseña",
  "login.username": "Usuario",
  "login.password": "Contraseña",
  "login.passwordPlaceholder": "Introduzca la contraseña",
  "login.submitting": "Iniciando sesión…",
  "login.submit": "Iniciar sesión",
  "login.demoTitle": "🔐 Cuentas de demostración",
  "login.demoAccount": "Cuenta",
  "login.demoPassword": "Contraseña",
  "login.backendModeHint": "Modo de backend (se aplica en la siguiente solicitud tras cambiarlo)",
  "login.error.missingClientId":
    "Falta clientId: acceda a esta página mediante una redirección OAuth o configure VITE_LOGIN_CLIENT_ID",
  "login.error.missingToken":
    "La respuesta de inicio de sesión no incluye un token. Póngase en contacto con su administrador.",
  "login.error.oauthReturnUrl": "No se pudo construir la URL de retorno de OAuth",
  "login.error.locked": "La cuenta está bloqueada. Inténtelo de nuevo en 15 minutos.",
  "login.error.lockedUntil": "La cuenta está bloqueada. Inténtelo de nuevo en {remaining}.",
  "login.lockoutDefault": "15 minutos",
  "login.lockoutCountdown": "Cuenta bloqueada. Podrá reintentar en {remaining}.",
  "login.error.invalidCredentials": "Usuario o contraseña incorrectos",
  "login.error.backendUnreachable": "Backend inaccesible ({target}): {message}",
};

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  en,
  ja,
  de,
  es,
};
