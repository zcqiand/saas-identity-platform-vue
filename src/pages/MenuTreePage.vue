<script setup lang="ts">
// M04.F04 — 应用下树形菜单 CRUD（REQ-2026-038 vue 回放 T5 逐字镜像 react HEAD）
// v0.5.0：换 src/components/app/tree-table.ts 纯函数（buildTree + parentMenuOptions
// + flattenVisible），替代页内 inline 平铺 + 手拼下拉选项。
// 应用切换器走 selection store（与租户选择同构，localStorage 存 code+name，
// 默认 lab-management）；批 22/24：类型列 分组/页面/操作、父菜单下拉树形文案
// （全角空格缩进 + └─ 引导 + 顶级占位（无，顶级））。

import { computed, ref, watch } from "vue";
import { ChevronDown, ChevronRight, FolderTree } from "lucide-vue-next";
import {
  useClientMenusCreateSysMenu,
  useClientMenusDeleteSysMenu,
  useClientMenusListSysMenus,
  useClientMenusMoveSysMenu,
  useClientMenusUpdateSysMenu,
} from "../api/endpoints/client-menus/client-menus";
import { useAdminClientsListClients } from "../api/endpoints/admin-clients/admin-clients";
import type {
  CreateSysMenuRequest,
  SysMenu as Menu,
  UpdateSysMenuRequest,
} from "../api/endpoints/title.schemas";
import Button from "../components/ui/button.vue";
import Card from "../components/ui/card.vue";
import CardContent from "../components/ui/card-content.vue";
import CardHeader from "../components/ui/card-header.vue";
import CardTitle from "../components/ui/card-title.vue";
import EmptyState from "../components/app/empty-state.vue";
import PageLoading from "../components/app/page-loading.vue";
import Table from "../components/ui/table.vue";
import TableBody from "../components/ui/table-body.vue";
import TableCell from "../components/ui/table-cell.vue";
import TableHead from "../components/ui/table-head.vue";
import TableHeader from "../components/ui/table-header.vue";
import TableRow from "../components/ui/table-row.vue";
import PageHeader from "../components/app/page-header.vue";
import ConfirmDialog from "../components/app/confirm-dialog.vue";
import CrudDialog from "../components/app/crud-dialog.vue";
import type { FieldDef } from "../components/app/crud-dialog.vue";
import SelectField from "../components/ui/select.vue";
import { buildTree, parentMenuOptions, flattenVisible } from "../components/app/tree-table";
import { useSelectionStore } from "../state/selection-store";
import { toApiError } from "../api/http-client";
import { toast } from "vue-sonner";

const FIELDS: FieldDef[] = [
  // 2026-09-11 契约对齐：SysMenu{title,type(directory|menu|button),status:number}
  { name: "title", label: "标题", required: true, placeholder: "接样管理" },
  { name: "path", label: "路径", placeholder: "receipts" },
  {
    name: "type",
    label: "类型",
    type: "select",
    required: true,
    defaultValue: "menu",
    options: [
      { value: "directory", label: "分组（容器）" },
      { value: "menu", label: "页面（叶子）" },
      { value: "button", label: "操作（按钮）" },
    ],
  },
  // 批 24 simplify：parentId 字段不再进 FIELDS——新建弹窗此前出现两个同名 select
  // （残影 + 重复 key）；现在三处弹窗统一显式追加这一份。
  { name: "sortOrder", label: "排序", type: "number", defaultValue: 0 },
  {
    name: "status",
    label: "状态",
    type: "select",
    required: true,
    defaultValue: "1",
    options: [
      { value: "1", label: "启用" },
      { value: "0", label: "停用" },
    ],
  },
];

/** 父菜单 FieldDef 工厂（批 24 simplify：options 统一走 tree-table.parentMenuOptions，
 * excludeId 排除自身，防把自己挂成自己的父级） */
function makeParentMenuField(
  rows: Array<{ id: string; depth: number; title?: string; path?: string }>,
  excludeId?: string,
): FieldDef {
  return {
    name: "parentId",
    label: "父菜单",
    type: "select",
    defaultValue: "",
    options: parentMenuOptions(rows, excludeId),
  };
}

const EDIT_FIELDS = FIELDS.filter((f) => f.name !== "title");

type MenuNode = Menu & { children: MenuNode[] };

const selection = useSelectionStore();

const appsQ = useAdminClientsListClients();
const allApps = computed(() => appsQ.data.value?.data?.items ?? []);
// selection store 按 code（clientId）持久化：同时匹配 id/code 两路（localStorage
// 存 code；UUID 路径留给极少数外部直接 set id 的迁移历史），回落首个应用。
const currentApp = computed(
  () =>
    allApps.value.find(
      (a) => a.clientId === selection.selectedApp.id || a.id === selection.selectedApp.id,
    ) ?? allApps.value[0],
);

// 应用切换器 v-model（code 形）：写回 selection store（与 react setSelectedApp 同构）
const selectedAppCode = computed({
  get: () => currentApp.value?.clientId ?? "",
  set: (v: string) => {
    const a = allApps.value.find((x) => x.clientId === v);
    if (a) selection.setSelectedApp({ id: a.clientId, name: a.clientName });
  },
});

// app 寻址统一 code 形（clientId）：真后端按 client_id 列查，行 UUID 会 404。
const menusQ = useClientMenusListSysMenus(computed(() => selectedAppCode.value || " "));

const createMut = useClientMenusCreateSysMenu();
const updateMut = useClientMenusUpdateSysMenu();
const deleteMut = useClientMenusDeleteSysMenu();
const moveMut = useClientMenusMoveSysMenu();

const createOpen = ref(false);
const editTarget = ref<Menu | null>(null);
const deleteTarget = ref<Menu | null>(null);
const moveTarget = ref<Menu | null>(null);

const allMenus = computed<Menu[]>(() => (menusQ.data.value?.data ?? []) as Menu[]);

const menuTree = computed<MenuNode[]>(() => buildTree(allMenus.value) as unknown as MenuNode[]);
// 父菜单下拉用：展开所有节点的扁平视图（无视 expand/collapse 状态）
const rowsForSelect = computed<Array<MenuNode & { depth: number }>>(() =>
  flattenVisible(menuTree.value),
);

// 树表展开状态：所有有子级的父 ID 默认展开。已选应用变化或菜单整体刷新就重置一次。
const expandedIds = ref<Set<string>>(new Set());

function defaultParentIds(nodes: MenuNode[]): Set<string> {
  const s = new Set<string>();
  const walk = (ns: MenuNode[]) => {
    for (const n of ns) {
      if (n.children.length > 0) {
        s.add(n.id);
        walk(n.children);
      }
    }
  };
  walk(nodes);
  return s;
}

watch(
  menuTree,
  (tree) => {
    if (tree.length > 0) expandedIds.value = defaultParentIds(tree);
  },
  { immediate: true },
);

// 可见行（按 expandedIds 折叠）
const rows = computed<Array<MenuNode & { depth: number }>>(() => {
  const out: Array<MenuNode & { depth: number }> = [];
  const walk = (nodes: MenuNode[], depth: number) => {
    for (const n of nodes) {
      out.push(Object.assign(n, { depth }) as MenuNode & { depth: number });
      if (n.children.length > 0 && expandedIds.value.has(n.id)) walk(n.children, depth + 1);
    }
  };
  walk(menuTree.value, 0);
  return out;
});

function toggleExpand(id: string) {
  const next = new Set(expandedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expandedIds.value = next;
}

async function onCreate(values: Record<string, unknown>) {
  const parentId = values.parentId && values.parentId !== "" ? String(values.parentId) : undefined;
  try {
    await createMut.mutateAsync({
      clientId: selectedAppCode.value,
      data: {
        title: String(values.title ?? "").trim(),
        path: (values.path as string) || undefined,
        type: values.type as "directory" | "menu" | "button",
        parentId,
        sortOrder: Number(values.sortOrder ?? 0),
      } as CreateSysMenuRequest,
    });
    createOpen.value = false;
    menusQ.refetch();
    toast.success("菜单已创建");
  } catch (err) {
    toast.error(`创建失败：${toApiError(err).message}`);
  }
}

async function onUpdate(values: Record<string, unknown>) {
  if (!editTarget.value) return;
  try {
    await updateMut.mutateAsync({
      clientId: selectedAppCode.value,
      menuId: editTarget.value.id,
      data: {
        title: values.title as string,
        path: (values.path as string) || undefined,
        type: values.type as "directory" | "menu" | "button",
        sortOrder: Number(values.sortOrder ?? 0),
        status: Number(values.status ?? 1),
      } as UpdateSysMenuRequest,
    });
    editTarget.value = null;
    menusQ.refetch();
    toast.success("菜单已更新");
  } catch (err) {
    toast.error(`更新失败：${toApiError(err).message}`);
  }
}

async function onMove(values: Record<string, unknown>) {
  if (!moveTarget.value) return;
  const parentId = values.parentId && values.parentId !== "" ? String(values.parentId) : undefined;
  try {
    await moveMut.mutateAsync({
      clientId: selectedAppCode.value,
      menuId: moveTarget.value.id,
      data: { parentId },
    });
    moveTarget.value = null;
    menusQ.refetch();
    toast.success("父级已切换");
  } catch (err) {
    toast.error(`移动失败：${toApiError(err).message}`);
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  try {
    await deleteMut.mutateAsync({ clientId: selectedAppCode.value, menuId: deleteTarget.value.id });
    deleteTarget.value = null;
    menusQ.refetch();
    toast.success("菜单已删除");
  } catch (err) {
    toast.error(`删除失败：${toApiError(err).message}`);
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="菜单管理"
      :description="`当前应用 ${currentApp?.clientName ?? '—'} (${currentApp?.clientId ?? ''})`"
    >
      <template #actions>
        <div class="flex gap-2">
          <SelectField
            v-model="selectedAppCode"
            :items="allApps.map((a) => ({ value: a.clientId, label: a.clientName }))"
            placeholder="选择应用"
            test-id="app-selector-trigger"
            class="w-64"
          />
          <Button data-fn="M04.F04.I02" @click="createOpen = true">新建菜单</Button>
        </div>
      </template>
    </PageHeader>
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <FolderTree class="h-4 w-4 text-slate-500" />
          <!-- 2026-12-08 人裁（计数卡第三批）：卡片级「菜单树 (N 项)」复述计数
               退役——页头 h1 已承载单标题（react 4e4b2ee 同批镜像） -->
          菜单树
        </CardTitle>
      </CardHeader>
      <CardContent class="px-0">
        <PageLoading v-if="menusQ.isLoading.value" />
        <EmptyState
          v-else-if="rowsForSelect.length === 0"
          title="暂无菜单"
          description="点击右上“新建菜单”开始"
        >
          <template #action>
            <Button data-fn="M04.F04.I02" @click="createOpen = true">新建菜单</Button>
          </template>
        </EmptyState>
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>名称</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>状态</TableHead>
              <TableHead class="w-0 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="r in rows"
              :key="r.id"
              data-testid="menu-row"
              :data-depth="r.depth"
              :data-menu-id="r.id"
            >
              <TableCell>
                <span
                  :style="{ paddingLeft: `${r.depth * 16}px` }"
                  class="inline-flex items-center gap-1 font-medium"
                >
                  <button
                    v-if="r.children.length > 0"
                    type="button"
                    :aria-label="expandedIds.has(r.id) ? '折叠' : '展开'"
                    :data-testid="`menu-toggle-${r.id}`"
                    class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    @click="toggleExpand(r.id)"
                  >
                    <ChevronDown v-if="expandedIds.has(r.id)" class="h-4 w-4" />
                    <ChevronRight v-else class="h-4 w-4" />
                  </button>
                  <span v-else class="inline-block h-5 w-5 shrink-0" aria-hidden></span>
                  {{ r.title }}
                </span>
              </TableCell>
              <TableCell>
                <span
                  class="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                >
                  <!-- 批 22（2026-11-07 人工测试反馈）：契约 directory/menu/button → 分组/页面/操作 -->
                  {{ r.type === "directory" ? "分组" : r.type === "button" ? "操作" : "页面" }}
                </span>
              </TableCell>
              <TableCell>
                <span
                  class="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                >
                  {{ r.status === 0 ? "停用" : "启用" }}
                </span>
              </TableCell>
              <TableCell class="text-right space-x-1 whitespace-nowrap">
                <Button
                  variant="ghost"
                  size="sm"
                  data-fn="M04.F04.I07"
                  @click="() => (moveTarget = r)"
                >
                  移动
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  data-fn="M04.F04.I04"
                  @click="() => (editTarget = r)"
                >
                  编辑
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  data-fn="M04.F04.I05"
                  class="text-red-600 hover:text-red-700"
                  @click="() => (deleteTarget = r)"
                >
                  删除
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <CrudDialog
      :open="createOpen"
      @update:open="(v) => (createOpen = v)"
      title="新建菜单"
      :fields="[...FIELDS, makeParentMenuField(rowsForSelect)]"
      submit-text="创建"
      :loading="createMut.isPending.value"
      @submit="onCreate"
    />

    <CrudDialog
      :open="editTarget !== null"
      @update:open="(v) => !v && (editTarget = null)"
      title="编辑菜单"
      :fields="[...EDIT_FIELDS, makeParentMenuField(rowsForSelect, editTarget?.id)]"
      :initial-values="
        editTarget
          ? {
              title: editTarget.title,
              path: editTarget.path,
              type: editTarget.type,
              parentId: editTarget.parentId ?? '',
              sortOrder: editTarget.sortOrder,
              status: String(editTarget.status ?? 1),
            }
          : undefined
      "
      :loading="updateMut.isPending.value"
      @submit="onUpdate"
    />

    <CrudDialog
      :open="moveTarget !== null"
      @update:open="(v) => !v && (moveTarget = null)"
      :title="`移动菜单：${moveTarget?.title ?? ''}`"
      description="选择新的父级菜单。无父级 = 顶级。"
      :fields="[makeParentMenuField(rowsForSelect, moveTarget?.id)]"
      submit-text="移动"
      :loading="moveMut.isPending.value"
      :initial-values="moveTarget ? { parentId: moveTarget.parentId ?? '' } : undefined"
      @submit="onMove"
    />

    <ConfirmDialog
      :open="deleteTarget !== null"
      @update:open="(v) => !v && (deleteTarget = null)"
      :title="`删除菜单「${deleteTarget?.title ?? ''}」？`"
      description="删除菜单会同时移除其下所有子菜单。不可撤销。"
      confirm-text="删除"
      destructive
      :loading="deleteMut.isPending.value"
      @confirm="confirmDelete"
    />
  </div>
</template>
