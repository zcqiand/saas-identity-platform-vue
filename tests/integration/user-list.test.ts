// 成员管理页真链路测试（tenant-scoped 用户列表；REQ-2026-038 镜像批——
// 添加成员改搜索选人直建，与 saas-react tests/integration/user-list.test.tsx
// 语义对称，断言形状照 react 版逐条适配 vue-stack dom 面）。
//
// 基建：setup.ts 对 endpoints 的 hook mock 是全局的，真链路用例在本文件用
// vi.mock(importOriginal) 恢复真实生成 hook（注册晚于 setup，本文件内覆盖）；
// axios 拦截器（baseURL + Bearer）由本文件自装一次（main.ts bootstrap 不跑）；
// jsdom url 与 :5101 同源（vitest.config environmentOptions）。
//
// 断言锚 saas-shared seeds（tenant1 = tenants[0] 共 3 名成员：alice/bob active、
// carol invited——seeds/tenant_member.json c…001~003；禁止硬编码易变业务值）。
// it() 标题不带功能 ID 字面（fnReporter 泄漏禁令）；UI 锚由页面 data-fn 属性承载。
import { afterEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createRouter, createMemoryHistory } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import UserListPage from "../../src/pages/UserListPage.vue";
import { installHttpClient } from "../../src/api/http-client";
import { SEED, installRealChain, testToken } from "../helpers/real-chain";

// 真链路：恢复 setup.ts 全局 mock 盖掉的 orval 生成 hook（tenant-members/tenant-roles）。
vi.mock("../../src/api/endpoints/tenant-members/tenant-members", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../src/api/endpoints/tenant-members/tenant-members")
  >()),
}));
vi.mock("../../src/api/endpoints/tenant-roles/tenant-roles", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/api/endpoints/tenant-roles/tenant-roles")>()),
}));

// axios 桥（每文件进程一次性，不重复装——拦截器叠链教训在册）：baseURL 走 env
// 空串（jsdom 同源 :5101），token 取 globalSetup 铸的 TEST_TOKEN。
installHttpClient(() => testToken());

enableAutoUnmount(afterEach);

// reka 弹层（添加成员 Dialog/ConfirmDialog/详情 Dialog）走 DialogPortal → document.body；
// teleport: false = 关 stub 渲染真 teleport（仓内既有配方），断言/交互全走 document.body。
async function mountPage() {
  installRealChain();
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/tenants/:tenantId/members", component: UserListPage },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  router.push(`/tenants/${SEED.tenants[0].id}/members`);
  await router.isReady();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return mount(UserListPage, {
    attachTo: document.body,
    global: {
      plugins: [pinia, router, [VueQueryPlugin, { queryClient }]],
      stubs: { teleport: false },
    },
  });
}

// ———— document.body 查询/交互 helpers（portal 内容不进 wrapper）————

function rows(): HTMLElement[] {
  return [...document.body.querySelectorAll('[data-testid="user-row"]')] as HTMLElement[];
}

function rowByText(text: string): HTMLElement {
  const hit = rows().find((r) => r.textContent?.includes(text));
  if (!hit) throw new Error(`找不到含「${text}」的 user-row（现 ${rows().length} 行）`);
  return hit;
}

function bodyButton(text: string): HTMLButtonElement {
  const hit = [...document.body.querySelectorAll("button")].find(
    (b) => b.textContent?.trim() === text,
  );
  if (!hit) throw new Error(`document.body 里找不到按钮「${text}」`);
  return hit;
}

function clickButton(text: string): void {
  bodyButton(text).dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

/** 等按钮出现再点（弹层 teleport 挂载是异步的，紧跟触发后的同步点查不到）。 */
async function clickButtonWhen(text: string): Promise<void> {
  await vi.waitFor(
    () => {
      const btn = [...document.body.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === text,
      );
      expect(btn).toBeTruthy();
      btn!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    },
    { timeout: 20_000, interval: 250 },
  );
}

/** 按 data-testid 寻址再点（终审 Minor：文案寻址在改文案时静默落空，testid 锚住确认路径）。 */
async function clickTestidWhen(testid: string): Promise<void> {
  await vi.waitFor(
    () => {
      const el = document.querySelector(`[data-testid="${testid}"]`) as HTMLButtonElement | null;
      expect(el).toBeTruthy();
      el!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    },
    { timeout: 20_000, interval: 250 },
  );
}

function setInput(id: string, value: string): void {
  const el = document.getElementById(id) as HTMLInputElement | null;
  if (!el) throw new Error(`document.body 里找不到 #${id}`);
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function setTestidInput(testid: string, value: string): void {
  const el = document.querySelector(`[data-testid="${testid}"]`) as HTMLInputElement | null;
  if (!el) throw new Error(`document.body 里找不到 [data-testid="${testid}"]`);
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function selectByAriaLabel(label: string, value: string): void {
  const el = document.querySelector(`select[aria-label="${label}"]`) as HTMLSelectElement | null;
  if (!el) throw new Error(`document.body 里找不到 select[aria-label="${label}"]`);
  el.value = value;
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

async function waitRows(min = 1): Promise<void> {
  await vi.waitFor(
    () => {
      expect(rows().length).toBeGreaterThanOrEqual(min);
    },
    { timeout: 20_000, interval: 250 },
  );
}

function seedUserId(username: string): string {
  const hit = SEED.users.find((u) => u.username === username);
  if (!hit) throw new Error(`种子 sys_user 里找不到 ${username}`);
  return hit.id;
}

describe("M01.F01 用户管理（tenant-scoped，真链路）", () => {
  it("渲染用户列表，添加成员按钮挂创建锚", async () => {
    await mountPage();
    await waitRows();
    expect(document.body.querySelector('button[data-fn="M01.F04.I03"]')).toBeTruthy();
  });
});

describe("成员管理页（tenant-scoped 用户列表，真链路）", () => {
  it("渲染种子成员行：alice / bob 在列", async () => {
    await mountPage();
    await waitRows();
    const text = rows()
      .map((r) => r.textContent)
      .join("|");
    expect(text).toContain("alice");
    expect(text).toContain("bob");
  });

  it("状态过滤 invited：只剩种子里的已邀请成员行", async () => {
    await mountPage();
    await waitRows();
    selectByAriaLabel("状态过滤", "invited");
    // 种子：tenant1 的 invited 成员恰 1 行（c…003 → user b…003 carol = SEED.users[2]）
    await vi.waitFor(
      () => {
        expect(rows().length).toBe(1);
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(rows()[0]!.textContent).toContain(SEED.users[2]!.username);
  });

  it("每页 2 条分页：翻到第 2 页页码指示更新", async () => {
    await mountPage();
    await waitRows();
    selectByAriaLabel("每页", "2");
    await vi.waitFor(
      () => {
        expect(rows().length).toBe(2);
      },
      { timeout: 20_000, interval: 250 },
    );
    clickButton("下一页");
    await vi.waitFor(
      () => {
        expect(
          document.body.querySelector('[data-testid="user-page-indicator"]')?.textContent,
        ).toContain("第 2 页");
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  it("行内详情弹层：展示邮箱与角色码完整信息", async () => {
    await mountPage();
    await waitRows();
    const aliceRow = rowByText("alice");
    const detailBtn = [...aliceRow.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "详情",
    );
    expect(detailBtn).toBeTruthy();
    detailBtn!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const dlg = await vi.waitFor(
      () => {
        const el = document.body.querySelector('[data-testid="member-detail-dialog"]');
        expect(el).toBeTruthy();
        return el as HTMLElement;
      },
      { timeout: 20_000, interval: 250 },
    );
    // 种子：alice roleIds=[a…001] → rolesQ 映射出 roleCode admin
    await vi.waitFor(
      () => {
        expect(dlg.textContent).toContain("admin");
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(dlg.textContent).toContain("alice");
    expect(dlg.textContent).toContain("alice@acme.io");
  });

  // 批 18（2026-11-05 人裁，REQ-2026-038 镜像 nextjs）：添加成员改搜索选人（不创建
  // 用户）——替代原「创建成员并勾选 admin 角色」用例（创建表单随本批退役）。
  // 弹窗无表单字段、搜索框 placeholder、无 password/username 输入面。
  it("添加成员弹窗为搜索选人：有搜索框，无密码/用户名表单字段", async () => {
    await mountPage();
    await waitRows();
    clickButton("添加成员");
    await vi.waitFor(
      () => {
        expect(document.querySelector('[data-testid="member-search-input"]')).toBeTruthy();
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(
      [...document.body.querySelectorAll("label")].some((l) => l.textContent?.includes("初始密码")),
    ).toBe(false);
    expect(
      [...document.body.querySelectorAll("label")].some((l) => l.textContent?.includes("用户名")),
    ).toBe(false);
    const input = document.querySelector('[data-testid="member-search-input"]') as HTMLInputElement;
    expect(input.getAttribute("placeholder")).toBe("输入用户名或邮箱搜索");
  });

  // 批 18 人裁语义（Review Focus 红线）：候选搜索空态文案——本页只添加已有用户，
  // 不创建新用户；文案改了语义就改了。
  it("候选搜索空态文案：未找到匹配用户（本页面只添加已有用户，不创建新用户）", async () => {
    await mountPage();
    await waitRows();
    clickButton("添加成员");
    await vi.waitFor(
      () => {
        expect(document.querySelector('[data-testid="member-search-input"]')).toBeTruthy();
      },
      { timeout: 20_000, interval: 250 },
    );
    setTestidInput("member-search-input", "no-such-user-zzz");
    await vi.waitFor(
      () => {
        expect(document.body.textContent).toContain(
          "未找到匹配用户（本页面只添加已有用户，不创建新用户）",
        );
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  // 种子锚：dave 是平台 sys_user（seeds/sys_user.json）但不在 tenant1 成员列表
  // ——搜索命中且可选；确认后真 POST /members（批 16 重建即复用语义）→ 行出现。
  it("搜索选人直建：搜索 dave 选中确认后新行出现", async () => {
    await mountPage();
    await waitRows();
    clickButton("添加成员");
    await vi.waitFor(
      () => {
        expect(document.querySelector('[data-testid="member-search-input"]')).toBeTruthy();
      },
      { timeout: 20_000, interval: 250 },
    );
    setTestidInput("member-search-input", "dave");
    const opt = await vi.waitFor(
      () => {
        const el = document.querySelector(
          `[data-testid="member-search-option[${seedUserId("dave")}]"]`,
        ) as HTMLButtonElement | null;
        expect(el).toBeTruthy();
        return el!;
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(opt.disabled).toBe(false);
    opt.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await clickTestidWhen("member-pick-confirm");
    // 确认 → 真 POST /members（批 16 重建即复用）→ refetch 异步出新行
    await vi.waitFor(
      () => {
        expect(rowByText("dave")).toBeTruthy();
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  // 已在租户判定：alice 在 tenant1 成员列表 → 候选置灰 + 「已在租户中」标注
  it("候选已在租户的置灰标「已在租户中」", async () => {
    await mountPage();
    await waitRows();
    clickButton("添加成员");
    const opt = await vi.waitFor(
      () => {
        const el = document.querySelector(
          `[data-testid="member-search-option[${seedUserId("alice")}]"]`,
        ) as HTMLButtonElement | null;
        expect(el).toBeTruthy();
        return el!;
      },
      { timeout: 20_000, interval: 250 },
    );
    expect(opt.disabled).toBe(true);
    expect(opt.textContent).toContain("已在租户中");
  });

  // 2026-12-06 人裁（页面单标题收口第二批）：卡片级「租户成员列表 (共 N 人)」
  // 复述标题退役——页头 h1 已是「租户成员」
  it("页头为租户成员、无卡片级复述标题、行按钮为移除成员", async () => {
    await mountPage();
    await waitRows();
    expect(document.body.textContent).not.toContain("用户管理");
    expect(document.querySelector('[data-testid="user-total"]'), "卡片级复述标题应退役").toBeNull();
    expect(document.body.textContent).not.toContain("租户成员列表");
    const removeBtns = [...document.body.querySelectorAll("button")].filter(
      (b) => b.textContent?.trim() === "移除成员",
    );
    expect(removeBtns.length).toBeGreaterThanOrEqual(1);
  });

  // 2026-11-04 人工测试反馈（批 11）：分配角色弹窗选项只显示角色名称，不含 roleCode
  it("分配角色弹窗选项只显示角色名称，不含 roleCode", async () => {
    await mountPage();
    await waitRows();
    const aliceRow = rowByText("alice");
    const grantBtn = [...aliceRow.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "分配角色",
    );
    expect(grantBtn).toBeTruthy();
    grantBtn!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const dlg = await vi.waitFor(
      () => {
        const el = document.body.querySelector('[role="dialog"]');
        expect(el).toBeTruthy();
        return el as HTMLElement;
      },
      { timeout: 20_000, interval: 250 },
    );
    // 种子角色名全量出现；roleCode 字面不再出现在选项里（roleCode span 已拆）
    for (const r of SEED.roles) {
      expect(dlg.textContent).toContain(r.roleName);
      expect(dlg.textContent).not.toContain(r.roleCode);
    }
  });

  // 2026-11-04 人工测试反馈（批 13）：成员状态只呈现 启用/停用——
  // 存量 invited（carol）徽章也只显示 停用，不再出现「已邀请」「暂停」字样
  it("成员状态只有 启用/停用：invited 存量显示 停用", async () => {
    await mountPage();
    const currentRows = await vi.waitFor(
      () => {
        expect(rows().length).toBeGreaterThanOrEqual(3);
        return rows();
      },
      { timeout: 20_000, interval: 250 },
    );
    // 断言收进行内：状态过滤下拉保留四态 option 不在断言面
    for (const r of currentRows) {
      expect(r.textContent).not.toContain("已邀请");
      expect(r.textContent).not.toContain("暂停");
    }
    // carol(invited) 徽章两态折叠显示 停用；alice 行徽章显示 启用
    expect(rowByText("carol").textContent).toContain("停用");
    expect(rowByText("alice").textContent).toContain("启用");
  });

  it("编辑成员：可改邮箱与手机号，弹窗无状态字段", async () => {
    await mountPage();
    await waitRows();
    const aliceRow = rowByText("alice");
    const editBtn = [...aliceRow.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "编辑",
    );
    expect(editBtn).toBeTruthy();
    editBtn!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.waitFor(
      () => {
        expect(document.getElementById("crud-field-email")).toBeTruthy();
      },
      { timeout: 20_000, interval: 250 },
    );
    expect((document.getElementById("crud-field-email") as HTMLInputElement).value).toBe(
      "alice@acme.io",
    );
    // 状态已从编辑弹窗移除（label 精确串「状态」不存在；「状态过滤」是 aria-label 不误中）
    expect(
      [...document.body.querySelectorAll("label")].some((l) => l.textContent?.trim() === "状态"),
    ).toBe(false);
    // 手机号字段存在（契约 UpdateSysUserRequest 全字段：email + mobile）
    expect(document.getElementById("crud-field-mobile")).toBeTruthy();
    setInput("crud-field-mobile", "13800000000");
    setInput("crud-field-email", "alice2@acme.io");
    clickButton("保存");
    await vi.waitFor(
      () => {
        expect(rowByText("alice").textContent).toContain("alice2@acme.io");
      },
      { timeout: 20_000, interval: 250 },
    );
    // 自清理：邮箱改回种子值还原共享 saas_test（2026-12-22 实付：本测试只改不还原，
    // 跑在其后的后端栈门 L4 吃脏数据——django /me 断言 alice@acme.io 假红）
    const restoredRow = rowByText("alice");
    [...restoredRow.querySelectorAll("button")]
      .find((b) => b.textContent?.trim() === "编辑")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.waitFor(() => expect(document.getElementById("crud-field-email")).toBeTruthy(), {
      timeout: 20_000,
      interval: 250,
    });
    // mobile 清不掉（页面语义 mobile 空串→undefined=不变更，react 镜像同注记），
    // 13800000000 残留属契约绑定良性残留（无断言依赖；前端门入口 global-setup 重灌自清）
    setInput("crud-field-email", "alice@acme.io");
    clickButton("保存");
    await vi.waitFor(
      () => {
        expect(rowByText("alice").textContent).toContain("alice@acme.io");
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  // 批 13 两态收敛：行内停用落 disabled（不再落 suspended=暂停），徽章显示 停用
  it("行内停用经确认后：状态徽标翻转为停用", async () => {
    await mountPage();
    await waitRows();
    const bobRow = rowByText("bob");
    const suspendBtn = [...bobRow.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "停用",
    );
    expect(suspendBtn).toBeTruthy();
    suspendBtn!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await clickButtonWhen("确认");
    await vi.waitFor(
      () => {
        expect(rowByText("bob").textContent).toContain("停用");
        expect(rowByText("bob").textContent).not.toContain("暂停");
      },
      { timeout: 20_000, interval: 250 },
    );
  });

  // 镜像 nextjs e4ff544（2026-12-06 人裁）：页面单标题——租户上下文复述副标题退役
  it("页面单标题：不渲染「X 的所有成员」副标题", async () => {
    const wrapper = await mountPage();
    await waitRows();
    expect(/的所有成员/.test(wrapper.text())).toBe(false);
  });
});
