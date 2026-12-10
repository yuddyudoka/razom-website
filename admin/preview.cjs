const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.env.RAZOM_PREVIEW_ROOT || path.join(__dirname, ".."));
const allowed = new Map([
  [".html", "text/html; charset=utf-8"], [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"], [".mjs", "text/javascript; charset=utf-8"], [".png", "image/png"],
  [".jpeg", "image/jpeg"], [".jpg", "image/jpeg"], [".svg", "image/svg+xml"],
  [".woff2", "font/woff2"], [".txt", "text/plain; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"], [".json", "application/json; charset=utf-8"],
  [".mp4", "video/mp4"], [".webp", "image/webp"], [".avif", "image/avif"],
]);

http.createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    const url = new URL(request.url, "http://localhost");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/index.html") {
      response.writeHead(301, { Location: "/" + url.search }).end();
      return;
    }
    if (pathname === "/") pathname = "/index.html";
    if (pathname === "/services") pathname = "/services.html";
    const file = path.resolve(root, "." + pathname);
    const relative = path.relative(root, file);
    const type = allowed.get(path.extname(file));
    if (!type || relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Not found");
    const stat = await fs.promises.stat(file);
    if (!stat.isFile()) throw new Error("Not found");
    const headers = { "Content-Type": type, "Content-Length": stat.size, "Cache-Control": "no-store" };
    let readOptions;
    if (type === "video/mp4") {
      headers["Accept-Ranges"] = "bytes";
      const range = request.headers.range;
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        const start = match?.[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match?.[2]));
        const end = match?.[1] && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (!match || !(start <= end)) {
          response.writeHead(416, { "Content-Range": "bytes */" + stat.size }).end();
          return;
        }
        headers["Content-Range"] = "bytes " + start + "-" + end + "/" + stat.size;
        headers["Content-Length"] = end - start + 1;
        readOptions = { start, end };
      }
    }
    response.writeHead(readOptions ? 206 : 200, headers);
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(file, readOptions).on("error", () => response.destroy()).pipe(response);
  } catch {
    const acceptsPage = request.headers.accept?.includes("text/html") || !path.extname(request.url.split("?")[0]);
    const page = acceptsPage ? await fs.promises.readFile(path.join(root, "404.html")).catch(() => null) : null;
    response.writeHead(404, page ? { "Content-Type": allowed.get(".html"), "Content-Length": page.length } : {});
    response.end(request.method === "HEAD" ? undefined : page);
  }
}).listen(Number(process.env.RAZOM_PREVIEW_PORT || 4173), process.env.RAZOM_PREVIEW_HOST || "127.0.0.1");
