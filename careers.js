function renderCareerRoles(roles) {
  const list = document.querySelector(".careers-list");
  const template = document.querySelector("#career-role");
  const openings = roles.filter((role) => role.status === "open");
  const cards = openings.map((role) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.id = "role-" + role.id;
    const details = card.querySelector(".career-title a");
    details.textContent = role.title;
    details.href = "career-detail.html?role=" + encodeURIComponent(role.id);
    card.querySelector(".career-summary").textContent = role.summary;
    card.querySelector(".career-workplace").textContent = role.workplace;
    card.querySelector(".career-employment").textContent = role.employmentType;
    card.querySelector(".career-pay").textContent = role.hourlyPay || "Hourly pay to be confirmed";

    return card;
  });
  list.replaceChildren(...cards);
  list.hidden = cards.length === 0;
  document.querySelector(".careers-empty").hidden = cards.length > 0;
}

renderCareerRoles(careerRoles);
