const jobId = new URLSearchParams(location.search).get("role");
const job = careerRoles.find((role) => role.id === jobId && role.status === "open");

if (job) {
  detailMetadata(job.title, job.summary, "/career-detail.html?role=" + encodeURIComponent(job.id));
  document.querySelector("#job-title").textContent = job.title;
  document.querySelector("[data-job-summary]").textContent = job.summary;
  document.querySelector("[data-job-workplace]").textContent = job.workplace;
  document.querySelector("[data-job-employment]").textContent = job.employmentType;
  document.querySelector("[data-job-pay]").textContent = job.hourlyPay || "Hourly pay to be confirmed";
  document.querySelector("[data-job-overview]").textContent = job.details.overview;
  const application = document.querySelector(".career-application");
  const form = application.querySelector(".career-application-form");
  const position = form.elements.role;
  const openRoles = careerRoles.filter((role) => role.status === "open");
  position.replaceChildren(...openRoles.map((role) => new Option(role.title, role.id)));
  position.value = job.id;
  form.querySelectorAll("select").forEach(enhanceApplicationSelect);
  showFormErrors(form, {
    firstName: "Enter your first name.", lastName: "Enter your last name.", phone: "Enter your phone number.",
    email: "Enter your email address.", location: "Enter your city or county.",
    experience: "Select your caregiving experience.", certification: "Select your certification or choose ‘None’.",
  });
  const outsideApplication = (event) => {
    const bounds = application.getBoundingClientRect();
    return event.target === application && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom);
  };
  let pressedOutside = false;
  application.addEventListener("pointerdown", (event) => { pressedOutside = outsideApplication(event); });
  application.addEventListener("click", (event) => {
    if (pressedOutside && outsideApplication(event)) application.close();
    pressedOutside = false;
  });
  application.querySelector(".career-application-close").addEventListener("click", () => application.close());
  attachRazomSubmission(form, "career", form.querySelector(".career-application-status"));
  for (const button of document.querySelectorAll("[data-apply]")) {
    button.addEventListener("click", () => application.showModal());
  }
  document.querySelector("[data-job-email]").href += "?subject=" + encodeURIComponent("Careers inquiry: " + job.title);

  for (const [selector, items] of [
    ["[data-job-qualifications]", job.details.qualifications],
    ["[data-job-duties]", job.details.duties],
  ]) {
    document.querySelector(selector).replaceChildren(...items.map((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      return item;
    }));
  }
  document.querySelector("[data-career-detail]").hidden = false;
  const stickyApply = document.querySelector(".career-sticky-apply");
  const summary = document.querySelector(".career-detail-summary");
  const header = document.querySelector(".site-header");
  const nextSection = document.querySelector(".final-care-cta");
  const mobile = matchMedia("(max-width: 767px)");

  function updateStickyApply() {
    const headerBottom = header.getBoundingClientRect().bottom;
    const visible = mobile.matches && summary.getBoundingClientRect().bottom <= headerBottom &&
      nextSection.getBoundingClientRect().top > headerBottom;
    stickyApply.hidden = !visible;
  }

  addEventListener("scroll", updateStickyApply, { passive: true });
  addEventListener("resize", updateStickyApply);
  addEventListener("pageshow", updateStickyApply);
  updateStickyApply();
} else {
  noindexUnavailableDetail();
  document.querySelector("[data-career-unavailable]").hidden = false;
}
