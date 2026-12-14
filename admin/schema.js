/* Shared by the editor and the local publishing server. */
(() => {
  const field = (key, label, type = "text", options = {}) => ({key, label, type, ...options});
  const text = (key, label, options) => field(key, label, "text", options);
  const long = (key, label, options) => field(key, label, "textarea", options);
  const flag = (key, label, value = false) => field(key, label, "checkbox", {value});
  const image = (key, label, required) => field(key, label, "image", {required});
  const slug = (key = "id") => field(key, "URL slug", "slug", {required: true});
  const title = (key = "title", label = "Title") => text(key, label, {required: true});
  const many = (key, label, item, add = "Add item") => field(key, label, "array", {item, add});
  const group = (key, label, fields) => field(key, label, "group", {fields});
  const choice = (key, label, options, value) => field(key, label, "select", {options, value});
  const lines = (key, label, options) => field(key, label, "lines", options);
  const copyFields = () => [text("label", "Pre-heading"), long("heading", "Page heading", {required: true})];
  const emptyFields = [text("emptyHeading", "Empty state heading"), long("emptyCopy", "Empty state message")];
  const sections = [
    {id:"services", label:"Services", icon:"services", singular:"service", list:"items", href:"services.html",
      description:"Manage the service directory, featured services and dedicated service pages.",
      settings:[...copyFields(), text("homeLabel","Home pre-heading"), text("homeHeading","Home section heading"), text("buttonLabel","Home button label")],
      fields:[title(), slug(), long("summary","Card and detail introduction", {required:true}), image("image","Card image",true),
        flag("listed","Show in service directory",true), flag("featured","Feature on the homepage"),
        group("detail","Dedicated page",[
          image("image","Detail banner image",false), text("imageAlt","Detail banner alt text"),
          text("definitionHeading","Definition heading"), long("definition","Service definition",{required:true}),
          lines("overview","Overview paragraphs"), text("serviceType","Service type"), text("schedule","Scheduling"),
          many("facts","At a glance",field(null,"Fact","pair"),"Add fact"), lines("includes","What this service includes"),
          long("boundaries","Service boundaries"),
        ]),
      ]},
    {id:"areas", label:"Service areas", icon:"pin", singular:"area", list:"items", href:"service-areas.html",
      description:"Manage directory cards, dedicated area pages, contact-form counties and featured map pins.",
      settings:[...copyFields(),text("homeLabel","Home pre-heading"),text("homeHeading","Home section heading"),field("mapImage","Home map image path","asset",{required:true}),text("buttonLabel","Home button label")],
      fields:[title("name","Area name"),slug(),text("cardTitle","Directory card title"),long("summary","Directory card description"),
        flag("inDirectory","Show in the service area directory",true),flag("inContact","Offer in the contact form"),flag("showPin","Show a pin on the home map"),
        field("x","Pin position from left (%)","number",{value:50}),field("y","Pin position from top (%)","number",{value:50}),
        group("detail","Dedicated area page",[
          text("heading","Page heading"),long("introduction","Page introduction"),text("overviewHeading","Overview heading"),lines("overview","Overview paragraphs"),
          text("contextHeading","Local context heading"),long("context","Local context"),
          text("servicesHeading","Services heading"),long("servicesIntro","Services introduction"),lines("services","Services and descriptions"),
          text("reasonsHeading","Why choose Razom heading"),long("reasonsIntro","Why choose Razom introduction"),
          many("reasons","Reasons to choose Razom",group(null,"Reason",[title(),long("copy","Description",{required:true})])),
          long("audience","Who this can help"),text("stepsHeading","Getting started heading"),lines("steps","Getting started steps"),
          many("faq","County questions",group(null,"Question",[title("question","Question"),long("answer","Answer",{required:true})])),
          text("metaTitle","Search title"),long("metaDescription","Search description"),
        ])]},
    {id:"blog", label:"Blogs", icon:"blog", singular:"article", list:"items", href:"blog.html",
      description:"Edit article cards, full write-ups and the blog page copy.",
      settings:[...copyFields(),text("linkLabel","Article link label"),...emptyFields],
      fields:[title(),slug("slug"),long("summary","Summary",{required:true}),field("publishedAt","Publication date","date",{required:true}),
        image("image","Card image",true),image("heroImage","Article banner image",false),
        many("body","Article body",group(null,"Section",[
          choice("type","Block type",[["paragraph","Paragraph"],["heading","Heading"],["list","Bulleted list"]],"paragraph"),
          long("text","Text",{when:["type","list",false]}),lines("items","List items",{when:["type","list",true]}),
        ]),"Add content block")]},
    {id:"careers", label:"Careers", icon:"briefcase", singular:"job", list:"items", href:"careers.html",
      description:"Manage open roles, job details and the careers page copy.",
      settings:[...copyFields(),long("intro","Introduction"),...emptyFields, many("benefits","Career benefits",group(null,"Benefit",[title(),long("copy","Description")]))],
      fields:[title(),slug(),long("summary","Role summary",{required:true}),text("workplace","Workplace",{required:true}),text("employmentType","Employment type",{required:true}),text("hourlyPay","Pay"),
        choice("status","Role status",[["open","Open"],["closed","Closed"]],"closed"),
        group("details","Job details",[long("overview","Overview"),lines("qualifications","Qualifications"),lines("duties","Responsibilities")])]},
    {id:"faq", label:"FAQs", icon:"faq", singular:"category", list:"categories", href:"faq.html",
      description:"Organize questions and answers into categories on the FAQ page.",
      settings:copyFields(),
      fields:[title("title","Category name"),slug(),many("items","Questions and answers",group(null,"Question",[
        title("question","Question"),long("answer","Answer",{required:true,help:"Optional links use [label](https://example.com). Phone and email links use tel: and mailto:."}),
      ]),"Add question")]},
    {id:"testimonials", label:"Testimonials", icon:"chat", singular:"testimonial", list:"items", href:"./#testimonials-title",
      description:"Manage the reviews shown in the homepage carousel.",
      settings:[text("label","Home pre-heading"),title("heading","Home section heading")],
      fields:[title("name","Reviewer name"),text("attribution","Attribution"),text("initials","Initials"),long("quote","Quote",{required:true}),field("url","Review link","https")]},
    {id:"site", label:"Site copy", icon:"site", href:"./",
      description:"Edit the homepage hero, shared call to action and footer tagline.",
      settings:[title("heroTitle","Homepage hero heading"),long("heroCopy","Homepage hero description"),title("finalTitle","Final CTA heading"),long("finalCopy","Final CTA description"),long("footerTagline","Footer tagline")]},
  ];

  function initial(spec) {
    if (spec.type === "group") return Object.fromEntries(spec.fields.map(child => [child.key, initial(child)]));
    if (spec.type === "image") return {src:"",alt:""};
    if (["array","lines"].includes(spec.type)) return [];
    if (spec.type === "pair") return ["",""];
    return spec.value ?? "";
  }

  function validAsset(value) {
    return /^assets\/[a-z0-9_./() -]+\.(png|jpe?g|webp|svg|avif)$/i.test(value) && !value.split("/").includes("..");
  }
  function validate(spec, value, location) {
    const label = location + " · " + spec.label;
    const fail = () => { throw new Error("Check " + label + "."); };
    if (spec.type === "group") {
      if (!value || typeof value !== "object" || Array.isArray(value)) fail();
      for (const child of spec.fields) {
        if (child.when && (value[child.when[0]] === child.when[1]) !== child.when[2]) continue;
        validate(child, value[child.key] ?? initial(child), label);
      }
      return;
    }
    if (spec.type === "array" || spec.type === "lines" || spec.type === "pair") {
      if (!Array.isArray(value) || value.length > 250) fail();
      if (spec.type === "pair" && (value.length !== 2 || value.some(item => typeof item !== "string" || !item.trim()))) fail();
      if (spec.type === "array") value.forEach((item,index) => validate(spec.item,item,label + " " + (index + 1)));
      if (spec.type === "lines" && value.some(item => typeof item !== "string" || !item.trim())) fail();
      return;
    }
    if (spec.type === "image") {
      if (!value || typeof value !== "object" || typeof value.src !== "string" ||
          (value.alt !== undefined && typeof value.alt !== "string") || ((spec.required || value.src) && !validAsset(value.src))) fail();
      return;
    }
    if (spec.type === "number") { if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) fail(); return; }
    if (spec.type === "checkbox") { if (typeof value !== "boolean") fail(); return; }
    if (typeof value !== "string" || value.length > 30000 || (spec.required && !value.trim())) fail();
    if (spec.type === "slug" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) fail();
    if (spec.type === "asset" && value && !validAsset(value)) fail();
    if (spec.type === "https" && value) {
      try { if (new URL(value).protocol !== "https:") fail(); } catch { fail(); }
    }
    if (spec.type === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)))) fail();
    if (spec.type === "select" && !spec.options.some(([option]) => option === value)) fail();
  }
  function validateContent(content) {
    for (const section of sections) {
      const data = content[section.id];
      validate(group(null, section.label, section.settings), data, "Page copy");
      if (!section.list) continue;
      validate(many(section.list, section.label, group(null, section.singular, section.fields)), data[section.list], section.label);
      const ids = data[section.list].map(item => item.id || item.slug).filter(Boolean);
      if (ids.length !== new Set(ids).size) throw new Error("URL slugs must be unique in " + section.label + ".");
    }
  }
  const api = {sections, initial, validateContent, validAsset};
  if (typeof module !== "undefined") module.exports = api;
  else window.adminSchema = api;
})();
