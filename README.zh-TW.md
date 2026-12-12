# SaaS 多租戶多應用身份平臺 · Vue 前端

[English](README.md) | [简体中文](README.zh-CN.md) | 繁體中文 | [日本語](README.ja.md)

SaaS 多租戶多應用身份平臺的 Vue 前端 —— Vite + Pinia + shadcn-vue，env 驅動單 URL（ADR-0014）。

本倉為《Vue從入門到專案實踐》（亞馬遜電子書）案例二「SaaS 多租戶多應用身份平臺」（第 39-42 章）的可執行配套工程，是書稿程式碼塊的 **source of truth**。

## 快速開始

```bash
npm install        # 安装依赖
npm test           # 全量测试（真链路基座：需 DATABASE_URL 与真 nextjs :5101，缺 env 时 fail-fast）
npm run dev        # 本地开发（Vite）
npm run build      # 生产构建
```

以上為前端本倉；完整跑通業務鏈路還需按各章說明啟動配套後端與資料庫（見第 39 章）。

## 功能特性

- 多租戶 / 多應用 / 使用者 / 角色 / 選單 / API Key / 審計事件管理頁（與 react 倉 1:1 對應）
- orval 讀 shared 倉 OpenAPI 生成 `src/api/endpoints/`（vue-query client）
- v0.4.0 後端設定塌縮到 env：`src/api/env.ts` 唯一適配點 + `backend-config.ts` 3 個 getter

## 技術棧

| 技術 | 版本 |
| :--- | :--- |
| Vue | ^3.5.0 |
| Vue Router | ^4.5.0 |
| Pinia | ^2.3.0 |
| @tanstack/vue-query | ^5.62.0 |
| orval | ^7.5.0 |
| reka-ui（shadcn-vue primitive） | ^2.10.3 |
| TypeScript | ^5.7.0 |
| Vite | ^6.0.0 |
| Vitest | ^2.1.0 |
| Tailwind CSS | ^4.3.3 |

> 依賴版本與 `version-lock.json` 的 `version_lock` 一致，不引入 lock 外的庫。

## 配套書籍及章節對映

> 同一案例倉後續接入其他書籍時，在此節下新增書籍小節。

### 《Vue從入門到專案實踐》（亞馬遜電子書）

- 書稿基線：tag `v0.3.55-20260925`（凍結，正文程式碼清單以此為準）
- 書稿定位：案例二「SaaS 多租戶多應用身份平臺」，覆蓋第 39-42 章

| 章 | 主題 | 對應原始檔 |
| :--- | :--- | :--- |
| 39 | 案例二：SaaS 架構與多租戶 | `src/pages/TenantListPage.vue`、`src/components/tenant-switcher.vue` |
| 40 | 案例二：統一認證與 RBAC | `src/pages/LoginPage.vue`、`src/pages/RoleMenuGrantPage.vue`、`src/pages/MenuTreePage.vue` |
| 41 | 案例二：成員全生命週期 | `src/pages/UserListPage.vue`、`src/components/tenant-switcher.vue` |
| 42 | 全棧專案總結與部署 | `src/main.ts`、`vite.config.ts` |

## 快速連結

- [CLAUDE.md](CLAUDE.md) — 開發約定與編碼規範
- [架構](ARCHITECTURE.md) — DeepWiki 風格七章速覽（總覽/系統架構/模組分解/資料流/依賴面/設定與部署/質量門禁）
- [功能規格.md](docs/functions/function-tree.md) — 功能名稱、描述與驗收標準
- [未來開發計劃](PLAN.md) — 待辦與迭代方向
- [更新日誌](CHANGELOG.md) — 版本變更記錄
