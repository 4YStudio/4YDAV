<align align="center">
  <img src="4ydav_hero.png" width="100%" alt="4YDAV Hero Mockup">
</align>

# 4YDAV: Premium WebDAV Cloud Storage 🚀

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20+-green.svg" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-4.19-blue.svg" alt="Express">
  <img src="https://img.shields.io/badge/UI-Glassmorphism-purple.svg" alt="UI Theme">
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License">
</p>

**4YDAV** 是一款为极客打造的高颜值、私有化 WebDAV 云盘。它将传统的 WebDAV 协议与现代化的 Web UI 融合，兼具文件同步的稳健性与 Web 端操作的丝滑体验。

---

## ✨ 核心亮点

-   **💎 极致美学 UI**：采用最新的 **Glassmorphism（毛玻璃）** 设计语言，全屏沉浸式布局，支持动态入场动画。
-   **⚡ 全能文件操作**：支持拖拽上传、新建文件夹、重命名、移动、复制、一键星标收藏。
-   **🔍 毫秒级搜索**：内置实时搜索与多维排序（名称、日期、大小），文件夹切换顺滑自然。
-   **🖼️ 智能在线预览**：
    *   **图片预览**：支持几乎所有常见图片格式。
    *   **安全文本预览**：支持代码、配置、文档实时预览，内置 **512KB 体积熔断** 保护。
-   **📊 仪表盘监控**：左下角实时显示后端存储状态及磁盘配额占用情况。
-   **🔒 工业级安全**：集成 **Global Basic Auth** 全站令牌验证，开启“进门即保护”模式。
-   **🧬 部署简单**：纯 Node.js 环境运行，内置一键迁移脚本。

---

## 🚀 快速开始

### 环境依赖
-   **Node.js**: v18.0.0+
-   **包管理**: npm, yarn 或 pnpm

### 1️⃣ 克隆与安装
```bash
git clone https://github.com/yourusername/4YDAV.git
cd 4YDAV
npm install
```

### 2️⃣ 环境配置
复制并修改根目录下的 `.env` 文件：
```env
PORT=1900
WEBDAV_USER=admin
WEBDAV_PASSWORD=你的安全密码
STORAGE_PATH=./storage
```

### 3️⃣ 启动服务
```bash
npm start
```
访问 `http://localhost:1900` 即可开启你的私有云之旅。

---

## 📦 备份与生产迁移

我们为生产环境设计了缜密的迁移方案：

-   **备份**：执行 `sh backup.sh` 即可生成全量加密压缩包（含代码+配置+存储数据）。
-   **恢复**：将备份包上传至新服务器，执行 `sh restore.sh backup_file.tar.gz` 即可秒级复活。

## 🛠️ 技术架构

-   **Runtime**: Node.js (ESM Mode)
-   **Backend Framework**: Express.js
-   **WebDAV Engine**: webdav-server v2
-   **Frontend**: Vanilla JS + CSS3 + FontAwesome
-   **Process Manager**: PM2 (可选)

---

## 📜 开源协议

本项目采用 [MIT License](LICENSE) 开源协议。欢迎提交 PR 和 Issue！

<p align="center">
  <b>Antigravity</b> 设计出品
</p>
