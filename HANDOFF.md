# AI Workbench 项目交接文档

> **最后更新**: 2026-06-24
> **当前阶段**: 智能画布修复与功能完善完成 ✅
> **项目代号**: RHTV (原规划)

## 1. 项目简介

**AI Workbench** 是一个面向影视/广告/短视频创作的 AI 创意工作台，集成了头脑风暴、智能画布、生图、视频生成、分镜编排等模块。

**核心模块**：

| 模块 | 路径 | 状态 |
|------|------|------|
| 头脑风暴 (Brainstorm) | `frontend/src/modules/brainstorm/` | ✅ 已完成 |
| 智能画布 (Canvas) | `frontend/src/modules/canvas/` | ✅ 已完成修复与完善 |
| 生图 (ImageGen) | `frontend/src/modules/image-gen/` | ✅ 已完成 |
| 分镜编排 (Timeline) | `frontend/src/modules/timeline/` | ✅ 已完成 |
| 设置 (Settings) | `frontend/src/pages/SettingsPage.tsx` | ✅ 已完成 |
| 后端 API | `backend/app/` | ✅ 已完成（FastAPI） |

**技术栈**：
- **前端**: React 18 + TypeScript + Vite + Tailwind CSS + Zustand + tldraw v5.1.1
- **后端**: Python 3.11 + FastAPI + Pydantic v2
- **存储**: 本地 JSON 文件存储（`backend/data/`）

---

## 2. 快速启动（新电脑）

### 2.1 环境要求

- **Node.js**: >= 18.0.0
- **Python**: 3.11+
- **包管理**: npm / pip
- **操作系统**: Windows / macOS / Linux 均可

### 2.2 拉取代码

```bash
git clone <你的远程仓库地址>
cd ai-workbench
```

### 2.3 启动后端

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt

# 启动服务（端口 8000）
python -m uvicorn app.main:app --reload --port 8000
```

**后端地址**: http://localhost:8000
**API 文档**: http://localhost:8000/docs

### 2.4 启动前端

新开一个终端：

```bash
cd ai-workbench/frontend
npm install
npm run dev
```

**前端地址**: http://localhost:5173（默认）

### 2.5 访问项目

1. 打开浏览器访问 `http://localhost:5173`
2. 默认跳转到 `/projects` 页面
3. **必须先创建或选择一个项目**（项目是所有数据隔离的最小单位）
4. 进入项目后可使用侧边栏切换各模块

---

## 3. 当前重点：智能画布

### 3.1 画布功能清单

画布是项目的核心可视化创作空间，已完成以下功能：

#### 基础能力
- [x] 6 种节点类型（文本、图片、视频、音频、脚本生成、分镜序列）
- [x] 节点创建（添加节点菜单 + 拖拽）
- [x] 节点选中、移动、删除、复制
- [x] 节点连线（端口拖拽创建，支持类型检查）
- [x] 节点配置（右侧面板编辑）
- [x] 自动保存（2 秒防抖）+ 手动保存
- [x] 撤销/重做（Ctrl+Z / Ctrl+Y，tldraw 内置）

#### RHTV 特色功能
- [x] **深色主题**：背景 `#0f0f1a`，卡片 `#1a1a2e`，紫色主色调，毛玻璃效果
- [x] **节点浮动工具栏**：选中节点时上方居中显示（运行/复制/删除/加入Agent）
- [x] **可拖动 Agent FAB**：右下角 72px 圆形按钮，多层渐变+发光+呼吸动画
- [x] **右键菜单**：含边界检测、z-index 9999、深色样式
- [x] **连线颜色按数据类型区分**：text 蓝 / image 绿 / video 紫 / audio 橙

#### 数据持久化
- 节点数据：tldraw snapshot 格式（`document` 字段）
- 连线数据：独立数组（`connections` 字段）
- 存储位置：后端 `backend/data/projects/{projectId}.json` 中的 `canvas` 字段

### 3.2 画布文件结构

```
frontend/src/modules/canvas/
├── index.tsx                          # 画布入口（注册6种 ShapeUtil）
├── CanvasErrorBoundary.tsx            # 错误边界
├── components/
│   ├── AddNodeMenu.tsx                # 添加节点菜单
│   ├── ConnectionLayer.tsx            # 连线层
│   ├── NodeContextMenu.tsx            # 右键菜单
│   ├── NodeFloatingToolbar.tsx        # 节点浮动工具栏
│   ├── AgentFab.tsx                   # 可拖动 Agent 助手
│   ├── SaveAsPromptModal.tsx          # 存为提示词模板弹窗
│   ├── StoryboardCellEditor.tsx       # 分镜单元格编辑器
│   └── config/                        # 节点配置面板
│       ├── index.tsx                  # nodeConfigMap 映射
│       ├── TextNodeConfig.tsx
│       ├── ImageNodeConfig.tsx
│       ├── VideoNodeConfig.tsx
│       ├── AudioNodeConfig.tsx        # 新增
│       ├── ScriptGeneratorNodeConfig.tsx  # 新增
│       ├── StoryboardNodeConfig.tsx
│       ├── ConnectionConfig.tsx
│       ├── NodeConfigHeader.tsx
│       └── NodeConfigSection.tsx
├── shapes/                            # 节点 Shape 定义
│   ├── base/BaseNodeComponent.tsx     # 节点基础布局（所有节点共享）
│   ├── text-node/
│   ├── image-node/
│   ├── video-node/
│   ├── audio-node/                    # 新增
│   ├── script-generator-node/         # 新增
│   └── storyboard-node/
└── (shapes-backup/, components-backup/, backup/  # 备份目录，已加入 .gitignore)
```

### 3.3 关键文件说明

| 文件 | 作用 | 修改注意事项 |
|------|------|--------------|
| `canvas/index.tsx` | 画布入口，注册 ShapeUtil，处理保存/加载/拖拽 | 修改前必须先备份；不能删除已有 ShapeUtil 注册 |
| `shapes/*/NodeShape.tsx` | 节点 props 定义（tldraw v5 的 T 验证器格式） | **绝对不要**删除或重命名已有 props，会导致数据丢失 |
| `shapes/base/BaseNodeComponent.tsx` | 节点基础布局（端口、标题、状态） | 改端口位置会影响所有 6 种节点和连线系统 |
| `components/ConnectionLayer.tsx` | 连线系统（创建/预览/跟随/删除） | `NODE_TYPES` 数组必须包含所有 6 种节点 |
| `components/config/index.tsx` | 节点配置面板映射 | 新增节点必须在此添加映射 |
| `shared/store/canvasStore.ts` | 画布全局状态 | 含 Agent 上下文、连线、选中状态 |
| `shared/types/canvas-node.ts` | 节点类型定义 | 新增节点类型必须添加 PortDataType 和 Props 类型 |

---

## 4. 完整进度记录

详见 [PROGRESS.md](./PROGRESS.md)

## 5. 规划文档

完整需求和任务规划：
- `x:/work/.trae/specs/canvas-repair-and-complete/spec.md` - PRD
- `x:/work/.trae/specs/canvas-repair-and-complete/tasks.md` - 任务列表
- `x:/work/.trae/specs/canvas-repair-and-complete/checklist.md` - 验证清单

**注意**：`.trae/` 目录已加入 `.gitignore`，不会推送到 git。新电脑拉取代码后，需要基于此文档和对话上下文继续工作。

## 6. 常见问题

### Q1: 画布加载黑屏？
A: 检查 `shapes/*/NodeShape.tsx` 的 `props` 是否使用 tldraw v5 的 T 验证器格式（旧版 `{ type, validate }` 格式会导致报错）。

### Q2: 节点配置面板不联动？
A: 检查 `canvas/index.tsx` 的 `useEffect(() => { setActiveModule('canvas') }, [])` 是否存在，以及 `handleMount` 中的 `syncSelectedNode` 是否包含新节点类型。

### Q3: 添加新节点类型步骤？
A: 参考 `audio-node` 的实现：
1. 在 `shapes/` 创建节点目录，包含 `*NodeShape.tsx` 和 `*NodeComponent.tsx`
2. 在 `components/config/` 创建 `*NodeConfig.tsx`
3. 在 `canvas/index.tsx` 注册 ShapeUtil
4. 在 `components/config/index.tsx` 添加映射
5. 在 `ConnectionLayer.tsx` 的 `NODE_TYPES` 添加类型
6. 在 `AddNodeMenu.tsx` 添加选项
7. 在 `shared/types/canvas-node.ts` 添加类型定义

### Q4: 备份在哪里？
A: 修改前的备份在 `frontend/src/modules/canvas/shapes-backup/`、`components-backup/`、`canvas/backup/` 目录。**这些目录不推送到 git**（已加入 .gitignore）。

---

## 7. 后续任务建议

1. **完善 AI 后端集成**：当前配置面板中的"运行"按钮只更新状态，未真正调用后端生成 API
2. **Agent 完整功能**：当前 AgentFab 仅支持添加上下文和拖拽，需要完整实现聊天对话能力
3. **节点缩略图导出**：批量导出画布为图片
4. **协作功能**：多人实时协作编辑画布（tldraw 内置 sync 支持）
5. **模板系统**：保存常用画布布局为模板
6. **移动端适配**：当前只针对桌面端优化

---

## 8. 联系方式

如有问题，参考对话历史和以下文件：
- 完整规划：`x:/work/.trae/specs/canvas-repair-and-complete/`
- 交接文档：本文档
- 进度记录：[PROGRESS.md](./PROGRESS.md)
