# Proxy Config Hub

用简体中文写说明、注释和提交信息。项目使用 Node.js 24+、npm、ESM 和严格 TypeScript。

## 从使用场景定位改动

- `config/nodes.yaml` 和 `config/policy.yaml` 管理两端共用的节点偏好、菜单和分流。地区、城市与识别词见 `data/`。
- `config/mihomo.yaml` 与 `config/loon.lcf` 保留各客户端的原生能力。`src/` 负责解析、校验和生成。脚本由宿主执行，运行时使用标准 JavaScript。
- `build.ts` 把三个成品写入 `dist/`，用实际脚本和虚构节点生成 `preview/`。调整产物请改对应的输入或生成器。

## 验收

- 初次使用执行 `npm ci`，修改后运行 `npm run check`。快速看产物可用 `npm run build`。
- 以独立的小型样本验证行为。当前成品按当次配置检查，保留调整业务默认偏好和分流顺序的自由。
- 使用模拟订阅和文档网段做验证。涉及真实客户端时，保护正在使用的网络设置与凭据。
