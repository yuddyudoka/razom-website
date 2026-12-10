const consultationForm = document.querySelector(".contact-form");
consultationForm.querySelectorAll("select").forEach(enhanceApplicationSelect);
showFormErrors(consultationForm, {
  firstName: "Enter your first name.", lastName: "Enter your last name.",
  phone: "Enter a phone number where we can reach you.", service: "Select a service or choose ‘I’m not sure yet’.",
  zip: "Enter your ZIP code.", county: "Select your county.", consent: "Confirm that Razom Healthcare may contact you.",
});

const consultationSubmit = consultationForm.querySelector("button[type=submit]");
const consultationMobile = matchMedia("(max-width: 767px)");

function syncConsultationSubmit() {
  consultationSubmit.disabled = consultationMobile.matches && [...consultationForm.elements]
    .some((field) => field.willValidate && (!field.validity.valid || (field.required && !field.value.trim())));
}

consultationForm.addEventListener("input", syncConsultationSubmit);
consultationForm.addEventListener("change", syncConsultationSubmit);
consultationMobile.addEventListener("change", syncConsultationSubmit);
window.addEventListener("pageshow", syncConsultationSubmit);
syncConsultationSubmit();

consultationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(consultationForm);
  const fields = [
    ["First name", "firstName"],
    ["Last name", "lastName"],
    ["Phone", "phone"],
    ["Email", "email"],
    ["Service interest", "service"],
    ["ZIP code", "zip"],
    ["County", "county"],
  ];
  const details = fields.map(([label, key]) => [label, data.get(key)?.trim()])
    .filter(([, value]) => value)
    .map(([label, value]) => label + ": " + value);
  const body = details.concat("", "I agree that Razom Healthcare may contact me about this inquiry.").join("\r\n");
  const status = document.querySelector(".contact-form-status");
  status.textContent = "Send the draft from your email app to complete your request.";
  status.hidden = false;
  window.location.href = "mailto:info@razomhealthcare.com?subject=" + encodeURIComponent("Free consultation request")
    + "&body=" + encodeURIComponent(body);
});
