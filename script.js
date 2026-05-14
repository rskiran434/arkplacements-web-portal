const form = document.querySelector(".contact-form");
const note = document.querySelector(".form-note");
const authForm = document.querySelector("[data-auth-form]");
const authShell = authForm?.closest("[data-auth-shell]");
const authNote = document.querySelector("[data-auth-note]");
const authDashboard = document.querySelector("[data-auth-dashboard]");
const logoutButton = document.querySelector("[data-logout]");
const focusJobs = document.querySelector("[data-focus-jobs]");
const openingsJobs = document.querySelector("[data-openings-jobs]");

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  note.textContent = "Thanks. Your enquiry is ready to be connected to a backend or email workflow.";
  form.reset();
});

const authStorageKey = authForm?.dataset.authKey || "arkCandidateSignedIn";
const expectedAuthEmail = authForm?.dataset.authEmail;
const expectedAuthPassword = authForm?.dataset.authPassword;
const signupAccountKey = `${authStorageKey}:account`;

const readSignupAccount = () => {
  try {
    return JSON.parse(localStorage.getItem(signupAccountKey) || "null");
  } catch {
    return null;
  }
};

const setAuthSession = (isSignedIn) => {
  if (!authForm || !authDashboard) return;
  if (authShell) {
    authShell.hidden = isSignedIn;
  } else {
    authForm.hidden = isSignedIn;
  }
  authDashboard.hidden = !isSignedIn;
};

setAuthSession(localStorage.getItem(authStorageKey) === "true");

authForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(authForm);
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const matchesDemo = expectedAuthEmail && expectedAuthPassword && email === expectedAuthEmail.toLowerCase() && password === expectedAuthPassword;
  const signupAccount = readSignupAccount();
  const matchesSignup = signupAccount && email === signupAccount.email && password === signupAccount.password;

  if (expectedAuthEmail && expectedAuthPassword && !matchesDemo && !matchesSignup) {
    if (authNote) {
      authNote.textContent = "Invalid login. Use the demo credentials shown above.";
    }
    return;
  }

  localStorage.setItem(authStorageKey, "true");
  if (authNote) {
    authNote.textContent = "Signed in. Your workspace is now available.";
  }
  setAuthSession(true);
});

logoutButton?.addEventListener("click", () => {
  localStorage.removeItem(authStorageKey);
  setAuthSession(false);
});

const talentBoard = document.querySelector(".talent-board");
const fallbackTalentPipeline = {
  jobs: [
    {
      title: "Frontend Developer",
      meta: "React | 2 yrs | Ready in 15 days",
      type: "Hybrid",
      description: "React interfaces, responsive layouts, API integration, and testing.",
      postedAt: "2026-05-10T09:30:00+05:30",
      initials: "FD",
      match: 92,
      tone: "default"
    },
    {
      title: "HR Executive",
      meta: "Payroll | Onboarding | Screening",
      type: "Entry level",
      description: "Sourcing, screening, interview scheduling, and candidate follow-up.",
      postedAt: "2026-05-10T09:00:00+05:30",
      initials: "HR",
      match: 84,
      tone: "mint"
    },
    {
      title: "Sales Associate",
      meta: "B2B | Field sales | CRM",
      type: "On site",
      description: "Field sales, customer visits, CRM updates, and target ownership.",
      postedAt: "2026-05-10T08:30:00+05:30",
      initials: "SA",
      match: 78,
      tone: "coral"
    }
  ]
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const renderPipelineCard = (job, isFeatured = false) => {
  const tone = job.tone && job.tone !== "default" ? ` ${job.tone}` : "";
  const initials = job.initials || job.title?.slice(0, 2) || "AR";
  const match = Math.max(0, Math.min(Number(job.match) || 70, 100));

  return `
    <div class="profile-card${isFeatured ? " featured" : ""}">
      <div class="avatar${tone}">${escapeHtml(initials)}</div>
      <div>
        <strong>${escapeHtml(job.title || "Open role")}</strong>
        <span>${escapeHtml(job.meta || "New opening")}</span>
      </div>
      ${isFeatured ? `<b>${match}%</b>` : ""}
    </div>
  `;
};

const renderTalentPipeline = (data, source = "fallback") => {
  if (!talentBoard) return;

  const jobs = Array.isArray(data.jobs) && data.jobs.length ? data.jobs : fallbackTalentPipeline.jobs;
  const boardTop = talentBoard.querySelector(".board-top");
  const [featured, ...otherJobs] = jobs;
  const statusText = source === "backend" ? "Live" : "Demo";

  talentBoard.innerHTML = `
    ${boardTop?.outerHTML || '<div class="board-top"><span>Talent pipeline</span><span class="live-dot">Live</span></div>'}
    ${renderPipelineCard(featured, true)}
    <div class="pipeline">
      ${jobs
        .slice(0, 6)
        .map((job) => {
          const match = Math.max(28, Math.min(Number(job.match) || 50, 100));
          return `<span style="--height: ${match}%"></span>`;
        })
        .join("")}
    </div>
    <div class="match-list">
      ${otherJobs.map((job) => renderPipelineCard(job)).join("")}
    </div>
  `;

  const status = talentBoard.querySelector(".live-dot");
  if (status) status.textContent = statusText;
};

const recentJobs = (jobs) =>
  [...jobs].sort((a, b) => {
    const bTime = Date.parse(b.postedAt || "");
    const aTime = Date.parse(a.postedAt || "");
    return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
  });

const renderFocusJobs = (data) => {
  if (!focusJobs) return;

  const jobs = Array.isArray(data.jobs) && data.jobs.length ? data.jobs : fallbackTalentPipeline.jobs;
  focusJobs.innerHTML = recentJobs(jobs)
    .slice(0, 3)
    .map((job) => `
      <article class="job-card">
        <span>${escapeHtml(job.type || "Active")}</span>
        <h3>${escapeHtml(job.title || "Open role")}</h3>
        <p>${escapeHtml(job.description || job.meta || "New opening available through arkplacements.")}</p>
        <a href="candidate.html">Apply now</a>
      </article>
    `)
    .join("");
};

const renderOpeningsJobs = (data) => {
  if (!openingsJobs) return;

  const jobs = Array.isArray(data.jobs) && data.jobs.length ? data.jobs : fallbackTalentPipeline.jobs;
  openingsJobs.innerHTML = recentJobs(jobs)
    .slice(0, 10)
    .map((job) => `
      <article class="opening-card">
        <span>${escapeHtml(job.type || "Active")}</span>
        <h2>${escapeHtml(job.title || "Open role")}</h2>
        <p>${escapeHtml(job.description || job.meta || "New opening available through arkplacements.")}</p>
        <a href="candidate.html">Apply now</a>
      </article>
    `)
    .join("");
};

const loadTalentPipeline = async () => {
  if (!talentBoard && !focusJobs && !openingsJobs) return;

  try {
    const response = await fetch("/api/talent-pipeline", { cache: "no-store" });
    if (!response.ok) throw new Error("Pipeline unavailable");
    const data = await response.json();
    renderTalentPipeline(data, "backend");
    renderFocusJobs(data);
    renderOpeningsJobs(data);
  } catch {
    renderTalentPipeline(fallbackTalentPipeline, "fallback");
    renderFocusJobs(fallbackTalentPipeline);
    renderOpeningsJobs(fallbackTalentPipeline);
  }
};

loadTalentPipeline();

if (talentBoard || focusJobs || openingsJobs) {
  setInterval(loadTalentPipeline, 10000);
}
