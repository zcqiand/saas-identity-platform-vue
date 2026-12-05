// 通用树表格纯函数集（REQ-2026-038 vue 回放 T5，saas-react
// src/components/app/tree-table.tsx 同源移植——vue 家族形态页面自渲染表格行，
// 这里只收纯函数：buildTree / treeOptionLabel / parentMenuOptions /
// flattenVisible。React 版的 TreeTable 渲染器由各 .vue 页面内联承担）。

export interface TreeNode {
  children?: TreeNode[] | null;
}

/**
 * 把扁平列表（带 parentId）构造成带 children 的树（按 sortOrder 同级稳定排序）。
 * 调用方负责 sortOrder / parentId 字段存在（tree-table 自身不约束）。
 */
export function buildTree<T extends { id: string; parentId?: string | null; sortOrder?: number }>(
  flat: T[],
): Array<T & { children: T[] }> {
  // strip 任何已有 children（避免 flat 输入里出现循环引用）
  const safe = flat.map((m) => ({ ...m })) as Array<T & { children: T[] }>;
  const map = new Map<string, T & { children: T[] }>();
  safe.forEach((m) => {
    m.children = [];
    map.set(m.id, m);
  });
  const roots: Array<T & { children: T[] }> = [];
  safe.forEach((m) => {
    if (m.parentId && map.has(m.parentId)) {
      map.get(m.parentId)!.children.push(m);
    } else {
      roots.push(m);
    }
  });
  // 同级按 sortOrder 排序（null/undefined 视作 0）
  function sortRec(nodes: T[]) {
    (nodes as Array<T & { sortOrder?: number }>).sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id.localeCompare(b.id),
    );
    nodes.forEach((n) => {
      const children = (n as unknown as { children?: T[] }).children;
      if (children?.length) sortRec(children);
    });
  }
  sortRec(roots);
  return roots;
}

/** 批 22（2026-11-07 人工测试反馈）：父菜单下拉树形选项文案——全角空格缩进 + └─ 引导。
 * 用全角空格（U+3000）因为普通空格会被 HTML 折叠，缩进看不见 = 平铺（事故现场）。
 * react/nextjs 同源放公共模块（镜像纪律）。 */
export function treeOptionLabel(m: {
  depth: number;
  title?: string;
  path?: string;
  id: string;
}): string {
  const name = m.title ?? m.path ?? m.id;
  return m.depth <= 0 ? name : `${"　".repeat(m.depth)}└─ ${name}`;
}

/** 批 24 simplify：父菜单下拉完整选项数组——顶级占位（无，顶级）+ 树形缩进项。
 * 菜单页三处（新建/编辑/移动）此前各拼一份同形数组 + 各自 exclude 过滤，收敛至此。
 * rows 须是 flattenVisible 式的「带 depth 的扁平视图」。 */
export function parentMenuOptions(
  rows: Array<{ id: string; depth: number; title?: string; path?: string }>,
  excludeId?: string,
): Array<{ value: string; label: string }> {
  return [
    { value: "", label: "（无，顶级）" },
    ...rows
      .filter((m) => m.id !== excludeId)
      .map((m) => ({ value: m.id, label: treeOptionLabel(m) })),
  ];
}

/** 父菜单下拉用：展开所有节点的扁平视图（无视 expand/collapse 状态）。 */
export function flattenVisible<T extends TreeNode>(
  nodes: T[],
  depth = 0,
): Array<T & { depth: number }> {
  const out: Array<T & { depth: number }> = [];
  for (const n of nodes) {
    out.push(Object.assign({}, n, { depth }) as T & { depth: number });
    if (n.children?.length) out.push(...flattenVisible(n.children as T[], depth + 1));
  }
  return out;
}

/** 收集所有有子级的节点 id（页面默认全展开用）。 */
export function collectParentIds<T extends TreeNode>(nodes: T[]): Set<string> {
  const out = new Set<string>();
  for (const n of nodes) {
    if (n.children?.length) {
      out.add((n as unknown as { id: string }).id);
      for (const id of collectParentIds(n.children as T[])) out.add(id);
    }
  }
  return out;
}
