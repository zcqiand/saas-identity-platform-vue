// M04.F04 — 菜单树（应用下）
// REQ-2026-038 vue 回放 T5：镜像 saas-react tests/integration/menu-tree.test.tsx
// （真链路直连 nextjs :5101，断言锚 seeds/sys_menu.json——lab-management 28 项 /
// erp 7 项 / crm 7 项，按 parentId 构树；批22/24：类型列 分组/页面/操作、
// 父菜单下拉树形文案全角缩进、应用切换器走 selection store）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import MenuTreePage from "../../src/pages/MenuTreePage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken, SEED, menusByAppCode } from "../helpers/real-chain";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook（client-menus + admin-clients）。
vi.mock("../../src/api/endpoints/client-menus/client-menus", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/client-menus/client-menus")>()),
}));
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
    routes: [
      { path: "/admin/clients/:clientId/menus", component: MenuTreePage },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  router.push("/admin/clients/lab-management/menus");
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(MenuTreePage, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [VueQueryPlugin, { queryClient }]] },
  });
}

function rows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="menu-row"]');
}

async function waitRows(wrapper: ReturnType<typeof mount>, n: number) {
  await vi.waitFor(
    () => {
      expect(rows(wrapper).length).toBe(n);
    },
    { timeout: 20_000, interval: 250 },
  );
}

function rowByTitle(wrapper: ReturnType<typeof mount>, title: string) {
  return rows(wrapper).find((r) => r.text().includes(title));
}

describe("M04.F04 菜单树", () => {
  it("默认选中 lab-management，渲染种子全部菜单行 + 新建按钮 data-fn=M04.F04.I02", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    expect(wrapper.text()).toContain("建筑工程实验室管理系统");
    expect(wrapper.find('[data-fn="M04.F04.I02"]').exists()).toBe(true);
  });

  it("应用切换器存在（data-testid=app-selector-trigger）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    expect(wrapper.find('[data-testid="app-selector-trigger"]').exists()).toBe(true);
  });

  it("切到 erp 后渲染 7 项菜单", async () => {
    const erp = SEED.apps.find((a) => a.clientId === "erp")!;
    localStorage.setItem(
      "saas.selected.app",
      JSON.stringify({ id: erp.clientId, name: erp.clientName }),
    );
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("erp").length);
    expect(wrapper.text()).toContain("企业资源计划系统");
    const rowText = rows(wrapper)
      .map((r) => r.text())
      .join("|");
    expect(rowText).toMatch(/采购管理/);
    expect(rowText).toMatch(/系统设置/);
  });

  it("切到 crm 后渲染 7 项菜单", async () => {
    const crm = SEED.apps.find((a) => a.clientId === "crm")!;
    localStorage.setItem(
      "saas.selected.app",
      JSON.stringify({ id: crm.clientId, name: crm.clientName }),
    );
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("crm").length);
    expect(wrapper.text()).toContain("客户关系管理系统");
    const rowText = rows(wrapper)
      .map((r) => r.text())
      .join("|");
    expect(rowText).toMatch(/客户管理/);
    expect(rowText).toMatch(/销售线索/);
    expect(rowText).toMatch(/商机管理/);
    expect(rowText).toMatch(/销售报表/);
  });

  it("reload 后从 localStorage 还原选中应用", async () => {
    const crm = SEED.apps.find((a) => a.clientId === "crm")!;
    localStorage.setItem(
      "saas.selected.app",
      JSON.stringify({ id: crm.clientId, name: crm.clientName }),
    );
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("crm").length);
  });

  it("菜单行挂 data-fn=M04.F04.I05 删除按钮（每个菜单 1 个）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    const btns = wrapper.findAll('button[data-fn="M04.F04.I05"]');
    expect(btns.length).toBe(menusByAppCode("lab-management").length);
  });

  it("父级菜单行带 data-testid=menu-toggle-* 切换按钮", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    expect(wrapper.findAll('[data-testid^="menu-toggle-"]').length).toBeGreaterThan(0);
  });

  it("点击父级切换按钮后子级行数减少", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    const firstToggle = wrapper.find('[data-testid^="menu-toggle-"]');
    expect(firstToggle.exists()).toBe(true);
    await firstToggle.trigger("click");
    const after = wrapper.findAll('[data-testid="menu-row"]').length;
    expect(after).toBeLessThan(menusByAppCode("lab-management").length);
    expect(after).toBeGreaterThan(0);
  });

  it("至少一行带 data-depth > 0（证明真的按 parentId 构树）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    const nested = wrapper
      .findAll('[data-testid="menu-row"]')
      .filter((r) => Number(r.attributes("data-depth")) > 0);
    expect(nested.length).toBeGreaterThan(0);
  });

  // —— 以下镜像 nextjs tests/integration/app-menus-page.test.tsx（批22/24）——

  // 批 22：契约 directory/menu/button → 分组/页面/操作（列文案去英文+去括注）。
  // 锚种子：lab-management 根行 sortOrder 1/2 = 仪表盘(menu)、资源管理(directory)
  it("菜单树类型列显示 分组/页面/操作", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    const typeCell = (row: ReturnType<typeof rows>[number]) => row.findAll("td")[1]!.text().trim();
    expect(typeCell(rowByTitle(wrapper, "仪表盘")!)).toBe("页面");
    expect(typeCell(rowByTitle(wrapper, "资源管理")!)).toBe("分组");
    const allTypes = rows(wrapper)
      .map((r) => typeCell(r))
      .join("|");
    expect(allTypes).not.toMatch(/directory|menu|button/);
    expect(allTypes).not.toContain("目录");
    expect(allTypes).not.toContain("按钮（操作）");
  });

  // 批 22/24：父菜单下拉树形文案（全角空格缩进 + └─ 引导）+ 顶级占位。
  // 动态 import（变量说明符）：模块本批随实现落地，红灯期先真红（模块缺失），
  // 绿灯后真绿——tsc 对非字面量说明符不查模块存在，L3 不被红灯批误伤。
  it("父菜单下拉树形文案：顶级平文名，子级全角缩进 + └─ 引导", async () => {
    const modPath = "../../src/components/app/tree-table";
    const { treeOptionLabel, parentMenuOptions } = (await import(modPath)) as {
      treeOptionLabel: (m: { depth: number; title?: string; path?: string; id: string }) => string;
      parentMenuOptions: (
        rows: Array<{ id: string; depth: number; title?: string; path?: string }>,
        excludeId?: string,
      ) => Array<{ value: string; label: string }>;
    };
    expect(treeOptionLabel({ depth: 0, title: "分组甲", id: "m1" })).toBe("分组甲");
    expect(treeOptionLabel({ depth: 1, title: "页面乙", id: "m2" })).toBe("　└─ 页面乙");
    expect(treeOptionLabel({ depth: 2, title: "操作丙", id: "m3" })).toBe("　　└─ 操作丙");
    const opts = parentMenuOptions(
      [
        { id: "m1", depth: 0, title: "分组甲" },
        { id: "m2", depth: 1, title: "页面乙" },
      ],
      "m2",
    );
    expect(opts[0]).toEqual({ value: "", label: "（无，顶级）" });
    expect(opts.map((o) => o.label)).not.toContain("　└─ 页面乙"); // excludeId 过滤自身
  });

  // 新建菜单弹窗：父菜单下拉是 reka Select 触发按钮（不是 input）——同 nextjs 形状
  it("新建菜单弹窗父菜单下拉为按钮触发（data-testid=crud-field-parentId）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    await wrapper.find('[data-fn="M04.F04.I02"]').trigger("click");
    await vi.waitFor(
      () => {
        expect(document.querySelector('[role="dialog"]')).toBeTruthy();
      },
      { timeout: 10_000, interval: 250 },
    );
    const dlg = document.querySelector('[role="dialog"]')!;
    const parentIdTrigger = dlg.querySelector('[data-testid="crud-field-parentId"]');
    expect(parentIdTrigger).toBeTruthy();
    expect(parentIdTrigger!.tagName).toBe("BUTTON");
  });
});
