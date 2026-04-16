#!/bin/bash
# 环境变量
export PATH="/home/orangepi/.local/share/fnm/node-versions/v22.22.1/installation/bin:$PATH"
export HOME="/home/orangepi"

# 清除代理
unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy ALL_PROXY all_proxy

# 进入目录并执行
cd /home/orangepi/xtu-login
/usr/bin/env node login.mjs >> /home/orangepi/xtu-login/login.log 2>&1
