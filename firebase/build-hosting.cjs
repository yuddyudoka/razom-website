const fs = require("node:fs");
const path = require("node:path");
const { writeSearchFiles } = require("./site-index.cjs");
const root = path.resolve(__dirname, "..");
const output = path.join(root, ".hosting");
const scriptTag = /  <script src="([^"]+)" defer><\/script>\r?\n/g;
const projectId = process.env.RAZOM_FIREBASE_PROJECT_ID || "";
const uploadUrl = process.env.RAZOM_MEDIA_UPLOAD_URL || "";
const cloudCms = process.env.RAZOM_CLOUD_CMS_ENABLED === "true";
if (projectId && !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId)) throw new Error("Invalid Firebase project ID.");
if (uploadUrl && (new URL(uploadUrl).protocol !== "https:")) throw new Error("Use an HTTPS upload authorization URL.");
if (cloudCms && !projectId) throw new Error("Set the Firebase project ID before enabling the cloud CMS.");
if (fs.existsSync(output)) throw new Error("Remove the old .hosting build folder before producing a new build.");
fs.mkdirSync(output);

for (const dir of ["assets", "content"]) fs.cpSync(path.join(root, dir), path.join(output, dir), {recursive:true});
for (const entry of fs.readdirSync(root,{withFileTypes:true})) {
  if (!entry.isFile() || !/\.(html|css|js)$/.test(entry.name)) continue;
  const source = path.join(root,entry.name);
  if (entry.name === "blog.js" && cloudCms) {
    const content = fs.readFileSync(source,"utf8").replace('article.hidden = false;',
      `if (post.video && /^https:\\/\\/ik\\.imagekit\\.io\\/[a-z0-9_-]+\\/razom\\//i.test(post.video)) {
    const video = document.createElement("video");
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    video.preload = "metadata";
    video.playsInline = true;
    video.src = post.video;
    video.className = "blog-article-video";
    video.setAttribute("aria-label", post.title + " video");
    article.querySelector(".blog-article-body").prepend(video);
  }
  article.hidden = false;`);
    fs.writeFileSync(path.join(output,entry.name),content);
    continue;
  }
  if (!entry.name.endsWith(".html") || !cloudCms || entry.name === "404.html") {
    fs.copyFileSync(source,path.join(output,entry.name));
    continue;
  }
  const html = fs.readFileSync(source,"utf8");
  const scripts = [...html.matchAll(scriptTag)].map(match=>match[1]);
  if (scripts[0] !== "content/cms-data.js") throw new Error("Missing base CMS script in " + entry.name);
  const early = new Set(["content/cms-data.js", "site-shell.js", "navigation.js", "site-interactions.js"]);
  const coreScripts = scripts.filter(script => early.has(script));
  const contentScripts = scripts.filter(script => !early.has(script));
  fs.writeFileSync(path.join(output,entry.name),html.replace(scriptTag,"").replace("</head>",
    coreScripts.map(script => '  <script src="' + script + '" defer></script>\n').join("") +
    '  <script src="cloud-content.js" defer></script>\n' +
    '  <script src="cloud-public.js" data-project-id="' + projectId + '" data-page-scripts="' + contentScripts.join(" ") + '" defer></script>\n</head>'));
}
if (cloudCms) {
  fs.appendFileSync(path.join(output,"blog.css"),"\n.blog-article-video { display:block; width:100%; max-height:65vh; background:#28182d; border-radius:12px; margin-bottom:24px; }\n");
  fs.copyFileSync(path.join(__dirname,"cloud-content.js"),path.join(output,"cloud-content.js"));
  fs.copyFileSync(path.join(__dirname,"cloud-public.js"),path.join(output,"cloud-public.js"));
  fs.writeFileSync(path.join(output,"firebase-settings.json"),JSON.stringify({
    projectId, uploadUrl,
    images: fs.readdirSync(path.join(root,"assets")).filter(name=>/\.(png|jpe?g|webp|avif)$/i.test(name)).map(name=>"assets/"+name),
  })+"\n");
  const admin = path.join(output,"admin");
  fs.mkdirSync(admin);
  for (const name of ["index.html","admin.css","admin.js","schema.js"]) {
    const source = path.join(root,"admin",name);
    let contents = fs.readFileSync(source,"utf8");
    if (name === "index.html") {
      contents = contents.replace(/href="\/admin.css"/,'href="/admin/admin.css"')
        .replace('</head>', '  <link rel="icon" type="image/png" href="/assets/favicon.png">\n</head>')
        .replace('/schema.js','/admin/schema.js')
        .replace('<script src="/admin.js" defer></script>',
          '<script src="/content/cms-data.js" defer></script>\n  <script src="/cloud-content.js" defer></script>\n  <script src="/admin/cloud-admin.js" defer></script>\n  <script src="/admin/admin.js" defer></script>')
        .replace('<label for="password">Password</label>',
          '<label for="admin-email">Email address</label>\n        <input id="admin-email" type="email" autocomplete="username" required>\n        <label for="password">Password</label>')
        .replace('href="http://localhost:4173/"','href="/"');
    }
    if (name === "schema.js") {
      contents = contents.replace('image("heroImage","Article banner image",false),',
        'image("heroImage","Article banner image",false),field("video","Article video","video"),');
      contents = contents.replace('  function validAsset(value) {',
        `  function validAsset(value) {
    if (typeof value === "string" && /^https:\\/\\/ik\\.imagekit\\.io\\/[a-z0-9_-]+\\/razom\\/[a-z0-9_./%()-]+\\.(png|jpe?g|webp|avif)$/i.test(value)) return true;`);
      contents = contents.replace('    if (spec.type === "https" && value) {',
        `    if (spec.type === "video" && value && !/^https:\\/\\/ik\\.imagekit\\.io\\/[a-z0-9_-]+\\/razom\\/[a-z0-9_./%()-]+\\.(mp4|webm|mov)$/i.test(value)) fail();
    if (spec.type === "https" && value) {`);
    }
    if (name === "admin.js") {
      contents = contents.replace('  const response = await fetch(path,options);',
        '  if (window.razomCloudApi) return window.razomCloudApi(path,options);\n  const response = await fetch(path,options);')
        .replace('{password:pass}', '{password:pass,email:$("#admin-email").value.trim()}')
        .replace('if (spec.type === "image" || spec.type === "asset")', 'if (["image","asset","video"].includes(spec.type))')
        .replace('const preview = node("img",undefined,"asset-preview");',
          `const isVideo = spec.type === "video";
  const preview = node(isVideo ? "video" : "img",undefined,"asset-preview");
  if (isVideo) { preview.controls = true; preview.preload = "metadata"; }`)
        .replace('preview.hidden = !validAsset(current.src);',
          'preview.hidden = isVideo ? !current.src.startsWith("https://ik.imagekit.io/") : !validAsset(current.src);')
        .replace('preview.src = "/" + current.src;', 'preview.src = current.src.startsWith("https://") ? current.src : "/" + current.src;')
        .replace('button("Choose image","button secondary",()=>openAssets(path=>{input.value=path;changed();}))',
          'button(isVideo ? "Upload video" : "Choose image","button secondary",()=>openAssets(path=>{input.value=path;changed();},isVideo))')
        .replace('async function openAssets(target) {','async function openAssets(target,isVideo) {')
        .replace('  assetTarget = target;',
          `  assetTarget = target;
  $("#asset-title").textContent = isVideo ? "Upload a video" : "Choose an image";
  $("#upload-asset").accept = isVideo ? "video/mp4,video/webm,video/quicktime" : "image/png,image/jpeg,image/webp";
  $("#upload-asset").labels[0].firstChild.textContent = isVideo ? "Upload a video " : "Upload an image ";
  $("#asset-search").parentElement.hidden = isVideo;`)
        .replace('assetFiles = (await api("/api/assets")).files;', 'assetFiles = isVideo ? [] : (await api("/api/assets")).files;')
        .replace('  $("#asset-message").textContent = "Uploading image…";',
          '  $("#asset-message").textContent = "Uploading file…";');
    }
    fs.writeFileSync(path.join(admin,name),contents);
  }
  fs.copyFileSync(path.join(__dirname,"cloud-admin.js"),path.join(admin,"cloud-admin.js"));
}
writeSearchFiles(root, output);
console.log("Built Firebase Hosting files.");
