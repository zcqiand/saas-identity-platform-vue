// M00.F05 — tenant-scoped 租户应用列表
// REQ-2026-038 vue 回放 T5：镜像 saas-react tests/integration/tenant-applications-list.test.tsx
// （真链路；批14 + 第三批：卡片标题 租户应用列表、客户端 ID 在前且定宽、
// 界面去英文 Client ID → 客户端 ID；取消订阅确认标题用应用名称）。
// 种子每租户带一行 lab-management 订阅（shared seed-db.mjs §6）→ erp 行由本文件
// 第一个用例真 POST 承载（globalSetup 每轮 TRUNCATE+重灌自愈）。nextjs list 无
// ORDER BY（PG 物理序，种子行在前新插行在后）——断言/交互一律按内容寻址行，禁按位置取首行。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import axios from "axios";
import TenantApplicationsListPage from "../../src/pages/TenantApplicationsListPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { installRealChain, testToken, SEED } from "../helpers/real-chain";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook。
vi.mock(
  "../../src/api/endpoints/tenant-applications/tenant-applications",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../src/api/endpoints/tenant-applications/tenant-applications")
    >()),
  }),
);
vi.mock("../../src/api/endpoints/admin-clients/admin-clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-clients/admin-clients")>()),
}));
vi.mock("../../src/api/endpoints/admin-tenants/admin-tenants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/admin-tenants/admin-tenants")>()),
}));

installHttpClient(() => testToken());

enableAutoUnmount(afterEach);

beforeEach(() => {
  localStorage.clear();
});

const TENANT_ID = SEED.tenants[0]!.id;
const APPS_PATH = `/api/v1/tenants/${TENANT_ID}/applications`;
const authHeaders = (): Record<string, string> => ({
  Authorization: `Bearer ${testToken()}`,
});

/** 防御性清扫：saas-console 订阅残留先删（本文件首轮 POST 失败重跑时防 409）。 */
async function purgeSaasConsoleSubscription(): Promise<void> {
  try {
    const res = await axios.get<{ items: Array<{ clientId: string }> }>(APPS_PATH, {
      headers: authHeaders(),
    });
    for (const row of res.data.items) {
      if (row.clientId === "saas-console") {
        await axios.delete(`${APPS_PATH}/saas-console`, { headers: authHeaders() });
      }
    }
  } catch (e) {
    console.warn("[tenant-applications] 残留订阅清扫失败（下轮重灌自愈）", e);
  }
}

async function mountPage() {
  installRealChain();
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/tenants/:tenantId/applications", component: TenantApplicationsListPage },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  router.push(`/tenants/${TENANT_ID}/applications`);
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(TenantApplicationsListPage, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [VueQueryPlugin, { queryClient }]] },
  });
}

function rows(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="tenant-app-row"]');
}

async function waitRows(wrapper: ReturnType<typeof mount>, min = 1) {
  await vi.waitFor(
    () => {
      expect(rows(wrapper).length).toBeGreaterThanOrEqual(min);
    },
    { timeout: 20_000, interval: 250 },
  );
}

describe("M00.F05 租户应用", () => {
  it("订阅应用：弹窗标签 客户端 ID，真 POST 落库后 saas-console 订阅行出现（appName 解析；2026-12-28 人裁 erp/crm 剔除后唯一可订阅目标）", async () => {
    await purgeSaasConsoleSubscription();
    const wrapper = await mountPage();
    await wrapper.find('[data-fn="M00.F05.I02"]').trigger("click");
    await vi.waitFor(
      () => {
        expect(document.querySelector('[role="dialog"]')).toBeTruthy();
      },
      { timeout: 10_000, interval: 250 },
    );
    const dlg = document.querySelector('[role="dialog"]')!;
    expect(dlg.textContent).toContain("客户端 ID");
    expect(dlg.textContent).not.toContain("Client ID");
    const clientInput = dlg.querySelector<HTMLInputElement>("#crud-field-clientId");
    expect(clientInput).toBeTruthy();
    clientInput!.value = "saas-console";
    clientInput!.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(
      () => {
        const submit = dlg.querySelector('button[data-fn="crud.submit"]') as HTMLButtonElement;
        expect(submit).toBeTruthy();
        return submit;
      },
      { timeout: 10_000, interval: 250 },
    );
    (dlg.querySelector('button[data-fn="crud.submit"]') as HTMLButtonElement).click();
    // 真 POST 落库 + refetch：saas-console 订阅行出现（appName 解析自 adminClients）
    await vi.waitFor(
      () => {
        const hit = rows(wrapper).find((r) => r.text().includes("SaaS 控制台"));
        expect(hit).toBeTruthy();
      },
      { timeout: 20_000, interval: 500 },
    );
  }, 30_000);

  // 2026-12-06 人裁（页面单标题收口第二批）：卡片级「租户应用列表 (N)」复述
  // 标题退役——页头 h1 已是「租户应用」；旧名 应用订阅列表 仍禁
  it("无卡片级复述标题，仍不叫 应用订阅列表", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(/租户应用列表/.test(wrapper.text()), "卡片级复述标题应退役").toBe(false);
    expect(wrapper.text()).not.toContain("应用订阅列表");
  }, 30_000);

  // 2026-11-04 人工测试反馈：客户端 ID 在前且定宽，应用名称吃剩余；第三批去英文
  it("表头列序 客户端ID→应用名称→状态→到期时间→操作，且三列定宽", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    const headers = wrapper.findAll("th");
    expect(headers.map((h) => h.text())).toEqual([
      "客户端 ID",
      "应用名称",
      "状态",
      "到期时间",
      "操作",
    ]);
    expect(wrapper.text()).not.toContain("Client ID");
    const [clientIdTh, appTh, statusTh, expireTh] = headers;
    expect(clientIdTh!.classes().join(" ")).toMatch(/w-\d+/);
    expect(statusTh!.classes().join(" ")).toMatch(/w-\d+/);
    expect(expireTh!.classes().join(" ")).toMatch(/w-\d+/);
    expect(appTh!.classes().join(" ")).not.toMatch(/w-\d+/);
  }, 30_000);

  // 2026-11-04 人工测试反馈：取消订阅确认标题用应用名称（不再裸 clientId）
  // 确认弹窗走 ConfirmDialog（reka AlertDialogContent）→ role="alertdialog"
  // （CrudDialog 的 DialogContent 才是 role="dialog"，订阅用例查的是它）
  it("取消订阅确认弹窗标题显示应用名称「SaaS 控制台」", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    // 按内容寻址 saas-console 行（上条订阅用例留下的订阅）再点它自己的取消订阅
    // 按钮（首行是种子 lab-management——list 无 ORDER BY，按位置取首行会随
    // 物理序漂移，两连红实锤后改内容锚）
    const scRow = rows(wrapper).find((r) => r.text().includes("SaaS 控制台"));
    expect(scRow, "saas-console 订阅行在列").toBeTruthy();
    await scRow!.find('[data-fn="M00.F05.I04"]').trigger("click");
    await vi.waitFor(
      () => {
        expect(document.querySelector('[role="alertdialog"]')).toBeTruthy();
      },
      { timeout: 10_000, interval: 250 },
    );
    const dlg = document.querySelector('[role="alertdialog"]')!;
    expect(dlg.textContent).toContain("取消订阅「SaaS 控制台」");
  }, 30_000);

  // 镜像 nextjs e4ff544（2026-12-06 人裁）：页面单标题——租户上下文复述副标题退役
  it("页面单标题：不渲染「X 的应用订阅」副标题", async () => {
    const wrapper = await mountPage();
    await waitRows(wrapper);
    expect(/的应用订阅/.test(wrapper.text())).toBe(false);
  });
});
