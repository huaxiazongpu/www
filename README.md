# 华夏总谱 · 展示站（www）

展示站负责把已发布的宗谱数据呈现给公众，是整个项目里只读的一侧。它不录入、不审核、不修改谱数据；任何内容变更都在录入端完成，经审核发布后由构建流程同步过来。

> 当前状态：仓库根目录 `demo/` 是已上线的静态展示；`server/` 与 `client/` 是前后端分离动态系统。本阶段演示聚焦「用户自己建谱、添加成员、挂父子关系、生成世系网」，设计说明见 [docs/动态修谱站设计.md](docs/动态修谱站设计.md)。技术选型：Node.js + Express + MongoDB + Vue 3。

## 页面结构

| 路由 | 页面 | 内容 |
| --- | --- | --- |
| `/` | 首页 | 项目简介、姓氏导航、已发布谱书数量、最近更新 |
| `/surname/{slug}/` | 姓氏页 | 该姓下所有已发布谱书列表，按版本或地域排列 |
| `/genealogy/{id}/` | 谱书页 | 谱名、版本、编者、年代、来源说明、目录、世系入口 |
| `/genealogy/{id}/tree/` | 世系总览 | 始祖及下 3 代，更深的世代收在分支入口 |
| `/genealogy/{id}/tree/?root={personId}&depth=3` | 分支视图 | 以某人物为根显示 3 代，可继续下钻或回父支 |
| `/person/{id}/` | 人物页 | 姓名、字/号、生卒、籍贯、传记、照片、影像、自传、他人评价、来源 |
| `/search/` | 检索页 | 按姓名、字/号、籍贯、年代、谱书检索，结果直达所在分支视图 |
| `/about/` | 关于页 | 项目说明、数据来源、收录规则、纠错与贡献方式 |

静态生成时，上述路由映射为同名目录中的 `index.html`，分支视图用查询参数而非新目录。URL 一旦发布就保持稳定；人物和谱书使用永久 ID，姓名变化不影响链接。

## 数据来源与契约

展示站只读“发布数据”，不直连录入端的数据库。输入可以是构建时生成的 JSON 文件，例如：

```text
data/published/
├── surnames.json          # 姓氏索引
├── genealogies/
│   └── he-2024.json       # 一部谱书的元信息与目录
└── persons/
    └── he-2024.json       # 该谱下的人物、关系与可见性
```

单个人物对象至少包含：`id`、`genealogy_id`、`branch`、`name`、`alias`、`birth_year`、`death_year`、`native_place`、`bio`、`relations`、`sources`、`visibility`，完整字段见仓库根目录的 README。

展示站对数据有两条硬规则：

1. 只展示 `status=published` 的条目；
2. 只展示 `visibility=public` 的条目。

`registered`、`contacts`、`private` 的内容不进入静态产物。需要登录或授权才能看的内容走带鉴权的接口，前端按权限渲染；如果把它写进静态 HTML，就等于公开。

数据校验应在构建阶段完成：ID 唯一、关系指向存在的人物、来源字段不为空、世代层级无环、非 public 条目未混入。校验失败就中断构建，不让坏数据上线。

## 分层与分页

一部大谱几万人，整棵树不能一次渲染。展示按“分支视图 + 有限深度”组织：

- **总览**：进入谱书先看始祖及下 3 代，规模控制在一屏可扫读。
- **下钻**：每个节点可“展开此支”，切到 `root=<人物ID>&depth=3`，以该人为根再看 3 代；页面提供回父支和世代跳转。
- **上限**：单页节点数建议 200，超过就按下一层分支再切页。分页单位用“分支”，不按固定人数截断，避免把一家人拆到两页。
- **加载**：展开时按需取该分支的 JSON 片段；静态站可预生成常用 root 的页面。检索结果直接链接到人物所在分支视图，不让读者从始祖往下翻。
- **链接稳定**：同一人物可能出现在多个 root 视图里，人物页 URL 只有一个，分支视图的 URL 带参数即可。

## 关键交互

- **世系树**：默认逐层展开、支持折叠分支；到深度上限的节点显示“展开此支”继续下钻；移动端退化成按世代分组的列表，避免横向拖动。
- **人物页**：每个关键字段都能点开对应来源（卷次、页码或扫描件）；照片可放大；视频可播放；关系列表可反向跳转。
- **检索**：姓名支持模糊匹配，字/号、籍贯、年代作为过滤条件；结果标注所属谱书、支派和版本，避免同名人物混淆。
- **纠错入口**：人物页提供反馈链接，指引读者去录入端提交更正；展示站本身不接受提交。

## 技术选型（已定）

动态系统采用前后端分离，源码都在 `www/` 下：

| 层 | 目录 | 技术 |
| --- | --- | --- |
| 后端 API | `server/` | Node.js 22 + Express 4 + Mongoose 8 + MongoDB |
| 前端 SPA | `client/` | Vue 3 + Vite 5 + Vue Router 4 |
| 静态演示 | `demo/` | 原生 HTML/CSS/JS，保留不动 |

密码用 bcryptjs 加盐哈希，登录态用 JWT 令牌，输入校验用 zod；前端开发服务器把 `/api` 代理到后端，开发时同源访问。数据模型的字段（含 `status`、`visibility`、`version`、`updated_at`）严格按仓库根 README 的契约实现。

长期方向仍是"公开内容静态优先、鉴权内容走动态接口"，下面这些基本约定继续有效：

- 构建输入是发布数据目录，输出是纯静态站点，构建过程不联网写数据。
- 可见性过滤在构建时做，产物生成后再扫一遍确认没有非 public 内容。
- 全文检索先做客户端索引；条目规模变大后再评估独立检索服务。
- 页面使用语义化 HTML，中文正文设置合适的字号和行高；图片使用 lazy loading，扫描件按需加载原图。
- 每页有明确的 title 和 description，生成 sitemap，便于搜索引擎收录。
- 不采集访问者的个人信息，不植入第三方统计脚本（除非项目另行决定）。

## 本地运行（动态系统）

前置条件：本机 MongoDB 在 `127.0.0.1:27017` 运行。

```bash
# 1. 后端：安装依赖、准备配置、启动（端口 3001）
cd www/server
npm install
cp config.example.json config.local.json   # 按需改端口、数据库地址、JWT 密钥
npm start

# 2. 导入 demo 数据作种子（幂等，可重复跑）
npm run seed

# 3. 前端：另开终端（端口 5180，/api 自动代理到 3001）
cd www/client
npm install
npm run dev
```

浏览器打开 `http://localhost:5180/`。首页会显示后端与 MongoDB 的连接状态。

### ID 命名空间（三类实体分开）

账号和谱上人物是两类实体，ID 分属不同命名空间，从前缀就能看出是谁：

| 实体 | 前缀 | 例子 | 说明 |
| --- | --- | --- | --- |
| 谱书 | `g-` | `g-mxmlz9xb-69a9` | 一部谱 |
| 网页账号（管理账户） | `u-` | `u-mxmnj8b6-071477` | 登录用户，可管谱、认领人物 |
| 谱上人物 | `p-` | `p-mxmlz9xb-69a9-000000000001` | 谱里的一条人物记录 |

- 账号用 Mongo `_id` 作内部主键，对外统一用 `u-` 业务 ID（JWT、owner/admin/认领人等引用都是它）。
- 人物 ID 格式 `p-<谱短码>-<12位36进制序号>`，保留谱的可读信息，序号全局按谱原子递增。
- 历史遗留的 4 位（`p-he-2024-0001`）与 8 位旧 ID 已于 2026-12-14 用 `scripts/migrate-tail12.mjs` 全量统一为 12 位（现库内 208 个人物全部 12 位、零残留）；同步改写了关系、来源、认领单、审计的引用并补齐计数器，迁移前备份在 `server/backup/2026-12-14-pre-tail12/`。
- PID 在人物详情页顶部显示、可点击复制；谱书人物列表不显示 PID，保持表格清爽。

#### 容量（按"很多代、很多人登记"设计）

| 实体 | 生成方式 | 理论容量 |
| --- | --- | --- |
| 谱书 `g-` | 时间戳(36) + 2 字节随机 | 每毫秒 65536 部，无实际瓶颈 |
| 账号 `u-` | 时间戳(36) + 3 字节随机 | 每毫秒 1600 万，无实际瓶颈 |
| 人物 `p-` | 每谱 **12 位 36 进制**原子递增 | **36¹² ≈ 4.74×10¹⁸ 条/谱**（约 474 亿亿） |

- 人物序号用 12 位 36 进制，单谱容量约 4.74×10¹⁸，是 100 亿的约 4.7 亿倍；考虑历代祖辈、很多代很多人登记，留足余量。
- 序号用 `counters` 集合的 `$inc` 原子取号（`utils/ids.js` 的 `newPersonId`），不再用 `countDocuments` 全表扫描：大谱录入不随规模变慢，并发录入不撞号，删号后不复用旧号。
- 常量在 `utils/ids.js`：`PERSON_SEQ_DIGITS = 12`、`PERSON_SEQ_CAPACITY = 36 ** 12`。旧数据 4 位十进制、过渡版 8 位 36 进制，位数不同，新旧并存安全。
- `scripts/migrate-ids.mjs` 做全库迁移（幂等）；`scripts/seed.js` 与迁移共用 `toPersonId()` 规则，重跑 seed 不会产生旧格式或重复数据。
- 账号业务 ID 在 `2026-12-14` 的迁移中一次性补齐；迁移前的旧 token（sub 为 ObjectId）仍可按内部主键识别，不会让现有登录失效。
- 迁移前完整备份在 `server/backup/2026-12-14-pre-id-migration/`（mongodump，8 个集合）。

当前 API（统一前缀 `/api`）：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查，含数据库连接状态 |
| POST | `/auth/register` | 注册，返回 token 与用户信息 |
| POST | `/auth/login` | 登录（用户名或邮箱），返回 token |
| GET | `/auth/me` | 当前用户，请求头带 `Authorization: Bearer <token>` |
| GET | `/genealogies` | 我的谱书列表（含已公开谱） |
| POST | `/genealogies` | 新建谱书（默认草稿） |
| GET | `/genealogies/:id` | 谱书详情 |
| PUT | `/genealogies/:id` | 编辑谱书，仅主事人 |
| POST | `/genealogies/:id/publish` | 发布：谱书及其人物转 published/public |
| GET | `/genealogies/:id/persons` | 谱下人物列表 |
| GET | `/genealogies/:id/persons/search?q=` | 查人找人：同谱内按 PID（完整/片段）、姓名、字号检索，供父子关系等选人使用 |
| POST | `/genealogies/:id/persons` | 录入人物（草稿） |
| GET | `/genealogies/:id/lineage` | 由 father 关系生成的世系树 |
| GET | `/persons/:id` | 人物详情（含来源与关系） |
| PUT / DELETE | `/persons/:id` | 编辑 / 删除人物 |
| POST / DELETE | `/persons/:id/father` | 设置 / 清除父亲，带防环校验 |
| POST | `/persons/:id/claim` | 主动认领人物，生成申请待谱管理员同意 |
| GET | `/users/search?q=` | 搜账号，用于绑定散户 / 添加管理员 |
| POST | `/claims` | 发起认领 / 加入申请（invite 待本人确认，apply 待管理员同意） |
| GET | `/claims/mine` | 我的待办：待我确认 / 待我审批 / 我发起的 |
| GET | `/claims/genealogy/:gid` | 某谱的申请列表 |
| POST | `/claims/:id/approve` · `/reject` | 同意 / 拒绝申请，按方向校验审批人 |
| DELETE | `/claims/:id` | 发起人撤回待处理申请 |
| GET | `/genealogies/:id/admins` | 主事人 / 谱管理员 / 分支管理员列表 |
| POST / DELETE | `/genealogies/:id/admins` · `/admins/:userId` | 添加 / 移除谱管理员（仅主事人） |
| POST / DELETE | `/genealogies/:id/branch-admins` · `/branch-admins/:userId` | 设置 / 移除分支管理员（仅主事人） |

### 公开展示站（只读，无需登录）

从工作台首页点「进入公开谱库」，或顶部导航「公开谱库」，地址 `http://localhost:5180/view`。所有数据来自 MongoDB，**只出 `status=published` 且 `visibility=public` 的谱与人物**，输出走字段白名单，绝不透出认领人、管理员、贡献者等内部字段。

| 路由 | 页面 | 数据来源 |
| --- | --- | --- |
| `/view` | 公开首页：统计、姓氏导航、最近更新 | `/api/public/surnames` + `/genealogies` |
| `/view/surname/:id` | 某姓下已公开谱书列表 | `/api/public/genealogies?surname=` |
| `/view/genealogy/:id` | 谱书页：谱序、简介、卷次目录、世系入口 | `/api/public/genealogies/:id` |
| `/view/tree/:id` | 横排世系树：分支下钻、折叠、姓名筛选 | `/api/public/genealogies/:id/lineage` |
| `/view/su/:id` | 苏式垂珠图：右起竖排、世次牌、自动加页 | 同上（前端 `utils/suRender.js` 渲染） |
| `/view/person/:id` | 人物页：生平、亲属、出处 | `/api/public/persons/:id` |
| `/view/search?q=` | 检索：姓名/字号/籍贯/行第 | `/api/public/search` |

公开接口（`src/routes/public.js`，无需 token）：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/public/surnames` | 姓氏列表（含公开谱数） |
| GET | `/public/genealogies?surname=&q=` | 公开谱书列表 |
| GET | `/public/genealogies/:id` | 谱书详情 + 公开人物数 |
| GET | `/public/genealogies/:id/lineage?root=&depth=` | 世系树，root 下钻、depth 1~12 |
| GET | `/public/persons/:id` | 人物详情 + 来源 + 直系亲属 |
| GET | `/public/search?q=` | 公开人物检索 |

世系树与苏式版式移植自 `demo/tree.html`、`demo/su.html`（右起槽位、父子淡红线、逐字竖排 tspan、三世→二世自动降档分页）；前端渲染函数是纯 ESM（`client/src/utils/suRender.js`），可独立测试。测试脚本：后端 `node scripts/test-public.mjs`（19 项），前端 `node scripts/test-su.mjs`（14 项）。

### 姓氏编码：同音姓共存

`Surname` 以**汉字 `name`** 为唯一键（unique），拼音 `slug` 只是可重复的检索别名（`he` 能同时查到何、贺、赫、和）。`id` 保留历史拼音值不动，新增同音姓时用汉字码点生成稳定码（`surnameCode('何') = S4F55`）。索引迁移脚本 `scripts/migrate-surname-index.mjs`（幂等）：删掉旧的 `slug_1` 唯一索引，重建 `name_1` 唯一 + `slug_1` 普通索引；迁移前备份在 `server/backup/2026-12-14-pre-surname/`。

### 第三阶段：认领、加入与分级管理

规则（与 root README「修谱的角色与权限」对齐）：

- **认领绑定**：任何人物可绑定一个账号，账号可以是外族散户；绑定须**被绑定人本人确认**（谱方发起的邀请），或**谱管理员同意**（用户自己发起的申请）。同意后写入 `person.claimed_by`，并把该账号加入本谱成员。
- **加入族谱**：用户申请加入，须谱管理员同意后才成为成员；认领人物成功会自动加入。成员可以录入人物，并修改自己录入的条目。
- **主事人**：谱书创建者。可改谱书、发布、审批，并添加或移除管理员。
- **谱管理员**：由主事人添加，可管整部谱的人物与发布，但不能增删管理员（防权限层层扩散）。录入人物不会自动变成管理员。
- **分支管理员**：绑定到某个人物为根（如「第十七世某某」），沿父系追溯判定其本人及所有后代，在这一范围内增删改查；挂父亲时新父亲也须在自己辖区内，防止把手伸出分支。
- 录入人可维护自己录入的人物；认领人可维护自己认领的那一条；所有审批动作都写审计日志。

端到端测试：`node scripts/test-permissions.mjs`（需后端已用最新代码启动）。覆盖 25 项：双向确认、越权拒绝、成员加入、谱管理员、分支管理员子树权限等。

人物编辑页设置父亲/子女、权限页选择分支管理员起始人物时，都可在「从列表选」和「按姓名 / PID 查找」之间切换。粘贴完整 PID 走精确匹配，也可以只输 PID 尾号片段；查询只在本谱范围内生效，会形成父子环的人不会被选中。

已入库的测试账号：`测试族长 / Test123456`（还有 `代理测试员 / Proxy123456`），可直接登录验证。另有一部已发布的测试谱「李氏试修谱」，含李父→李子一条父子关系，可用来看世系图。

谱的任何写操作（创建、编辑、发布、挂关系、删除）都写入 `audit_logs`，记录操作人、动作、改前与改后。主事人和谱管理员可改整部谱；录入人只能改自己录入的人物；越权返回 403。

前端 `npm run build` 生成 `client/dist/`，构建产物不入库。

## 演示页面（demo/）

`demo/` 下是一组可直接打开的静态页面，内容全部为写死的虚构数据，用来确认普通读者看到的谱是什么样子：

| 文件 | 页面 |
| --- | --- |
| `index.html` | 首页：姓氏入口、统计、最近发布 |
| `surname.html` | 何氏：某姓下的谱书列表 |
| `genealogy.html` | 谱书页：概览、卷次目录、世系入口 |
| `tree.html` | 世系图：全谱视图 + 分支视图（每支 3 代），支持折叠、世代筛选、姓名定位、继续下钻 |
| `person.html` | 人物页：生平、自传、照片与影像、他人评价、亲属关系、来源 |
| `search.html` | 检索页：按姓名检索并高亮关键词 |

样式与世系数据分别在 `assets/style.css` 和 `assets/app.js`，无外部依赖，直接用浏览器打开 HTML 即可。世系示例有 35 个节点、跨六世，用于检验层级缩进、连线和折叠交互；`tree.html?root=p0002&depth=3` 是以何宗翰为根的 3 代分支视图。演示数据不进入正式构建产物。

人物页 `person.html` 带完整的资料形态示例：肖像照、家族合影、谱页照片、8 秒家族影像短片（素材在 `assets/media/`），以及生平文字、第一人称自传和三条他人评价；点照片可放大。照片为 AI 生成的示意素材，视频由照片合成，都不是真实历史资料。

## 目录规划

```text
www/
├── README.md              # 本文件
├── demo/                  # 静态演示页面（保留不动，不进入构建）
├── server/                # 后端 API
│   ├── package.json
│   ├── config.example.json # 配置模板（config.local.json 不入库）
│   ├── src/
│   │   ├── index.js       # 入口
│   │   ├── app.js         # Express 应用与路由挂载
│   │   ├── config/        # 读取 config.local.json
│   │   ├── db/            # MongoDB 连接
│   │   ├── models/        # User/Surname/Genealogy/Person/Relation/Source/AuditLog
│   │   ├── routes/        # health / auth
│   │   └── middleware/    # JWT 鉴权 / 错误处理
│   └── scripts/seed.js    # 把 demo 数据导入 MongoDB
└── client/                # 前端 SPA（Vue 3 + Vite）
    ├── package.json
    ├── vite.config.js     # 端口 5180，/api 代理到 3001
    ├── index.html
    └── src/
        ├── main.js
        ├── App.vue
        ├── store.js       # 登录状态
        ├── api/           # fetch 封装 + JWT
        ├── router/        # 路由与登录守卫
        ├── styles/        # 全局样式
        └── views/         # Home / Register / Login / Me
```

具体目录名以实际选型为准，但“输入数据只读、构建产物不入库”这两条保持不变。
