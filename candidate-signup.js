const signupForm = document.querySelector("[data-candidate-signup-form]");
const signupNote = document.querySelector("[data-candidate-signup-note]");
const candidateAccountKey = "arkCandidateSignedIn:account";
const candidateSessionKey = "arkCandidateSignedIn";

signupForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(signupForm);
  const account = {
    fullName: String(formData.get("fullName") || "").trim(),
    email: String(formData.get("email") || "").trim().toLowerCase(),
    phone: String(formData.get("phone") || "").trim(),
    password: String(formData.get("password") || "")
  };

  localStorage.setItem(candidateAccountKey, JSON.stringify(account));
  localStorage.setItem(candidateSessionKey, "true");

  if (signupNote) {
    signupNote.textContent = "Account created. Redirecting to payment...";
  }

  window.setTimeout(() => {
    window.location.href = "payment.html";
  }, 500);
});
