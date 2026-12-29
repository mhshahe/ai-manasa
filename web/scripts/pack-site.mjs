// يحوّل مخرجات OpenNext (.open-next) إلى حزمة نشر لمنصة Freebuff Sites:
// freebuff-sites-build/{assets,cache,worker/deploy-entry.js,deploy.wrangler.json,manifest.json}
// الاستخدام: node scripts/pack-site.mjs   (بعد نجاح opennextjs-cloudflare build)
import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "freebuff-sites-build");
const assetsDir = path.join(out, "assets");
const cacheDir = path.join(out, "cache");
const workerDir = path.join(out, "worker");
for (const d of [assetsDir, cacheDir, workerDir]) fs.rmSync(d, { recursive: true, force: true });
fs.mkdirSync(cacheDir, { recursive: true });
fs.cpSync(path.join(root, ".open-next/assets"), assetsDir, { recursive: true });

function walk(dir, base = dir) {
  let res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res = res.concat(walk(p, base));
    else res.push("/" + path.relative(base, p).split(path.sep).join("/"));
  }
  return res;
}
const assets = walk(assetsDir).sort();
const buildId = fs.readFileSync(path.join(root, ".open-next/assets/BUILD_ID"), "utf8").trim();
const previewModeId = JSON.parse(
  fs.readFileSync(path.join(root, ".next/prerender-manifest.json"), "utf8"),
).preview.previewModeId;

// غلاف Worker: يخدم الملفات الثابتة من ASSETS ثم يمرّر الباقي إلى OpenNext.
const wrapper = `import next from "../.open-next/worker.js";
const assets = new Set(${JSON.stringify(assets)});
const nextMetadata=${JSON.stringify({ buildId, previewModeId })};
const environments=new WeakMap();
function runtimeEnv(env,ctx){let target=environments.get(env);if(!target){const queue=env.NEXT_CACHE_DO_QUEUE;target={...env,NEXT_CACHE_DO_QUEUE:{idFromName(name){return queue.idFromName(name)},get(id,options){const stub=queue.get(id,options);return {revalidate(message){return stub.revalidate({...message,freebuffNext:nextMetadata})}}}}};environments.set(env,target)}return target}
export default {async fetch(request,env,ctx){
const url=new URL(request.url);
let pathname;try{pathname=decodeURI(url.pathname)}catch{return new Response("Bad request",{status:400})}
if(request.method==="GET"||request.method==="HEAD"){const asset=await env.ASSETS.fetch(request);if(asset.status!==404||assets.has(pathname))return asset;await asset.body?.cancel()}
return next.fetch(request,runtimeEnv(env,ctx),ctx);}};
`;
for (const name of ["entry.js", "deploy-entry.js"]) {
  fs.writeFileSync(path.join(out, name), wrapper);
}

// كاش الصفحات المسبقة التوليد: المفتاح = incremental-cache/<buildId>/<sha256(routeCacheKey)>.cache
const cacheRoot = path.join(root, ".open-next/cache", buildId, "route-cache");
const cache = [];
let n = 0;
if (fs.existsSync(cacheRoot)) {
  for (const rel of walk(cacheRoot)) {
    const routeCacheKey = "/route-cache" + rel.replace(/\.cache$/, "");
    fs.copyFileSync(path.join(cacheRoot, rel.slice(1)), path.join(cacheDir, `${n}.json`));
    const hash = crypto.createHash("sha256").update(routeCacheKey).digest("hex");
    cache.push({ key: `incremental-cache/${buildId}/${hash}.cache`, path: `cache/${n}.json` });
    n++;
  }
}

const compatibilityFlags = ["nodejs_compat", "global_fetch_strictly_public", "disable_ctx_exports"];
const wrangler = {
  name: "freebuff-next-local",
  main: path.join(out, "deploy-entry.js"),
  compatibility_date: "2026-10-01",
  compatibility_flags: compatibilityFlags,
  assets: { directory: assetsDir, binding: "ASSETS", run_worker_first: true },
  vars: {},
  d1_databases: [
    {
      binding: "DB",
      database_name: "freebuff-next-db-local",
      database_id: "00000000-0000-0000-0000-000000000001",
    },
  ],
  r2_buckets: [
    { binding: "NEXT_INC_CACHE_R2_BUCKET", bucket_name: "freebuff-next-cache-local" },
    { binding: "FILES", bucket_name: "freebuff-next-files-local" },
  ],
};
const wranglerPath = path.join(out, "deploy.wrangler.json");
fs.writeFileSync(wranglerPath, JSON.stringify(wrangler, null, 2));

// حزم Worker إلى ملف واحد worker/deploy-entry.js (بدون source map)
execSync(
  `npx wrangler deploy --dry-run --config "${wranglerPath}" --outdir "${workerDir}"`,
  { stdio: "inherit" },
);
fs.rmSync(path.join(workerDir, "deploy-entry.js.map"), { force: true });
fs.rmSync(path.join(workerDir, "README.md"), { force: true });

const manifest = {
  runtime: "opennext",
  entrypoint: "deploy-entry.js",
  compatibilityDate: "2026-10-01",
  compatibilityFlags,
  modules: [{ name: "deploy-entry.js", type: "esm", path: "worker/deploy-entry.js" }],
  assetsDirectory: "assets",
  cache,
  spa: false,
};
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ buildId, assets: assets.length, cache: cache.length }));
