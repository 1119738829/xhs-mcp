# xhs-mcp for Magpie

这是 [ShunL12324/xhs-mcp](https://github.com/ShunL12324/xhs-mcp) 的分叉，作为独立 MCP Server 提供 22+ 个小红书工具（账号管理、搜索、笔记、发布、互动、下载）。

## 本仓库修复了什么

Node 升级到 v24 后，`better-sqlite3` 的原生模块按旧 Node ABI（127）编译，MCP 启动即崩。本分叉在 `postinstall` 中加入 `npm rebuild better-sqlite3`，使每次安装都按当前 Node ABI 重新编译，避免升级 Node 后静默掉线。

## 在 Magpie 中使用

> **重要**：本 MCP 只能通过 `magpie library mcp add` 方式接入 Magpie（独立 Node 进程），
> **不能**作为 Magpie 社区插件安装（`magpie plugin add`）。原因见下文「为什么不做成社区插件」。

```powershell
magpie library mcp add xhs node D:\ai\apps\xhs-mcp\node_modules\@sillyl12324\xhs-mcp\dist\index.js
magpie library sync
```

其他 MCP 客户端（Claude Desktop、Codex CLI 等）直接按上游 README 配置即可。

## 与 magpie-dots-search 的关系

这两个是**完全独立的项目**：

- `magpie-dots-search`：搜索源插件，将小红书内置"点点" AI 接入 Magpie 混合搜索，提供 `xhs_dots_search` / `xhs_dots_note` / `xhs_dots_collect` 工具。
- `xhs-mcp`（本仓库）：独立 MCP Server，提供完整的小红书操作能力（登录、搜索、读笔记、发布、点赞、收藏等）。

两者不互相依赖，可以分别启用。

## 登录与数据

首次使用需调用 `xhs_add_account` 扫码登录，会话持久化在 `~/.xhs-mcp/`。

## 上游来源

- 原项目：[ShunL12324/xhs-mcp](https://github.com/ShunL12324/xhs-mcp)（MIT License）
- 本分叉仅在 `postinstall` 中加入 `npm rebuild better-sqlite3`，其余代码保持同步。

## 为什么不做成 Magpie 社区插件

Magpie 的社区插件（`magpie plugin add`）跑在 Magpie 自带的 **Bun 运行时**里，而本 MCP 的数据库层
依赖 `better-sqlite3` 原生模块——**Bun 至今不支持该模块**（[oven-sh/bun#4290](https://github.com/oven-sh/bun/issues/4290)）。
强行装入会让插件宿主崩溃，连带所有依赖插件的供应商一起 502。

**若要强行合并，必须重写数据库层**：

- 把所有 `better-sqlite3` 调用替换为 Bun 官方的 `bun:sqlite`（API 相近但非完全兼容，需逐个核对）。
- 改动集中在 `src/db/` 目录（schema、accounts、config、downloads、explore 等仓库模块）。
- 这是上游核心代码的大改，会永久偏离上游，后续合并上游更新会变困难。

当前选择：保持独立 Node 进程 + `library mcp add`，稳定且与上游同步成本最低。
