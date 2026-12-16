# xhs-mcp for Magpie

这是 [ShunL12324/xhs-mcp](https://github.com/ShunL12324/xhs-mcp) 的分叉，作为独立 MCP Server 提供 22+ 个小红书工具（账号管理、搜索、笔记、发布、互动、下载）。

## 本仓库修复了什么

Node 升级到 v24 后，`better-sqlite3` 的原生模块按旧 Node ABI（127）编译，MCP 启动即崩。本分叉在 `postinstall` 中加入 `npm rebuild better-sqlite3`，使每次安装都按当前 Node ABI 重新编译，避免升级 Node 后静默掉线。

## 在 Magpie 中使用

```powershell
magpie library mcp add xhs node D:\ai\apps\xhs-mcp\node_modules\@sillyl12324\xhs-mcp\dist\index.js
magpie library sync
```

或者通过社区插件方式安装：

```powershell
magpie plugin add github:1119738829/xhs-mcp
```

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
