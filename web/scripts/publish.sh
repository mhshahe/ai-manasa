#!/usr/bin/env bash
# يبني حزمة المنصة للنشر على Freebuff Sites (freebuff-sites-build/manifest.json).
# الاستخدام: bash scripts/publish.sh
set -euo pipefail
cd "$(dirname "$0")/.."

# إصدار OpenNext الذي يعمل مع Next 16.5 (1.20.12 لا يعمل مع Next 16.5).
npm install --no-audit --no-fund --save-dev @opennextjs/cloudflare@1.21.2 wrangler@4.177.0

# إعداد wrangler المستخدم أثناء البناء (يتطلب html_handling=none مع run_worker_first).
cat > opennext.build.wrangler.jsonc <<'EOF'
{
  "name": "freebuff-next-local",
  "main": "freebuff-sites-build/entry.js",
  "compatibility_date": "2026-10-01",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public", "enable_ctx_exports"],
  "assets": {
    "directory": "freebuff-sites-build/assets",
    "binding": "ASSETS",
    "run_worker_first": true,
    "html_handling": "none",
    "not_found_handling": "none"
  }
}
EOF
mkdir -p freebuff-sites-build/assets

npx opennextjs-cloudflare build -c opennext.build.wrangler.jsonc \
  --openNextConfigPath freebuff.open-next.config.ts --skipWranglerConfigCheck
node scripts/pack-site.mjs
echo "تم البناء: web/freebuff-sites-build/manifest.json — انشره من Sites أو بأداة sites deploy."
