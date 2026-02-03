// ==========================================
// 1. FIREBASE IMPORTS (CDN for Browser)
// ==========================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, onValue, set, remove } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";

// ==========================================
// 2. THEME & UI LOGIC (EXECUTES FIRST)
// ==========================================
const themeBtn = document.getElementById('themeToggle');
const body = document.body;

// Check if elements exist before adding listeners to prevent errors
if (themeBtn) {
    const icon = themeBtn.querySelector('i');
    
    // Check saved preference
    if (localStorage.getItem('theme') === 'light') {
        body.classList.add('light-mode');
        icon.classList.replace('fa-sun', 'fa-moon');
    }

    themeBtn.addEventListener('click', () => {
        body.classList.toggle('light-mode');
        if (body.classList.contains('light-mode')) {
            localStorage.setItem('theme', 'light');
            icon.classList.replace('fa-sun', 'fa-moon');
        } else {
            localStorage.setItem('theme', 'dark');
            icon.classList.replace('fa-moon', 'fa-sun');
        }
    });
}

// ==========================================
// 3. YOUR FIREBASE CONFIGURATION
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyAMe9zmj-36GP13O3OS_e2FSQUUAe3S33o",
    authDomain: "aquafert-8dc64.firebaseapp.com",
    databaseURL: "https://aquafert-8dc64-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "aquafert-8dc64",
    storageBucket: "aquafert-8dc64.firebasestorage.app",
    messagingSenderId: "1070582406148",
    appId: "1:1070582406148:web:466540fbbad53cb951e951",
    measurementId: "G-JNNG14BHCY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app); // Initialized as requested
const db = getDatabase(app);

// Database References
// Note: These paths match the structure we defined earlier
const sensorsRef = ref(db, 'aquafert/sensors');
const pumpRef = ref(db, 'aquafert/controls/pump');
const settingsRef = ref(db, 'aquafert/settings');
const logsRef = ref(db, 'aquafert/logs');
const connectedRef = ref(db, ".info/connected");

// ==========================================
// 4. NAVIGATION LOGIC
// ==========================================
const views = {
    dashboard: document.getElementById('view-dashboard'),
    logs: document.getElementById('view-logs'),
    settings: document.getElementById('view-settings')
};
const navLinks = {
    dashboard: document.getElementById('nav-dashboard'),
    logs: document.getElementById('nav-logs'),
    settings: document.getElementById('nav-settings')
};

function switchView(viewName) {
    // Hide all views
    Object.values(views).forEach(el => {
        if(el) el.style.display = 'none';
    });
    // Show selected view
    if(views[viewName]) views[viewName].style.display = 'block';
    
    // Update Sidebar "Active" class
    Object.values(navLinks).forEach(el => {
        if(el) el.classList.remove('active');
    });
    if(navLinks[viewName]) navLinks[viewName].classList.add('active');
    
    // Update Title
    const titles = { dashboard: "Dashboard Overview", logs: "History Logs", settings: "System Settings" };
    const pageTitle = document.getElementById('page-title');
    if(pageTitle) pageTitle.innerText = titles[viewName];
}

if(navLinks.dashboard) navLinks.dashboard.addEventListener('click', () => switchView('dashboard'));
if(navLinks.logs) navLinks.logs.addEventListener('click', () => switchView('logs'));
if(navLinks.settings) navLinks.settings.addEventListener('click', () => switchView('settings'));

// ==========================================
// 5. LIVE SENSOR UPDATES
// ==========================================
onValue(sensorsRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
        // Update Values
        if(document.getElementById('moistureVal')) document.getElementById('moistureVal').innerText = data.moisture || 0;
        if(document.getElementById('tempVal')) document.getElementById('tempVal').innerText = data.temperature || 0;
        if(document.getElementById('nVal')) document.getElementById('nVal').innerText = data.nitrogen || 0;
        if(document.getElementById('pVal')) document.getElementById('pVal').innerText = data.phosphorus || 0;
        if(document.getElementById('kVal')) document.getElementById('kVal').innerText = data.potassium || 0;
        
        // Update Bars
        updateBar('barN', data.nitrogen, 200);
        updateBar('barP', data.phosphorus, 100);
        updateBar('barK', data.potassium, 200);
    }
});

function updateBar(id, val, max) {
    const el = document.getElementById(id);
    if(el) {
        let pct = (val / max) * 100;
        if (pct > 100) pct = 100;
        el.style.width = pct + "%";
    }
}

// ==========================================
// 6. PUMP CONTROL LOGIC
// ==========================================
onValue(pumpRef, (snapshot) => {
    const isPumpOn = snapshot.val();
    const btnOn = document.getElementById('btnPumpOn');
    const btnOff = document.getElementById('btnPumpOff');
    const iconDiv = document.querySelector('.pump-status-icon i');
    const statusText = document.querySelector('.pump-text');

    if (isPumpOn) {
        if(btnOn) { btnOn.classList.remove('btn-light'); btnOn.classList.add('btn-light', 'active'); }
        if(iconDiv) { iconDiv.classList.add('fa-spin', 'opacity-100'); iconDiv.classList.remove('opacity-50'); }
        if(statusText) statusText.innerText = "STATUS: PUMPING...";
    } else {
        if(btnOn) btnOn.classList.add('btn-light');
        if(iconDiv) { iconDiv.classList.remove('fa-spin', 'opacity-100'); iconDiv.classList.add('opacity-50'); }
        if(statusText) statusText.innerText = "STATUS: IDLE";
    }
});

const btnPumpOn = document.getElementById('btnPumpOn');
const btnPumpOff = document.getElementById('btnPumpOff');

if(btnPumpOn) btnPumpOn.addEventListener('click', () => set(pumpRef, true));
if(btnPumpOff) btnPumpOff.addEventListener('click', () => set(pumpRef, false));

// ==========================================
// 7. EXPORT LOGIC (Attach to Window)
// ==========================================
const logsTable = document.getElementById('logsTableBody');

onValue(logsRef, (snapshot) => {
    const data = snapshot.val();
    if(logsTable) {
        logsTable.innerHTML = ""; 
        if (data) {
            const logArray = Object.values(data).reverse();
            logArray.forEach(log => {
                const row = `
                    <tr>
                        <td>${log.time || '--'}</td>
                        <td><span class="badge bg-secondary">${log.type || 'Info'}</span></td>
                        <td>${log.message}</td>
                        <td class="fw-bold">${log.value || '--'}</td>
                    </tr>`;
                logsTable.innerHTML += row;
            });
        } else {
            logsTable.innerHTML = '<tr><td colspan="4" class="text-center py-4">No logs available.</td></tr>';
        }
    }
});

// EXPORT TO EXCEL
window.exportToExcel = function() {
    const table = document.getElementById("logsTableExport");
    if(table) {
        const wb = XLSX.utils.table_to_book(table, {sheet: "Sheet1"});
        XLSX.writeFile(wb, 'AquaFert_Logs.xlsx');
    }
}

// EXPORT TO WORD
window.exportToWord = function() {
    const table = document.getElementById("logsTableExport");
    if(table) {
        const tableHTML = table.outerHTML;
        const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Log Export</title></head><body>";
        const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(header + tableHTML + "</body></html>");
        const fileDownload = document.createElement("a");
        document.body.appendChild(fileDownload);
        fileDownload.href = source;
        fileDownload.download = 'AquaFert_Logs.doc';
        fileDownload.click();
        document.body.removeChild(fileDownload);
    }
}

window.clearLogs = function() {
    if(confirm("Delete all history?")) remove(logsRef);
};

// ==========================================
// 8. SETTINGS
// ==========================================
onValue(settingsRef, (snap) => {
    const d = snap.val();
    if(d) {
        const elMoist = document.getElementById('settingMoisture');
        const elNitro = document.getElementById('settingNitrogen');
        if(elMoist) elMoist.value = d.minMoisture || 30;
        if(elNitro) elNitro.value = d.targetNitrogen || 100;
    }
});

const btnSave = document.getElementById('btnSaveSettings');
if(btnSave) {
    btnSave.addEventListener('click', () => {
        set(settingsRef, {
            minMoisture: parseInt(document.getElementById('settingMoisture').value),
            targetNitrogen: parseInt(document.getElementById('settingNitrogen').value)
        }).then(() => alert("Configuration Saved!"));
    });
}

// ==========================================
// 9. CONNECTION STATUS
// ==========================================
onValue(connectedRef, (snap) => {
    const statusDiv = document.getElementById('connectionStatus');
    if(statusDiv) {
        if (snap.val() === true) {
            statusDiv.innerText = "Online";
            statusDiv.className = "text-success small fw-bold";
        } else {
            statusDiv.innerText = "Offline";
            statusDiv.className = "text-danger small fw-bold";
        }
    }
});