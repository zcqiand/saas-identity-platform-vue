<script setup lang="ts">
// M00.F01 — 平台级租户维护（CRUD）
// 选中行高亮 + 默认必选中（acme）+ 选中后 localStorage 记住（selection store，
// saas-react 同构；REQ-2026-038 vue 回放 T5 逐字镜像 react HEAD）。
// 2026-11-04 人工测试反馈三批：标题 租户维护 / 表头 代码（定宽）/ 停用 文案 /
// 编辑态 tenantKey 禁用 / 已选中展示 (tenantKey)。

import { computed, ref } from "vue";
import { Check } from "lucide-vue-next";
import {
  useAdminTenantsCreateTenant,
  useAdminTenantsDeleteTenant,
  useAdminTenantsListTenants,
  useAdminTenantsUpdateTenant,
} from "../api/endpoints/admin-tenants/admin-tenants";
import type {
  CreateTenantRequest,
  Tenant,
  UpdateTenantRequest,
} from "../api/endpoints/title.schemas";
import Button from "../components/ui/button.vue";
import Card from "../components/ui/card.vue";
import CardContent from "../components/ui/card-content.vue";
import CardHeader from "../components/ui/card-header.vue";
import CardTitle from "../components/ui/card-title.vue";
import Table from "../components/ui/table.vue";
import TableBody from "../components/ui/table-body.vue";
import TableCell from "../components/ui/table-cell.vue";
import TableHead from "../components/ui/table-head.vue";
import TableHeader from "../components/ui/table-header.vue";
import TableRow from "../components/ui/table-row.vue";
import PageHeader from "../components/app/page-header.vue";
import StatusBadge from "../components/app/status-badge.vue";
import EmptyState from "../components/app/empty-state.vue";
import ConfirmDialog from "../components/app/confirm-dialog.vue";
import CrudDialog from "../components/app/crud-dialog.vue";
import type { FieldDef } from "../components/app/crud-dialog.vue";
import { useSelectionStore } from "../state/selection-store";
import { toApiError } from "../api/http-client";
import { toast } from "vue-sonner";

const FIELDS: FieldDef[] = [
  // 契约字段 tenantKey（shared OpenAPI；表单名随契约，POST body 才合法）
  { name: "tenantKey", label: "代码", required: true, placeholder: "acme" },
  { name: "name", label: "名称", required: true, placeholder: "ACME Corp" },
  {
    name: "status",
    label: "状态",
    type: "select",
    required: true,
    defaultValue: "active",
    options: [
      { value: "active", label: "启用" },
      { value: "suspended", label: "停用" },
    ],
  },
];

// 编辑态：tenantKey 是身份字段（引用面：成员/应用/角色路径与 SSO clientId 接线），创建后不可改
// （2026-11-04 人工测试反馈：编辑租户 Code 不应可编辑）
const EDIT_FIELDS: FieldDef[] = FIELDS.map((f) =>
  f.name === "tenantKey" ? { ...f, disabled: true } : f,
);

const selection = useSelectionStore();

const list = useAdminTenantsListTenants();
const createMut = useAdminTenantsCreateTenant();
const updateMut = useAdminTenantsUpdateTenant();
const deleteMut = useAdminTenantsDeleteTenant();

const createOpen = ref(false);
const editTarget = ref<Tenant | null>(null);
const deleteTarget = ref<Tenant | null>(null);

const tenants = (): Tenant[] => list.data.value?.data?.items ?? [];

// 已选中展示 key（2026-11-04 人工测试反馈：ACME Corp(acme)，不显示 UUID 前缀）。
// 旧 localStorage 条目缺 key 时从列表按 id 解析 tenantKey 兜底。
const selectedTenant = computed(() => selection.selectedTenant);
const selectedKey = computed(() => {
  if (!selectedTenant.value) return null;
  return (
    tenants().find((t) => t.id === selectedTenant.value.id)?.tenantKey ??
    selectedTenant.value.key ??
    selectedTenant.value.id.slice(0, 8)
  );
});

function selectTenant(t: Tenant) {
  selection.setSelectedTenant({ id: t.id, name: t.name, key: t.tenantKey });
}

async function onCreate(values: Record<string, unknown>) {
  try {
    await createMut.mutateAsync({ data: values as unknown as CreateTenantRequest });
    createOpen.value = false;
    list.refetch();
    toast.success("租户已创建");
  } catch (err) {
    toast.error(`创建失败：${toApiError(err).message}`);
  }
}

async function onUpdate(values: Record<string, unknown>) {
  if (!editTarget.value) return;
  try {
    await updateMut.mutateAsync({
      id: editTarget.value.id,
      data: {
        name: values.name as string,
        status: values.status as "active" | "suspended",
      } as UpdateTenantRequest,
    });
    editTarget.value = null;
    list.refetch();
    toast.success("租户已更新");
  } catch (err) {
    toast.error(`更新失败：${toApiError(err).message}`);
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  try {
    await deleteMut.mutateAsync({ id: deleteTarget.value.id });
    deleteTarget.value = null;
    list.refetch();
    toast.success("租户已删除");
  } catch (err) {
    toast.error(`删除失败：${toApiError(err).message}`);
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="租户维护" description="管理 SaaS 平台上的所有租户账号">
      <template #description>
        <span class="text-muted-foreground text-sm">
          管理 SaaS 平台上的所有租户账号
          <span v-if="selectedTenant" class="ml-3 text-slate-500 text-xs">
            · 已选中 <span class="font-medium text-slate-700">{{ selectedTenant.name }}</span>
            <code class="ml-1 font-mono">({{ selectedKey }})</code>
          </span>
        </span>
      </template>
      <template #actions>
        <Button data-fn="M00.F01.I02" @click="createOpen = true">新建租户</Button>
      </template>
    </PageHeader>
    <Card>
      <CardHeader>
        <CardTitle>租户列表 ({{ tenants().length }})</CardTitle>
      </CardHeader>
      <CardContent class="px-0">
        <EmptyState
          v-if="tenants().length === 0"
          title="还没有租户"
          description="创建第一个租户开始使用"
        />
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead class="w-12"></TableHead>
              <!-- 2026-11-04 人工测试反馈：Code→代码；代码/状态定宽，名称吃剩余宽度 -->
              <TableHead class="w-32">代码</TableHead>
              <TableHead>名称</TableHead>
              <TableHead class="w-20">状态</TableHead>
              <TableHead class="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="t in tenants()"
              :key="t.id"
              data-testid="tenant-row"
              :data-selected="t.id === selectedTenant?.id ? 'true' : 'false'"
              class="cursor-pointer transition-colors"
              :class="t.id === selectedTenant?.id ? 'bg-blue-50 hover:bg-blue-100' : ''"
              @click="selectTenant(t)"
            >
              <TableCell>
                <Check
                  v-if="t.id === selectedTenant?.id"
                  class="h-4 w-4 text-blue-600"
                  data-testid="tenant-selected-mark"
                />
                <Check v-else class="h-4 w-4 invisible" />
              </TableCell>
              <TableCell class="font-mono text-xs">{{ t.tenantKey }}</TableCell>
              <TableCell class="font-medium">{{ t.name }}</TableCell>
              <TableCell>
                <StatusBadge :status="t.status as 'active' | 'suspended'" />
              </TableCell>
              <TableCell class="text-right space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  data-fn="M00.F01.I04"
                  @click.stop="
                    () => {
                      editTarget = t;
                    }
                  "
                >
                  编辑
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  data-fn="M00.F01.I05"
                  class="text-red-600 hover:text-red-700"
                  @click.stop="
                    () => {
                      deleteTarget = t;
                    }
                  "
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
      title="新建租户"
      description="创建一个新的租户账号。代码与名称不可重复。"
      :fields="FIELDS"
      submit-text="创建"
      :loading="createMut.isPending.value"
      @submit="onCreate"
    />

    <CrudDialog
      :open="editTarget !== null"
      @update:open="(v) => !v && (editTarget = null)"
      title="编辑租户"
      :fields="EDIT_FIELDS"
      :initial-values="
        editTarget
          ? { tenantKey: editTarget.tenantKey, name: editTarget.name, status: editTarget.status }
          : undefined
      "
      :loading="updateMut.isPending.value"
      @submit="onUpdate"
    />

    <ConfirmDialog
      :open="deleteTarget !== null"
      @update:open="(v) => !v && (deleteTarget = null)"
      :title="`删除租户「${deleteTarget?.name ?? ''}」？`"
      description="删除后该租户下的用户、角色、API Key 数据将无法访问。操作不可撤销。"
      confirm-text="删除"
      destructive
      :loading="deleteMut.isPending.value"
      @confirm="confirmDelete"
    />
  </div>
</template>
