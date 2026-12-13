// OAuth 回跳接线钉——LoginPage 四处回跳构造统一走 buildSsoReturnUrl，
// 切换器选择以 ?backend=<key> 随跳传给 RP（2026-12-13 人裁 1.C-5 镜像波）。
//
// 接线断言走 RFC 6749 §4.1.2 已登录自动回跳路径（onMounted 即赋值）：mount 即
// window.location.href 赋值，零网络依赖——不碰真链/authorize，只钉 URL 构造面。
// href Proxy / mountWithProviders 手法镜像 tests/integration/login.test.ts。
// 切换器面不挂功能 ID（1.A⑯ 人裁先例：dev 诊断工具）；测试标题不带功能 ID 字面。
import { describe, expect, it, vi, afterEach } from "vitest";
import { mountWithProviders } from "../helper";
import LoginPage from "../../src/pages/LoginPage.vue";

vi.mock("vue-sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}));

// jsdom window.location.href 只读 — Proxy 拦截赋值（login.test.ts 同款手法）。
function interceptLocationHref(): { assigned: () => string; restore: () => void } {
  const original = window.location;
  let assignedHref = "";
  Object.defineProperty(window, "location", {
    configurable: true,
    get() {
      return new Proxy(original, {
        set(target, prop, value) {
          if (prop === "href") {
            assignedHref = String(value);
            return true;
          }
          return Reflect.set(target, prop, value);
        },
      });
    },
  });
  return {
    assigned: () => assignedHref,
    restore: () =>
      Object.defineProperty(window, "location", {
        configurable: true,
        value: original,
      }),
  };
}

const OAUTH_URL =
  "/login?code=auth-code-1&redirect_uri=https%3A%2F%2Flab-vue.xiangru.uk%2Flogin&state=xyz";

afterEach(() => {
  window.history.replaceState({}, "", "/login");
});

describe("OAuth 回跳带 backend 参数（发送端接线）", () => {
  it("code 回跳路径：assigned href 含 code/state 且未选择时带 backend=nextjs", async () => {
    const loc = interceptLocationHref();
    try {
      window.history.replaceState({}, "", OAUTH_URL);
      mountWithProviders(LoginPage, { router: { initialRoute: OAUTH_URL } });
      // 已登录自动回跳（onMounted）mount 即赋值，无需登录
      await vi.waitFor(() => expect(loc.assigned()).toBeTruthy());
      const url = new URL(loc.assigned());
      expect(url.origin + url.pathname).toBe("https://lab-vue.xiangru.uk/login");
      expect(url.searchParams.get("code")).toBe("auth-code-1");
      expect(url.searchParams.get("state")).toBe("xyz");
      expect(url.searchParams.get("backend")).toBe("nextjs");
    } finally {
      loc.restore();
    }
  });

  it("切换器选 aspnetcore → assigned href 带 backend=aspnetcore", async () => {
    const loc = interceptLocationHref();
    try {
      localStorage.setItem("saas.api.backend", "aspnetcore");
      window.history.replaceState({}, "", OAUTH_URL);
      // VTU mount 默认挂分离 div（不进 document.body）——渲染 sanity 走 wrapper.find
      const wrapper = mountWithProviders(LoginPage, { router: { initialRoute: OAUTH_URL } });
      await vi.waitFor(() => expect(loc.assigned()).toBeTruthy());
      const url = new URL(loc.assigned());
      expect(url.searchParams.get("backend")).toBe("aspnetcore");
      expect(url.searchParams.get("code")).toBe("auth-code-1");
      // 渲染 sanity：登录表单在（本路径不触发提交/网络）
      expect(wrapper.find('input[id="username"]').exists()).toBe(true);
    } finally {
      loc.restore();
    }
  });
});
