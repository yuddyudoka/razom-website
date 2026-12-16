function normalizePublishedContent(content) {
  // Replace the previously bundled headline in older snapshots without overriding edited copy.
  if (["Helping Your Loved Ones Live Better", "Compassionate In-Home Care in Georgia"].includes(content.site?.heroTitle)) {
    content.site.heroTitle = razomContent.site.heroTitle;
  }
  // Correct legacy stock copy while keeping answers edited by CMS users.
  const gettingStarted = content.faq?.categories?.find(category => category.id === "topic-3");
  const defaultTopic = razomContent.faq.categories.find(category => category.id === "topic-3");
  const legacyAnswers = new Map([
    ["How quickly can care begin?", "In most cases, Razom Healthcare can complete the in-home assessment and begin care within 24 to 48 hours of your first call. For urgent post-discharge situations, call us directly at [+1 (770) 329-4102](tel:+17703294102) — we prioritise fast placement."],
    ["What happens during the first visit?", "A licensed nurse conducts a free in-home assessment to evaluate your loved one’s needs, review medical history, and design a personalised care plan. You will meet your assigned caregiver before care begins."],
    ["Is the initial consultation free?", "Yes — the in-home assessment and care consultation are completely free with no obligation. Call [+1 (770) 329-4102](tel:+17703294102) or submit a callback request to schedule yours."],
  ]);
  for (const item of gettingStarted?.items ?? []) {
    if (!legacyAnswers.has(item.question) || item.answer !== legacyAnswers.get(item.question)) continue;
    const revised = defaultTopic.items.find(entry => entry.question === item.question);
    if (revised) item.answer = revised.answer;
  }
  if (content.site?.heroCopy === "At Razom Healthcare, we provide compassionate, personalized home care services that help seniors and individuals who need additional support live safely, comfortably,") content.site.heroCopy = razomContent.site.heroCopy;
  if (content.areas?.homeHeading === "Our Compassionate Home Care Closer to You") content.areas.homeHeading = razomContent.areas.homeHeading;
  for (const area of content.areas?.items ?? []) {
    const baseline = razomContent.areas.items.find(item => item.id === area.id);
    if (baseline?.detail) area.detail = { ...structuredClone(baseline.detail), ...area.detail };
    if (baseline?.inContact && area.inContact && !area.inDirectory && !area.summary) area.inDirectory = true;
  }
  return content;
}
