// UserMenu — 顶部栏用户菜单（2026-11-04 人工测试反馈：图标+用户名，登出收进下拉菜单）
// 镜像 saas-react tests/integration/user-menu.test.tsx（真链路：会话态直写
// pinia tenant-store 登录契约，AppShell 挂真 whoami/TenantSwitcher/AppSwitcher 走 :5101）。
// 用户名源 = 登录会话（tenant-store user.username，登录响应权威携带）。
//
// reka 弹层走 DropdownMenuPortal → document.body：teleport: false + attachTo，
// 断言/交互全走 document.body；开菜单手势 = click（reka-ui 2.x Trigger 源码：
// onClick button===0 && ctrlKey===false 开合——radix 的 pointerdown 手势在 reka 已改）。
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

describe("UserMenu 顶部栏用户菜单", () => {
  it("头部渲染用户菜单触发器（图标+会话用户名），不再有独立登出按钮", async () => {
    const wrapper = await mountShell();
    const trigger = await vi.waitFor(
      () => {
        const el = document.querySelector('[data-testid="user-menu-trigger"]');
        expect(el).toBeTruthy();
        return el as HTMLElement;
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(trigger.textContent).toContain("alice");
    expect(trigger.textContent).not.toContain("未登录");
    expect(document.querySelector('[data-testid="logout-btn"]')).toBeNull();
  });

  // reka DropdownMenu：pointerDown 手势开菜单（react tenant-switch.test 同款），内容挂 portal
  it("点开下拉含登出项（登出功能收进菜单，data-fn=M01.F04.I06 随迁）", async () => {
    const wrapper = await mountShell();
    const trigger = await vi.waitFor(
      () => {
        const el = document.querySelector('[data-testid="user-menu-trigger"]');
        expect(el).toBeTruthy();
        return el as HTMLElement;
      },
      { timeout: 20_000, interval: 250 },
    );
    openMenu(trigger);
    const logout = await vi.waitFor(
      () => {
        const el = document.querySelector('[data-testid="user-menu-logout"]');
        expect(el).toBeTruthy();
        return el as HTMLElement;
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(logout.getAttribute("data-fn")).toBe("M01.F04.I06");
  });

  // 样式面：触发器 chip 化——与租户 chip 同款 outline（2026-11-18 用户截图裁定，
  // lab app-shell 同批同改）。
  it("用户菜单触发器 chip 化：outline（背景+边框），不再裸 ghost 文本", async () => {
    const wrapper = await mountShell();
    const trigger = await vi.waitFor(
      () => {
        const el = document.querySelector('[data-testid="user-menu-trigger"]');
        expect(el).toBeTruthy();
        return el as HTMLElement;
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(trigger.className).toContain("border");
    expect(trigger.className).toContain("bg-background");
  });
});
