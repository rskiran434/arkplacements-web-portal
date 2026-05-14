const loginForm = document.querySelector("[data-admin-login]");
const adminNote = document.querySelector("[data-admin-note]");
const workspace = document.querySelector("[data-admin-workspace]");
const logoutButton = document.querySelector("[data-admin-logout]");
const jobForm = document.querySelector("[data-admin-job-form]");
const jobList = document.querySelector("[data-admin-job-list]");
const statusText = document.querySelector("[data-admin-status]");
const resetButton = document.querySelector("[data-admin-reset]");
const tokenKey = "arkAdminToken";

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const setAdminSession = (token) => {
  const isSignedIn = Boolean(token);
  if (loginForm) loginForm.hidden = isSignedIn;
  if (workspace) workspace.hidden = !isSignedIn;
};

const adminFetch = (url, options = {}) =>
  fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-admin-token": localStorage.getItem(tokenKey) || "",
      ...(options.headers || {})
    }
  });

const formToJob = () => {
  const formData = new FormData(jobForm);
  const job = Object.fromEntries(formData.entries());
  job.match = Number(job.match || 70);
  job.initials = job.initials || job.title.slice(0, 2).toUpperCase();
  return job;
};

const resetForm = () => {
  jobForm?.reset();
  if (jobForm?.elements.id) jobForm.elements.id.value = "";
  if (statusText) statusText.textContent = "";
};

const renderJobs = (jobs) => {
  if (!jobList) return;
  jobList.innerHTML = jobs
    .map((job) => `
      <article class="admin-job-item">
        <div>
          <span>${escapeHtml(job.type || "Active")}</span>
          <h3>${escapeHtml(job.title)}</h3>
          <p>${escapeHtml(job.description || job.meta)}</p>
          <small>${escapeHtml(job.meta || "")}</small>
        </div>
        <div class="admin-item-actions">
          <button type="button" data-edit-job="${escapeHtml(job.id)}">Edit</button>
          <button type="button" data-delete-job="${escapeHtml(job.id)}">Delete</button>
        </div>
      </article>
    `)
    .join("");
};

let currentJobs = [];

const loadJobs = async () => {
  const response = await fetch("/api/jobs", { cache: "no-store" });
  const data = await response.json();
  currentJobs = Array.isArray(data.jobs) ? data.jobs : [];
  renderJobs(currentJobs);
};

setAdminSession(localStorage.getItem(tokenKey));
if (localStorage.getItem(tokenKey)) loadJobs();

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(loginForm).entries());
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    if (adminNote) adminNote.textContent = "Invalid admin login.";
    return;
  }

  const data = await response.json();
  localStorage.setItem(tokenKey, data.token);
  setAdminSession(data.token);
  await loadJobs();
});

logoutButton?.addEventListener("click", () => {
  localStorage.removeItem(tokenKey);
  setAdminSession("");
});

jobForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const job = formToJob();
  const isEdit = Boolean(job.id);
  const response = await adminFetch(isEdit ? `/api/admin/jobs/${encodeURIComponent(job.id)}` : "/api/admin/jobs", {
    method: isEdit ? "PUT" : "POST",
    body: JSON.stringify(job)
  });

  if (!response.ok) {
    if (statusText) statusText.textContent = "Could not save job.";
    return;
  }

  resetForm();
  if (statusText) statusText.textContent = "Job feed updated.";
  await loadJobs();
});

resetButton?.addEventListener("click", resetForm);

jobList?.addEventListener("click", async (event) => {
  const editId = event.target.dataset.editJob;
  const deleteId = event.target.dataset.deleteJob;

  if (editId) {
    const job = currentJobs.find((item) => item.id === editId);
    if (!job || !jobForm) return;
    Object.entries(job).forEach(([key, value]) => {
      if (jobForm.elements[key]) jobForm.elements[key].value = value;
    });
  }

  if (deleteId) {
    const response = await adminFetch(`/api/admin/jobs/${encodeURIComponent(deleteId)}`, { method: "DELETE" });
    if (response.ok) await loadJobs();
  }
});
