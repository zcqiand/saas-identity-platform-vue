// 登录页六语切换（2026-12-26 镜像波，正典 saas-nextjs login-i18n.test.tsx）。
// 切换器面不挂功能 ID（1.A⑯ 先例）。默认 zh-CN，保持既有中文文案断言与选择器不变。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { mountWithProviders } from "../helper";
import LoginPage from "../../src/pages/LoginPage.vue";
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, setLocale } from "../../src/i18n";

const { loginMut, authorizeMut, toastError } = vi.hoisted(() => ({
  loginMut: { mutateAsync: vi.fn(), isPending: { value: false } },
  authorizeMut: { mutateAsync: vi.fn(), isPending: { value: false } },
  toastError: vi.fn(),
}));
vi.mock("../../src/api/endpoints/auth/auth", () => ({
  useSessionsLogin: () => loginMut,
}));
vi.mock("../../src/api/endpoints/oauth/oauth", () => ({
  useOAuthAuthorize: () => authorizeMut,
}));
vi.mock("vue-sonner", () => ({
  toast: { error: toastError, success: vi.fn() },
  Toaster: () => null,
}));

const mountOpts = { attachTo: document.body, global: { stubs: { teleport: false } } };

function languageTrigger(wrapper: ReturnType<typeof mountWithProviders>) {
  const root = wrapper.find('[data-testid="language-switcher"]');
  expect(root.exists()).toBe(true);
  return root.find("button");
}

async function pickLanguage(code: string) {
  const wrapper = mountWithProviders(LoginPage, mountOpts);
  await languageTrigger(wrapper).trigger("click", { button: 0, ctrlKey: false });
  const target = document.body.querySelector(
    `[data-testid="language-option-${code}"]`,
  ) as HTMLElement | null;
  expect(target).toBeTruthy();
  target!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flushPromises();
  return wrapper;
}

beforeEach(() => {
  loginMut.mutateAsync.mockReset();
  authorizeMut.mutateAsync.mockReset();
  toastError.mockReset();
  setLocale(DEFAULT_LOCALE);
  localStorage.clear();
  document.cookie = "saas_locale=; max-age=0; path=/";
  document.documentElement.lang = "zh-CN";
  window.history.replaceState({}, "", "/login");
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("登录页六语切换器", () => {
  it("默认 zh-CN：中文文案 + 切换器显示简体中文", () => {
    const wrapper = mountWithProviders(LoginPage);
    expect(wrapper.text()).toContain("SaaS 多租户多应用身份平台");
    expect(wrapper.find('label[for="username"]').text()).toBe("用户名");
    expect(wrapper.find('label[for="password"]').text()).toBe("密码");
    expect(wrapper.find('[data-testid="language-switcher"]').text()).toContain("简体中文");
    wrapper.unmount();
  });

  it("切到 English：标题/标签/按钮变英文，localStorage 持久化 + cookie + html lang=en", async () => {
    const wrapper = await pickLanguage("en");
    expect(wrapper.text()).toContain("SaaS Multi-Tenant Multi-App Identity Platform");
    expect(wrapper.find('label[for="username"]').text()).toBe("Username");
    expect(wrapper.find('label[for="password"]').text()).toBe("Password");
    expect(wrapper.find('button[type="submit"]').text()).toBe("Sign in");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
    expect(document.cookie).toContain("saas_locale=en");
    expect(document.documentElement.lang).toBe("en");
    expect(wrapper.find('[data-testid="language-switcher"]').text()).toContain("English");
    wrapper.unmount();
  });

  it("其余四语逐一切换都能渲染对应标题", async () => {
    const expected: Record<string, { title: string; name: string }> = {
      "zh-TW": { title: "SaaS 多租戶多應用身分平台", name: "繁體中文" },
      ja: {
        title: "SaaS マルチテナント・マルチアプリ ID プラットフォーム",
        name: "日本語",
      },
      de: {
        title: "SaaS Identity-Plattform für mehrere Mandanten und Apps",
        name: "Deutsch",
      },
      es: {
        title: "Plataforma de identidad SaaS multiinquilino y multiaplicación",
        name: "Español",
      },
    };
    for (const [code, { title, name }] of Object.entries(expected)) {
      const wrapper = await pickLanguage(code);
      expect(wrapper.text()).toContain(title);
      expect(wrapper.find('[data-testid="language-switcher"]').text()).toContain(name);
      wrapper.unmount();
      document.body.innerHTML = "";
    }
  });

  it("切到 English 后缺 clientId 的 toast 也走英文文案", async () => {
    vi.stubEnv("VITE_LOGIN_CLIENT_ID", "");
    const wrapper = await pickLanguage("en");
    await wrapper.find("form").trigger("submit");
    await vi.waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(String(toastError.mock.calls[0]?.[0])).toContain("Missing clientId");
    wrapper.unmount();
  });

  it("切到 English 后后端切换器菜单标题同步翻译", async () => {
    const wrapper = await pickLanguage("en");
    const badge = wrapper.find('[data-testid="backend-badge"]');
    await badge.find("button").trigger("click", { button: 0, ctrlKey: false });
    await flushPromises();
    // reka 菜单标签不是 menuitem 角色，直接查 portal 后 body 文本
    expect(document.body.textContent ?? "").toContain("Switch backend");
    wrapper.unmount();
  });

  it("URL 带 ?locale=ja → mount 应用日语并持久化", async () => {
    window.history.replaceState({}, "", "/login?client_id=cid-test&locale=ja");
    const wrapper = mountWithProviders(LoginPage);
    await vi.waitFor(() =>
      expect(wrapper.text()).toContain("SaaS マルチテナント・マルチアプリ ID プラットフォーム"),
    );
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ja");
    expect(document.documentElement.lang).toBe("ja");
    wrapper.unmount();
  });
});
