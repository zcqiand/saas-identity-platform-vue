<script setup lang="ts">
// AppSwitcher — 顶部栏应用下拉（2026-11-04 人工测试反馈：租户切换器右侧加应用下拉框）。
// 镜像 saas-react src/components/app-switcher.tsx（逐字，reka-ui 下拉代 Radix）。
// 数据源 = adminClientsListClients（平台应用列表，与租户应用/应用维护页同源）；
// 选中态落 selection-store.selectedApp（localStorage `saas.selected.app` 持久化）。
// 纯前端选择：不切会话/token，只改「当前关注应用」上下文。
// 批 24 simplify：真源 tag 模块（ADR-0012 同款——barrel 同名 legacy 死桩
// shadow 真导出的事故纪律，且 barrel 不再跟进新增 tag 如 admin-users）。

import { computed } from "vue";
import { Boxes, ChevronsUpDown } from "lucide-vue-next";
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
import { useSelectionStore } from "../state/selection-store";
import { useAdminClientsListClients } from "../api/endpoints/admin-clients/admin-clients";

interface AppRow {
  id?: string;
  clientId?: string;
  clientName?: string;
}

const selection = useSelectionStore();
const clientsQ = useAdminClientsListClients();
const apps = computed<AppRow[]>(() => (clientsQ.data.value?.data?.items ?? []) as AppRow[]);

const current = computed(() => apps.value.find((a) => a.clientId === selection.selectedApp.id));
const currentName = computed(
  () => current.value?.clientName ?? selection.selectedApp.name ?? "选择应用",
);
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <Button variant="outline" size="sm" class="gap-2" data-testid="app-switcher">
        <Boxes class="h-4 w-4 text-slate-500" />
        <span class="font-medium">{{ currentName }}</span>
        <ChevronsUpDown class="h-3.5 w-3.5 text-slate-400" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        align="end"
        class="z-50 min-w-[16rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
      >
        <DropdownMenuLabel class="px-2 py-1.5 text-sm font-semibold">切换应用</DropdownMenuLabel>
        <DropdownMenuSeparator class="-mx-1 my-1 h-px bg-muted" />
        <DropdownMenuItem
          v-for="a in apps"
          :key="a.id ?? a.clientId"
          data-testid="app-option"
          class="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground"
          @select="
            selection.setSelectedApp({ id: a.clientId ?? a.id ?? '', name: a.clientName ?? '' })
          "
        >
          <Boxes class="h-4 w-4 mr-2 text-slate-500" />
          <!-- 2026-11-04 人工测试反馈：下拉项只显示名称，不显示代码 -->
          <span class="font-medium" data-testid="app-option-name">{{ a.clientName ?? "—" }}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
