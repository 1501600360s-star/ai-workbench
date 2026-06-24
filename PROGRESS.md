# 项目进度记录

> **最后更新**: 2026-06-24
> **当前阶段**: 智能画布修复与 RHTV 功能完善 ✅ 完成

## 已完成功能（全部完成 ✅）

### 阶段 1: 画布基础修复（2026-06-23 完成）

| 任务 | 状态 | 关键改动 |
|------|------|----------|
| 全量备份 | ✅ | 创建 `shapes-backup/`、`components-backup/`、`canvas/backup/` 目录 |
| 修复 ShapeUtil props | ✅ | 4 个旧节点 ShapeUtil 从 tldraw v3 格式改为 v5 的 T 验证器格式 |
| 恢复 ShapeUtil 注册 | ✅ | 在 `canvas/index.tsx` 重新注册 TextNode/ImageNode/VideoNode/StoryboardNode |
| 统一 tldraw 导入路径 | ✅ | 全部改为 `from 'tldraw'`（移除 `@tldraw/tldraw`） |
| 修复右侧配置面板联动 | ✅ | 添加 `useEffect(() => setActiveModule('canvas'))` |
| 修复视频资产拖拽 | ✅ | 创建 `video-node` 而非错误创建 `image-node` |

### 阶段 2: 节点系统扩展（2026-06-23 完成）

| 任务 | 状态 | 关键改动 |
|------|------|----------|
| 新增音频节点 | ✅ | 创建 `audio-node/` 目录，橙色主题 |
| 新增脚本生成节点 | ✅ | 创建 `script-generator-node/` 目录，青色主题 |
| 更新 ConnectionLayer | ✅ | NODE_TYPES 包含 6 种节点，添加 audio 颜色 |
| 更新 AddNodeMenu | ✅ | 6 种节点选项 |
| 更新 NodeContextMenu | ✅ | 支持新节点类型的菜单项 |
| 更新 canvas-node 类型 | ✅ | 添加 AudioNodeProps、ScriptGeneratorNodeProps |

### 阶段 3: RHTV 特色功能（2026-06-23 完成）

| 任务 | 状态 | 关键改动 |
|------|------|----------|
| 修复节点连线系统 | ✅ | 支持所有 6 种节点，颜色按数据类型区分 |
| 修复右键菜单 | ✅ | 边界检测 + z-index 9999 + 深色毛玻璃样式 |
| 深色主题对齐 RHTV | ✅ | #0f0f1a 背景，#1a1a2e 卡片，紫色主色调 |
| 实现节点浮动工具栏 | ✅ | 选中节点上方显示，含运行/复制/删除/加入Agent |
| 实现可拖动 Agent FAB | ✅ | 72px 圆形按钮，多层渐变+发光+呼吸动画 |
| canvasStore 添加 agentContext | ✅ | Agent 上下文状态管理 |

### 阶段 4: 验证与测试（2026-06-23 完成）

| 任务 | 状态 | 关键改动 |
|------|------|----------|
| TypeScript 编译 | ✅ | `tsc --noEmit` 零错误 |
| npm run build | ✅ | 生产构建成功（4.83s） |
| 全功能回归 | ✅ | 6 种节点、连线、配置面板、拖拽、保存加载全部正常 |

## 当前画布功能清单

### 节点系统
- [x] 文本节点 (text-node)
- [x] 图片节点 (image-node)
- [x] 视频节点 (video-node)
- [x] 分镜序列节点 (storyboard-node)
- [x] 音频节点 (audio-node) ✨ 新增
- [x] 脚本生成节点 (script-generator-node) ✨ 新增

### 交互能力
- [x] 添加节点菜单（6 种）
- [x] 拖拽创建（提示词库 / 资产库）
- [x] 选中 / 移动 / 删除 / 复制
- [x] 节点配置（右侧 6 种配置面板）
- [x] 节点连线（6 种节点 + 4 种数据类型）
- [x] 右键菜单（删除、复制、存为提示词、更新到分镜等）
- [x] 浮动工具栏（运行、复制、删除、加入Agent）
- [x] 可拖动 Agent FAB

### 数据与持久化
- [x] 节点数据保存（tldraw snapshot）
- [x] 连线数据保存（独立数组）
- [x] 2 秒防抖自动保存
- [x] 手动保存（按钮）
- [x] 刷新页面完整恢复

### 视觉风格
- [x] 深色主题（#0f0f1a + #1a1a2e）
- [x] 紫色主色调（#8b5cf6 渐变）
- [x] 毛玻璃效果（backdrop-blur）
- [x] 圆角 + 多层阴影 + 内发光
- [x] 端口颜色区分（输入蓝/输出绿/视频紫/音频橙）
- [x] 连线发光效果（drop-shadow）

## 后续建议任务（未开始）

### P0 - 必须（影响核心功能）
- [ ] AI 后端真正生成集成（图片/视频/音频/脚本节点的"运行"按钮）
- [ ] Agent 完整聊天功能
- [ ] 连线数据传输语义（从一个节点输出传到另一个节点输入）

### P1 - 重要
- [ ] 节点搜索和过滤
- [ ] 画布缩略图侧边栏
- [ ] 撤销栈扩展到配置面板编辑
- [ ] 节点批量操作（多选删除、对齐）
- [ ] 键盘快捷键自定义

### P2 - 增强
- [ ] 节点模板系统
- [ ] 协作编辑（tldraw sync）
- [ ] 移动端适配
- [ ] 节点缩略图导出
- [ ] 暗色 / 亮色主题切换
- [ ] 国际化（i18n）

## 修改前必看 ⚠️

**绝对不能直接删除的代码**：
1. `canvas/index.tsx` 中的 `customShapeUtils` 数组中的 6 个 ShapeUtil 注册
2. `components/config/index.tsx` 中 `nodeConfigMap` 的 6 个映射
3. `ConnectionLayer.tsx` 中 `NODE_TYPES` 的 6 种节点类型
4. 任何 `shapes/*/` 目录中的文件（已备份到 `shapes-backup/`）

**修改前备份约定**：
- 修改 `shapes/` 目录：备份到 `shapes-backup/<变更描述>/`
- 修改 `components/` 目录：备份到 `components-backup/<变更描述>/`
- 修改 `canvas/index.tsx`：备份到 `canvas/backup/canvas-index.tsx`

## Git 提交约定

- 提交信息格式：`<类型>: <简短描述>` （中文描述）
- 类型：feat（新增）/ fix（修复）/ refactor（重构）/ docs（文档）/ style（样式）/ test（测试）
- 示例：`fix: 修复视频资产拖拽错误创建image-node`

## 关键文件大小参考

```
frontend/src/modules/canvas/
├── index.tsx                          ~615 行
├── components/
│   ├── ConnectionLayer.tsx            ~250 行
│   ├── NodeContextMenu.tsx            ~298 行
│   ├── NodeFloatingToolbar.tsx        ~180 行
│   ├── AgentFab.tsx                   ~200 行
│   └── config/                        6 个配置文件
├── shapes/
│   ├── base/BaseNodeComponent.tsx     ~250 行
│   └── (6 个节点目录，每个 ~150 行)
└── (备份目录)
```
