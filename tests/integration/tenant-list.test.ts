// M00.F01 — 平台级租户维护
// REQ-2026-038 vue 回放 T5：镜像 saas-react tests/integration/tenant-list.test.tsx
// （真链路直连 nextjs :5101；批24 两态徽章 / 编辑 tenantKey 禁用 / 选中展示
// tenantKey / 表头定宽 / 标题 租户维护 / 字段 代码——2026-11-04 人工测试反馈三批）。
// 计数锚 live API 真值不锚 SEED 硬钉（ADR-0057 两态收敛后 nextjs
// tenantStatusFromSmallint 严格 1=active 非即 suspended）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import axios from "axios";
import TenantListPage from "../../src/pages/TenantListPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken, SEED } from "../helpers/real-chain";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook（admin-tenants）。
vi.mock("../../src/api/endpoints/admin-tenants/admin-tenants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-tenants/admin-tenants")>()),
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
    routes: [{ path: "/:pathMatch(.*)*", component: TenantListPage }],
  });
  router.push("/tenants");
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(TenantListPage, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [VueQueryPlugin, { queryClient }]] },
  });
}

function rows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="tenant-row"]');
}

async function waitRows(wrapper: ReturnType<typeof mount>) {
  await vi.waitFor(
    () => {
      expect(rows(wrapper).length).toBeGreaterThanOrEqual(2);
    },
    { timeout: 20_000, interval: 250 },
  );
}

describe("M00.F01 租户维护（平台 admin）", () => {
  it("渲染种子租户行（acme/globex 在列），新建按钮挂 data-fn=M00.F01.I02", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const text = rows(wrapper)
      .map((r) => r.text())
      .join("|");
    expect(text).toContain(SEED.tenants[0]!.tenantKey);
    expect(text).toContain(SEED.tenants[1]!.tenantKey);
    expect(wrapper.find('[data-fn="M00.F01.I02"]').exists()).toBe(true);
  });

  // 批 24 simplify：StatusBadge 默认文案收敛 启用/停用。计数锚 live API 真值。
  it("租户列表状态徽章显示 启用/停用，不再显示 活跃/暂停/已暂停", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const res = await axios.get<{ items: Array<{ status: string }> }>("/api/v1/admin/tenants", {
      headers: { Authorization: `Bearer ${testToken()}` },
    });
    const activeCount = res.data.items.filter((t) => t.status === "active").length;
    expect(rows(wrapper).filter((r) => r.text().includes("启用")).length).toBe(activeCount);
    expect(wrapper.text()).not.toContain("活跃");
    expect(wrapper.text()).not.toContain("暂停");
    expect(wrapper.text()).not.toContain("已暂停");
  });

  // 2026-11-04 人工测试反馈②：编辑租户 Code 不可编辑（tenantKey 是身份字段）
  it("编辑租户弹窗 Code 输入禁用（data-testid=crud-field-tenantKey）、名称可编辑", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    await wrapper.find('[data-fn="M00.F01.I04"]').trigger("click");
    const code = await vi.waitFor(() => {
      const el = document.querySelector('[data-testid="crud-field-tenantKey"]');
      expect(el).toBeTruthy();
      return el as HTMLInputElement;
    });
    expect(code.disabled).toBe(true);
    const name = document.querySelector('[data-testid="crud-field-name"]') as HTMLInputElement;
    expect(name).toBeTruthy();
    expect(name.disabled).toBe(false);
  });

  // 2026-12-06 人裁（页面单标题收口第二批扩展）：页头说明副标题与卡片级
  // 「租户列表 (N)」复述标题退役——页头 h1 已是「租户维护」
  it("无复述副标题与卡片级标题：页面不出现「租户列表」与职责说明文案", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(/租户列表/.test(wrapper.text()), "卡片级复述标题应退役").toBe(false);
    expect(wrapper.text()).not.toContain("管理 SaaS 平台上的所有租户账号");
  });

  // 2026-12-06 人裁：页面单标题收口——已选中复述副标题退役，租户切换器已承载
  it("点行选中后页面不再出现「已选中 … (acme)」复述", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const acmeRow = rows(wrapper).find((r) => r.text().includes("acme"))!;
    expect(acmeRow).toBeTruthy();
    await acmeRow.trigger("click");
    await vi.waitFor(() => {
      expect(wrapper.find('[data-testid="tenant-row"]').exists()).toBe(true);
    });
    expect(/\(acme\)/.test(wrapper.text())).toBe(false);
    expect(wrapper.text()).not.toMatch(/\(00000000\)/);
  });

  // 2026-11-04 人工测试反馈：表头 代码/状态定宽，名称吃剩余
  it("表头为 代码/名称/状态/操作，代码与状态定宽、名称不定宽", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const headers = wrapper.findAll("th");
    expect(headers.map((h) => h.text())).toEqual(["", "代码", "名称", "状态", "操作"]);
    const [, codeTh, nameTh, statusTh] = headers;
    expect(codeTh!.classes().join(" ")).toMatch(/w-\d+/);
    expect(statusTh!.classes().join(" ")).toMatch(/w-\d+/);
    expect(nameTh!.classes().join(" ")).not.toMatch(/w-\d+/);
  });

  // 2026-11-04 人工测试反馈（第二批）：页标题与侧边栏菜单同源——租户维护
  it("页标题显示 租户维护，不再叫 租户管理", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(wrapper.text()).toContain("租户维护");
    expect(wrapper.text()).not.toContain("租户管理");
  });

  // 2026-11-04 第三批：界面去英文——字段标签 Code → 代码
  it("新建租户弹窗字段标签显示 代码，不显示 Code", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    await wrapper.find('[data-fn="M00.F01.I02"]').trigger("click");
    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBeTruthy();
    });
    const dlg = document.querySelector('[role="dialog"]')!;
    expect(dlg.textContent).toContain("代码");
    expect(dlg.textContent).not.toContain("Code");
  });

  // 2026-12-06 人裁：已选中复述副标题退役（localStorage 还原路径同样不出现）
  it("localStorage 还原选中后页面不再出现「已选中 … (acme)」复述", async () => {
    localStorage.setItem(
      "saas.selected.tenant",
      JSON.stringify({ id: SEED.tenants[0]!.id, name: SEED.tenants[0]!.name }),
    );
    const wrapper = await mountPage();
    await waitRows(wrapper);
    await vi.waitFor(() => {
      expect(wrapper.find('[data-testid="tenant-row"]').exists()).toBe(true);
    });
    expect(/\(acme\)/.test(wrapper.text())).toBe(false);
    expect(wrapper.text()).not.toMatch(/\(00000000\)/);
  });
});
