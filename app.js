const STORAGE_KEY = "nbCareDataV6";
const PREVIOUS_STORAGE_KEY = "nbCareDataV5";
const LEGACY_STORAGE_KEYS = ["nbCareDataV4", "nbCareDataV3", "nbCareDataV2", "nbCareDataV1"];
const ONBOARDING_KEY = "nbCareOnboardingV3";
const DOC_DB_NAME = "nbCareDocumentsV1";
const DOC_STORE = "files";

const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
const todayISO = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
};
const defaultData = () => ({
  version: 6,
  profiles: [{ id: uid(), name: "Mon profil", relation: "Moi", birth: "", blood: "", allergies: "", emergencyName: "", emergencyPhone: "" }],
  medicines: [],
  appointments: [],
  documents: [],
  vaccinations: [],
  measures: [],
  cycle: null,
  taken: {},
  skipped: {},
  snoozes: [],
  settings: { discreetMode: false, language: "fr", seniorMode: false, textSize: "standard" }
});

let data = loadData();
let toastTimer;

function migrate(raw) {
  const base = defaultData();
  if (!raw || typeof raw !== "object") return base;
  base.profiles = Array.isArray(raw.profiles) && raw.profiles.length ? raw.profiles.map(p => ({
    allergies: "", emergencyName: "", emergencyPhone: "", ...p
  })) : base.profiles;
  base.medicines = Array.isArray(raw.medicines) ? raw.medicines.map(m => ({
    ...m,
    times: Array.isArray(m.times) && m.times.length ? m.times : [m.time || "08:00"],
    stockThreshold: Number.isFinite(Number(m.stockThreshold)) ? Number(m.stockThreshold) : 3
  })) : [];
  base.appointments = Array.isArray(raw.appointments) ? raw.appointments : [];
  base.documents = Array.isArray(raw.documents) ? raw.documents : [];
  base.vaccinations = Array.isArray(raw.vaccinations) ? raw.vaccinations : [];
  base.measures = Array.isArray(raw.measures) ? raw.measures : [];
  base.cycle = raw.cycle || null;
  base.taken = raw.taken && typeof raw.taken === "object" ? raw.taken : {};
  base.skipped = raw.skipped && typeof raw.skipped === "object" ? raw.skipped : {};
  base.snoozes = Array.isArray(raw.snoozes) ? raw.snoozes : [];
  base.settings = { ...base.settings, ...(raw.settings || {}) };
  return base;
}

function loadData() {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    if (current) return migrate(JSON.parse(current));
    for (const key of [PREVIOUS_STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) {
      const prior = localStorage.getItem(key);
      if (prior) {
        const migrated = migrate(JSON.parse(prior));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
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

const LANGUAGE_LOCALES = { fr:"fr-FR", en:"en-US", ar:"ar-MA", es:"es-ES" };
const UI_TRANSLATIONS = {
  en: {
    "Votre santé, sans oubli":"Never miss what matters", "Bienvenue":"Welcome", "Votre santé, sans jamais rien oublier.":"Your health, without ever forgetting anything.",
    "Votre prénom":"Your first name", "Commencer":"Get started", "Aujourd’hui":"Today", "Médicaments actifs":"Active medicines", "Rendez-vous à venir":"Upcoming appointments", "Profils familiaux":"Family profiles",
    "Recherche globale":"Global search", "Assistant":"Assistant", "À surveiller":"Needs attention", "Votre journée":"Your day", "Prochains rappels":"Upcoming reminders", "+ Ajouter":"+ Add", "Suivi":"Tracking", "Régularité sur 7 jours":"7-day adherence",
    "Traitements":"Treatments", "Médicaments":"Medicines", "Ajouter un médicament":"Add a medicine", "Créer un rappel de prise":"Create a dose reminder", "Profil":"Profile", "Nom du médicament":"Medicine name", "Dose":"Dose", "Fréquence":"Frequency", "Date de début":"Start date", "Nombre de jours":"Number of days", "Stock initial":"Initial stock", "Seuil d’alerte stock":"Low-stock threshold", "Instructions":"Instructions", "Enregistrer et être rappelé":"Save and remind me", "Traitements actifs":"Active treatments",
    "Calendrier médical":"Medical calendar", "Rendez-vous":"Appointments", "Ajouter un rendez-vous":"Add an appointment", "Ne manquez plus un contrôle":"Never miss a check-up", "Spécialité ou médecin":"Specialty or doctor", "Date":"Date", "Heure":"Time", "Lieu":"Location", "Notes":"Notes", "Ajouter à mon calendrier santé":"Add to my health calendar", "Prochains rendez-vous":"Upcoming appointments",
    "Suivi familial":"Family care", "Profils":"Profiles", "Ajouter un profil":"Add a profile", "Enfant, conjoint, parent…":"Child, spouse, parent…", "Nom":"Name", "Relation":"Relationship", "Date de naissance":"Date of birth", "Groupe sanguin":"Blood type", "Allergies connues":"Known allergies", "Contact d’urgence":"Emergency contact", "Téléphone":"Phone",
    "Votre espace":"Your space", "Plus":"More", "Fiche santé":"Health card", "Documents médicaux":"Medical documents", "Vaccinations":"Vaccinations", "Mesures santé":"Health measurements", "Historique des prises":"Dose history", "Résumé pour mon médecin":"Doctor summary", "Réglages & confidentialité":"Settings & privacy", "Suivi du cycle":"Cycle tracking",
    "Historique":"History", "Toute la famille":"Whole family", "Statut":"Status", "Tous":"All", "Prises":"Taken", "Ignorées":"Skipped", "Période":"Period", "7 jours":"7 days", "30 jours":"30 days", "90 jours":"90 days", "1 an":"1 year",
    "Préférences":"Preferences", "Réglages":"Settings", "Langue":"Language", "Choisir la langue d’affichage de NB Care.":"Choose NB Care display language.", "Notifications":"Notifications", "Activer":"Enable", "Mode discret":"Discreet mode", "Sauvegarder mes données":"Back up my data", "Exporter":"Export", "Restaurer une sauvegarde":"Restore a backup", "Importer":"Import", "Réinitialiser NB Care":"Reset NB Care", "Effacer toutes mes données":"Delete all my data",
    "Accueil":"Home", "Famille":"Family", "Français":"French", "Mes documents":"My documents", "Prévention":"Prevention", "Suivi des vaccinations":"Vaccination tracking", "Suivi personnel":"Personal tracking", "Toutes les mesures":"All measurements", "Tension artérielle":"Blood pressure", "Glycémie":"Blood glucose", "Poids":"Weight", "Température":"Temperature", "Fréquence cardiaque":"Heart rate",
    "Copier la fiche":"Copy health card", "Imprimer / PDF":"Print / PDF", "Partage":"Sharing", "Résumé médecin":"Doctor summary", "Générer le résumé":"Generate summary", "Copier":"Copy", "Changer de langue":"Change language", "Choisir la langue":"Choose language", "Accessibilité":"Accessibility", "Mode senior":"Senior mode", "Simplifie l’accueil et agrandit les actions essentielles.":"Simplifies the home screen and enlarges essential actions.", "Taille du texte":"Text size", "Standard":"Standard", "Grande":"Large", "Très grande":"Extra large"
  },
  es: {
    "Votre santé, sans oubli":"Tu salud, sin olvidos", "Bienvenue":"Bienvenido", "Votre santé, sans jamais rien oublier.":"Tu salud, sin olvidar nunca nada.",
    "Votre prénom":"Tu nombre", "Commencer":"Comenzar", "Aujourd’hui":"Hoy", "Médicaments actifs":"Medicamentos activos", "Rendez-vous à venir":"Próximas citas", "Profils familiaux":"Perfiles familiares",
    "Recherche globale":"Búsqueda global", "Assistant":"Asistente", "À surveiller":"A vigilar", "Votre journée":"Tu día", "Prochains rappels":"Próximos recordatorios", "+ Ajouter":"+ Añadir", "Suivi":"Seguimiento", "Régularité sur 7 jours":"Adherencia de 7 días",
    "Traitements":"Tratamientos", "Médicaments":"Medicamentos", "Ajouter un médicament":"Añadir medicamento", "Créer un rappel de prise":"Crear recordatorio de toma", "Profil":"Perfil", "Nom du médicament":"Nombre del medicamento", "Dose":"Dosis", "Fréquence":"Frecuencia", "Date de début":"Fecha de inicio", "Nombre de jours":"Número de días", "Stock initial":"Stock inicial", "Seuil d’alerte stock":"Umbral de stock bajo", "Instructions":"Instrucciones", "Enregistrer et être rappelé":"Guardar y recordar", "Traitements actifs":"Tratamientos activos",
    "Calendrier médical":"Calendario médico", "Rendez-vous":"Citas", "Ajouter un rendez-vous":"Añadir cita", "Ne manquez plus un contrôle":"No olvides una revisión", "Spécialité ou médecin":"Especialidad o médico", "Date":"Fecha", "Heure":"Hora", "Lieu":"Lugar", "Notes":"Notas", "Ajouter à mon calendrier santé":"Añadir a mi calendario de salud", "Prochains rendez-vous":"Próximas citas",
    "Suivi familial":"Seguimiento familiar", "Profils":"Perfiles", "Ajouter un profil":"Añadir perfil", "Enfant, conjoint, parent…":"Hijo, pareja, padre/madre…", "Nom":"Nombre", "Relation":"Relación", "Date de naissance":"Fecha de nacimiento", "Groupe sanguin":"Grupo sanguíneo", "Allergies connues":"Alergias conocidas", "Contact d’urgence":"Contacto de emergencia", "Téléphone":"Teléfono",
    "Votre espace":"Tu espacio", "Plus":"Más", "Fiche santé":"Ficha de salud", "Documents médicaux":"Documentos médicos", "Vaccinations":"Vacunas", "Mesures santé":"Mediciones de salud", "Historique des prises":"Historial de tomas", "Résumé pour mon médecin":"Resumen para mi médico", "Réglages & confidentialité":"Ajustes y privacidad", "Suivi du cycle":"Seguimiento del ciclo",
    "Historique":"Historial", "Toute la famille":"Toda la familia", "Statut":"Estado", "Tous":"Todos", "Prises":"Tomadas", "Ignorées":"Omitidas", "Période":"Periodo", "7 jours":"7 días", "30 jours":"30 días", "90 jours":"90 días", "1 an":"1 año",
    "Préférences":"Preferencias", "Réglages":"Ajustes", "Langue":"Idioma", "Choisir la langue d’affichage de NB Care.":"Elige el idioma de NB Care.", "Notifications":"Notificaciones", "Activer":"Activar", "Mode discret":"Modo discreto", "Sauvegarder mes données":"Guardar mis datos", "Exporter":"Exportar", "Restaurer une sauvegarde":"Restaurar copia", "Importer":"Importar", "Réinitialiser NB Care":"Restablecer NB Care", "Effacer toutes mes données":"Borrar todos mis datos",
    "Accueil":"Inicio", "Famille":"Familia", "Français":"Francés", "Mes documents":"Mis documentos", "Prévention":"Prevención", "Suivi des vaccinations":"Seguimiento de vacunas", "Suivi personnel":"Seguimiento personal", "Toutes les mesures":"Todas las mediciones", "Tension artérielle":"Presión arterial", "Glycémie":"Glucemia", "Poids":"Peso", "Température":"Temperatura", "Fréquence cardiaque":"Frecuencia cardíaca", "Copier la fiche":"Copiar ficha", "Imprimer / PDF":"Imprimir / PDF", "Changer de langue":"Cambiar idioma", "Choisir la langue":"Elegir idioma", "Accessibilité":"Accesibilidad", "Mode senior":"Modo senior", "Simplifie l’accueil et agrandit les actions essentielles.":"Simplifica el inicio y amplía las acciones esenciales.", "Taille du texte":"Tamaño del texto", "Standard":"Estándar", "Grande":"Grande", "Très grande":"Muy grande"
  },
  ar: {
    "Votre santé, sans oubli":"صحتك، بلا نسيان", "Bienvenue":"مرحباً", "Votre santé, sans jamais rien oublier.":"صحتك، دون أن تنسى شيئاً.",
    "Votre prénom":"اسمك", "Commencer":"ابدأ", "Aujourd’hui":"اليوم", "Médicaments actifs":"الأدوية النشطة", "Rendez-vous à venir":"المواعيد القادمة", "Profils familiaux":"ملفات العائلة",
    "Recherche globale":"بحث شامل", "Assistant":"المساعد", "À surveiller":"يحتاج إلى انتباه", "Votre journée":"يومك", "Prochains rappels":"التذكيرات القادمة", "+ Ajouter":"+ إضافة", "Suivi":"المتابعة", "Régularité sur 7 jours":"الالتزام خلال 7 أيام",
    "Traitements":"العلاجات", "Médicaments":"الأدوية", "Ajouter un médicament":"إضافة دواء", "Créer un rappel de prise":"إنشاء تذكير بالجرعة", "Profil":"الملف", "Nom du médicament":"اسم الدواء", "Dose":"الجرعة", "Fréquence":"التكرار", "Date de début":"تاريخ البدء", "Nombre de jours":"عدد الأيام", "Stock initial":"المخزون الأولي", "Seuil d’alerte stock":"حد تنبيه المخزون", "Instructions":"التعليمات", "Enregistrer et être rappelé":"حفظ وتذكيري", "Traitements actifs":"العلاجات النشطة",
    "Calendrier médical":"التقويم الطبي", "Rendez-vous":"المواعيد", "Ajouter un rendez-vous":"إضافة موعد", "Ne manquez plus un contrôle":"لا تفوّت موعداً مهماً", "Spécialité ou médecin":"التخصص أو الطبيب", "Date":"التاريخ", "Heure":"الوقت", "Lieu":"المكان", "Notes":"ملاحظات", "Ajouter à mon calendrier santé":"إضافة إلى تقويم صحتي", "Prochains rendez-vous":"المواعيد القادمة",
    "Suivi familial":"متابعة العائلة", "Profils":"الملفات", "Ajouter un profil":"إضافة ملف", "Enfant, conjoint, parent…":"طفل، زوج/زوجة، أحد الوالدين…", "Nom":"الاسم", "Relation":"صلة القرابة", "Date de naissance":"تاريخ الميلاد", "Groupe sanguin":"فصيلة الدم", "Allergies connues":"الحساسيات المعروفة", "Contact d’urgence":"جهة اتصال للطوارئ", "Téléphone":"الهاتف",
    "Votre espace":"مساحتك", "Plus":"المزيد", "Fiche santé":"بطاقة الصحة", "Documents médicaux":"الوثائق الطبية", "Vaccinations":"اللقاحات", "Mesures santé":"القياسات الصحية", "Historique des prises":"سجل الجرعات", "Résumé pour mon médecin":"ملخص للطبيب", "Réglages & confidentialité":"الإعدادات والخصوصية", "Suivi du cycle":"متابعة الدورة",
    "Historique":"السجل", "Toute la famille":"كل العائلة", "Statut":"الحالة", "Tous":"الكل", "Prises":"تم أخذها", "Ignorées":"تم تجاوزها", "Période":"الفترة", "7 jours":"7 أيام", "30 jours":"30 يوماً", "90 jours":"90 يوماً", "1 an":"سنة واحدة",
    "Préférences":"التفضيلات", "Réglages":"الإعدادات", "Langue":"اللغة", "Choisir la langue d’affichage de NB Care.":"اختر لغة عرض NB Care.", "Notifications":"الإشعارات", "Activer":"تفعيل", "Mode discret":"الوضع الخاص", "Sauvegarder mes données":"نسخ بياناتي احتياطياً", "Exporter":"تصدير", "Restaurer une sauvegarde":"استعادة نسخة احتياطية", "Importer":"استيراد", "Réinitialiser NB Care":"إعادة ضبط NB Care", "Effacer toutes mes données":"حذف جميع بياناتي",
    "Accueil":"الرئيسية", "Famille":"العائلة", "Français":"الفرنسية", "Mes documents":"وثائقي", "Prévention":"الوقاية", "Suivi des vaccinations":"متابعة اللقاحات", "Suivi personnel":"المتابعة الشخصية", "Toutes les mesures":"كل القياسات", "Tension artérielle":"ضغط الدم", "Glycémie":"سكر الدم", "Poids":"الوزن", "Température":"الحرارة", "Fréquence cardiaque":"نبض القلب", "Copier la fiche":"نسخ البطاقة", "Imprimer / PDF":"طباعة / PDF", "Changer de langue":"تغيير اللغة", "Choisir la langue":"اختر اللغة", "Accessibilité":"إمكانية الوصول", "Mode senior":"وضع كبار السن", "Simplifie l’accueil et agrandit les actions essentielles.":"يبسّط الصفحة الرئيسية ويكبّر الإجراءات الأساسية.", "Taille du texte":"حجم النص", "Standard":"عادي", "Grande":"كبير", "Très grande":"كبير جدًا"
  }
};
const PLACEHOLDER_TRANSLATIONS = {
  en:{"Médicament, profil, rendez-vous, document…":"Medicine, profile, appointment, document…","Ex. Amoxicilline":"E.g. Amoxicillin","Ex. Cardiologue":"E.g. Cardiologist"},
  es:{"Médicament, profil, rendez-vous, document…":"Medicamento, perfil, cita, documento…","Ex. Amoxicilline":"Ej. Amoxicilina","Ex. Cardiologue":"Ej. Cardiólogo"},
  ar:{"Médicament, profil, rendez-vous, document…":"دواء، ملف، موعد، وثيقة…","Ex. Amoxicilline":"مثال: أموكسيسيلين","Ex. Cardiologue":"مثال: طبيب قلب"}
};
function currentLanguage(){ return data?.settings?.language || "fr"; }
function localeForLanguage(){ return LANGUAGE_LOCALES[currentLanguage()] || "fr-FR"; }
function translateStaticText(text){ const lang=currentLanguage(); if(lang==="fr") return text; return UI_TRANSLATIONS[lang]?.[text] || text; }
function applyLanguage(){
  const lang=currentLanguage(); document.documentElement.lang=lang; document.documentElement.dir=lang==="ar"?"rtl":"ltr"; document.body.classList.toggle("rtl",lang==="ar");
  const code=document.getElementById("headerLanguageCode"); if(code) code.textContent=lang.toUpperCase();
  document.querySelectorAll("[data-language]").forEach(btn=>btn.classList.toggle("active",btn.dataset.language===lang));
  if(lang!=="fr"){
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n=>{ const raw=n.nodeValue; const clean=raw.trim(); if(!clean) return; const tr=UI_TRANSLATIONS[lang]?.[clean]; if(tr) n.nodeValue=raw.replace(clean,tr); });
    document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach(el=>{ const raw=el.getAttribute("placeholder"); const tr=PLACEHOLDER_TRANSLATIONS[lang]?.[raw]; if(tr) el.setAttribute("placeholder",tr); });
    document.querySelectorAll("[title],[aria-label]").forEach(el=>{ ["title","aria-label"].forEach(attr=>{ const raw=el.getAttribute(attr); const tr=raw&&UI_TRANSLATIONS[lang]?.[raw]; if(tr) el.setAttribute(attr,tr); }); });
  }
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
  return new Intl.DateTimeFormat(localeForLanguage(), long ? { weekday:"long", day:"numeric", month:"long", year:"numeric" } : { day:"numeric", month:"short", year:"numeric" }).format(new Date(dateStr + "T12:00:00"));
}
function formatShortDate(dateStr) {
  if (!dateStr) return "";
  return new Intl.DateTimeFormat(localeForLanguage(), { day:"numeric", month:"short" }).format(new Date(dateStr + "T12:00:00"));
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
  if (target === "healthcard") renderHealthCard();
  if (target === "documents") renderDocuments();
  if (target === "vaccinations") renderVaccinations();
  if (target === "measures") renderMeasures();
  applyLanguage();
}
document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => goTo(btn.dataset.target)));
document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => goTo(btn.dataset.go)));

function setDefaults() {
  const today = todayISO();
  document.getElementById("medStart").value ||= today;
  document.getElementById("apptDate").value ||= today;
  document.getElementById("documentDate").value ||= today;
  document.getElementById("vaccinationDate").value ||= today;
  document.getElementById("measureDateTime").value ||= `${today}T${new Date().toTimeString().slice(0,5)}`;
}

function refreshProfileSelects() {
  const options = data.profiles.map(p => `<option value="${p.id}">${escapeHtml(p.name)} — ${escapeHtml(p.relation)}</option>`).join("");
  document.getElementById("medProfile").innerHTML = options;
  document.getElementById("apptProfile").innerHTML = options;
  document.getElementById("doctorProfile").innerHTML = `<option value="all">Toute la famille</option>${options}`;
  const health = document.getElementById("healthProfile");
  if (health) health.innerHTML = options;
  ["documentProfile","vaccinationProfile","measureProfile"].forEach(id => { const el=document.getElementById(id); if(el) el.innerHTML=options; });
  const historyProfile=document.getElementById("historyProfileFilter"); if(historyProfile){const previous=historyProfile.value||"all";historyProfile.innerHTML=`<option value="all">Toute la famille</option>${options}`;historyProfile.value=[...historyProfile.options].some(o=>o.value===previous)?previous:"all";}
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
        ${p.allergies ? `<small>Allergies : ${escapeHtml(p.allergies)}</small>` : ""}
      </div>
      <div class="profile-actions"><button class="small-btn" onclick="editProfile('${p.id}')">Modifier</button>${data.profiles.length > 1 ? `<button class="small-btn danger" onclick="deleteProfile('${p.id}')">Supprimer</button>` : ""}</div>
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
function skippedKeysForDay(day) { return Array.isArray(data.skipped?.[day]) ? data.skipped[day] : []; }
function isDoseSkipped(medId, time, day = todayISO()) { return skippedKeysForDay(day).includes(doseKey(medId, time)); }
function doseStatus(medId, time, day = todayISO()) { return isDoseTaken(medId,time,day) ? "taken" : isDoseSkipped(medId,time,day) ? "skipped" : "pending"; }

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
        ${medicineIsActive(m) ? times.map(t => { const st = doseStatus(m.id,t); return st === "taken" ? `<button class="small-btn" disabled>✓ ${escapeHtml(t)}</button>` : st === "skipped" ? `<button class="small-btn skipped" disabled>Ignorée ${escapeHtml(t)}</button>` : `<span class="dose-actions"><button class="small-btn primary-action" onclick="markTaken('${m.id}','${t}')">Pris ${escapeHtml(t)}</button><button class="small-btn" onclick="markSkipped('${m.id}','${t}')">Ignorer</button></span>`; }).join("") : ""}
        ${medicineIsActive(m) && !completed ? `<button class="small-btn snooze" onclick="snoozeMedicine('${m.id}')">Reporter 10 min</button>` : ""}
        <button class="small-btn" onclick="editMedicine('${m.id}')">Modifier</button>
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
    <div class="actions"><button class="small-btn" onclick="editAppointment('${a.id}')">Modifier</button><button class="small-btn danger" onclick="deleteAppointment('${a.id}')">Supprimer</button></div>
  </article>`).join("");
}

function getTodayDoses() {
  const today = todayISO();
  return data.medicines.filter(m => medicineIsActive(m, today)).flatMap(m => medicineTimes(m).map(time => ({ med:m, time, taken:isDoseTaken(m.id, time, today), skipped:isDoseSkipped(m.id,time,today) })));
}
function getUpcoming() {
  const today = todayISO();
  const doses = getTodayDoses().filter(d => !d.taken && !d.skipped).map(d => ({ type:"medicine", title:`${d.med.name} — ${d.med.dose}`, when:d.time, key:`${today}T${d.time}`, profile:profileName(d.med.profileId) }));
  const appointments = data.appointments.filter(a => a.date >= today).map(a => ({ type:"appointment", title:a.doctor, when:a.date === today ? a.time : formatShortDate(a.date), key:`${a.date}T${a.time}`, profile:profileName(a.profileId) }));
  return [...doses, ...appointments].sort((a,b) => a.key.localeCompare(b.key)).slice(0, 6);
}
function dashboardSummaryText(total, pending, done, skipped) {
  const lang = currentLanguage();
  if (total === 0) return ({fr:"Aucune prise prévue pour aujourd’hui.",en:"No doses scheduled for today.",es:"No hay tomas previstas para hoy.",ar:"لا توجد جرعات مقررة اليوم."})[lang];
  if (pending === 0) {
    if (skipped > 0) return ({fr:`${done} prise(s) effectuée(s), ${skipped} ignorée(s) aujourd’hui.`,en:`${done} taken, ${skipped} skipped today.`,es:`${done} tomada(s), ${skipped} omitida(s) hoy.`,ar:`تم أخذ ${done} وتجاوز ${skipped} اليوم.`})[lang];
    return ({fr:"Toutes les prises du jour sont enregistrées.",en:"All today's doses are recorded.",es:"Todas las tomas de hoy están registradas.",ar:"تم تسجيل جميع جرعات اليوم."})[lang];
  }
  return ({fr:`Il vous reste ${pending} prise${pending > 1 ? "s" : ""} aujourd’hui.`,en:`You have ${pending} dose${pending > 1 ? "s" : ""} left today.`,es:`Te quedan ${pending} toma${pending > 1 ? "s" : ""} hoy.`,ar:`تبقّت لك ${pending} جرعة اليوم.`})[lang];
}

function renderDashboard() {
  const today = todayISO();
  const doses = getTodayDoses();
  const done = doses.filter(d => d.taken).length;
  const skipped = doses.filter(d => d.skipped).length;
  const pending = doses.length - done - skipped;
  const upcoming = getUpcoming();
  document.getElementById("todayLabel").textContent = new Intl.DateTimeFormat(localeForLanguage(), { weekday:"long", day:"numeric", month:"long" }).format(new Date());
  document.getElementById("medCount").textContent = data.medicines.filter(m => medicineIsActive(m, today)).length;
  document.getElementById("apptCount").textContent = data.appointments.filter(a => a.date >= today).length;
  document.getElementById("profileCount").textContent = data.profiles.length;
  document.getElementById("ringLabel").textContent = `${done}/${doses.length}`;
  const circumference = 251.2;
  const ratio = doses.length ? done / doses.length : 0;
  document.getElementById("ringValue").style.strokeDashoffset = String(circumference * (1 - ratio));
  document.getElementById("summaryText").textContent = dashboardSummaryText(doses.length, pending, done, skipped);
  document.getElementById("upcomingList").innerHTML = upcoming.length ? upcoming.map(i => `<div class="timeline-item ${i.type === "appointment" ? "appointment" : ""}">
    <div class="timeline-icon">${i.type === "medicine" ? "💊" : "◫"}</div>
    <div class="timeline-main"><strong>${escapeHtml(i.title)}</strong><small>${escapeHtml(i.profile)}</small></div>
    <div class="timeline-time">${escapeHtml(i.when)}</div>
  </div>`).join("") : `<div class="timeline-empty">Aucun rappel à afficher. Votre journée est libre.</div>`;
  renderLowStock();
  renderAdherence();
  renderSeniorHome();
}
function dayISOOffset(offset) { const d = new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+offset); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); }
function scheduledDoseCount(day, profileId = null) { return data.medicines.filter(m => medicineIsActive(m,day) && (!profileId || m.profileId === profileId)).reduce((sum,m)=>sum+medicineTimes(m).length,0); }
function adherenceStats(days = 7, profileId = null) {
  let planned=0,taken=0,skipped=0;
  for (let i=-(days-1); i<=0; i++) { const day=dayISOOffset(i); planned += scheduledDoseCount(day,profileId); const meds = new Set(data.medicines.filter(m=>!profileId||m.profileId===profileId).map(m=>m.id)); taken += takenKeysForDay(day).filter(k=>meds.has(String(k).split("@")[0])).length; skipped += skippedKeysForDay(day).filter(k=>meds.has(String(k).split("@")[0])).length; }
  const rate = planned ? Math.min(100,Math.round((taken/planned)*100)) : null; return {planned,taken,skipped,rate};
}
function renderAdherence() {
  const st=adherenceStats(7); const rate=document.getElementById("adherenceRate"); if(!rate) return;
  rate.textContent = st.rate === null ? "—" : `${st.rate}%`; document.getElementById("adherenceBar").style.width = `${st.rate || 0}%`;
  document.getElementById("adherenceText").textContent = st.planned ? `${st.taken} prise(s) enregistrée(s) sur ${st.planned} prévue(s)${st.skipped ? ` · ${st.skipped} ignorée(s)` : ""}.` : "Ajoutez un traitement pour commencer le suivi.";
}

function renderLowStock() {
  const low = data.medicines.filter(m => Number(m.stock) > 0 && Number(m.stock) <= Number(m.stockThreshold ?? 3));
  const panel = document.getElementById("lowStockPanel");
  if (!low.length) { panel.classList.add("hidden"); return; }
  panel.classList.remove("hidden");
  document.getElementById("lowStockList").innerHTML = low.map(m => `<div class="stock-warning"><span>${escapeHtml(m.name)} · ${escapeHtml(profileName(m.profileId))}</span><strong>${m.stock} restant(s)</strong></div>`).join("");
}

function renderHealthCard() {
  const select=document.getElementById("healthProfile"); if(!select || !data.profiles.length) return;
  const id=select.value || data.profiles[0].id; if(!select.value) select.value=id; const p=profileById(id) || data.profiles[0];
  const meds=data.medicines.filter(m=>m.profileId===p.id && medicineIsActive(m));
  const next=data.appointments.filter(a=>a.profileId===p.id && a.date>=todayISO()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
  document.getElementById("healthCardContent").innerHTML = `<div class="health-card-head"><div class="avatar large">${escapeHtml((p.name||"?").charAt(0).toUpperCase())}</div><div><h3>${escapeHtml(p.name)}</h3><span class="badge">${escapeHtml(p.relation)}</span></div></div>
    <div class="health-grid"><div><small>Groupe sanguin</small><strong>${escapeHtml(p.blood||"Non renseigné")}</strong></div><div><small>Date de naissance</small><strong>${p.birth?formatDate(p.birth):"Non renseignée"}</strong></div><div class="wide"><small>Allergies connues</small><strong>${escapeHtml(p.allergies||"Aucune renseignée")}</strong></div><div><small>Contact d’urgence</small><strong>${escapeHtml(p.emergencyName||"Non renseigné")}</strong></div><div><small>Téléphone</small><strong>${escapeHtml(p.emergencyPhone||"Non renseigné")}</strong></div></div>
    <h4>Traitements actifs</h4>${meds.length?`<ul>${meds.map(m=>`<li>${escapeHtml(m.name)} — ${escapeHtml(m.dose)} · ${medicineTimes(m).map(escapeHtml).join(" / ")}</li>`).join("")}</ul>`:"<p>Aucun traitement actif enregistré.</p>"}
    <h4>Prochain rendez-vous</h4><p>${next?`${escapeHtml(next.doctor)} — ${formatDate(next.date)} à ${escapeHtml(next.time)}`:"Aucun rendez-vous à venir."}</p>
    <h4>Vaccinations</h4>${data.vaccinations.filter(v=>v.profileId===p.id).length?`<ul>${data.vaccinations.filter(v=>v.profileId===p.id).sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,4).map(v=>`<li>${escapeHtml(v.name)} — ${formatDate(v.date)}${v.nextDate?` · rappel ${formatDate(v.nextDate)}`:""}</li>`).join("")}</ul>`:"<p>Aucune vaccination enregistrée.</p>"}
    <h4>Dernières mesures</h4>${latestMeasuresForProfile(p.id).length?`<ul>${latestMeasuresForProfile(p.id).map(m=>{const meta=measureMeta[m.type]||{label:m.type,unit:""};return `<li>${escapeHtml(meta.label)} : ${escapeHtml(m.value)} ${escapeHtml(meta.unit)} — ${formatDateTime(m.dateTime)}</li>`}).join("")}</ul>`:"<p>Aucune mesure enregistrée.</p>"}
    <p class="medical-disclaimer">Cette fiche reprend uniquement les informations saisies dans NB Care et ne remplace pas un dossier médical officiel.</p>`;
}


// ---------- Documents médicaux (fichiers dans IndexedDB) ----------
function openDocumentDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB non disponible"));
    const req = indexedDB.open(DOC_DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DOC_STORE)) req.result.createObjectStore(DOC_STORE, { keyPath:"id" }); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
async function storeDocumentFile(id, file) {
  const db = await openDocumentDB();
  return new Promise((resolve,reject)=>{ const tx=db.transaction(DOC_STORE,"readwrite"); tx.objectStore(DOC_STORE).put({id, blob:file, name:file.name, type:file.type, size:file.size}); tx.oncomplete=()=>{db.close();resolve();}; tx.onerror=()=>{db.close();reject(tx.error);}; });
}
async function getDocumentFile(id) {
  const db = await openDocumentDB();
  return new Promise((resolve,reject)=>{ const tx=db.transaction(DOC_STORE,"readonly"); const req=tx.objectStore(DOC_STORE).get(id); req.onsuccess=()=>{db.close();resolve(req.result||null);}; req.onerror=()=>{db.close();reject(req.error);}; });
}
async function removeDocumentFile(id) {
  try { const db=await openDocumentDB(); await new Promise((resolve,reject)=>{const tx=db.transaction(DOC_STORE,"readwrite"); tx.objectStore(DOC_STORE).delete(id); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error);}); db.close(); } catch(e){ console.warn(e); }
}
function formatBytes(n=0){ if(n<1024)return `${n} o`; if(n<1024*1024)return `${(n/1024).toFixed(1)} Ko`; return `${(n/1024/1024).toFixed(1)} Mo`; }
function renderDocuments() {
  refreshProfileSelects(); const list=document.getElementById("documentList"); if(!list)return;
  document.getElementById("documentCount").textContent=data.documents.length;
  if(!data.documents.length){ list.innerHTML='<div class="empty-card">Aucun document médical enregistré.</div>'; return; }
  list.innerHTML=[...data.documents].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).map(d=>`<article class="item-card has-actions"><div class="item-icon">▤</div><div class="item-main"><h4>${escapeHtml(d.title)}</h4><span class="badge">${escapeHtml(d.type)}</span><p>${escapeHtml(profileName(d.profileId))} · ${formatDate(d.date)}</p><p>${escapeHtml(d.fileName||"Fichier")} · ${formatBytes(d.fileSize||0)}</p>${d.notes?`<p>${escapeHtml(d.notes)}</p>`:""}</div><div class="actions"><button class="small-btn primary-action" onclick="openDocument('${d.id}')">Ouvrir</button><button class="small-btn danger" onclick="deleteDocument('${d.id}')">Supprimer</button></div></article>`).join("");
}
window.openDocument=async id=>{ const meta=data.documents.find(d=>d.id===id); if(!meta)return; try{const stored=await getDocumentFile(meta.fileId); if(!stored){toast("Fichier introuvable sur cet appareil.");return;} const url=URL.createObjectURL(stored.blob); window.open(url,"_blank","noopener"); setTimeout(()=>URL.revokeObjectURL(url),60000);}catch{toast("Impossible d’ouvrir ce document.");} };
window.deleteDocument=async id=>{ const meta=data.documents.find(d=>d.id===id); if(!meta||!confirm("Supprimer ce document de NB Care ?"))return; await removeDocumentFile(meta.fileId); data.documents=data.documents.filter(d=>d.id!==id); saveData(); toast("Document supprimé."); };

// ---------- Vaccinations ----------
let editingVaccinationId=null;
function renderVaccinations(){ refreshProfileSelects(); const list=document.getElementById("vaccinationList"); if(!list)return; document.getElementById("vaccinationCount").textContent=data.vaccinations.length; if(!data.vaccinations.length){list.innerHTML='<div class="empty-card">Aucune vaccination enregistrée.</div>';return;} const today=todayISO(); list.innerHTML=[...data.vaccinations].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).map(v=>{const due=v.nextDate&&v.nextDate>=today; return `<article class="item-card has-actions"><div class="item-icon ${due?'sand':''}">✚</div><div class="item-main"><h4>${escapeHtml(v.name)}</h4><span class="badge">${escapeHtml(profileName(v.profileId))}</span><p>${v.status==='planned'?'Prévue':'Dose effectuée'} · ${formatDate(v.date)}</p>${v.nextDate?`<p class="${due?'due-text':''}">Prochain rappel : ${formatDate(v.nextDate)}</p>`:""}${v.notes?`<p>${escapeHtml(v.notes)}</p>`:""}</div><div class="actions"><button class="small-btn" onclick="editVaccination('${v.id}')">Modifier</button><button class="small-btn danger" onclick="deleteVaccination('${v.id}')">Supprimer</button></div></article>`}).join(""); }
window.editVaccination=id=>{const v=data.vaccinations.find(x=>x.id===id);if(!v)return;editingVaccinationId=id;goTo("vaccinations");document.getElementById("vaccinationProfile").value=v.profileId;document.getElementById("vaccinationName").value=v.name||"";document.getElementById("vaccinationDate").value=v.date||todayISO();document.getElementById("vaccinationNext").value=v.nextDate||"";document.getElementById("vaccinationStatus").value=v.status||"done";document.getElementById("vaccinationNotes").value=v.notes||"";document.getElementById("vaccinationSubmitBtn").textContent="Enregistrer les modifications";document.getElementById("cancelVaccinationEdit").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});};
window.deleteVaccination=id=>{if(!confirm("Supprimer cette vaccination ?"))return;data.vaccinations=data.vaccinations.filter(v=>v.id!==id);saveData();toast("Vaccination supprimée.");};
function resetVaccinationForm(){editingVaccinationId=null;document.getElementById("vaccinationSubmitBtn").textContent="Enregistrer";document.getElementById("cancelVaccinationEdit").classList.add("hidden");}

// ---------- Mesures santé ----------
const measureMeta={bloodPressure:{label:"Tension artérielle",unit:"mmHg",placeholder:"120/80"},glucose:{label:"Glycémie",unit:"mg/dL",placeholder:"95"},weight:{label:"Poids",unit:"kg",placeholder:"72.5"},temperature:{label:"Température",unit:"°C",placeholder:"37.0"},heartRate:{label:"Fréquence cardiaque",unit:"bpm",placeholder:"72"}};
function updateMeasureFields(){const m=measureMeta[document.getElementById("measureType").value];document.getElementById("measureUnit").textContent=m.unit;document.getElementById("measureValue").placeholder=`Ex. ${m.placeholder}`;}
function formatDateTime(v){if(!v)return"";return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(v));}
function renderMeasures(){refreshProfileSelects();const list=document.getElementById("measureList");if(!list)return;const filter=document.getElementById("measureFilter")?.value||"all";const entries=[...data.measures].filter(m=>filter==="all"||m.type===filter).sort((a,b)=>(b.dateTime||"").localeCompare(a.dateTime||""));document.getElementById("measureCount").textContent=entries.length;if(!entries.length){list.innerHTML='<div class="empty-card">Aucune mesure enregistrée pour ce filtre.</div>';return;}list.innerHTML=entries.map(m=>{const meta=measureMeta[m.type]||{label:m.type,unit:""};return `<article class="item-card has-actions"><div class="item-icon">∿</div><div class="item-main"><h4>${escapeHtml(meta.label)} — ${escapeHtml(m.value)} ${escapeHtml(meta.unit)}</h4><span class="badge">${escapeHtml(profileName(m.profileId))}</span><p>${formatDateTime(m.dateTime)}</p>${m.notes?`<p>${escapeHtml(m.notes)}</p>`:""}</div><div class="actions"><button class="small-btn danger" onclick="deleteMeasure('${m.id}')">Supprimer</button></div></article>`}).join("");}
window.deleteMeasure=id=>{if(!confirm("Supprimer cette mesure ?"))return;data.measures=data.measures.filter(m=>m.id!==id);saveData();toast("Mesure supprimée.");};
function latestMeasuresForProfile(profileId){const result=[];Object.keys(measureMeta).forEach(type=>{const m=data.measures.filter(x=>x.profileId===profileId&&x.type===type).sort((a,b)=>(b.dateTime||"").localeCompare(a.dateTime||""))[0];if(m)result.push(m);});return result;}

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


function daysUntil(dateStr){ if(!dateStr)return Infinity; const a=new Date(todayISO()+"T00:00:00"), b=new Date(dateStr+"T00:00:00"); return Math.ceil((b-a)/86400000); }
function renderSmartAlerts(){
  const list=document.getElementById("smartAlertsList"); if(!list)return; const alerts=[];
  data.medicines.filter(m=>medicineIsActive(m)&&Number(m.stock)>0&&Number(m.stock)<=Number(m.stockThreshold??3)).forEach(m=>alerts.push({icon:"⚠",title:`Stock faible — ${m.name}`,meta:`${m.stock} unité(s) restante(s)`,go:"medicines",priority:1}));
  const nextAppt=[...data.appointments].filter(a=>a.date>=todayISO()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
  if(nextAppt){const d=daysUntil(nextAppt.date);alerts.push({icon:"◫",title:nextAppt.doctor,meta:d===0?`Aujourd’hui à ${nextAppt.time}`:d===1?`Demain à ${nextAppt.time}`:`Dans ${d} jours · ${formatShortDate(nextAppt.date)}`,go:"appointments",priority:d<=1?1:2});}
  data.vaccinations.filter(v=>v.nextDate&&daysUntil(v.nextDate)>=0&&daysUntil(v.nextDate)<=30).sort((a,b)=>a.nextDate.localeCompare(b.nextDate)).slice(0,2).forEach(v=>{const d=daysUntil(v.nextDate);alerts.push({icon:"✚",title:`Rappel vaccin — ${v.name}`,meta:d===0?"Aujourd’hui":d===1?"Demain":`Dans ${d} jours`,go:"vaccinations",priority:d<=7?1:2});});
  const latest=[...data.measures].sort((a,b)=>String(b.dateTime).localeCompare(String(a.dateTime)))[0]; if(latest) alerts.push({icon:"∿",title:`Dernière mesure — ${measureTypeLabel(latest.type)}`,meta:`${latest.value} ${measureUnitFor(latest.type)}`,go:"measures",priority:3});
  alerts.sort((a,b)=>a.priority-b.priority); document.getElementById("smartAlertCount").textContent=alerts.length;
  list.innerHTML=alerts.length?alerts.slice(0,5).map(a=>`<button class="smart-alert-item" data-go="${a.go}"><span>${a.icon}</span><span><strong>${escapeHtml(a.title)}</strong><small>${escapeHtml(a.meta)}</small></span><b>›</b></button>`).join(""):`<div class="empty-inline">Tout est à jour pour le moment.</div>`;
  list.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>goTo(b.dataset.go)));
}
function searchGlobal(query){
  const q=String(query||"").trim().toLowerCase(), box=document.getElementById("globalSearchResults"); if(!box)return; if(q.length<2){box.classList.add("hidden");box.innerHTML="";return;}
  const results=[]; const add=(type,title,meta,go)=>{if(`${title} ${meta}`.toLowerCase().includes(q))results.push({type,title,meta,go});};
  data.profiles.forEach(p=>add("Profil",p.name,`${p.relation} ${p.blood||""} ${p.allergies||""}`,"family"));
  data.medicines.forEach(m=>add("Médicament",m.name,`${m.dose} ${profileName(m.profileId)} ${m.notes||""}`,"medicines"));
  data.appointments.forEach(a=>add("Rendez-vous",a.doctor,`${a.place||""} ${profileName(a.profileId)}`,"appointments"));
  data.documents.forEach(d=>add("Document",d.title,`${d.type} ${profileName(d.profileId)}`,"documents"));
  data.vaccinations.forEach(v=>add("Vaccin",v.name,profileName(v.profileId),"vaccinations"));
  box.classList.remove("hidden"); box.innerHTML=results.length?results.slice(0,8).map(r=>`<button class="search-result" data-go="${r.go}"><span class="badge">${escapeHtml(r.type)}</span><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(r.meta)}</small></button>`).join(""):`<div class="empty-inline">Aucun résultat.</div>`;
  box.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{goTo(b.dataset.go);box.classList.add("hidden");})); applyLanguage();
}

function renderHistory() {
  const container=document.getElementById("historyList"); if(!container)return;
  const profileFilter=document.getElementById("historyProfileFilter")?.value||"all", statusFilter=document.getElementById("historyStatusFilter")?.value||"all", period=Number(document.getElementById("historyPeriodFilter")?.value||30);
  const cutoff=new Date(); cutoff.setDate(cutoff.getDate()-period+1); cutoff.setHours(0,0,0,0);
  const records=[];
  Object.keys(data.taken||{}).forEach(day=>(data.taken[day]||[]).forEach(entry=>records.push({day,entry,status:"taken"})));
  Object.keys(data.skipped||{}).forEach(day=>(data.skipped[day]||[]).forEach(entry=>records.push({day,entry,status:"skipped"})));
  const filtered=records.filter(r=>{ const [id]=String(r.entry).split("@"); const med=data.medicines.find(m=>m.id===id); return new Date(r.day+"T12:00:00")>=cutoff && (profileFilter==="all"||med?.profileId===profileFilter) && (statusFilter==="all"||r.status===statusFilter); }).sort((a,b)=>b.day.localeCompare(a.day));
  document.getElementById("historyTotal").textContent=filtered.length;
  if(!filtered.length){container.innerHTML=`<div class="empty-card">Aucun événement correspondant aux filtres.</div>`;applyLanguage();return;}
  const byDay={}; filtered.forEach(r=>(byDay[r.day]||=[]).push(r));
  container.innerHTML=Object.entries(byDay).map(([day,items])=>`<div class="panel"><div class="history-date">${formatDate(day)}</div>${items.map(r=>{const [id,time]=String(r.entry).split("@");const med=data.medicines.find(m=>m.id===id);const label=r.status==="taken"?"Prise":"Ignorée";return `<div class="history-item"><strong>${escapeHtml(med?.name||"Médicament")}</strong><span class="history-status ${r.status==="skipped"?"skipped-text":""}">${label} · ${escapeHtml(time||"")}</span></div>`;}).join("")}</div>`).join(""); applyLanguage();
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
  renderProfiles(); renderMedicines(); renderAppointments(); renderCycle(); renderDashboard(); renderSmartAlerts(); renderMore(); renderDocuments(); renderVaccinations(); renderMeasures(); if (document.getElementById("healthProfile")) renderHealthCard(); setDefaults(); applyAccessibilitySettings(); applyLanguage();
}

// Forms
let editingProfileId = null;
let editingMedicineId = null;
let editingAppointmentId = null;

const profileForm = document.getElementById("profileForm");
profileForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("profileName").value.trim(); if (!name) return;
  const payload = { name, relation:document.getElementById("profileRelation").value, birth:document.getElementById("profileBirth").value, blood:document.getElementById("profileBlood").value, allergies:document.getElementById("profileAllergies").value.trim(), emergencyName:document.getElementById("profileEmergencyName").value.trim(), emergencyPhone:document.getElementById("profileEmergencyPhone").value.trim() };
  if (editingProfileId) { const idx=data.profiles.findIndex(p=>p.id===editingProfileId); if(idx>=0) data.profiles[idx]={...data.profiles[idx],...payload}; editingProfileId=null; } else data.profiles.push({ id:uid(), ...payload });
  e.target.reset(); resetProfileForm(); saveData(); toast("Profil enregistré.");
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
  const payload = { profileId:document.getElementById("medProfile").value, name:document.getElementById("medName").value.trim(), dose:document.getElementById("medDose").value.trim(), times, start:document.getElementById("medStart").value, days:Number(document.getElementById("medDays").value), stock:Number(document.getElementById("medStock").value || 0), stockThreshold:Number(document.getElementById("medStockThreshold").value || 3), notes:document.getElementById("medNotes").value.trim() };
  if (editingMedicineId) { const idx=data.medicines.findIndex(m=>m.id===editingMedicineId); if(idx>=0) data.medicines[idx]={...data.medicines[idx],...payload}; editingMedicineId=null; } else data.medicines.push({ id:uid(), ...payload });
  e.target.reset(); resetMedicineForm(); setDefaults(); saveData(); toast("Médicament enregistré.");
});

const appointmentForm = document.getElementById("appointmentForm");
appointmentForm.addEventListener("submit", e => {
  e.preventDefault();
  const payload={ profileId:document.getElementById("apptProfile").value, doctor:document.getElementById("apptDoctor").value.trim(), date:document.getElementById("apptDate").value, time:document.getElementById("apptTime").value, place:document.getElementById("apptPlace").value.trim(), notes:document.getElementById("apptNotes").value.trim() };
  if(editingAppointmentId){ const idx=data.appointments.findIndex(a=>a.id===editingAppointmentId); if(idx>=0) data.appointments[idx]={...data.appointments[idx],...payload}; editingAppointmentId=null; } else data.appointments.push({id:uid(),...payload});
  e.target.reset(); resetAppointmentForm(); setDefaults(); saveData(); toast("Rendez-vous enregistré.");
});

document.getElementById("cycleForm").addEventListener("submit", e => {
  e.preventDefault();
  data.cycle = { start:document.getElementById("cycleStart").value, length:Number(document.getElementById("cycleLength").value), period:Number(document.getElementById("periodLength").value), notes:document.getElementById("cycleNotes").value.trim() };
  saveData(); toast("Suivi du cycle enregistré.");
});

// Item actions
function resetProfileForm(){ editingProfileId=null; document.getElementById("profileSubmitBtn").textContent="Ajouter le profil"; document.getElementById("cancelProfileEdit").classList.add("hidden"); }
function resetMedicineForm(){ editingMedicineId=null; document.getElementById("medicineSubmitBtn").textContent="Enregistrer et être rappelé"; document.getElementById("cancelMedicineEdit").classList.add("hidden"); document.getElementById("medDays").value=7; document.getElementById("medStockThreshold").value=3; updateFrequencyFields(); }
function resetAppointmentForm(){ editingAppointmentId=null; document.getElementById("appointmentSubmitBtn").textContent="Ajouter à mon calendrier santé"; document.getElementById("cancelAppointmentEdit").classList.add("hidden"); }
window.editProfile=id=>{ const p=profileById(id); if(!p)return; editingProfileId=id; goTo("family"); const d=document.querySelector("#family details"); if(d)d.open=true; document.getElementById("profileName").value=p.name||""; document.getElementById("profileRelation").value=p.relation||"Autre"; document.getElementById("profileBirth").value=p.birth||""; document.getElementById("profileBlood").value=p.blood||""; document.getElementById("profileAllergies").value=p.allergies||""; document.getElementById("profileEmergencyName").value=p.emergencyName||""; document.getElementById("profileEmergencyPhone").value=p.emergencyPhone||""; document.getElementById("profileSubmitBtn").textContent="Enregistrer les modifications"; document.getElementById("cancelProfileEdit").classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"}); };
window.editMedicine=id=>{ const m=data.medicines.find(x=>x.id===id); if(!m)return; editingMedicineId=id; goTo("medicines"); const d=document.querySelector("#medicines details"); if(d)d.open=true; document.getElementById("medProfile").value=m.profileId; document.getElementById("medName").value=m.name||""; document.getElementById("medDose").value=m.dose||""; const ts=medicineTimes(m); document.getElementById("medFrequency").value=String(Math.min(3,Math.max(1,ts.length))); updateFrequencyFields(); [1,2,3].forEach((n,i)=>document.getElementById(`medTime${n}`).value=ts[i]||""); document.getElementById("medStart").value=m.start||todayISO(); document.getElementById("medDays").value=m.days||7; document.getElementById("medStock").value=m.stock||0; document.getElementById("medStockThreshold").value=m.stockThreshold??3; document.getElementById("medNotes").value=m.notes||""; document.getElementById("medicineSubmitBtn").textContent="Enregistrer les modifications"; document.getElementById("cancelMedicineEdit").classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"}); };
window.editAppointment=id=>{ const a=data.appointments.find(x=>x.id===id); if(!a)return; editingAppointmentId=id; goTo("appointments"); const d=document.querySelector("#appointments details"); if(d)d.open=true; document.getElementById("apptProfile").value=a.profileId; document.getElementById("apptDoctor").value=a.doctor||""; document.getElementById("apptDate").value=a.date||todayISO(); document.getElementById("apptTime").value=a.time||""; document.getElementById("apptPlace").value=a.place||""; document.getElementById("apptNotes").value=a.notes||""; document.getElementById("appointmentSubmitBtn").textContent="Enregistrer les modifications"; document.getElementById("cancelAppointmentEdit").classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"}); };
window.markSkipped=(id,time)=>{ const med=data.medicines.find(m=>m.id===id); if(!med)return; const day=todayISO(); data.skipped[day] ||= []; const key=doseKey(id,time); if(!data.skipped[day].includes(key) && !isDoseTaken(id,time,day)) data.skipped[day].push(key); saveData(); toast(`${med.name} — prise de ${time} marquée comme ignorée.`); };

document.getElementById("cancelProfileEdit").addEventListener("click",()=>{profileForm.reset();resetProfileForm();});
document.getElementById("cancelMedicineEdit").addEventListener("click",()=>{medicineForm.reset();resetMedicineForm();setDefaults();});
document.getElementById("cancelAppointmentEdit").addEventListener("click",()=>{appointmentForm.reset();resetAppointmentForm();setDefaults();});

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
    if (data.skipped?.[day]) data.skipped[day] = data.skipped[day].filter(k => k !== key);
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


// Forms v0.4
document.getElementById("documentForm").addEventListener("submit", async e=>{
  e.preventDefault(); const file=document.getElementById("documentFile").files?.[0]; if(!file)return;
  if(file.size>8*1024*1024){toast("Fichier trop volumineux : maximum 8 Mo dans cette version.");return;}
  const id=uid(), fileId=`file-${id}`;
  try{await storeDocumentFile(fileId,file);data.documents.push({id,fileId,profileId:document.getElementById("documentProfile").value,type:document.getElementById("documentType").value,title:document.getElementById("documentTitle").value.trim(),date:document.getElementById("documentDate").value,notes:document.getElementById("documentNotes").value.trim(),fileName:file.name,fileType:file.type,fileSize:file.size});e.target.reset();setDefaults();saveData();toast("Document enregistré sur cet appareil.");}catch(err){console.error(err);toast("Impossible d’enregistrer ce fichier dans le navigateur.");}
});
document.getElementById("vaccinationForm").addEventListener("submit",e=>{e.preventDefault();const payload={profileId:document.getElementById("vaccinationProfile").value,name:document.getElementById("vaccinationName").value.trim(),date:document.getElementById("vaccinationDate").value,nextDate:document.getElementById("vaccinationNext").value,status:document.getElementById("vaccinationStatus").value,notes:document.getElementById("vaccinationNotes").value.trim()};if(editingVaccinationId){const idx=data.vaccinations.findIndex(v=>v.id===editingVaccinationId);if(idx>=0)data.vaccinations[idx]={...data.vaccinations[idx],...payload};}else data.vaccinations.push({id:uid(),...payload});e.target.reset();resetVaccinationForm();setDefaults();saveData();toast("Vaccination enregistrée.");});
document.getElementById("cancelVaccinationEdit").addEventListener("click",()=>{document.getElementById("vaccinationForm").reset();resetVaccinationForm();setDefaults();});
document.getElementById("measureType").addEventListener("change",updateMeasureFields);
document.getElementById("measureFilter").addEventListener("change",renderMeasures);
document.getElementById("measureForm").addEventListener("submit",e=>{e.preventDefault();const type=document.getElementById("measureType").value;const value=document.getElementById("measureValue").value.trim();if(type==="bloodPressure"&&!/^\d{2,3}\s*\/\s*\d{2,3}$/.test(value)){toast("Pour la tension, utilisez le format 120/80.");return;}if(type!=="bloodPressure"&&!Number.isFinite(Number(value.replace(",",".")))){toast("Saisissez une valeur numérique valide.");return;}data.measures.push({id:uid(),profileId:document.getElementById("measureProfile").value,type,value,dateTime:document.getElementById("measureDateTime").value,notes:document.getElementById("measureNotes").value.trim()});e.target.reset();updateMeasureFields();setDefaults();saveData();toast("Mesure enregistrée.");});


// v0.6 — accessibility and senior mode
function applyAccessibilitySettings(){
  const senior=!!data.settings.seniorMode;
  const size=data.settings.textSize || "standard";
  document.body.classList.toggle("senior-mode",senior);
  document.documentElement.dataset.textSize=size;
  const toggle=document.getElementById("seniorModeToggle"); if(toggle) toggle.checked=senior;
  const select=document.getElementById("textSizeSelect"); if(select) select.value=size;
}
function seniorStrings(){
  return {
    fr:{eyebrow:"Mode simplifié",title:"Prochaine action",free:"Rien à faire pour le moment.",taken:"Pris",snooze:"Reporter 10 min",call:"Appeler un proche",appointment:"Voir le rendez-vous"},
    en:{eyebrow:"Simple mode",title:"Next action",free:"Nothing to do right now.",taken:"Taken",snooze:"Snooze 10 min",call:"Call a relative",appointment:"View appointment"},
    es:{eyebrow:"Modo simple",title:"Próxima acción",free:"Nada que hacer por ahora.",taken:"Tomado",snooze:"Posponer 10 min",call:"Llamar a un familiar",appointment:"Ver cita"},
    ar:{eyebrow:"الوضع المبسط",title:"الإجراء التالي",free:"لا شيء مطلوب الآن.",taken:"تم الأخذ",snooze:"تأجيل 10 دقائق",call:"اتصال بقريب",appointment:"عرض الموعد"}
  }[currentLanguage()];
}
function renderSeniorHome(){
  const panel=document.getElementById("seniorHomePanel"); if(!panel) return;
  panel.classList.toggle("hidden",!data.settings.seniorMode);
  if(!data.settings.seniorMode) return;
  const s=seniorStrings();
  document.getElementById("seniorEyebrow").textContent=s.eyebrow;
  document.getElementById("seniorTitle").textContent=s.title;
  const item=getUpcoming()[0]; const content=document.getElementById("seniorNextContent");
  if(!item){content.innerHTML=`<div class="senior-free">✓ ${escapeHtml(s.free)}</div>`;return;}
  const profile=data.profiles.find(p=>p.name===item.profile);
  const phone=profile?.emergencyPhone || data.profiles.find(p=>p.emergencyPhone)?.emergencyPhone || "";
  if(item.type==="medicine"){
    const dose=getTodayDoses().find(d=>`${d.med.name} — ${d.med.dose}`===item.title && d.time===item.when);
    content.innerHTML=`<div class="senior-next-card"><span class="senior-next-icon">💊</span><div><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.profile)} · ${escapeHtml(item.when)}</small></div></div><div class="senior-actions"><button class="primary senior-action" ${dose?`onclick="markTaken('${dose.med.id}','${dose.time}')"`:"disabled"}>✓ ${escapeHtml(s.taken)}</button><button class="secondary senior-action" ${dose?`onclick="snoozeMedicine('${dose.med.id}')"`:"disabled"}>⏰ ${escapeHtml(s.snooze)}</button>${phone?`<a class="secondary senior-action call-action" href="tel:${escapeHtml(phone)}">☎ ${escapeHtml(s.call)}</a>`:""}</div>`;
  }else{
    content.innerHTML=`<div class="senior-next-card"><span class="senior-next-icon">◫</span><div><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.profile)} · ${escapeHtml(item.when)}</small></div></div><div class="senior-actions"><button class="primary senior-action" data-go-senior="appointments">${escapeHtml(s.appointment)}</button>${phone?`<a class="secondary senior-action call-action" href="tel:${escapeHtml(phone)}">☎ ${escapeHtml(s.call)}</a>`:""}</div>`;
    content.querySelector('[data-go-senior]')?.addEventListener('click',()=>goTo('appointments'));
  }
}

// v0.5 — search, filters and language
const globalSearchInput=document.getElementById("globalSearch"); if(globalSearchInput) globalSearchInput.addEventListener("input",e=>searchGlobal(e.target.value));
["historyProfileFilter","historyStatusFilter","historyPeriodFilter"].forEach(id=>document.getElementById(id)?.addEventListener("change",renderHistory));
function changeLanguage(lang){
  if(!LANGUAGE_LOCALES[lang] || lang===currentLanguage()) return;
  data.settings.language=lang; saveData(false); location.reload();
}
const languageSelect=document.getElementById("languageSelect"); if(languageSelect){languageSelect.value=currentLanguage();languageSelect.addEventListener("change",e=>changeLanguage(e.target.value));}
const seniorModeToggle=document.getElementById("seniorModeToggle"); if(seniorModeToggle) seniorModeToggle.addEventListener("change",e=>{data.settings.seniorMode=e.target.checked;saveData(false);applyAccessibilitySettings();renderSeniorHome();toast(e.target.checked?"Mode senior activé.":"Mode senior désactivé.");});
const textSizeSelect=document.getElementById("textSizeSelect"); if(textSizeSelect) textSizeSelect.addEventListener("change",e=>{data.settings.textSize=e.target.value;saveData(false);applyAccessibilitySettings();});
const headerLanguageBtn=document.getElementById("headerLanguageBtn");
const headerLanguageMenu=document.getElementById("headerLanguageMenu");
if(headerLanguageBtn&&headerLanguageMenu){
  headerLanguageBtn.addEventListener("click",e=>{e.stopPropagation();const opening=headerLanguageMenu.classList.contains("hidden");headerLanguageMenu.classList.toggle("hidden");headerLanguageBtn.setAttribute("aria-expanded",String(opening));});
  headerLanguageMenu.querySelectorAll("[data-language]").forEach(btn=>btn.addEventListener("click",()=>changeLanguage(btn.dataset.language)));
  document.addEventListener("click",e=>{if(!e.target.closest(".language-switcher")){headerLanguageMenu.classList.add("hidden");headerLanguageBtn.setAttribute("aria-expanded","false");}});
}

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

document.getElementById("healthProfile").addEventListener("change", renderHealthCard);
document.getElementById("copyHealthCardBtn").addEventListener("click", async()=>{ try{ await navigator.clipboard.writeText(document.getElementById("healthCardContent").innerText.trim()); toast("Fiche santé copiée."); }catch{ toast("Copie impossible sur cet appareil."); }});
document.getElementById("printHealthCardBtn").addEventListener("click",()=>window.print());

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
  data = defaultData(); [PREVIOUS_STORAGE_KEY, ...LEGACY_STORAGE_KEYS].forEach(k=>localStorage.removeItem(k)); saveData(); toast("NB Care a été réinitialisé."); goTo("home");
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
updateFrequencyFields(); updateMeasureFields(); renderAll();
