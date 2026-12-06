(function () {
  "use strict";
 
  const STORAGE_KEY = "ittechgenie.leaveRequests";
  const TOTAL_LEAVE_BALANCE = 24;
 
  let leaveRequests = [];
  let isManagerView = false;
 
  const elements = {};
 
  document.addEventListener("DOMContentLoaded", initializeApp);
 
  function initializeApp() {
    // Get HTML elements
    const elementIds = [
      "leave-form",
      "leave-list",
      "status-filter",
      "feedback",
      "empty-state",
      "request-panel",
      "manager-toggle",
      "mode-indicator",
      "page-title",
      "page-intro",
      "count-total",
      "count-pending",
      "count-approved",
      "count-rejected",
      "available-leaves",
      "used-leaves",
      "leave-balance-panel",
      "export-leaves",
      "start-date",
      "end-date"
    ];
 
    elementIds.forEach(function (id) {
      elements[id] = document.getElementById(id);
    });
 
    // Load saved requests
    leaveRequests = loadLeaveRequests();
 
    // Set minimum leave date to today
    const today = getTodayDate();
 
    if (elements["start-date"]) {
      elements["start-date"].min = today;
    }
 
    if (elements["end-date"]) {
      elements["end-date"].min = today;
    }
 
    // Event listeners
    elements["leave-form"].addEventListener("submit", handleFormSubmit);
 
    elements["status-filter"].addEventListener("change", renderRequests);
 
    elements["manager-toggle"].addEventListener("click", toggleManagerView);
 
    elements["export-leaves"].addEventListener("click", handleExport);
 
    elements["start-date"].addEventListener("change", function () {
      elements["end-date"].min = elements["start-date"].value || today;
 
      if (
        elements["end-date"].value &&
        elements["end-date"].value < elements["start-date"].value
      ) {
        elements["end-date"].value = "";
      }
    });
 
    // Show manager switch button
    elements["manager-toggle"].hidden = false;
 
    renderApp();
  }
 
  // Get today's date in YYYY-MM-DD format
  function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
 
    return `${year}-${month}-${day}`;
  }
 
  // Load requests from localStorage
  function loadLeaveRequests() {
    try {
      const savedRequests = localStorage.getItem(STORAGE_KEY);
 
      if (!savedRequests) {
        return [];
      }
 
      const parsedRequests = JSON.parse(savedRequests);
 
      return Array.isArray(parsedRequests) ? parsedRequests : [];
    } catch (error) {
      console.error("Unable to load leave requests:", error);
      return [];
    }
  }
 
  // Save requests to localStorage
  function saveLeaveRequests() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(leaveRequests)
      );
    } catch (error) {
      console.error("Unable to save leave requests:", error);
      showFeedback("Unable to save your request. Please try again.", "error");
    }
  }
 
  // Handle new leave request
  function handleFormSubmit(event) {
    event.preventDefault();
 
    const formData = new FormData(elements["leave-form"]);
 
    const request = {
      id: generateRequestId(),
      employeeName: formData.get("employeeName").trim(),
      employeeId: formData.get("employeeId").trim(),
      department: formData.get("department"),
      leaveType: formData.get("leaveType"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      reason: formData.get("reason").trim(),
      status: "Pending",
      submittedAt: new Date().toISOString()
    };
 
    const validationMessage = validateRequest(request);
 
    if (validationMessage) {
      showFeedback(validationMessage, "error");
      return;
    }
 
    leaveRequests.unshift(request);
 
    saveLeaveRequests();
 
    elements["leave-form"].reset();
 
    elements["end-date"].min = getTodayDate();
 
    renderApp();
 
    showFeedback("Your leave request was submitted successfully.", "success");
  }
 
  // Validate leave request
  function validateRequest(request) {
    if (
      !request.employeeName ||
      !request.employeeId ||
      !request.department ||
      !request.leaveType ||
      !request.startDate ||
      !request.endDate ||
      !request.reason
    ) {
      return "Please complete all required fields.";
    }
 
    if (request.startDate < getTodayDate()) {
      return "Start date cannot be in the past.";
    }
 
    if (request.endDate < request.startDate) {
      return "End date cannot be earlier than the start date.";
    }
 
    return "";
  }
 
  // Generate unique request ID
  function generateRequestId() {
    return "LV-" + Date.now().toString().slice(-8);
  }
 
  // Switch between employee and manager views
  function toggleManagerView() {
    isManagerView = !isManagerView;
 
    renderApp();
 
    showFeedback(
      isManagerView
        ? "Manager view enabled."
        : "Employee view enabled.",
      "success"
    );
  }
 
  // Update the interface according to the selected view
  function updateView() {
    elements["mode-indicator"].textContent = isManagerView
      ? "Manager view"
      : "Employee view";
 
    elements["manager-toggle"].textContent = isManagerView
      ? "Switch to employee view"
      : "Switch to manager view";
 
    elements["page-title"].textContent = isManagerView
      ? "Leave requests"
      : "Leave management";
 
    elements["page-intro"].textContent = isManagerView
      ? "Review employee leave requests and update their status."
      : "Plan time away and keep track of your requests.";
 
    elements["request-panel"].hidden = isManagerView;
 
    elements["leave-balance-panel"].hidden = isManagerView;
  }
 
  // Render the complete application
  function renderApp() {
    updateView();
    updateSummary();
    updateLeaveBalance();
    renderRequests();
  }
 
  // Update summary cards
  function updateSummary() {
    const total = leaveRequests.length;
 
    const pending = leaveRequests.filter(function (request) {
      return request.status === "Pending";
    }).length;
 
    const approved = leaveRequests.filter(function (request) {
      return request.status === "Approved";
    }).length;
 
    const rejected = leaveRequests.filter(function (request) {
      return request.status === "Rejected";
    }).length;
 
    elements["count-total"].textContent = total;
    elements["count-pending"].textContent = pending;
    elements["count-approved"].textContent = approved;
    elements["count-rejected"].textContent = rejected;
  }
 
  // Calculate approved leave days
  function getLeaveDays(request) {
    const start = new Date(request.startDate + "T00:00:00");
    const end = new Date(request.endDate + "T00:00:00");
 
    const difference = end.getTime() - start.getTime();
 
    return Math.floor(difference / (1000 * 60 * 60 * 24)) + 1;
  }
 
  // Update available leave balance
  function updateLeaveBalance() {
    const usedLeaves = leaveRequests
      .filter(function (request) {
        return request.status === "Approved";
      })
      .reduce(function (total, request) {
        return total + getLeaveDays(request);
      }, 0);
 
    const availableLeaves = Math.max(
      0,
      TOTAL_LEAVE_BALANCE - usedLeaves
    );
 
    elements["used-leaves"].textContent = usedLeaves;
    elements["available-leaves"].textContent = availableLeaves;
  }
 
  // Display leave requests
  function renderRequests() {
    const filterStatus = elements["status-filter"].value;
 
    const visibleRequests = leaveRequests.filter(function (request) {
      return (
        filterStatus === "All" ||
        request.status === filterStatus
      );
    });
 
    elements["leave-list"].innerHTML = "";
 
    elements["empty-state"].hidden = visibleRequests.length > 0;
 
    visibleRequests.forEach(function (request) {
      const row = document.createElement("tr");
 
      const statusClass = request.status.toLowerCase();
 
      const actions = isManagerView && request.status === "Pending"
        ? `
<td class="action-cell">
<button
              type="button"
              class="action-button"
              data-request-id="${escapeHTML(request.id)}"
              data-status="Approved"
>
              Approve
</button>
<button
              type="button"
              class="action-button reject"
              data-request-id="${escapeHTML(request.id)}"
              data-status="Rejected"
>
              Reject
</button>
</td>
        `
        : "<td></td>";
 
      row.innerHTML = `
<td>
<span class="request-id">${escapeHTML(request.id)}</span>
<span class="employee-meta">${escapeHTML(request.employeeName)}</span>
<span class="employee-meta">${escapeHTML(request.employeeId)}</span>
</td>
 
        <td>
<span class="leave-name">${escapeHTML(request.leaveType)}</span>
<span class="employee-meta">${escapeHTML(request.department)}</span>
</td>
 
        <td>
          ${formatDate(request.startDate)}
<span class="date-meta">to ${formatDate(request.endDate)}</span>
<span class="date-meta">${getLeaveDays(request)} day(s)</span>
</td>
 
        <td>
<span class="status-pill status-${statusClass}">
            ${escapeHTML(request.status)}
</span>
</td>
 
        ${actions}
      `;
 
      elements["leave-list"].appendChild(row);
    });
 
    // Add manager approval and rejection actions
    if (isManagerView) {
      elements["leave-list"].querySelectorAll("[data-request-id]").forEach(
        function (button) {
          button.addEventListener("click", handleStatusUpdate);
        }
      );
    }
  }
 
  // Update request status
  function handleStatusUpdate(event) {
    const requestId = event.currentTarget.dataset.requestId;
    const newStatus = event.currentTarget.dataset.status;
 
    const request = leaveRequests.find(function (item) {
      return item.id === requestId;
    });
 
    if (!request || request.status !== "Pending") {
      return;
    }
 
    request.status = newStatus;
 
    saveLeaveRequests();
    renderApp();
 
    showFeedback(
      `Leave request ${newStatus.toLowerCase()} successfully.`,
      "success"
    );
  }
 
  // Format date
  function formatDate(dateString) {
    if (!dateString) return "";
 
    const date = new Date(dateString + "T00:00:00");
 
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }
 
  // Prevent HTML injection
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
      const characters = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      };
 
      return characters[character];
    });
  }
 
  // Display feedback message
  function showFeedback(message, type) {
    elements["feedback"].textContent = message;
 
    elements["feedback"].classList.toggle(
      "success",
      type === "success"
    );
 
    elements["feedback"].hidden = false;
 
    // Hide feedback after 4 seconds
    window.clearTimeout(showFeedback.timeout);
 
    showFeedback.timeout = window.setTimeout(function () {
      elements["feedback"].hidden = true;
    }, 4000);
  }
 
  // Filter and export visible leave requests
  function exportVisibleLeaveRequests(requests, filterStatus) {
    const visible = requests.filter(function (request) {
      return filterStatus === "All" || request.status === filterStatus;
    });
 
    const headers = [
      "Request ID",
      "Employee Name",
      "Employee ID",
      "Leave Type",
      "Start Date",
      "End Date",
      "Status"
    ];
 
    const rows = visible.map(function (request) {
      return [
        request.id,
        request.employeeName,
        request.employeeId,
        request.leaveType,
        request.startDate,
        request.endDate,
        request.status
      ];
    });
 
    return [headers, ...rows]
      .map(function (row) {
        return row.map(function (value) {
          // Escape commas, quotes and line breaks for CSV
          return '"' + String(value ?? "").replace(/"/g, '""') + '"';
        }).join(",");
      })
      .join("\r\n");
  }
 
  // Export filtered requests as CSV
  function handleExport() {
    const filterStatus = elements["status-filter"].value;
 
    const csvContent = exportVisibleLeaveRequests(
      leaveRequests,
      filterStatus
    );
 
    if (!csvContent) {
      showFeedback("No leave history available to export.", "error");
      return;
    }
 
    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );
 
    const url = URL.createObjectURL(blob);
 
    const downloadLink = document.createElement("a");
 
    downloadLink.href = url;
    downloadLink.download = "leave-history.csv";
 
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
 
    URL.revokeObjectURL(url);
 
    showFeedback("Leave history exported successfully.", "success");
  }
 
})();