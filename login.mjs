#!/usr/bin/env node

/**
 * 湘潭大学校园网自动登录脚本
 * 使用 Playwright 自动化登录
 */

// 在导入任何模块前清除代理设置
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
delete process.env.http_proxy;
delete process.env.https_proxy;
delete process.env.ALL_PROXY;
delete process.env.all_proxy;

import 'dotenv/config';
import { chromium } from 'playwright';
import fs from 'fs';
import { DdddOcr } from 'ddddocr-node';
import { execSync } from 'child_process';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 解析命令行参数
function parseArgs() {
  const args = process.argv.slice(2);
  const params = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-u' || arg === '--username') {
      params.username = args[++i];
    } else if (arg === '-p' || arg === '--password') {
      params.password = args[++i];
    } else if (arg === '-h' || arg === '--help') {
      console.log('湘潭大学校园网自动登录');
      console.log('');
      console.log('用法: npx xtu-login [选项]');
      console.log('');
      console.log('选项:');
      console.log('  -u, --username <学号>    登录账号');
      console.log('  -p, --password <密码>    登录密码');
      console.log('  -h, --help               显示帮助信息');
      console.log('');
      console.log('如果没有提供参数，将从 .env 文件读取配置');
      process.exit(0);
    }
  }

  return params;
}

const cmdParams = parseArgs();

// 日志文件路径
const LOG_FILE = './login.log';

// 日志函数 - 同时输出到控制台和写入日志文件
function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  console.log(message);
  fs.appendFileSync(LOG_FILE, logMessage);
}

// 清空日志文件并写入启动信息
fs.writeFileSync(LOG_FILE, `=== 湘潭大学校园网自动登录日志 ===\n启动时间: ${new Date().toISOString()}\n\n`);

// 优先使用命令行参数，其次使用 .env 配置
const username = cmdParams.username || process.env.XTU_USERNAME;
const password = cmdParams.password || process.env.XTU_PASSWORD;

if (!username || !password) {
  log('错误: 缺少账号或密码');
  log('');
  log('使用方式:');
  log('  npx xtu-login -u <学号> -p <密码>');
  log('  npx xtu-login --username <学号> --password <密码>');
  log('');
  log('或在 .env 文件中配置 XTU_USERNAME 和 XTU_PASSWORD');
  process.exit(1);
}

log('=== 湘潭大学校园网自动登录 ===');
log(`学号: ${username}`);

// 用 curl 获取认证地址
async function getAuthUrl() {
  log('\n检测网络状态...');

  const isWindows = os.platform() === 'win32';

  // Windows 和 Linux 通用的 curl 命令，通过环境变量禁用代理
  const curlCmd = isWindows
    ? 'curl -s -L --max-time 10 http://www.baidu.com'
    : 'curl -s -L --max-time 10 --noproxy "*" http://www.baidu.com';

  try {
    const result = execSync(curlCmd, {
      encoding: 'utf-8',
      timeout: 15000,
      env: {
        ...process.env,
        HTTP_PROXY: '',
        HTTPS_PROXY: '',
        http_proxy: '',
        https_proxy: '',
        ALL_PROXY: '',
        all_proxy: '',
        NO_PROXY: '*'
      }
    });

    // 检查响应内容是否包含认证重定向
    if (result.includes('zz.xtu.edu.cn') || result.includes('eportal')) {
      // 解析重定向 URL - 匹配多种格式
      const match1 = result.match(/href='([^']+)'/);
      const match2 = result.match(/href="([^"]+)"/);
      const match3 = result.match(/window\.location\s*=\s*['"]([^'"]+)['"]/);

      const authUrl = match1?.[1] || match2?.[1] || match3?.[1];
      if (authUrl) {
        log(`获取到认证地址: ${authUrl.substring(0, 100)}...`);
        return authUrl;
      } else {
        log('错误: 无法解析认证地址');
        return null;
      }
    }

    // 检查是否能正常访问百度
    if (result.includes('百度') || result.includes('baidu')) {
      log('网络已连通，无需认证');
      return null;
    }

    log('错误: 响应内容异常，无法获取认证地址');
    return null;
  } catch (e) {
    // curl 执行失败
    log(`错误: 检测失败 - ${e.message}`);
    return null;
  }
}

async function login() {
  // 先用 curl 获取认证地址
  const authUrl = await getAuthUrl();

  if (!authUrl) {
    // 网络已通或无法获取认证地址
    log('\n网络已连接或无法获取认证地址');
    return true;
  }

  log('\n启动浏览器...');

  const browser = await chromium.launch({
    headless: true
  });

  const context = await browser.newContext({
    ignoreHTTPSErrors: true
  });

  const page = await context.newPage();

  try {
    // 直接访问认证页面
    log(`访问认证页面: ${authUrl}`);

    await page.goto(authUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });

    // 等待页面完全加载
    log('等待页面加载...');
    try {
      await page.waitForLoadState('load', { timeout: 15000 });
    } catch (e) {
      log('页面加载超时，继续尝试...');
    }

    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(5000);

    const currentUrl = page.url();
    log(`当前URL: ${currentUrl}`);

    // 分析页面并填写登录信息
    log('分析登录页面...');

    // 输出页面标题
    const title = await page.title();
    log(`页面标题: ${title}`);

    // 输出页面 HTML 内容摘要
    const htmlContent = await page.content();
    log(`HTML长度: ${htmlContent.length} 字符`);

    // 等待 iframe 加载
    log('等待 iframe 加载...');
    await page.waitForTimeout(3000);

    // 尝试等待 iframe 元素出现
    try {
      await page.waitForSelector('iframe', { timeout: 10000 });
      log('iframe 元素已出现');
    } catch (e) {
      log('未检测到 iframe 元素');
    }

    await page.waitForTimeout(2000);

    // 查找所有 iframe
    let frames = page.frames();
    log(`页面frames数量: ${frames.length}`);

    // 在主页面和所有 iframe 中查找输入框
    let userInput = null;
    let passInput = null;
    let loginBtn = null;
    let captchaInput = null;
    let captchaText = '';
    let loginFrame = null;  // 保存登录表单所在的 frame

    for (const frame of frames) {
      try {
        const frameUrl = frame.url();
        log(`检查 frame: ${frameUrl.substring(0, 100)}`);
      } catch (e) {
        log(`检查 frame: (无法获取URL)`);
        continue;
      }

      // 先输出这个 frame 的所有输入框
      const inputs = await frame.$$('input');
      log(`  输入框数量: ${inputs.length}`);
      for (const inp of inputs) {
        const type = await inp.getAttribute('type') || '';
        const name = await inp.getAttribute('name') || '';
        const id = await inp.getAttribute('id') || '';
        const placeholder = await inp.getAttribute('placeholder') || '';
        log(`    input: type="${type}" name="${name}" id="${id}" placeholder="${placeholder}"`);
      }

      // 查找用户名输入框
      userInput = await frame.$('#nameInput') ||
                   await frame.$('input[name="username"]') ||
                   await frame.$('input[placeholder*="账号"]') ||
                   await frame.$('input[placeholder*="学号"]') ||
                   await frame.$('#username') ||
                   await frame.$('input[type="text"]');

      // 查找密码输入框
      passInput = await frame.$('input[type="password"]') ||
                   await frame.$('#password') ||
                   await frame.$('input[name*="password"]');

      // 查找验证码输入框
      captchaInput = await frame.$('input[name="captcha_code"]:not([type="hidden"])') ||
                       await frame.$('input[placeholder*="校验码"]') ||
                       await frame.$('input[placeholder*="验证码"]');

      if (userInput || passInput) {
        log('  在 frame 中找到输入框');
        loginFrame = frame;  // 保存 frame 引用

        // 处理验证码
        if (captchaInput) {
          log('  发现验证码输入框，正在识别...');

          // 查找验证码图片 - 选择尺寸合适的图片
          const allImages = await frame.$$('img');
          log(`  页面图片数量: ${allImages.length}`);

          let captchaImg = null;
          for (const img of allImages) {
            const src = await img.getAttribute('src') || '';
            const box = await img.boundingBox();
            if (box && box.width > 50 && box.width < 200 && box.height > 20 && box.height < 100) {
              log(`  找到验证码图片: ${box.width}x${box.height} src="${src.substring(0, 50)}"`);
              captchaImg = img;
              break;
            }
          }

          // 如果没找到合适尺寸的，选择第一个有 src 的
          if (!captchaImg) {
            for (const img of allImages) {
              const src = await img.getAttribute('src');
              if (src) {
                captchaImg = img;
                break;
              }
            }
          }

          if (captchaImg) {
            const captchaBox = await captchaImg.boundingBox();
            if (captchaBox && captchaBox.width > 0 && captchaBox.height > 0) {
              log(`  验证码图片尺寸: ${captchaBox.width}x${captchaBox.height}`);
              const screenshot = await page.screenshot({ clip: captchaBox });
              const captchaPath = './captcha.png';
              fs.writeFileSync(captchaPath, screenshot);
              log(`  验证码已保存: ${captchaPath}`);

              // 使用 ddddocr-node 识别验证码
              try {
                const ddddOcr = new DdddOcr();
                const result = await ddddOcr.classification(captchaPath);
                captchaText = result.trim().replace(/[^a-zA-Z0-9]/g, '').substring(0, 6);
                log(`  ddddocr识别结果: "${captchaText}"`);

                if (captchaText.length >= 4) {
                  await captchaInput.fill(captchaText);
                  log(`  验证码已填写: "${captchaText}"`);
                }
              } catch (ocrError) {
                log(`  OCR识别异常: ${ocrError.message}`);
              }
            }
          }
        }

        // 查找登录按钮
        loginBtn = await frame.$('#submitBtn') ||
                    await frame.$('input[type="submit"]') ||
                    await frame.$('button[type="submit"]') ||
                    await frame.$('button:has-text("登录")');

        if (loginBtn) {
          log('  找到登录按钮');
        }

        break;
      }
    }

    if (!userInput || !passInput) {
      log('错误: 未找到登录输入框');
      await browser.close();
      return false;
    }

    // 填写账号密码
    log('填写登录信息...');
    await userInput.fill(username);
    await passInput.fill(password);
    log('账号密码已填写');

    // 勾选协议复选框
    if (loginFrame) {
      const agreementCheckbox = await loginFrame.$('input[type="checkbox"]');
      if (agreementCheckbox) {
        const isChecked = await agreementCheckbox.isChecked();
        if (!isChecked) {
          log('勾选协议复选框...');
          await agreementCheckbox.check();
          await page.waitForTimeout(500);
          log('协议已勾选');
        } else {
          log('协议复选框已勾选');
        }
      }
    }

    // 点击登录按钮
    if (loginBtn) {
      log('点击登录按钮...');
      await loginBtn.click();
    } else {
      log('尝试提交表单...');
      await passInput.press('Enter');
    }

    // 等待登录结果
    await page.waitForTimeout(5000);

    const finalUrl = page.url();
    log(`登录后URL: ${finalUrl}`);

    // 判断登录是否成功
    if (finalUrl.includes('portal-main') || finalUrl.includes('terminalLoad') || finalUrl.includes('finish')) {
      log('登录成功！');
      log('=== 登录结果 ===');
      log(`账号: ${username}`);
      log(`验证码: ${captchaText}`);
      log(`状态: 成功`);
      await browser.close();
      return true;
    }

    log('登录可能失败');
    log('=== 登录结果 ===');
    log(`账号: ${username}`);
    log(`验证码: ${captchaText}`);
    log(`状态: 失败`);
    await browser.close();
    return false;

  } catch (error) {
    log(`登录异常: ${error.message}`);
    await browser.close();
    return false;
  }
}

login().then(success => {
  if (success) {
    log('\n自动登录完成');
    process.exit(0);
  } else {
    log('\n自动登录失败');
    process.exit(1);
  }
});