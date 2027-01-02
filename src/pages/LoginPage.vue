<script setup lang="ts">
// M01.F04.I03 — 账号密码登录（独立布局：登录页绕过 AppShell）
//
// 提交：调 authLogin（orval 1:1 端点函数）；成功后写 tenant-store session；
// 失败：toast.error（vue-sonner）。
//
// SSO 返回（OAuth 2.0 授权码模式，RFC 6749）：URL 带 ?code=&redirect_uri=&state=
// （lab RP 经 /api/auth/sso/authorize 领 code 后跳来）。saas 认证资源所有者后，
// 302 redirect_uri?code&state（§4.1.2）原样透传给 RP。镜像 saas-nextjs app/login。
//
// M01.F04.I02 — 失败锁定（5 次/15min，后端阈值）：
// 423 + LockedAccountResponse → 锁定期间提交按钮禁用，显示倒计时到 lockedUntil。

import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import Button from "../components/ui/button.vue";
import Card from "../components/ui/card.vue";
import CardContent from "../components/ui/card-content.vue";
import CardDescription from "../components/ui/card-description.vue";
import CardHeader from "../components/ui/card-header.vue";
import CardTitle from "../components/ui/card-title.vue";
import Input from "../components/ui/input.vue";
import Label from "../components/ui/label.vue";
import { useTenantStore } from "../state/tenant-store";
import { getApiMode, getSelectedBackend } from "../api/backend-config";
import BackendBadge from "../components/app/backend-badge.vue";
import LanguageSwitcher from "../components/app/language-switcher.vue";
import { isLocale } from "../i18n";
import { useI18n } from "../i18n/use-i18n";
import { useSessionsLogin } from "../api/endpoints/auth/auth";
import { useOAuthAuthorize } from "../api/endpoints/oauth/oauth";
import { toApiError } from "../api/http-client";
import { buildSsoReturnUrl } from "../lib/sso-return-url";
import { toast } from "vue-sonner";
// 登录页绕过 AppShell（其内才有全局 <Toaster/>）——错误 toast 靠这里自挂
// （2026-09-11 E2E 首跑抓到的三端同款缺口：缺 clientId / 错密码提示无声丢失）
import Toaster from "../components/ui/sonner.vue";

const DEMO_ACCOUNTS = [
  { username: "alice", tenant: "ACME Corp" },
  { username: "bob", tenant: "ACME Corp" },
  { username: "dave", tenant: "Globex Industries" },
  { username: "eve", tenant: "Initech" },
];

const username = ref("");
const password = ref("");
const router = useRouter();
const { t, setLocale } = useI18n();
const tenantStore = useTenantStore();
const apiMode = getApiMode();
const loginMut = useSessionsLogin();
const authorizeMut = useOAuthAuthorize();

// M03.F01 — RFC 6749 §4.1.1 跳板: ?client_id= 表示此次密码登录是给哪个 OAuth client。
// 直接打开登录页（无 client_id）时：取 VITE_LOGIN_CLIENT_ID env,无值则提示用户。
// 禁止 fallback 到 demo 字面量(ADR-0019)。
const loginClientId = computed(() => {
  const fromUrl = new URLSearchParams(window.location.search).get("client_id");
  if (fromUrl) return fromUrl;
  const fromEnv = (import.meta.env.VITE_LOGIN_CLIENT_ID ?? "").trim();
  if (fromEnv) return fromEnv;
  return "";
});

// M01.F04.I02 — 锁定状态（来自 423 LockedAccountResponse.lockedUntil）
const lockoutUntil = ref<Date | null>(null);
const nowTick = ref(Date.now());
let lockoutTicker: number | null = null;
function startLockoutTicker() {
  if (lockoutTicker !== null) return;
  // 1Hz tick — 倒计时按秒刷新
  lockoutTicker = window.setInterval(() => {
    nowTick.value = Date.now();
    // 锁定已过期 → 自动解锁（清状态 + 允许重试）
    if (lockoutUntil.value && nowTick.value >= lockoutUntil.value.getTime()) {
      clearLockout();
    }
  }, 1000);
}
function clearLockout() {
  lockoutUntil.value = null;
  if (lockoutTicker !== null) {
    window.clearInterval(lockoutTicker);
    lockoutTicker = null;
  }
}
onBeforeUnmount(() => clearLockout());
const lockoutRemaining = computed(() => {
  if (!lockoutUntil.value) return null;
  const ms = Math.max(0, lockoutUntil.value.getTime() - nowTick.value);
  const totalSec = Math.floor(ms / 1000);
  const mm = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, "0");
  const ss = (totalSec % 60).toString().padStart(2, "0");
  return `${mm}:${ss}`;
});
// RFC 6749 §4.1.1 授权码范式：lab 后端（confidential client）已替浏览器领到 code，
// saas 登录页只负责认证资源所有者，成功后 302 redirect_uri?code&state（§4.1.2）。
const oauthReturn = ref<{
  redirectUri: string;
  code: string;
  state: string;
} | null>(null);

// 解析 OAuth 2.0 authorize 回跳：?code=&redirect_uri=&state=
// 用 window.location.search 直接读，不依赖路由的 query 时序。
onMounted(() => {
  const sp = new URLSearchParams(window.location.search);
  const fromUrl = sp.get("locale");
  if (isLocale(fromUrl)) setLocale(fromUrl);
  const oauthCode = sp.get("code");
  const oauthRedirect = sp.get("redirect_uri");
  if (oauthCode && oauthRedirect) {
    oauthReturn.value = {
      redirectUri: oauthRedirect,
      code: oauthCode,
      state: sp.get("state") ?? "",
    };
  }
});

// RFC 6749 §4.1.2：授权码回跳不依赖 onSubmit —— 资源所有者已登录（saas session
// 已在）时无需再认证，解析出 code+redirect_uri 即刻回跳。否则已登录用户落在
// 登录页没表单可提交，code 永远回不到 RP。
onMounted(() => {
  if (!oauthReturn.value) return;
  try {
    // 2026-12-13 人裁：回跳统一走 buildSsoReturnUrl——切换器选择以 ?backend=
    // 随跳传给 RP（lab 侧接收端在 state 校验通过后落地）。正典镜像 saas-nextjs。
    window.location.href = buildSsoReturnUrl(
      oauthReturn.value.redirectUri,
      oauthReturn.value.code,
      oauthReturn.value.state,
    );
  } catch (err) {
    console.error("[SSO/login] auto oauth redirect failed:", err);
  }
});

// 2026-08-29 OAuth 2.0 跳板场景: lab RP 跳过来 ?redirect_uri=&state=&client_id=
// (无 ?code=,因为 lab 后端不再代理调 saas authorize),已登录用户必须主动调
// saas /api/v1/oauth/authorize 拿 code 跳回 RP(router guard 不跳 /tenants)。
// RFC 6749 §4.1.1: 资源所有者已 saas 登录 → authorize 端点用 session.UserId
// 签 code 绑 user/tenant,不再信 body.TenantId(已 v0.3.20 修)。
onMounted(async () => {
  if (oauthReturn.value) return; // 已有 code,走上面的回跳逻辑
  const sp = new URLSearchParams(window.location.search);
  const redirectUri = sp.get("redirect_uri");
  const state = sp.get("state") ?? "";
  const clientId = sp.get("client_id") ?? "";
  if (!redirectUri || !clientId) return; // 非 OAuth 跳板 URL
  if (!tenantStore.isAuthenticated) return; // 未登录,显示表单让用户输密码
  try {
    const res = await authorizeMut.mutateAsync({
      data: {
        clientId,
        redirectUri,
        responseType: "code",
        scope: "lab.read lab.write",
        state,
      },
    });
    const target = buildSsoReturnUrl(redirectUri, res.data.code, state);
    window.location.href = target.toString();
  } catch (err) {
    console.error("[SSO/login] oauth authorize (logged-in user) failed:", err);
    // 留在登录页让用户手动重试输密码
  }
});

async function onSubmit(e: Event) {
  e.preventDefault();
  if (!loginClientId.value) {
    toast.error(t("login.error.missingClientId"));
    return;
  }
  try {
    const res = await loginMut.mutateAsync({
      data: {
        username: username.value,
        password: password.value,
        clientId: loginClientId.value,
      },
    });
    const { accessToken, refreshToken } = res.data;
    if (!accessToken || !refreshToken) {
      toast.error(t("login.error.missingToken"));
      return;
    }
    const userId = res.data.user?.id ?? "";
    const currentTenantId = res.data.availableTenants?.[0]?.tenantId ?? "";
    tenantStore.login({
      accessToken,
      refreshToken,
      userId,
      username: username.value,
      email: res.data.user?.email,
      currentTenantId,
      tenantCode: null,
    });
    // OAuth 2.0 code 回跳：把 code+state 原样透传给 RP 的 redirect_uri。
    // 用 setTimeout(0) 让 Vue 先把 store 写入的 re-render 跑完之后再做导航，
    // 避免与路由跳转竞争（saas-nextjs / saas-react 同款）。
    setTimeout(async () => {
      if (oauthReturn.value) {
        try {
          window.location.href = buildSsoReturnUrl(
            oauthReturn.value.redirectUri,
            oauthReturn.value.code,
            oauthReturn.value.state,
          );
        } catch (err) {
          console.error("[SSO/login] oauth redirect build failed:", err);
          toast.error(t("login.error.oauthReturnUrl"));
        }
        return;
      }
      // 2026-08-29 OAuth 跳板: 用户手动输密码登录 (无 ?code= 但有 ?redirect_uri=&state=&client_id=),
      // 登录成功后调 saas /api/v1/oauth/authorize 拿 code 跳回 RP (不跳 /tenants)。
      // 镜像 onMounted 跳板分支,但触发点是 onSubmit 而非 hydrate。
      const sp = new URLSearchParams(window.location.search);
      const redirectUri = sp.get("redirect_uri");
      const state = sp.get("state") ?? "";
      const clientId = sp.get("client_id") ?? "";
      if (redirectUri && clientId) {
        try {
          const authRes = await authorizeMut.mutateAsync({
            data: {
              clientId,
              redirectUri,
              responseType: "code",
              scope: "lab.read lab.write",
              state,
            },
          });
          const target = buildSsoReturnUrl(redirectUri, authRes.data.code, state);
          window.location.href = target.toString();
        } catch (err) {
          console.error("[SSO/login] oauth authorize (after submit) failed:", err);
          // 兜底:留在登录页(让用户重试)
          return;
        }
        return;
      }
      router.push("/tenants");
    }, 0);
  } catch (err) {
    const apiErr = toApiError(err);
    // M01.F04.I02 - 423 = 失败锁定（shared LockedAccountResponse）
    if (apiErr.status === 423 && apiErr.body?.lockedUntil) {
      lockoutUntil.value = new Date(apiErr.body.lockedUntil);
      startLockoutTicker();
      toast.error(
        t("login.error.lockedUntil", {
          remaining: lockoutRemaining.value ?? t("login.lockoutDefault"),
        }),
      );
      return;
    }
    const msg =
      apiErr.status === 423
        ? t("login.error.locked")
        : apiErr.status === 401
          ? t("login.error.invalidCredentials")
          : apiErr.status === 0
            ? // 显示实际请求目标（选择器可切）；1.C-4 后未选择归一显示真默认 nextjs
              t("login.error.backendUnreachable", {
                target: getSelectedBackend() || apiMode,
                message: apiErr.message,
              })
            : apiErr.message;
    toast.error(msg);
  }
}
</script>

<template>
  <div
    class="min-h-screen w-full flex items-center justify-center bg-linear-to-br from-slate-100 via-white to-slate-200 p-4"
  >
    <Toaster />
    <Card class="w-full max-w-md shadow-lg">
      <CardHeader class="space-y-2">
        <CardTitle class="text-lg break-words">{{ t("login.title") }}</CardTitle>
        <CardDescription class="break-words">
          {{ t("login.description.default") }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form class="space-y-4" @submit="onSubmit">
          <div class="space-y-2">
            <Label for="username">{{ t("login.username") }}</Label>
            <Input
              id="username"
              v-model="username"
              placeholder="alice"
              required
              autocomplete="username"
            />
          </div>
          <div class="space-y-2">
            <Label for="password">{{ t("login.password") }}</Label>
            <Input
              id="password"
              type="password"
              v-model="password"
              :placeholder="t('login.passwordPlaceholder')"
              required
              autocomplete="current-password"
            />
          </div>
          <!-- M01.F04.I02 — 锁定倒计时（共享契约 LockedAccountResponse.lockedUntil） -->
          <div
            v-if="lockoutRemaining"
            data-testid="lockout-countdown"
            class="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 break-words"
            role="alert"
          >
            {{ t("login.lockoutCountdown", { remaining: lockoutRemaining }) }}
          </div>
          <Button
            type="submit"
            class="w-full"
            :disabled="loginMut.isPending.value || lockoutRemaining !== null"
            data-fn="M01.F04.I03"
          >
            {{ loginMut.isPending.value ? t("login.submitting") : t("login.submit") }}
          </Button>
        </form>

        <!-- 2026-12-27 人裁：登录页选语言（六语，默认 zh-CN）移到登录按钮下方 -->
        <div class="mt-4">
          <LanguageSwitcher />
        </div>

        <div class="mt-6 pt-4 border-t space-y-4">
          <div class="rounded-md bg-amber-50 border border-amber-200 p-3 text-xs space-y-2">
            <p class="font-medium text-amber-900 break-words">{{ t("login.demoTitle") }}</p>
            <ul class="space-y-1 text-amber-800">
              <li class="flex items-center gap-2">
                <span class="shrink-0">{{ t("login.demoAccount") }}</span>
                <code class="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-200"
                  >alice</code
                >
              </li>
              <li class="flex items-center gap-2">
                <span class="shrink-0">{{ t("login.demoPassword") }}</span>
                <code class="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-200"
                  >dev123456</code
                >
              </li>
            </ul>
          </div>

          <!-- 2026-09-12：静态 env 标签 → BackendBadge 切换器（dev 诊断，
               选择持久化 localStorage，下一个请求即生效，含登录 POST 本身） -->
          <div class="space-y-1">
            <p class="text-xs text-slate-400 break-words">{{ t("login.backendModeHint") }}</p>
            <BackendBadge variant="plain" />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
