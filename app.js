
const STORAGE_KEY = "nbCareDataV1";
const defaultData = {
  profiles: [{ id: crypto.randomUUID(), name: "Mon profil", relation: "Moi", birth: "", blood: "" }],
  medicines: [],
  appointments: [],
  cycle: null,
  taken: {}
};
let data = loadData();

function loadData(){
  try{
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(defaultData);
  }catch{
    return structuredClone(defaultData);
  }
}
function saveData(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  renderAll();
}
function escapeHtml(value=""){
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}
function toast(message){
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2500);
}
function formatDate(dateStr){
  if(!dateStr) return "";
  return new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium"}).format(new Date(dateStr+"T12:00:00"));
}
function profileName(id){
  return data.profiles.find(p=>p.id===id)?.name || "Profil";
}
function goTo(target){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===target));
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.target===target));
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll(".nav-btn").forEach(btn=>btn.addEventListener("click",()=>goTo(btn.dataset.target)));
document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>goTo(btn.dataset.go)));

function setDefaults(){
  const today = new Date().toISOString().slice(0,10);
  document.getElementById("medStart").value ||= today;
  document.getElementById("apptDate").value ||= today;
}
function renderProfiles(){
  const options = data.profiles.map(p=>`<option value="${p.id}">${escapeHtml(p.name)} — ${escapeHtml(p.relation)}</option>`).join("");
  document.getElementById("medProfile").innerHTML = options;
  document.getElementById("apptProfile").innerHTML = options;
  document.getElementById("profileList").innerHTML = data.profiles.map(p=>`
    <article class="item-card">
      <div class="item-main">
        <h4>${escapeHtml(p.name)}</h4>
        <span class="badge">${escapeHtml(p.relation)}</span>
        <p>${p.birth ? "Né(e) le "+formatDate(p.birth) : "Date de naissance non renseignée"}</p>
        <p>${p.blood ? "Groupe sanguin : "+escapeHtml(p.blood) : "Groupe sanguin non renseigné"}</p>
      </div>
      <div class="actions">
        ${data.profiles.length > 1 ? `<button class="small-btn danger" onclick="deleteProfile('${p.id}')">Supprimer</button>` : ""}
      </div>
    </article>`).join("");
}
function renderMedicines(){
  document.getElementById("medicineList").innerHTML = data.medicines.length ? data.medicines.map(m=>`
    <article class="item-card">
      <div class="item-main">
        <h4>${escapeHtml(m.name)}</h4>
        <span class="badge">${escapeHtml(profileName(m.profileId))}</span>
        <p>${escapeHtml(m.dose)} à ${escapeHtml(m.time)} pendant ${m.days} jour(s)</p>
        <p>Début : ${formatDate(m.start)}${m.stock ? ` · Stock : ${m.stock}` : ""}</p>
        ${m.notes ? `<p>${escapeHtml(m.notes)}</p>` : ""}
      </div>
      <div class="actions">
        <button class="small-btn" onclick="markTaken('${m.id}')">Prise faite</button>
        <button class="small-btn danger" onclick="deleteMedicine('${m.id}')">Supprimer</button>
      </div>
    </article>`).join("") : `<div class="panel">Aucun médicament enregistré.</div>`;
}
function renderAppointments(){
  const sorted = [...data.appointments].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  document.getElementById("appointmentList").innerHTML = sorted.length ? sorted.map(a=>`
    <article class="item-card">
      <div class="item-main">
        <h4>${escapeHtml(a.doctor)}</h4>
        <span class="badge">${escapeHtml(profileName(a.profileId))}</span>
        <p>${formatDate(a.date)} à ${escapeHtml(a.time)}</p>
        ${a.place ? `<p>${escapeHtml(a.place)}</p>` : ""}
        ${a.notes ? `<p>${escapeHtml(a.notes)}</p>` : ""}
      </div>
      <div class="actions">
        <button class="small-btn danger" onclick="deleteAppointment('${a.id}')">Supprimer</button>
      </div>
    </article>`).join("") : `<div class="panel">Aucun rendez-vous enregistré.</div>`;
}
function renderCycle(){
  const box = document.getElementById("cycleResult");
  if(!data.cycle){box.classList.add("hidden"); return;}
  const start = new Date(data.cycle.start+"T12:00:00");
  const next = new Date(start); next.setDate(next.getDate()+Number(data.cycle.length));
  const ovulation = new Date(next); ovulation.setDate(ovulation.getDate()-14);
  box.classList.remove("hidden");
  box.innerHTML = `
    <h3>Prévisions indicatives</h3>
    <p><strong>Prochain cycle estimé :</strong> ${new Intl.DateTimeFormat("fr-FR",{dateStyle:"long"}).format(next)}</p>
    <p><strong>Ovulation estimée :</strong> ${new Intl.DateTimeFormat("fr-FR",{dateStyle:"long"}).format(ovulation)}</p>
    <p class="muted">Ces dates sont approximatives et ne constituent pas un avis médical.</p>
  `;
}
function getUpcoming(){
  const now = new Date();
  const today = now.toISOString().slice(0,10);
  const items = [];
  data.medicines.forEach(m=>{
    const start = new Date(m.start+"T00:00:00");
    const end = new Date(start); end.setDate(end.getDate()+Number(m.days)-1);
    if(now <= new Date(end.toDateString()+" 23:59:59")){
      items.push({type:"Médicament", title:m.name, when:`Aujourd’hui à ${m.time}`, key:today+"T"+m.time});
    }
  });
  data.appointments.forEach(a=>{
    if(a.date >= today) items.push({type:"Rendez-vous", title:a.doctor, when:`${formatDate(a.date)} à ${a.time}`, key:a.date+"T"+a.time});
  });
  return items.sort((a,b)=>a.key.localeCompare(b.key)).slice(0,6);
}
function renderDashboard(){
  const upcoming = getUpcoming();
  document.getElementById("todayLabel").textContent = new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
  document.getElementById("medCount").textContent = data.medicines.length;
  document.getElementById("apptCount").textContent = data.appointments.filter(a=>a.date >= new Date().toISOString().slice(0,10)).length;
  document.getElementById("profileCount").textContent = data.profiles.length;
  document.getElementById("summaryText").textContent = upcoming.length ? `${upcoming.length} rappel(s) à surveiller.` : "Aucun rappel prévu pour aujourd’hui.";
  document.getElementById("upcomingList").innerHTML = upcoming.length ? upcoming.map(i=>`
    <article class="item-card">
      <div class="item-main">
        <span class="badge">${i.type}</span>
        <h4>${escapeHtml(i.title)}</h4>
        <p>${escapeHtml(i.when)}</p>
      </div>
    </article>`).join("") : "Aucun rappel enregistré.";
}
function renderAll(){
  renderProfiles();
  renderMedicines();
  renderAppointments();
  renderCycle();
  renderDashboard();
  setDefaults();
}

document.getElementById("profileForm").addEventListener("submit",e=>{
  e.preventDefault();
  data.profiles.push({
    id:crypto.randomUUID(),
    name:profileNameInput.value.trim(),
    relation:profileRelation.value,
    birth:profileBirth.value,
    blood:profileBlood.value
  });
  e.target.reset();
  saveData(); toast("Profil ajouté.");
});
const profileNameInput = document.getElementById("profileName");
const profileRelation = document.getElementById("profileRelation");
const profileBirth = document.getElementById("profileBirth");
const profileBlood = document.getElementById("profileBlood");

document.getElementById("medicineForm").addEventListener("submit",e=>{
  e.preventDefault();
  data.medicines.push({
    id:crypto.randomUUID(),
    profileId:medProfile.value,
    name:medName.value.trim(),
    dose:medDose.value.trim(),
    time:medTime.value,
    start:medStart.value,
    days:Number(medDays.value),
    stock:Number(medStock.value || 0),
    notes:medNotes.value.trim()
  });
  e.target.reset(); setDefaults(); saveData(); toast("Médicament enregistré.");
});

document.getElementById("appointmentForm").addEventListener("submit",e=>{
  e.preventDefault();
  data.appointments.push({
    id:crypto.randomUUID(),
    profileId:apptProfile.value,
    doctor:apptDoctor.value.trim(),
    date:apptDate.value,
    time:apptTime.value,
    place:apptPlace.value.trim(),
    notes:apptNotes.value.trim()
  });
  e.target.reset(); setDefaults(); saveData(); toast("Rendez-vous ajouté.");
});

document.getElementById("cycleForm").addEventListener("submit",e=>{
  e.preventDefault();
  data.cycle = {
    start:cycleStart.value,
    length:Number(cycleLength.value),
    period:Number(periodLength.value),
    notes:cycleNotes.value.trim()
  };
  saveData(); toast("Suivi du cycle enregistré.");
});

window.deleteProfile = id=>{
  if(!confirm("Supprimer ce profil ?")) return;
  data.profiles = data.profiles.filter(p=>p.id!==id);
  data.medicines = data.medicines.filter(m=>m.profileId!==id);
  data.appointments = data.appointments.filter(a=>a.profileId!==id);
  saveData();
};
window.deleteMedicine = id=>{
  data.medicines = data.medicines.filter(m=>m.id!==id); saveData(); toast("Médicament supprimé.");
};
window.deleteAppointment = id=>{
  data.appointments = data.appointments.filter(a=>a.id!==id); saveData(); toast("Rendez-vous supprimé.");
};
window.markTaken = id=>{
  const med = data.medicines.find(m=>m.id===id);
  if(!med) return;
  const key = new Date().toISOString().slice(0,10);
  data.taken[key] ||= [];
  if(!data.taken[key].includes(id)) data.taken[key].push(id);
  if(med.stock > 0) med.stock -= 1;
  saveData(); toast("Prise enregistrée.");
};

document.getElementById("notifyBtn").addEventListener("click",async()=>{
  if(!("Notification" in window)){
    toast("Notifications non prises en charge sur cet appareil.");
    return;
  }
  const permission = await Notification.requestPermission();
  if(permission==="granted"){
    new Notification("NB Care",{body:"Les notifications sont activées."});
    toast("Notifications activées.");
  } else toast("Autorisation refusée.");
});

function checkDueNotifications(){
  if(!("Notification" in window) || Notification.permission!=="granted") return;
  const now = new Date();
  const hhmm = now.toTimeString().slice(0,5);
  const today = now.toISOString().slice(0,10);
  data.medicines.forEach(m=>{
    const key = `${today}-${m.id}-${hhmm}`;
    if(m.time===hhmm && !sessionStorage.getItem(key)){
      new Notification(`Rappel : ${m.name}`,{body:`${m.dose} — ${profileName(m.profileId)}`});
      sessionStorage.setItem(key,"1");
    }
  });
  data.appointments.forEach(a=>{
    const appt = new Date(`${a.date}T${a.time}:00`);
    const diff = appt - now;
    const key = `appt-${a.id}`;
    if(diff > 0 && diff <= 60*60*1000 && !sessionStorage.getItem(key)){
      new Notification(`Rendez-vous dans moins d’une heure`,{body:`${a.doctor} — ${profileName(a.profileId)}`});
      sessionStorage.setItem(key,"1");
    }
  });
}
setInterval(checkDueNotifications,30000);

if("serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js"));
}
renderAll();
