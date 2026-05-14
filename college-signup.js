const collegeSignupForm = document.querySelector("[data-college-signup-form]");
const collegeSignupNote = document.querySelector("[data-college-signup-note]");
const collegeAccountKey = "arkCollegeSignedIn:account";
const collegeSessionKey = "arkCollegeSignedIn";

collegeSignupForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(collegeSignupForm);
  const account = {
    collegeName: String(formData.get("collegeName") || "").trim(),
    placementOfficer: String(formData.get("placementOfficer") || "").trim(),
    email: String(formData.get("email") || "").trim().toLowerCase(),
    phone: String(formData.get("phone") || "").trim(),
    password: String(formData.get("password") || "")
  };

  localStorage.setItem(collegeAccountKey, JSON.stringify(account));
  localStorage.setItem(collegeSessionKey, "true");

  if (collegeSignupNote) {
    collegeSignupNote.textContent = "Account created. Redirecting to college workspace...";
  }

  window.setTimeout(() => {
    window.location.href = "college.html";
  }, 500);
});
