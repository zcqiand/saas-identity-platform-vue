// M00.F03 — tenant-scoped 角色列表（租户角色）
// REQ-2026-038 vue 回放 T5：镜像 saas-react tests/integration/role-list.test.tsx
// （真链路；2026-11-04 人工测试反馈二/三批：标题 租户角色 不再叫 角色权限、
// 表头去英文 Code → 代码）。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import RoleListPage from "../../src/pages/RoleListPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken, SEED } from "../helpers/real-chain";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook（tenant-roles + admin-tenants）。
vi.mock("../../src/api/endpoints/tenant-roles/tenant-roles", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/tenant-roles/tenant-roles")>()),
}));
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
  const tenantId = SEED.tenants[0]!.id;
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/tenants/:tenantId/roles", component: RoleListPage },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  router.push(`/tenants/${tenantId}/roles`);
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(RoleListPage, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [VueQueryPlugin, { queryClient }]] },
  });
}

async function waitRows(wrapper: ReturnType<typeof mount>) {
  await vi.waitFor(
    () => {
      expect(wrapper.findAll('[data-testid="role-row"]').length).toBeGreaterThanOrEqual(1);
    },
    { timeout: 20_000, interval: 250 },
  );
}

describe("M00.F03 租户角色（tenant-scoped）", () => {
  it("渲染角色列表，新建角色按钮挂 data-fn=M00.F03.I02", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(wrapper.find('[data-fn="M00.F03.I02"]').exists()).toBe(true);
    const text = wrapper
      .findAll('[data-testid="role-row"]')
      .map((r) => r.text())
      .join("|");
    expect(text).toContain("admin");
  });

  // 镜像 nextjs 批（2026-11-04 人工测试反馈第二批）：页标题与侧边栏菜单同源
  it("页标题显示 租户角色，不再叫 角色权限", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(wrapper.text()).toContain("租户角色");
    expect(wrapper.text()).not.toContain("角色权限");
  });

  // 镜像 nextjs 批（2026-11-04 第三批）：界面去英文——表头 Code → 代码
  it("角色表表头显示 代码，不显示 Code", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const headers = wrapper.findAll("th").map((h) => h.text());
    expect(headers).toContain("代码");
    expect(headers).not.toContain("Code");
  });

  it("每行带菜单授权下钻入口（RouterLink 指向 /roles/:roleId/menus）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const link = wrapper.find('a[href*="/menus"]');
    expect(link.exists()).toBe(true);
    expect(link.text()).toContain("菜单授权");
  });

  // 镜像 nextjs e4ff544（2026-12-06 人裁）：页面单标题——租户上下文复述副标题退役
  it("页面单标题：不渲染「X 的角色矩阵」副标题", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(/的角色矩阵/.test(wrapper.text())).toBe(false);
  });

  // 2026-12-06 人裁（页面单标题收口第二批）：卡片级「角色列表 (N)」复述标题退役
  it("无卡片级复述标题：页面不出现「角色列表」文案", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(/角色列表/.test(wrapper.text()), "卡片级复述标题应退役").toBe(false);
  });
});
