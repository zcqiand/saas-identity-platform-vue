<script setup lang="ts">
// AppShell — top bar with breadcrumbs + left sidebar + main content.
//
// Sidebar links with `:tenantId` placeholder are dynamically substituted with
// `currentTenantId` (from tenant-store). This way clicking "租户成员" while
// tenant = globex goes to `/tenants/globex/members`, not literal `/tenants/:tenantId/members`.

import { computed } from "vue";
import { useRoute, useRouter, RouterLink } from "vue-router";
import { ChevronRight, Home } from "lucide-vue-next";
import Separator from "../ui/separator.vue";
import Toaster from "../ui/sonner.vue";
import SidebarNav from "./sidebar-nav.vue";
import { buildNavItems, PATH_SEGMENT_LABELS } from "./nav-items";
import TenantSwitcher from "../tenant-switcher.vue";
import AppSwitcher from "../app-switcher.vue";
import UserMenu from "../user-menu.vue";
import BackendBadge from "./backend-badge.vue";
import { useTenantStore } from "../../state/tenant-store";
import { useMeWhoami } from "../../api/endpoints/me/me";

interface Crumb {
  label: string;
  to: string;
  icon?: unknown;
  hint?: string;
}

const route = useRoute();
const router = useRouter();
const tenantStore = useTenantStore();

const tenantForNav = computed(
  () => tenantStore.currentTenantId ?? "00000000-0000-0000-0000-000000000001",
);

// 面包屑段名 = nav 菜单公共映射 PATH_SEGMENT_LABELS（nav-items 导出，2026-11-04
// 人工测试反馈：标签与侧边栏二级菜单同源，不再页内散落 SUB_PATH_LABEL，也不含
// 租户名——直接 首页 > 一级菜单 > 二级菜单；镜像 react 同款跳段规则）。
const crumbs = computed<Crumb[]>(() => {
  const pathname = route.path;
  if (pathname === "/tenants" || pathname === "/") {
    return [{ label: "首页", to: "/tenants", icon: Home }];
  }
  const segments = pathname.split("/").filter(Boolean);
  const result: Crumb[] = [{ label: "首页", to: "/tenants", icon: Home }];
  let path = "";
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const prev = i > 0 ? segments[i - 1] : null;
    path += "/" + seg;
    if (seg === "tenants" || prev === "tenants" || prev === "clients") continue;
    // 批 14（2026-11-04 人工测试反馈）：角色下钻页只要 首页 > 租户角色——
    // roles 后的 roleId 参数段与 menus 段都不出现
    if (prev === "roles" || (seg === "menus" && segments[i - 2] === "roles")) continue;
    result.push({ label: PATH_SEGMENT_LABELS[seg] ?? seg, to: path });
  }
  return result;
});

const navItems = computed(() => buildNavItems(tenantForNav.value));

// 顶栏 whoami 徽标（M01 用户管理接线）：失败静默降级（retry:false + v-if，
// 不阻塞导航）；email 缺省降级 id，title 恒为 id。
const whoamiQ = useMeWhoami({ query: { retry: false } });
const whoami = computed(() => whoamiQ.data.value?.data);

async function onLogout() {
  // logout() 先调 API 再清 session（async）；不 await 的话 router.push 时
  // isAuthenticated 仍 true，路由守卫把 /login 拦回工作区（E2E REQ-2026-004 抓出）
  await tenantStore.logout();
  router.push("/login");
}
</script>

<template>
  <div class="min-h-screen flex bg-gradient-to-br from-slate-50 via-white to-slate-100">
    <Toaster />
    <SidebarNav :items="navItems">
      <template #footerExtras>
        <BackendBadge />
      </template>
    </SidebarNav>
    <div class="flex-1 flex flex-col min-w-0">
      <header
        class="h-14 bg-white/80 backdrop-blur border-b border-slate-200 flex items-center justify-between px-6 shrink-0"
      >
        <nav class="flex items-center gap-1 text-sm" aria-label="breadcrumb">
          <template v-for="(c, i) in crumbs" :key="c.to">
            <ChevronRight v-if="i > 0" class="h-3.5 w-3.5 text-slate-400" />
            <span
              v-if="i === crumbs.length - 1"
              class="flex items-center gap-1.5 text-slate-900 font-medium"
            >
              <component :is="c.icon" v-if="c.icon" class="h-3.5 w-3.5" />
              {{ c.label }}
              <span v-if="c.hint" class="text-slate-400 font-mono text-xs">({{ c.hint }})</span>
            </span>
            <RouterLink
              v-else
              :to="c.to"
              class="flex items-center gap-1.5 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <component :is="c.icon" v-if="c.icon" class="h-3.5 w-3.5" />
              {{ c.label }}
              <span v-if="c.hint" class="text-slate-400 font-mono text-xs">({{ c.hint }})</span>
            </RouterLink>
          </template>
        </nav>
        <div class="flex items-center gap-3">
          <span
            v-if="whoami"
            data-testid="whoami-badge"
            data-fn="M01.F01.I01"
            class="text-sm text-slate-600"
            :title="whoami.id"
            >{{ whoami.email ?? whoami.id }}</span
          >
          <TenantSwitcher v-if="tenantStore.currentTenantId" />
          <AppSwitcher v-if="tenantStore.currentTenantId" />
          <!-- 2026-11-04 人工测试反馈（2026-12-05 批落地）：独立登出按钮退役，登出收进
              UserMenu 下拉（镜像 nextjs/react 批20-23 同款顶栏）；whoami 徽标本仓保留。 -->
          <UserMenu :on-logout="onLogout" />
        </div>
      </header>
      <Separator />
      <main class="flex-1 overflow-auto">
        <div class="max-w-6xl mx-auto p-6">
          <router-view />
        </div>
      </main>
    </div>
  </div>
</template>
