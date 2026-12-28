// M00.F04 — 角色菜单授权（下钻页 /tenants/:tenantId/roles/:roleId/menus）
// REQ-2026-038 vue 回放 T5：镜像 saas-react tests/integration/role-menu-grant.test.tsx
// （真链路直连 nextjs :5101；批14/15/19/20：描述=角色 角色名（代码）不出 roleId、
// 树形显示、页内应用下拉移除、只显示当前应用菜单、摘要卡片删除；
// 425c06d 终审 Important：save() 唯一 toast 面，测试钉 toast 恰 1 次）。
//
// 隔离纪律（react 同款）：beforeEach 用真 API 造 TEST- 前缀临时角色，把 acme
// admin 的种子授权集灌进临时角色（只写 TEST- 行），afterEach 按前缀清扫
// （role 删除级联清 sys_role_menu），全程零触碰种子行。
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import axios from "axios";
import RoleMenuGrantPage from "../../src/pages/RoleMenuGrantPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import {
  installRealChain,
  testToken,
  SEED,
  acmeAdminGrantCount,
  acmeRoleIdByCode,
  menusByAppCode,
} from "../helpers/real-chain";

// 终审 Important 修复钉面：保存成功/失败 toast 恰 1 次（save() 是唯一 toast 面）。
const { toastSuccess, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("vue-sonner", () => ({ toast: { success: toastSuccess, error: toastError } }));

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook。
vi.mock("../../src/api/endpoints/tenant-roles/tenant-roles", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/tenant-roles/tenant-roles")>()),
}));
vi.mock("../../src/api/endpoints/tenant-role-menus/tenant-role-menus", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../src/api/endpoints/tenant-role-menus/tenant-role-menus")
  >()),
}));
vi.mock("../../src/api/endpoints/client-menus/client-menus", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/client-menus/client-menus")>()),
}));
vi.mock("../../src/api/endpoints/admin-clients/admin-clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-clients/admin-clients")>()),
}));

installHttpClient(() => testToken());

const TENANT_ID = SEED.tenants[0]!.id;
const ROLES_PATH = `/api/v1/tenants/${TENANT_ID}/roles`;
const ROLE_CODE_PREFIX = "TEST-";

/** beforeEach 造的临时角色 id，本文件用例串行消费（vitest 文件内顺序执行）。 */
let testRoleId = "";

const authHeaders = (): Record<string, string> => ({
  Authorization: `Bearer ${testToken()}`,
});

const seedGrant = (): string[] => {
  const adminRoleId = acmeRoleIdByCode("admin");
  const grant = SEED.roleMenus.find((g) => g.roleId === adminRoleId);
  if (!grant) throw new Error("seeds 缺 acme admin 的 sys_role_menu 行——种子契约漂移");
  return [...grant.menuIds];
};

/** 真 API 造 TEST- 前缀临时角色（roleCode 带随机尾，避开唯一键与残留行）。 */
async function createTestRole(): Promise<string> {
  const res = await axios.post<{ id: string }>(
    ROLES_PATH,
    {
      clientId: "lab-management",
      roleCode: `${ROLE_CODE_PREFIX}${Math.random().toString(36).slice(2, 10)}`,
      roleName: "P2 授权页临时角色",
    },
    { headers: authHeaders() },
  );
  if (!res.data?.id)
    throw new Error(`造 TEST- 角色失败：POST ${ROLES_PATH} 无 id（${res.status}）`);
  return res.data.id;
}

/** 按前缀清扫本租户全部 TEST- 角色（幂等；连上次失败遗留的一并清）。 */
async function purgeTestRoles(): Promise<void> {
  const res = await axios.get<{ items: Array<{ id: string; roleCode: string }> }>(ROLES_PATH, {
    headers: authHeaders(),
    params: { page: 0, pageSize: 100 },
  });
  for (const role of res.data.items) {
    if (role.roleCode.startsWith(ROLE_CODE_PREFIX)) {
      await axios.delete(`${ROLES_PATH}/${role.id}`, { headers: authHeaders() });
    }
  }
}

/** dev server 端点冷编译偶发 404（react 仓同款指纹：「CI 冷机上端点首次编译也
 * 落在先跑的用例上」，本文件头注）——只对 404 重试×3（间隔 500ms）；其余状态码
 * 立即抛（真断言红不掩盖）。 */
async function with404Retry<T>(fn: () => Promise<T>): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      const status = (e as { response?: { status?: number } }).response?.status;
      if (status !== 404 || attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw lastErr;
}

async function putGrantWithRetry(roleId: string, menuIds: string[]): Promise<void> {
  const url = `${ROLES_PATH}/${roleId}/menus`;
  await with404Retry(() =>
    axios.put(url, { menuIds }, { headers: authHeaders(), params: { clientId: "" } }),
  );
}

/** 角色详情路由预热（CI 4 连红根修 2026-12-06）：beforeEach 只热了 POST /roles
 * （集合）与 PUT /menus（授权路由），页面挂载首发的 GET /roles/{roleId}（详情
 * 路由）在 CI 冷机是全 run 首次命中→冷编译 404→页面 roleQ retry:false 直接死在
 * 错误态→页头永远渲染「…」占位（CI run 47600100858 起四连红实录：expected
 * '角色 …（…）…' to contain 'P2 授权页临时角色'；本地 dev server 常温全绿）。
 * 挂载前先真 GET 一次把详情路由编译热。 */
async function warmRoleDetailRoute(roleId: string): Promise<void> {
  await with404Retry(() =>
    axios.get(`${ROLES_PATH}/${roleId}`, {
      headers: authHeaders(),
      params: { clientId: "" },
    }),
  );
}

beforeEach(async () => {
  localStorage.clear();
  installRealChain();
  testRoleId = await createTestRole();
  // 把 acme admin 的种子授权集灌进临时角色（只写 TEST- 行）：初始勾选数断言
  // 继续锚种子契约值（acmeAdminGrantCount），而状态承载不借种子角色
  await putGrantWithRetry(testRoleId, seedGrant());
  await warmRoleDetailRoute(testRoleId);
}, 60_000);

// TEST- 行清扫：失败不掩盖用例结果——TEST- 行只污染 scratch 库，globalSetup
// 下轮 TRUNCATE+重灌自愈
afterEach(async () => {
  try {
    await purgeTestRoles();
  } catch (e) {
    console.warn("[role-menu-grant] TEST- 角色清扫失败（下轮重灌自愈）", e);
  }
});

enableAutoUnmount(afterEach);

async function mountGrant() {
  const roleId = testRoleId;
  if (!roleId) throw new Error("fail-fast: TEST- 角色 id 缺失——beforeEach 造角失败？");
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/tenants/:tenantId/roles/:roleId/menus", component: RoleMenuGrantPage },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  router.push(`/tenants/${TENANT_ID}/roles/${roleId}/menus`);
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  qc = queryClient; // 覆盖式 watch 钉面用（本文件串行，最后挂载者的 client 即当前）
  return mount(RoleMenuGrantPage, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [VueQueryPlugin, { queryClient }]] },
  });
}

/** 最近一次 mountGrant 的 queryClient——invalidate 驱动 grant 真重到达用。 */
let qc: QueryClient = null!;

function grantRows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="menu-grant-row"]');
}

async function waitRows(wrapper: ReturnType<typeof mount>, n: number) {
  await vi.waitFor(
    () => {
      expect(grantRows(wrapper).length).toBe(n);
    },
    { timeout: 20_000, interval: 250 },
  );
}

function saveBtn(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll("button").find((b) => b.attributes("data-fn") === "M00.F04.I03")!;
}

describe("M00.F04 角色菜单授权", () => {
  // 镜像 nextjs 批 14：描述 = 角色 角色名（代码）；不出 UUID 前缀，不渲染租户段
  it("页头描述显示 角色名（roleCode），不出 roleId 与租户段", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    expect(wrapper.text()).toContain("角色菜单授权");
    expect(wrapper.text()).toContain("P2 授权页临时角色");
    expect(wrapper.text()).toMatch(/（TEST-/);
    expect(wrapper.text()).not.toContain(testRoleId.slice(0, 8));
  }, 30_000);

  // 镜像 nextjs 批 19/20：页内应用下拉移除、摘要卡片删除；只显示当前应用
  // （selection store 默认 lab-management）的菜单
  it("只显示当前应用的菜单，无授权摘要卡片", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    expect(wrapper.find('[data-testid="role-grant-app-select"]').exists()).toBe(false);
    expect(grantRows(wrapper).length).toBe(menusByAppCode("lab-management").length);
    expect(wrapper.text()).not.toContain("当前授权摘要");
  }, 30_000);

  // 镜像 nextjs 批 15：菜单树形显示——父在前、子缩进（data-depth）
  it("菜单按树形渲染：顶级 depth 0，子菜单 depth 1 且排其父之后", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    const rowList = grantRows(wrapper);
    expect(rowList[0]!.attributes("data-depth")).toBe("0");
    const childIdx = rowList.findIndex((r) => r.attributes("data-depth") === "1");
    expect(childIdx).toBeGreaterThan(0);
    let parentIdx = -1;
    for (let i = 0; i < childIdx; i++) {
      if (rowList[i]!.attributes("data-depth") === "0") parentIdx = i;
    }
    expect(parentIdx).toBeGreaterThan(-1);
    expect(parentIdx).toBeLessThan(childIdx);
  }, 30_000);

  // 镜像 nextjs 批 20：头部应用切换器选中项即数据源——2026-12-28 人裁 erp/crm
  // 剔除后切应用用例改锚 saas-console（种子无菜单）空态。
  it("跟随头部应用切换器：选中 saas-console 时渲染空态且不含 lab 菜单行", async () => {
    localStorage.setItem(
      "saas.selected.app",
      JSON.stringify({ id: "saas-console", name: "SaaS 控制台" }),
    );
    try {
      const wrapper = await mountGrant();
      await vi.waitFor(
        () => {
          expect(wrapper.text()).toContain("该应用暂无菜单");
          expect(grantRows(wrapper).length).toBe(0);
        },
        { timeout: 20_000, interval: 250 },
      );
      const labFirst = menusByAppCode("lab-management")[0]!;
      expect(wrapper.text()).not.toContain(labFirst.title);
    } finally {
      localStorage.clear();
    }
  }, 30_000);

  // 已授权勾选保持：checkbox 状态反映真授权集。对 TEST- 角色第二次 PUT 只授
  // 1 项（仍只写 TEST- 行），再断言勾选/不勾各一。
  it("已授权菜单 checkbox 勾选，未授权菜单不勾", async () => {
    const labMenus = menusByAppCode("lab-management");
    const onlyGranted = labMenus[0]!;
    await axios.put(
      `${ROLES_PATH}/${testRoleId}/menus`,
      { menuIds: [onlyGranted.id] },
      { headers: authHeaders(), params: { clientId: "" } },
    );
    const wrapper = await mountGrant();
    await waitRows(wrapper, labMenus.length);
    const rowList = grantRows(wrapper);
    const checkedRow = rowList.find((r) => r.attributes("data-menu-id") === onlyGranted.id);
    const uncheckedRow = rowList.find((r) => r.attributes("data-menu-id") === labMenus[1]!.id);
    expect(checkedRow).toBeTruthy();
    expect(uncheckedRow).toBeTruthy();
    expect((checkedRow!.find('input[type="checkbox"]').element as HTMLInputElement).checked).toBe(
      true,
    );
    expect((uncheckedRow!.find('input[type="checkbox"]').element as HTMLInputElement).checked).toBe(
      false,
    );
  }, 30_000);

  it("清空按钮挂 data-fn=M00.F04.I04", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    expect(wrapper.findAll("button").some((b) => b.attributes("data-fn") === "M00.F04.I04")).toBe(
      true,
    );
  }, 30_000);

  it("保存按钮初始显示预灌授权数「保存 (N)」（锚种子授权集规模）", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    await vi.waitFor(
      () => {
        expect(saveBtn(wrapper).text()).toBe(`保存 (${acmeAdminGrantCount()})`);
      },
      { timeout: 20_000, interval: 250 },
    );
  }, 30_000);

  it("清空按钮把保存按钮数字归零", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    const clearBtn = wrapper
      .findAll("button")
      .find((b) => b.attributes("data-fn") === "M00.F04.I04")!;
    await clearBtn.trigger("click");
    await vi.waitFor(() => {
      expect(saveBtn(wrapper).text()).toBe("保存 (0)");
    });
  }, 30_000);

  // 2026-12-06 人裁 bug 修复家族形回放（react c8d9ed7 / nextjs 88dc3f4 同款钉面）：
  // 用户清空后 grant 数据（重）到达不得冲掉编辑。vue 页 grant 未落地时整页
  // PageLoading 挡交互，故不走 react 的在途门——改 invalidateQueries 驱动真链路
  // refetch 确定性重到达；覆盖式 watch（data 换对象即整组重置）会把计数冲回 N。
  it("清空后 grant 数据重到达不冲掉用户清空（覆盖式 watch 钉面）", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    await vi.waitFor(
      () => {
        expect(saveBtn(wrapper).text()).toBe(`保存 (${acmeAdminGrantCount()})`);
      },
      { timeout: 20_000, interval: 250 },
    );
    const clearBtn = wrapper
      .findAll("button")
      .find((b) => b.attributes("data-fn") === "M00.F04.I04")!;
    await clearBtn.trigger("click");
    await vi.waitFor(() => {
      expect(saveBtn(wrapper).text()).toBe("保存 (0)");
    });
    await qc.invalidateQueries();
    await vi.waitFor(
      () => {
        expect(qc.isFetching()).toBe(0);
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(saveBtn(wrapper).text()).toBe("保存 (0)");
  }, 60_000);

  // 终审 Important：保存成功 toast 恰 1 次——save() 是唯一 toast 面。
  it("保存成功后成功 toast 恰好弹一次「菜单授权已保存」", async () => {
    const wrapper = await mountGrant();
    await waitRows(wrapper, menusByAppCode("lab-management").length);
    await vi.waitFor(
      () => {
        expect(saveBtn(wrapper).text()).toBe(`保存 (${acmeAdminGrantCount()})`);
      },
      { timeout: 20_000, interval: 250 },
    );
    await saveBtn(wrapper).trigger("click");
    await vi.waitFor(
      () => {
        expect(toastSuccess).toHaveBeenCalledWith("菜单授权已保存");
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(toastSuccess.mock.calls.filter((c) => c[0] === "菜单授权已保存")).toHaveLength(1);
  }, 30_000);

  it("勾选未授权菜单后保存：真 PUT 落库（读回验证，TEST- 行承载）", async () => {
    // 2026-12-28 人裁 erp/crm 剔除后「预灌授权外的 erp 菜单」不复存在——改 lab
    // 页面部分授权：TEST- 角色重灌 seedGrant 去掉一个 lab 菜单，勾回该项即
    // 未授权菜单勾选→保存路径（默认应用 lab-management，无需切应用）。
    const grant = seedGrant();
    const labMenus = menusByAppCode("lab-management");
    const target = labMenus.find((m) => grant.includes(m.id))!;
    const partial = grant.filter((id) => id !== target.id);
    expect(partial.length).toBe(grant.length - 1);
    await axios.put(
      `${ROLES_PATH}/${testRoleId}/menus`,
      { menuIds: partial },
      { headers: authHeaders(), params: { clientId: "" } },
    );
    const wrapper = await mountGrant();
    await waitRows(wrapper, labMenus.length);
    await vi.waitFor(
      () => {
        expect(saveBtn(wrapper).text()).toBe(`保存 (${partial.length})`);
      },
      { timeout: 20_000, interval: 250 },
    );
    const row = grantRows(wrapper).find((r) => r.attributes("data-menu-id") === target.id)!;
    expect(row).toBeTruthy();
    await row.find('input[type="checkbox"]').setValue(true);
    await vi.waitFor(() => {
      expect(saveBtn(wrapper).text()).toBe(`保存 (${partial.length + 1})`);
    });
    await saveBtn(wrapper).trigger("click");
    // 真 PUT 后读回：授权集含目标菜单（轮询窗口给足）
    await vi.waitFor(
      async () => {
        const res = await axios.get<{ menuIds: string[] }>(`${ROLES_PATH}/${testRoleId}/menus`, {
          headers: authHeaders(),
          params: { clientId: "" },
        });
        expect(res.data.menuIds).toContain(target.id);
        expect(res.data.menuIds.length).toBe(partial.length + 1);
      },
      { timeout: 45_000, interval: 1000 },
    );
    localStorage.clear();
  }, 60_000);
});
