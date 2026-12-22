---
name: meteor-glossary-pack
description: 为「流星翻译（Meteor Translate）」浏览器扩展创建、校验与维护专业术语包（glossary_pack JSON）。当用户希望针对某个领域、语言方向或特定网站批量整理专有名词译法/保留原词规则，并生成可直接导入或发布到社区的术语包时使用。
version: 1.0.0
schema_version: 1
min_app_version: "2.1"
updated_at: "2026-12-08"
manifest_url: https://meteor.jikedongfeng.top/skills/manifest.json
---

# 流星翻译 · 术语包制作 Skill（v1.0.0）

本 Skill 面向所有 AI 助手（Claude、Antigravity、Cursor、Codex、ChatGPT 等），用于**自动生成严格符合流星翻译 `schemaVersion: 1` 的专业术语包（`glossary_pack`）JSON**，支持按目标语种与网站域名精准隔离生效。

## 0. 版本自检（长期维护约定）

- 当前 Skill 版本：`1.0.0`｜对应包协议：`schemaVersion = 1`｜最低插件版本：`2.1`
- 若你具备联网能力，制作前可先读取 `https://meteor.jikedongfeng.top/skills/manifest.json`，核对 `meteor-glossary-pack` 是否有更新版本。

## 1. 术语包设计原则（高质量、零误伤）

1. **精准限定语种与网站范围**：
   - `languages.from` 与 `languages.to` 务必写明（例如英译简中写 `from: ["en"], to: ["zh-CN"]`），插件会自动按用户当前目标语言过滤，避免跨语种错配。
   - `scope.domains`：
     - 通用领域术语（如 AI、金融、医学）可留空 `[]` 表示全网生效；
     - 强垂直/多义领域（如某款游戏、特定框架文档）强烈建议填入限定域名（如 `["factorio.com", "wiki.factorio.com"]`），避免把日常网页里的普通词误翻成游戏黑话！
2. **区分「保持原词」与「统一译法」**：
   - 行业约定不翻译的词（如 `Transformer`、`Token`、`RAG`、`Docker`、`Kubernetes`）：`dst` 留空 `""` 或填与 `src` 相同，插件会自动包裹不翻译标记。
   - 需要统一译法的专业词（如 `Prompt -> 提示词`、`Fine-tuning -> 微调`、`Hallucination -> 幻觉`）：填写最简洁通用的行业标准译法。
3. **严格避免误伤高频日常词**：
   - 避免收录过短、过于泛化的单字/通用英文词（如 `run`、`set`、`map`、`key`、`state`、`model`、`table`），除非该术语包明确限定了窄域名 `scope.domains` 或使用了复合词组（如 `State Machine`、`Hash Map`、`Foundation Model`）。
   - 词条按不区分大小写自动去重，建议优先放高区分度复合词组和专有名词。

## 2. 安全与容量红线（服务端与客户端双端强校验）

- **译文严禁包含任何网址**（`http://` / `https://`）或广告引流内容，否则发布会被自动拦截。
- **容量上限**：
  - 单包最多 2000 条词条（免注册访客直发上限 200 条）；
  - 单条 `src` ≤ 80 字符，`dst` ≤ 120 字符，`note` ≤ 140 字符；
  - `scope.domains` 最多 40 个域名。

## 3. 标准 JSON 格式（`schemaVersion: 1`）

```json
{
  "schemaVersion": 1,
  "type": "glossary_pack",
  "id": "ai-llm-zh-cn",
  "name": "AI 与大模型常用术语包",
  "summary": "保护 Token、Transformer、RAG 等高频 AI 专业词并统一中文译法",
  "changelog": "v1.0.0：收录 AI / LLM 领域核心术语",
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
    "to": ["zh-CN"]
  },
  "tags": ["AI", "开发", "学术"],
  "license": "CC0-1.0",
  "scope": {
    "domains": [],
    "caseSensitive": false
  },
  "entries": [
    { "src": "Transformer", "dst": "Transformer", "note": "保持原词", "wholeWord": true },
    { "src": "Prompt", "dst": "提示词", "note": "AI 交互指令", "wholeWord": true },
    { "src": "Fine-tuning", "dst": "微调", "note": "模型后训练", "wholeWord": true },
    { "src": "Hallucination", "dst": "幻觉", "note": "模型编造事实", "wholeWord": true }
  ]
}
```

### 字段速查表

| 字段 | 必填 | 说明 |
|---|---|---|
| `schemaVersion` | 是 | 固定填 `1` |
| `type` | 是 | 固定填 `"glossary_pack"` |
| `id` | 是 | 全局唯一标识（小写字母/数字/`-`/`_`，≤48 字符） |
| `name` | 是 | 术语包名称（≤60 字） |
| `summary` | 建议 | 一句话简介（≤140 字） |
| `changelog` | 可选 | 详细说明与更新日志（≤2000 字） |
| `version` | 是 | 语义化版本号（如 `"1.0.0"`） |
| `minAppVersion` | 是 | 最低插件版本（如 `"2.1"`） |
| `createdAt` / `updatedAt` | 是 | ISO 日期 `"YYYY-MM-DD"` |
| `author` | 是 | `{ "name": "昵称", "homepage": "https://...(可选)" }` |
| `regions` | 是 | 适用地区：`global`、`CN`、`TW`、`HK`、`JP`、`KR`、`US`、`EU` |
| `languages` | 是 | `{ "from": ["en"], "to": ["zh-CN"] }` |
| `tags` | 建议 | 最多 8 个分类标签 |
| `license` | 是 | 可选：`CC-BY-4.0`、`MIT`、`CC0-1.0`、`Apache-2.0` |
| `scope` | 是 | `{ "domains": ["可选限定域名"], "caseSensitive": false }` |
| `entries[]` | 是 | 词条数组：`{ "src", "dst", "note", "wholeWord": true }` |

## 4. 交付前自检清单

1. 排查是否有易误伤日常句子的单字/泛化词（必要时改为复合词组或收窄 `scope.domains`）。
2. 检查去重（同 `src` 忽略大小写不重复），确认没有任何 `dst` 含网址或空 `src`。
3. 核对 JSON 严格合法，保存为 `<id>-v<version>.json`（或输出纯 JSON 代码块），提示用户：
   - 打开「流星翻译 → 右上角 ⚙ 设置 → 社区 → **导入 JSON**」立即生效；
   - 前往官网创作者中心 `https://meteor.jikedongfeng.top/creator.html` 使用 Google 登录并导入发布即可分享给社区所有用户。
