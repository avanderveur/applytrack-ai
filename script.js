const STORAGE_KEY = "applyTrackAIApplications";

let applications = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

const jobForm = document.getElementById("jobForm");
const jobList = document.getElementById("jobList");
const emptyState = document.getElementById("emptyState");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const priorityFilter = document.getElementById("priorityFilter");
const sortSelect = document.getElementById("sortSelect");

const clearAllButton = document.getElementById("clearAllButton");
const exportCsvButton = document.getElementById("exportCsvButton");
const scrollToFormButton = document.getElementById("scrollToFormButton");

const totalApplications = document.getElementById("totalApplications");
const activeApplications = document.getElementById("activeApplications");
const interviewCount = document.getElementById("interviewCount");
const offerCount = document.getElementById("offerCount");
const followUpCount = document.getElementById("followUpCount");
const averagePay = document.getElementById("averagePay");

const focusInsight = document.getElementById("focusInsight");
const followUpInsight = document.getElementById("followUpInsight");
const strategyInsight = document.getElementById("strategyInsight");

function saveApplications() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
}

function formatDate(dateString) {
  if (!dateString) {
    return "Not set";
  }

  const date = new Date(dateString + "T00:00:00");

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function getTodayDateString() {
  const today = new Date();

  return today.toISOString().split("T")[0];
}

function escapeHTML(value) {
  if (!value) {
    return "";
  }

  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getStatusClass(status) {
  return `status-${status.toLowerCase()}`;
}

function getPriorityClass(priority) {
  return `priority-${priority.toLowerCase()}`;
}

function getPriorityScore(priority) {
  if (priority === "High") {
    return 3;
  }

  if (priority === "Medium") {
    return 2;
  }

  return 1;
}

function getEstimatedPay(application) {
  const min = Number(application.salaryMin);
  const max = Number(application.salaryMax);

  if (min > 0 && max > 0) {
    return (min + max) / 2;
  }

  if (min > 0) {
    return min;
  }

  if (max > 0) {
    return max;
  }

  return 0;
}

function getPayDisplay(application) {
  const min = Number(application.salaryMin);
  const max = Number(application.salaryMax);

  if (min > 0 && max > 0) {
    return `$${min} - $${max}`;
  }

  if (min > 0) {
    return `$${min}+`;
  }

  if (max > 0) {
    return `Up to $${max}`;
  }

  return "Not listed";
}

function isFollowUpDue(application) {
  const today = getTodayDateString();

  const inactiveStatuses = ["Offer", "Rejected", "Ghosted"];

  return (
    application.followUpDate &&
    application.followUpDate <= today &&
    !inactiveStatuses.includes(application.status)
  );
}

function updateDashboardStats() {
  const total = applications.length;

  const active = applications.filter((application) => {
    return ["Saved", "Applied", "Interview"].includes(application.status);
  }).length;

  const interviews = applications.filter((application) => {
    return application.status === "Interview";
  }).length;

  const offers = applications.filter((application) => {
    return application.status === "Offer";
  }).length;

  const followUpsDue = applications.filter(isFollowUpDue).length;

  const payValues = applications
    .map(getEstimatedPay)
    .filter((pay) => pay > 0);

  const averagePayValue =
    payValues.length > 0
      ? Math.round(payValues.reduce((total, pay) => total + pay, 0) / payValues.length)
      : 0;

  totalApplications.textContent = total;
  activeApplications.textContent = active;
  interviewCount.textContent = interviews;
  offerCount.textContent = offers;
  followUpCount.textContent = followUpsDue;
  averagePay.textContent = averagePayValue > 0 ? `$${averagePayValue}/hr` : "$0";
}

function updateInsights() {
  if (applications.length === 0) {
    focusInsight.textContent = "Add applications to generate job search insights.";
    followUpInsight.textContent = "No follow-ups are due yet.";
    strategyInsight.textContent =
      "Track each application carefully so you know where to follow up and which jobs deserve the most attention.";
    return;
  }

  const highPriorityJobs = applications.filter((application) => {
    return application.priority === "High" && application.status !== "Rejected";
  });

  const interviewJobs = applications.filter((application) => {
    return application.status === "Interview";
  });

  const followUpsDue = applications.filter(isFollowUpDue);

  if (interviewJobs.length > 0) {
    focusInsight.textContent =
      `You currently have ${interviewJobs.length} job application(s) in the interview stage. Focus on interview preparation, company research, and follow-up messages.`;
  } else if (highPriorityJobs.length > 0) {
    focusInsight.textContent =
      `You have ${highPriorityJobs.length} high-priority application(s). Focus on tailoring your resume, tracking deadlines, and following up professionally.`;
  } else {
    focusInsight.textContent =
      "Your dashboard is active. Keep adding applications and prioritize the jobs that best match your pay, schedule, and career goals.";
  }

  if (followUpsDue.length > 0) {
    followUpInsight.textContent =
      `${followUpsDue.length} follow-up(s) are due today or overdue. Review those applications and send a short professional follow-up message.`;
  } else {
    followUpInsight.textContent =
      "No follow-ups are due today. Keep checking your applications and set follow-up dates for important jobs.";
  }

  const rejectedCount = applications.filter((application) => {
    return application.status === "Rejected";
  }).length;

  if (rejectedCount >= 3) {
    strategyInsight.textContent =
      "You have several rejected applications. Consider adjusting your resume keywords, applying to better-matched roles, and tracking which job descriptions fit your experience best.";
  } else if (applications.length >= 5) {
    strategyInsight.textContent =
      "You are building job search momentum. Keep applying consistently, but make sure your highest-priority jobs get the most tailored resume and cover letter attention.";
  } else {
    strategyInsight.textContent =
      "Start with a few strong applications. Quality matters more than applying everywhere without a plan.";
  }
}

function getFilteredApplications() {
  const searchTerm = searchInput.value.toLowerCase().trim();
  const selectedStatus = statusFilter.value;
  const selectedPriority = priorityFilter.value;
  const selectedSort = sortSelect.value;

  let filteredApplications = applications.filter((application) => {
    const searchableText = `
      ${application.companyName}
      ${application.jobTitle}
      ${application.industry}
      ${application.jobLocation}
      ${application.workType}
      ${application.source}
      ${application.status}
      ${application.priority}
      ${application.notes}
    `.toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm);
    const matchesStatus = selectedStatus === "All" || application.status === selectedStatus;
    const matchesPriority = selectedPriority === "All" || application.priority === selectedPriority;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  filteredApplications.sort((a, b) => {
    if (selectedSort === "newest") {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }

    if (selectedSort === "oldest") {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }

    if (selectedSort === "followUp") {
      if (!a.followUpDate) return 1;
      if (!b.followUpDate) return -1;
      return new Date(a.followUpDate) - new Date(b.followUpDate);
    }

    if (selectedSort === "priority") {
      return getPriorityScore(b.priority) - getPriorityScore(a.priority);
    }

    if (selectedSort === "payHigh") {
      return getEstimatedPay(b) - getEstimatedPay(a);
    }

    return 0;
  });

  return filteredApplications;
}

function renderApplications() {
  const filteredApplications = getFilteredApplications();

  jobList.innerHTML = "";

  if (applications.length === 0) {
    emptyState.classList.remove("hidden");
    emptyState.innerHTML = `
      <div class="empty-icon">📋</div>
      <h3>No applications saved yet.</h3>
      <p>Add your first job application to start building your job search dashboard.</p>
    `;
    return;
  }

  if (filteredApplications.length === 0) {
    emptyState.classList.remove("hidden");
    emptyState.innerHTML = `
      <div class="empty-icon">🔎</div>
      <h3>No matching applications found.</h3>
      <p>Try changing your search, status filter, priority filter, or sort option.</p>
    `;
    return;
  }

  emptyState.classList.add("hidden");

  filteredApplications.forEach((application) => {
    const card = document.createElement("article");
    card.className = "job-card";

    const safeCompanyName = escapeHTML(application.companyName);
    const safeJobTitle = escapeHTML(application.jobTitle);
    const safeIndustry = escapeHTML(application.industry || "Not listed");
    const safeLocation = escapeHTML(application.jobLocation || "Not listed");
    const safeWorkType = escapeHTML(application.workType || "Not listed");
    const safeSource = escapeHTML(application.source || "Not listed");
    const safeNotes = escapeHTML(application.notes || "No notes added.");
    const safeJobLink = escapeHTML(application.jobLink || "");

    const followUpText = isFollowUpDue(application)
      ? `${formatDate(application.followUpDate)} - Due`
      : formatDate(application.followUpDate);

    card.innerHTML = `
      <div class="job-card-header">
        <div class="job-title-block">
          <h3>${safeJobTitle}</h3>
          <p>${safeCompanyName}</p>
        </div>

        <div class="badge-row">
          <span class="badge ${getStatusClass(application.status)}">${application.status}</span>
          <span class="badge ${getPriorityClass(application.priority)}">${application.priority} Priority</span>
        </div>
      </div>

      <div class="job-details-grid">
        <div class="detail-box">
          <span class="detail-label">Industry</span>
          <span class="detail-value">${safeIndustry}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Location</span>
          <span class="detail-value">${safeLocation}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Work Type</span>
          <span class="detail-value">${safeWorkType}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Source</span>
          <span class="detail-value">${safeSource}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Pay Range</span>
          <span class="detail-value">${getPayDisplay(application)}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Date Applied</span>
          <span class="detail-value">${formatDate(application.dateApplied)}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Follow-Up</span>
          <span class="detail-value">${followUpText}</span>
        </div>

        <div class="detail-box">
          <span class="detail-label">Added</span>
          <span class="detail-value">${formatDate(application.createdAt.split("T")[0])}</span>
        </div>
      </div>

      <p class="job-notes">${safeNotes}</p>

      <div class="job-actions">
        ${
          safeJobLink
            ? `<a class="job-link" href="${safeJobLink}" target="_blank" rel="noopener noreferrer">Open Job Posting</a>`
            : `<span class="detail-value">No job link added</span>`
        }

        <button class="delete-button" type="button" data-id="${application.id}">
          Delete
        </button>
      </div>
    `;

    jobList.appendChild(card);
  });
}

function renderApp() {
  updateDashboardStats();
  updateInsights();
  renderApplications();
}

function resetForm() {
  jobForm.reset();

  document.getElementById("status").value = "Applied";
  document.getElementById("priority").value = "Medium";
}

function handleFormSubmit(event) {
  event.preventDefault();

  const newApplication = {
    id: crypto.randomUUID(),
    companyName: document.getElementById("companyName").value.trim(),
    jobTitle: document.getElementById("jobTitle").value.trim(),
    industry: document.getElementById("industry").value.trim(),
    jobLocation: document.getElementById("jobLocation").value.trim(),
    workType: document.getElementById("workType").value,
    source: document.getElementById("source").value,
    salaryMin: document.getElementById("salaryMin").value,
    salaryMax: document.getElementById("salaryMax").value,
    dateApplied: document.getElementById("dateApplied").value,
    followUpDate: document.getElementById("followUpDate").value,
    status: document.getElementById("status").value,
    priority: document.getElementById("priority").value,
    jobLink: document.getElementById("jobLink").value.trim(),
    notes: document.getElementById("notes").value.trim(),
    createdAt: new Date().toISOString()
  };

  if (!newApplication.companyName || !newApplication.jobTitle) {
    alert("Please enter at least the company name and job title.");
    return;
  }

  applications.unshift(newApplication);
  saveApplications();
  resetForm();
  renderApp();

  document.getElementById("applications").scrollIntoView({
    behavior: "smooth"
  });
}

function handleDeleteApplication(event) {
  if (!event.target.classList.contains("delete-button")) {
    return;
  }

  const applicationId = event.target.dataset.id;

  const confirmDelete = confirm("Delete this application?");

  if (!confirmDelete) {
    return;
  }

  applications = applications.filter((application) => {
    return application.id !== applicationId;
  });

  saveApplications();
  renderApp();
}

function handleClearAll() {
  if (applications.length === 0) {
    alert("There are no applications to clear.");
    return;
  }

  const confirmClear = confirm(
    "Are you sure you want to delete all saved applications? This cannot be undone."
  );

  if (!confirmClear) {
    return;
  }

  applications = [];
  saveApplications();
  renderApp();
}

function convertApplicationsToCSV() {
  const headers = [
    "Company",
    "Job Title",
    "Industry",
    "Location",
    "Work Type",
    "Source",
    "Minimum Pay",
    "Maximum Pay",
    "Date Applied",
    "Follow-Up Date",
    "Status",
    "Priority",
    "Job Link",
    "Notes"
  ];

  const rows = applications.map((application) => {
    return [
      application.companyName,
      application.jobTitle,
      application.industry,
      application.jobLocation,
      application.workType,
      application.source,
      application.salaryMin,
      application.salaryMax,
      application.dateApplied,
      application.followUpDate,
      application.status,
      application.priority,
      application.jobLink,
      application.notes
    ];
  });

  const csvContent = [headers, ...rows]
    .map((row) => {
      return row
        .map((value) => {
          const stringValue = String(value || "");
          return `"${stringValue.replaceAll('"', '""')}"`;
        })
        .join(",");
    })
    .join("\n");

  return csvContent;
}

function handleExportCSV() {
  if (applications.length === 0) {
    alert("Add at least one application before exporting a CSV file.");
    return;
  }

  const csvContent = convertApplicationsToCSV();

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);

  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = "applytrack-ai-applications.csv";
  downloadLink.click();

  URL.revokeObjectURL(url);
}

function setDefaultDateApplied() {
  const dateAppliedInput = document.getElementById("dateApplied");

  if (!dateAppliedInput.value) {
    dateAppliedInput.value = getTodayDateString();
  }
}

jobForm.addEventListener("submit", handleFormSubmit);
jobList.addEventListener("click", handleDeleteApplication);

searchInput.addEventListener("input", renderApplications);
statusFilter.addEventListener("change", renderApplications);
priorityFilter.addEventListener("change", renderApplications);
sortSelect.addEventListener("change", renderApplications);

clearAllButton.addEventListener("click", handleClearAll);
exportCsvButton.addEventListener("click", handleExportCSV);

scrollToFormButton.addEventListener("click", function () {
  document.getElementById("add-application").scrollIntoView({
    behavior: "smooth"
  });
});

setDefaultDateApplied();
renderApp();