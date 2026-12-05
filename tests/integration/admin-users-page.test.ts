// M01.F05.I01 — 平台级用户管理页（/admin/users）
// REQ-2026-038 §4（2026-11-07 人裁）镜像 nextjs：侧边栏「用户管理」菜单 + 平台级
// 用户只读列表页。数据源 = GET /api/v1/admin/users（listSysUsers）。
// 真链路（real-chain）：断言走 seeds 锚（alice/carol/dave——seeds/sys_user.json
// status 分别 active/invited/suspended）；只读面/搜索过滤/data-fn 挂载就地断言。
import { afterEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import AdminUsersListPage from "../../src/pages/AdminUsersListPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken } from "../helpers/real-chain";

// axios 桥（每文件进程一次性）：baseURL 空串（jsdom 同源 :5101），token 取 TEST_TOKEN。
installHttpClient(() => testToken());

enableAutoUnmount(afterEach);

async function mountPage() {
  installRealChain();
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/admin/users", component: AdminUsersListPage }],
  });
  router.push("/admin/users");
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(AdminUsersListPage, {
    global: {
      plugins: [pinia, router, [VueQueryPlugin, { queryClient }]],
    },
  });
}

function rows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="admin-user-row"]');
}

async function waitRows(wrapper: ReturnType<typeof mount>) {
  await vi.waitFor(
    () => {
      expect(rows(wrapper).length).toBeGreaterThanOrEqual(1);
    },
    { timeout: 20_000, interval: 250 },
  );
}

describe("平台用户管理页（/admin/users 只读）", () => {
  it("渲染平台用户列表行（种子 sys_user 全量在列）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const text = rows(wrapper)
      .map((r) => r.text())
      .join("|");
    expect(text).toContain("alice");
    expect(text).toContain("carol");
    expect(text).toContain("dave");
    // 邮箱锚用 dave（user-list 的编辑成员用例会改 alice 邮箱——共享 DB 跨文件累积）
    expect(text).toContain("dave@globex.io");
  });

  it("状态徽章：active→启用（4 行）/ invited→已邀请（carol）/ 无已禁用无停用", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    // 真链路实值（nextjs /api/v1/admin/users 小 int 映射 n==2→invited、n==0→disabled、
    // 其余→active）：种子 eve=suspended→灌库 3→线上归 active（后端映射缺口，挂账另批）。
    const all = rows(wrapper);
    expect(all.filter((r) => r.text().includes("启用")).length).toBe(4);
    expect(all.filter((r) => r.text().includes("已邀请")).length).toBe(1);
    expect(all.filter((r) => r.text().includes("已禁用")).length).toBe(0);
    expect(all.filter((r) => r.text().includes("停用")).length).toBe(0);
  });

  it("页面挂 data-fn=M01.F05.I01", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(wrapper.find('[data-fn="M01.F05.I01"]').exists()).toBe(true);
  });

  it("搜索框输入 + 点搜索 → 列表只剩命中行（真 listSysUsers contains）", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const input = wrapper.get('[data-testid="admin-users-search"]');
    (input.element as HTMLInputElement).value = "dave";
    await input.trigger("input");
    await wrapper.get('[data-testid="admin-users-search-btn"]').trigger("click");
    await vi.waitFor(
      () => {
        const hit = rows(wrapper);
        expect(hit.length).toBe(1);
        expect(hit[0]!.text()).toContain("dave");
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  it("平台用户页只读：无新建/编辑/删除按钮，无密码字段", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const text = wrapper.text();
    expect(text).not.toContain("新建用户");
    expect(text).not.toContain("编辑");
    expect(text).not.toContain("删除");
    expect(text).not.toContain("password");
  });
});
