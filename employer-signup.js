const employerSignupForm = document.querySelector("[data-employer-signup-form]");
const employerSignupNote = document.querySelector("[data-employer-signup-note]");
const employerAccountKey = "arkEmployerSignedIn:account";
const employerSessionKey = "arkEmployerSignedIn";

employerSignupForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(employerSignupForm);
  const account = {
    companyName: String(formData.get("companyName") || "").trim(),
    contactPerson: String(formData.get("contactPerson") || "").trim(),
    email: String(formData.get("email") || "").trim().toLowerCase(),
    phone: String(formData.get("phone") || "").trim(),
    password: String(formData.get("password") || "")
  };

  localStorage.setItem(employerAccountKey, JSON.stringify(account));
  localStorage.setItem(employerSessionKey, "true");

  if (employerSignupNote) {
    employerSignupNote.textContent = "Account created. Redirecting to employer workspace...";
  }

  window.setTimeout(() => {
    window.location.href = "employer.html";
  }, 500);
});
