# CHANGELOG — saas-identity-platform-vue

格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。


## [Unreleased]
- fix(L5 悬空引用 2026-12-03)：`oauth-client.test.ts` 5 处测试标题 M04.F03.I03→M04.F03.I02（树注记「I03 已合并进 I02 双 grant」后测试标题残留旧号；gate L5 悬空引用实录）——只改引用不删行。
- refactor(邀请链退役回放 2026-12-03)：`UserListPage.vue` 摘除邀请成员 UI（按钮/弹窗/INVITE_FIELDS/inviteMut，`M00.F02.I06` data-fn 随迁退役注记）；`user-list.test.ts`「邀请成员：email 前缀用户名的行出现」用例退役（红证据=邀请后无 ivy-… user-row 出现，2026-12-03 gate L4 实录——nextjs 邀请链退役 2026-11-04 人裁的兄弟仓同步项，react 同批已回放）。替代路径=创建成员弹窗（既有用例覆盖）；shared tsp invitations op 退役挂账另批走人批正门（ADR-0029）。树行 I06 归 shared SSOT 不动，trace 缺引用落软告警（nextjs 先例）。angular 同款回放仍挂账。
- chore(gen-shared 2026-12-02)：marker 刷至 shared 5012195（REQ-2026-038 契约补登消费侧对齐——orval 生成面新增 admin-users 组（listSysUsers + Page 信封模型）；本仓零实现消费，客户端产物随 marker 收敛批入库）。family marker 收敛批成员（nextjs 主批同节奏）。

- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。

## [0.2.0] — 2026-08-27

- 初始化台账：Vue 3.5 + Vite 前端。历史变更见 git log 与 `.state/session.json`。
