const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { renderPublicPages, serviceUrl } = require("./public-pages.cjs");

const siteOrigin = "https://razom-healthcare-llc.web.app";
const mainPages = ["/", "/about.html", "/services.html", "/service-areas.html", "/careers.html",
  "/blog.html", "/referrals.html", "/contact.html", "/faq.html", "/privacy-policy.html"];

function writeSearchFiles(root, output) {
  const snapshot = fs.readFileSync(path.join(root, "content/cms-data.js"), "utf8");
  const content = vm.runInNewContext(`${snapshot}\nrazomContent`, {}, { timeout: 1000 });
  const areaPaths = root === output ? content.areas.items.filter(area => area.inDirectory).map(area => "/service-areas/" + area.id + "/") : renderPublicPages(root, output, content);
  const paths = [
    ...mainPages,
    ...areaPaths,
    ...content.services.items.filter(item => item.listed).map(item => serviceUrl(item.id)),
    ...content.blog.items.filter(item => item.status === "published").map(item => "/blog-detail.html?post=" + encodeURIComponent(item.slug)),
    ...content.careers.items.filter(item => item.status === "open").map(item => "/career-detail.html?role=" + encodeURIComponent(item.id)),
  ];
  const links = [...new Set(paths)].map(route => `  <url><loc>${siteOrigin}${route}</loc></url>`);
  const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...links, '</urlset>', ''].join("\n");
  fs.writeFileSync(path.join(output, "sitemap.xml"), sitemap);
  fs.writeFileSync(path.join(output, "robots.txt"), `User-agent: *\nDisallow: /admin/\n\nSitemap: ${siteOrigin}/sitemap.xml\n`);
}

if (require.main === module) {
  const root = path.resolve(__dirname, "..");
  writeSearchFiles(root, root);
}

module.exports = { writeSearchFiles };
