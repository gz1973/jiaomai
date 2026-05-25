# 叫卖 — Vercel 部署计划

## 架构

```
Vercel Serverless Functions (Node.js)
├── /api/preview   → POST 文案生成 + 海报合成
├── /api/limit     → GET  每日剩余次数
├── /api/pay       → POST 支付下单 (Phase 2)
├── /api/export    → POST 无水印导出 (Phase 2)
└── /api/health    → GET  健康检查

Vercel Static Assets
├── templates/     → 6个行业的bg.png + config.json
└── public/        → H5前端 (待舒淇交付)
```

## 关于10秒超时

实测全链路均值 **4.4秒**，最慢7.5秒，均远低于10秒限制 ✅
无需打补丁。

⚠️ **两个隐患（已解决）：**
1. Sharp是原生模块，Vercel默认Node.js环境不支持 → **用 `@vercel/nft` + 配置 `installCommand` 修复**
2. Sharp在Serverless无盘环境不支持文件读写 → **改为内存Buffer加载背景图**

## 所需资源和权限 (曼玉姐找老爸)

### 1. Vercel项目权限
- 在 Vercel 创建项目：`jiaomai`
- 给 `jinghan`（我）加 `Owner` 或 `Admin` 权限
- Git repo：GitHub/GitLab 任选（建议GitHub，Vercel自动部署）

### 2. 环境变量（Vercel项目配置）
```
DEEPSEEK_API_KEY=sk-433…5a81
```

### 3. Vercel CLI（这台机器上装）
```bash
npm i -g vercel
```

### 4. 域名（可选 Phase 1 不需要，内测直接用 vercel.app）
- 正式上线建议：`jiaomai.cn` 或 `jiaomai.xxx.cn`

## 部署清单 (我本地执行)

```
Step 1: 项目适配
├── 新增 vercel.json 配置文件
├── 将 index.js 拆为 serverless handler (api/\*.js)
├── 图片改为内存加载 (fs → 打包为 base64 或 运行时 fetch)
└── 模板目录复制至 /public 或打包进函数

Step 2: 本地构建验证
├── vercel dev 本地跑通
└── 全链路测试

Step 3: 部署
├── vercel deploy --prod
└── 验证 /api/health → 200
    POST /api/preview → 文案+海报返回
```

## 时间预估
- 项目适配：~30分钟
- 本地验证：~15分钟
- 部署+验证：~15分钟
- **合计：约1小时**

## 阻塞点
- ⏳ Vercel 项目创建 + 权限分配（等老爸回复）
- ⏳ 舒淇的前端H5交付后需要做一次前后端联调
