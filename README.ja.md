# SaaS マルチテナント・マルチアプリケーション ID プラットフォーム · Vue フロントエンド

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | 日本語

SaaS マルチテナント・マルチアプリケーション ID プラットフォームの Vue フロントエンド —— Vite + Pinia + shadcn-vue、env 駆動のシングル URL（ADR-0014）。

本リポジトリは『Vue 基礎から実プロジェクトまで』（Amazon電子書籍）ケース2「SaaS マルチテナント・マルチアプリケーション ID プラットフォーム」（第 39-42 章）の実行可能な付属プロジェクトであり、書籍本文コードブロックの **source of truth** です。

## クイックスタート

```bash
npm install        # 依存関係のインストール
npm test           # 全量テスト（実チェーン基盤：DATABASE_URL と実 nextjs :5101 が必要。env 欠落時は fail-fast）
npm run dev        # ローカル開発（Vite）
npm run build      # 本番ビルド
```

以上はフロントエンドである本リポジトリの話です。ビジネスチェーン全体を通しで動かすには、各章の説明に従って付属のバックエンドとデータベースも起動してください（第 39 章参照）。

## 機能特性

- マルチテナント / マルチアプリケーション / ユーザー / ロール / メニュー / API キー / 監査イベントの管理ページ（react リポジトリと 1:1 対応）
- orval が shared リポジトリの OpenAPI を読み込み `src/api/endpoints/` を生成（vue-query クライアント）
- v0.4.0 以降、バックエンド設定は env に集約：`src/api/env.ts` を唯一のアダプター点とし、`backend-config.ts` の 3 つの getter を併用

## 技術スタック

| 技術 | バージョン |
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

> 依存バージョンは `version-lock.json` の `version_lock` と一致させており、lock 外のライブラリは導入しません。

## 関連書籍と章マッピング

> 同一ケースリポジトリに他の書籍が今後紐付く場合は、この節の下に書籍小節を追加します。

### 『Vue 基礎から実プロジェクトまで』（Amazon電子書籍）

- 書籍基準：タグ `v0.3.55-20260925`（フリーズ済み。本文のコードリストはこれに準拠）
- 書籍での位置づけ：ケース2「SaaS マルチテナント・マルチアプリケーション ID プラットフォーム」、第 39-42 章をカバー

| 章 | テーマ | 対応ソースファイル |
| :--- | :--- | :--- |
| 39 | ケース2：SaaS アーキテクチャとマルチテナンシー | `src/pages/TenantListPage.vue`、`src/components/tenant-switcher.vue` |
| 40 | ケース2：統一認証と RBAC | `src/pages/LoginPage.vue`、`src/pages/RoleMenuGrantPage.vue`、`src/pages/MenuTreePage.vue` |
| 41 | ケース2：メンバーのライフサイクル全体 | `src/pages/UserListPage.vue`、`src/components/tenant-switcher.vue` |
| 42 | フルスタックプロジェクトの総括とデプロイ | `src/main.ts`、`vite.config.ts` |

## クイックリンク

- [CLAUDE.md](CLAUDE.md) — 開発規約とコーディング規範
- [アーキテクチャ](ARCHITECTURE.md) — DeepWiki スタイルの七章速覧（総覧 / システムアーキテクチャ / モジュール分解 / データフロー / 依存面 / 設定とデプロイ / 品質ゲート）
- [功能规格.md](docs/functions/function-tree.md) — 機能名・説明・受け入れ基準
- [今後の開発計画](PLAN.md) — TODO とイテレーションの方針
- [更新履歴](CHANGELOG.md) — バージョンごとの変更記録
