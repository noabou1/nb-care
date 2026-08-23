const STORAGE_KEY = "nbCareDataV2";
const OLD_STORAGE_KEY = "nbCareDataV1";
const ONBOARDING_KEY = "nbCareOnboardingV2";

const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
const todayISO = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
};
const defaultData = () => ({
  version: 2,
  profiles: [{ id: uid(), name: "Mon profil", relation: "Moi", birth: "", blood: "" }],
  medicines: [],
  appointments: [],
  cycle: null,
  taken: {},
  snoozes: [],
  settings: { discreetMode: false }
});

let data = loadData();
let toastTimer;

function migrate(raw) {
  const base = defaultData();
  if (!raw || typeof raw !== "object") return base;
  base.profiles = Array.isArray(raw.profiles) && raw.profiles.length ? raw.profiles : base.profiles;
  base.medicines = Array.isArray(raw.medicines) ? raw.medicines.map(m => ({
    ...m,
    times: Array.isArray(m.times) && m.times.length ? m.times : [m.time || "08:00"],
    stockThreshold: Number.isFinite(Number(m.stockThreshold)) ? Number(m.stockThreshold) : 3
  })) : [];
  base.appointments = Array.isArray(raw.appointments) ? raw.appointments : [];
  base.cycle = raw.cycle || null;
  base.taken = raw.taken && typeof raw.taken === "object" ? raw.taken : {};
  base.snoozes = Array.isArray(raw.snoozes) ? raw.snoozes : [];
  base.settings = { ...base.settings, ...(raw.settings || {}) };
  return base;
}

function loadData() {
  try {
    const v2 = localStorage.getItem(STORAGE_KEY);
    if (v2) return migrate(JSON.parse(v2));
    const v1 = localStorage.getItem(OLD_STORAGE_KEY);
    if (v1) {
      const migrated = migrate(JSON.parse(v1));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch (e) {
    console.warn("NB Care: chargement impossible", e);
  }
  return defaultData();
}

function saveData(render = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  if (render) renderAll();
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[c]));
}
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function formatDate(dateStr, long = false) {
  if (!dateStr) return "";
  return new Intl.DateTimeFormat("fr-FR", long ? { weekday:"long", day:"numeric", month:"long", year:"numeric" } : { day:"numeric", month:"short", year:"numeric" }).format(new Date(dateStr + "T12:00:00"));
}
function formatShortDate(dateStr) {
  if (!dateStr) return "";
  return new Intl.DateTimeFormat("fr-FR", { day:"numeric", month:"short" }).format(new Date(dateStr + "T12:00:00"));
}
function profileName(id) { return data.profiles.find(p => p.id === id)?.name || "Profil"; }
function profileById(id) { return data.profiles.find(p => p.id === id); }

const navTargets = new Set(["home", "medicines", "appointments", "family", "more"]);
function goTo(target) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === target));
  const activeNav = navTargets.has(target) ? target : "more";
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.target === activeNav));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (target === "history") renderHistory();
  if (target === "doctor") refreshDoctorSelect();
}
document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => goTo(btn.dataset.target)));
document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => goTo(btn.dataset.go)));

function setDefaults() {
  const today = todayISO();
  document.getElementById("medStart").value ||= today;
  document.getElementById("apptDate").value ||= today;
}

function refreshProfileSelects() {
  const options = data.profiles.map(p => `<option value="${p.id}">${escapeHtml(p.name)} — ${escapeHtml(p.relation)}</option>`).join("");
  document.getElementById("medProfile").innerHTML = options;
  document.getElementById("apptProfile").innerHTML = options;
  document.getElementById("doctorProfile").innerHTML = `<option value="all">Toute la famille</option>${options}`;
}

function renderProfiles() {
  refreshProfileSelects();
  const list = document.getElementById("profileList");
  list.innerHTML = data.profiles.map(p => {
    const initial = (p.name || "?").trim().charAt(0).toUpperCase();
    return `<article class="profile-card">
      <div class="avatar">${escapeHtml(initial)}</div>
      <div><strong>${escapeHtml(p.name)}</strong><span class="badge">${escapeHtml(p.relation)}</span>
        <small>${p.blood ? `Groupe sanguin : ${escapeHtml(p.blood)}` : "Groupe sanguin non renseigné"}</small>
        ${p.birth ? `<small>Né(e) le ${formatDate(p.birth)}</small>` : ""}
      </div>
      ${data.profiles.length > 1 ? `<button class="profile-delete" onclick="deleteProfile('${p.id}')">Supprimer</button>` : ""}
    </article>`;
  }).join("");
}

function medicineTimes(m) { return Array.isArray(m.times) && m.times.length ? m.times : [m.time || "08:00"]; }
function medicineIsActive(m, day = todayISO()) {
  if (!m.start || !m.days) return true;
  const start = new Date(m.start + "T00:00:00");
  const end = new Date(start); end.setDate(end.getDate() + Number(m.days) - 1);
  const test = new Date(day + "T12:00:00");
  return test >= start && test <= end;
}
function takenKeysForDay(day) { return Array.isArray(data.taken[day]) ? data.taken[day] : []; }
function doseKey(medId, time) { return `${medId}@${time}`; }
function isDoseTaken(medId, time, day = todayISO()) {
  const entries = takenKeysForDay(day);
  return entries.includes(doseKey(medId, time)) || entries.includes(medId);
}

function renderMedicines() {
  const active = data.medicines.filter(m => medicineIsActive(m));
  document.getElementById("medicineActiveCount").textContent = active.length;
  const list = document.getElementById("medicineList");
  if (!data.medicines.length) {
    list.innerHTML = `<div class="empty-card">Aucun traitement enregistré. Ajoutez votre premier médicament ci-dessus.</div>`;
    return;
  }
  list.innerHTML = data.medicines.map(m => {
    const times = medicineTimes(m);
    const low = Number(m.stock) > 0 && Number(m.stock) <= Number(m.stockThreshold ?? 3);
    const completed = medicineIsActive(m) && times.every(t => isDoseTaken(m.id, t));
    return `<article class="item-card has-actions">
      <div class="item-icon ${low ? "coral" : ""}">💊</div>
      <div class="item-main">
        <h4>${escapeHtml(m.name)} — ${escapeHtml(m.dose)}</h4>
        <span class="badge">${escapeHtml(profileName(m.profileId))}</span>
        <p>${times.map(escapeHtml).join(" · ")} · ${Number(m.days)} jour(s) à partir du ${formatShortDate(m.start)}</p>
        ${m.notes ? `<p>${escapeHtml(m.notes)}</p>` : ""}
        <span class="stock-chip ${low ? "low" : ""}">${m.stock ? `${low ? "⚠ " : ""}Stock : ${m.stock}` : "Stock non suivi"}</span>
      </div>
      <div class="actions">
        ${medicineIsActive(m) ? times.map(t => isDoseTaken(m.id, t) ? `<button class="small-btn" disabled>✓ ${escapeHtml(t)}</button>` : `<button class="small-btn primary-action" onclick="markTaken('${m.id}','${t}')">Pris ${escapeHtml(t)}</button>`).join("") : ""}
        ${medicineIsActive(m) && !completed ? `<button class="small-btn snooze" onclick="snoozeMedicine('${m.id}')">Reporter 10 min</button>` : ""}
        <button class="small-btn danger" onclick="deleteMedicine('${m.id}')">Supprimer</button>
      </div>
    </article>`;
  }).join("");
}

function renderAppointments() {
  const today = todayISO();
  const sorted = [...data.appointments].sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
  const upcoming = sorted.filter(a => a.date >= today);
  const list = document.getElementById("appointmentList");
  if (!upcoming.length) {
    list.innerHTML = `<div class="empty-card">Aucun rendez-vous à venir.</div>`;
    return;
  }
  list.innerHTML = upcoming.map(a => `<article class="item-card has-actions">
    <div class="item-icon gold">◫</div>
    <div class="item-main"><h4>${escapeHtml(a.doctor)}</h4><span class="badge">${escapeHtml(profileName(a.profileId))}</span>
      <p><strong>${formatDate(a.date)}</strong> à ${escapeHtml(a.time)}</p>
      ${a.place ? `<p>${escapeHtml(a.place)}</p>` : ""}${a.notes ? `<p>${escapeHtml(a.notes)}</p>` : ""}
    </div>
    <div class="actions"><button class="small-btn danger" onclick="deleteAppointment('${a.id}')">Supprimer</button></div>
  </article>`).join("");
}

function getTodayDoses() {
  const today = todayISO();
  return data.medicines.filter(m => medicineIsActive(m, today)).flatMap(m => medicineTimes(m).map(time => ({ med:m, time, taken:isDoseTaken(m.id, time, today) })));
}
function getUpcoming() {
  const today = todayISO();
  const doses = getTodayDoses().filter(d => !d.taken).map(d => ({ type:"medicine", title:`${d.med.name} — ${d.med.dose}`, when:d.time, key:`${today}T${d.time}`, profile:profileName(d.med.profileId) }));
  const appointments = data.appointments.filter(a => a.date >= today).map(a => ({ type:"appointment", title:a.doctor, when:a.date === today ? a.time : formatShortDate(a.date), key:`${a.date}T${a.time}`, profile:profileName(a.profileId) }));
  return [...doses, ...appointments].sort((a,b) => a.key.localeCompare(b.key)).slice(0, 6);
}
function renderDashboard() {
  const today = todayISO();
  const doses = getTodayDoses();
  const done = doses.filter(d => d.taken).length;
  const upcoming = getUpcoming();
  document.getElementById("todayLabel").textContent = new Intl.DateTimeFormat("fr-FR", { weekday:"long", day:"numeric", month:"long" }).format(new Date());
  document.getElementById("medCount").textContent = data.medicines.filter(m => medicineIsActive(m, today)).length;
  document.getElementById("apptCount").textContent = data.appointments.filter(a => a.date >= today).length;
  document.getElementById("profileCount").textContent = data.profiles.length;
  document.getElementById("ringLabel").textContent = `${done}/${doses.length}`;
  const circumference = 251.2;
  const ratio = doses.length ? done / doses.length : 0;
  document.getElementById("ringValue").style.strokeDashoffset = String(circumference * (1 - ratio));
  document.getElementById("summaryText").textContent = doses.length === 0 ? "Aucune prise prévue pour aujourd’hui." : done === doses.length ? "Toutes les prises du jour sont enregistrées." : `Il vous reste ${doses.length - done} prise${doses.length - done > 1 ? "s" : ""} aujourd’hui.`;
  document.getElementById("upcomingList").innerHTML = upcoming.length ? upcoming.map(i => `<div class="timeline-item ${i.type === "appointment" ? "appointment" : ""}">
    <div class="timeline-icon">${i.type === "medicine" ? "💊" : "◫"}</div>
    <div class="timeline-main"><strong>${escapeHtml(i.title)}</strong><small>${escapeHtml(i.profile)}</small></div>
    <div class="timeline-time">${escapeHtml(i.when)}</div>
  </div>`).join("") : `<div class="timeline-empty">Aucun rappel à afficher. Votre journée est libre.</div>`;
  renderLowStock();
}
function renderLowStock() {
  const low = data.medicines.filter(m => Number(m.stock) > 0 && Number(m.stock) <= Number(m.stockThreshold ?? 3));
  const panel = document.getElementById("lowStockPanel");
  if (!low.length) { panel.classList.add("hidden"); return; }
  panel.classList.remove("hidden");
  document.getElementById("lowStockList").innerHTML = low.map(m => `<div class="stock-warning"><span>${escapeHtml(m.name)} · ${escapeHtml(profileName(m.profileId))}</span><strong>${m.stock} restant(s)</strong></div>`).join("");
}

function renderCycle() {
  const box = document.getElementById("cycleResult");
  if (!data.cycle) { box.classList.add("hidden"); return; }
  document.getElementById("cycleStart").value = data.cycle.start || "";
  document.getElementById("cycleLength").value = data.cycle.length || 28;
  document.getElementById("periodLength").value = data.cycle.period || 5;
  document.getElementById("cycleNotes").value = data.cycle.notes || "";
  const start = new Date(data.cycle.start + "T12:00:00");
  const next = new Date(start); next.setDate(next.getDate() + Number(data.cycle.length));
  const ovulation = new Date(next); ovulation.setDate(ovulation.getDate() - 14);
  box.classList.remove("hidden");
  box.innerHTML = `<h3>Estimation</h3>
    <div class="result-row"><span class="result-icon">◫</span><div><strong>Prochaines règles estimées</strong><p>${new Intl.DateTimeFormat("fr-FR", { day:"numeric", month:"long" }).format(next)} · durée ${Number(data.cycle.period)} jours</p></div></div>
    <div class="result-row"><span class="result-icon">✦</span><div><strong>Fenêtre fertile estimée</strong><p>Autour du ${new Intl.DateTimeFormat("fr-FR", { day:"numeric", month:"long" }).format(ovulation)}</p></div></div>`;
}

function renderMore() {
  document.getElementById("cycleMenuItem").classList.toggle("hidden", Boolean(data.settings?.discreetMode));
  document.getElementById("discreetToggle").checked = Boolean(data.settings?.discreetMode);
}

function renderHistory() {
  const container = document.getElementById("historyList");
  const days = Object.keys(data.taken).sort().reverse().slice(0, 30);
  const total = days.reduce((sum, day) => sum + (Array.isArray(data.taken[day]) ? data.taken[day].length : 0), 0);
  document.getElementById("historyTotal").textContent = total;
  if (!days.length) { container.innerHTML = `<div class="empty-card">Aucune prise enregistrée pour le moment.</div>`; return; }
  container.innerHTML = days.map(day => {
    const entries = data.taken[day] || [];
    const rows = entries.map(entry => {
      const [id, time] = String(entry).split("@");
      const med = data.medicines.find(m => m.id === id);
      return `<div class="history-item"><strong>${escapeHtml(med?.name || "Médicament")}</strong><span>${escapeHtml(time || "Prise enregistrée")}</span></div>`;
    }).join("");
    return `<div class="panel"><div class="history-date">${formatDate(day)}</div>${rows}</div>`;
  }).join("");
}

function refreshDoctorSelect() { refreshProfileSelects(); }
function generateDoctorSummary() {
  const selected = document.getElementById("doctorProfile").value;
  const profiles = selected === "all" ? data.profiles : data.profiles.filter(p => p.id === selected);
  const ids = new Set(profiles.map(p => p.id));
  const meds = data.medicines.filter(m => ids.has(m.profileId) && medicineIsActive(m));
  const appts = data.appointments.filter(a => ids.has(a.profileId) && a.date >= todayISO()).sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time));
  const profileText = profiles.map(p => `${escapeHtml(p.name)} (${escapeHtml(p.relation)})${p.blood ? ` — groupe ${escapeHtml(p.blood)}` : ""}`).join("<br>");
  const medText = meds.length ? `<ul>${meds.map(m => `<li><strong>${escapeHtml(m.name)}</strong> — ${escapeHtml(m.dose)}, ${medicineTimes(m).map(escapeHtml).join(" / ")}${m.notes ? ` — ${escapeHtml(m.notes)}` : ""}</li>`).join("")}</ul>` : `<p>Aucun traitement actif enregistré.</p>`;
  const apptText = appts.length ? `<ul>${appts.slice(0,8).map(a => `<li><strong>${escapeHtml(a.doctor)}</strong> — ${formatDate(a.date)} à ${escapeHtml(a.time)}${a.place ? ` — ${escapeHtml(a.place)}` : ""}</li>`).join("")}</ul>` : `<p>Aucun rendez-vous à venir enregistré.</p>`;
  const box = document.getElementById("doctorSummary");
  box.innerHTML = `<h3>Résumé NB Care</h3><p>Généré le ${formatDate(todayISO())}</p><h4>Profil(s)</h4><p>${profileText}</p><h4>Traitements actifs</h4>${medText}<h4>Prochains rendez-vous</h4>${apptText}<p class="medical-disclaimer">Ce document est un récapitulatif saisi par l’utilisateur et ne remplace pas un dossier médical.</p>`;
  box.classList.remove("hidden");
  document.getElementById("summaryActions").classList.remove("hidden");
}

function renderAll() {
  renderProfiles(); renderMedicines(); renderAppointments(); renderCycle(); renderDashboard(); renderMore(); setDefaults();
}

// Forms
const profileForm = document.getElementById("profileForm");
profileForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("profileName").value.trim(); if (!name) return;
  data.profiles.push({ id:uid(), name, relation:document.getElementById("profileRelation").value, birth:document.getElementById("profileBirth").value, blood:document.getElementById("profileBlood").value });
  e.target.reset(); saveData(); toast("Profil ajouté.");
});

function updateFrequencyFields() {
  const n = Number(document.getElementById("medFrequency").value);
  document.getElementById("timeLabel2").classList.toggle("hidden", n < 2);
  document.getElementById("timeLabel3").classList.toggle("hidden", n < 3);
  document.getElementById("medTime2").required = n >= 2;
  document.getElementById("medTime3").required = n >= 3;
}
document.getElementById("medFrequency").addEventListener("change", updateFrequencyFields);

const medicineForm = document.getElementById("medicineForm");
medicineForm.addEventListener("submit", e => {
  e.preventDefault();
  const frequency = Number(document.getElementById("medFrequency").value);
  const times = [document.getElementById("medTime1").value, document.getElementById("medTime2").value, document.getElementById("medTime3").value].slice(0, frequency).filter(Boolean);
  data.medicines.push({
    id:uid(), profileId:document.getElementById("medProfile").value, name:document.getElementById("medName").value.trim(), dose:document.getElementById("medDose").value.trim(), times,
    start:document.getElementById("medStart").value, days:Number(document.getElementById("medDays").value), stock:Number(document.getElementById("medStock").value || 0), stockThreshold:Number(document.getElementById("medStockThreshold").value || 3), notes:document.getElementById("medNotes").value.trim()
  });
  e.target.reset(); document.getElementById("medDays").value = 7; document.getElementById("medStockThreshold").value = 3; updateFrequencyFields(); setDefaults(); saveData(); toast("Médicament enregistré.");
});

const appointmentForm = document.getElementById("appointmentForm");
appointmentForm.addEventListener("submit", e => {
  e.preventDefault();
  data.appointments.push({ id:uid(), profileId:document.getElementById("apptProfile").value, doctor:document.getElementById("apptDoctor").value.trim(), date:document.getElementById("apptDate").value, time:document.getElementById("apptTime").value, place:document.getElementById("apptPlace").value.trim(), notes:document.getElementById("apptNotes").value.trim() });
  e.target.reset(); setDefaults(); saveData(); toast("Rendez-vous ajouté.");
});

document.getElementById("cycleForm").addEventListener("submit", e => {
  e.preventDefault();
  data.cycle = { start:document.getElementById("cycleStart").value, length:Number(document.getElementById("cycleLength").value), period:Number(document.getElementById("periodLength").value), notes:document.getElementById("cycleNotes").value.trim() };
  saveData(); toast("Suivi du cycle enregistré.");
});

// Item actions
window.deleteProfile = id => {
  if (!confirm("Supprimer ce profil et les données qui lui sont liées ?")) return;
  data.profiles = data.profiles.filter(p => p.id !== id);
  data.medicines = data.medicines.filter(m => m.profileId !== id);
  data.appointments = data.appointments.filter(a => a.profileId !== id);
  saveData(); toast("Profil supprimé.");
};
window.deleteMedicine = id => {
  if (!confirm("Supprimer ce médicament ?")) return;
  data.medicines = data.medicines.filter(m => m.id !== id);
  saveData(); toast("Médicament supprimé.");
};
window.deleteAppointment = id => {
  if (!confirm("Supprimer ce rendez-vous ?")) return;
  data.appointments = data.appointments.filter(a => a.id !== id);
  saveData(); toast("Rendez-vous supprimé.");
};
window.markTaken = (id, time) => {
  const med = data.medicines.find(m => m.id === id); if (!med) return;
  const day = todayISO(); data.taken[day] ||= [];
  const key = doseKey(id, time);
  if (!data.taken[day].includes(key) && !data.taken[day].includes(id)) {
    data.taken[day].push(key);
    if (med.stock > 0) med.stock -= 1;
  }
  saveData(); toast(`${med.name} — prise de ${time} enregistrée.`);
};
window.snoozeMedicine = id => {
  const med = data.medicines.find(m => m.id === id); if (!med) return;
  const dueAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  data.snoozes.push({ id:uid(), medId:id, dueAt, notified:false });
  saveData(false); toast("Rappel reporté de 10 minutes.");
};

// Notifications
async function requestNotifications() {
  if (!("Notification" in window)) { toast("Notifications non prises en charge sur cet appareil."); return; }
  const permission = await Notification.requestPermission();
  if (permission === "granted") { new Notification("NB Care", { body:"Les rappels sont activés." }); toast("Notifications activées."); }
  else toast("Autorisation de notification non accordée.");
}
document.getElementById("notifyBtn").addEventListener("click", requestNotifications);
document.getElementById("settingsNotifyBtn").addEventListener("click", requestNotifications);

function checkDueNotifications() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const now = new Date(); const hhmm = now.toTimeString().slice(0,5); const today = todayISO();
  data.medicines.filter(m => medicineIsActive(m, today)).forEach(m => medicineTimes(m).forEach(time => {
    const key = `${today}-${m.id}-${time}`;
    if (time === hhmm && !isDoseTaken(m.id, time, today) && !sessionStorage.getItem(key)) {
      new Notification(`Rappel : ${m.name}`, { body:`${m.dose} — ${profileName(m.profileId)}` }); sessionStorage.setItem(key,"1");
    }
  }));
  data.appointments.forEach(a => {
    const appt = new Date(`${a.date}T${a.time}:00`); const diff = appt - now; const key = `appt-${a.id}`;
    if (diff > 0 && diff <= 60*60*1000 && !sessionStorage.getItem(key)) { new Notification("Rendez-vous dans moins d’une heure", { body:`${a.doctor} — ${profileName(a.profileId)}` }); sessionStorage.setItem(key,"1"); }
  });
  let changed = false;
  data.snoozes.forEach(s => {
    if (!s.notified && new Date(s.dueAt) <= now) {
      const med = data.medicines.find(m => m.id === s.medId);
      if (med) new Notification(`Rappel reporté : ${med.name}`, { body:`${med.dose} — ${profileName(med.profileId)}` });
      s.notified = true; changed = true;
    }
  });
  if (changed) saveData(false);
}
setInterval(checkDueNotifications, 30000);

// Doctor summary
function summaryPlainText() { return document.getElementById("doctorSummary").innerText.trim(); }
document.getElementById("generateSummaryBtn").addEventListener("click", generateDoctorSummary);
document.getElementById("copySummaryBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(summaryPlainText()); toast("Résumé copié."); } catch { toast("Copie impossible sur cet appareil."); }
});
document.getElementById("printSummaryBtn").addEventListener("click", () => window.print());

// Settings and backups
document.getElementById("discreetToggle").addEventListener("change", e => { data.settings.discreetMode = e.target.checked; saveData(); toast(e.target.checked ? "Suivi du cycle masqué du menu Plus." : "Suivi du cycle visible."); });
document.getElementById("exportDataBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:"application/json" });
  const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `nb-care-sauvegarde-${todayISO()}.json`; a.click(); URL.revokeObjectURL(url); toast("Sauvegarde exportée.");
});
document.getElementById("importDataInput").addEventListener("change", async e => {
  const file = e.target.files?.[0]; if (!file) return;
  try { const imported = JSON.parse(await file.text()); data = migrate(imported); saveData(); toast("Sauvegarde restaurée."); } catch { toast("Fichier de sauvegarde invalide."); }
  e.target.value = "";
});
document.getElementById("resetDataBtn").addEventListener("click", () => {
  if (!confirm("Effacer toutes les données NB Care enregistrées sur cet appareil ?")) return;
  data = defaultData(); localStorage.removeItem(OLD_STORAGE_KEY); saveData(); toast("NB Care a été réinitialisé."); goTo("home");
});

// Onboarding
function showOnboarding() { const ob = document.getElementById("onboarding"); ob.classList.remove("hidden"); ob.setAttribute("aria-hidden","false"); }
function hideOnboarding() { const ob = document.getElementById("onboarding"); ob.classList.add("hidden"); ob.setAttribute("aria-hidden","true"); }
if (!localStorage.getItem(ONBOARDING_KEY)) showOnboarding();
document.getElementById("finishOnboarding").addEventListener("click", () => {
  const name = document.getElementById("onboardingName").value.trim();
  if (name && data.profiles[0]) data.profiles[0].name = name;
  localStorage.setItem(ONBOARDING_KEY,"done"); saveData(); hideOnboarding(); toast(`Bienvenue dans NB Care${name ? `, ${name}` : ""}.`);
});
document.getElementById("showOnboardingBtn").addEventListener("click", () => { document.getElementById("onboardingName").value = data.profiles[0]?.name || ""; showOnboarding(); });

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("service-worker.js").catch(console.warn));
updateFrequencyFields(); renderAll();
