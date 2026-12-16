const consultationForm = document.querySelector(".contact-form");
consultationForm.querySelectorAll("select").forEach(enhanceApplicationSelect);
showFormErrors(consultationForm, {
  firstName: "Enter your first name.", lastName: "Enter your last name.",
  phone: "Enter a phone number where we can reach you.", service: "Select a service or choose ‘I’m not sure yet’.",
  zip: "Enter your ZIP code.", county: "Select your county.", consent: "Confirm that Razom Healthcare may contact you.",
});

attachRazomSubmission(consultationForm, "consultation", consultationForm.querySelector(".contact-form-status"));
