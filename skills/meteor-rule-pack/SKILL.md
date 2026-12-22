---
name: meteor-rule-pack
description: 为「流星翻译（Meteor Translate）」浏览器扩展创建、校验与维护网站翻译规则包（rule_pack JSON）。当用户希望针对某个网站定制翻译保护区（跳过代码、用户名、作品名、公式、控件）或仅翻译正文区域并生成可直接导入或发布到社区的规则包时使用。
version: 1.0.0
schema_version: 1
min_app_version: "2.1"
updated_at: "2026-12-08"
manifest_url: https://meteor.jikedongfeng.top/skills/manifest.json
---

# 流星翻译 · 规则包制作 Skill（v1.0.0）

本 Skill 面向所有 AI 助手（Claude、Antigravity、Cursor、Codex、ChatGPT 等），用于**自动生成严格符合流星翻译 `schemaVersion: 1` 的纯声明式规则包（`rule_pack`）JSON**，用户无需手动填写表单即可一键导入插件或发布到社区。

## 0. 版本自检（长期维护约定）

- 当前 Skill 版本：`1.0.0`｜对应包协议：`schemaVersion = 1`｜最低插件版本：`2.1`
- 若你具备联网能力，制作前可先读取 `https://meteor.jikedongfeng.top/skills/manifest.json`，核对 `meteor-rule-pack` 是否有更新版本或字段变更。

## 1. 先选模式：黑名单 vs 白名单

流星翻译默认已自动跳过 `code / pre / kbd / svg / math / input（正文）/ textarea / aria-hidden / 图标字体 / 局部 translate="no"`（注意：下拉菜单 `<select>/<option>` 以及 `placeholder`/`title`/按钮 `input[value]` 属性已放开安全翻译），因此**不需要重复写这些基础标签**。只需针对目标网站的业务结构二选一：

1. **黑名单模式（`mode: "blacklist"`，推荐首选）**：
   - **适用场景**：网站没有目标语言的官方界面（如 GitHub、arXiv、MDN、npm、技术文档站、英文 SaaS 后台）。
   - **做法**：整页 UI、菜单、设置项与正文全部翻译，只把**绝对不能翻的元素**写进 `skip[]`（如用户名、仓库/作品名、文件目录名、代码编辑器、公式容器、编程语言标签、版本号、分支名）。
2. **白名单模式（`mode: "whitelist"`）**：
   - **适用场景**：网站本身已有中文/多语言界面，用户只想翻译帖子/评论/简介正文（如 X、YouTube、Reddit、Hacker News）。
   - **做法**：把正文容器写进 `only[]`，如有正文内需要排除的子块（如脚注、引用编号）再补充到 `skip[]`。

## 2. 选择器编写与安全红线（服务端与客户端双端强校验）

以下规则**必须严格遵守**，否则导入或发布会被直接拦截：

- **纯声明式 CSS 选择器**：严禁包含任何脚本、`javascript:`、`expression(` 或 `<script`。
- **禁止整页通配破坏**：严禁写入 `*`、`html`、`body`、`:root`、`body > *`、`html > *`。
- **禁止全网通配域名**：`match` 必须是具体域名或路径（如 `github.com`、`*.arxiv.org`、`example.com/docs`），不能为 `*` 或 `.*`。
- **稳定性优先**：
  - 优先使用语义属性：`[data-testid="..."]`、`[itemprop="..."]`、`[aria-labelledby="..."]`、稳定结构类名或现代 CSS `:has(...)`（如 `h3:has(> a > span.text-normal)`）。
  - 避免依赖每次构建都会变的纯随机哈希类名（若必须匹配模块类名，使用前缀通配如 `[class*="SidebarAbout-module"]`）。
- **容量限制**：
  - 单包最多 200 条规则（免注册访客直发上限 15 条）；
  - 每条规则最多 60 个选择器，单个选择器 ≤ 240 字符；
  - `testUrls` 最多提供 3 个真实 `https://` 示例验证页。

## 3. 标准 JSON 格式（`schemaVersion: 1`）

```json
{
  "schemaVersion": 1,
  "type": "rule_pack",
  "id": "dev-docs-enhanced",
  "name": "技术文档与学术站增强规则包",
  "summary": "覆盖 arXiv、Hugging Face 与 MDN：保护公式、模型仓库名与代码示例",
  "changelog": "v1.0.0：首次发布，支持 3 个开发与学术常用站点",
  "version": "1.0.0",
  "minAppVersion": "2.1",
  "createdAt": "2026-12-08",
  "updatedAt": "2026-12-08",
  "author": {
    "name": "你的昵称",
    "homepage": "https://github.com/yourname"
  },
  "regions": ["global", "CN", "TW"],
  "languages": {
    "from": ["en"],
    "to": ["*"]
  },
  "tags": ["开发", "AI", "学术"],
  "license": "MIT",
  "rules": [
    {
      "id": "arxiv",
      "match": "arxiv.org",
      "name": "arXiv 论文",
      "desc": "保护作者列表、论文编号与 LaTeX 公式，其余标题摘要与界面正常翻译",
      "mode": "blacklist",
      "only": [],
      "skip": [
        ".authors",
        ".mathjax",
        ".MathJax",
        ".ltx_Math",
        ".dateline",
        ".arxivid"
      ],
      "testUrls": [
        "https://arxiv.org/abs/1706.03762"
      ]
    }
  ]
}
```

### 字段速查表

| 字段 | 必填 | 说明 |
|---|---|---|
| `schemaVersion` | 是 | 固定填 `1` |
| `type` | 是 | 固定填 `"rule_pack"` |
| `id` | 是 | 全局唯一标识（小写字母/数字/`-`/`_`，≤48 字符，不能叫 `official-core`） |
| `name` | 是 | 包名称（≤60 字） |
| `summary` | 建议 | 一句话简介（≤140 字） |
| `changelog` | 可选 | 详细说明与更新日志（≤2000 字） |
| `version` | 是 | 语义化版本号（如 `"1.0.0"`） |
| `minAppVersion` | 是 | 最低插件版本（如 `"2.1"`） |
| `createdAt` / `updatedAt` | 是 | ISO 日期 `"YYYY-MM-DD"` |
| `author` | 是 | `{ "name": "昵称", "homepage": "https://...(可选)" }` |
| `regions` | 是 | 适用地区数组，可选：`global`、`CN`、`TW`、`HK`、`JP`、`KR`、`US`、`EU` |
| `languages` | 是 | `{ "from": ["en"], "to": ["*"] }`（`"*"` 表示全目标语种通用） |
| `tags` | 建议 | 最多 8 个分类标签（如 `开发`、`AI`、`学术`、`社区`、`游戏`、`金融`、`效率`） |
| `license` | 是 | 可选：`CC-BY-4.0`、`MIT`、`CC0-1.0`、`Apache-2.0` |
| `rules[]` | 是 | 站点规则数组（每条含 `id`、`match`、`name`、`desc`、`mode`、`only`、`skip`、`testUrls`） |

## 4. 交付前自检清单

1. 若能访问目标网页，务必实测每个 CSS 选择器确实命中目标节点，且**不会误伤导航、按钮、正文段落**。
2. 核对 JSON 语法严格合法（无注释、无尾随逗号），`blacklist` 模式 `skip` 非空、`whitelist` 模式 `only` 非空。
3. 把生成的完整 JSON 保存为 `<id>-v<version>.json`（或直接输出纯 JSON 代码块），提示用户：
   - 打开「流星翻译 → 右上角 ⚙ 设置 → 社区 → **导入 JSON**」即可立即生效；
   - 测试满意后，前往官网创作者中心 `https://meteor.jikedongfeng.top/creator.html` 使用 Google 登录并导入发布即可分享给社区所有用户。
