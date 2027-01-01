
"use strict";

/* =========================================
   MUSTARA CRM - APPLICATION CORE
   ========================================= */

const DB_KEY = "mustara_crm_database_v1";
const SESSION_KEY = "mustara_crm_session";

const $ = selector => document.querySelector(selector);

const today = () => new Date().toISOString().slice(0, 10);

const money = amount =>
  new Intl.NumberFormat("en-TZ", {
    style: "currency",
    currency: db.settings.currency || "TZS",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);

let db = loadDatabase();


/* =========================================
   DATABASE
   ========================================= */

function emptyDatabase() {
  return {
    customers: [],
    products: [],
    suppliers: [],
    sales: [],
    payments: [],
    expenses: [],
    stockMovements: [],
    campaigns: [],
    settings: {
      businessName: "MUSTARA",
      phone: "",
      email: "",
      location: "",
      currency: "TZS"
    }
  };
}

function loadDatabase() {
  try {
    const stored = localStorage.getItem(DB_KEY);

    if (!stored) return emptyDatabase();

    const parsed = JSON.parse(stored);
    const fresh = emptyDatabase();

    Object.keys(fresh).forEach(key => {
      if (key === "settings") {
        fresh.settings = {
          ...fresh.settings,
          ...(parsed.settings || {})
        };
      } else if (Array.isArray(parsed[key])) {
        fresh[key] = parsed[key];
      }
    });

    return fresh;
  } catch (error) {
    console.error("Database loading error:", error);
    return emptyDatabase();
  }
}

function saveDatabase() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    renderAll();
    return true;
  } catch (error) {
    console.error("Database saving error:", error);
    alert("Data could not be saved. Check your phone storage.");
    return false;
  }
}

function makeId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(message) {
  alert(message);
}

function getValue(form, name) {
  const element = form.elements.namedItem(name);
  return element ? element.value.trim() : "";
}

function setFormValues(form, data) {
  Object.entries(data).forEach(([key, value]) => {
    const element = form.elements.namedItem(key);
    if (element) element.value = value ?? "";
  });
}

function resetForm(form) {
  form.reset();
  const hidden = form.querySelector('input[type="hidden"]');
  if (hidden) hidden.value = "";
}


/* =========================================
   CALCULATIONS
   ========================================= */

function currentStock(product) {
  let stock = Number(product.openingStock) || 0;

  db.stockMovements
    .filter(item => item.productId === product.id)
    .forEach(item => {
      const quantity = Number(item.quantity) || 0;

      if (item.type === "in") stock += quantity;
      if (item.type === "out") stock -= quantity;
      if (item.type === "adjustment") stock = quantity;
    });

  return stock;
}

function totalSales() {
  return db.sales.reduce(
    (sum, sale) => sum + Number(sale.total || 0), 0
  );
}

function totalPayments() {
  return db.sales.reduce(
    (sum, sale) => sum + Number(sale.amountPaid || 0), 0
  ) +
  db.payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0), 0
  );
}

function totalExpenses() {
  return db.expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  );
}

function totalDebts() {
  const salesBalance = db.sales.reduce(
    (sum, sale) => sum +
      Math.max(0, Number(sale.total || 0) -
      Number(sale.amountPaid || 0)), 0
  );

  const extraPayments = db.payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0), 0
  );

  return Math.max(0, salesBalance - extraPayments);
}

function estimatedProfit() {
  const revenue = totalSales();

  const cost = db.sales.reduce((sum, sale) => {
    const product = db.products.find(p => p.id === sale.productId);
    const unitCost = Number(
      sale.unitCost ?? product?.buyPrice ?? 0
    );

    return sum + unitCost * Number(sale.quantity || 0);
  }, 0);

  return revenue - cost - totalExpenses();
}


/* =========================================
   LOGIN AND LOGOUT
   ========================================= */

$("#login-form").addEventListener("submit", event => {
  event.preventDefault();

  const email = $("#login-email").value.trim();
  const password = $("#login-password").value;

  if (!email || !password) {
    $("#login-error").textContent = "Enter your email and password.";
    return;
  }

  // DEMO LOGIN ONLY - NOT SECURE AUTHENTICATION
  sessionStorage.setItem(SESSION_KEY, "demo");

  $("#login-error").textContent = "";
  showApplication();
});

function showApplication() {
  $("#login-screen").hidden = true;
  $("#main-app").hidden = false;

  renderAll();
  showPage("dashboard");
}

$("#logout-btn").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  $("#main-app").hidden = true;
  $("#login-screen").hidden = false;
  $("#login-form").reset();
});


/* =========================================
   NAVIGATION
   ========================================= */

function showPage(pageId) {
  document.querySelectorAll(".page-section").forEach(section => {
    section.classList.toggle("active", section.id === pageId);
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});


/* =========================================
   CUSTOMER MANAGEMENT
   ========================================= */

function renderCustomers() {
  const container = $("#customers-list");

  if (!db.customers.length) {
    container.innerHTML = '<p class="empty-state">No customers yet.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Location</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${db.customers.map(customer => `
            <tr>
              <td>${escapeHTML(customer.name)}</td>
              <td>${escapeHTML(customer.phone)}</td>
              <td>${escapeHTML(customer.region || "")}</td>
              <td>${escapeHTML(customer.status || "")}</td>
              <td>
                <button data-action="edit-customer"
                  data-id="${customer.id}">Edit</button>
                <button data-action="delete-customer"
                  data-id="${customer.id}">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

$("#customer-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;
  const id = $("#customer-id").value;

  const data = {
    id: id || makeId(),
    name: getValue(form, "name"),
    phone: getValue(form, "phone"),
    region: getValue(form, "region"),
    district: getValue(form, "district"),
    area: getValue(form, "area"),
    skinType: getValue(form, "skinType"),
    skinConcerns: getValue(form, "skinConcerns"),
    hairType: getValue(form, "hairType"),
    hairConcerns: getValue(form, "hairConcerns"),
    bodyConcerns: getValue(form, "bodyConcerns"),
    allergies: getValue(form, "allergies"),
    previousProducts: getValue(form, "previousProducts"),
    problemProducts: getValue(form, "problemProducts"),
    budget: Number(getValue(form, "budget")) || 0,
    source: getValue(form, "source"),
    status: getValue(form, "status"),
    preferences: getValue(form, "preferences"),
    notes: getValue(form, "notes")
  };

  if (!data.name || !data.phone) {
    showMessage("Customer name and phone are required.");
    return;
  }

  const index = db.customers.findIndex(item => item.id === id);

  if (index >= 0) db.customers[index] = data;
  else db.customers.push(data);

  if (saveDatabase()) {
    resetForm(form);
    showMessage("Customer saved successfully.");
  }
});


/* =========================================
   PRODUCT MANAGEMENT
   ========================================= */

function renderProducts() {
  const container = $("#products-list");

  if (!db.products.length) {
    container.innerHTML = '<p class="empty-state">No products yet.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Brand</th>
            <th>Buying Price</th>
            <th>Selling Price</th>
            <th>Stock</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${db.products.map(product => `
            <tr>
              <td>${escapeHTML(product.name)}</td>
              <td>${escapeHTML(product.brand)}</td>
              <td>${money(product.buyPrice)}</td>
              <td>${money(product.sellPrice)}</td>
              <td>${currentStock(product)}</td>
              <td>
                <button data-action="edit-product"
                  data-id="${product.id}">Edit</button>
                <button data-action="delete-product"
                  data-id="${product.id}">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

$("#product-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;
  const id = $("#product-id").value;

  const existing = db.products.find(item => item.id === id);

  const data = {
    id: id || makeId(),
    name: getValue(form, "name"),
    brand: getValue(form, "brand"),
    category: getValue(form, "category"),
    buyPrice: Number(getValue(form, "buyPrice")) || 0,
    sellPrice: Number(getValue(form, "sellPrice")) || 0,
    openingStock: existing
      ? Number(existing.openingStock) || 0
      : Number(getValue(form, "openingStock")) || 0,
    lowStockLimit: Number(getValue(form, "lowStockLimit")) || 0,
    supplierId: getValue(form, "supplierId"),
    batchNumber: getValue(form, "batchNumber"),
    expiryDate: getValue(form, "expiryDate"),
    ingredients: getValue(form, "ingredients"),
    description: getValue(form, "description")
  };

  if (!data.name) {
    showMessage("Product name is required.");
    return;
  }

  const index = db.products.findIndex(item => item.id === id);

  if (index >= 0) db.products[index] = data;
  else db.products.push(data);

  if (saveDatabase()) {
    resetForm(form);
    showMessage("Product saved successfully.");
  }
});


/* =========================================
   INVENTORY MANAGEMENT
   ========================================= */

function renderInventory() {
  $("#inventory-list").innerHTML = db.products.length
    ? `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Available Stock</th>
              <th>Low Stock Limit</th>
            </tr>
          </thead>
          <tbody>
            ${db.products.map(product => `
              <tr>
                <td>${escapeHTML(product.name)}</td>
                <td>${currentStock(product)}</td>
                <td>${Number(product.lowStockLimit) || 0}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `
    : '<p class="empty-state">No inventory available.</p>';

  $("#stock-history").innerHTML = db.stockMovements.length
    ? `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Product</th>
              <th>Type</th>
              <th>Quantity</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            ${db.stockMovements.slice().reverse().map(item => {
              const product = db.products.find(p => p.id === item.productId);
              return `
                <tr>
                  <td>${escapeHTML(item.date)}</td>
                  <td>${escapeHTML(product?.name || "Deleted product")}</td>
                  <td>${escapeHTML(item.type)}</td>
                  <td>${item.quantity}</td>
                  <td>${escapeHTML(item.notes)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `
    : '<p class="empty-state">No stock movements yet.</p>';
}

$("#stock-form").addEventListener("submit", event => {
  event.preventDefault();

  const productId = $("#stock-product").value;
  const type = $("#stock-type").value;
  const quantity = Number($("#stock-quantity").value);

  const product = db.products.find(item => item.id === productId);

  if (!product || !quantity || quantity <= 0) {
    showMessage("Select a product and enter a valid quantity.");
    return;
  }

  if (type === "out" && quantity > currentStock(product)) {
    showMessage("Not enough stock available.");
    return;
  }

  if (type === "adjustment" && quantity < 0) {
    showMessage("Stock cannot be negative.");
    return;
  }

  db.stockMovements.push({
    id: makeId(),
    productId,
    type,
    quantity,
    notes: $("#stock-notes").value.trim(),
    date: today()
  });

  if (saveDatabase()) {
    event.currentTarget.reset();
    showMessage("Stock movement recorded.");
  }
});


/* =========================================
   SALES MANAGEMENT
   ========================================= */

function renderSales() {
  const container = $("#sales-list");

  if (!db.sales.length) {
    container.innerHTML = '<p class="empty-state">No sales recorded.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Customer</th>
            <th>Product</th>
            <th>Quantity</th>
            <th>Total</th>
            <th>Paid</th>
            <th>Balance</th>
          </tr>
        </thead>
        <tbody>
          ${db.sales.slice().reverse().map(sale => {
            const customer = db.customers.find(
              item => item.id === sale.customerId
            );
            const product = db.products.find(
              item => item.id === sale.productId
            );

            return `
              <tr>
                <td>${escapeHTML(sale.date)}</td>
                <td>${escapeHTML(customer?.name || "Walk-in")}</td>
                <td>${escapeHTML(product?.name || "Deleted product")}</td>
                <td>${sale.quantity}</td>
                <td>${money(sale.total)}</td>
                <td>${money(sale.amountPaid)}</td>
                <td>${money(Math.max(0, sale.total - sale.amountPaid))}</td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

$("#sale-form").addEventListener("submit", event => {
  event.preventDefault();

  const productId = $("#sale-product").value;
  const customerId = $("#sale-customer").value;
  const quantity = Number($("#sale-quantity").value);
  const discount = Number($("#sale-discount").value) || 0;
  const amountPaid = Number($("#sale-amountPaid").value) || 0;

  const product = db.products.find(item => item.id === productId);

  if (!product || !quantity || quantity <= 0) {
    showMessage("Select a product and enter a valid quantity.");
    return;
  }

  if (quantity > currentStock(product)) {
    showMessage("Insufficient stock for this sale.");
    return;
  }

  const subtotal = Number(product.sellPrice) * quantity;
  const total = subtotal - discount;

  if (discount < 0 || discount > subtotal) {
    showMessage("Invalid discount amount.");
    return;
  }

  if (amountPaid < 0 || amountPaid > total) {
    showMessage("Amount paid cannot exceed the sale total.");
    return;
  }

  const sale = {
    id: makeId(),
    date: today(),
    customerId,
    productId,
    quantity,
    discount,
    total,
    amountPaid,
    paymentMethod: $("#sale-paymentMethod").value,
    notes: $("#sale-notes").value.trim(),
    unitCost: Number(product.buyPrice) || 0
  };

  db.sales.push(sale);

  db.stockMovements.push({
    id: makeId(),
    productId,
    type: "out",
    quantity,
    notes: "Sale",
    date: today()
  });

  if (saveDatabase()) {
    event.currentTarget.reset();
    showMessage("Sale recorded successfully.");
  }
});


/* =========================================
   PAYMENTS AND FINANCE
   ========================================= */

function renderPayments() {
  const container = $("#finance");

  let list = container.querySelector("#payment-history");

  if (!list) {
    list = document.createElement("div");
    list.id = "payment-history";
    list.className = "content-card";
    container.appendChild(list);
  }

  list.innerHTML = `
    <h2>Additional Payment Records</h2>
    ${
      db.payments.length
        ? db.payments.map(payment => {
            const customer = db.customers.find(
              item => item.id === payment.customerId
            );

            return `
              <p>
                ${escapeHTML(customer?.name || "Unknown customer")}
                — ${money(payment.amount)}
                — ${escapeHTML(payment.date)}
              </p>
            `;
          }).join("")
        : '<p class="empty-state">No additional payments recorded.</p>'
    }
  `;
}

$("#payment-form").addEventListener("submit", event => {
  event.preventDefault();

  const customerId = $("#payment-customer").value;
  const amount = Number($("#payment-amount").value);

  if (!customerId || !amount || amount <= 0) {
    showMessage("Select a customer and enter a valid amount.");
    return;
  }

  const customerSales = db.sales.filter(
    sale => sale.customerId === customerId
  );

  const balance = customerSales.reduce(
    (sum, sale) => sum +
      Math.max(0, Number(sale.total) - Number(sale.amountPaid)), 0
  );

  const alreadyPaid = db.payments
    .filter(payment => payment.customerId === customerId)
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  if (amount > Math.max(0, balance - alreadyPaid)) {
    showMessage("Payment exceeds this customer's outstanding balance.");
    return;
  }

  db.payments.push({
    id: makeId(),
    customerId,
    amount,
    method: $("#payment-method").value,
    notes: $("#payment-notes").value.trim(),
    date: today()
  });

  if (saveDatabase()) {
    event.currentTarget.reset();
    showMessage("Payment recorded.");
  }
});

function renderFinance() {
  $("#finance-revenue").textContent = money(totalSales());
  $("#finance-payments").textContent = money(totalPayments());
  $("#finance-debts").textContent = money(totalDebts());
  $("#finance-expenses").textContent = money(totalExpenses());
}


/* =========================================
   EXPENSE MANAGEMENT
   ========================================= */

function renderExpenses() {
  const container = $("#expenses-list");

  if (!db.expenses.length) {
    container.innerHTML = '<p class="empty-state">No expenses recorded.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Title</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${db.expenses.map(expense => `
            <tr>
              <td>${escapeHTML(expense.date)}</td>
              <td>${escapeHTML(expense.title)}</td>
              <td>${escapeHTML(expense.category)}</td>
              <td>${money(expense.amount)}</td>
              <td>
                <button data-action="edit-expense"
                  data-id="${expense.id}">Edit</button>
                <button data-action="delete-expense"
                  data-id="${expense.id}">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

$("#expense-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;
  const id = $("#expense-id").value;

  const data = {
    id: id || makeId(),
    title: getValue(form, "title"),
    category: getValue(form, "category"),
    amount: Number(getValue(form, "amount")) || 0,
    date: getValue(form, "date"),
    method: getValue(form, "method"),
    notes: getValue(form, "notes")
  };

  if (!data.title || !data.amount || data.amount <= 0) {
    showMessage("Enter a valid expense title and amount.");
    return;
  }

  const index = db.expenses.findIndex(item => item.id === id);

  if (index >= 0) db.expenses[index] = data;
  else db.expenses.push(data);

  if (saveDatabase()) {
    resetForm(form);
    $("#expense-date").value = today();
    showMessage("Expense saved.");
  }
});


/* =========================================
   SUPPLIERS
   ========================================= */

function renderSuppliers() {
  const container = $("#suppliers-list");

  container.innerHTML = db.suppliers.length
    ? db.suppliers.map(supplier => `
        <div class="record-card">
          <h3>${escapeHTML(supplier.name)}</h3>
          <p>Phone: ${escapeHTML(supplier.phone)}</p>
          <p>Email: ${escapeHTML(supplier.email)}</p>
          <p>Location: ${escapeHTML(supplier.location)}</p>
          <p>Products: ${escapeHTML(supplier.products)}</p>

          <button data-action="edit-supplier"
            data-id="${supplier.id}">Edit</button>

          <button data-action="delete-supplier"
            data-id="${supplier.id}">Delete</button>
        </div>
      `).join("")
    : '<p class="empty-state">No suppliers added.</p>';
}

$("#supplier-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;
  const id = $("#supplier-id").value;

  const data = {
    id: id || makeId(),
    name: getValue(form, "name"),
    phone: getValue(form, "phone"),
    email: getValue(form, "email"),
    location: getValue(form, "location"),
    products: getValue(form, "products"),
    notes: getValue(form, "notes")
  };

  if (!data.name) {
    showMessage("Supplier name is required.");
    return;
  }

  const index = db.suppliers.findIndex(item => item.id === id);

  if (index >= 0) db.suppliers[index] = data;
  else db.suppliers.push(data);

  if (saveDatabase()) {
    resetForm(form);
    showMessage("Supplier saved.");
  }
});


/* =========================================
   MARKETING
   ========================================= */

function renderMarketing() {
  $("#campaigns-list").innerHTML = db.campaigns.length
    ? db.campaigns.map(campaign => `
        <div class="record-card">
          <h3>${escapeHTML(campaign.name)}</h3>
          <p>Segment: ${escapeHTML(campaign.segment)}</p>
          <p>Date: ${escapeHTML(campaign.date)}</p>
          <p>${escapeHTML(campaign.notes)}</p>
          <button data-action="delete-campaign"
            data-id="${campaign.id}">Delete</button>
        </div>
      `).join("")
    : '<p class="empty-state">No campaigns created.</p>';

  const followUps = db.customers.filter(
    customer => customer.status === "Potential"
  );

  $("#follow-up-list").innerHTML = followUps.length
    ? followUps.map(customer => `
        <p>
          <strong>${escapeHTML(customer.name)}</strong>
          — ${escapeHTML(customer.phone)}
        </p>
      `).join("")
    : '<p class="empty-state">No potential customers to follow up.</p>';
}

$("#campaign-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;

  db.campaigns.push({
    id: makeId(),
    name: getValue(form, "name"),
    segment: getValue(form, "segment"),
    date: getValue(form, "date"),
    notes: getValue(form, "notes")
  });

  if (saveDatabase()) {
    form.reset();
    showMessage("Campaign saved.");
  }
});


/* =========================================
   DASHBOARD
   ========================================= */

function renderDashboard() {
  $("#stat-customers").textContent = db.customers.length;
  $("#stat-products").textContent = db.products.length;
  $("#stat-sales").textContent = money(totalSales());
  $("#stat-expenses").textContent = money(totalExpenses());
  $("#stat-debts").textContent = money(totalDebts());
  $("#stat-profit").textContent = money(estimatedProfit());

  $("#recent-sales").innerHTML = db.sales.length
    ? db.sales.slice(-5).reverse().map(sale => {
        const product = db.products.find(
          item => item.id === sale.productId
        );

        return `
          <p>
            ${escapeHTML(product?.name || "Product")}
            — ${money(sale.total)}
            — ${escapeHTML(sale.date)}
          </p>
        `;
      }).join("")
    : '<p class="empty-state">No recent sales.</p>';

  const lowStock = db.products.filter(
    product => currentStock(product) <= Number(product.lowStockLimit)
  );

  $("#low-stock-alerts").innerHTML = lowStock.length
    ? lowStock.map(product => `
        <p>
          <strong>${escapeHTML(product.name)}</strong>
          — Remaining: ${currentStock(product)}
        </p>
      `).join("")
    : '<p class="empty-state">No low-stock alerts.</p>';
}


/* =========================================
   REPORTS AND BACKUP
   ========================================= */

function renderReports() {
  $("#reports-summary").innerHTML = `
    <p>Total Customers: <strong>${db.customers.length}</strong></p>
    <p>Total Products: <strong>${db.products.length}</strong></p>
    <p>Total Sales: <strong>${money(totalSales())}</strong></p>
    <p>Total Payments Recorded: <strong>${money(totalPayments())}</strong></p>
    <p>Total Expenses: <strong>${money(totalExpenses())}</strong></p>
    <p>Outstanding Sales Balances: <strong>${money(totalDebts())}</strong></p>
    <p>Estimated Profit: <strong>${money(estimatedProfit())}</strong></p>
  `;
}

$("#export-data-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(db, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "mustara-crm-backup-" + today() + ".json";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
});

$("#import-data-file").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  if (!confirm("Restore this backup? Current CRM data will be replaced.")) {
    event.target.value = "";
    return;
  }

  try {
    const imported = JSON.parse(await file.text());

    const required = [
      "customers", "products", "suppliers", "sales",
      "payments", "expenses", "stockMovements", "campaigns"
    ];

    if (
      !imported ||
      required.some(key => !Array.isArray(imported[key])) ||
      typeof imported.settings !== "object"
    ) {
      throw new Error("Invalid backup structure.");
    }

    db = {
      ...emptyDatabase(),
      ...imported,
      settings: {
        ...emptyDatabase().settings,
        ...imported.settings
      }
    };

    saveDatabase();
    showMessage("Backup restored.");
  } catch (error) {
    showMessage("Backup could not be restored: " + error.message);
  }

  event.target.value = "";
});


/* =========================================
   MUSTARA ASSISTANT - DEMO
   ========================================= */

$("#assistant-form").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("#assistant-input");
  const question = input.value.trim();

  if (!question) return;

  const messages = $("#assistant-messages");

  const userMessage = document.createElement("p");
  userMessage.textContent = "You: " + question;
  messages.appendChild(userMessage);

  const reply = document.createElement("p");

  reply.textContent =
    "MUSTARA Assistant: This is currently a basic demonstration. " +
    "Live AI has not been connected. Customers: " +
    db.customers.length + ". Products: " +
    db.products.length + ". Sales: " + money(totalSales()) + ".";

  messages.appendChild(reply);

  input.value = "";
  messages.scrollTop = messages.scrollHeight;
});


/* =========================================
   SETTINGS
   ========================================= */

function renderSettings() {
  const form = $("#settings-form");

  Object.entries(db.settings).forEach(([key, value]) => {
    const element = form.elements.namedItem(key);
    if (element && document.activeElement !== element) {
      element.value = value ?? "";
    }
  });
}

$("#settings-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;

  db.settings = {
    businessName: getValue(form, "businessName"),
    phone: getValue(form, "phone"),
    email: getValue(form, "email"),
    location: getValue(form, "location"),
    currency: getValue(form, "currency") || "TZS"
  };

  if (saveDatabase()) {
    showMessage("Business settings saved.");
  }
});


/* =========================================
   DROPDOWN LISTS
   ========================================= */

function renderSelects() {
  const customerOptions = db.customers.map(customer => `
    <option value="${customer.id}">
      ${escapeHTML(customer.name)}
    </option>
  `).join("");

  const productOptions = db.products.map(product => `
    <option value="${product.id}">
      ${escapeHTML(product.name)} — ${money(product.sellPrice)}
    </option>
  `).join("");

  const supplierOptions = db.suppliers.map(supplier => `
    <option value="${supplier.id}">
      ${escapeHTML(supplier.name)}
    </option>
  `).join("");

  $("#sale-customer").innerHTML =
    '<option value="">Walk-in Customer</option>' + customerOptions;

  $("#payment-customer").innerHTML =
    '<option value="">Select customer</option>' + customerOptions;

  $("#sale-product").innerHTML =
    '<option value="">Select product</option>' + productOptions;

  $("#stock-product").innerHTML =
    '<option value="">Select product</option>' + productOptions;

  $("#product-supplierId").innerHTML =
    '<option value="">Select supplier</option>' + supplierOptions;
}


/* =========================================
   EDIT AND DELETE ACTIONS
   ========================================= */

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  const collections = {
    customer: db.customers,
    product: db.products,
    expense: db.expenses,
    supplier: db.suppliers,
    campaign: db.campaigns
  };

  const type = action.split("-")[1];
  const collection = collections[type];

  if (!collection) return;

  const item = collection.find(record => record.id === id);
  if (!item) return;

  if (action.startsWith("edit-")) {
    const forms = {
      customer: $("#customer-form"),
      product: $("#product-form"),
      expense: $("#expense-form"),
      supplier: $("#supplier-form")
    };

    const form = forms[type];
    if (!form) return;

    setFormValues(form, item);

    const idInput = form.querySelector('input[type="hidden"]');
    if (idInput) idInput.value = id;

    showPage(type === "customer" ? "customers" : type === "product" ? "products" : type === "expense" ? "expenses" : "suppliers");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (!action.startsWith("delete-")) return;

  if (!confirm("Are you sure you want to delete this record?")) {
    return;
  }

  if (type === "product") {
    const usedInSales = db.sales.some(sale => sale.productId === id);

    if (usedInSales) {
      showMessage("This product is linked to sales and cannot be deleted.");
      return;
    }

    db.stockMovements = db.stockMovements.filter(
      movement => movement.productId !== id
    );
  }

  collection.splice(collection.indexOf(item), 1);

  if (saveDatabase()) {
    showMessage("Record deleted.");
  }
});


/* =========================================
   INITIALIZE APPLICATION
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {
  $("#expense-date").value = today();

  const dateDisplay = $("#current-date");
  if (dateDisplay) {
    dateDisplay.textContent = today();
  }

  renderAll();

  if (sessionStorage.getItem(SESSION_KEY) === "demo") {
    showApplication();
  } else {
    $("#main-app").hidden = true;
    $("#login-screen").hidden = false;
  }
});


/* =========================================
   RENDER EVERYTHING
   ========================================= */

function renderAll() {
  renderSelects();
  renderCustomers();
  renderProducts();
  renderInventory();
  renderSales();
  renderPayments();
  renderExpenses();
  renderSuppliers();
  renderMarketing();
  renderDashboard();
  renderFinance();
  renderReports();
  renderSettings();
}
