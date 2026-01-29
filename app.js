/* =========================================================
   Utility Payments UI Demo (Templates + Auto-pay)
   UPDATED:
   - Templates (payee.html): validation moved to "შენახვა" button
   - AutoPays (auto.html):
     * Added Edit + Delete (like templates)
     * Removed "Pay" concept (autopay executes automatically)
     * On create success -> Active turns ON automatically
     * In Edit modal user can toggle Active on/off
   - Visual theme changes handled in style.css
   - Modal scroll behavior fixed in style.css (max-height + body scroll)
   ========================================================= */

const STORAGE_KEYS = {
  templates: "baFinal.templates.v1",
  autopays: "baFinal.autopays.v1",
  settings: "baFinal.settings.v1"
};

// კატეგორიები/პროვაიდერები (დემოსთვის)
const CATEGORIES = [
  { id: "electricity", name: "ელექტროენერგია" },
  { id: "gas", name: "გაზი" },
  { id: "water", name: "წყალი" },
  { id: "internet_tv", name: "ინტერნეტი / TV" }
];

const PROVIDERS_BY_CATEGORY = {
  electricity: [
    { id: "telasi", name: "თელასი", logo: "⚡" },
    { id: "energo_pro", name: "ენერგო პრო", logo: "🔌" }
  ],
  gas: [{ id: "kaztransgaz", name: "ყაზტრანსგაზ", logo: "🔥" }],
  water: [{ id: "gwp", name: "GWP (წყალი)", logo: "💧" }],
  internet_tv: [
    { id: "magti", name: "მაგთი", logo: "📶" },
    { id: "silknet", name: "სილქნეტი", logo: "📺" }
  ]
};

// ანგარიშები (დემოსთვის)
const ACCOUNTS = [
  { id: "acc_1", name: "მიმდინარე ანგარიში •••• 1204", balance: 250.0 },
  { id: "acc_2", name: "საბარათე ანგარიში •••• 8891", balance: 35.0 }
];

function $(id) {
  return document.getElementById(id);
}
function page() {
  return document.documentElement.dataset.page || "";
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function maskSubscriber(sn) {
  const s = String(sn || "");
  if (s.length <= 4) return "••••";
  const last = s.slice(-4);
  return `•••• ${last}`;
}

/* -------------------- Toast -------------------- */
function toast(type, msg) {
  const host = $("toastHost");
  if (!host) return alert(msg);
  const el = document.createElement("div");
  el.className = `toast ${type || ""}`;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* -------------------- Provider availability settings (demo) -------------------- */
function getSettings() {
  return loadJSON(STORAGE_KEYS.settings, { forceProviderDown: false });
}
function setSettings(next) {
  saveJSON(STORAGE_KEYS.settings, next);
}

/* -------------------- Mock API --------------------
   ValidateSubscriber(providerId, subscriberNumber)
   Success: subscriber exists
   Error: subscriber doesn't exist / invalid
   Provider unavailable: 502/503/504/429 or timeout/network error
--------------------------------------------------- */
function randomDelay(min = 250, max = 700) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shouldForceProviderDown() {
  const s = getSettings();
  return !!s.forceProviderDown;
}

async function ValidateSubscriber(providerId, subscriberNumber) {
  // simulate network delay
  await new Promise((r) => setTimeout(r, randomDelay()));

  // provider down simulation
  if (shouldForceProviderDown()) {
    const codes = [502, 503, 504, 429];
    const code = codes[Math.floor(Math.random() * codes.length)];
    return { ok: false, kind: "provider_unavailable", http: code };
  }

  // simulate occasional timeout/network error (small chance)
  if (Math.random() < 0.06) {
    return { ok: false, kind: "timeout_network" };
  }

  // validation rules (demo):
  const sn = String(subscriberNumber || "").trim();
  if (!sn || sn.length < 5) return { ok: false, kind: "invalid_subscriber" };
  if (!/^\d+$/.test(sn)) return { ok: false, kind: "invalid_subscriber" };

  // "not found" rule demo: if ends with 0 or 99 => not found
  if (sn.endsWith("0") || sn.endsWith("99")) {
    return { ok: false, kind: "not_found" };
  }

  // success demo payload
  const fakeName = `აბონენტი #${sn.slice(-4)}`;
  const status = "Active";
  return { ok: true, data: { name: fakeName, status } };
}

function providerUnavailableMessage() {
  return "სერვისი დროებით მიუწვდომელია, სცადეთ მოგვიანებით";
}

/* -------------------- Templates storage -------------------- */
function getTemplates() {
  return loadJSON(STORAGE_KEYS.templates, []);
}
function setTemplates(list) {
  saveJSON(STORAGE_KEYS.templates, list);
}

/* -------------------- AutoPays storage -------------------- */
function getAutopays() {
  return loadJSON(STORAGE_KEYS.autopays, []);
}
function setAutopays(list) {
  saveJSON(STORAGE_KEYS.autopays, list);
}

/* -------------------- Common helpers -------------------- */
function fillCategories(selectEl) {
  selectEl.innerHTML =
    `<option value="">აირჩიე კატეგორია</option>` +
    CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
}

function fillProviders(selectEl, categoryId) {
  const list = PROVIDERS_BY_CATEGORY[categoryId] || [];
  selectEl.innerHTML =
    `<option value="">აირჩიე პროვაიდერი</option>` +
    list.map((p) => `<option value="${p.id}">${p.name}</option>`).join("");
  selectEl.disabled = list.length === 0;
}

function providerById(categoryId, providerId) {
  const list = PROVIDERS_BY_CATEGORY[categoryId] || [];
  return list.find((p) => p.id === providerId) || null;
}

function categoryName(categoryId) {
  return CATEGORIES.find((c) => c.id === categoryId)?.name || categoryId;
}

function accountName(accountId) {
  return ACCOUNTS.find((a) => a.id === accountId)?.name || accountId;
}

function openModal(backdropEl, modalEl) {
  backdropEl.classList.remove("hidden");
  modalEl.classList.remove("hidden");
  backdropEl.setAttribute("aria-hidden", "false");
}
function closeModal(backdropEl, modalEl) {
  modalEl.classList.add("hidden");
  backdropEl.classList.add("hidden");
  backdropEl.setAttribute("aria-hidden", "true");
}

/* =========================================================
   INDEX page
   ========================================================= */
function initIndex() {
  const force = $("forceProviderDown");
  if (force) {
    const s = getSettings();
    force.checked = !!s.forceProviderDown;
    force.addEventListener("change", () => {
      setSettings({ ...getSettings(), forceProviderDown: force.checked });
      toast(
        "warning",
        force.checked
          ? "Provider Unavailable ჩართულია (demo)"
          : "Provider Unavailable გამორთულია (demo)"
      );
    });
  }
}

/* =========================================================
   TEMPLATES page (payee.html)
   UPDATED: Validate happens on Save
   ========================================================= */
function initTemplates() {
  const grid = $("templatesGrid");
  const btnCreate = $("btnCreateTemplate");

  const modal = $("templateModal");
  const backdrop = $("templateModalBackdrop");
  const closeBtn = $("templateModalClose");
  const cancelBtn = $("tplCancelBtn");
  const saveBtn = $("tplSaveBtn");

  const nameEl = $("tplName");
  const catEl = $("tplCategory");
  const provEl = $("tplProvider");
  const subEl = $("tplSubscriber");

  const fixedToggle = $("tplFixedToggle");
  const fixedAmount = $("tplFixedAmount");
  const statusBox = $("tplStatusBox");

  const payBackdrop = $("payModalBackdrop");
  const payModal = $("payModal");
  const payClose = $("payModalClose");
  const payCancel = $("payCancelBtn");
  const payBtn = $("payBtn");
  const payAmount = $("payAmount");
  const payStatusBox = $("payStatusBox");
  const payTplName = $("payTplName");
  const payTplProvider = $("payTplProvider");
  const payTplSubscriberMask = $("payTplSubscriberMask");

  let mode = "create"; // create | edit
  let editingId = null;
  let payingTemplateId = null;

  fillCategories(catEl);

  function setSubscriberError(msg) {
    const fieldWrap = subEl?.closest(".field");
    if (fieldWrap) fieldWrap.classList.add("field-error");

    statusBox.className = "status-box danger";
    statusBox.textContent = msg;
    statusBox.classList.remove("hidden");
  }

  function clearSubscriberError() {
    const fieldWrap = subEl?.closest(".field");
    if (fieldWrap) fieldWrap.classList.remove("field-error");
  }

  function resetTemplateModal() {
    mode = "create";
    editingId = null;

    $("templateModalTitle").textContent = "შაბლონის შექმნა";
    nameEl.value = "";
    catEl.value = "";
    provEl.value = "";
    provEl.disabled = true;
    subEl.value = "";

    fixedToggle.checked = false;
    fixedAmount.value = "";
    fixedAmount.disabled = true;

    statusBox.className = "status-box hidden";
    statusBox.textContent = "";

    clearSubscriberError();
    updateTemplateUIState();
  }

  function updateTemplateUIState() {
    const requiredOk =
      String(nameEl.value || "").trim().length > 0 &&
      !!catEl.value &&
      !!provEl.value &&
      String(subEl.value || "").trim().length > 0;

    // Save enabled when required fields are filled.
    saveBtn.disabled = !requiredOk;
  }

  function openCreate() {
    resetTemplateModal();
    openModal(backdrop, modal);
    updateTemplateUIState();
  }

  function openEdit(template) {
    resetTemplateModal();
    mode = "edit";
    editingId = template.id;
    $("templateModalTitle").textContent = "შაბლონის რედაქტირება";

    nameEl.value = template.name;
    catEl.value = template.categoryId;
    fillProviders(provEl, template.categoryId);
    provEl.value = template.providerId;
    subEl.value = template.subscriberNumber;

    fixedToggle.checked = !!template.fixedEnabled;
    fixedAmount.disabled = !fixedToggle.checked;
    fixedAmount.value = template.fixedEnabled ? template.fixedAmount ?? "" : "";

    if (template.subscriberData) {
      statusBox.className = "status-box success";
      statusBox.textContent = `Success — ${template.subscriberData.name} (${template.subscriberData.status})`;
      statusBox.classList.remove("hidden");
    } else {
      statusBox.className = "status-box hidden";
      statusBox.textContent = "";
    }

    clearSubscriberError();
    openModal(backdrop, modal);
    updateTemplateUIState();
  }

  function renderTemplates() {
    const list = getTemplates();
    if (list.length === 0) {
      grid.innerHTML = `
        <div class="card" style="grid-column: 1 / -1;">
          <div class="card-title">შაბლონები ჯერ არ გაქვს</div>
          <div class="card-subtitle">დააჭირე „შაბლონის შექმნა“-ს და დაამატე პირველი შაბლონი.</div>
        </div>
      `;
      return;
    }

    function getLastDayOfMonth(year, monthIndex0to11) {
      return new Date(year, monthIndex0to11 + 1, 0).getDate();
    }

    function resolveExecutionDay(year, monthIndex0to11, selectedDay) {
      const lastDay = getLastDayOfMonth(year, monthIndex0to11);
      return Math.min(selectedDay, lastDay);
    }


    grid.innerHTML = list
      .map((t) => {
        const p = providerById(t.categoryId, t.providerId);
        const provName = p?.name || t.providerId;
        const logo = p?.logo || "🏷️";

        return `
          <div class="card template-card" data-id="${t.id}">
            <div class="card-actions">
              <button class="kebab tpl-menu-btn" data-id="${t.id}" aria-label="menu">⋯</button>
              <div class="menu hidden" id="tplMenu_${t.id}">
                <button class="tpl-edit" data-id="${t.id}">რედაქტირება</button>
                <button class="tpl-del danger" data-id="${t.id}">წაშლა</button>
              </div>
            </div>

            <div class="row between">
              <div class="card-title">${escapeHtml(t.name)}</div>
            </div>

            <div class="row gap mt-8">
              <div class="provider-logo">${logo}</div>
              <div class="stack">
                <div class="muted small">${escapeHtml(categoryName(t.categoryId))} • ${escapeHtml(provName)}</div>
                <div class="small">აბონენტი: ${escapeHtml(maskSubscriber(t.subscriberNumber))}</div>
              </div>
            </div>

            <div class="row gap mt-8 tpl-pay-row">
              <button class="btn primary tpl-pay" data-id="${t.id}">გადახდა</button>
            </div>
          </div>
        `;
      })
      .join("");


    // EDIT (from menu)
    grid.querySelectorAll(".tpl-edit").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const t = getTemplates().find((x) => x.id === id);
        if (t) openEdit(t);
      });
    });

    // PAY
    grid.querySelectorAll(".tpl-pay").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const t = getTemplates().find((x) => x.id === id);
        if (t) openPayModal(t);
      });
    });

    // DELETE (from menu)
    grid.querySelectorAll(".tpl-del").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;

        const list = getTemplates();
        const t = list.find((x) => x.id === id);
        if (!t) return;

        const ok = confirm(`დარწმუნებული ხარ რომ გინდა შაბლონის წაშლა?\n\n${t.name}`);
        if (!ok) return;

        setTemplates(list.filter((x) => x.id !== id));
        toast("warning", "შაბლონი წაიშალა");
        renderTemplates();
      });
    });

    // MENU toggle (⋯)
    grid.querySelectorAll(".tpl-menu-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;

        // close other menus first
        grid.querySelectorAll(".menu").forEach((m) => m.classList.add("hidden"));

        const menu = document.getElementById(`tplMenu_${id}`);
        if (menu) menu.classList.toggle("hidden");
      });
    });

    // close menu on outside click
    document.addEventListener("click", () => {
      grid.querySelectorAll(".menu").forEach((m) => m.classList.add("hidden"));
    });
  }

  function openPayModal(tpl) {
    payingTemplateId = tpl.id;
    payTplName.textContent = tpl.name;
    const p = providerById(tpl.categoryId, tpl.providerId);
    payTplProvider.textContent = p?.name || tpl.providerId;
    payTplSubscriberMask.textContent = maskSubscriber(tpl.subscriberNumber);

    payStatusBox.className = "status-box hidden";
    payStatusBox.textContent = "";
    payAmount.value = "";

    if (tpl.fixedEnabled && Number(tpl.fixedAmount) > 0) {
      payAmount.value = String(Number(tpl.fixedAmount));
    }

    openModal(payBackdrop, payModal);
    updatePayState(); // <- გახსნისას თვითონ შეამოწმებს amount-ს და სწორად ჩართავს/გამორთავს
  }

  function closePay() {
    closeModal(payBackdrop, payModal);
    payingTemplateId = null;
  }

  function updatePayState() {
    const amount = Number(payAmount.value);
    payBtn.disabled = !(amount > 0);
  }



  async function doPay() {
    const amount = Number(payAmount.value);
    if (!(amount > 0)) {
      payStatusBox.className = "status-box danger";
      payStatusBox.textContent = "თანხა უნდა იყოს 0-ზე მეტი";
      payStatusBox.classList.remove("hidden");
      return;
    }

    payStatusBox.className = "status-box";
    payStatusBox.textContent = "გადახდა მიმდინარეობს...";
    payStatusBox.classList.remove("hidden");

    const tpl = getTemplates().find((x) => x.id === payingTemplateId);
    const res = await ValidateSubscriber(tpl.providerId, tpl.subscriberNumber);

    if (!res.ok && (res.kind === "provider_unavailable" || res.kind === "timeout_network")) {
      payStatusBox.className = "status-box warning";
      payStatusBox.textContent = "გადახდა ვერ შესრულდა — სერვისი დროებით მიუწვდომელია";
      return;
    }

    payStatusBox.className = "status-box success";
    payStatusBox.textContent = "გადახდა წარმატებით შესრულდა";
    toast("success", "გადახდა წარმატებით შესრულდა");

    setTimeout(() => closePay(), 900);
  }

  btnCreate.addEventListener("click", openCreate);
  closeBtn.addEventListener("click", () => closeModal(backdrop, modal));
  cancelBtn.addEventListener("click", () => closeModal(backdrop, modal));
  backdrop.addEventListener("click", () => closeModal(backdrop, modal));

  catEl.addEventListener("change", () => {
    fillProviders(provEl, catEl.value);
    statusBox.className = "status-box hidden";
    statusBox.textContent = "";
    clearSubscriberError();
    updateTemplateUIState();
  });

  provEl.addEventListener("change", () => {
    statusBox.className = "status-box hidden";
    statusBox.textContent = "";
    clearSubscriberError();
    updateTemplateUIState();
  });

  [nameEl, subEl].forEach((el) =>
    el.addEventListener("input", () => {
      if (el === subEl) {
        clearSubscriberError();
        statusBox.className = "status-box hidden";
        statusBox.textContent = "";
      }
      updateTemplateUIState();
    })
  );

  fixedToggle.addEventListener("change", () => {
    fixedAmount.disabled = !fixedToggle.checked;
    updateTemplateUIState();
  });

  saveBtn.addEventListener("click", async () => {
    clearSubscriberError();

    const requiredOk =
      String(nameEl.value || "").trim().length > 0 &&
      !!catEl.value &&
      !!provEl.value &&
      String(subEl.value || "").trim().length > 0;

    if (!requiredOk) {
      toast("warning", "შეავსე სავალდებულო ველები");
      updateTemplateUIState();
      return;
    }

    saveBtn.disabled = true;

    statusBox.className = "status-box";
    statusBox.textContent = "დადასტურება მიმდინარეობს...";
    statusBox.classList.remove("hidden");

    const res = await ValidateSubscriber(provEl.value, subEl.value);

    updateTemplateUIState();

    if (!res.ok) {
      if (res.kind === "provider_unavailable" || res.kind === "timeout_network") {
        statusBox.className = "status-box warning";
        statusBox.textContent = providerUnavailableMessage();
        statusBox.classList.remove("hidden");
        return;
      }

      setSubscriberError("აბონენტი არ არსებობს / არასწორია");
      return;
    }

    statusBox.className = "status-box success";
    statusBox.textContent = `Success — ${res.data.name} (${res.data.status})`;
    statusBox.classList.remove("hidden");

    const list = getTemplates();

    const template = {
      id: editingId || uid("tpl"),
      name: String(nameEl.value).trim(),
      categoryId: catEl.value,
      providerId: provEl.value,
      subscriberNumber: String(subEl.value).trim(),
      fixedEnabled: !!fixedToggle.checked,
      fixedAmount: fixedToggle.checked ? Number(fixedAmount.value || 0) : null,
      subscriberData: res.data,
      active: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    if (mode === "edit") {
      const idx = list.findIndex((x) => x.id === editingId);
      if (idx >= 0) list[idx] = { ...list[idx], ...template, updatedAt: Date.now() };
    } else {
      list.unshift(template);
    }

    setTemplates(list);
    toast("success", "შაბლონი შენახულია");
    closeModal(backdrop, modal);
    renderTemplates();
  });

  payClose.addEventListener("click", closePay);
  payCancel.addEventListener("click", closePay);
  payBackdrop.addEventListener("click", closePay);
  payAmount.addEventListener("input", updatePayState);
  payBtn.addEventListener("click", doPay);

  renderTemplates();
  updateTemplateUIState();
}

/* =========================================================
   AUTOPAYS page (auto.html)
   UPDATED: edit + delete + active default ON on create success
   ========================================================= */
function initAutopays() {
  const grid = $("autosGrid");
  const btnCreate = $("btnCreateAuto");

  const modal = $("autoModal");
  const backdrop = $("autoModalBackdrop");
  const closeBtn = $("autoModalClose");
  const cancelBtn = $("autoCancelBtn");
  const saveBtn = $("autoSaveBtn");

  const nameEl = $("autoName");
  const accountEl = $("autoAccount");
  const catEl = $("autoCategory");
  const provEl = $("autoProvider");
  const subEl = $("autoSubscriber");

  const segBill = $("autoAmountBill");
  const segFixed = $("autoAmountFixed");
  const fixedAmount = $("autoFixedAmount");

  const dayEl = $("autoDay");
  const timeEl = $("autoTime");

  const statusBox = $("autoStatusBox");
  const enabledToggle = $("autoEnabledToggle");

  let mode = "create"; // create | edit
  let editingId = null;
  let amountMode = "bill";
  let dayHasError = false;




  function setSubscriberError(msg) {
    const wrap = subEl.closest(".field");
    if (wrap) wrap.classList.add("field-error");

    statusBox.className = "status-box danger";
    statusBox.textContent = msg;
    statusBox.classList.remove("hidden");
  }

  function clearSubscriberError() {
    const wrap = subEl.closest(".field");
    if (wrap) wrap.classList.remove("field-error");
  }

  function setDayError(msg) {
  const wrap = dayEl.closest(".field");
  if (wrap) wrap.classList.add("field-error");

  statusBox.className = "status-box danger";
  statusBox.textContent = msg;
  statusBox.classList.remove("hidden");
  
  dayHasError = true;
}

function clearDayError() {
  const wrap = dayEl.closest(".field");
  if (wrap) wrap.classList.remove("field-error");

  dayHasError = false;
}

  function fillAccounts() {
    accountEl.innerHTML =
      `<option value="">აირჩიე ანგარიში</option>` +
      ACCOUNTS.map((a) => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join("");
  }

  function setAmountMode(modeNext) {
    amountMode = modeNext;
    const isFixed = amountMode === "fixed";

    segBill.classList.toggle("active", !isFixed);
    segFixed.classList.toggle("active", isFixed);

    fixedAmount.disabled = !isFixed;

    if (!isFixed) fixedAmount.value = "";
    updateUIState();
  }

  function resetModal() {
    mode = "create";
    editingId = null;
    amountMode = "bill";

    $("autoModalTitle").textContent = "ავტომატურის შექმნა";

    nameEl.value = "";
    fillAccounts();
    accountEl.value = "";

    fillCategories(catEl);
    catEl.value = "";
    provEl.innerHTML = `<option value="">აირჩიე პროვაიდერი</option>`;
    provEl.disabled = true;

    subEl.value = "";

    setAmountMode("bill");
    fixedAmount.value = "";

    dayEl.value = "";
    timeEl.value = "";

    document.querySelectorAll('input[name="insFunds"]').forEach((r) => {
      r.checked = r.value === "dont_pay";
    });

    // UX: create mode shows toggle ON by default (and success creation always forces active=true anyway)
    enabledToggle.checked = true;

    statusBox.className = "status-box hidden";
    statusBox.textContent = "";
    clearSubscriberError();

    updateUIState();
  }

  function openEdit(item) {
    mode = "edit";
    editingId = item.id;

    $("autoModalTitle").textContent = "ავტომატურის რედაქტირება";

    nameEl.value = item.name || "";
    fillAccounts();
    accountEl.value = item.accountId || "";

    fillCategories(catEl);
    catEl.value = item.categoryId || "";
    fillProviders(provEl, catEl.value);
    provEl.value = item.providerId || "";
    provEl.disabled = false;

    subEl.value = item.subscriberNumber || "";

    setAmountMode(item.amountMode === "fixed" ? "fixed" : "bill");
    fixedAmount.value = item.amountMode === "fixed" ? String(item.fixedAmount ?? "") : "";

    dayEl.value = item.scheduleDay ?? "";
    timeEl.value = item.scheduleTime ?? "";

    document.querySelectorAll('input[name="insFunds"]').forEach((r) => {
      r.checked = r.value === (item.insufficientFundsMode || "dont_pay");
    });

    enabledToggle.checked = !!item.active;

    if (item.subscriberData) {
      statusBox.className = "status-box success";
      statusBox.textContent = `Success — ${item.subscriberData.name} (${item.subscriberData.status})`;
      statusBox.classList.remove("hidden");
    } else {
      statusBox.className = "status-box hidden";
      statusBox.textContent = "";
    }

    clearSubscriberError();
    updateUIState();
    openModal(backdrop, modal);
  }

  function updateUIState() {
    const requiredOk =
      nameEl.value.trim() &&
      accountEl.value &&
      catEl.value &&
      provEl.value &&
      subEl.value.trim() &&
      Number(dayEl.value) >= 1 &&
      Number(dayEl.value) <= 28 &&
      timeEl.value;

    const fixedOk = amountMode !== "fixed" || Number(fixedAmount.value) > 0;

    saveBtn.disabled = !(requiredOk && fixedOk);
  }

  /* ---------- open / close ---------- */
  btnCreate.addEventListener("click", () => {
    resetModal();
    openModal(backdrop, modal);
  });

  closeBtn.addEventListener("click", () => closeModal(backdrop, modal));
  cancelBtn.addEventListener("click", () => closeModal(backdrop, modal));
  backdrop.addEventListener("click", () => closeModal(backdrop, modal));

  /* ---------- reactive fields ---------- */
  catEl.addEventListener("change", () => {
    fillProviders(provEl, catEl.value);
    clearSubscriberError();
    updateUIState();
  });

  provEl.addEventListener("change", () => {
    clearSubscriberError();
    updateUIState();
  });

  [nameEl, accountEl, subEl, fixedAmount, dayEl, timeEl].forEach(el => {
  el.addEventListener("input", () => {

    if (el === subEl) clearSubscriberError();

    if (el === dayEl) {
      const day = Number(dayEl.value);

      if (day && (day < 1 || day > 28)) {
        setDayError("შეიყვანე რიცხვი 1–28 შუალედში");
      } else {
        clearDayError();
        statusBox.className = "status-box hidden";
        statusBox.textContent = "";
      }
    }

    updateUIState();
  });
});


  segBill.addEventListener("click", () => setAmountMode("bill"));
  segFixed.addEventListener("click", () => setAmountMode("fixed"));

  /* ---------- SAVE (VALIDATE HERE) ---------- */
  saveBtn.addEventListener("click", async () => {
    const day = Number(dayEl.value);
    if (day < 1 || day > 28) {
      setDayError("შეიყვანე რიცხვი 1–28 შუალედში");
      saveBtn.disabled = true;
      return;
    }

    clearSubscriberError();

    const requiredOk =
      nameEl.value.trim() &&
      accountEl.value &&
      catEl.value &&
      provEl.value &&
      subEl.value.trim() &&
      Number(dayEl.value) >= 1 &&
      Number(dayEl.value) <= 28 &&
      timeEl.value;

    const fixedOk = amountMode !== "fixed" || Number(fixedAmount.value) > 0;

    if (!requiredOk || !fixedOk) {
      toast("warning", "შეავსე სავალდებულო ველები");
      updateUIState();
      return;
    }

    saveBtn.disabled = true;
    statusBox.className = "status-box";
    statusBox.textContent = "დადასტურება მიმდინარეობს...";
    statusBox.classList.remove("hidden");

    const res = await ValidateSubscriber(provEl.value, subEl.value);
    updateUIState();

    if (!res.ok) {
      if (res.kind === "provider_unavailable" || res.kind === "timeout_network") {
        statusBox.className = "status-box warning";
        statusBox.textContent = providerUnavailableMessage();
        return;
      }

      setSubscriberError("აბონენტი არ არსებობს / არასწორია");
      return;
    }

    // SUCCESS
    statusBox.className = "status-box success";
    statusBox.textContent = `Success — ${res.data.name} (${res.data.status})`;
    statusBox.classList.remove("hidden");

    const list = getAutopays();

    const base = {
      id: editingId || uid("auto"),
      name: nameEl.value.trim(),
      accountId: accountEl.value,
      categoryId: catEl.value,
      providerId: provEl.value,
      subscriberNumber: subEl.value.trim(),
      subscriberData: res.data,

      amountMode,
      fixedAmount: amountMode === "fixed" ? Number(fixedAmount.value) : null,

      scheduleFreq: "monthly",
      scheduleDay: Number(dayEl.value),
      scheduleTime: timeEl.value,

      insufficientFundsMode:
        document.querySelector('input[name="insFunds"]:checked')?.value || "dont_pay",

      updatedAt: Date.now()
    };

    if (mode === "edit") {
      const idx = list.findIndex((x) => x.id === editingId);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          ...base,
          active: !!enabledToggle.checked,
          createdAt: list[idx].createdAt ?? Date.now()
        };
      }
    } else {
      // requirement: after successful creation -> Active auto ON
      const item = {
        ...base,
        active: true,
        createdAt: Date.now()
      };
      list.unshift(item);
    }

    setAutopays(list);

    toast("success", mode === "edit" ? "ავტომატური განახლდა" : "ავტომატური გადახდა შენახულია");
    closeModal(backdrop, modal);
    renderAutos();
  });

  /* ---------- render + actions ---------- */
  function renderAutos() {
    const list = getAutopays();
    if (!list.length) {
      grid.innerHTML = `
        <div class="card" style="grid-column:1/-1">
          <div class="card-title">ავტომატურები ჯერ არ გაქვს</div>
          <div class="card-subtitle">დააჭირე „ავტომატურის შექმნა“-ს და დაამატე პირველი.</div>
        </div>`;
      return;
    }

    grid.innerHTML = list
      .map((a) => {
        const p = providerById(a.categoryId, a.providerId);
        const provName = p?.name || a.providerId;
        const logo = p?.logo || "⏱️";

        const amtLine =
          a.amountMode === "fixed"
            ? `ფიქსირებული თანხა: ${Number(a.fixedAmount || 0).toFixed(2)}`
            : `თანხა: ქვითრის მიხედვით`;

        return `
      <div class="card" data-id="${a.id}">
        <div class="row between">
          <div class="card-title">${escapeHtml(a.name)}</div>
          <div class="pill ${a.active ? "pill-success" : "pill-muted"}">
            ${a.active ? "Active" : "Inactive"}
          </div>
        </div>

        <div class="row gap mt-8">
          <div class="provider-logo">${logo}</div>
          <div class="stack">
            <div class="muted small">${escapeHtml(categoryName(a.categoryId))} • ${escapeHtml(provName)}</div>
            <div class="small">აბონენტი: ${escapeHtml(maskSubscriber(a.subscriberNumber))}</div>
          </div>
        </div>

        <div class="muted small mt-8">
          ${escapeHtml(amtLine)}<br>
          ანგარიში: ${escapeHtml(accountName(a.accountId))}<br>
          ყოველ თვე, ${escapeHtml(String(a.scheduleDay))} რიცხვში, ${escapeHtml(String(a.scheduleTime))}
        </div>

        <div class="row gap mt-8">
          <button class="btn auto-edit" data-id="${a.id}">რედაქტირება</button>
          <button class="btn danger auto-del" data-id="${a.id}">წაშლა</button>
        </div>
      </div>`;
      })
      .join("");

    grid.querySelectorAll(".auto-edit").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const item = getAutopays().find((x) => x.id === id);
        if (item) openEdit(item);
      });
    });

    grid.querySelectorAll(".auto-del").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const list = getAutopays();
        const item = list.find((x) => x.id === id);
        if (!item) return;

        const ok = confirm(`დარწმუნებული ხარ რომ გინდა წაშლა?\n\n${item.name}`);
        if (!ok) return;

        const next = list.filter((x) => x.id !== id);
        setAutopays(next);
        toast("warning", "ავტომატური წაიშალა");
        renderAutos();
      });
    });
  }

  renderAutos();
  updateUIState();
}

/* -------------------- small UI extras used in cards -------------------- */
function injectPillStyles() {
  if (document.getElementById("pillStyles")) return;
  const st = document.createElement("style");
  st.id = "pillStyles";
  st.textContent = `
    .pill{
      font-size: 12px;
      padding: 6px 10px;
      border-radius: 999px;
      border: 1px solid rgba(0,0,0,.10);
      background: rgba(0,0,0,.04);
      color: rgba(0,0,0,.70);
      font-weight: 650;
    }
    .pill-success{
      border-color: rgba(22,163,74,.28);
      background: rgba(22,163,74,.10);
      color: rgba(0,0,0,.78);
    }
    .pill-muted{
      border-color: rgba(0,0,0,.10);
      background: rgba(0,0,0,.03);
      color: rgba(0,0,0,.60);
    }
    .provider-logo{
      width: 44px; height: 44px;
      border-radius: 16px;
      display:grid; place-items:center;
      background: rgba(234,76,56,.10);
      border: 1px solid rgba(234,76,56,.18);
      font-size: 20px;
      flex: 0 0 auto;
    }
  `;
  document.head.appendChild(st);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* -------------------- Boot -------------------- */
(function boot() {
  injectPillStyles();

  const u = $("usernameText");
  if (u && !u.textContent.trim()) u.textContent = "user";

  if (page() === "index") initIndex();
  if (page() === "templates") initTemplates();
  if (page() === "autopays") initAutopays();
})();
