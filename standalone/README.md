# 单文件离线版发布

独立交互 HTML 当前约 106 MiB，超过 GitHub 普通 Git 单文件 100 MiB 上限，因此不提交该构建产物。工作流从 Git LFS 检出模型、贴图与渲染缓存，再在 GitHub Actions 中重新构建。

发布前在 GitHub Desktop 中确认以下文件已由 Git LFS 跟踪。

- 所有 GLB 模型、PBR 贴图及 PNG/JPEG 参考图
- data/rendering/*.bin

首次创建仓库后，在 GitHub 仓库 Settings 的 Pages 中把来源设为 GitHub Actions。工作流会使用 Git LFS 获取发布所需资源。推送到 master 后，检查 Actions 中的 pages.yml 工作流。

独立版发布路径为 https://用户名.github.io/仓库名/standalone/。本地重建命令为 node scripts/build-standalone-hall.mjs。
