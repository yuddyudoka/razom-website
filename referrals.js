const referralForm = document.querySelector("#referral-form form");
referralForm.querySelectorAll("select").forEach(enhanceApplicationSelect);
showFormErrors(referralForm, {
  fullName: "Enter your full name.", phone: "Enter your US phone number.",
  relationship: "Select your relationship to the person you are referring.",
  referredName: "Enter the name of the person you are referring.",
  referredPhone: "Enter their US phone number.", location: "Select their county.",
  consent: "Confirm that you have consent or authority to share their contact information."
});
attachRazomSubmission(referralForm, "referral", referralForm.querySelector('[role="status"]'));
