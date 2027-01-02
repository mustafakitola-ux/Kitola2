
"use strict";

/* =========================================================
   MUSTARA CRM
   Version: 3.0
   Storage: Browser localStorage
   Currency: TZS
   ========================================================= */

const DB_KEY = "mustara_crm_test_v3";
const SESSION_KEY = "mustara_crm_session_v3";

const $ = (id) => document.getElementById(id);

const today = () => new Date().toISOString().slice(0, 10);

const uid = () =>
  "MST-" + Date.now().toString(36) + "-" +
  Math.random().toString(36).slice(2, 7);

const money = (value) =>
  new Intl.NumberFormat("en-TZ", {
    style: "currency",
    currency: "TZS",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const number = (value) => Number(value) || 0;

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);

function emptyDatabase() {
  return {
    customers: [],
    products: [],
    movements: [],
    sales: [],
    payments: [],
    expenses: [],
    suppliers: [],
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
    const saved = localStorage.getItem(DB_KEY);
    if (!saved) return emptyDatabase();

    const data = JSON.parse(saved);
    const empty = emptyDatabase();

    Object.keys(empty).forEach((key) => {
      if (data[key] === undefined) data[key] = empty[key];
    });

    return data;
  } catch (error) {
    console.error("Database loading error:", error);
    alert("Database haikuweza kusomwa. Tafadhali angalia backup yako.");
    return emptyDatabase();
  }
}

let db = loadDatabase();

function saveDatabase() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    renderAll();
    return true;
  } catch (error) {
    console.error(error);
    alert("Imeshindikana kuhifadhi data. Storage inaweza kuwa imejaa.");
    return false;
  }
}

function value(id) {
  return $(id) ? $(id).value.trim() : "";
}

function setValue(id, val) {
  if ($(id)) $(id).value = val ?? "";
}

function setHTML(id, html) {
  if ($(id)) $(id).innerHTML = html;
}

function resetForm(id) {
  if ($(id)) $(id).reset();
}

function findById(collection, id) {
  return collection.find((item) => item.id === id);
}

function confirmDelete(message) {
  return window.confirm(message || "Una uhakika unataka kufuta taarifa hii?");
}

function showMessage(message) {
  alert(message);
}

function requirePositive(id, label) {
  const val = number(value(id));
  if (val <= 0) {
    showMessage(label + " lazima iwe zaidi ya sifuri.");
    return null;
  }
  return val;
}

function updateOrAdd(collection, record) {
  const index = collection.findIndex((item) => item.id === record.id);
  if (index >= 0) collection[index] = record;
  else collection.push(record);
}

/* =========================================================
   LOGIN
   NOTE: Demo login only. Not secure authentication.
   ========================================================= */

function openApp() {
  if ($("login-screen")) $("login-screen").style.display = "none";
  if ($("main-app")) $("main-app").style.display = "block";
  sessionStorage.setItem(SESSION_KEY, "demo");
  renderAll();
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  location.reload();
}

if ($("login-form")) {
  $("login-form").addEventListener("submit", (event) => {
    event.preventDefault();

    const email = value("login-email");
    const password = value("login-password");

    if (!email || !password) {
      setHTML("login-error", "Ingiza email na password.");
      return;
    }

    openApp();
  });
}

if ($("logout-btn")) {
  $("logout-btn").addEventListener("click", logout);
}

/* =========================================================
   NAVIGATION
   ========================================================= */

function showPage(page) {
  document.querySelectorAll(".page").forEach((section) => {
    section.style.display = "none";
  });

  const target = $("page-" + page);
  if (target) target.style.display = "block";

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === page);
  });
}

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showPage(link.dataset.page);
  });
});

/* =========================================================
   CUSTOMERS
   ========================================================= */

function saveCustomer(event) {
  event.preventDefault();

  const name = value("customer-name");
  if (!name) return showMessage("Jina la mteja linahitajika.");

  const id = value("customer-id") || uid();

  const record = {
    id,
    name,
    phone: value("customer-phone"),
    region: value("customer-region"),
    district: value("customer-district"),
    area: value("customer-area"),
    skinType: value("customer-skinType"),
    skinConcerns: value("customer-skinConcerns"),
    hairType: value("customer-hairType"),
    hairConcerns: value("customer-hairConcerns"),
    bodyConcerns: value("customer-bodyConcerns"),
    allergies: value("customer-allergies"),
    previousProducts: value("customer-previousProducts"),
    problemProducts: value("customer-problemProducts"),
    budget: number(value("customer-budget")),
    source: value("customer-source"),
    status: value("customer-status"),
    preferences: value("customer-preferences"),
    notes: value("customer-notes"),
    updatedAt: new Date().toISOString()
  };

  const existing = findById(db.customers, id);
  if (!existing) record.createdAt = new Date().toISOString();
  else record.createdAt = existing.createdAt;

  updateOrAdd(db.customers, record);

  if (saveDatabase()) {
    resetForm("customer-form");
    setValue("customer-id", "");
    showMessage("Taarifa za mteja zimehifadhiwa.");
  }
}

if ($("customer-form")) {
  $("customer-form").addEventListener("submit", saveCustomer);
}

/* =========================================================
   PRODUCTS
   ========================================================= */

function saveProduct(event) {
  event.preventDefault();

  const name = value("product-name");
  if (!name) return showMessage("Jina la bidhaa linahitajika.");

  const buyPrice = number(value("product-buyPrice"));
  const sellPrice = number(value("product-sellPrice"));
  const openingStock = number(value("product-openingStock"));

  if (buyPrice < 0 || sellPrice < 0 || openingStock < 0) {
    return showMessage("Bei na stock haziwezi kuwa negative.");
  }

  const id = value("product-id") || uid();
  const existing = findById(db.products, id);

  const record = {
    id,
    name,
    brand: value("product-brand"),
    category: value("product-category"),
    buyPrice,
    sellPrice,
    stock: existing ? existing.stock : openingStock,
    lowStockLimit: number(value("product-lowStockLimit")),
    supplierId: value("product-supplierId"),
    batchNumber: value("product-batchNumber"),
    expiryDate: value("product-expiryDate"),
    ingredients: value("product-ingredients"),
    description: value("product-description"),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  updateOrAdd(db.products, record);

  if (!existing && openingStock > 0) {
    db.movements.push({
      id: uid(),
      productId: id,
      type: "IN",
      quantity: openingStock,
      notes: "Opening stock",
      date: today()
    });
  }

  if (saveDatabase()) {
    resetForm("product-form");
    setValue("product-id", "");
    showMessage("Bidhaa imehifadhiwa.");
  }
}

if ($("product-form")) {
  $("product-form").addEventListener("submit", saveProduct);
}

/* =========================================================
   INVENTORY
   ========================================================= */

function saveStock(event) {
  event.preventDefault();

  const product = findById(db.products, value("stock-product"));
  if (!product) return showMessage("Chagua bidhaa.");

  const quantity = requirePositive("stock-quantity", "Quantity");
  if (quantity === null) return;

  const type = value("stock-type");

  if (type === "OUT" && quantity > product.stock) {
    return showMessage("Stock haitoshi. Stock iliyopo: " + product.stock);
  }

  if (type === "IN") {
    product.stock += quantity;
  } else if (type === "OUT") {
    product.stock -= quantity;
  } else if (type === "ADJUSTMENT") {
    product.stock = quantity;
  } else {
    return showMessage("Aina ya stock haijatambulika.");
  }

  db.movements.push({
    id: uid(),
    productId: product.id,
    type,
    quantity,
    notes: value("stock-notes"),
    date: today()
  });

  if (saveDatabase()) {
    resetForm("stock-form");
    showMessage("Stock imesasishwa.");
  }
}

if ($("stock-form")) {
  $("stock-form").addEventListener("submit", saveStock);
}

/* =========================================================
   SALES AND PAYMENTS
   ========================================================= */

function saveSale(event) {
  event.preventDefault();

  const product = findById(db.products, value("sale-product"));
  if (!product) return showMessage("Chagua bidhaa.");

  const quantity = requirePositive("sale-quantity", "Quantity");
  if (quantity === null) return;

  if (quantity > product.stock) {
    return showMessage("Stock haitoshi. Iliyopo: " + product.stock);
  }

  const discount = number(value("sale-discount"));
  const gross = product.sellPrice * quantity;

  if (discount < 0 || discount > gross) {
    return showMessage("Discount si sahihi.");
  }

  const total = gross - discount;
  const paid = number(value("sale-amountPaid"));

  if (paid < 0 || paid > total) {
    return showMessage("Kiasi kilicholipwa si sahihi.");
  }

  const customerId = value("sale-customer");

  const sale = {
    id: uid(),
    customerId,
    productId: product.id,
    productName: product.name,
    quantity,
    unitPrice: product.sellPrice,
    unitCost: product.buyPrice,
    discount,
    total,
    amountPaid: paid,
    balance: total - paid,
    paymentMethod: value("sale-paymentMethod"),
    notes: value("sale-notes"),
    date: today()
  };

  product.stock -= quantity;
  db.sales.push(sale);

  db.movements.push({
    id: uid(),
    productId: product.id,
    type: "OUT",
    quantity,
    notes: "Sale " + sale.id,
    date: today()
  });

  if (paid > 0) {
    db.payments.push({
      id: uid(),
      saleId: sale.id,
      customerId,
      amount: paid,
      method: sale.paymentMethod,
      date: today(),
      notes: "Initial sale payment"
    });
  }

  if (saveDatabase()) {
    resetForm("sale-form");
    showMessage("Mauzo yamehifadhiwa.");
  }
}

if ($("sale-form")) {
  $("sale-form").addEventListener("submit", saveSale);
}

function savePayment(event) {
  event.preventDefault();

  const customerId = value("payment-customer");
  const amount = requirePositive("payment-amount", "Payment");
  if (amount === null) return;

  const outstanding = db.sales
    .filter((sale) => sale.customerId === customerId)
    .reduce((sum, sale) => sum + sale.balance, 0);

  if (!customerId || outstanding <= 0) {
    return showMessage("Mteja huyu hana deni.");
  }

  if (amount > outstanding) {
    return showMessage("Malipo yanazidi deni lililopo: " + money(outstanding));
  }

  let remaining = amount;

  const unpaidSales = db.sales
    .filter((sale) => sale.customerId === customerId && sale.balance > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const sale of unpaidSales) {
    if (remaining <= 0) break;

    const allocated = Math.min(remaining, sale.balance);
    sale.balance -= allocated;
    sale.amountPaid += allocated;
    remaining -= allocated;

    db.payments.push({
      id: uid(),
      saleId: sale.id,
      customerId,
      amount: allocated,
      method: value("payment-method"),
      date: today(),
      notes: value("payment-notes")
    });
  }

  if (saveDatabase()) {
    resetForm("payment-form");
    showMessage("Malipo yamehifadhiwa na kugawiwa kwenye madeni.");
  }
}

if ($("payment-form")) {
  $("payment-form").addEventListener("submit", savePayment);
}

/* =========================================================
   EXPENSES
   ========================================================= */

function saveExpense(event) {
  event.preventDefault();

  const title = value("expense-title");
  const amount = requirePositive("expense-amount", "Expense");
  if (amount === null) return;
  if (!title) return showMessage("Jina la matumizi linahitajika.");

  const id = value("expense-id") || uid();
  const existing = findById(db.expenses, id);

  updateOrAdd(db.expenses, {
    id,
    title,
    category: value("expense-category"),
    amount,
    date: value("expense-date") || today(),
    method: value("expense-method"),
    notes: value("expense-notes"),
    createdAt: existing?.createdAt || new Date().toISOString()
  });

  if (saveDatabase()) {
    resetForm("expense-form");
    setValue("expense-id", "");
    showMessage("Matumizi yamehifadhiwa.");
  }
}

if ($("expense-form")) {
  $("expense-form").addEventListener("submit", saveExpense);
}

/* =========================================================
   SUPPLIERS
   ========================================================= */

function saveSupplier(event) {
  event.preventDefault();

  const name = value("supplier-name");
  if (!name) return showMessage("Jina la supplier linahitajika.");

  const id = value("supplier-id") || uid();

  updateOrAdd(db.suppliers, {
    id,
    name,
    phone: value("supplier-phone"),
    email: value("supplier-email"),
    location: value("supplier-location"),
    products: value("supplier-products"),
    notes: value("supplier-notes")
  });

  if (saveDatabase()) {
    resetForm("supplier-form");
    setValue("supplier-id", "");
    showMessage("Supplier amehifadhiwa.");
  }
}

if ($("supplier-form")) {
  $("supplier-form").addEventListener("submit", saveSupplier);
}

/* =========================================================
   MARKETING
   ========================================================= */

function saveCampaign(event) {
  event.preventDefault();

  const name = value("campaign-name");
  if (!name) return showMessage("Campaign name inahitajika.");

  db.campaigns.push({
    id: uid(),
    name,
    segment: value("campaign-segment"),
    date: value("campaign-date") || today(),
    notes: value("campaign-notes"),
    createdAt: new Date().toISOString()
  });

  if (saveDatabase()) {
    resetForm("campaign-form");
    showMessage("Campaign imehifadhiwa.");
  }
}

if ($("campaign-form")) {
  $("campaign-form").addEventListener("submit", saveCampaign);
}

/* =========================================================
   SETTINGS
   ========================================================= */

function saveSettings(event) {
  event.preventDefault();

  db.settings = {
    businessName: value("settings-businessName") || "MUSTARA",
    phone: value("settings-phone"),
    email: value("settings-email"),
    location: value("settings-location"),
    currency: value("settings-currency") || "TZS"
  };

  if (saveDatabase()) showMessage("Settings zimehifadhiwa.");
}

if ($("settings-form")) {
  $("settings-form").addEventListener("submit", saveSettings);
}

/* =========================================================
   DROPDOWN DATA
   ========================================================= */

function fillSelect(id, items, labelFunction, firstLabel) {
  const select = $(id);
  if (!select) return;

  const previous = select.value;

  select.innerHTML =
    `<option value="">${escapeHTML(firstLabel || "Select")}</option>` +
    items.map((item) =>
      `<option value="${escapeHTML(item.id)}">${escapeHTML(labelFunction(item))}</option>`
    ).join("");

  if (items.some((item) => item.id === previous)) {
    select.value = previous;
  }
}

function renderDropdowns() {
  fillSelect("sale-customer", db.customers, (x) => x.name, "Select customer");
  fillSelect("payment-customer", db.customers, (x) => x.name, "Select customer");
  fillSelect("sale-product", db.products, (x) => x.name + " (" + x.stock + ")", "Select product");
  fillSelect("stock-product", db.products, (x) => x.name, "Select product");
  fillSelect("product-supplierId", db.suppliers, (x) => x.name, "Select supplier");
}

/* =========================================================
   CUSTOMER HISTORY
   ========================================================= */

function customerHistory(customerId) {
  return db.sales.filter((sale) => sale.customerId === customerId);
}

function customerName(id) {
  return findById(db.customers, id)?.name || "Walk-in customer";
}

/* =========================================================
   RENDER CUSTOMERS
   ========================================================= */

function renderCustomers() {
  const container = $("customers-list");
  if (!container) return;

  if (!db.customers.length) {
    container.innerHTML = "<p>No customers registered.</p>";
    return;
  }

  container.innerHTML = db.customers.map((c) => {
    const sales = customerHistory(c.id);
    const debt = sales.reduce((sum, sale) => sum + sale.balance, 0);

    return `
      <article class="data-card">
        <h3>${escapeHTML(c.name)}</h3>
        <p>${escapeHTML(c.phone)}</p>
        <p>${escapeHTML(c.region)} ${escapeHTML(c.district)}</p>
        <p>Skin: ${escapeHTML(c.skinType)}</p>
        <p>Hair: ${escapeHTML(c.hairType)}</p>
        <p>Purchases: ${sales.length}</p>
        <p>Outstanding debt: ${money(debt)}</p>
        <button data-action="edit-customer" data-id="${c.id}">Edit</button>
        <button data-action="history-customer" data-id="${c.id}">History</button>
        <button data-action="delete-customer" data-id="${c.id}">Delete</button>
      </article>
    `;
  }).join("");
}

/* =========================================================
   RENDER PRODUCTS
   ========================================================= */

function renderProducts() {
  const container = $("products-list");
  if (!container) return;

  container.innerHTML = db.products.length ? db.products.map((p) => `
    <article class="data-card">
      <h3>${escapeHTML(p.name)}</h3>
      <p>${escapeHTML(p.brand)} | ${escapeHTML(p.category)}</p>
      <p>Buying: ${money(p.buyPrice)}</p>
      <p>Selling: ${money(p.sellPrice)}</p>
      <p>Stock: ${p.stock}</p>
      <p>Expiry: ${escapeHTML(p.expiryDate)}</p>
      <button data-action="edit-product" data-id="${p.id}">Edit</button>
      <button data-action="delete-product" data-id="${p.id}">Delete</button>
    </article>
  `).join("") : "<p>No products added.</p>";
}

/* =========================================================
   INVENTORY AND MOVEMENTS
   ========================================================= */

function renderInventory() {
  const container = $("inventory-list");
  if (container) {
    container.innerHTML = db.products.map((p) => `
      <article class="data-card">
        <strong>${escapeHTML(p.name)}</strong>
        <p>Current stock: ${p.stock}</p>
        <p>Low stock limit: ${p.lowStockLimit}</p>
        <p>${p.stock <= p.lowStockLimit ? "LOW STOCK" : "Stock available"}</p>
      </article>
    `).join("") || "<p>No inventory.</p>";
  }

  const history = $("stock-history");
  if (history) {
    history.innerHTML = [...db.movements].reverse().map((m) => {
      const product = findById(db.products, m.productId);
      return `
        <p>${escapeHTML(product?.name || "Deleted product")} |
        ${escapeHTML(m.type)} | ${m.quantity} |
        ${escapeHTML(m.date)} | ${escapeHTML(m.notes)}</p>
      `;
    }).join("") || "<p>No stock movements.</p>";
  }
}

/* =========================================================
   RENDER SALES
   ========================================================= */

function renderSales() {
  const container = $("sales-list");
  if (!container) return;

  container.innerHTML = [...db.sales].reverse().map((s) => `
    <article class="data-card">
      <strong>${escapeHTML(s.productName)}</strong>
      <p>Customer: ${escapeHTML(customerName(s.customerId))}</p>
      <p>Quantity: ${s.quantity}</p>
      <p>Total: ${money(s.total)}</p>
      <p>Paid: ${money(s.amountPaid)}</p>
      <p>Balance: ${money(s.balance)}</p>
      <p>Date: ${escapeHTML(s.date)}</p>
      <button data-action="receipt-sale" data-id="${s.id}">Receipt</button>
    </article>
  `).join("") || "<p>No sales recorded.</p>";
}

/* =========================================================
   FINANCE
   ========================================================= */

function totalSales() {
  return db.sales.reduce((sum, sale) => sum + sale.total, 0);
}

function totalPayments() {
  return db.payments.reduce((sum, payment) => sum + payment.amount, 0);
}

function totalExpenses() {
  return db.expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

function totalDebts() {
  return db.sales.reduce((sum, sale) => sum + sale.balance, 0);
}

function costOfGoodsSold() {
  return db.sales.reduce(
    (sum, sale) => sum + sale.unitCost * sale.quantity,
    0
  );
}

function estimatedProfit() {
  return totalSales() - costOfGoodsSold() - totalExpenses();
}

function renderFinance() {
  setHTML("finance-revenue", money(totalPayments()));
  setHTML("finance-payments", money(totalPayments()));
  setHTML("finance-debts", money(totalDebts()));
  setHTML("finance-expenses", money(totalExpenses()));

  const expenseContainer = $("finance-expenses");
  if (expenseContainer) {
    expenseContainer.innerHTML = money(totalExpenses());
  }

  let paymentContainer = $("finance-payment-history");

  if (!paymentContainer && $("finance-payments")) {
    paymentContainer = document.createElement("div");
    paymentContainer.id = "finance-payment-history";
    $("finance-payments").parentElement.appendChild(paymentContainer);
  }

  if (paymentContainer) {
    paymentContainer.innerHTML = db.payments.map((p) => `
      <p>${escapeHTML(customerName(p.customerId))} |
      ${money(p.amount)} | ${escapeHTML(p.method)} | ${escapeHTML(p.date)}</p>
    `).join("") || "<p>No payments yet.</p>";
  }

  const debts = $("finance-debts");
  if (debts) {
    const debtDetails = db.sales.filter((s) => s.balance > 0);
    debts.innerHTML = `
      <h3>Total outstanding: ${money(totalDebts())}</h3>
      ${debtDetails.map((s) => `
        <p>${escapeHTML(customerName(s.customerId))} -
        ${escapeHTML(s.productName)} - ${money(s.balance)}</p>
      `).join("")}
    `;
  }
}

/* =========================================================
   EXPENSES
   ========================================================= */

function renderExpenses() {
  const container = $("expenses-list");
  if (!container) return;

  container.innerHTML = [...db.expenses].reverse().map((e) => `
    <article class="data-card">
      <strong>${escapeHTML(e.title)}</strong>
      <p>${escapeHTML(e.category)}</p>
      <p>${money(e.amount)}</p>
      <p>${escapeHTML(e.date)}</p>
      <button data-action="edit-expense" data-id="${e.id}">Edit</button>
      <button data-action="delete-expense" data-id="${e.id}">Delete</button>
    </article>
  `).join("") || "<p>No expenses.</p>";
}

/* =========================================================
   SUPPLIERS AND CAMPAIGNS
   ========================================================= */

function renderSuppliers() {
  const container = $("suppliers-list");
  if (!container) return;

  container.innerHTML = db.suppliers.map((s) => `
    <article class="data-card">
      <h3>${escapeHTML(s.name)}</h3>
      <p>${escapeHTML(s.phone)}</p>
      <p>${escapeHTML(s.email)}</p>
      <p>${escapeHTML(s.location)}</p>
      <p>${escapeHTML(s.products)}</p>
      <button data-action="edit-supplier" data-id="${s.id}">Edit</button>
      <button data-action="delete-supplier" data-id="${s.id}">Delete</button>
    </article>
  `).join("") || "<p>No suppliers.</p>";
}

function renderCampaigns() {
  const container = $("campaigns-list");
  if (!container) return;

  container.innerHTML = db.campaigns.map((c) => `
    <article class="data-card">
      <h3>${escapeHTML(c.name)}</h3>
      <p>Segment: ${escapeHTML(c.segment)}</p>
      <p>Date: ${escapeHTML(c.date)}</p>
      <p>${escapeHTML(c.notes)}</p>
      <button data-action="delete-campaign" data-id="${c.id}">Delete</button>
    </article>
  `).join("") || "<p>No campaigns.</p>";

  const followUps = $("follow-up-list");
  if (followUps) {
    followUps.innerHTML = db.customers
      .filter((c) => c.status === "Follow-up" || c.status === "follow-up")
      .map((c) => `<p>${escapeHTML(c.name)} - ${escapeHTML(c.phone)}</p>`)
      .join("") || "<p>No follow-ups.</p>";
  }
}

/* =========================================================
   DASHBOARD
   ========================================================= */

function renderDashboard() {
  setHTML("current-date", today());
  setHTML("total-customers", db.customers.length);
  setHTML("total-products", db.products.length);
  setHTML("total-sales", db.sales.length);
  setHTML("total-revenue", money(totalPayments()));
  setHTML("total-expenses", money(totalExpenses()));
  setHTML("total-debts", money(totalDebts()));
  setHTML("total-profit", money(estimatedProfit()));

  const recent = $("recent-sales");
  if (recent) {
    recent.innerHTML = [...db.sales].reverse().slice(0, 5).map((s) => `
      <p>${escapeHTML(s.productName)} |
      ${money(s.total)} | ${escapeHTML(s.date)}</p>
    `).join("") || "<p>No recent sales.</p>";
  }

  const alerts = $("low-stock-alerts");
  if (alerts) {
    const lowStock = db.products.filter(
      (p) => p.stock <= p.lowStockLimit
    );

    alerts.innerHTML = lowStock.map((p) => `
      <p>${escapeHTML(p.name)}: ${p.stock} remaining</p>
    `).join("") || "<p>All stock levels are okay.</p>";
  }
}

/* =========================================================
   REPORTS
   ========================================================= */

function renderReports() {
  const container = $("reports-summary");
  if (!container) return;

  container.innerHTML = `
    <h3>MUSTARA Business Summary</h3>
    <p>Total customers: ${db.customers.length}</p>
    <p>Total products: ${db.products.length}</p>
    <p>Number of sales: ${db.sales.length}</p>
    <p>Total sales value: ${money(totalSales())}</p>
    <p>Payments received: ${money(totalPayments())}</p>
    <p>Outstanding debts: ${money(totalDebts())}</p>
    <p>Total expenses: ${money(totalExpenses())}</p>
    <p>Estimated cost of goods sold: ${money(costOfGoodsSold())}</p>
    <p>Estimated profit: ${money(estimatedProfit())}</p>
  `;
}

/* =========================================================
   EDIT FUNCTIONS
   ========================================================= */

function editCustomer(id) {
  const c = findById(db.customers, id);
  if (!c) return;

  const fields = {
    "customer-id": "id",
    "customer-name": "name",
    "customer-phone": "phone",
    "customer-region": "region",
    "customer-district": "district",
    "customer-area": "area",
    "customer-skinType": "skinType",
    "customer-skinConcerns": "skinConcerns",
    "customer-hairType": "hairType",
    "customer-hairConcerns": "hairConcerns",
    "customer-bodyConcerns": "bodyConcerns",
    "customer-allergies": "allergies",
    "customer-previousProducts": "previousProducts",
    "customer-problemProducts": "problemProducts",
    "customer-budget": "budget",
    "customer-source": "source",
    "customer-status": "status",
    "customer-preferences": "preferences",
    "customer-notes": "notes"
  };

  Object.entries(fields).forEach(([elementId, key]) => {
    setValue(elementId, c[key]);
  });

  showPage("customers");
}

function editProduct(id) {
  const p = findById(db.products, id);
  if (!p) return;

  const fields = {
    "product-id": "id",
    "product-name": "name",
    "product-brand": "brand",
    "product-category": "category",
    "product-buyPrice": "buyPrice",
    "product-sellPrice": "sellPrice",
    "product-openingStock": "stock",
    "product-lowStockLimit": "lowStockLimit",
    "product-supplierId": "supplierId",
    "product-batchNumber": "batchNumber",
    "product-expiryDate": "expiryDate",
    "product-ingredients": "ingredients",
    "product-description": "description"
  };

  Object.entries(fields).forEach(([elementId, key]) => {
    setValue(elementId, p[key]);
  });

  showPage("products");
}

function editExpense(id) {
  const e = findById(db.expenses, id);
  if (!e) return;

  Object.entries({
    "expense-id": "id",
    "expense-title": "title",
    "expense-category": "category",
    "expense-amount": "amount",
    "expense-date": "date",
    "expense-method": "method",
    "expense-notes": "notes"
  }).forEach(([elementId, key]) => setValue(elementId, e[key]));

  showPage("expenses");
}

function editSupplier(id) {
  const s = findById(db.suppliers, id);
  if (!s) return;

  Object.entries({
    "supplier-id": "id",
    "supplier-name": "name",
    "supplier-phone": "phone",
    "supplier-email": "email",
    "supplier-location": "location",
    "supplier-products": "products",
    "supplier-notes": "notes"
  }).forEach(([elementId, key]) => setValue(elementId, s[key]));

  showPage("suppliers");
}

/* =========================================================
   DELETE FUNCTIONS
   ========================================================= */

function deleteCustomer(id) {
  if (db.sales.some((s) => s.customerId === id)) {
    return showMessage("Mteja ana historia ya mauzo. Huwezi kumfuta.");
  }

  if (!confirmDelete("Futa mteja huyu?")) return;

  db.customers = db.customers.filter((c) => c.id !== id);
  saveDatabase();
}

function deleteProduct(id) {
  if (db.sales.some((s) => s.productId === id)) {
    return showMessage("Bidhaa hii ina historia ya mauzo. Huwezi kuifuta.");
  }

  if (!confirmDelete("Futa bidhaa hii?")) return;

  db.products = db.products.filter((p) => p.id !== id);
  saveDatabase();
}

function deleteExpense(id) {
  if (!confirmDelete("Futa matumizi haya?")) return;

  db.expenses = db.expenses.filter((e) => e.id !== id);
  saveDatabase();
}

function deleteSupplier(id) {
  if (db.products.some((p) => p.supplierId === id)) {
    return showMessage("Supplier huyu ameunganishwa na bidhaa.");
  }

  if (!confirmDelete("Futa supplier huyu?")) return;

  db.suppliers = db.suppliers.filter((s) => s.id !== id);
  saveDatabase();
}

function deleteCampaign(id) {
  if (!confirmDelete("Futa campaign hii?")) return;

  db.campaigns = db.campaigns.filter((c) => c.id !== id);
  saveDatabase();
}

/* =========================================================
   CUSTOMER HISTORY AND RECEIPTS
   ========================================================= */

function showCustomerHistory(id) {
  const c = findById(db.customers, id);
  if (!c) return;

  const sales = customerHistory(id);

  const details = sales.map((s) =>
    `${s.date} | ${s.productName} | ${s.quantity} | ${money(s.total)} | Deni: ${money(s.balance)}`
  ).join("\n");

  alert(
    "CUSTOMER: " + c.name +
    "\nPHONE: " + c.phone +
    "\n\nPURCHASE HISTORY:\n" +
    (details || "No purchases yet.")
  );
}

function printReceipt(id) {
  const sale = findById(db.sales, id);
  if (!sale) return;

  const customer = customerName(sale.customerId);
  const receiptWindow = window.open("", "_blank");

  if (!receiptWindow) {
    return showMessage("Ruhusu pop-ups ili kuchapisha receipt.");
  }

  receiptWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>MUSTARA Receipt</title>
      <style>
        body { font-family: Arial; padding: 25px; }
        h1 { color: #5C6248; }
        hr { border: 1px solid #ddd; }
      </style>
    </head>
    <body>
      <h1>MUSTARA</h1>
      <p>Rooted in Beauty</p>
      <hr>
      <p>Receipt: ${escapeHTML(sale.id)}</p>
      <p>Date: ${escapeHTML(sale.date)}</p>
      <p>Customer: ${escapeHTML(customer)}</p>
      <hr>
      <p>Product: ${escapeHTML(sale.productName)}</p>
      <p>Quantity: ${sale.quantity}</p>
      <p>Unit price: ${money(sale.unitPrice)}</p>
      <p>Discount: ${money(sale.discount)}</p>
      <h3>Total: ${money(sale.total)}</h3>
      <p>Paid: ${money(sale.amountPaid)}</p>
      <p>Balance: ${money(sale.balance)}</p>
      <hr>
      <p>Thank you for shopping with MUSTARA.</p>
      <script>window.print();<\/script>
    </body>
    </html>
  `);

  receiptWindow.document.close();
}

/* =========================================================
   BUTTON ACTION HANDLER
   ========================================================= */

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  const actions = {
    "edit-customer": () => editCustomer(id),
    "history-customer": () => showCustomerHistory(id),
    "delete-customer": () => deleteCustomer(id),
    "edit-product": () => editProduct(id),
    "delete-product": () => deleteProduct(id),
    "edit-expense": () => editExpense(id),
    "delete-expense": () => deleteExpense(id),
    "edit-supplier": () => editSupplier(id),
    "delete-supplier": () => deleteSupplier(id),
    "delete-campaign": () => deleteCampaign(id),
    "receipt-sale": () => printReceipt(id)
  };

  if (actions[action]) actions[action]();
});

/* =========================================================
   CUSTOMER SEARCH
   Dynamically adds search field without changing HTML.
   ========================================================= */

function addSearchField(containerId, searchId, placeholder) {
  const container = $(containerId);
  if (!container || $(searchId)) return;

  const input = document.createElement("input");
  input.id = searchId;
  input.type = "search";
  input.placeholder = placeholder;
  input.style.width = "100%";
  input.style.padding = "10px";
  input.style.marginBottom = "12px";

  container.parentElement.insertBefore(input, container);

  input.addEventListener("input", () => {
    const term = input.value.toLowerCase();

    container.querySelectorAll(".data-card").forEach((card) => {
      card.style.display = card.textContent.toLowerCase().includes(term)
        ? ""
        : "none";
    });
  });
}

/* =========================================================
   EXPORT DATABASE
   ========================================================= */

function exportDatabase() {
  const backup = {
    application: "MUSTARA CRM",
    version: 3,
    exportedAt: new Date().toISOString(),
    data: db
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "mustara-crm-backup-" + today() + ".json";
  link.click();

  URL.revokeObjectURL(url);
}

if ($("export-data-btn")) {
  $("export-data-btn").addEventListener("click", exportDatabase);
}

/* =========================================================
   IMPORT / RESTORE DATABASE
   ========================================================= */

if ($("import-data-file")) {
  $("import-data-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const content = await file.text();
      const backup = JSON.parse(content);
      const imported = backup.data || backup;

      const required = [
        "customers", "products", "movements", "sales",
        "payments", "expenses", "suppliers", "campaigns"
      ];

      const valid = required.every((key) => Array.isArray(imported[key]));

      if (!valid || !imported.settings) {
        throw new Error("Backup format si sahihi.");
      }

      if (!confirmDelete("Restore itachukua nafasi ya data iliyopo. Endelea?")) {
        event.target.value = "";
        return;
      }

      db = imported;

      if (saveDatabase()) {
        showMessage("Backup imerejeshwa.");
      }
    } catch (error) {
      showMessage("Imeshindikana kurejesha backup: " + error.message);
    }

    event.target.value = "";
  });
}

/* =========================================================
   MUSTARA ASSISTANT
   Local rule-based assistant, not connected to external AI.
   ========================================================= */

function assistantReply(question) {
  const q = question.toLowerCase();

  if (q.includes("sales") || q.includes("mauzo")) {
    return "Jumla ya mauzo: " + money(totalSales()) +
      ". Malipo yaliyopokelewa: " + money(totalPayments());
  }

  if (q.includes("debt") || q.includes("deni")) {
    return "Madeni yaliyopo ni " + money(totalDebts()) + ".";
  }

  if (q.includes("profit") || q.includes("faida")) {
    return "Estimated profit ni " + money(estimatedProfit()) +
      ". Hii ni hesabu ya makadirio kabla ya gharama nyingine zisizorekodiwa.";
  }

  if (q.includes("stock") || q.includes("bidhaa")) {
    const low = db.products.filter(
      (p) => p.stock <= p.lowStockLimit
    );

    return low.length
      ? "Bidhaa zenye stock ndogo: " + low.map((p) => p.name).join(", ")
      : "Hakuna bidhaa yenye stock chini ya kiwango kilichowekwa.";
  }

  if (q.includes("customer") || q.includes("wateja")) {
    return "Una wateja " + db.customers.length +
      " waliosajiliwa kwenye CRM.";
  }

  if (q.includes("expense") || q.includes("matumizi")) {
    return "Jumla ya matumizi yaliyorekodiwa: " + money(totalExpenses());
  }

  return "Naweza kutoa taarifa kuhusu mauzo, wateja, madeni, faida, matumizi na stock. Uliza swali moja kati ya hayo.";
}

if ($("assistant-form")) {
  $("assistant-form").addEventListener("submit", (event) => {
    event.preventDefault();

    const question = value("assistant-input");
    if (!question) return;

    const messages = $("assistant-messages");
    if (!messages) return;

    const reply = assistantReply(question);

    messages.innerHTML += `
      <div class="user-message">
        <strong>You:</strong> ${escapeHTML(question)}
      </div>
      <div class="assistant-message">
        <strong>MUSTARA Assistant:</strong> ${escapeHTML(reply)}
      </div>
    `;

    setValue("assistant-input", "");
    messages.scrollTop = messages.scrollHeight;
  });
}

/* =========================================================
   SETTINGS RENDER
   ========================================================= */

function renderSettings() {
  setValue("settings-businessName", db.settings.businessName);
  setValue("settings-phone", db.settings.phone);
  setValue("settings-email", db.settings.email);
  setValue("settings-location", db.settings.location);
  setValue("settings-currency", db.settings.currency);
}

/* =========================================================
   RENDER ALL
   ========================================================= */

function renderAll() {
  renderDropdowns();
  renderCustomers();
  renderProducts();
  renderInventory();
  renderSales();
  renderFinance();
  renderExpenses();
  renderSuppliers();
  renderCampaigns();
  renderDashboard();
  renderReports();
  renderSettings();
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initializeApp() {
  if (sessionStorage.getItem(SESSION_KEY) === "demo") {
    if ($("login-screen")) $("login-screen").style.display = "none";
    if ($("main-app")) $("main-app").style.display = "block";
  } else {
    if ($("login-screen")) $("login-screen").style.display = "block";
    if ($("main-app")) $("main-app").style.display = "none";
  }

  if ($("expense-date") && !$("expense-date").value) {
    $("expense-date").value = today();
  }

  if ($("campaign-date") && !$("campaign-date").value) {
    $("campaign-date").value = today();
  }

  addSearchField("customers-list", "customer-search", "Search customers...");
  addSearchField("products-list", "product-search", "Search products...");

  renderAll();
}

initializeApp();

/* =========================================================
   END OF MUSTARA CRM
   ========================================================= */
