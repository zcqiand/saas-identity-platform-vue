<script setup lang="ts">
// UserMenu — 顶部栏右侧用户菜单（2026-11-04 人工测试反馈：登出位置改为 图标+用户名，
// 点击显示下拉菜单，登出功能收进下拉）。镜像 saas-react src/components/user-menu.tsx
// （逐字，reka-ui 下拉代 Radix）。
// 用户名源 = 登录会话（tenant-store user.username，登录响应权威携带）；登出回调由
// AppShell 传入（清会话 → 跳登录页），data-fn M01.F04.I06 随登出功能迁移到菜单项上。

import { computed } from "vue";
import { UserCircle2, ChevronsUpDown, LogOut } from "lucide-vue-next";
import Button from "./ui/button.vue";
import {
  DropdownMenuRoot,
  DropdownMenuTrigger,
  DropdownMenuPortal,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "reka-ui";
import { useTenantStore } from "../state/tenant-store";

const props = defineProps<{
  onLogout: () => void | Promise<void>;
}>();

const tenantStore = useTenantStore();
// 用户名读登录会话（login 响应权威携带 user.username）。
// 2026-11-04 人工测试反馈「明明登录的显示未登录」：曾读 useMeWhoami().data.username，
// 但 CurrentUser 契约无 username 字段（只有 id/email/memberships）——映射漂移，永远
// 回退「未登录」。会话态与登录页同源，无需额外请求。
const username = computed(() => tenantStore.user?.username ?? "未登录");
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <!-- chip 化：outline 与租户 chip 同款（背景+边框+边距）——裸 ghost 文本
          与租户 chip 并排观感突兀（2026-11-18 用户截图裁定） -->
      <Button variant="outline" size="sm" class="gap-2" data-testid="user-menu-trigger">
        <UserCircle2 class="h-4 w-4 text-slate-500" />
        <span class="font-medium">{{ username }}</span>
        <ChevronsUpDown class="h-3.5 w-3.5 text-slate-400" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        align="end"
        class="z-50 min-w-[12rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
      >
        <DropdownMenuLabel class="px-2 py-1.5 text-sm font-semibold">{{
          username
        }}</DropdownMenuLabel>
        <DropdownMenuSeparator class="-mx-1 my-1 h-px bg-muted" />
        <DropdownMenuItem
          data-testid="user-menu-logout"
          data-fn="M01.F04.I06"
          class="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground"
          @select="props.onLogout()"
        >
          <LogOut class="h-4 w-4 mr-2 text-slate-500" />
          登出
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
