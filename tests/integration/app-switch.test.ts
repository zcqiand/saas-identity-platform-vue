// AppSwitcher — 顶部栏应用下拉（2026-11-04 人工测试反馈：租户切换器右侧加应用下拉框）
// 镜像 saas-react tests/integration/app-switch.test.tsx（真链路：数据源真
// /api/v1/admin/clients——SEED.apps 种子 4 应用）。选中态落 selection store
// （localStorage saas.selected.app 持久化）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import AppShell from "../../src/components/app/app-shell.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken, SEED } from "../helpers/real-chain";
import { useTenantStore } from "../../src/state/tenant-store";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook（me/admin-tenants/admin-clients）。
vi.mock("../../src/api/endpoints/me/me", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/me/me")>()),
}));
vi.mock("../../src/api/endpoints/admin-tenants/admin-tenants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-tenants/admin-tenants")>()),
}));
vi.mock("../../src/api/endpoints/admin-clients/admin-clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-clients/admin-clients")>()),
}));

installHttpClient(() => testToken());

enableAutoUnmount(afterEach);

beforeEach(() => {
  localStorage.clear();
});

function openMenu(el: Element): void {
  // reka-ui 2.x：Trigger onClick（button 0 + 非 ctrl）开合，非 radix pointerdown
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, ctrlKey: false }));
}

function click(el: Element): void {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

async function mountShell() {
  installRealChain();
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useTenantStore();
  store.login({
    accessToken: testToken(),
    refreshToken: "test-refresh",
    userId: SEED.users[0]!.id,
    username: SEED.users[0]!.username,
    email: "alice@acme.io",
    currentTenantId: SEED.tenants[0]!.id,
  });
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/",
        component: AppShell,
        children: [{ path: ":pathMatch(.*)*", component: { template: "<div />" } }],
      },
    ],
  });
  router.push("/tenants");
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(AppShell, {
    attachTo: document.body,
    global: {
      plugins: [pinia, router, [VueQueryPlugin, { queryClient }]],
      stubs: { teleport: false },
    },
  });
}

async function waitTrigger(testid: string): Promise<HTMLElement> {
  return vi.waitFor(
    () => {
      const el = document.querySelector(`[data-testid="${testid}"]`);
      expect(el).toBeTruthy();
      return el as HTMLElement;
    },
    { timeout: 20_000, interval: 250 },
  );
}

async function openOptions(): Promise<HTMLElement[]> {
  return vi.waitFor(
    () => {
      const els = [...document.body.querySelectorAll<HTMLElement>('[data-testid="app-option"]')];
      expect(els.length).toBeGreaterThanOrEqual(1);
      return els;
    },
    { timeout: 20_000, interval: 250 },
  );
}

describe("AppSwitcher 顶部栏应用下拉", () => {
  it("头部渲染应用切换器，位于租户切换器之后", async () => {
    await mountShell();
    const tenant = await waitTrigger("tenant-switcher");
    const app = await waitTrigger("app-switcher");
    // 兄弟顺序：租户在前，应用在后（compareDocumentPosition：app 在 tenant 之后）
    expect(tenant.compareDocumentPosition(app) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("点开列出平台应用（种子 4 个），点选后触发文案切到该应用名", async () => {
    await mountShell();
    const trigger = await waitTrigger("app-switcher");
    openMenu(trigger);
    const options = await openOptions();
    expect(options.length).toBe(SEED.apps.length);
    const firstName = options[0]!.querySelector('[data-testid="app-option-name"]')!.textContent!;
    click(options[0]!);
    await vi.waitFor(
      () => {
        expect(trigger.textContent).toContain(firstName);
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  // 2026-11-04 人工测试反馈（第三批）：下拉项只显示名称，不显示代码
  it("应用下拉项只显示名称，不显示 clientId 代码", async () => {
    await mountShell();
    const trigger = await waitTrigger("app-switcher");
    openMenu(trigger);
    const options = await openOptions();
    for (const opt of options) {
      const name = opt.querySelector('[data-testid="app-option-name"]')!.textContent!;
      expect(opt.textContent!.trim()).toBe(name);
    }
  });

  it("点选后 selectedApp 落 localStorage（saas.selected.app）", async () => {
    await mountShell();
    const trigger = await waitTrigger("app-switcher");
    openMenu(trigger);
    const options = await openOptions();
    click(options[1]!);
    await vi.waitFor(
      () => {
        const raw = localStorage.getItem("saas.selected.app");
        expect(raw).toBeTruthy();
        const sel = JSON.parse(raw!) as { id: string; name: string };
        expect(sel.id.length).toBeGreaterThan(0);
      },
      { timeout: 20_000, interval: 250 },
    );
  });
});
