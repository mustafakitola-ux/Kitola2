
"use strict";

/* =========================================
   MUSTARA CRM - CORE APPLICATION
   ========================================= */

const DB_KEY = "mustara_crm_database_v1";
const SESSION_KEY = "mustara_crm_session";

const $ = (selector) => document.querySelector(selector);

const makeId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const today = () => new Date().toISOString().slice(0, 10);

const money = (amount) =>
  "TZS " + Number(amount || 0).toLocaleString("en-TZ");

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const emptyDatabase = () => ({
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
});

function loadDatabase() {
  try {
    const saved = localStorage.getItem(DB_KEY);
    if (!saved) return emptyDatabase();

    const data = JSON.parse(saved);
    const defaults = emptyDatabase();

    Object.keys(defaults).forEach(key => {
      if (data[key] === undefined || data[key] === null) {
        data[key] = defaults[key];
      }
    });

    return data;
  } catch (error) {
    console.error("Database loading error:", error);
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
    alert("Unable to save data. Check your device storage.");
    console.error(error);
    return false;
  }
}

function showMessage(message) {
  alert(message);
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function resetForm(form) {
  form.reset();
  const id = form.querySelector('[name="id"]');
  if (id) id.value = "";
}

function setForm(form, data) {
  Object.entries(data).forEach(([key, value]) => {
    const field = form.elements.namedItem(key);
    if (field) field.value = value ?? "";
  });
}

function getProduct(id) {
  return db.products.find(product => product.id === id);
}

function getCustomer(id) {
  return db.customers.find(customer => customer.id === id);
}

function getSupplier(id) {
  return db.suppliers.find(supplier => supplier.id === id);
}

function currentStock(product) {
  const movements = db.stockMovements
    .filter(item => item.productId === product.id)
    .reduce((total, item) => {
      if (item.type === "in") return total + Number(item.quantity);
      if (item.type === "out") return total - Number(item.quantity);
      if (item.type === "adjustment") return Number(item.quantity);
      return total;
    }, 0);

  return Number(product.openingStock || 0) + movements;
}

function totalSales() {
  return db.sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
}

function totalPayments() {
  const salePayments = db.sales.reduce(
    (sum, sale) => sum + Number(sale.amountPaid || 0), 0
  );

  const otherPayments = db.payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0), 0
  );

  return salePayments + otherPayments;
}

function totalDebts() {
  return db.sales.reduce(
    (sum, sale) => sum + Math.max(
      0,
      Number(sale.total || 0) - Number(sale.amountPaid || 0)
    ), 0
  );
}

function totalExpenses() {
  return db.expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  );
}

function totalCostOfGoods() {
  return db.sales.reduce((sum, sale) => {
    const product = getProduct(sale.productId);
    return sum + Number(sale.quantity || 0) *
      Number(product?.buyPrice || 0);
  }, 0);
}

/* =========================================
   LOGIN AND SESSION
   ========================================= */

function showApplication() {
  $("#login-screen").hidden = true;
  $("#main-app").hidden = false;
  $("#today-date").textContent = new Date().toLocaleDateString();
  showPage("dashboard");
  renderAll();
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  $("#main-app").hidden = true;
  $("#login-screen").hidden = false;
  $("#login-form").reset();
}

$("#login-form").addEventListener("submit", event => {
  event.preventDefault();

  const email = $("#login-email").value.trim();
  const password = $("#login-password").value;

  if (!email || !password) {
    $("#login-error").textContent = "Enter your email and password.";
    return;
  }

  // Temporary demonstration login only.
  // Replace with secure server-side authentication before real use.
  sessionStorage.setItem(SESSION_KEY, "demo");
  $("#login-error").textContent = "";
  showApplication();
});

$("#logout-btn").addEventListener("click", logout);

/* =========================================
   PAGE NAVIGATION
   ========================================= */

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(page => {
    page.hidden = page.id !== "page-" + pageName;
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });
}

$("#main-navigation").addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (!button) return;
  showPage(button.dataset.page);
});

/* =========================================
   CUSTOMER MANAGEMENT
   ========================================= */

$("#customer-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const id = data.id;

  delete data.id;

  if (id) {
    const customer = getCustomer(id);
    if (customer) Object.assign(customer, data);
  } else {
    db.customers.push({
      id: makeId(),
      createdAt: new Date().toISOString(),
      ...data
    });
  }

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Customer saved successfully.");
});

function renderCustomers() {
  const container = $("#customers-list");
  const search = ($("#customer-search").value || "").toLowerCase();

  const customers = db.customers.filter(customer =>
    [customer.name, customer.phone, customer.region, customer.district]
      .join(" ").toLowerCase().includes(search)
  );

  if (!customers.length) {
    container.innerHTML = '<p class="empty-state">No customers found.</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Phone</th>
          <th>Location</th>
          <th>Skin Type</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${customers.map(customer => `
          <tr>
            <td>${escapeHTML(customer.name)}</td>
            <td>${escapeHTML(customer.phone)}</td>
            <td>${escapeHTML(customer.area || customer.district || "")}</td>
            <td>${escapeHTML(customer.skinType)}</td>
            <td>${escapeHTML(customer.status)}</td>
            <td>
              <button class="secondary-btn" data-edit-customer="${customer.id}">Edit</button>
              <button class="danger-btn" data-delete-customer="${customer.id}">Delete</button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

$("#customer-search").addEventListener("input", renderCustomers);

$("#customers-list").addEventListener("click", event => {
  const edit = event.target.closest("[data-edit-customer]");
  const remove = event.target.closest("[data-delete-customer]");

  if (edit) {
    const customer = getCustomer(edit.dataset.editCustomer);
    if (customer) {
      setForm($("#customer-form"), customer);
      $("#page-customers").scrollIntoView();
    }
  }

  if (remove && confirm("Delete this customer?")) {
    db.customers = db.customers.filter(
      item => item.id !== remove.dataset.deleteCustomer
    );
    saveDatabase();
  }
});

/* =========================================
   PRODUCT MANAGEMENT
   ========================================= */

$("#product-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const id = data.id;

  delete data.id;

  data.buyPrice = Number(data.buyPrice || 0);
  data.sellPrice = Number(data.sellPrice || 0);
  data.openingStock = Number(data.openingStock || 0);
  data.lowStockLimit = Number(data.lowStockLimit || 0);

  if (id) {
    const product = getProduct(id);
    if (product) Object.assign(product, data);
  } else {
    db.products.push({
      id: makeId(),
      createdAt: new Date().toISOString(),
      ...data
    });
  }

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Product saved successfully.");
});

function renderProducts() {
  const container = $("#products-list");
  const search = ($("#product-search").value || "").toLowerCase();

  const products = db.products.filter(product =>
    [product.name, product.brand, product.category]
      .join(" ").toLowerCase().includes(search)
  );

  if (!products.length) {
    container.innerHTML = '<p class="empty-state">No products found.</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th>Brand</th>
          <th>Category</th>
          <th>Buy Price</th>
          <th>Sell Price</th>
          <th>Stock</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${products.map(product => `
          <tr>
            <td>${escapeHTML(product.name)}</td>
            <td>${escapeHTML(product.brand)}</td>
            <td>${escapeHTML(product.category)}</td>
            <td>${money(product.buyPrice)}</td>
            <td>${money(product.sellPrice)}</td>
            <td>${currentStock(product)}</td>
            <td>
              <button class="secondary-btn" data-edit-product="${product.id}">Edit</button>
              <button class="danger-btn" data-delete-product="${product.id}">Delete</button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

$("#product-search").addEventListener("input", renderProducts);

$("#products-list").addEventListener("click", event => {
  const edit = event.target.closest("[data-edit-product]");
  const remove = event.target.closest("[data-delete-product]");

  if (edit) {
    const product = getProduct(edit.dataset.editProduct);
    if (product) setForm($("#product-form"), product);
  }

  if (remove && confirm("Delete this product?")) {
    const id = remove.dataset.deleteProduct;
    const used = db.sales.some(sale => sale.productId === id);

    if (used) {
      showMessage("This product has sales records and cannot be deleted.");
      return;
    }

    db.products = db.products.filter(item => item.id !== id);
    saveDatabase();
  }
});

/* =========================================
   INVENTORY
   ========================================= */

$("#stock-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const product = getProduct(data.productId);
  const quantity = Number(data.quantity);

  if (!product || quantity <= 0) {
    showMessage("Select a product and enter a valid quantity.");
    return;
  }

  if (data.type === "out" && quantity > currentStock(product)) {
    showMessage("Not enough stock available.");
    return;
  }

  if (data.type === "adjustment" && quantity < 0) {
    showMessage("Stock adjustment cannot be negative.");
    return;
  }

  db.stockMovements.push({
    id: makeId(),
    productId: product.id,
    type: data.type,
    quantity,
    notes: data.notes,
    date: today()
  });

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Stock movement saved.");
});

function renderInventory() {
  $("#inventory-list").innerHTML = db.products.length
    ? `
      <table>
        <thead>
          <tr><th>Product</th><th>Available Stock</th><th>Stock Status</th></tr>
        </thead>
        <tbody>
          ${db.products.map(product => {
            const stock = currentStock(product);
            const low = stock <= Number(product.lowStockLimit || 0);
            return `
              <tr>
                <td>${escapeHTML(product.name)}</td>
                <td>${stock}</td>
                <td>${low ? '<span class="low-stock">Low stock</span>' : "Available"}</td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No products available.</p>';

  $("#stock-history").innerHTML = db.stockMovements.length
    ? `
      <table>
        <thead><tr><th>Date</th><th>Product</th><th>Type</th><th>Quantity</th><th>Notes</th></tr></thead>
        <tbody>
          ${[...db.stockMovements].reverse().map(item => `
            <tr>
              <td>${escapeHTML(item.date)}</td>
              <td>${escapeHTML(getProduct(item.productId)?.name || "Deleted product")}</td>
              <td>${escapeHTML(item.type)}</td>
              <td>${item.quantity}</td>
              <td>${escapeHTML(item.notes)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No stock movements recorded.</p>';
}

/* =========================================
   SALES / POS
   ========================================= */

$("#sale-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const product = getProduct(data.productId);
  const quantity = Number(data.quantity);
  const discount = Number(data.discount || 0);
  const amountPaid = Number(data.amountPaid || 0);

  if (!product || quantity <= 0) {
    showMessage("Select a valid product and quantity.");
    return;
  }

  if (quantity > currentStock(product)) {
    showMessage("Insufficient stock.");
    return;
  }

  const subtotal = product.sellPrice * quantity;
  const total = subtotal - discount;

  if (discount < 0 || total < 0 || amountPaid < 0 || amountPaid > total) {
    showMessage("Check discount and payment amounts.");
    return;
  }

  const sale = {
    id: makeId(),
    customerId: data.customerId,
    productId: product.id,
    productName: product.name,
    quantity,
    unitPrice: product.sellPrice,
    subtotal,
    discount,
    total,
    amountPaid,
    paymentMethod: data.paymentMethod,
    notes: data.notes,
    date: today()
  };

  db.sales.push(sale);

  db.stockMovements.push({
    id: makeId(),
    productId: product.id,
    type: "out",
    quantity,
    notes: "Sale " + sale.id,
    date: today()
  });

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Sale recorded successfully.");
});

function renderSales() {
  $("#sales-list").innerHTML = db.sales.length
    ? `
      <table>
        <thead>
          <tr>
            <th>Date</th><th>Product</th><th>Customer</th>
            <th>Quantity</th><th>Total</th><th>Paid</th><th>Balance</th>
          </tr>
        </thead>
        <tbody>
          ${[...db.sales].reverse().map(sale => `
            <tr>
              <td>${escapeHTML(sale.date)}</td>
              <td>${escapeHTML(sale.productName)}</td>
              <td>${escapeHTML(getCustomer(sale.customerId)?.name || "Walk-in")}</td>
              <td>${sale.quantity}</td>
              <td>${money(sale.total)}</td>
              <td>${money(sale.amountPaid)}</td>
              <td>${money(sale.total - sale.amountPaid)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No sales recorded.</p>';
}

/* =========================================
   CUSTOMER PAYMENTS
   ========================================= */

$("#payment-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const amount = Number(data.amount);

  if (!getCustomer(data.customerId) || amount <= 0) {
    showMessage("Select a customer and enter a valid amount.");
    return;
  }

  db.payments.push({
    id: makeId(),
    customerId: data.customerId,
    amount,
    method: data.method,
    notes: data.notes,
    date: today()
  });

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Payment recorded.");
});

function renderPayments() {
  $("#payments-list").innerHTML = db.payments.length
    ? `
      <table>
        <thead><tr><th>Date</th><th>Customer</th><th>Amount</th><th>Method</th><th>Notes</th></tr></thead>
        <tbody>
          ${[...db.payments].reverse().map(payment => `
            <tr>
              <td>${escapeHTML(payment.date)}</td>
              <td>${escapeHTML(getCustomer(payment.customerId)?.name || "Unknown")}</td>
              <td>${money(payment.amount)}</td>
              <td>${escapeHTML(payment.method)}</td>
              <td>${escapeHTML(payment.notes)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No payments recorded.</p>';
}

/* =========================================
   EXPENSE MANAGEMENT
   ========================================= */

$("#expense-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const id = data.id;

  data.amount = Number(data.amount);

  if (data.amount <= 0) {
    showMessage("Enter a valid expense amount.");
    return;
  }

  if (id) {
    const expense = db.expenses.find(item => item.id === id);
    if (expense) Object.assign(expense, data);
  } else {
    db.expenses.push({
      id: makeId(),
      ...data
    });
  }

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Expense saved successfully.");
});

function renderExpenses() {
  $("#expenses-list").innerHTML = db.expenses.length
    ? `
      <table>
        <thead>
          <tr><th>Date</th><th>Title</th><th>Category</th><th>Amount</th><th>Method</th><th>Notes</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${[...db.expenses].reverse().map(expense => `
            <tr>
              <td>${escapeHTML(expense.date)}</td>
              <td>${escapeHTML(expense.title)}</td>
              <td>${escapeHTML(expense.category)}</td>
              <td>${money(expense.amount)}</td>
              <td>${escapeHTML(expense.method)}</td>
              <td>${escapeHTML(expense.notes)}</td>
              <td>
                <button class="secondary-btn" data-edit-expense="${expense.id}">Edit</button>
                <button class="danger-btn" data-delete-expense="${expense.id}">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No expenses recorded.</p>';
}

$("#expenses-list").addEventListener("click", event => {
  const edit = event.target.closest("[data-edit-expense]");
  const remove = event.target.closest("[data-delete-expense]");

  if (edit) {
    const expense = db.expenses.find(item => item.id === edit.dataset.editExpense);
    if (expense) setForm($("#expense-form"), expense);
  }

  if (remove && confirm("Delete this expense?")) {
    db.expenses = db.expenses.filter(
      item => item.id !== remove.dataset.deleteExpense
    );
    saveDatabase();
  }
});

/* =========================================
   SUPPLIERS
   ========================================= */

$("#supplier-form").addEventListener("submit", event => {
  event.preventDefault();

  const data = formData(event.currentTarget);
  const id = data.id;
  delete data.id;

  if (id) {
    const supplier = getSupplier(id);
    if (supplier) Object.assign(supplier, data);
  } else {
    db.suppliers.push({ id: makeId(), ...data });
  }

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Supplier saved.");
});

function renderSuppliers() {
  $("#suppliers-list").innerHTML = db.suppliers.length
    ? `
      <table>
        <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Location</th><th>Products</th><th>Actions</th></tr></thead>
        <tbody>
          ${db.suppliers.map(supplier => `
            <tr>
              <td>${escapeHTML(supplier.name)}</td>
              <td>${escapeHTML(supplier.phone)}</td>
              <td>${escapeHTML(supplier.email)}</td>
              <td>${escapeHTML(supplier.location)}</td>
              <td>${escapeHTML(supplier.products)}</td>
              <td>
                <button class="secondary-btn" data-edit-supplier="${supplier.id}">Edit</button>
                <button class="danger-btn" data-delete-supplier="${supplier.id}">Delete</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No suppliers recorded.</p>';
}

$("#suppliers-list").addEventListener("click", event => {
  const edit = event.target.closest("[data-edit-supplier]");
  const remove = event.target.closest("[data-delete-supplier]");

  if (edit) {
    const supplier = getSupplier(edit.dataset.editSupplier);
    if (supplier) setForm($("#supplier-form"), supplier);
  }

  if (remove && confirm("Delete this supplier?")) {
    db.suppliers = db.suppliers.filter(
      item => item.id !== remove.dataset.deleteSupplier
    );
    saveDatabase();
  }
});

/* =========================================
   MARKETING
   ========================================= */

$("#campaign-form").addEventListener("submit", event => {
  event.preventDefault();

  db.campaigns.push({
    id: makeId(),
    ...formData(event.currentTarget)
  });

  resetForm(event.currentTarget);
  saveDatabase();
  showMessage("Campaign saved.");
});

function renderMarketing() {
  $("#campaigns-list").innerHTML = db.campaigns.length
    ? `
      <table>
        <thead><tr><th>Campaign</th><th>Segment</th><th>Date</th><th>Notes</th></tr></thead>
        <tbody>
          ${db.campaigns.map(campaign => `
            <tr>
              <td>${escapeHTML(campaign.name)}</td>
              <td>${escapeHTML(campaign.segment)}</td>
              <td>${escapeHTML(campaign.date)}</td>
              <td>${escapeHTML(campaign.notes)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `
    : '<p class="empty-state">No campaigns recorded.</p>';

  const followUps = db.customers.filter(customer =>
    customer.status === "Inactive" || customer.status === "New"
  );

  $("#follow-up-list").innerHTML = followUps.length
    ? `
      <ul>
        ${followUps.map(customer => `
          <li>${escapeHTML(customer.name)} — ${escapeHTML(customer.phone)}
          (${escapeHTML(customer.status)})</li>
        `).join("")}
      </ul>
    `
    : '<p class="empty-state">No customers currently need follow-up.</p>';
}

/* =========================================
   SETTINGS
   ========================================= */

$("#settings-form").addEventListener("submit", event => {
  event.preventDefault();
  db.settings = formData(event.currentTarget);
  saveDatabase();
  showMessage("Settings saved.");
});

function renderSettings() {
  setForm($("#settings-form"), db.settings);
}

/* =========================================
   DROPDOWN LISTS
   ========================================= */

function fillSelect(selector, items, labelFunction, firstLabel) {
  const select = $(selector);
  if (!select) return;

  const previousValue = select.value;

  select.innerHTML = `<option value="">${escapeHTML(firstLabel)}</option>` +
    items.map(item => `
      <option value="${escapeHTML(item.id)}">${escapeHTML(labelFunction(item))}</option>
    `).join("");

  if (items.some(item => item.id === previousValue)) {
    select.value = previousValue;
  }
}

function renderSelects() {
  fillSelect("#product-supplier", db.suppliers,
    supplier => supplier.name, "Select Supplier");

  fillSelect("#stock-product", db.products,
    product => product.name, "Select Product");

  fillSelect("#sale-product", db.products,
    product => product.name, "Select Product");

  fillSelect("#sale-customer", db.customers,
    customer => customer.name, "Walk-in Customer");

  fillSelect("#payment-customer", db.customers,
    customer => customer.name, "Select Customer");
}

/* =========================================
   DASHBOARD
   ========================================= */

function renderDashboard() {
  const salesToday = db.sales
    .filter(sale => sale.date === today())
    .reduce((sum, sale) => sum + Number(sale.total), 0);

  const expensesToday = db.expenses
    .filter(expense => expense.date === today())
    .reduce((sum, expense) => sum + Number(expense.amount), 0);

  $("#stat-customers").textContent = db.customers.length;
  $("#stat-products").textContent = db.products.length;
  $("#stat-sales").textContent = money(salesToday);
  $("#stat-expenses").textContent = money(expensesToday);
  $("#stat-debts").textContent = money(totalDebts());

  const estimatedProfit = totalSales() - totalCostOfGoods() - totalExpenses();
  $("#stat-profit").textContent = money(estimatedProfit);

  $("#dashboard-recent-sales").innerHTML = db.sales.length
    ? db.sales.slice(-5).reverse().map(sale => `
        <p>${escapeHTML(sale.date)} — ${escapeHTML(sale.productName)} —
        ${money(sale.total)}</p>
      `).join("")
    : '<p class="empty-state">No sales yet.</p>';

  const lowStock = db.products.filter(product =>
    currentStock(product) <= Number(product.lowStockLimit || 0)
  );

  $("#dashboard-low-stock").innerHTML = lowStock.length
    ? lowStock.map(product => `
        <p class="low-stock">${escapeHTML(product.name)}:
        ${currentStock(product)} remaining</p>
      `).join("")
    : '<p class="empty-state">No low-stock alerts.</p>';
}

/* =========================================
   FINANCE
   ========================================= */

function renderFinance() {
  $("#finance-revenue").textContent = money(totalSales());
  $("#finance-payments").textContent = money(totalPayments());
  $("#finance-debts").textContent = money(totalDebts());
  $("#finance-expenses").textContent = money(totalExpenses());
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
  link.click();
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
      "payments", "expenses", "stockMovements", "campaigns", "settings"
    ];

    if (!imported || required.some(key => !Array.isArray(imported[key]) && key !== "settings")
      || typeof imported.settings !== "object") {
      throw new Error("Invalid backup structure.");
    }

    db = imported;
    saveDatabase();
    showMessage("Backup restored.");
  } catch (error) {
    showMessage("Backup could not be restored: " + error.message);
  }

  event.target.value = "";
});

/* =========================================
   AI ASSISTANT - LOCAL DEMONSTRATION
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
    "MUSTARA Assistant: I can currently provide basic business summaries only. " +
    "Live AI connection has not been configured. Total customers: " +
    db.customers.length + ". Total products: " + db.products.length +
    ". Total recorded sales: " + money(totalSales()) + ".";

  messages.appendChild(reply);
  input.value = "";
  messages.scrollTop = messages.scrollHeight;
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

/* =========================================
   APPLICATION START
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {
  $("#expense-form").elements.namedItem("date").value = today();

  if (sessionStorage.getItem(SESSION_KEY) === "demo") {
    showApplication();
  } else {
    $("#main-app").hidden = true;
    $("#login-screen").hidden = false;
  }

  renderAll();
});
