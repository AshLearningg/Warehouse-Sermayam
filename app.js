// Transit & Supplies — PR / PO Tracking & Stock IN/OUT
// Mendukung Firebase Auth + Firestore, dengan fallback otomatis ke localStorage jika config belum diisi.

const FIREBASE_CONFIG = window.FIREBASE_CONFIG || {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

const STATE = {
  user: null,
  role: "staff",
  entity: "ALL", // ALL | MNM | GPA
  activeTab: "dashboard",
  prpoList: [],
  movements: [],
  parsedPreview: [],
  useFirebase: false,
  db: null,
  auth: null
};

const LOCAL_KEYS = {
  prpo: "transit_supplies_prpo_v1",
  movements: "transit_supplies_movements_v1",
  session: "transit_supplies_session_v1"
};

// ---------------- Toast & Helpers ----------------
function showToast(message, type = "info") {
  const el = document.getElementById("toast");
  if (!el) return;
  const colorMap = {
    info: "border-slate-700 text-white",
    success: "border-emerald-500 text-emerald-200",
    error: "border-red-500 text-red-200",
    warn: "border-amber-500 text-amber-200"
  };
  el.className = `fixed bottom-5 right-5 z-50 bg-slate-900 text-xs px-4 py-3 rounded-xl shadow-lg border ${colorMap[type] || colorMap.info}`;
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 3200);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatNum(n) {
  const num = Number(n || 0);
  return Number.isInteger(num) ? num.toLocaleString("id-ID") : num.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

function normalizeEntity(val, fallback = "MNM") {
  const s = String(val || "").trim().toUpperCase();
  if (s.includes("GPA")) return "GPA";
  if (s.includes("MNM")) return "MNM";
  return fallback;
}

function computeStatus(qtyPo, qtyArrived) {
  const po = Number(qtyPo || 0);
  const arr = Number(qtyArrived || 0);
  if (po > 0 && arr >= po) return "ARRIVED";
  if (arr > 0 && arr < po) return "PARTIAL";
  return "IN_TRANSIT";
}

function statusBadge(status) {
  if (status === "ARRIVED") {
    return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">Sudah Tiba</span>`;
  }
  if (status === "PARTIAL") {
    return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">Parsial</span>`;
  }
  return `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800">Dalam Transit</span>`;
}

// ---------------- Local Storage Persistence ----------------
function loadLocalData() {
  try {
    STATE.prpoList = JSON.parse(localStorage.getItem(LOCAL_KEYS.prpo) || "[]");
    STATE.movements = JSON.parse(localStorage.getItem(LOCAL_KEYS.movements) || "[]");
  } catch {
    STATE.prpoList = [];
    STATE.movements = [];
  }
}

function saveLocalData() {
  localStorage.setItem(LOCAL_KEYS.prpo, JSON.stringify(STATE.prpoList));
  localStorage.setItem(LOCAL_KEYS.movements, JSON.stringify(STATE.movements));
}

// ---------------- Firebase / Auth Initialization ----------------
function hasValidFirebaseConfig(cfg) {
  return Boolean(cfg && cfg.apiKey && cfg.projectId && !String(cfg.apiKey).startsWith("YOUR_"));
}

async function resolveUserRole(uid, email) {
  if (!STATE.useFirebase || !STATE.db) return "admin";
  try {
    const doc = await STATE.db.collection("users").doc(uid).get();
    if (doc.exists && doc.data().role) return String(doc.data().role).toLowerCase();
  } catch (err) {
    console.warn("Gagal membaca role user:", err);
  }
  if (String(email || "").toLowerCase().includes("admin")) return "admin";
  return "staff";
}

function subscribeFirestore() {
  if (!STATE.db) return;

  STATE.db.collection("prpo_tracking").onSnapshot(
    (snap) => {
      STATE.prpoList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderAll();
    },
    (err) => {
      console.error(err);
      showToast("Gagal sinkronisasi prpo_tracking dari Firestore", "error");
    }
  );

  STATE.db.collection("stock_movements").orderBy("date", "desc").onSnapshot(
    (snap) => {
      STATE.movements = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderAll();
    },
    (err) => {
      console.error(err);
      showToast("Gagal sinkronisasi stock_movements dari Firestore", "error");
    }
  );
}

function initApp() {
  loadLocalData();
  const modeBadge = document.getElementById("modeBadge");
  const demoModeBtn = document.getElementById("demoModeBtn");
  const authError = document.getElementById("authError");

  if (hasValidFirebaseConfig(FIREBASE_CONFIG) && window.firebase) {
    try {
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      STATE.auth = firebase.auth();
      STATE.db = firebase.firestore();
      STATE.useFirebase = true;

      if (modeBadge) {
        modeBadge.textContent = "Mode: Firebase Cloud";
        modeBadge.className = "px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-medium";
      }

      STATE.auth.onAuthStateChanged(async (user) => {
        if (user) {
          STATE.user = { uid: user.uid, email: user.email };
          STATE.role = await resolveUserRole(user.uid, user.email);
          onAuthenticated();
          subscribeFirestore();
        } else {
          STATE.user = null;
          onLoggedOut();
        }
      });
      return;
    } catch (e) {
      console.warn("Firebase init gagal, fallback ke mode lokal:", e);
    }
  }

  // Fallback Mode Lokal / Demo
  STATE.useFirebase = false;
  if (modeBadge) {
    modeBadge.textContent = "Mode: Lokal / Demo";
    modeBadge.className = "px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium";
  }
  if (demoModeBtn) demoModeBtn.classList.remove("hidden");

  const savedSession = localStorage.getItem(LOCAL_KEYS.session);
  if (savedSession) {
    try {
      const s = JSON.parse(savedSession);
      STATE.user = s.user;
      STATE.role = s.role || "admin";
      onAuthenticated();
      renderAll();
      return;
    } catch {
      localStorage.removeItem(LOCAL_KEYS.session);
    }
  }
  if (authError) {
    authError.textContent = "Firebase belum dikonfigurasi. Anda dapat login bebas atau klik 'Gunakan Mode Lokal/Demo'.";
    authError.classList.remove("hidden");
  }
}

function onAuthenticated() {
  document.getElementById("authModal")?.classList.add("hidden");
  document.getElementById("userEmailDisplay").textContent = STATE.user?.email || "Pengguna";
  document.getElementById("userRoleDisplay").textContent = STATE.role || "staff";
  renderAll();
}

function onLoggedOut() {
  document.getElementById("authModal")?.classList.remove("hidden");
}

// Login Form
document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  const errEl = document.getElementById("authError");
  errEl.classList.add("hidden");

  if (STATE.useFirebase && STATE.auth) {
    try {
      await STATE.auth.signInWithEmailAndPassword(email, password);
      showToast("Berhasil masuk", "success");
    } catch (err) {
      errEl.textContent = err.message || "Email atau password salah.";
      errEl.classList.remove("hidden");
    }
  } else {
    STATE.user = { uid: "local-user", email };
    STATE.role = email.toLowerCase().includes("admin") ? "admin" : "staff";
    localStorage.setItem(LOCAL_KEYS.session, JSON.stringify({ user: STATE.user, role: STATE.role }));
    onAuthenticated();
    showToast("Masuk ke Mode Lokal", "success");
  }
});

document.getElementById("demoModeBtn")?.addEventListener("click", () => {
  STATE.user = { uid: "demo-user", email: "warehouse@local.app" };
  STATE.role = "admin";
  localStorage.setItem(LOCAL_KEYS.session, JSON.stringify({ user: STATE.user, role: STATE.role }));
  onAuthenticated();
  showToast("Mode Lokal/Demo aktif", "info");
});

document.getElementById("logoutBtn")?.addEventListener("click", async () => {
  if (STATE.useFirebase && STATE.auth) {
    await STATE.auth.signOut();
  }
  localStorage.removeItem(LOCAL_KEYS.session);
  STATE.user = null;
  onLoggedOut();
});

// ---------------- Navigation & Entity Filter ----------------
function switchTab(tabName) {
  STATE.activeTab = tabName;
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("border-blue-400", active);
    btn.classList.toggle("text-white", active);
    btn.classList.toggle("border-transparent", !active);
    btn.classList.toggle("text-slate-400", !active);
  });
}

document.querySelectorAll(".nav-tab").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.querySelectorAll(".entity-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    STATE.entity = btn.dataset.entity;
    document.querySelectorAll(".entity-btn").forEach((b) => {
      const isSelected = b.dataset.entity === STATE.entity;
      b.classList.toggle("bg-blue-600", isSelected);
      b.classList.toggle("text-white", isSelected);
      b.classList.toggle("text-slate-300", !isSelected);
    });
    renderAll();
  });
});

// ---------------- Filtered Views ----------------
function getFilteredPrpo() {
  const q = (document.getElementById("prpoSearch")?.value || "").trim().toLowerCase();
  const statusFilter = document.getElementById("prpoStatusFilter")?.value || "ALL";
  const sortBy = document.getElementById("prpoSort")?.value || "updated_desc";

  let list = STATE.prpoList.filter((item) => {
    if (STATE.entity !== "ALL" && normalizeEntity(item.entity) !== STATE.entity) return false;
    const st = computeStatus(item.qtyPo, item.qtyArrived);
    if (statusFilter !== "ALL" && st !== statusFilter) return false;
    if (q) {
      const hay = [
        item.entity,
        item.prNo,
        item.poNo,
        item.materialCode,
        item.materialName,
        item.vendor,
        item.note
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (sortBy === "po_no") return String(a.poNo || "").localeCompare(String(b.poNo || ""));
    if (sortBy === "material_code") return String(a.materialCode || "").localeCompare(String(b.materialCode || ""));
    if (sortBy === "qty_desc") return Number(b.qtyPo || 0) - Number(a.qtyPo || 0);
    return String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || ""));
  });

  return list;
}

function getFilteredMovements() {
  const q = (document.getElementById("mvSearch")?.value || "").trim().toLowerCase();
  const typeFilter = document.getElementById("mvFilterType")?.value || "ALL";

  return STATE.movements
    .filter((mv) => {
      if (STATE.entity !== "ALL" && normalizeEntity(mv.entity) !== STATE.entity) return false;
      if (typeFilter !== "ALL" && mv.type !== typeFilter) return false;
      if (q) {
        const hay = [mv.materialCode, mv.materialName, mv.poNo, mv.note, mv.entity]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || "")));
}

// ---------------- Rendering ----------------
function renderDashboard() {
  const entityPrpo = STATE.entity === "ALL"
    ? STATE.prpoList
    : STATE.prpoList.filter((i) => normalizeEntity(i.entity) === STATE.entity);

  const entityMovements = STATE.entity === "ALL"
    ? STATE.movements
    : STATE.movements.filter((m) => normalizeEntity(m.entity) === STATE.entity);

  let inTransit = 0;
  let arrived = 0;
  entityPrpo.forEach((item) => {
    const st = computeStatus(item.qtyPo, item.qtyArrived);
    if (st === "ARRIVED") arrived++;
    else inTransit++;
  });

  let totalIn = 0;
  let totalOut = 0;
  entityMovements.forEach((m) => {
    const qty = Number(m.qty || 0);
    if (m.type === "IN") totalIn += qty;
    else if (m.type === "OUT") totalOut += qty;
  });

  document.getElementById("kpiTotalItems").textContent = formatNum(entityPrpo.length);
  document.getElementById("kpiEntitySub").textContent = STATE.entity === "ALL" ? "Semua entitas (MNM & GPA)" : `Entitas ${STATE.entity}`;
  document.getElementById("kpiInTransit").textContent = formatNum(inTransit);
  document.getElementById("kpiArrived").textContent = formatNum(arrived);
  document.getElementById("kpiStockBalance").textContent = formatNum(totalIn - totalOut);
  document.getElementById("kpiStockDetail").textContent = `IN: ${formatNum(totalIn)} | OUT: ${formatNum(totalOut)}`;

  // Entity Breakdown
  const mnmItems = STATE.prpoList.filter((i) => normalizeEntity(i.entity) === "MNM");
  const gpaItems = STATE.prpoList.filter((i) => normalizeEntity(i.entity) === "GPA");
  const mnmTransit = mnmItems.filter((i) => computeStatus(i.qtyPo, i.qtyArrived) !== "ARRIVED").length;
  const gpaTransit = gpaItems.filter((i) => computeStatus(i.qtyPo, i.qtyArrived) !== "ARRIVED").length;

  document.getElementById("mnmCount").textContent = formatNum(mnmItems.length);
  document.getElementById("mnmSub").textContent = `${mnmItems.length} item • ${mnmTransit} transit`;
  document.getElementById("gpaCount").textContent = formatNum(gpaItems.length);
  document.getElementById("gpaSub").textContent = `${gpaItems.length} item • ${gpaTransit} transit`;

  // Recent Movements
  const recentBody = document.getElementById("recentMovementBody");
  const recentList = [...entityMovements]
    .sort((a, b) => String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || "")))
    .slice(0, 8);

  if (!recentList.length) {
    recentBody.innerHTML = `<tr><td colspan="7" class="py-6 text-center text-slate-400">Belum ada data mutasi.</td></tr>`;
    return;
  }

  recentBody.innerHTML = recentList
    .map((m) => {
      const badge = m.type === "IN"
        ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">IN</span>`
        : `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">OUT</span>`;
      return `
        <tr>
          <td class="py-2.5 px-3 whitespace-nowrap">${escapeHtml(m.date || "-")}</td>
          <td class="py-2.5 px-3 font-semibold">${escapeHtml(normalizeEntity(m.entity))}</td>
          <td class="py-2.5 px-3">${badge}</td>
          <td class="py-2.5 px-3 font-mono">${escapeHtml(m.materialCode || "-")}</td>
          <td class="py-2.5 px-3">${escapeHtml(m.materialName || "-")}</td>
          <td class="py-2.5 px-3 text-right font-semibold">${formatNum(m.qty)} ${escapeHtml(m.unit || "")}</td>
          <td class="py-2.5 px-3">${escapeHtml(m.poNo || "-")}</td>
        </tr>`;
    })
    .join("");
}

function renderPrpoTable() {
  const tbody = document.getElementById("prpoTableBody");
  const rows = getFilteredPrpo();

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="11" class="py-8 text-center text-slate-400">Tidak ada data PR / PO yang cocok.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((item) => {
      const qtyPo = Number(item.qtyPo || 0);
      const qtyArr = Number(item.qtyArrived || 0);
      const sisa = Math.max(0, qtyPo - qtyArr);
      const st = computeStatus(qtyPo, qtyArr);

      return `
        <tr class="hover:bg-slate-50">
          <td class="py-2.5 px-3 font-bold">${escapeHtml(normalizeEntity(item.entity))}</td>
          <td class="py-2.5 px-3 whitespace-nowrap">${escapeHtml(item.prNo || "-")}</td>
          <td class="py-2.5 px-3 whitespace-nowrap font-medium">${escapeHtml(item.poNo || "-")}</td>
          <td class="py-2.5 px-3 font-mono whitespace-nowrap">${escapeHtml(item.materialCode || "-")}</td>
          <td class="py-2.5 px-3 min-w-[180px]">${escapeHtml(item.materialName || "-")}</td>
          <td class="py-2.5 px-3 text-right font-semibold">${formatNum(qtyPo)}</td>
          <td class="py-2.5 px-3 text-right text-emerald-700 font-semibold">${formatNum(qtyArr)}</td>
          <td class="py-2.5 px-3 text-right text-amber-700 font-semibold">${formatNum(sisa)}</td>
          <td class="py-2.5 px-3 whitespace-nowrap">${statusBadge(st)}</td>
          <td class="py-2.5 px-3">
            <div class="font-medium text-slate-700">${escapeHtml(item.vendor || "-")}</div>
            <div class="text-[11px] text-slate-400">${escapeHtml(item.note || "")}</div>
          </td>
          <td class="py-2.5 px-3 text-center whitespace-nowrap no-print">
            <button onclick="openEditPrpo('${escapeHtml(item.id)}')" title="Edit" class="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button onclick="deletePrpo('${escapeHtml(item.id)}')" title="Hapus" class="p-1.5 text-red-600 hover:bg-red-50 rounded">
              <i class="fa-solid fa-trash"></i>
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

function renderMovementsTable() {
  const tbody = document.getElementById("movementTableBody");
  const rows = getFilteredMovements();

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-slate-400">Belum ada riwayat stok IN / OUT.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((m) => {
      const badge = m.type === "IN"
        ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">IN</span>`
        : `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">OUT</span>`;
      return `
        <tr class="hover:bg-slate-50">
          <td class="py-2.5 px-3 whitespace-nowrap">${escapeHtml(m.date || "-")}</td>
          <td class="py-2.5 px-3 font-bold">${escapeHtml(normalizeEntity(m.entity))}</td>
          <td class="py-2.5 px-3">${badge}</td>
          <td class="py-2.5 px-3 font-mono whitespace-nowrap">${escapeHtml(m.materialCode || "-")}</td>
          <td class="py-2.5 px-3">${escapeHtml(m.materialName || "-")}</td>
          <td class="py-2.5 px-3 text-right font-semibold">${formatNum(m.qty)} ${escapeHtml(m.unit || "")}</td>
          <td class="py-2.5 px-3 whitespace-nowrap">${escapeHtml(m.poNo || "-")}</td>
          <td class="py-2.5 px-3">${escapeHtml(m.note || "-")}</td>
          <td class="py-2.5 px-3 text-center no-print">
            <button onclick="deleteMovement('${escapeHtml(m.id)}')" title="Hapus" class="p-1.5 text-red-600 hover:bg-red-50 rounded">
              <i class="fa-solid fa-trash"></i>
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

function renderAll() {
  renderDashboard();
  renderPrpoTable();
  renderMovementsTable();
}

// ---------------- CRUD PR / PO ----------------
const prpoModal = document.getElementById("prpoModal");

document.getElementById("addManualPrpoBtn")?.addEventListener("click", () => {
  document.getElementById("prpoModalTitle").textContent = "Input Manual PR / PO";
  document.getElementById("prpoForm").reset();
  document.getElementById("prpoEditId").value = "";
  if (STATE.entity !== "ALL") document.getElementById("prpoEntity").value = STATE.entity;
  prpoModal.classList.remove("hidden");
  prpoModal.classList.add("flex");
});

window.openEditPrpo = function (id) {
  const item = STATE.prpoList.find((x) => x.id === id);
  if (!item) return;
  document.getElementById("prpoModalTitle").textContent = "Edit PR / PO";
  document.getElementById("prpoEditId").value = item.id;
  document.getElementById("prpoEntity").value = normalizeEntity(item.entity);
  document.getElementById("prpoPrNo").value = item.prNo || "";
  document.getElementById("prpoPoNo").value = item.poNo || "";
  document.getElementById("prpoMaterialCode").value = item.materialCode || "";
  document.getElementById("prpoMaterialName").value = item.materialName || "";
  document.getElementById("prpoQty").value = item.qtyPo ?? 0;
  document.getElementById("prpoArrivedQty").value = item.qtyArrived ?? 0;
  document.getElementById("prpoUnit").value = item.unit || "";
  document.getElementById("prpoVendor").value = item.vendor || "";
  document.getElementById("prpoNote").value = item.note || "";
  prpoModal.classList.remove("hidden");
  prpoModal.classList.add("flex");
};

function closePrpoModal() {
  prpoModal.classList.add("hidden");
  prpoModal.classList.remove("flex");
}

document.getElementById("closePrpoModal")?.addEventListener("click", closePrpoModal);
document.getElementById("cancelPrpoModal")?.addEventListener("click", closePrpoModal);

document.getElementById("prpoForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = document.getElementById("prpoEditId").value.trim();
  const entity = normalizeEntity(document.getElementById("prpoEntity").value);
  const prNo = document.getElementById("prpoPrNo").value.trim();
  const poNo = document.getElementById("prpoPoNo").value.trim();
  const materialCode = document.getElementById("prpoMaterialCode").value.trim().toUpperCase();
  const materialName = document.getElementById("prpoMaterialName").value.trim();
  const qtyPo = Number(document.getElementById("prpoQty").value || 0);
  const qtyArrived = Number(document.getElementById("prpoArrivedQty").value || 0);
  const unit = document.getElementById("prpoUnit").value.trim();
  const vendor = document.getElementById("prpoVendor").value.trim();
  const note = document.getElementById("prpoNote").value.trim();
  const nowIso = new Date().toISOString();

  const payload = {
    entity,
    prNo,
    poNo,
    materialCode,
    materialName,
    qtyPo,
    qtyArrived,
    unit,
    vendor,
    note,
    updatedAt: nowIso
  };

  try {
    if (STATE.useFirebase && STATE.db) {
      if (editId) {
        await STATE.db.collection("prpo_tracking").doc(editId).update(payload);
      } else {
        payload.createdAt = nowIso;
        await STATE.db.collection("prpo_tracking").add(payload);
      }
    } else {
      if (editId) {
        STATE.prpoList = STATE.prpoList.map((x) => (x.id === editId ? { ...x, ...payload } : x));
      } else {
        STATE.prpoList.unshift({ id: "prpo_" + Date.now(), ...payload, createdAt: nowIso });
      }
      saveLocalData();
      renderAll();
    }
    closePrpoModal();
    showToast("Data PR / PO tersimpan", "success");
  } catch (err) {
    console.error(err);
    showToast("Gagal menyimpan PR / PO", "error");
  }
});

window.deletePrpo = async function (id) {
  if (!confirm("Hapus data PR / PO ini?")) return;
  try {
    if (STATE.useFirebase && STATE.db) {
      await STATE.db.collection("prpo_tracking").doc(id).delete();
    } else {
      STATE.prpoList = STATE.prpoList.filter((x) => x.id !== id);
      saveLocalData();
      renderAll();
    }
    showToast("Data PR / PO dihapus", "info");
  } catch (err) {
    console.error(err);
    showToast("Gagal menghapus data", "error");
  }
};

// ---------------- Stock IN / OUT & Arrival Link ----------------
document.getElementById("mvDate").value = new Date().toISOString().slice(0, 10);

document.getElementById("movementForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const entity = normalizeEntity(document.getElementById("mvEntity").value);
  const type = document.getElementById("mvType").value;
  const date = document.getElementById("mvDate").value;
  const qty = Number(document.getElementById("mvQty").value || 0);
  const materialCode = document.getElementById("mvMaterialCode").value.trim().toUpperCase();
  const materialName = document.getElementById("mvMaterialName").value.trim();
  const poNo = document.getElementById("mvPoNo").value.trim();
  const unit = document.getElementById("mvUnit").value.trim();
  const note = document.getElementById("mvNote").value.trim();
  const nowIso = new Date().toISOString();

  if (qty <= 0) {
    showToast("Qty harus lebih dari 0", "warn");
    return;
  }

  const mvRecord = {
    entity,
    type,
    date,
    qty,
    materialCode,
    materialName,
    poNo,
    unit,
    note,
    createdAt: nowIso
  };

  try {
    if (STATE.useFirebase && STATE.db) {
      await STATE.db.collection("stock_movements").add(mvRecord);
    } else {
      STATE.movements.unshift({ id: "mv_" + Date.now(), ...mvRecord });
    }

    // Jika mutasi IN dan ada No. PO, update qtyArrived pada item PR/PO yang cocok
    if (type === "IN" && poNo) {
      const target = STATE.prpoList.find(
        (p) =>
          normalizeEntity(p.entity) === entity &&
          String(p.poNo || "").trim().toLowerCase() === poNo.toLowerCase() &&
          String(p.materialCode || "").trim().toUpperCase() === materialCode
      );
      if (target) {
        const nextArr = Number(target.qtyArrived || 0) + qty;
        if (STATE.useFirebase && STATE.db) {
          await STATE.db.collection("prpo_tracking").doc(target.id).update({
            qtyArrived: nextArr,
            updatedAt: nowIso
          });
        } else {
          target.qtyArrived = nextArr;
          target.updatedAt = nowIso;
        }
      }
    }

    if (!STATE.useFirebase) {
      saveLocalData();
      renderAll();
    }

    e.target.reset();
    document.getElementById("mvDate").value = new Date().toISOString().slice(0, 10);
    showToast(`Mutasi ${type} berhasil dicatat`, "success");
  } catch (err) {
    console.error(err);
    showToast("Gagal mencatat mutasi stok", "error");
  }
});

window.deleteMovement = async function (id) {
  if (!confirm("Hapus catatan mutasi ini?")) return;
  try {
    if (STATE.useFirebase && STATE.db) {
      await STATE.db.collection("stock_movements").doc(id).delete();
    } else {
      STATE.movements = STATE.movements.filter((m) => m.id !== id);
      saveLocalData();
      renderAll();
    }
    showToast("Catatan mutasi dihapus", "info");
  } catch (err) {
    console.error(err);
    showToast("Gagal menghapus mutasi", "error");
  }
};

// ---------------- Excel / CSV PR Tracking Sync ----------------
function pickField(row, candidates) {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const found = keys.find((k) => k.trim().toLowerCase().replace(/[^a-z0-9]/g, "") === cand);
    if (found && row[found] !== undefined && row[found] !== null && String(row[found]).trim() !== "") {
      return row[found];
    }
  }
  return "";
}

document.getElementById("excelFileInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const defaultEntity = document.getElementById("syncDefaultEntity").value;
  const reader = new FileReader();

  reader.onload = (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: "array" });
      const firstSheet = wb.SheetNames[0];
      const jsonRows = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: "" });

      STATE.parsedPreview = jsonRows
        .map((r) => {
          const entity = normalizeEntity(
            pickField(r, ["entity", "company", "pt", "unitbisnis", "entitas"]),
            defaultEntity
          );
          const prNo = String(pickField(r, ["prno", "nopermintaan", "prnumber", "no_pr", "pr"]) || "").trim();
          const poNo = String(pickField(r, ["pono", "nopurchaseorder", "ponumber", "no_po", "po"]) || "").trim();
          const materialCode = String(
            pickField(r, ["materialcode", "itemcode", "kodebarang", "kodematerial", "partno", "sku", "code"]) || ""
          )
            .trim()
            .toUpperCase();
          const materialName = String(
            pickField(r, ["materialname", "itemdescription", "description", "namabarang", "namamaterial", "item", "desc"]) || ""
          ).trim();
          const qtyPo = Number(
            String(pickField(r, ["qtypo", "poqty", "orderqty", "qty", "quantity", "jumlah"]) || "0").replace(/,/g, "")
          ) || 0;
          const qtyArrived = Number(
            String(pickField(r, ["receivedqty", "arrivedqty", "qtyarrived", "qtyreceived", "tiba", "diterima"]) || "0").replace(/,/g, "")
          ) || 0;
          const vendor = String(pickField(r, ["vendor", "supplier", "pemasok"]) || "").trim();
          const unit = String(pickField(r, ["uom", "unit", "satuan"]) || "").trim();

          return {
            entity,
            prNo,
            poNo,
            materialCode,
            materialName,
            qtyPo,
            qtyArrived,
            vendor,
            unit
          };
        })
        .filter((item) => item.materialCode || item.materialName || item.poNo || item.prNo);

      document.getElementById("previewCount").textContent = STATE.parsedPreview.length;
      document.getElementById("previewMappingInfo").textContent = `Sheet: ${firstSheet} • File: ${file.name}`;
      document.getElementById("syncPreviewBody").innerHTML = STATE.parsedPreview
        .slice(0, 100)
        .map(
          (row) => `
          <tr>
            <td class="py-2 px-3 font-bold">${escapeHtml(row.entity)}</td>
            <td class="py-2 px-3">${escapeHtml(row.prNo || "-")}</td>
            <td class="py-2 px-3">${escapeHtml(row.poNo || "-")}</td>
            <td class="py-2 px-3 font-mono">${escapeHtml(row.materialCode || "-")}</td>
            <td class="py-2 px-3">${escapeHtml(row.materialName || "-")}</td>
            <td class="py-2 px-3 text-right">${formatNum(row.qtyPo)}</td>
            <td class="py-2 px-3 text-right">${formatNum(row.qtyArrived)}</td>
            <td class="py-2 px-3">${escapeHtml(row.vendor || "-")}</td>
          </tr>`
        )
        .join("");

      document.getElementById("syncPreviewBox").classList.remove("hidden");
      showToast(`Membaca ${STATE.parsedPreview.length} baris dari ${file.name}`, "info");
    } catch (err) {
      console.error(err);
      showToast("Gagal membaca file Excel/CSV", "error");
    }
  };

  reader.readAsArrayBuffer(file);
});

document.getElementById("confirmSyncBtn")?.addEventListener("click", async () => {
  if (!STATE.parsedPreview.length) {
    showToast("Tidak ada data untuk disinkronkan", "warn");
    return;
  }

  const nowIso = new Date().toISOString();
  let inserted = 0;
  let updated = 0;

  try {
    for (const row of STATE.parsedPreview) {
      const existing = STATE.prpoList.find(
        (item) =>
          normalizeEntity(item.entity) === row.entity &&
          String(item.poNo || "").trim().toLowerCase() === row.poNo.toLowerCase() &&
          String(item.materialCode || "").trim().toUpperCase() === row.materialCode
      );

      if (existing) {
        const merged = {
          ...existing,
          prNo: row.prNo || existing.prNo,
          materialName: row.materialName || existing.materialName,
          qtyPo: row.qtyPo || existing.qtyPo,
          qtyArrived: Math.max(Number(existing.qtyArrived || 0), Number(row.qtyArrived || 0)),
          vendor: row.vendor || existing.vendor,
          unit: row.unit || existing.unit,
          updatedAt: nowIso
        };
        if (STATE.useFirebase && STATE.db) {
          await STATE.db.collection("prpo_tracking").doc(existing.id).update(merged);
        } else {
          STATE.prpoList = STATE.prpoList.map((x) => (x.id === existing.id ? merged : x));
        }
        updated++;
      } else {
        const newItem = {
          ...row,
          note: "Sinkronisasi PR Tracking Report",
          createdAt: nowIso,
          updatedAt: nowIso
        };
        if (STATE.useFirebase && STATE.db) {
          await STATE.db.collection("prpo_tracking").add(newItem);
        } else {
          STATE.prpoList.unshift({ id: "prpo_" + Date.now() + "_" + inserted, ...newItem });
        }
        inserted++;
      }
    }

    if (!STATE.useFirebase) {
      saveLocalData();
      renderAll();
    }

    const logText = `[${new Date().toLocaleString("id-ID")}] Sinkronisasi selesai: ${inserted} item baru ditambahkan, ${updated} item diperbarui.`;
    document.getElementById("syncLogBox").textContent = logText;
    showToast(`Sinkronisasi selesai (${inserted} baru, ${updated} update)`, "success");
  } catch (err) {
    console.error(err);
    showToast("Terjadi kesalahan saat sinkronisasi", "error");
  }
});

// ---------------- Export CSV ----------------
document.getElementById("exportPrpoBtn")?.addEventListener("click", () => {
  const rows = getFilteredPrpo();
  if (!rows.length) {
    showToast("Tidak ada data untuk di-export", "warn");
    return;
  }
  const headers = ["Entitas", "No PR", "No PO", "Kode Material", "Nama Barang", "Qty PO", "Qty Tiba", "Sisa", "Status", "Vendor", "Catatan"];
  const csvLines = [
    headers.join(","),
    ...rows.map((r) => {
      const po = Number(r.qtyPo || 0);
      const arr = Number(r.qtyArrived || 0);
      const sisa = Math.max(0, po - arr);
      const st = computeStatus(po, arr);
      return [
        r.entity,
        r.prNo,
        r.poNo,
        r.materialCode,
        r.materialName,
        po,
        arr,
        sisa,
        st,
        r.vendor,
        r.note
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",");
    })
  ];

  const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `PR_PO_Tracking_${STATE.entity}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// Live search & filters
["prpoSearch", "prpoStatusFilter", "prpoSort"].forEach((id) => {
  document.getElementById(id)?.addEventListener("input", renderPrpoTable);
  document.getElementById(id)?.addEventListener("change", renderPrpoTable);
});
["mvSearch", "mvFilterType"].forEach((id) => {
  document.getElementById(id)?.addEventListener("input", renderMovementsTable);
  document.getElementById(id)?.addEventListener("change", renderMovementsTable);
});

// Start
initApp();
