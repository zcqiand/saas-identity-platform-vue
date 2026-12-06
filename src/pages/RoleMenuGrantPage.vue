<script setup lang="ts">
// M00.F04 — 角色 ↔ 菜单授权（REQ-2026-038 vue 回放 T5 逐字镜像 react HEAD 425c06d）
// 批14/15/19/20 形状：页头描述 = 角色 角色名（roleCode）（不出 roleId、不出租户段）；
// 页内应用下拉移除——数据源只跟 selection store 的 selectedApp（默认 lab-management，
// localStorage saas.selected.app 可切）；「当前授权摘要」卡片删除；菜单按树渲染
// （buildTree + flattenVisible，全展开，data-depth 缩进）。
// 425c06d 终审 Important：save() 是唯一 toast 面——mutation 本体零 toast，成功
// toast 恰一次「菜单授权已保存」。授权读写 params 带 clientId: ""（家族语义：
// 不按应用过滤授权集，授权集跨应用全局一份）。

import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  useTenantRoleMenusListSysRoleMenus,
  useTenantRoleMenusSetSysRoleMenus,
} from "../api/endpoints/tenant-role-menus/tenant-role-menus";
import { useTenantRolesGetSysRole } from "../api/endpoints/tenant-roles/tenant-roles";
import { useClientMenusListSysMenus } from "../api/endpoints/client-menus/client-menus";
import type { SetSysRoleMenusRequest, SysMenu } from "../api/endpoints/title.schemas";
import Button from "../components/ui/button.vue";
import Card from "../components/ui/card.vue";
import CardContent from "../components/ui/card-content.vue";
import CardHeader from "../components/ui/card-header.vue";
import CardTitle from "../components/ui/card-title.vue";
import PageLoading from "../components/app/page-loading.vue";
import PageHeader from "../components/app/page-header.vue";
import { buildTree, flattenVisible } from "../components/app/tree-table";
import { toApiError } from "../api/http-client";
import { toast } from "vue-sonner";
import { useSelectionStore } from "../state/selection-store";

type MenuNode = SysMenu & { children: MenuNode[] };

const route = useRoute();
const tenantId = computed(() => String(route.params.tenantId ?? ""));
const roleId = computed(() => String(route.params.roleId ?? ""));

const selection = useSelectionStore();
const selectedApp = computed(() => selection.selectedApp);

const roleQ = useTenantRolesGetSysRole(tenantId, roleId);
const role = computed(() => roleQ.data.value?.data);

// app 寻址统一 code 形（clientId）：真后端按 client_id 列查
const menusQ = useClientMenusListSysMenus(computed(() => selectedApp.value.id || " "));
const menus = computed<SysMenu[]>(() => (menusQ.data.value?.data ?? []) as SysMenu[]);

const rows = computed<Array<MenuNode & { depth: number }>>(() =>
  flattenVisible(buildTree(menus.value) as unknown as MenuNode[]),
);

const grantQ = useTenantRoleMenusListSysRoleMenus(tenantId, roleId, { clientId: "" });
const saveMut = useTenantRoleMenusSetSysRoleMenus();

const granted = ref<Set<string>>(new Set());
// 用户已编辑（勾选/清空）即停覆盖式重置——grant 数据（重）到达不冲掉编辑
// （2026-12-06 人裁 bug 修复家族形回放；react c8d9ed7 / nextjs 88dc3f4 同款）
const dirty = ref(false);
watch(
  () => grantQ.data.value,
  (d) => {
    if (dirty.value) return;
    if (d) granted.value = new Set(d.data.menuIds ?? []);
  },
  { immediate: true },
);

function toggle(id: string) {
  const next = new Set(granted.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  granted.value = next;
  dirty.value = true;
}

function clearAll() {
  granted.value = new Set();
  dirty.value = true;
}

async function save() {
  try {
    await saveMut.mutateAsync({
      tenantId: tenantId.value,
      roleId: roleId.value,
      data: { menuIds: Array.from(granted.value) } as SetSysRoleMenusRequest,
      params: { clientId: "" },
    });
    grantQ.refetch();
    toast.success("菜单授权已保存");
  } catch (err) {
    toast.error(`保存失败：${toApiError(err).message}`);
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="角色菜单授权">
      <template #description>
        角色 {{ role?.roleName ?? "…" }}（{{ role?.roleCode ?? "…" }}）
      </template>
      <template #actions>
        <div class="flex gap-2">
          <Button variant="outline" data-fn="M00.F04.I04" @click="clearAll">清空</Button>
          <Button data-fn="M00.F04.I03" :disabled="saveMut.isPending.value" @click="save">
            {{ saveMut.isPending.value ? "保存中…" : `保存 (${granted.size})` }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <Card>
      <CardHeader>
        <CardTitle>
          当前应用菜单：{{ selectedApp.name }}
          <span class="ml-2 text-xs font-mono text-slate-500">{{ menus.length }} 项</span>
        </CardTitle>
      </CardHeader>
      <CardContent class="px-0">
        <PageLoading v-if="menusQ.isLoading.value || grantQ.isLoading.value" />
        <div v-else-if="rows.length === 0" class="px-6 py-8 text-sm text-slate-500">
          该应用暂无菜单。
        </div>
        <div v-else>
          <label
            v-for="r in rows"
            :key="r.id"
            data-testid="menu-grant-row"
            :data-depth="r.depth"
            :data-menu-id="r.id"
            class="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50"
            :style="{ paddingLeft: `${8 + r.depth * 20}px` }"
          >
            <input
              type="checkbox"
              :checked="granted.has(r.id)"
              class="h-4 w-4"
              @change="() => toggle(r.id)"
            />
            <span class="text-sm font-medium">{{ r.title }}</span>
            <span class="font-mono text-xs text-slate-500">{{ r.path }}</span>
          </label>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
