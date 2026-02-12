// REDES WISP • S‑MART Control Center ULTRA
const wanFields = document.getElementById("wanFields");
const wansInput = document.getElementById("wans");
const mainWanSelect = document.getElementById("mainWan");
const btnGen = document.getElementById("btnGen");
const btnCopy = document.getElementById("btnCopy");
const btnDownload = document.getElementById("btnDownload");
const output = document.getElementById("output");

const btnExpandAll = document.getElementById("btnExpandAll");
const btnCollapseAll = document.getElementById("btnCollapseAll");
const wanSearch = document.getElementById("wanSearch");
const wanCountLive = document.getElementById("wanCountLive");
const statusTxt = document.getElementById("statusTxt");
const rulesTxt = document.getElementById("rulesTxt");
const toast = document.getElementById("toast");
const toastTxt = document.getElementById("toastTxt");
const btnTheme = document.getElementById("btnTheme");

function q(s){ return `"${String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\\"')}"`; }
function mbpsToLimit(x){
  const n = parseFloat(x);
  if (!x || Number.isNaN(n) || n <= 0) return "";
  return `${n}M`;
}
function safeName(s){
  const cleaned = String(s || "").trim().replace(/\s+/g,"_").replace(/[^A-Za-z0-9_-]/g,"");
  return cleaned || "ISP";
}
function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ const t=a%b; a=b; b=t; } return a||0; }

const DEFAULT_CHECKS = [
  "1.1.1.1","1.0.0.1","8.8.8.8","8.8.4.4","9.9.9.9","208.67.222.222",
  "208.67.220.220","4.2.2.2","64.6.64.6","94.140.14.14"
];

function buildSlotsSmart(wans){
  const raw = wans.map(w=>{
    const x = parseInt(String(w.wt||"0"), 10);
    return (!Number.isNaN(x) && x > 0) ? x : 0;
  });

  const positives = raw.filter(x=>x>0);
  let g = 1;
  if (positives.length){
    g = positives[0];
    for (let i=1;i<positives.length;i++) g = gcd(g, positives[i]);
    if (!g) g = 1;
  }

  let extras = raw.map(x=> x>0 ? Math.max(1, Math.round(x / g)) : 0);
  const baseSlots = wans.length;
  let total = baseSlots + extras.reduce((a,b)=>a+b,0);

  const target = Math.max(12, wans.length * 4);
  if (total > target){
    const extraSum = extras.reduce((a,b)=>a+b,0);
    const allowedExtra = Math.max(0, target - baseSlots);
    const factor = Math.ceil(extraSum / Math.max(1, allowedExtra));
    extras = extras.map(e=> e>0 ? Math.max(1, Math.floor(e / factor)) : 0);

    total = baseSlots + extras.reduce((a,b)=>a+b,0);
    while (total > target){
      let idx = -1, best = 0;
      for (let i=0;i<extras.length;i++){
        if (extras[i] > best){ best = extras[i]; idx = i; }
      }
      if (idx < 0 || best <= 1) break;
      extras[idx]--;
      total--;
    }
  }

  const shares = extras.map(e=> 1 + e);
  const slots = [];
  shares.forEach((cnt, idx)=>{ for (let k=0;k<cnt;k++) slots.push(wans[idx]); });
  return { slots, shares, gcdUsed: g, targetUsed: target };
}

let __toastTimer = null;
function showToast(msg, ok=true){
  if (!toast) return;
  toast.classList.add("show");
  toastTxt.textContent = msg;
  toast.querySelector(".tIcon").textContent = ok ? "✅" : "⚠️";
  if (__toastTimer) clearTimeout(__toastTimer);
  __toastTimer = setTimeout(()=> toast.classList.remove("show"), 1400);
}
function countLines(s){
  if (!s) return 0;
  return s.split(/\r?\n/).filter(Boolean).length;
}
function applySearch(){
  const q = (wanSearch?.value || "").trim().toLowerCase();
  wanFields.querySelectorAll(".wanItem").forEach(el=>{
    if (!q){ el.style.display = ""; return; }
    el.style.display = el.textContent.toLowerCase().includes(q) ? "" : "none";
  });
}

function crearWans(){
  wanFields.innerHTML = "";

  let n = parseInt(wansInput.value || "2", 10);
  if (Number.isNaN(n)) n = 2;
  n = Math.max(2, Math.min(200, n));
  wansInput.value = n;
  if (wanCountLive) wanCountLive.textContent = String(n);

  const prev = mainWanSelect.value || "1";
  mainWanSelect.innerHTML = "";
  for (let i=1;i<=n;i++){
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = `WAN${i}`;
    mainWanSelect.appendChild(opt);
  }
  mainWanSelect.value = prev && parseInt(prev,10) <= n ? prev : "1";

  for (let i=1;i<=n;i++){
    const chk = DEFAULT_CHECKS[(i-1) % DEFAULT_CHECKS.length];
    const item = document.createElement("div");
    item.className = "wanItem";

    item.innerHTML = `
      <button type="button" class="wanToggle" aria-expanded="${i===1 ? "true":"false"}" data-wan="${i}">
        <span>
          <span class="wanTitle">WAN ${i}</span>
          <span class="wanMini">Gateway 192.168.${i}.1 • Check ${chk}</span>
        </span>
        <span class="wanChevron">▾</span>
      </button>

      <div class="wanPanel" data-panel="${i}" ${i===1 ? "" : "hidden"}>
        <div class="wanGrid">
          <div>
            <label>Nombre WAN${i} (para colas)</label>
            <input id="name${i}" value="ISP${i}" placeholder="Ej: STARLINK1 / CLARO / ALTICE" />
          </div>

          <div>
            <label>Interface WAN${i}</label>
            <input id="if${i}" value="WAN${i}" placeholder="Ej: ether1 / pppoe-out1 / vlan10" />
          </div>

          <div>
            <label>Gateway WAN${i}</label>
            <input id="gw${i}" value="192.168.${i}.1" placeholder="Ej: 192.168.${i}.1" />
          </div>

          <div>
            <label>Host Check WAN${i} (Netwatch)</label>
            <input id="check${i}" value="${chk}" placeholder="Ej: 1.1.1.1 / 8.8.8.8 / 9.9.9.9" />
          </div>

          <div>
            <label>Peso WAN${i} (%) (opcional)</label>
            <input id="wt${i}" type="number" min="0" step="1" placeholder="Ej: 50 (más carga a esta WAN)" />
          </div>

          <div>
            <label>Download WAN${i} (Mbps)</label>
            <input id="down${i}" type="number" min="0" step="1" placeholder="Ej: 300" />
          </div>

          <div>
            <label>Upload WAN${i} (Mbps)</label>
            <input id="up${i}" type="number" min="0" step="1" placeholder="Ej: 50" />
          </div>
        </div>

        <div class="help">
          Si no pones peso, queda 1:1. Si pones peso, solo esta WAN recibe reglas extra.
        </div>
      </div>
    `;
    wanFields.appendChild(item);
  }

  const toggles = wanFields.querySelectorAll(".wanToggle");
  toggles.forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const id = btn.getAttribute("data-wan");
      const panel = wanFields.querySelector(`.wanPanel[data-panel="${id}"]`);
      const isOpen = !panel.hasAttribute("hidden");

      wanFields.querySelectorAll(".wanPanel").forEach(p=> p.setAttribute("hidden",""));
      wanFields.querySelectorAll(".wanToggle").forEach(b=> b.setAttribute("aria-expanded","false"));

      if (!isOpen){
        panel.removeAttribute("hidden");
        btn.setAttribute("aria-expanded","true");
        panel.scrollIntoView({behavior:"smooth", block:"nearest"});
      }
    });
  });

  applySearch();
  scheduleRegen();
}

document.addEventListener("DOMContentLoaded", crearWans);
wansInput.addEventListener("input", crearWans);
wansInput.addEventListener("change", crearWans);

btnExpandAll?.addEventListener("click", ()=>{
  wanFields.querySelectorAll(".wanPanel").forEach(p=> p.removeAttribute("hidden"));
  wanFields.querySelectorAll(".wanToggle").forEach(b=> b.setAttribute("aria-expanded","true"));
});
btnCollapseAll?.addEventListener("click", ()=>{
  wanFields.querySelectorAll(".wanPanel").forEach(p=> p.setAttribute("hidden",""));
  wanFields.querySelectorAll(".wanToggle").forEach(b=> b.setAttribute("aria-expanded","false"));
});
wanSearch?.addEventListener("input", applySearch);

function genScript(){
  const v = document.getElementById("version").value;
  const mode = document.getElementById("mode").value;
  const lan = document.getElementById("lan").value.trim();
  const brand = (document.getElementById("brand").value || "REDES WISP").trim();
  const phone = (document.getElementById("phone").value || "+18096286215").trim();

  const mkLocalBypass = !!document.getElementById("mkLocalBypass").checked;
  const mkAddrLists = !!document.getElementById("mkAddrLists").checked;
  const mkSticky = !!document.getElementById("mkSticky").checked;
  const failoverType = (document.getElementById("failoverType")?.value || "ping");
  const mkQueueTree = !!document.getElementById("mkQueueTree").checked;
  const icmpBlockState = document.getElementById("icmpBlockState")?.value || "off";

  let n = parseInt(document.getElementById("wans").value || "2", 10);
  if (Number.isNaN(n)) n = 2;
  n = Math.max(2, Math.min(200, n));
  const mainWan = parseInt(mainWanSelect.value || "1", 10);

  if (!lan) return "# ERROR: Falta interfaz LAN\n";

  const wans = [];
  const usedChecks = new Map();
  const usedNames = new Map();

  for (let i=1;i<=n;i++){
    const iface = document.getElementById(`if${i}`).value.trim();
    const gw = document.getElementById(`gw${i}`).value.trim();
    const check = document.getElementById(`check${i}`)?.value?.trim() ?? "";
    const wt = document.getElementById(`wt${i}`)?.value ?? "";
    const down = document.getElementById(`down${i}`)?.value ?? "";
    const up = document.getElementById(`up${i}`)?.value ?? "";
    const raw = document.getElementById(`name${i}`)?.value ?? `ISP${i}`;
    let label = safeName(raw);

    const count = (usedNames.get(label) || 0) + 1;
    usedNames.set(label, count);
    if (count > 1) label = `${label}_${i}`;

    if (!iface) return `# ERROR: Falta interface en WAN${i}\n`;
    if (!gw) return `# ERROR: Falta gateway en WAN${i}\n`;
    if (failoverType === "netwatch" && !check) return `# ERROR: Falta Host Check (Netwatch) en WAN${i}\n`;
    if (failoverType === "netwatch") {
      const key = String(check);
      const c = (usedChecks.get(key) || 0) + 1;
      usedChecks.set(key, c);
      if (c > 1) return `# ERROR: Host Check repetido (${check}). Debe ser DIFERENTE en cada WAN.\n`;
    }

    wans.push({
      i, iface, gw, check, wt, down, up, label,
      table: `to-ISP-${i}`,
      conn: `ISP${i}_conn`,
      pcqDown: `pcq-down${i}`,
      pcqUp: `pcq-up${i}`,
      L: `L${i}_`
    });
  }

  const gwMain = wans[mainWan-1]?.gw;
  if (!gwMain) return "# ERROR: WAN principal sin gateway\n";

  const { slots, gcdUsed, targetUsed } = buildSlotsSmart(wans);

  let t = "";
  t += "# ======================================\n";
  t += `#  S-MART ${mode} FULL + FAILOVER - ${brand}\n`;
  t += "#  PESO % INTELIGENTE: WAN sin % = 1 regla, WAN con % = reglas extra solo en esa WAN\n";
  if (gcdUsed) t += `#  MCD usado para reducir pesos: ${gcdUsed}\n`;
  if (targetUsed) t += `#  Target auto de reglas (aprox): ${targetUsed}\n`;
  t += "# ======================================\n\n";





  if (v === "7") {
    t += "/routing table\n";
    wans.forEach(w=> t += `add name=${q(w.table)} fib comment=${q(`S-MART Route to ISP-${w.i}`)}\n`);
    t += "\n";
  }

  
const antiFugaState = document.getElementById("antiFugaState")?.value || "on";
const startupDelay = document.getElementById("startupDelay")?.value || "10s";

if (failoverType === "netwatch" && antiFugaState === "on") {
  t += "# ===== ANTI-FUGA NETWATCH (OUTPUT ICMP -> routing-mark por WAN) =====\n";
  t += "/ip firewall mangle\n";
  wans.forEach(w=>{
    t += `add chain=output protocol=icmp dst-address=${w.check} action=mark-routing new-routing-mark=${q(w.table)} passthrough=no comment=${q("RW NETWATCH ANTI-FUGA (OUTPUT ICMP)")}\n`;
  });
  t += "\n";
}

  t += "/ip firewall mangle\n";
  if (mkLocalBypass) {
    t += `add chain=prerouting action=accept src-address-list="LOCAL-IP" dst-address-list="LOCAL-IP" comment=${q(`// LOCAL TRAFFIC BYPASS - ${brand} ${phone}`)}\n\n`;
  }

  if (mode === "NTH") {
    t += "# ===== 1) NTH -> MARK-CONNECTION =====\n";
    const nthTotal = slots.length;
    slots.forEach((w, idx)=>{
      const c = (idx === 0) ? ` comment=${q(`// S-MART NTH LOAD BALANCING - ${brand} ${phone}`)}` : "";
      t += `add chain=prerouting in-interface=${q(lan)} connection-state=new connection-mark=no-mark nth=${nthTotal},${idx+1} action=mark-connection new-connection-mark=${q(w.conn)} passthrough=yes${c}\n`;
    });
  } else {
    t += "# ===== 1) PCC -> MARK-CONNECTION =====\n";
    const div = slots.length;
    slots.forEach((w, rem)=>{
      const c = (rem === 0) ? ` comment=${q(`// S-MART PCC LOAD BALANCING - ${brand} ${phone}`)}` : "";
      t += `add chain=prerouting in-interface=${q(lan)} connection-state=new connection-mark=no-mark per-connection-classifier=both-addresses:${div}/${rem} action=mark-connection new-connection-mark=${q(w.conn)} passthrough=yes${c}\n`;
    });
  }
  t += "\n";

  if (mkAddrLists) {
    t += "# ===== Address-List ISPx (IPs por WAN, 24h) =====\n";
    if (mkSticky) {
      t += "# STICKY: 1 IP = 1 WAN (no se duplica)\n";
      wans.forEach(w=>{
        t += `add chain=prerouting in-interface=${q(lan)} connection-state=new connection-mark=${q(w.conn)} src-address-list=!${q("STICKY")} action=add-src-to-address-list address-list=${q(`ISP${w.i}`)} address-list-timeout=1d passthrough=yes\n`;
        t += `add chain=prerouting in-interface=${q(lan)} connection-state=new connection-mark=${q(w.conn)} src-address-list=!${q("STICKY")} action=add-src-to-address-list address-list=${q("STICKY")} address-list-timeout=1d passthrough=yes\n`;
      });
    } else {
      wans.forEach(w=>{
        t += `add chain=prerouting in-interface=${q(lan)} connection-mark=${q(w.conn)} action=add-src-to-address-list address-list=${q(`ISP${w.i}`)} address-list-timeout=1d passthrough=yes\n`;
      });
    }
    t += "\n";
  }

  t += "# ===== 2) ROUTING MARKS (POR CONNECTION-MARK) =====\n";
  wans.forEach((w, idx)=>{
    const c = (idx === 0) ? ` comment=${q(`S-MART Routing Mark to ISP-${w.i} // ${brand} ${phone}`)}` : "";
    t += `add chain=prerouting in-interface=${q(lan)} connection-mark=${q(w.conn)} action=mark-routing new-routing-mark=${q(w.table)} passthrough=no${c}\n`;
  });
  t += "\n";

  t += "# ===== 3) QoS PACKET-MARKS (POR ISP*_conn) =====\n";
  wans.forEach(w=>{
    const L = w.L;
    t += `# ---------------- WAN${w.i} (${w.label}) ----------------\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} out-interface=${q(lan)} new-packet-mark=${q(L+'PRIO1_down')} passthrough=no protocol=udp src-port=53 comment=${q(`WAN${w.i} DNS DOWN - ${brand} ${phone}`)}\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} in-interface=${q(lan)} new-packet-mark=${q(L+'PRIO1_up')} passthrough=no protocol=udp dst-port=53\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} out-interface=${q(lan)} new-packet-mark=${q(L+'PRIO3_down')} passthrough=no protocol=tcp src-port=80,443,8080,8081 comment=${q(`WAN${w.i} WEB DOWN - ${brand} ${phone}`)}\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} out-interface=${q(lan)} new-packet-mark=${q(L+'PRIO3_down')} passthrough=no protocol=udp src-port=80,443,8080,8081 comment=${q(`WAN${w.i} WEB QUIC/UDP DOWN - ${brand} ${phone}`)}\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} in-interface=${q(lan)} new-packet-mark=${q(L+'PRIO3_up')} passthrough=no protocol=tcp src-port=80,443,8080,8081\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} in-interface=${q(lan)} new-packet-mark=${q(L+'PRIO3_up')} passthrough=no protocol=udp src-port=80,443,8080,8081\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} out-interface=${q(lan)} packet-mark=no-mark new-packet-mark=${q(L+'PRIO8_down')} passthrough=no comment=${q(`WAN${w.i} OTHER DOWN - ${brand} ${phone}`)}\n`;
    t += `add chain=forward action=mark-packet connection-mark=${q(w.conn)} in-interface=${q(lan)} packet-mark=no-mark new-packet-mark=${q(L+'PRIO8_up')} passthrough=no\n\n`;
  });

  const cg = (failoverType === "ping") ? " check-gateway=ping" : "";
  t += "/ip route\n";
  wans.forEach(w=>{
    if (v === "7") {
      t += `add dst-address=0.0.0.0/0 gateway=${w.gw} routing-table=${q(w.table)} distance=1${cg} comment=${q(`ISP-${w.i}_PRIMARY S-MART Default Route to ISP-${w.i}`)}\n`;
    } else {
      t += `add dst-address=0.0.0.0/0 gateway=${w.gw} routing-mark=${q(w.table)} distance=1${cg} comment=${q(`ISP-${w.i}_PRIMARY S-MART Default Route to ISP-${w.i}`)}\n`;
    }

    if (failoverType !== "none") {
      let d = 2;
      for (let k=1;k<wans.length;k++){
        const bk = wans[(w.i-1+k)%wans.length];
        if (v === "7") {
          t += `add dst-address=0.0.0.0/0 gateway=${bk.gw} routing-table=${q(w.table)} distance=${d}${cg} comment=${q(`S-MART Backup (dist ${d}) for ISP-${w.i} via ISP-${bk.i}`)}\n`;
        } else {
          t += `add dst-address=0.0.0.0/0 gateway=${bk.gw} routing-mark=${q(w.table)} distance=${d}${cg} comment=${q(`S-MART Backup (dist ${d}) for ISP-${w.i} via ISP-${bk.i}`)}\n`;
        }
        d++;
      }
    }
  });

  t += `add dst-address=0.0.0.0/0 gateway=${gwMain} distance=1${cg} comment=${q(`ISP-${mainWan}_PRIMARY S-MART Main Default Route (WAN${mainWan})`)}\n`;
  if (failoverType !== "none") {
    let d=2;
    for (let i=1;i<=wans.length;i++){
      if (i===mainWan) continue;
      t += `add dst-address=0.0.0.0/0 gateway=${wans[i-1].gw} distance=${d}${cg} comment=${q(`S-MART Main Backup Default (dist ${d}) via WAN${i}`)}\n`;
      d++;
    }
  }
  t += "\n";

  if (failoverType === "netwatch") {
    wans.forEach(w=>{
      t += `add dst-address=${w.check} gateway=${w.gw} distance=1 scope=30 target-scope=10 comment=${q(`ISP-${w.i}_CHECK_ROUTE_${w.check}`)}\n`;
    });
    t += "\n";

    t += "/tool netwatch\n";
    wans.forEach(w=>{
      const disable = `/ip route disable [find dst-address="0.0.0.0/0" gateway=${w.gw}]; /log warning "WAN${w.i} DOWN -> DEFAULT ROUTES DISABLED"`;
      const enable  = `/ip route enable  [find dst-address="0.0.0.0/0" gateway=${w.gw}]; /log info "WAN${w.i} UP - DEFAULT ROUTES ENABLED"`;
      t += `add host=${w.check} interval=5s timeout=5s startup-delay=${startupDelay} down-script=${q(disable)} up-script=${q(enable)} comment=${q(`Netwatch WAN${w.i}`)}\n`;
    });
    t += "\n";
  }

  t += "/ip firewall nat\n";
  wans.forEach(w=>{
    t += `add chain=srcnat out-interface=${q(w.iface)} action=masquerade comment=${q(`Nat Masquerade to ISP-${w.i}`)}\n`;
  });

  if (mkQueueTree) {
    t += "\n/queue type\n";
    wans.forEach(w=>{
      t += `add name=${q(w.pcqDown)} kind=pcq pcq-classifier=dst-address pcq-rate=0\n`;
      t += `add name=${q(w.pcqUp)} kind=pcq pcq-classifier=src-address pcq-rate=0\n`;
    });

    t += "\n/queue tree\n";
    wans.forEach(w=>{
      const downLim = mbpsToLimit(w.down);
      const upLim = mbpsToLimit(w.up);
      const downMax = downLim ? ` max-limit=${downLim}` : "";
      const upMax = upLim ? ` max-limit=${upLim}` : "";

      const DL = `S-MART_DL_${w.label}`;
      const UL = `S-MART_UL_${w.label}`;

      t += `add name=${q(DL)} parent=global${downMax} priority=1 queue=default comment=${q(`S-MART DOWNLOAD ${w.label}`)}\n`;
      t += `add name=${q(`${w.label}_PRIO1_DN`)} parent=${q(DL)} packet-mark=${q(w.L+'PRIO1_down')} priority=1 queue=${q(w.pcqDown)}\n`;
      t += `add name=${q(`${w.label}_PRIO3_DN`)} parent=${q(DL)} packet-mark=${q(w.L+'PRIO3_down')} priority=3 queue=${q(w.pcqDown)}\n`;
      t += `add name=${q(`${w.label}_PRIO8_DN`)} parent=${q(DL)} packet-mark=${q(w.L+'PRIO8_down')} priority=8 queue=${q(w.pcqDown)}\n`;

      t += `add name=${q(UL)} parent=global${upMax} priority=1 queue=default comment=${q(`S-MART UPLOAD ${w.label}`)}\n`;
      t += `add name=${q(`${w.label}_PRIO1_UP`)} parent=${q(UL)} packet-mark=${q(w.L+'PRIO1_up')} priority=1 queue=${q(w.pcqUp)}\n`;
      t += `add name=${q(`${w.label}_PRIO3_UP`)} parent=${q(UL)} packet-mark=${q(w.L+'PRIO3_up')} priority=3 queue=${q(w.pcqUp)}\n`;
      t += `add name=${q(`${w.label}_PRIO8_UP`)} parent=${q(UL)} packet-mark=${q(w.L+'PRIO8_up')} priority=8 queue=${q(w.pcqUp)}\n\n`;
    });
  }

  

  // ===== ICMP SELECTIVO (ACEPTAR + BLOQUEAR) =====
  if (icmpBlockState === "on") {
    t += "\n# ===== ICMP SELECTIVO (ACEPTAR EN SU WAN + BLOQUEAR EN LAS DEMAS) =====\n";
    t += "/ip firewall filter\n";

    wans.forEach(wCheck=>{

      t += `add chain=output protocol=icmp dst-address=${wCheck.check} out-interface=${q(wCheck.iface)} action=accept comment=${q(`${brand} ${phone} ICMP ACEPTAR ${wCheck.check} WAN${wCheck.i}`)}\n`;

      wans.forEach(wOut=>{
        if (wCheck.i !== wOut.i) {
          t += `add chain=output protocol=icmp dst-address=${wCheck.check} out-interface=${q(wOut.iface)} action=drop comment=${q(`${brand} ${phone} ICMP BLOCK ${wCheck.check} NOT WAN${wCheck.i}`)}\n`;
        }
      });

    });
  }

  t += "\n# FIN\n";
  return t;
}

btnGen.addEventListener("click", (e)=>{ e.preventDefault(); output.value = genScript(); postUpdate(); showToast("Script generado"); });
btnCopy.addEventListener("click", async (e)=>{ e.preventDefault(); if(!output.value) return; await navigator.clipboard.writeText(output.value); showToast("Copiado ✅"); });
btnDownload.addEventListener("click", (e)=>{
  e.preventDefault();
  if(!output.value) return;
  const blob = new Blob([output.value], {type:"text/plain"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "REDES_WISP_S-MART_ULTRA.rsc";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Descargado");
});

let __regenTimer = null;
function postUpdate(){ if (rulesTxt) rulesTxt.textContent = (output.value ? String(countLines(output.value)) : "—"); }
function regenNow(){
  const s = genScript();
  output.value = s;
  postUpdate();
  if (statusTxt){
    statusTxt.textContent = String(s).startsWith("# ERROR") ? "Corrige los campos" : "Listo";
  }
}
function scheduleRegen(){ if (__regenTimer) clearTimeout(__regenTimer); __regenTimer = setTimeout(()=>{ try{ regenNow(); }catch(e){} }, 160); }
document.addEventListener("input", (e)=>{
  const t = e.target;
  if (!t || t.id === "output") return;
  if (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA") scheduleRegen();
}, true);
document.addEventListener("change", (e)=>{
  const t = e.target;
  if (!t || t.id === "output") return;
  if (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA") scheduleRegen();
}, true);

btnTheme?.addEventListener("click", ()=>{
  const root = document.documentElement;
  const cur = root.getAttribute("data-theme");
  root.setAttribute("data-theme", cur === "ember" ? "" : "ember");
  showToast(cur === "ember" ? "Tema: Neon" : "Tema: Ember");
});

(function fx(){
  const c = document.getElementById("fx");
  if (!c) return;
  const ctx = c.getContext("2d");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let w=0,h=0,dpr=1;
  function resize(){
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = c.width = Math.floor(innerWidth * dpr);
    h = c.height = Math.floor(innerHeight * dpr);
    c.style.width = innerWidth + "px";
    c.style.height = innerHeight + "px";
  }
  window.addEventListener("resize", resize, {passive:true});
  resize();

  const N = reduce ? 0 : Math.min(140, Math.floor((innerWidth*innerHeight)/18000));
  const ps = [];
  for (let i=0;i<N;i++){
    ps.push({
      x: Math.random()*w, y: Math.random()*h,
      r: (Math.random()*1.8+0.8)*dpr,
      vx: (Math.random()*0.45-0.225)*dpr,
      vy: (Math.random()*0.45-0.225)*dpr,
      a: Math.random()*0.55 + 0.18
    });
  }

  function step(){
    if (reduce) return;
    ctx.clearRect(0,0,w,h);

    const g = ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0, "rgba(124,58,237,0.10)");
    g.addColorStop(0.5, "rgba(6,182,212,0.06)");
    g.addColorStop(1, "rgba(34,197,94,0.08)");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,w,h);

    for (const p of ps){
      p.x += p.vx; p.y += p.vy;
      if (p.x < -50) p.x = w+50;
      if (p.x > w+50) p.x = -50;
      if (p.y < -50) p.y = h+50;
      if (p.y > h+50) p.y = -50;

      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${p.a})`;
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fill();
    }

    ctx.lineWidth = 1*dpr;
    for (let i=0;i<ps.length;i++){
      const a = ps[i];
      for (let j=i+1;j<ps.length;j+=3){
        const b = ps[j];
        const dx = a.x-b.x, dy=a.y-b.y;
        const dist = Math.sqrt(dx*dx+dy*dy);
        const max = 120*dpr;
        if (dist < max){
          const alpha = (1 - dist/max) * 0.10;
          ctx.strokeStyle = `rgba(6,182,212,${alpha})`;
          ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
        }
      }
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();

setTimeout(()=>{ try{ regenNow(); }catch(e){} }, 50);


// ===== STARTUP DELAY BUTTONS =====
document.querySelectorAll(".optBtn[data-delay]").forEach(btn=>{
  btn.addEventListener("click", ()=>{
    document.querySelectorAll(".optBtn[data-delay]").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("startupDelay").value = btn.dataset.delay;
    scheduleRegen();
  });
});

// ===== ANTI-FUGA BUTTONS =====
document.getElementById("antiOn")?.addEventListener("click", ()=>{
  document.getElementById("antiOn").classList.add("active");
  document.getElementById("antiOff").classList.remove("active");
  document.getElementById("antiFugaState").value = "on";
  scheduleRegen();
});

document.getElementById("antiOff")?.addEventListener("click", ()=>{
  document.getElementById("antiOff").classList.add("active");
  document.getElementById("antiOn").classList.remove("active");
  document.getElementById("antiFugaState").value = "off";
  scheduleRegen();
});


/* ===== SYNC WAN HEADER (Gateway + Check dinámico) ===== */
function syncWanHeaders(){
  const total = parseInt(document.getElementById("wans").value || "2");
  for(let i=1;i<=total;i++){
    const gwInput = document.getElementById(`gw${i}`);
    const checkInput = document.getElementById(`check${i}`);
    const mini = document.querySelector(`.wanToggle[data-wan="${i}"] .wanMini`);
    if(gwInput && checkInput && mini){
      mini.textContent = `Gateway ${gwInput.value} • Check ${checkInput.value}`;
    }
  }
}

// Hook inputs to auto update header
document.addEventListener("input", function(e){
  if(e.target && (e.target.id?.startsWith("gw") || e.target.id?.startsWith("check"))){
    syncWanHeaders();
  }
});


// ===== ICMP BLOCK BUTTONS =====
document.getElementById("icmpOn")?.addEventListener("click", ()=>{
  document.getElementById("icmpOn").classList.add("active");
  document.getElementById("icmpOff").classList.remove("active");
  document.getElementById("icmpBlockState").value = "on";
  scheduleRegen();
});

document.getElementById("icmpOff")?.addEventListener("click", ()=>{
  document.getElementById("icmpOff").classList.add("active");
  document.getElementById("icmpOn").classList.remove("active");
  document.getElementById("icmpBlockState").value = "off";
  scheduleRegen();
});
