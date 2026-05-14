const profileForm = document.querySelector("[data-profile-form]");
const profileNote = document.querySelector("[data-profile-note]");
const saveButton = document.querySelector("[data-profile-save]");
const generateButton = document.querySelector("[data-profile-generate]");
const projectList = document.querySelector("[data-project-list]");
const addProjectButton = document.querySelector("[data-project-add]");
const resumeUpload = document.querySelector("[data-resume-upload]");
const resumeFile = document.querySelector("[data-resume-file]");
const resumeDownload = document.querySelector("[data-resume-download]");
const resumeRemove = document.querySelector("[data-resume-remove]");

const profileKey = "arkCandidateProfileFresher";
const resumeKey = "arkCandidateUploadedResume";
const maxStoredResumeBytes = 2 * 1024 * 1024;

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const nowIso = () => new Date().toISOString();

const readProfile = () => {
  try {
    return JSON.parse(localStorage.getItem(profileKey) || "null");
  } catch {
    return null;
  }
};

const writeProfile = (profile) => {
  localStorage.setItem(profileKey, JSON.stringify({ ...profile, updatedAt: nowIso() }));
};

const readResume = () => {
  try {
    return JSON.parse(localStorage.getItem(resumeKey) || "null");
  } catch {
    return null;
  }
};

const writeResume = (resume) => {
  localStorage.setItem(resumeKey, JSON.stringify({ ...resume, uploadedAt: nowIso() }));
};

const splitCsv = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const createProjectItem = (project = {}) => {
  const wrapper = document.createElement("div");
  wrapper.className = "project-item";
  wrapper.innerHTML = `
    <div class="field-grid">
      <label>
        Project name
        <input type="text" name="projectName" placeholder="Project name" value="${escapeHtml(project.name || "")}" required />
      </label>
      <label>
        Link (GitHub / live)
        <input type="url" name="projectLink" placeholder="https://..." value="${escapeHtml(project.link || "")}" />
      </label>
      <label>
        Tech stack
        <input type="text" name="projectStack" placeholder="React, Node.js, MySQL" value="${escapeHtml(project.stack || "")}" required />
      </label>
      <label>
        Description (1–2 lines)
        <input type="text" name="projectSummary" placeholder="What it does" value="${escapeHtml(project.summary || "")}" required />
      </label>
      <label class="wide">
        Key points (one per line)
        <textarea name="projectBullets" rows="4" placeholder="Built X...\nImproved Y...\nUsed Z...">${escapeHtml(
          (project.bullets || []).join("\n")
        )}</textarea>
      </label>
    </div>
    <div class="project-actions">
      <button type="button" class="btn secondary" data-project-remove>Remove</button>
    </div>
  `;
  return wrapper;
};

const ensureProjectList = (projects = []) => {
  if (!projectList) return;
  projectList.innerHTML = "";
  const list = projects.length ? projects : [{}];
  list.forEach((project) => projectList.appendChild(createProjectItem(project)));
};

const collectProjects = () => {
  if (!projectList) return [];
  return Array.from(projectList.querySelectorAll(".project-item")).map((item) => {
    const name = item.querySelector("[name=projectName]")?.value?.trim() || "";
    const link = item.querySelector("[name=projectLink]")?.value?.trim() || "";
    const stack = item.querySelector("[name=projectStack]")?.value?.trim() || "";
    const summary = item.querySelector("[name=projectSummary]")?.value?.trim() || "";
    const bulletsRaw = item.querySelector("[name=projectBullets]")?.value || "";
    const bullets = bulletsRaw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 8);
    return { name, link, stack, summary, bullets };
  });
};

const collectProfile = () => {
  const formData = new FormData(profileForm);
  const profile = Object.fromEntries(formData.entries());
  profile.projects = collectProjects();
  return profile;
};

const applyProfileToForm = (profile) => {
  if (!profileForm) return;
  Object.entries(profile || {}).forEach(([key, value]) => {
    if (key === "projects") return;
    const field = profileForm.elements[key];
    if (field) field.value = value;
  });
  ensureProjectList(profile?.projects || []);
};

const validateProfile = (profile) => {
  const requiredKeys = [
    "fullName",
    "email",
    "phone",
    "city",
    "desiredRole",
    "locations",
    "workMode",
    "availability",
    "summary",
    "degree",
    "specialization",
    "college",
    "gradYear",
    "skillsLanguages"
  ];
  const missing = requiredKeys.filter((key) => !String(profile[key] || "").trim());
  if (missing.length) return { ok: false, message: "Please fill all required fields." };

  const projects = profile.projects || [];
  const hasProject = projects.some((project) => String(project.name || "").trim());
  if (!hasProject) return { ok: false, message: "Add at least one project." };

  return { ok: true };
};

const resumeHtml = (profile) => {
  const skills = {
    Languages: splitCsv(profile.skillsLanguages),
    Frameworks: splitCsv(profile.skillsFrameworks),
    Tools: splitCsv(profile.skillsTools),
    Databases: splitCsv(profile.skillsDatabases),
    "Soft skills": splitCsv(profile.skillsSoft)
  };

  const skillsHtml = Object.entries(skills)
    .filter(([, values]) => values.length)
    .map(([label, values]) => `<p><b>${escapeHtml(label)}:</b> ${escapeHtml(values.join(", "))}</p>`)
    .join("");

  const projectsHtml = (profile.projects || [])
    .filter((project) => String(project.name || "").trim())
    .map((project) => {
      const bullets = (project.bullets || []).map((line) => `<li>${escapeHtml(line)}</li>`).join("");
      const link = project.link ? `<a href="${escapeHtml(project.link)}">${escapeHtml(project.link)}</a>` : "";
      return `
        <div class="block">
          <div class="row">
            <h3>${escapeHtml(project.name)}</h3>
            <span>${link}</span>
          </div>
          <p><b>Tech:</b> ${escapeHtml(project.stack || "")}</p>
          <p>${escapeHtml(project.summary || "")}</p>
          ${bullets ? `<ul>${bullets}</ul>` : ""}
        </div>
      `;
    })
    .join("");

  const coursework = splitCsv(profile.coursework).join(", ");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Resume - ${escapeHtml(profile.fullName)}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 32px; color: #111; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    h2 { margin: 18px 0 8px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; }
    h3 { margin: 0; font-size: 13px; }
    p { margin: 6px 0; line-height: 1.35; font-size: 12px; }
    ul { margin: 6px 0 0 18px; padding: 0; }
    li { margin: 4px 0; font-size: 12px; line-height: 1.35; }
    .muted { color: #444; }
    .topline { font-size: 12px; }
    .row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .block { margin-top: 10px; }
    a { color: #0d7c78; text-decoration: none; }
  </style>
</head>
<body>
  <h1>${escapeHtml(profile.fullName)}</h1>
  <p class="topline muted">
    ${escapeHtml(profile.city)} | ${escapeHtml(profile.phone)} | ${escapeHtml(profile.email)}
    ${profile.linkedin ? `| <a href="${escapeHtml(profile.linkedin)}">LinkedIn</a>` : ""}
    ${profile.portfolio ? `| <a href="${escapeHtml(profile.portfolio)}">Portfolio</a>` : ""}
  </p>

  <h2>Target</h2>
  <p><b>Role:</b> ${escapeHtml(profile.desiredRole)} | <b>Mode:</b> ${escapeHtml(profile.workMode)} | <b>Locations:</b> ${escapeHtml(
    profile.locations
  )}</p>
  <p><b>Availability:</b> ${escapeHtml(profile.availability)}${profile.expectedSalary ? ` | <b>Expected:</b> ${escapeHtml(profile.expectedSalary)}` : ""}</p>
  <p>${escapeHtml(profile.summary)}</p>

  <h2>Education</h2>
  <p><b>${escapeHtml(profile.degree)}</b> (${escapeHtml(profile.specialization)})</p>
  <p>${escapeHtml(profile.college)} | ${escapeHtml(profile.gradYear)}${profile.score ? ` | ${escapeHtml(profile.score)}` : ""}</p>
  ${coursework ? `<p><b>Coursework:</b> ${escapeHtml(coursework)}</p>` : ""}

  <h2>Skills</h2>
  ${skillsHtml || "<p>No skills provided.</p>"}

  <h2>Projects</h2>
  ${projectsHtml || "<p>No projects provided.</p>"}

  ${profile.certifications ? `<h2>Certifications</h2><p>${escapeHtml(profile.certifications)}</p>` : ""}
  ${profile.achievements ? `<h2>Achievements</h2><p>${escapeHtml(profile.achievements)}</p>` : ""}
</body>
</html>`;
};

const downloadFile = (name, contents, type = "text/html") => {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const formatBytes = (bytes) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const renderResumeUpload = () => {
  if (!resumeFile) return;
  const resume = readResume();

  if (!resume) {
    resumeFile.innerHTML = "<strong>No resume uploaded</strong><span>Accepted formats: PDF, DOC, DOCX</span>";
    if (resumeDownload) resumeDownload.disabled = true;
    if (resumeRemove) resumeRemove.disabled = true;
    return;
  }

  resumeFile.innerHTML = `
    <strong>${escapeHtml(resume.name)}</strong>
    <span>${escapeHtml(resume.type || "Document")} | ${escapeHtml(formatBytes(resume.size))}</span>
    ${resume.dataUrl ? "<span>Stored locally in this browser.</span>" : "<span>File was too large to store locally. Re-upload when needed.</span>"}
  `;
  if (resumeDownload) resumeDownload.disabled = !resume.dataUrl;
  if (resumeRemove) resumeRemove.disabled = false;
};

const storeResumeFile = (file) => {
  const baseResume = {
    name: file.name,
    size: file.size,
    type: file.type || "Document"
  };

  if (file.size > maxStoredResumeBytes) {
    writeResume(baseResume);
    renderResumeUpload();
    if (profileNote) profileNote.textContent = "Resume noted. Files over 2 MB are not stored locally.";
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    writeResume({ ...baseResume, dataUrl: reader.result });
    renderResumeUpload();
    if (profileNote) profileNote.textContent = "Resume uploaded and stored locally.";
  });
  reader.readAsDataURL(file);
};

const saveProfile = () => {
  const profile = collectProfile();
  const result = validateProfile(profile);
  if (!result.ok) {
    if (profileNote) profileNote.textContent = result.message;
    return null;
  }
  writeProfile(profile);
  if (profileNote) profileNote.textContent = "Profile saved.";
  return profile;
};

saveButton?.addEventListener("click", () => saveProfile());

generateButton?.addEventListener("click", () => {
  const profile = saveProfile();
  if (!profile) return;
  downloadFile("arkplacements-resume.html", resumeHtml(profile));
  if (profileNote) profileNote.textContent = "Resume generated.";
});

addProjectButton?.addEventListener("click", () => {
  if (!projectList) return;
  projectList.appendChild(createProjectItem({}));
});

projectList?.addEventListener("click", (event) => {
  const target = event.target;
  if (target?.matches("[data-project-remove]")) {
    target.closest(".project-item")?.remove();
  }
});

resumeUpload?.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  storeResumeFile(file);
  event.target.value = "";
});

resumeDownload?.addEventListener("click", () => {
  const resume = readResume();
  if (!resume?.dataUrl) return;
  const link = document.createElement("a");
  link.href = resume.dataUrl;
  link.download = resume.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
});

resumeRemove?.addEventListener("click", () => {
  localStorage.removeItem(resumeKey);
  renderResumeUpload();
  if (profileNote) profileNote.textContent = "Uploaded resume removed.";
});

applyProfileToForm(readProfile());
renderResumeUpload();
