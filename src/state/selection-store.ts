// Pinia selection store — 页面级「焦点选中」状态（与 saas-react
// src/state/selection-context.tsx 1:1 对称；vue 家族形态用 pinia，语义同源）。
//
// localStorage 持久化 schema（每次写入同步）：
//   saas.selected.tenant = JSON { id, name }
//   saas.selected.app    = JSON { id, name }
//
// 选择侧只存 id + name（与「应用选择」一致），具体菜单/租户属性由消费页从
// 各自的 API derive。刷新页面/重开浏览器后都能还原「上次选中的行」。
//
// CLAUDE.md §2 硬规则：必须 store 首次 use 时同步 hydrate（lazy initializer），
// 禁止 default + onMounted(load) 反模式（首帧闪 default 再切持久化值）。

import { defineStore } from "pinia";
import { ref } from "vue";

const TENANT_STORAGE_KEY = "saas.selected.tenant";
const APP_STORAGE_KEY = "saas.selected.app";

const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001";
const DEFAULT_TENANT_NAME = "ACME Corp";
const DEFAULT_APP_ID = "lab-management";
const DEFAULT_APP_NAME = "建筑工程实验室管理系统";

export interface Selection {
  id: string;
  name: string;
  /** 业务标识（租户=tenantKey）；旧 localStorage 条目可能缺省，消费侧须兜底 */
  key?: string;
}

function readSelection(key: string, fallback: Selection): Selection {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Selection) : fallback;
  } catch {
    return fallback;
  }
}

function writeSelection(key: string, s: Selection): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* 私窗/清栈场景写不进就退化为内存态，不炸页面 */
  }
}

export const useSelectionStore = defineStore("selection", () => {
  const selectedTenant = ref<Selection>(
    readSelection(TENANT_STORAGE_KEY, { id: DEFAULT_TENANT_ID, name: DEFAULT_TENANT_NAME }),
  );
  const selectedApp = ref<Selection>(
    readSelection(APP_STORAGE_KEY, { id: DEFAULT_APP_ID, name: DEFAULT_APP_NAME }),
  );

  function setSelectedTenant(s: Selection): void {
    selectedTenant.value = s;
    writeSelection(TENANT_STORAGE_KEY, s);
  }

  function setSelectedApp(s: Selection): void {
    selectedApp.value = s;
    writeSelection(APP_STORAGE_KEY, s);
  }

  return { selectedTenant, selectedApp, setSelectedTenant, setSelectedApp };
});
