#!/usr/bin/env bash
set -Eeuo pipefail
die(){ echo "部署中止 $*" >&2; exit 1; }
domain=${1:-meme.gmgnclaw.com}
mode=${2:-auto}
[[ $EUID == 0 ]] || die "请用 sudo bash 运行"
[[ $domain =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || die "请输入不带 https:// 的域名"
[[ $mode == auto || $mode == proxy || $mode == tls ]] || die "模式应为 auto、proxy 或 tls"
[[ -d /run/systemd/system ]] || die "需要使用 systemd 的 Linux 服务器"
exec 9>/run/memebattle-install.lock
flock -n 9 || die "已有部署正在运行"
root=/opt/memebattle
data=/var/lib/memebattle
envfile=/etc/memebattle.env
unit=/etc/systemd/system/memebattle.service
site=/etc/nginx/conf.d/memebattle.conf
web=/var/www/memebattle-acme
src=$(cd "$(dirname "$0")" && pwd)
[[ $mode == tls || -f $src/server.cjs && -f $src/docs/index.html ]] || die "请从完整项目运行"
if [[ -e $envfile ]]; then
  grep -Fxq "PUBLIC_ORIGIN=https://$domain" "$envfile" || die "已有配置域名不同，请先检查 $envfile"
fi
[[ ! -e $unit ]] || grep -Fxq '# memebattle managed' "$unit" || die "已存在其他同名服务"
if [[ ! -L $root/current ]]; then
  [[ ! -e $root/current ]] || die "$root/current 已被占用"
  if command -v ss >/dev/null && [[ -n $(ss -H -ltn 'sport = :3107') ]]; then die "3107 已被占用"; fi
  if command -v docker >/dev/null && docker volume inspect memebattle_battle-data >/dev/null 2>&1; then
    die "检测到 Docker 版游戏，请在原项目目录使用 docker compose up -d --build，避免建立空数据库"
  fi
fi
if [[ $mode != proxy ]]; then
  [[ ! -x /www/server/nginx/sbin/nginx ]] || die "检测到宝塔，请使用 proxy 模式并在面板配置 HTTPS 反向代理"
  [[ ! -e $site ]] || grep -Fxq "# memebattle managed $domain" "$site" || die "同名站点配置已存在"
  if ! systemctl is-active --quiet nginx && command -v ss >/dev/null && [[ -n $(ss -H -ltn '( sport = :80 or sport = :443 )') ]]; then
    die "80 或 443 已由其他服务使用，请用 proxy 模式"
  fi
  if ! command -v nginx >/dev/null || ! command -v certbot >/dev/null; then
    if command -v apt-get >/dev/null; then
      export DEBIAN_FRONTEND=noninteractive
      apt-get update
      apt-get install -y nginx certbot ca-certificates
    elif command -v dnf >/dev/null; then
      dnf install -y nginx certbot ca-certificates
    else die "请安装 nginx 和 certbot，或使用 proxy 模式"; fi
  fi
  config=$(nginx -T 2>&1) || die "原有 Nginx 配置异常，请先执行 nginx -t"
  if [[ ! -f $site ]] && grep -F 'server_name ' <<<"$config" | grep -F "$domain" >/dev/null; then
    die "此域名已有站点，请使用 proxy 模式"
  fi
  [[ $config == *'/etc/nginx/conf.d/*.conf'* ]] || die "当前 Nginx 不加载 conf.d，请使用 proxy 模式"
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if [[ $mode == tls ]]; then
  [[ -f $envfile && -f $site ]] && grep -Fxq "# memebattle managed $domain" "$site" || die "未找到原部署，请先执行 auto"
  curl -fsS --max-time 5 http://127.0.0.1:3107/api/me | grep -q '"profile"' || die "游戏服务不可用，请检查 systemctl status memebattle"
else
install -d -m 755 "$root" "$root/releases"
nodebin=$root/node
if [[ ! -x $nodebin ]] || ! "$nodebin" -e "require('node:sqlite');process.exit(+!process.version.startsWith('v24.'))"; then
  if command -v node >/dev/null && node -e "require('node:sqlite');process.exit(+!process.version.startsWith('v24.'))"; then
    install -m755 "$(command -v node)" "$root/node.new"
  else
    case $(uname -m) in x86_64) arch=x64;; aarch64) arch=arm64;; *) die "需要 x86_64 或 arm64";; esac
    (
      cd "$tmp"
      base=https://nodejs.org/dist/latest-v24.x
      curl -fsSL --retry 3 "$base/SHASUMS256.txt" -o sums
      awk -v a="$arch" '$2 ~ ("^node-v24[.][0-9.]+-linux-" a "[.]tar[.]gz$")' sums > check
      [[ $(wc -l <check) == 1 ]] || die "未找到 Node 24 安装包"
      file=$(awk '{print $2}' check)
      curl -fsSL --retry 3 "$base/$file" -o "$file"
      sha256sum -c check
      tar xzf "$file" --strip-components=2 "${file%.tar.gz}/bin/node"
      install -m755 node "$root/node.new"
    )
  fi
  "$root/node.new" -e "require('node:sqlite')"
  mv -f "$root/node.new" "$nodebin"
fi
id memebattle &>/dev/null || useradd --system --user-group --home-dir "$data" --shell /usr/sbin/nologin memebattle
install -d -o memebattle -g memebattle -m700 "$data"
if [[ ! -e $envfile ]]; then
  (umask 077; printf 'PUBLIC_ORIGIN=https://%s\nX_CLIENT_ID=\nX_CLIENT_SECRET=\n' "$domain" >"$envfile")
fi
release=$(mktemp -d "$root/releases/build-XXXXXXXX")
cp -R "$src/docs" "$src/server.cjs" "$release/"
chmod -R a+rX "$release"
"$nodebin" --check "$release/server.cjs"
"$nodebin" -e "require(process.argv[1])({DB_FILE:':memory:'}).close()" "$release/server.cjs"
cat >"$unit" <<EOF
# memebattle managed
[Unit]
Description=Meme Battle
After=network.target
[Service]
User=memebattle
Group=memebattle
WorkingDirectory=$root/current
EnvironmentFile=$envfile
Environment=HOST=127.0.0.1 PORT=3107 DB_FILE=$data/battle.sqlite
ExecStart=$nodebin $root/current/server.cjs
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=$data
UMask=0077
[Install]
WantedBy=multi-user.target
EOF
old=$(readlink "$root/current" || true)
ln -sfn "$release" "$root/current"
systemctl daemon-reload
systemctl enable memebattle
health(){
  for i in {1..15}; do
    if curl -fsS --max-time 2 http://127.0.0.1:3107/api/me 2>/dev/null | grep -q '"profile"'; then return 0; fi
    sleep 1
  done
  return 1
}
if ! systemctl restart memebattle || ! health; then
  journalctl -u memebattle -n 20 --no-pager
  if [[ -n $old ]]; then ln -sfn "$old" "$root/current"; systemctl restart memebattle; fi
  die "服务启动失败，已尝试恢复原版本"
fi
if [[ $mode == proxy ]]; then
  echo "游戏已启动，请将 https://$domain/ 整站代理到 http://127.0.0.1:3107，关闭代理缓存和响应缓冲"
  exit 0
fi
fi
install -d -m755 "$web"
cert=/etc/letsencrypt/live/$domain
apply_site(){
  local phase=$1
  {
    echo "# memebattle managed $domain"
    echo "server { listen 80; server_name $domain;"
    echo "location ^~ /.well-known/acme-challenge/ { root $web; }"
    if [[ $phase == tls ]]; then
      echo 'location / { return 301 https://$host$request_uri; } }'
      echo "server { listen 443 ssl; server_name $domain;"
      echo "ssl_certificate $cert/fullchain.pem; ssl_certificate_key $cert/privkey.pem;"
      cat <<'NGINX'
location / {
    proxy_pass http://127.0.0.1:3107;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 75s;
}
NGINX
    else echo 'location / { return 503; }'; fi
    echo '}'
  } >"$tmp/new.conf"
  if [[ -f $site ]]; then cp "$site" "$tmp/previous"; fi
  install -m644 "$tmp/new.conf" "$site"
  if ! nginx -t || ! systemctl reload-or-restart nginx; then
    if [[ -f $tmp/previous ]]; then cp "$tmp/previous" "$site"; else rm -f "$site"; fi
    die "Nginx 配置未生效，已恢复原配置文件"
  fi
}
systemctl enable nginx
if [[ ! -s $cert/fullchain.pem ]]; then
  apply_site challenge
  for ((attempt=0; attempt<=30; attempt++)); do
    if LC_ALL=C certbot certonly --webroot -w "$web" --cert-name "$domain" -d "$domain" --non-interactive --agree-tos --register-unsafely-without-email 2>&1 | tee "$tmp/certbot.log"; then
      break
    fi
    grep -Fqi 'Another instance of Certbot is already running' "$tmp/certbot.log" || die "申请证书失败，请查看上方 Certbot 错误"
    (( attempt < 30 )) || die "Certbot 持续忙碌，请用 sudo pgrep -af certbot 检查任务，稍后用 tls 模式重试"
    echo "另一个 Certbot 任务正在运行，10 秒后重试 ($((attempt+1))/30)"
    sleep 10
  done
  [[ -s $cert/fullchain.pem && -s $cert/privkey.pem ]] || die "证书文件不完整"
fi
apply_site tls
install -d /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\nsystemctl reload nginx\n' >/etc/letsencrypt/renewal-hooks/deploy/memebattle.sh
chmod 755 /etc/letsencrypt/renewal-hooks/deploy/memebattle.sh
systemctl enable --now certbot.timer 2>/dev/null || systemctl enable --now certbot-renew.timer 2>/dev/null || echo "请确认已配置 certbot renew 定时任务"
curl -fsS --max-time 10 --resolve "$domain:443:127.0.0.1" "https://$domain/api/me" | grep -q '"profile"' || die "HTTPS 本机检查失败，请检查 Nginx 和 SELinux"
echo "部署完成，本机 HTTPS 验证通过 https://$domain"
