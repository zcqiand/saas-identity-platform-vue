# CHANGELOG — saas-identity-platform-vue

格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

- chore(tree): **M00.F02.I06/I07 树行翻废弃（2026-12-08 人裁① invitations 链全家族退役的树面收口，2026-12-28 批 C 挂账清偿）**——人批 tree-change 提案（废弃类人裁，令牌单笔 Edit 翻行），代码面零 invitations 残留（全仓扫描在案）。门 L5 exit 0（72 条引用完整）。兄弟仓同步：邀请链树面收口 12 仓满格收官（miniprogram/angular/react/flutter 先行批 + 本批 8 仓）。
- chore(gen-shared): marker 刷至 shared ff07347（2026-12-28 CT SSOT §3 staleness 收账）——本批 shared i18n 种子 B 案推进的机械连带，gen 复跑生成物零 diff，仅补 marker 同步账。
- fix(login): **登录页语言切换器移到登录按钮下方（2026-12-27 用户令「切换语言要放到登录按钮下面」）**——`src/pages/LoginPage.vue` 删除 `CardHeader` 右侧 `w-36 shrink-0` 列（标题/说明恢复全宽），切换器移到 `</form>` 之后、演示账号分隔区之前（`mt-4` 包裹）；切换器本体 `w-full` 与登录按钮同宽，布局不变形。登录 i18n 测试零改动。兄弟仓同步清单：saas-nextjs/react/angular/flutter/swift、lab-swift 同批回放。
- feat(i18n): **六语登录镜像波（2026-12-26，TDD red-first，全门 L0-L5 exit 0）**——同批用户需求「saas+lab 案例仓增加英/日/简/繁/德/西六语，登录时选语言并确保界面不变形」（方案 A：Phase 1 只译 UI chrome，数据库/测试数据/后端契约零改动，CT 无需同步；Phase 2 参考数据 code→label 映射挂账）。实现：零依赖 i18n 内核 `src/i18n/{messages,index,use-i18n}.ts`（zh-CN 默认 + zh-TW/en/ja/de/es；原生语言名；zh-CN 键集类型基；`saas.locale` localStorage + `saas_locale` cookie 回退 + `<html lang>`；`t()` 占位符替换与 zh-CN 回退）+ `src/components/app/language-switcher.vue`（登录页挂载六语选择器）；LoginPage 文案全量 t() 化，标题/说明/状态 `break-words`，切换器 `min-w-0`+`truncate` 防长德语/西语撑破布局；BackendBadge 菜单标签本地化；登录页读 `?locale=` 合法即落地；`buildSsoReturnUrl` 仅非默认语言追加 `?locale=<code>`（默认 zh-CN 保持既有 URL 形状，backend 参数不变）。测试：`tests/unit/i18n.test.ts` 7 例 + `tests/integration/login-i18n.test.ts` 6 例 + `tests/integration/sso-return-url.test.ts` locale 随行 1 例；phase lock 合规（L4 红证 → 出红区 → 实现 → 全门 L0-L5 exit 0）。兄弟仓同步清单：saas-nextjs 试点先行；saas-react / saas-angular 本轮同批收官；跨仓共享 i18n SSOT 升格 shared 需人批；Phase 2 参考数据翻译挂账。
- chore(gen-shared): marker 刷至 shared 47ad8c1（2026-12-22 CT SSOT §3 staleness 零 diff 收账批）——invitations 死模型清理镜像已随 0aa9bf7 回放波在库，gen 复跑生成物零 diff，仅补 marker 同步账。本仓门 2026-12-22 fix3 轮 rc=0（树字节不变）。
- fix(test): user-list「编辑成员」集成测试自清理——编辑后把 alice 邮箱改回种子值
  alice@acme.io（2026-12-22）。红证据=saasp 门串行序中后跑的后端栈门吃残留假红
  （django /me 断言 alice@acme.io 实得 alice2@acme.io，重灌 saas_test 后复跑翻绿
  钉死残因）；本测试只改不还原是污染源。mobile 13800000000 清不掉属契约绑定
  良性残留（页面语义 mobile 空串→undefined=不变更；无断言依赖，前端门入口
  global-setup 重灌自清）。修后全门 L0-L5 exit 0。
  兄弟仓同步清单：saas-identity-platform-react（同形测试同批回放）。

- docs(screenshots): **截图审核批①正式件入库（15 张，2026-12-21）**——按功能子项编号+序号命名（M00.F01.I01-01.png 形，同子项多图靠序号分），来源=saas-identity-platform-e2e ui-review 截图 tour 分发（teardown copyShotsToRepos，白名单=manifest 桩）；再生=跑 e2e 仓截图 tour。书/课件天然素材。

- feat(1.C-5 OAuth 回跳 backend 参数发送端·2026-12-13 人裁，正典镜像 saasp
  buildSsoReturnUrl)：登录页四处 OAuth 回跳构造（auto-return onMounted / 已登录
  跳板 authorize / onSubmit oauthReturn / onSubmit 跳板）统一收口
  `src/lib/sso-return-url.ts` `buildSsoReturnUrl(redirectUri, code, state)`——
  切换器选择随回跳以 `?backend=<key>` 传给 RP（lab 侧接收端在 state 校验通过后
  落地自家选择）。TDD：`tests/integration/sso-return-url.test.ts` 3 例 +
  `tests/integration/oauth-return-backend.dom.test.ts` 2 例（auto-return 路径
  零网络接线钉，href Proxy/mountWithProviders 手法镜像 login.test.ts；红证 L4
  在册）。兄弟仓同步清单：saas-react / saas-angular（发送端同形已随波）；
  lab-react / lab-vue / lab-angular（接收端落地回放）。正典=saasp。

- refactor(1.C-4 切换器登录页收口·2026-12-09 人裁，镜像正典 saasp 1.A⑯ acb0443 /
  saas-react e5637c8 同批)：
  - **nextjs 即真默认**：`backend-config.ts` 增 `DEFAULT_BACKEND_KEY = "nextjs"`，
    `getSelectedBackend()` 未选/无效 key（含跨构建遗留）浏览器档归一 nextjs，
    SSR 档仍返 ""（env 同源语义不归一）；「env 默认（部署配置）」下拉项退役
  - **切换器只放登录界面**：`app-shell.vue` footerExtras 挂载与 import 整撤
    （内页授权面不露切换器）；登录页挂载不动；LoginPage 不可达文案去「env 默认」字样
  - 下拉加宽 `w-56` → `w-80`（七栈长 URL 不折行）
  - TDD：`tests/unit/backend-config.test.ts` 增「1.C-4 真默认 nextjs 归一」4 例
    （jsdom 全仓档：SSR 用 `vi.stubGlobal` 双删模拟）；`tests/integration/login.test.ts`
    2 条旧 env-默认契约测试翻转 + 增 app-shell/login 源文件挂载面断言合并例
    （红证 L3 TS2305 缺导出在册 19:55:59 → 实现转绿；触碰两文件 20/20 绿先行验证）
  - ARCHITECTURE.md 随批重制（2026-12-09 用户令：自动重制非清理）——mermaid 后端面/
    模块表/时序图/env 表/端口段全量更新为七栈+真默认+仅登录页
  - 兄弟仓同步清单：saas-angular / lab-react / lab-vue / lab-angular
    （1.C-4 同批回放随推）；正典=saasp acb0443
- refactor(计数卡第三批·2026-12-08 人裁)：AdminUsersListPage「用户列表 (N)」与
  MenuTreePage「菜单树 (N 项)」卡片级复述计数退役——页头 h1 已承载单标题
  （react 4e4b2ee 同批镜像）。
  兄弟仓同步清单：三仓（react 4e4b2ee / angular 同批）收官。
- refactor(contract): 2026-12-08 人裁①③批回放（shared 0aa9bf7，orval 重放 marker 同步）：
  - 生成面：`TenantMembersInviteTenantUser*` 客户端与 `TenantMember` / `TenantMemberView`
    模型删除（页面无邀请 UI，纯生成面收口）；`AuthorizeCodeRequest.scope` 改必填
  - 手写面：`lib/oauth-flow.ts` `oauthAuthorize` scope 参数改必填（人裁③ 同形），
    live 集成测试 5 调用点补 `scope: "lab.read"`（CT 正典值）
  - 树镜像 I06/I07 废弃提案预置（approved=false，待人 --approve）
  - 兄弟仓同步清单：nextjs d24edf4 / flutter 8fbc684 / react（同批回放随推）
- feat(api): **后端切换器三→七栈扩容（2026-12-07 人裁批：镜像 saas-react a2569fc /
  saas-angular 9a7b71d 同批裁定）**——`BACKENDS` 注册表 +rails/:5106 +fastapi/:5107
  +laravel/:5110 +go/:5111，prod 域名表 `saas-<stack>.xiangru.uk`；消费面
  （`SELECTABLE_BACKENDS`/`resolveBaseUrl`/`getApiBaseUrl`）三字段 const 形状本仓
  原生，扩表即语义齐。入列判据=CT TARGETS 全契约管理后端 + prod 域名探活
  （2026-12-07 实测七 saas 域名全过）；不入列挂账：ktor（X09 槽契约缺面）、
  django（未进 deploy 链）。Dockerfile 无涉（prod 表=常量非 VITE 烘焙键，
  坑 A.4 免疫形状；本仓烘焙默认 VITE_API_BASE_URL=aspnetcore 保持不动）。
  TDD：tests/unit/backend-config.test.ts 5 例（L4 红证 23:08 在册 → 七栈表落盘 →
  全量门 L0-L5 exit 0）。兄弟仓同步清单：——1.C-1 切换器七栈至此**四前端仓全落**
  （lab-react 3f3c9fe / lab-vue 644f02d / lab-angular a300a14 / saas-angular 9a7b71d /
  saas-react a2569fc / 本仓），mirror debt 清偿收官。

- test(role-menu-grant CI 4 连红根修)：CI 冷机 dev server 冷编译 404 指纹
  （本文件头注在册）落到「先跑的用例」——beforeEach 只热了 POST /roles（集合）
  与 PUT /menus（授权路由），页面挂载首发的 GET /roles/{roleId}（详情路由）
  全 run 首次命中→404→roleQ retry:false 死在错误态→页头永远渲染「…」占位
  （CI run 47600100858 起四连红实录：expected '角色 …（…）…' to contain
  'P2 授权页临时角色'；本地 dev server 常温全绿故未暴露）。修法沿本文件
  putGrantWithRetry 正典形状推广 with404Retry 公共包装，beforeEach 增
  warmRoleDetailRoute 预热详情路由。PUT 原逻辑零行为变化。

- refactor(页面单标题收口第二批·扩展 2026-12-06 人裁三连)：① AppListPage
  「应用列表 (N)」CardTitle 撤除（第四处，页头 应用维护）——CardHeader 整块
  退役，import 清理；② TenantListPage 双标题退役——PageHeader description
  （管理 SaaS 平台上的所有租户账号 + ·已选中 ACME Corp(acme) #description
  slot）与「租户列表 (N)」CardTitle 整撤，selectedKey 兜底链退役（选中态由
  行高亮承载）；③ 顶栏 whoami 邮箱徽标退役（与 UserMenu 身份展示重复）——
  app-shell whoamiQ/whoami/useMeWhoami 整链摘除，邮箱身份只由 UserMenu 承载。
  镜像树 M01.F01.I01 退回开发中（UI 锚摘除后前端无 /me 消费面；「已上线→
  开发中」不在 mirror 免批三类，走人批正门：提案 --report 影响面仅流程表
  1 处引用，2026-12-06 人批准，令牌绑定 sha=3c7dffcb86ac29d0 一写即焚已验）。
  angular fed4dfe / react cfb1b8f / nextjs 9d82898 同批。钉面：app-list
  「无卡片级复述标题」/ tenant-list「无复述副标题与卡片级标题」与两条 (acme)
  复述翻转 / breadcrumb「顶栏 whoami 徽标退役」（header 元素锚——.topbar 类
  本仓不存在，首版误用致 empty wrapper 抛错）。红先：L4 红证 2026-12-06T14:35
  5 failed | 15 passed 实录（phase lock 红进绿出正门）；修复后三文件 20/20
  绿，全量门 L0-L5 exit 0。

- refactor(卡片级复述标题退役 2026-12-06 人裁，页面单标题收口第二批)：
  UserListPage「租户成员列表 (共 N 人)」(data-testid=user-total) /
  RoleListPage「角色列表 (N)」/ TenantApplicationsListPage「租户应用列表 (N)」
  三页 CardTitle 撤除——页头 h1（租户成员/租户角色/租户应用）已承载标题，
  卡片级复述是第二标题（angular 同批镜像；2026-12-06 截图人工复核实锤）。
  RoleList/TenantApplications 两页 CardHeader+CardTitle 整块退役（CardHeader
  仅承载该标题），CardHeader/CardTitle import 随之清理；UserListPage 保留
  CardHeader（承载筛选工具行）。钉面翻转：user-list 断言 user-total 为 null +
  body 不含 租户成员列表；ta 断言 wrapper 不含 租户应用列表（旧名双禁保留）；
  role-list 新增「无卡片级复述标题」钉面。红先：L4 红证
  2026-12-06T14:10 3 failed | 23 passed 实录（phase lock 红进绿出正门）；修复后
  三文件 26/26 绿，全量门 L0-L5 exit 0（途中 Prettier L1 一轮 --write 修后绿）。
  正源 angular 2a2e077；react/nextjs 同款镜像接续本批。
- refactor(页面单标题 2026-12-06 人裁镜像)：租户上下文复述副标题退役——
  RoleListPage/UserListPage/TenantApplicationsListPage 三页 PageHeader
  `:description="\`${tenantLabel} 的…\`"`（角色矩阵/所有成员/应用订阅）绑定撤除，
  useTenantStore import + tenantStore + tenantFor + tenantLabel computed 取名链
  随之整链退役（顶栏租户切换器已承载该信息；tenant-store 本体保留——LoginPage 仍消费）。
  范围裁定与 nextjs 正源同：职责说明类（tenants 页·已选中）与实体上下文类
  （确认弹窗 description、授权页角色名）保留。红先：三 spec 各加「页面单标题」
  钉面（L4 红证 2026-12-06T12:33 3 failed | 22 passed 实录，phase lock 红进绿出）；
  修复后单文件 25/25 绿，全量门 L0-L5 exit 0。正源 nextjs e4ff544；angular 同款镜像另批。
- fix(role-menu-grant 覆盖式初始化 2026-12-06 人裁 bug 修复家族形回放)：页面侧
  dirty 守卫——用户勾选/清空后 grant 数据（重）到达不再冲掉编辑（react c8d9ed7 /
  nextjs 88dc3f4 同款；本仓页 grant 未落地时整页 PageLoading 挡交互，暴露面是
  保存后 refetch/失效重取的数据重到达）。红先：tests/integration/role-menu-grant.test.ts
  新钉面用例「清空后 grant 数据重到达不冲掉用户清空」——invalidateQueries 驱动真链路
  refetch 确定性重到达，旧 watch 计数冲回 N（L4 红证 2026-12-06T10:46，322 行断言实录）；
  修复后全量门 L0-L5 exit 0。
- fix(终审清偿+取消订阅假红根修 2026-12-05)：①终审 Important 清偿——`src/api/endpoints/title.schemas.ts` 6 处手删 eslint-disable 回退（生成物只认生成物，回退后 L2 复验绿）；②终审 Minor——user-list dave 用例「添加」文案寻址改 data-testid=member-pick-confirm 寻址（文案改时寻址静默落空）；③tenant-applications 取消订阅用例位置寻址改内容寻址——nextjs list 无 ORDER BY（PG 物理序），种子 lab-management 行物理在前、erp 是本文件首用例新 POST 在后，按位置取首行必错挂（「取消订阅确认弹窗标题显示应用名称」两连红实锤：首行按钮落 lab-management、标题显示建筑工程实验室管理系统）；改按「企业资源计划系统」锚 ERP 行再点其自身取消订阅按钮；头注「种子无 tenant_application 行」陈旧断言同批改真（seed-db.mjs §6 每租户 × lab-management 一行）。修复后 L0-L5 exit 0。
- feat(REQ-2026-038 vue 回放 2026-12-05)：react 425c06d 批 vue 同款回放落地（T1-T5 全量）——T1 成员页搜索选人+文案镜像；T2 admin/users 平台用户只读页+路由+侧边栏（M01.F05.I01 树镜像登记 GA，token sha 6f99e92b9864a877 已焚）；T3 顶栏 UserMenu+AppSwitcher（登出收进菜单）；T4 面包屑+PATH_SEGMENT_LABELS；T5 五页文案与结构镜像——status.ts 上收 nextjs HEAD 两态（ADR-0057：tenant 1=active/0=suspended）、crud-dialog password/disabled/data-testid 三件套、tree-table.ts 纯函数移植（buildTree/treeOptionLabel/parentMenuOptions，全角空格缩进+（无，顶级）占位）、TenantList（选中态+代码列+编辑锁 tenantKey）/RoleList（租户角色+代码列）/AppList（客户端 ID/授权范围+幻影字段剔除）/TenantApplications（客户端 ID 前置定宽+取消订阅用应用名）/MenuTree（分组/页面/操作类型列+父菜单树形下拉）/RoleMenuGrant（角色名（代码）描述+单应用授权+摘要卡删除+425c06d 双 toast 修复：save() 唯一 toast 面）逐字镜像；红先纪律全程（红证 20:53/20:59/21:08+21:13/21:29/21:41 六轮实录），L0-L5 全绿收官。同批兄弟仓：angular 同批在跑（另 agent 承载）；nextjs/react 为逐字正源与适配参照（只读未动）。
- fix(select.vue 空值项 2026-12-05)：reka-ui 禁止 SelectItem value=""（空串保留给清空选择语义，setup 断言实录）——「（无，顶级）」顶级占位项 value 恰为 "" 会炸弹窗；组件内部映射哨兵值出惊入选项、选回映射回 ""，v-model 对外契约不变。
- fix(测试选择器 2026-12-05)：tenant-applications 取消订阅用例 role="dialog"→role="alertdialog"（ConfirmDialog 走 reka AlertDialogContent，CrudDialog 的 DialogContent 才是 role="dialog"）；role-menu-grant beforeEach PUT 授权集加 404×3 重试（dev server 端点冷编译偶发 404，react 仓同款指纹）。
- fix(L5 悬空引用 2026-12-03)：`oauth-client.test.ts` 5 处测试标题 M04.F03.I03→M04.F03.I02（树注记「I03 已合并进 I02 双 grant」后测试标题残留旧号；gate L5 悬空引用实录）——只改引用不删行。
- refactor(邀请链退役回放 2026-12-03)：`UserListPage.vue` 摘除邀请成员 UI（按钮/弹窗/INVITE_FIELDS/inviteMut，`M00.F02.I06` data-fn 随迁退役注记）；`user-list.test.ts`「邀请成员：email 前缀用户名的行出现」用例退役（红证据=邀请后无 ivy-… user-row 出现，2026-12-03 gate L4 实录——nextjs 邀请链退役 2026-11-04 人裁的兄弟仓同步项，react 同批已回放）。替代路径=创建成员弹窗（既有用例覆盖）；shared tsp invitations op 退役挂账另批走人批正门（ADR-0029）。树行 I06 归 shared SSOT 不动，trace 缺引用落软告警（nextjs 先例）。angular 同款回放仍挂账。
- chore(gen-shared 2026-12-02)：marker 刷至 shared 5012195（REQ-2026-038 契约补登消费侧对齐——orval 生成面新增 admin-users 组（listSysUsers + Page 信封模型）；本仓零实现消费，客户端产物随 marker 收敛批入库）。family marker 收敛批成员（nextjs 主批同节奏）。

- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。

## [0.2.0] — 2026-08-27

- 初始化台账：Vue 3.5 + Vite 前端。历史变更见 git log 与 `.state/session.json`。
