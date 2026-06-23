const STORAGE_KEY = "treinolook_ai_v6";
const RULES = { tops: 15, shoes: 2, shorts: 1 };
let activeType = "tops";
let currentLook = null;

const defaultData = {
  inventory: { tops: [], shorts: [], shoes: [] },
  history: [],
  settings: { version: "v6" }
};

function loadData(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(defaultData); }
  catch { return structuredClone(defaultData); }
}
function saveData(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
let data = loadData();

const $ = (id) => document.getElementById(id);
$("todayDate").textContent = new Date().toLocaleDateString("pt-BR", {weekday:"short", day:"2-digit", month:"2-digit"});

function daysSince(dateStr){
  if(!dateStr) return 999;
  const d = new Date(dateStr);
  const now = new Date();
  return Math.floor((now - d) / 86400000);
}

function availableItems(type){
  const minDays = RULES[type] || 1;
  return data.inventory[type].filter(item => daysSince(item.lastUsed) >= minDays);
}

function pick(type){
  const available = availableItems(type);
  const pool = available.length ? available : data.inventory[type];
  if(!pool.length) return null;
  return pool[Math.floor(Math.random()*pool.length)];
}

function generateLook(){
  const top = pick("tops");
  const shorts = pick("shorts");
  const shoes = pick("shoes");
  const workout = $("workout").value;
  const weather = $("weather").value;

  currentLook = { id: crypto.randomUUID(), date: new Date().toISOString(), workout, weather, top, shorts, shoes };
  renderLook();
}

function renderLook(){
  const box = $("lookResult");
  if(!currentLook){ box.className="look-result empty"; box.innerHTML="<p>Clique em gerar para receber a combinação ideal.</p>"; return; }
  box.className = "look-result";
  const missing = [currentLook.top, currentLook.shorts, currentLook.shoes].some(x=>!x);
  if(missing){
    box.innerHTML = `<p>Cadastre pelo menos 1 regata/camisa, 1 short e 1 tênis para gerar o look completo.</p>`;
    $("saveLook").disabled = true;
    return;
  }
  box.innerHTML = `
    <div class="look-cards">
      <div class="piece"><small>Regata/Camisa</small><strong>${currentLook.top.name}</strong><br><small>${currentLook.top.color || "sem cor"}</small></div>
      <div class="piece"><small>Short</small><strong>${currentLook.shorts.name}</strong><br><small>${currentLook.shorts.color || "sem cor"}</small></div>
      <div class="piece"><small>Tênis</small><strong>${currentLook.shoes.name}</strong><br><small>${currentLook.shoes.color || "sem cor"}</small></div>
    </div>
    <p class="hint">Treino: ${currentLook.workout} • Clima: ${currentLook.weather}</p>`;
  $("saveLook").disabled = false;
}

function saveCurrentLook(){
  if(!currentLook || !currentLook.top || !currentLook.shorts || !currentLook.shoes) return;
  ["top","shorts","shoes"].forEach(key=>{
    const type = key === "top" ? "tops" : key;
    const id = currentLook[key].id;
    const item = data.inventory[type].find(x=>x.id===id);
    if(item) item.lastUsed = currentLook.date;
  });
  data.history.unshift(currentLook);
  currentLook = null;
  saveData();
  renderAll();
}

function addItem(){
  const name = $("itemName").value.trim();
  const color = $("itemColor").value.trim();
  if(!name) return;
  data.inventory[activeType].push({ id: crypto.randomUUID(), name, color, lastUsed: null });
  $("itemName").value = "";
  $("itemColor").value = "";
  saveData();
  renderInventory();
}

function deleteItem(type,id){
  data.inventory[type] = data.inventory[type].filter(x=>x.id!==id);
  saveData();
  renderInventory();
}

function renderInventory(){
  const wrap = $("inventory");
  const list = data.inventory[activeType];
  if(!list.length){ wrap.innerHTML = `<p class="hint">Nenhuma peça cadastrada nesta categoria.</p>`; return; }
  wrap.innerHTML = list.map(item=>{
    const wait = Math.max(0, (RULES[activeType]||1)-daysSince(item.lastUsed));
    const badge = wait ? `<span class="badge lock">bloqueado ${wait}d</span>` : `<span class="badge">liberado</span>`;
    return `<div class="row">
      <div><p>${item.name}</p><small>${item.color || "sem cor"} • último uso: ${item.lastUsed ? new Date(item.lastUsed).toLocaleDateString("pt-BR") : "nunca"}</small></div>
      <div>${badge}<button class="mini danger" onclick="deleteItem('${activeType}','${item.id}')">Excluir</button></div>
    </div>`;
  }).join("");
}

function renderHistory(){
  const wrap = $("history");
  if(!data.history.length){ wrap.innerHTML = `<p class="hint">Nenhum look salvo ainda.</p>`; return; }
  wrap.innerHTML = data.history.slice(0,40).map(h=>`
    <div class="row">
      <div>
        <p>${new Date(h.date).toLocaleDateString("pt-BR")} • ${h.workout}</p>
        <small>${h.top?.name || "-"} + ${h.shorts?.name || "-"} + ${h.shoes?.name || "-"}</small>
      </div>
      <span class="badge">${h.weather}</span>
    </div>`).join("");
}

function seedExample(){
  if(data.inventory.tops.length || data.inventory.shorts.length || data.inventory.shoes.length) return;
  data.inventory.tops.push(
    {id:crypto.randomUUID(),name:"Regata branca Nike",color:"branca",lastUsed:null},
    {id:crypto.randomUUID(),name:"Regata preta",color:"preta",lastUsed:null},
    {id:crypto.randomUUID(),name:"Regata vermelha",color:"vermelha",lastUsed:null},
    {id:crypto.randomUUID(),name:"Regata laranja",color:"laranja",lastUsed:null}
  );
  data.inventory.shorts.push(
    {id:crypto.randomUUID(),name:"Short preto",color:"preto",lastUsed:null},
    {id:crypto.randomUUID(),name:"Short azul",color:"azul",lastUsed:null},
    {id:crypto.randomUUID(),name:"Short claro com detalhe vermelho",color:"claro/vermelho",lastUsed:null}
  );
  data.inventory.shoes.push(
    {id:crypto.randomUUID(),name:"Asics amarelo claro",color:"amarelo",lastUsed:null},
    {id:crypto.randomUUID(),name:"Tênis azul com amarelo",color:"azul/amarelo",lastUsed:null},
    {id:crypto.randomUUID(),name:"Asics verde",color:"verde",lastUsed:null}
  );
  saveData(); renderAll();
}

function exportBackup(){
  const blob = new Blob([JSON.stringify(data,null,2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `treinolook-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function importBackup(file){
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const imported = JSON.parse(reader.result);
      if(!imported.inventory || !imported.history) throw new Error("backup inválido");
      data = imported;
      saveData();
      renderAll();
      alert("Backup importado com sucesso.");
    }catch(e){ alert("Arquivo de backup inválido."); }
  };
  reader.readAsText(file);
}

function clearHistory(){
  if(confirm("Limpar todo o histórico de looks?")){
    data.history = [];
    saveData();
    renderHistory();
  }
}

function renderAll(){ renderInventory(); renderHistory(); renderLook(); }

document.querySelectorAll(".tab").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll(".tab").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    activeType = btn.dataset.type;
    renderInventory();
  });
});

$("generateLook").addEventListener("click", generateLook);
$("rerollLook").addEventListener("click", generateLook);
$("saveLook").addEventListener("click", saveCurrentLook);
$("addItem").addEventListener("click", addItem);
$("seedBtn").addEventListener("click", seedExample);
$("exportBackup").addEventListener("click", exportBackup);
$("clearHistory").addEventListener("click", clearHistory);
$("importBackup").addEventListener("change", e => e.target.files[0] && importBackup(e.target.files[0]));

let deferredPrompt;
window.addEventListener("beforeinstallprompt", e=>{
  e.preventDefault();
  deferredPrompt = e;
  $("installBtn").classList.remove("hidden");
});
$("installBtn").addEventListener("click", async ()=>{
  if(!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt = null;
  $("installBtn").classList.add("hidden");
});

if("serviceWorker" in navigator){ navigator.serviceWorker.register("sw.js").catch(()=>{}); }
renderAll();
