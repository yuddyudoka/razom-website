const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { validateContent } = require("./schema.js");

const port = Number(process.env.RAZOM_ADMIN_PORT || 4174);
const host = "127.0.0.1";
const origin = "http://" + host + ":" + port;
const root = path.dirname(__dirname);
const assets = path.join(root, "assets");
const dataFile = path.join(root, "content", "cms-data.js");
const configDir = process.env.RAZOM_ADMIN_CONFIG || path.join(process.env.LOCALAPPDATA || os.homedir(), "RazomAdmin");
const passwordFile = path.join(configDir, "credentials.json");
const prefix = "// Written by the Razom admin portal. Public content only.\nconst razomContent = ";
const sessionLifetime = 8 * 60 * 60 * 1000;
const sessions = new Map();
const attempts = { count: 0, until: 0 };
const assetPattern = /\.(png|jpe?g|svg|webp|avif|woff2)$/i;
const assetTypes = {".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".svg":"image/svg+xml",".webp":"image/webp",".avif":"image/avif",".woff2":"font/woff2"};
const ui = new Map([["/","index.html"],["/admin.css","admin.css"],["/admin.js","admin.js"],["/schema.js","schema.js"]]);

function json(response, status, data) {
  response.writeHead(status, {"Content-Type":"application/json; charset=utf-8"});
  response.end(JSON.stringify(data));
}

async function body(request, limit = 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) {
      const error = new Error("This upload exceeds the size limit.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(request) {
  try { return JSON.parse((await body(request)).toString("utf8")); }
  catch (error) {
    if (error.status) throw error;
    const failure = new Error("Invalid request data.");
    failure.status = 400;
    throw failure;
  }
}

const hash = input => crypto.createHash("sha256").update(input).digest("hex");
function snapshot() {
  const source = fs.readFileSync(dataFile, "utf8");
  if (!source.startsWith(prefix)) throw new Error("The content file uses an unsupported format.");
  return { revision: hash(source), content: JSON.parse(source.slice(prefix.length).trimEnd().slice(0, -1)) };
}

function writeContent(content) {
  const next = prefix + JSON.stringify(content, null, 2).replace(/</g, "\\u003c") + ";\n";
  const temporary = dataFile + "." + crypto.randomUUID() + ".tmp";
  try {
    fs.writeFileSync(temporary, next, {flag:"wx"});
    fs.renameSync(temporary, dataFile);
  } finally {
    fs.rmSync(temporary, {force:true});
  }
  return hash(next);
}

function startSession(response) {
  const now = Date.now();
  for (const [token, expiry] of sessions) if (expiry <= now) sessions.delete(token);
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, now + sessionLifetime);
  response.setHeader("Set-Cookie", "razom_admin=" + token + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800");
}

function imageExtension(bytes) {
  if (bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return ".png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return ".jpg";
  if (bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP") return ".webp";
  return "";
}

const server = http.createServer(async (request, response) => {
  response.setHeader("Cache-Control","no-store");
  response.setHeader("X-Content-Type-Options","nosniff");
  response.setHeader("Referrer-Policy","no-referrer");
  response.setHeader("Content-Security-Policy","default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    if (request.headers.host !== host + ":" + port || request.headers["sec-fetch-site"] === "cross-site") {
      return json(response,403,{error:"Open the admin portal from its local address."});
    }
    if (request.method !== "GET" && (request.method !== "POST" || request.headers.origin !== origin)) {
      return json(response,403,{error:"This request must originate from the admin portal."});
    }
    const url = new URL(request.url, origin);
    const route = url.pathname;
    const token = request.headers.cookie?.match(/(?:^|;\s*)razom_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
    const signedIn = (sessions.get(token) || 0) > Date.now();
    const setup = !fs.existsSync(passwordFile);
    if (route === "/api/session" && request.method === "GET") return json(response,200,{signedIn, setup});
    if ((route === "/api/login" || route === "/api/setup") && request.method === "POST") {
      if (Date.now() >= attempts.until) Object.assign(attempts,{count:0,until:Date.now()+60_000});
      if (attempts.count >= 8) return json(response,429,{error:"Too many attempts. Try again in a minute."});
      const {password} = await readJson(request);
      if (typeof password !== "string" || password.length > 256 || password.length < 12) {
        return json(response,400,{error:"Use a password of at least 12 characters."});
      }
      if (route === "/api/setup") {
        if (!setup) return json(response,409,{error:"A password already exists. Sign in instead."});
        const salt = crypto.randomBytes(16).toString("hex");
        const digest = crypto.scryptSync(password,salt,64).toString("hex");
        fs.mkdirSync(configDir,{recursive:true,mode:0o700});
        try { fs.writeFileSync(passwordFile,JSON.stringify({salt,digest}),{flag:"wx",mode:0o600}); }
        catch (error) {
          if (error.code === "EEXIST") return json(response,409,{error:"A password already exists. Sign in instead."});
          throw error;
        }
      } else {
        attempts.count++;
        if (setup) return json(response,409,{error:"Create your admin password first."});
        const {salt,digest} = JSON.parse(fs.readFileSync(passwordFile,"utf8"));
        if (!crypto.timingSafeEqual(crypto.scryptSync(password,salt,64),Buffer.from(digest,"hex"))) {
          return json(response,401,{error:"That password didn’t match."});
        }
      }
      attempts.count = 0;
      startSession(response);
      return json(response,200,{signedIn:true});
    }
    if (route.startsWith("/api/") && !signedIn) return json(response,401,{error:"Sign in to manage content."});
    if (route === "/api/logout" && request.method === "POST") {
      sessions.delete(token);
      response.setHeader("Set-Cookie","razom_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0");
      return json(response,200,{});
    }
    if (route === "/api/content" && request.method === "GET") return json(response,200,snapshot());
    if (route === "/api/content" && request.method === "POST") {
      const {content,revision} = await readJson(request);
      if (revision !== snapshot().revision) return json(response,409,{error:"Another edit was saved. Reload the dashboard before publishing."});
      try { validateContent(content); }
      catch (error) { return json(response,400,{error:error.message}); }
      return json(response,200,{revision:writeContent(content)});
    }
    if (route === "/api/assets" && request.method === "GET") {
      const files = fs.readdirSync(assets).filter(name => assetPattern.test(name) && !name.endsWith(".woff2"));
      return json(response,200,{files:files.map(name=>"assets/"+name)});
    }
    if (route === "/api/assets" && request.method === "POST") {
      const bytes = await body(request,10*1024*1024);
      const extension = imageExtension(bytes);
      if (!extension) return json(response,400,{error:"Choose a PNG, JPEG or WebP image."});
      const filename = "cms-" + hash(bytes).slice(0,24) + extension;
      try { fs.writeFileSync(path.join(assets,filename),bytes,{flag:"wx"}); }
      catch (error) { if (error.code !== "EEXIST") throw error; }
      return json(response,201,{path:"assets/"+filename});
    }
    if (request.method === "GET" && ui.has(route)) {
      const file = ui.get(route);
      const formats = {".html":"text/html", ".css":"text/css", ".js":"text/javascript"};
      response.writeHead(200,{"Content-Type":formats[path.extname(file)] + "; charset=utf-8"});
      return response.end(fs.readFileSync(path.join(__dirname,file)));
    }
    const loginAssets = ["/assets/stack-sans-headline.woff2","/assets/razom-brand.jpeg","/assets/about-feature.jpg"];
    if (request.method === "GET" && (signedIn || loginAssets.includes(route)) && route.startsWith("/assets/")) {
      const file = decodeURIComponent(route.slice(8));
      if (file === path.basename(file) && !file.includes("\\") && assetPattern.test(file) && fs.existsSync(path.join(assets,file))) {
        response.writeHead(200,{"Content-Type":assetTypes[path.extname(file).toLowerCase()]});
        return response.end(fs.readFileSync(path.join(assets,file)));
      }
    }
    return json(response,404,{error:"Page not found."});
  } catch (error) {
    if (response.headersSent) return response.destroy();
    if (!error.status) console.error(error);
    json(response,error.status || 500,{error:error.status ? error.message : "The portal could not finish that request. Check the server window and try again."});
  }
});
server.listen(port,host,()=>console.log("Razom admin portal: " + origin));
