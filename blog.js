// A CMS can supply the same array of records as the bundled content via data-blog-source.
async function getBlogPosts() {
  const source = document.body.dataset.blogSource;
  if (source) {
    try {
      const response = await fetch(source);
      if (!response.ok) throw new Error("Blog CMS request failed");
      const posts = await response.json();
      if (Array.isArray(posts)) return posts;
    } catch (error) {
      console.warn("Using bundled blog posts.", error);
    }
  }
  return blogPosts;
}

function setPostDate(element, value) {
  element.dateTime = value;
  const date = new Date(value);
  const day = date.getUTCDate();
  const suffix = [11, 12, 13].includes(day) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th");
  const month = date.toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
  element.textContent = day + suffix + ", " + month + " " + date.getUTCFullYear();
}

function renderBlogCards(posts) {
  const list = document.querySelector(".blog-grid");
  const template = document.querySelector("#blog-card");
  list.replaceChildren(...posts.map((post) => {
    const entry = template.content.firstElementChild.cloneNode(true);
    const link = entry.querySelector("a");
    link.href = "blog-detail.html?post=" + encodeURIComponent(post.slug);
    link.setAttribute("aria-label", "Read article: " + post.title);
    const photo = entry.querySelector(".blog-card-photo");
    photo.src = siteImage(post.image.src);
    photo.alt = post.image.alt || "";
    entry.querySelector(".blog-card-action").firstChild.textContent = razomContent.blog.linkLabel + " ";
    setPostDate(entry.querySelector("time"), post.publishedAt);
    entry.querySelector("h2").textContent = post.title;
    entry.querySelector("p").textContent = post.summary;
    return entry;
  }));
  document.querySelector(".blog-empty").hidden = posts.length > 0;
}

function renderArticleBlock(block) {
  if (block.type === "list") {
    const list = document.createElement("ul");
    for (const item of block.items) {
      const entry = document.createElement("li");
      entry.textContent = item;
      list.append(entry);
    }
    return list;
  }
  const element = document.createElement(block.type === "heading" ? "h2" : "p");
  const phone = /\(770\) 329-4102/g;
  let start = 0;
  for (const match of block.text.matchAll(phone)) {
    const link = document.createElement("a");
    link.href = "tel:+17703294102";
    link.textContent = "+1 (770) 329-4102";
    element.append(block.text.slice(start, match.index), link);
    start = match.index + match[0].length;
  }
  element.append(block.text.slice(start));
  return element;
}

function renderBlogArticle(post) {
  if (!post) {
    noindexUnavailableDetail();
    document.querySelector(".blog-unavailable").hidden = false;
    return;
  }

  const article = document.querySelector(".blog-article");
  const photo = post.heroImage?.src ? post.heroImage : post.image;
  const image = article.querySelector(".blog-article-photo");
  detailMetadata(post.title, post.summary, "/blog-detail.html?post=" + encodeURIComponent(post.slug), {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.publishedAt,
    publisher: { "@type": "Organization", name: "Razom Healthcare" },
    image: new URL(siteImage(photo.src), new URL("/", document.querySelector('meta[property="og:image"]').content)).href,
  });
  article.querySelector("h1").textContent = post.title;
  article.querySelector(".blog-article-heading p").textContent = post.summary;
  setPostDate(article.querySelector("time"), post.publishedAt);
  image.src = siteImage(photo.src);
  image.alt = photo.alt;
  article.querySelector(".blog-article-body").replaceChildren(...post.body.map(renderArticleBlock));
  article.hidden = false;
}

getBlogPosts().then((posts) => {
  if (document.body.dataset.page === "blog") {
    renderBlogCards(posts);
  } else {
    const slug = new URLSearchParams(location.search).get("post");
    renderBlogArticle(posts.find((post) => post.slug === slug));
  }
});
