// AppShell 面包屑 — 段名映射（公共源 = nav 菜单定义推导）
// 镜像 saas-react tests/integration/breadcrumb.test.tsx（真链路挂载：vue-router
// memory 控 pathname，AppShell 真 whoami 走 :5101）。
// 2026-11-04 人工测试反馈：面包屑裸段名（members/应用）→ 一律用菜单级公共标签
// （首页 / 二级菜单标签），映射做成公共（nav-items PATH_SEGMENT_LABELS 导出）；
// 第二批：面包屑不含租户名——直接 首页 > 一级菜单 > 二级菜单。
//
// 注：不能走 mountWithProviders 的 initialRoute——它 push 不 await isReady，
// AppShell 首帧 route.path 仍是 "/"。这里自建 router，push 后 await isReady 再挂载。
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import AppShell from "../../src/components/app/app-shell.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken } from "../helpers/real-chain";
import { useTenantStore } from "../../src/state/tenant-store";

// 真链路桥（每文件进程一次性，不重复装——拦截器叠链教训在册）：me 端点不在
// setup.ts 的 mock 墙内，whoami 徽标测试走真 :5101（baseURL 空串 = jsdom 同源）。
installHttpClient(() => testToken());

enableAutoUnmount(afterEach);

beforeEach(() => {
  localStorage.clear();
});

async function mountShellAt(path: string) {
  installRealChain();
  const pinia = createPinia();
  setActivePinia(pinia);
  // 面包屑跳租户名（react 同款）：会话态给 currentTenantId（非面包屑面，仅供
  // TenantSwitcher/UserMenu 挂载真链路）
  const store = useTenantStore();
  store.setTenant("00000000-0000-0000-0000-000000000001", null, testToken());
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/:pathMatch(.*)*", component: { template: "<div />" } }],
  });
  router.push(path);
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = mount(AppShell, {
    attachTo: document.body,
    global: {
      plugins: [pinia, router, [VueQueryPlugin, { queryClient }]],
      stubs: { teleport: true },
    },
  });
  await nextTick();
  const nav = wrapper.find('nav[aria-label="breadcrumb"]');
  return { wrapper, nav };
}

describe("AppShell 面包屑", () => {
  // 2026-11-04 人工测试反馈（第二批）：面包屑不含租户名——直接 首页 > 一级菜单 > 二级菜单
  it("members 页显示 首页 > 租户成员，不出租户名与裸段名", async () => {
    const { wrapper, nav } = await mountShellAt(
      "/tenants/00000000-0000-0000-0000-000000000001/members",
    );
    expect(nav.exists()).toBe(true);
    expect(nav.text()).toContain("首页");
    expect(nav.text()).toContain("租户成员");
    expect(nav.text()).not.toMatch(/members/);
    expect(nav.text()).not.toContain("ACME Corp");
    wrapper.unmount();
  });

  // 2026-11-04 人工测试反馈：应用 → 租户应用；标签与侧边栏二级菜单同源（公共映射）
  it("applications 页显示 首页 > 租户应用（与侧边栏菜单同源）", async () => {
    const { wrapper, nav } = await mountShellAt(
      "/tenants/00000000-0000-0000-0000-000000000001/applications",
    );
    expect(nav.exists()).toBe(true);
    expect(nav.text()).toContain("首页");
    expect(nav.text().trim().endsWith("租户应用")).toBe(true);
    expect(nav.text()).not.toContain("ACME Corp");
    wrapper.unmount();
  });

  // 2026-11-04 人工测试反馈（批 14）：角色下钻页只要 首页 > 租户角色
  // （roleId 参数段与菜单管理都不出现）
  it("角色下钻页只要 首页 > 租户角色，不出 roleId 与 菜单管理", async () => {
    const { wrapper, nav } = await mountShellAt(
      "/tenants/00000000-0000-0000-0000-000000000001/roles/abc123/menus",
    );
    expect(nav.exists()).toBe(true);
    expect(nav.text()).toContain("首页");
    expect(nav.text()).toContain("租户角色");
    expect(nav.text()).not.toContain("abc123");
    expect(nav.text()).not.toContain("菜单管理");
    wrapper.unmount();
  });
});

// 顶栏 whoami 徽标（真链路）：me 端点不在 setup.ts mock 墙内，真打 :5101。
describe("顶栏 whoami 徽标（真链路）", () => {
  it("顶栏渲染 whoami 徽标（email，降级 id）", async () => {
    const { wrapper } = await mountShellAt("/tenants");
    const badge = await import("vitest").then(({ vi }) =>
      vi.waitFor(
        () => {
          const el = wrapper.find('[data-testid="whoami-badge"]');
          expect(el.exists()).toBe(true);
          return el;
        },
        { timeout: 20_000, interval: 250 },
      ),
    );
    expect(badge.text()).toContain("@"); // TEST_TOKEN 身份为种子用户（有 email）
    expect(badge.attributes("title")).toBeTruthy(); // title=id
    wrapper.unmount();
  });
});
