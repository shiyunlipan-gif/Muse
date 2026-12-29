# 固定资产管理微信小程序

单公司多部门、员工 10–30 人、资产 100–1000 件、不对接财务/ERP 的固定资产管理小程序。

## 技术方案结论

采用 **微信云开发**，不自建服务器：

- 前端：原生微信小程序（WXML / WXSS / JavaScript）
- 后端：云函数（login / assets / departments，后续扩展盘点与审批）
- 数据库：云数据库，前端不直连，所有读写走云函数做权限校验
- 文件：云存储存资产照片和盘点照片，上传前压缩
- 身份：微信 openid + users 表角色（super_admin / asset_admin / dept_manager / employee）

这个规模下自建服务器的域名备案、HTTPS、运维和备份成本没有收益；云开发足够覆盖台账、扫码、盘点、审批和报表。数据结构按规范设计并定期导出备份，未来真要对接财务系统时可迁移。

## 容量估算

- 资产 1000 条约 1–2MB；5 年流转日志和盘点记录约 35–70MB。
- 照片是主要容量：1000 件 × 1–3 张 × 压缩后 200–500KB ≈ 0.2–1.5GB 云存储。
- 并发：30 人内部使用，云函数和数据库请求量很低，低配/默认环境即可起步，在云开发控制台看用量再扩容。

## 项目结构

```text
fixed-assets-miniprogram/
├── project.config.json        # 开发者工具项目配置（appid 为占位 touristappid）
├── miniprogram/
│   ├── app.js                 # wx.cloud.init 初始化
│   ├── app.json               # 页面路由 + tabBar
│   ├── app.wxss
│   ├── config.js              # 云环境 ID 配置（需替换）
│   ├── utils/cloud.js         # 云函数调用封装
│   └── pages/
│       ├── home/home          # 首页概览
│       ├── assets/list        # 资产列表
│       ├── assets/detail      # 资产详情
│       ├── assets/edit        # 新增/编辑资产
│       ├── scan/scan          # 扫码查资产
│       ├── inventory/list     # 盘点任务
│       └── mine/mine          # 我的（身份/角色）
├── cloudfunctions/
│   ├── login/                 # openid 查 users 返回角色
│   ├── assets/                # list/get/getByCode/create/update/stats，含权限校验
│   └── departments/           # list
└── docs/
    ├── DATABASE.md            # 集合、字段、索引、权限规则
    └── PERMISSIONS.md         # 四级角色权限矩阵
```

## 第一步操作指引（从零到跑通）

### 1. 注册小程序，拿 AppID

1. 打开微信公众平台 mp.weixin.qq.com，用公司主体注册「小程序」账号（需要营业执照、管理员微信扫码、对公验证或法人验证）。
2. 登录后进入「开发管理 → 开发设置」，复制 AppID。
3. 同步推进微信认证（企业约 300 元/年）和小程序备案，备案没通过不能正式发布，但不影响先开发调试。

### 2. 用开发者工具导入本项目

1. 安装并打开微信开发者工具，微信扫码登录。
2. 点「导入项目」，目录选择本文件夹 `fixed-assets-miniprogram`。
3. AppID 先填你自己的真实 AppID（导入界面可填），或导入后把 `project.config.json` 里的 `touristappid` 替换为真实 AppID。不要把占位值提交审核。

### 3. 开通云开发，拿环境 ID

1. 在开发者工具顶部工具栏点「云开发」按钮。
2. 按提示开通云开发，创建一个环境（名称如 `fixed-assets-prod`），等待初始化完成。
3. 在云开发控制台「设置 → 环境设置」里复制环境 ID。
4. 打开 `miniprogram/config.js`，把 `your-cloud-env-id` 替换为你的环境 ID。

### 4. 创建数据库集合并设权限

在云开发控制台「数据库」中逐个新建集合：

`users`、`departments`、`assets`、`asset_logs`、`inventory_tasks`、`inventory_records`、`approvals`

每个集合进入「权限设置」，选择「仅管理员可读写」。字段和索引按 `docs/DATABASE.md` 设置（重点：users.openid、assets.assetCode 建唯一索引）。

### 5. 部署云函数

在开发者工具左侧文件树中，分别右键 `cloudfunctions/login`、`cloudfunctions/assets`、`cloudfunctions/departments`，选择「上传并部署：云端安装依赖」。三个都部署成功再继续。

### 6. 创建第一个超级管理员和部门

1. 在开发者工具点「编译」，打开小程序「我的」页面，页面会显示你的 openid（此时提示未开通账号，属正常）。
2. 回到云开发控制台「数据库 → users → 添加记录」，手动新增一条：`openid` 填你的 openid，`name` 填你的姓名，`role` 填 `super_admin`，`status` 填 `active`。
3. 在 `departments` 集合手动新增部门记录，如 `{ "name": "行政部", "sort": 1, "status": "active" }`，每个部门一条。
4. 回到小程序「我的」页面点「重新确认身份」，能看到姓名和 super_admin 角色即成功。

### 7. 验证第一条资产

1. 进入「资产」页点「新增」，填名称、选部门、保存。
2. 列表能看到刚新增的资产，点进详情字段正确。
3. 用资产编号生成二维码贴到实物上（二维码内容只存编号），在「扫码」页扫描应跳到详情。

以上跑通后，下一步再做：员工批量开通、Excel 导入台账、领用/归还/调拨审批、盘点任务云函数、标签批量打印、报表导出。

## 注意事项

- 不要把真实 AppID 以外的密钥写进前端代码；云环境 ID 可以写在 config.js。
- 数据库权限务必设为「仅管理员可读写」，前端一律走云函数。
- 定期在云开发控制台导出 assets、asset_logs 做离线备份。
- 资产照片上传前压缩，避免云存储被原图吃满。
