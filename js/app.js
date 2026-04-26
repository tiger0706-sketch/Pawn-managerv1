let liveRates = { gold: 14950, silver: 239, lastUpdated: 0 };

async function loadLiveRates() {
  try {
    const res = await fetch("/api/metal-rates");
    const data = await res.json();
    if (data.success && data.rates) {
      liveRates = data.rates;
    }
    const uiIndicator = document.getElementById("liveRatesDisplay");
    if (uiIndicator) {
      uiIndicator.innerHTML = `🌟 Live Rates &mdash; Gold: <span class="text-warning fw-bold">₹${liveRates.gold}/g</span> | Silver: <span class="text-secondary fw-bold">₹${liveRates.silver}/g</span>`;
    }
    // Re-calculate based on new rates immediately
    calculateLoanEstimate();
  } catch (err) {
    console.error("Failed to fetch live rates", err);
  }
}

// Ensure rates load right away
loadLiveRates();

function calculateLoanEstimate() {
  const metalType = document.getElementById("metal_type")
    ? document.getElementById("metal_type").value
    : "Gold";
  const pricePerGram =
    metalType === "Silver" ? liveRates.silver : liveRates.gold;

  const weight = document.getElementById("weight").value || 0;
  const purity = document.getElementById("purity").value || 0;

  // Estimated Loan = (weight × price_per_gram × purity_percentage) × 0.7
  const estimate = weight * pricePerGram * (purity / 100) * 0.7;

  document.getElementById("loan_amount").value = Math.round(estimate);
  updateInterest();
}

function updateInterest() {
  const loan = document.getElementById("loan_amount").value || 0;
  const rate = document.getElementById("interest_rate").value || 0;
  const pawnDateStr = document.getElementById("pawn_date").value;
  const dueDateStr = document.getElementById("due_date").value;

  if (pawnDateStr && dueDateStr) {
    const d1 = new Date(pawnDateStr);
    const d2 = new Date(dueDateStr);
    let months =
      (d2.getFullYear() - d1.getFullYear()) * 12 +
      (d2.getMonth() - d1.getMonth());
    if (months <= 0) months = 1;

    const interest = (loan * rate * months) / 100;
    const total = parseFloat(loan) + parseFloat(interest);

    document.getElementById("display_interest").innerText =
      "₹" + interest.toFixed(2);
    document.getElementById("display_total").innerText = "₹" + total.toFixed(2);
  }
}

function ownerLogin() {
  const user = document.getElementById("username").value;
  const pass = document.getElementById("password").value;

  fetch("/login-owner", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: user, password: pass }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        localStorage.setItem("ownerLoggedIn", "true");
        window.location.href = "owner-dashboard.html";
      } else {
        alert("Invalid Login");
      }
    });
}

function customerLogin() {
  const phone = document.getElementById("phone").value;
  const password = document.getElementById("password").value;
  if (!phone || !password) return alert("Enter phone number and password");

  fetch("/login-customer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, password }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        localStorage.setItem("customerPhone", phone);
        window.location.href = "customer-dashboard.html";
      } else {
        alert(data.message || "Invalid phone number or password");
      }
    });
}

function logoutCustomer() {
  localStorage.removeItem("customerPhone");
  window.location.href = "customer-login.html";
}

let changePasswordModalInstance;
function showChangePasswordModal() {
  changePasswordModalInstance = new bootstrap.Modal(document.getElementById('changePasswordModal'));
  changePasswordModalInstance.show();
}

function changeCustomerPassword() {
  const phone = localStorage.getItem("customerPhone");
  const currentPassword = document.getElementById("currentPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  
  if (!currentPassword || !newPassword) return alert("Please fill all fields");

  fetch("/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, currentPassword, newPassword }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        alert("Password updated successfully");
        changePasswordModalInstance.hide();
        document.getElementById("currentPassword").value = "";
        document.getElementById("newPassword").value = "";
      } else {
        alert(data.message || "Error updating password");
      }
    });
}

let resetPasswordModalInstance;
function showResetPasswordModal() {
  resetPasswordModalInstance = new bootstrap.Modal(document.getElementById('resetPasswordModal'));
  resetPasswordModalInstance.show();
}

function resetCustomerPassword() {
  const phone = document.getElementById("resetPhone").value;
  const newPassword = document.getElementById("resetNewPassword").value;
  
  if (!phone || !newPassword) return alert("Please fill all fields");

  fetch("/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, newPassword }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        alert("Password reset successfully. You can now login.");
        resetPasswordModalInstance.hide();
        document.getElementById("resetPhone").value = "";
        document.getElementById("resetNewPassword").value = "";
      } else {
        alert(data.message || "Error resetting password");
      }
    });
}

function logout() {
  localStorage.clear();
  window.location.href = "owner-login.html";
}

let allPawnData = [];

function loadDashboardData() {
  fetch("/pawn-items")
    .then((res) => res.json())
    .then((data) => {
      allPawnData = data;
      window.currentPawnData = data;

      // Calculate Stats
      let totalDisbursed = 0;
      let activeCount = 0;
      let pendingCount = 0;

      data.forEach(item => {
        if (item.status !== "Paid") {
          totalDisbursed += parseFloat(item.loan_amount) || 0;
          activeCount++;
          if (item.status === "Pending") pendingCount++;
        }
      });

      // Update Top Stats
      const uiTotal = document.getElementById("statTotalLoan");
      const uiActive = document.getElementById("statActiveCount");
      const uiPending = document.getElementById("statPendingCount");
      
      if (uiTotal) uiTotal.innerText = "₹" + totalDisbursed.toLocaleString();
      if (uiActive) uiActive.innerText = activeCount;
      if (uiPending) uiPending.innerText = pendingCount;

      renderTable(data);

      // Setup Search Listener
      const searchInput = document.getElementById("searchInput");
      if (searchInput) {
        // Remove old listener to avoid duplicates if called multiple times
        const newSearchInput = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newSearchInput, searchInput);
        
        newSearchInput.addEventListener("input", function(e) {
          const query = e.target.value.toLowerCase();
          const filtered = allPawnData.filter(item => 
             (item.customer_name && item.customer_name.toLowerCase().includes(query)) ||
             (item.item_name && item.item_name.toLowerCase().includes(query)) ||
             (item.customer_phone && item.customer_phone.includes(query))
          );
          renderTable(filtered);
        });
      }
    });
}

function filterTableByStatus(status) {
  if (!allPawnData) return;
  if (status === 'All') {
    renderTable(allPawnData);
  } else if (status === 'Active') {
    renderTable(allPawnData.filter(i => i.status !== 'Paid'));
  } else {
    renderTable(allPawnData.filter(i => i.status === status));
  }
}

function renderTable(dataToRender) {
  const table = document.getElementById("pawnTableBody");
  if (!table) return;

  table.innerHTML = "";
  if (dataToRender.length === 0) {
     table.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No transactions found matching your criteria.</td></tr>`;
     return;
  }

  dataToRender.forEach((item) => {
    // Interest and Return Calculation
    const d1 = new Date(item.pawn_date || Date.now());
    const today = new Date();
    let months = (today.getFullYear() - d1.getFullYear()) * 12 + (today.getMonth() - d1.getMonth());
    if (months <= 0) months = 0;
    const effectiveMonths = months === 0 ? 1 : months;
    const interest = (item.loan_amount * item.interest_rate * effectiveMonths) / 100;
    const totalPayable = (item.loan_amount + interest).toFixed(2);

    table.innerHTML += `
            <tr class="animate-fade-in-up">
                <td>#${item.id}</td>
                <td class="fw-bold">${item.customer_name}</td>
                <td>${item.item_name}</td>
                <td class="gold-text fw-bold">₹${item.loan_amount}</td>
                <td class="text-warning fw-bold">₹${totalPayable}</td>
                <td>${item.due_date}</td>
                <td><span class="status-badge status-${item.status.toLowerCase()}">${item.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-warning" onclick="showPawnDetails(${item.id})">View</button>
                    <button class="btn btn-sm btn-outline-info" onclick="viewTicket(${item.id})">Ticket</button>
                    <button class="btn btn-sm btn-outline-success" onclick="updateStatus(${item.id}, 'Paid')">Mark Paid</button>
                </td>
            </tr>
        `;
  });
}

function showPawnDetails(id) {
  const item = window.currentPawnData.find((i) => i.id == id);
  if (!item) return;

  localStorage.setItem("currentTicketId", id);

  // Calculate elapsed months for interest-wise breakdown
  const d1 = new Date(item.pawn_date);
  const today = new Date();
  let months =
    (today.getFullYear() - d1.getFullYear()) * 12 +
    (today.getMonth() - d1.getMonth());
  if (months <= 0) months = 0; // If less than a month but we usually charge 1 month min for business,
  // but for demo we can show exact. Let's stick to 1 month min for prototype interest logic.
  const effectiveMonths = months === 0 ? 1 : months;

  const interest =
    (item.loan_amount * item.interest_rate * effectiveMonths) / 100;
  const totalPayable = item.loan_amount + interest;

  const modalBody = document.getElementById("detailModalBody");
  modalBody.innerHTML = `
        <div class="row">
            <div class="col-md-5">
                ${item.photo_url ? `<img src="${item.photo_url}" class="img-fluid rounded border border-warning">` : '<div class="text-center p-5 bg-secondary rounded">No Photo</div>'}
                <div class="mt-3 p-3 bg-secondary rounded-3 text-center">
                   <h2 class="gold-text mb-0">Total Due</h2>
                   <h1 class="fw-bold">₹${totalPayable.toFixed(2)}</h1>
                </div>
            </div>
            <div class="col-md-7">
                <h4 class="gold-text">${item.item_name} <span class="badge status-${item.status.toLowerCase()} fs-6">${item.status}</span></h4>
                <p class="text-muted">${item.description || "No description provided."}</p>
                <hr>
                <div class="row mb-2">
                    <div class="col-6"><strong>Customer:</strong></div>
                    <div class="col-6">${item.customer_name} (${item.customer_phone})</div>
                </div>
                <div class="row mb-2">
                    <div class="col-6"><strong>Metal Type:</strong></div>
                    <div class="col-6">${item.metal_type || "Gold"}</div>
                </div>
                <div class="row mb-2">
                    <div class="col-6"><strong>Weight / Purity:</strong></div>
                    <div class="col-6">${item.weight}g / ${item.purity}%</div>
                </div>
                <div class="row mb-2">
                   <div class="col-6"><strong>Loan Date:</strong></div>
                   <div class="col-6">${item.pawn_date}</div>
                </div>
                 <div class="row mb-2">
                   <div class="col-6"><strong>Due Date:</strong></div>
                   <div class="col-6">${item.due_date}</div>
                </div>
                <hr>
                <h5 class="gold-text">Interest-wise Breakdown (as of Today)</h5>
                <div class="row mb-2">
                    <div class="col-6">Principal Amount:</div>
                    <div class="col-6">₹${item.loan_amount}</div>
                </div>
                <div class="row mb-2">
                    <div class="col-6">Monthly Rate:</div>
                    <div class="col-6">${item.interest_rate}%</div>
                </div>
                 <div class="row mb-2">
                    <div class="col-6">Period:</div>
                    <div class="col-6">${effectiveMonths} Month(s)</div>
                </div>
                <div class="row mb-2 text-warning fw-bold">
                    <div class="col-6">Interest Accrued:</div>
                    <div class="col-6">₹${interest.toFixed(2)}</div>
                </div>
            </div>
        </div>
    `;

  const detailModal = new bootstrap.Modal(
    document.getElementById("detailModal"),
  );
  detailModal.show();
}

function printTicketFromDetails() {
  viewTicket(localStorage.getItem("currentTicketId"));
}

function loadCustomerData() {
  const phone = localStorage.getItem("customerPhone");
  if (!phone) return (window.location.href = "customer-login.html");

  fetch(`/customer-items/${phone}`)
    .then((res) => res.json())
    .then((data) => {
      const badge = document.getElementById("itemCountBadge");
      if (badge) badge.innerText = `${data.length} Items`;

      if (data.length === 0) {
        document.getElementById("customerItems").innerHTML =
          '<div class="premium-card text-center text-muted py-5"><div class="fs-1 mb-3">📭</div><h5>No active pawn items found</h5><p>Visit our store to pawn your first item.</p></div>';
        return;
      }

      document.getElementById("customerName").innerText = data[0].customer_name;
      const container = document.getElementById("customerItems");
      container.innerHTML = `<div class="row">`;
      let htmlContent = "";
      data.forEach((item) => {
        const estRepayment = (item.loan_amount + (item.loan_amount * item.interest_rate * 1) / 100).toFixed(2);
        
        htmlContent += `
          <div class="col-md-6 mb-4">
              <div class="customer-item-card h-100 d-flex flex-column">
                  <div class="d-flex justify-content-between align-items-start mb-3">
                      <div>
                          <h4 class="gold-text fw-bold mb-1">${item.item_name}</h4>
                          <small class="text-muted">Due: ${item.due_date}</small>
                      </div>
                      <span class="status-badge status-${item.status.toLowerCase()} border shadow-sm">${item.status}</span>
                  </div>
                  
                  ${item.photo_url ? `<div class="text-center bg-light rounded mb-3 overflow-hidden" style="height: 180px;"><img src="${item.photo_url}" class="img-fluid h-100 object-fit-contain" alt="Pawn Item"></div>` : ""}
                  
                  <div class="mt-auto bg-light rounded p-3 border">
                      <div class="d-flex justify-content-between mb-2">
                          <span class="text-muted">Principal Loan:</span>
                          <span class="fw-bold">₹${item.loan_amount}</span>
                      </div>
                      <div class="d-flex justify-content-between">
                          <span class="text-muted">Est. Repayment:</span>
                          <span class="text-danger fw-bold fs-5">₹${estRepayment}</span>
                      </div>
                  </div>
              </div>
          </div>
        `;
      });
      container.innerHTML = `<div class="row">${htmlContent}</div>`;
    });
}

function updateStatus(id, status) {
  fetch("/update-pawn-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, status }),
  }).then(() => loadDashboardData());
}

function viewTicket(id) {
  // For demo purposes, we will just alert the ID or open a hidden printable section
  localStorage.setItem("currentTicketId", id);
  window.open("pawn-ticket-view.html", "_blank");
}
