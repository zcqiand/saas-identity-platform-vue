// M04.F01 — 平台级应用维护
// REQ-2026-038 vue 回放 T5：镜像 saas-react tests/integration/app-list.test.tsx
// （真链路直连 nextjs :5101，断言锚 seeds/oauth_client.json 四应用；
// 批21/24 + 第三批：标题 应用维护、弹窗 客户端 ID/授权范围 去英文、
// 幻影字段清理——一方应用/图标/排序 契约已删）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import AppListPage from "../../src/pages/AppListPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken, SEED } from "../helpers/real-chain";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook（admin-clients）。
vi.mock("../../src/api/endpoints/admin-clients/admin-clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-clients/admin-clients")>()),
}));

installHttpClient(() => testToken());

enableAutoUnmount(afterEach);

beforeEach(() => {
  localStorage.clear();
});

async function mountPage() {
  installRealChain();
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/:pathMatch(.*)*", component: AppListPage }],
  });
  router.push("/admin/clients");
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(AppListPage, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [VueQueryPlugin, { queryClient }]] },
  });
}

function rows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="app-row"]');
}

async function waitRows(wrapper: ReturnType<typeof mount>) {
  await vi.waitFor(
    () => {
      expect(rows(wrapper).length).toBe(SEED.apps.length);
    },
    { timeout: 20_000, interval: 250 },
  );
}

async function openDialog(wrapper: ReturnType<typeof mount>, triggerSel: string) {
  await wrapper.find(triggerSel).trigger("click");
  await vi.waitFor(
    () => {
      expect(document.querySelector('[role="dialog"]')).toBeTruthy();
    },
    { timeout: 10_000, interval: 250 },
  );
  return document.querySelector('[role="dialog"]')!;
}

describe("M04.F01 应用维护（平台 admin）", () => {
  it("渲染种子两应用行（lab-management/saas-console；2026-12-28 人裁 erp/crm 剔除）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    for (const app of SEED.apps) {
      expect(wrapper.text()).toContain(app.clientName);
    }
  });

  // 2026-11-04 人工测试反馈（第二批）：页标题与侧边栏菜单同源——应用维护
  it("页标题显示 应用维护，不再叫 应用管理", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(wrapper.text()).toContain("应用维护");
    expect(wrapper.text()).not.toContain("应用管理");
  });

  // 2026-11-04 第三批：界面去英文——弹窗标签 客户端 ID/授权范围
  it("新建应用弹窗标签显示 客户端 ID/授权范围，不显示 Client ID/Scopes", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const dlg = await openDialog(wrapper, '[data-fn="M04.F01.I02"]');
    expect(dlg.textContent).toContain("客户端 ID");
    expect(dlg.textContent).toContain("授权范围");
    expect(dlg.textContent).not.toContain("Client ID");
    expect(dlg.textContent).not.toContain("Scopes");
  });

  // 批 24 simplify：默认文案收敛后徽章两态 启用/停用。种子四应用全 active → 启用×4
  // 2026-12-06 人裁（页面单标题收口第二批扩展）：卡片级「应用列表 (N)」复述
  // 标题退役——页头 h1 已是「应用维护」
  it("无卡片级复述标题：页面不出现「应用列表」文案", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(/应用列表/.test(wrapper.text()), "卡片级复述标题应退役").toBe(false);
  });

  it("应用列表状态徽章显示 启用，不显示 活跃/已暂停", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(rows(wrapper).filter((r) => r.text().includes("启用")).length).toBe(SEED.apps.length);
    expect(wrapper.text()).not.toContain("活跃");
    expect(wrapper.text()).not.toContain("已暂停");
  });

  // 批 21：契约删字段（一方应用/图标/排序 幻影字段清理）
  it("新建应用弹窗无幻影字段：一方应用/图标/排序 不出现", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const dlg = await openDialog(wrapper, '[data-fn="M04.F01.I02"]');
    expect(dlg.textContent).not.toContain("一方应用");
    expect(dlg.textContent).not.toContain("图标");
    expect(dlg.textContent).not.toContain("排序");
    expect(dlg.textContent).toContain("客户端 ID");
    expect(dlg.textContent).toContain("状态");
  });

  it("编辑应用弹窗无幻影字段：一方应用/图标/排序 不出现", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const dlg = await openDialog(wrapper, '[data-fn="M04.F01.I04"]');
    expect(dlg.textContent).not.toContain("一方应用");
    expect(dlg.textContent).not.toContain("图标");
    expect(dlg.textContent).not.toContain("排序");
  });
});
