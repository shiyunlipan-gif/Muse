# 数据库设计（微信云开发云数据库）

## 总原则

- 前端不直连数据库，所有读写都走云函数。
- 每个集合在云开发控制台「数据库 → 权限设置」中选择「仅管理员可读写」；云函数以管理员权限访问，前端即使拿到集合名也无法直接读写。
- 10–30 人、100–1000 件资产的规模，云数据库容量和请求量都绰绰有余；主要增长来自资产照片（云存储）和流转日志。
- 所有业务表保留 `createdAt`、`updatedAt`，关键操作写 `asset_logs`，方便追溯。

## 集合清单

### users 用户与角色

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成，同时作为 custodianId 等引用的用户 ID |
| openid | string | 微信 openid，唯一 |
| name | string | 姓名 |
| role | string | super_admin / asset_admin / dept_manager / employee |
| departmentId | string | 所属部门 _id |
| departmentName | string | 冗余部门名，方便列表展示 |
| phone | string | 可选 |
| status | string | active / disabled |
| createdAt / updatedAt | date | 创建/更新时间 |

索引建议：`openid` 唯一索引；`departmentId + role` 组合索引。

### departments 部门

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成 |
| name | string | 部门名称 |
| parentId | string | 上级部门，可空；第一版可只做一级部门 |
| managerId | string | 部门负责人 users._id，可空 |
| sort | number | 排序 |
| status | string | active / disabled |
| createdAt / updatedAt | date | 创建/更新时间 |

索引建议：`status + sort`。

### assets 资产台账

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成 |
| assetCode | string | 资产编号，唯一，二维码内容 |
| name | string | 资产名称 |
| category | string | 类别，如电子设备、办公家具 |
| model | string | 规格型号 |
| serialNo | string | 序列号 |
| departmentId / departmentName | string | 所属部门 |
| location | string | 存放位置 |
| custodianId / custodianName | string | 保管/使用人 |
| purchaseDate | string | 购入日期 YYYY-MM-DD |
| originalValue | number | 原值（元） |
| status | string | idle / in_use / repair / borrowed / scrapped |
| photoFileIds | string[] | 云存储 fileID 数组 |
| remark | string | 备注 |
| createdBy | string | 创建人 users._id |
| createdAt / updatedAt | date | 创建/更新时间 |

索引建议：`assetCode` 唯一索引；`departmentId + status`；`custodianId + status`；`updatedAt` 倒序。

### asset_logs 资产流转日志

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成 |
| assetId | string | assets._id |
| action | string | create / update / assign / return / transfer / repair / scrap / inventory |
| operatorId / operatorName | string | 操作人 |
| fromDepartmentId / toDepartmentId | string | 调拨时记录 |
| fromCustodianId / toCustodianId | string | 领用/归还时记录 |
| detail | object | 变更详情快照 |
| createdAt | date | 操作时间 |

索引建议：`assetId + createdAt`；`operatorId + createdAt`。

### inventory_tasks 盘点任务

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成 |
| title | string | 如 2026 年末全公司盘点 |
| scopeType | string | company / department |
| departmentId | string | 按部门盘点时填写 |
| status | string | draft / in_progress / completed / cancelled |
| totalCount / checkedCount | number | 应盘/已盘数量 |
| createdBy | string | 创建人 |
| startedAt / finishedAt | date | 开始/完成时间 |
| createdAt / updatedAt | date | 创建/更新时间 |

索引建议：`status + createdAt`；`departmentId + status`。

### inventory_records 盘点记录

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成 |
| taskId | string | inventory_tasks._id |
| assetId / assetCode | string | 被盘资产 |
| result | string | normal / missing / damaged / location_mismatch |
| actualLocation | string | 实际位置 |
| photoFileIds | string[] | 盘点照片 |
| checkerId / checkerName | string | 盘点人 |
| remark | string | 备注 |
| createdAt | date | 盘点时间 |

索引建议：`taskId + assetId` 唯一索引（同一任务同一资产只记一次）；`taskId + result`。

### approvals 审批单

| 字段 | 类型 | 说明 |
|---|---|---|
| _id | string | 系统生成 |
| type | string | assign / return / transfer / repair / scrap |
| assetId | string | 相关资产 |
| applicantId / applicantName | string | 申请人 |
| approverId / approverName | string | 审批人，第一版单级审批 |
| status | string | pending / approved / rejected / cancelled |
| reason | string | 申请原因 |
| payload | object | 申请内容，如目标部门、目标使用人 |
| decidedAt | date | 审批时间 |
| createdAt / updatedAt | date | 创建/更新时间 |

索引建议：`approverId + status`；`applicantId + status`；`assetId + createdAt`。

## 容量估算

- assets：1000 条 × 约 1–2KB ≈ 1–2MB。
- asset_logs：按每件资产每年 5 条估算，1000 件 × 5 × 5 年 = 25000 条，约 25–50MB。
- inventory_records：每年全盘 1–2 次，5 年约 10000 条，约 10–20MB。
- users / departments / approvals：可忽略。
- 云存储照片：每件资产 1–3 张、压缩后约 200–500KB/张，1000 件约 0.2–1.5GB，是主要容量项，上传前务必压缩。

结论：数据库远低于云开发基础配额压力线；先用云开发默认/低配环境即可，照片量上来后再扩云存储。定期在云开发控制台导出 assets 和 asset_logs 做离线备份。
