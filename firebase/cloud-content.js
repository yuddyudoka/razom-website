function normalizePublishedContent(content) {
  // Replace the previously bundled headline in older snapshots without overriding edited copy.
  if (content.site?.heroTitle === "Helping Your Loved Ones Live Better") {
    content.site.heroTitle = razomContent.site.heroTitle;
  }
  // Correct legacy stock copy while keeping answers edited by CMS users.
  const gettingStarted = content.faq?.categories?.find(category => category.id === "topic-3");
  const defaultTopic = razomContent.faq.categories.find(category => category.id === "topic-3");
  const legacyAnswers = new Map([
    ["What happens during the first visit?", "A licensed nurse conducts a free in-home assessment to evaluate your loved one’s needs, review medical history, and design a personalised care plan. You will meet your assigned caregiver before care begins."],
    ["Is the initial consultation free?", "Yes — the in-home assessment and care consultation are completely free with no obligation. Call [+1 (770) 329-4102](tel:+17703294102) or submit a callback request to schedule yours."],
  ]);
  for (const item of gettingStarted?.items ?? []) {
    if (!legacyAnswers.has(item.question) || item.answer !== legacyAnswers.get(item.question)) continue;
    const revised = defaultTopic.items.find(entry => entry.question === item.question);
    if (revised) item.answer = revised.answer;
  }
  return content;
}
