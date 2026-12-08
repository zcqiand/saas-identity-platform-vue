<script setup lang="ts">
// M01.F05 — 平台级用户管理（REQ-2026-038 §4，2026-11-07 人裁）
// 镜像 saas-react src/pages/AdminUsersListPage.tsx（逐字 + vue 栈适配：
// setup ref 代 useState / Input v-model / Search 图标 lucide-vue-next）。
// 数据源 GET /api/v1/admin/users（listSysUsers）：全平台 sys_user 模糊搜索。
// 只读列表——写操作（创建/状态）在租户成员域（M00.F02），本页不重复。

import { computed, ref } from "vue";
import { Search } from "lucide-vue-next";
import { useAdminUsersListSysUsers } from "../api/endpoints/admin-users/admin-users";
import type { SysUser } from "../api/endpoints/title.schemas";
import Button from "../components/ui/button.vue";
import Input from "../components/ui/input.vue";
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
import PageLoading from "../components/app/page-loading.vue";

const searchInput = ref("");
const query = ref("");

// 展示行：契约 SysUser（status 为字符串三态 active/invited/disabled——后端
// sysUserStatusFromSmallint 小 int 映射 2=invited/0=disabled/其余=active；
// 真链路种子 eve=suspended(3) 亦归 active，见 admin-users-page.test 注记）。
// 批 24 simplify 镜像：StatusBadge 默认文案与本页一致，labels 不再传。
const list = useAdminUsersListSysUsers(
  computed(() => ({ query: query.value || undefined, page: 0, pageSize: 20 })),
);
const users = computed<SysUser[]>(() => (list.data.value?.data?.items ?? []) as SysUser[]);

function onSearch() {
  query.value = searchInput.value.trim();
}
</script>

<template>
  <div class="space-y-6" data-fn="M01.F05.I01">
    <PageHeader
      title="用户管理"
      description="全平台用户（sys_user）只读视图：按用户名或邮箱模糊搜索。用户在各租户内的成员关系与角色在租户成员域维护。"
    />
    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-3">
          <!-- 2026-12-08 人裁（计数卡第三批）：卡片级「用户列表 (N)」复述计数
               退役——页头 h1 已承载单标题（react 4e4b2ee 同批镜像） -->
          <span>用户列表</span>
          <span class="flex items-center gap-2 font-normal">
            <Input
              v-model="searchInput"
              data-testid="admin-users-search"
              placeholder="输入用户名或邮箱搜索"
              class="h-8 w-64"
              @keydown.enter="onSearch"
            />
            <Button
              variant="outline"
              size="sm"
              data-testid="admin-users-search-btn"
              @click="onSearch"
            >
              <Search class="h-4 w-4" />
              搜索
            </Button>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent class="px-0">
        <PageLoading v-if="list.isLoading.value" />
        <EmptyState
          v-else-if="users.length === 0"
          title="没有匹配的用户"
          description="换个用户名或邮箱关键词试试"
        />
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>用户名</TableHead>
              <TableHead>邮箱</TableHead>
              <TableHead>状态</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="u in users" :key="u.id" data-testid="admin-user-row">
              <TableCell class="font-medium">{{ u.username }}</TableCell>
              <TableCell>{{ u.email ?? "—" }}</TableCell>
              <TableCell>
                <StatusBadge :status="u.status" />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </div>
</template>
