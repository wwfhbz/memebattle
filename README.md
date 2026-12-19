# 土狗大乱斗 · Meme Battle 0.7.0

单人在线排位，每局 1 名玩家对战 13 名机器人。按真实账号的星数、冠军次数排名，显示前 100 名和自己的名次。暂无实时 PvP。

## 本地启动

使用 Node.js 24，网页与账号服务同源运行。无需安装第三方运行依赖。

```sh
npm start
```

打开 http://localhost:3000 。若使用 127.0.0.1 访问，需把 PUBLIC_ORIGIN 设为 http://127.0.0.1:3000 。仅上传 docs 到静态空间或 GitHub Pages 可玩游客模式，不能登录、同步进度或上榜。

## 腾讯云 Lighthouse 部署

### 一键安装与更新（原生 systemd）

推荐使用 Ubuntu 22.04/24.04 或 Debian 12，提前将 meme.gmgnclaw.com 的 A 记录指向服务器公网 IPv4，开放 TCP 80 和 443。需能访问 GitHub、Node.js 下载站和系统软件源。自动模式安装缺失的 Nginx 和 Certbot，使用 Let's Encrypt 申请证书（自动接受服务条款，不填写邮箱）。已有独立站点或宝塔请使用下方代理模式。

```bash
(
set -e
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
curl -fL --retry 3 https://codeload.github.com/wwfhbz/memebattle/tar.gz/refs/heads/main -o "$d/game.tgz"
tar -xzf "$d/game.tgz" -C "$d" --strip-components=1
if [ "$(id -u)" = 0 ]; then SUDO=""; else SUDO=sudo; fi
$SUDO bash "$d/deploy.sh" meme.gmgnclaw.com auto
)
```

同一命令可更新到最新 main。数据库在 /var/lib/memebattle/battle.sqlite，X 登录配置在 /etc/memebattle.env，修改后用 sudo systemctl restart memebattle。运行 sudo journalctl -u memebattle -n 50 查看日志。更新前建议备份数据库。脚本保留历史版本，启动检查失败时尝试切回上一个版本。请勿向公网开放 3107。

代理模式将命令末尾的 auto 改为 proxy。在已有面板配置该域名的 HTTPS 和整站反向代理，目标为 http://127.0.0.1:3107，关闭代理缓存与响应缓冲。已部署 Docker 版本的用户请继续使用原部署方式，不同方式的数据库不互通。

### Docker Compose 手动部署


以下以独立子域名 meme.gmgnclaw.com 为例。将域名解析到服务器，配置 HTTPS，用反向代理把该站点的全部请求转到 http://127.0.0.1:3000 。不要把仓库根目录、数据库或配置文件作为静态目录公开。若 3000 已被使用，替换示例中的宿主机端口和代理目标。

在 Linux 安装 Docker 与 Compose 插件后执行

```sh
git clone https://github.com/wwfhbz/memebattle.git
cd memebattle
cp env.example .env
chmod 600 .env
# 修改 .env 中的网站域名和可选的 X 登录配置
docker compose up -d --build
```

再次更新用 git pull --ff-only 后执行 docker compose up -d --build。使用单实例，SQLite 数据保存在命名卷 battle-data，备份时应使用 SQLite 在线备份或停服后备份整个卷，勿删除数据卷。也可用 Node.js 24 直接启动 node --env-file=.env server.cjs，并用服务管理器保活。数据库默认在运行目录 battle.sqlite，建议将 DB_FILE 设到仓库外的持久化路径。

Nginx 的独立 HTTPS 站点可使用以下 location

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 30s;
}
```

## 账号和 X 登录

PUBLIC_ORIGIN 必须与地址栏的协议、域名、端口一致。不填 X 配置时支持普通游戏账号。游戏昵称会显示在榜单，游戏账号暂不支持找回密码。游客进度仅在当前浏览器保存，清除缓存或更换设备可能丢失。游戏账号、X 账号和游客的金币与英雄各自独立。请在正式分发前公布隐私说明，安排用户数据删除与账号恢复流程。

1. 在 X 开发者后台设置 OAuth 2.0 Web App 机密客户端，允许读取用户资料，确认应用有访问 /2/users/me 的权限。
2. 将回调地址精确填写为 PUBLIC_ORIGIN 加 /auth/x/callback，例如 https://meme.gmgnclaw.com/auth/x/callback 。
3. 在服务器 .env 内设置 X_CLIENT_ID 与 X_CLIENT_SECRET，重启服务。请勿将密钥提交到 GitHub、填到网页脚本或发送到聊天。
4. 点击登录面板的 X 按钮，确认授权后返回网站。服务按 X 数字 ID 建档，显示 @用户名，不持久保存 X 访问令牌。OAuth 流程使用 PKCE 与限时、单次 state。参考 https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code 。

## 玩法与经济

初始开放哈基米、DOGE、WIF。每次夺冠 +100 英雄金币，其余不发。场内金币仅用于杠杆，不兑换英雄金币。没有充值、提现或链上交易。

| 价格 | 英雄 |
| --- | --- |
| 300 | 牛来、PEPE、PNUT、NEIRO |
| 400 | BONK、POPCAT、SHIB、TURBO |
| 500 | PENGU、MOODENG、FLOKI |

每 3 星一小段，每 9 星一大段。韭菜萌新 → 现货纸手 → 合约赌徒 → 土狗猎手 → 链上聪明钱 → 链上巨鲸 → 链上皇／合约战神。第 1 名 +3 星，2–3 名 +2 星，4–6 名 +1 星，7–10 名保星，11–14 名 −1 星，最低 0 星。未结算即重开按末名计算，单局结算窗口 30 分钟。

达到 54 星后继续累计。全服前 100 名中达到 54 星的账号按当前名次获得限定身份。同星同胜按账号 ID 升序打破平局。第 11–100 名为加密资本大佬，有动态金框。第 2–10 名为交易所联合创始人，有入场动画。第 1 名为交易所创始人，拥有皇冠和赤金双翼皮肤。名次变动即转移权益，不叠加。在线公告通过 /api/events 推送，反向代理应允许 SSE 长连接并关闭该路径的响应缓冲。

WASD 或方向键移动，空格冲撞，E 技能，Q 平仓，Esc 暂停。手机用摇杆和按钮。

## 测试与维护

npm test 验证账号、模拟 X 回调、重复结算、购买限制、技能和 140 局回归。npm run balance 运行平衡模拟。重绘角色时先 npm ci 再 npm run models。references.json 是参考链接，网页使用本地素材。公开商用前核实名称及素材使用权限。

服务器下发种子，按 10 毫秒步长复算按键并结算，客户端无法直接填写奖励。回放不阻止脚本代玩，浏览器浮点差异可能导致结算差异，榜单以服务端为准。当前面向小规模试玩，正式扩容前应压测、将回放移至独立工作线程，并在入口按真实客户端地址做限流。测试环境未连接真实 X 应用。
