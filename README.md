# 湘潭大学校园网自动登录

使用 Playwright + ddddocr-node 实现湘潭大学校园网自动登录。

## 功能

- 自动检测网络状态
- 自动识别验证码（ddddocr）
- 自动填写账号密码
- 自动勾选协议并登录
- 日志记录
- 跨平台支持（Linux / Windows）
- 支持 npx 运行

## 安装

```bash
npm install
npx playwright install chromium
```

## 配置

复制 `.env.example` 为 `.env`，填入你的学号和密码：

```bash
cp .env.example .env
```

编辑 `.env`：

```
XTU_USERNAME=你的学号
XTU_PASSWORD=你的密码
```

## 使用

### 方式一：npx 运行

```bash
npx xtu-login
```

### 方式二：npm run

```bash
npm run login
```

### 方式三：直接运行

```bash
node login.mjs
```

## 工作流程

1. 使用 curl 获取认证地址（带参数）
2. 启动 Playwright 浏览器访问认证页面
3. 等待 iframe 加载，定位登录表单
4. 自动识别验证码（ddddocr-node）
5. 填写账号密码
6. 勾选协议复选框
7. 点击登录按钮
8. 验证登录结果

## 文件说明

```
├── .env              # 账号密码配置
├── .env.example      # 配置模板
├── login.mjs         # 主登录脚本
├── login.log         # 运行日志
├── captcha.png       # 验证码图片（运行时生成）
└── package.json
```

## 定时任务

### Linux (cron)

```bash
crontab -e

# 每5分钟检测一次
*/5 * * * * cd /你的路径/xtu-login && npx xtu-login
```

### Windows (任务计划程序)

1. 打开"任务计划程序"
2. 创建基本任务
3. 设置触发器：每5分钟
4. 设置操作：启动程序
   - 程序：`node`
   - 参数：`login.mjs`
   - 起始位置：`C:\你的路径\xtu-login`

## 跨平台支持

- Linux：完整支持
- Windows：需要 curl（Windows 10 1803+ / Windows 11 自带）
- 如果 Windows 没有 curl，可通过环境变量禁用代理后使用

## 依赖

- playwright - 浏览器自动化
- ddddocr-node - 验证码识别（ONNX Runtime）
- dotenv - 环境变量管理

## 注意事项

- 验证码识别率约 30-50%，可能需要多次尝试
- 日志文件会记录每次运行详情
- 密码明文存储，请注意文件权限（建议 `chmod 600 .env`）
- 需要 Node.js 18+

## License

MIT