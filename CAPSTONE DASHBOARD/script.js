// ==========================================
// 1. FIREBASE IMPORTS
// ==========================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, onValue, set, push, remove } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// ==========================================
// 2. THEME & UI LOGIC (EXECUTES FIRST)
// ==========================================
const themeBtn = document.getElementById('themeToggle');
const body = document.body;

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
// 3. FIREBASE CONFIGURATION
// ==========================================
// TODO: PASTE YOUR FIREBASE KEYS HERE
const firebaseConfig = {
    apiKey: "AIzaSyD... PASTE YOUR KEY HERE", 
    authDomain: "your-project.firebaseapp.com",
    databaseURL: "https://your-project-default-rtdb.firebaseio.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Database References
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
    Object.values(views).forEach(el => el.style.display = 'none');
    views[viewName].style.display = 'block';
    
    Object.values(navLinks).forEach(el => el.classList.remove('active'));
    navLinks[viewName].classList.add('active');
    
    const titles = { dashboard: "Dashboard Overview", logs: "History Logs", settings: "System Settings" };
    document.getElementById('page-title').innerText = titles[viewName];
}

navLinks.dashboard.addEventListener('click', () => switchView('dashboard'));
navLinks.logs.addEventListener('click', () => switchView('logs'));
navLinks.settings.addEventListener('click', () => switchView('settings'));

// ==========================================
// 5. LIVE SENSOR UPDATES
// ==========================================
onValue(sensorsRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
        document.getElementById('moistureVal').innerText = data.moisture || 0;
        document.getElementById('tempVal').innerText = data.temperature || 0;
        document.getElementById('nVal').innerText = data.nitrogen || 0;
        document.getElementById('pVal').innerText = data.phosphorus || 0;
        document.getElementById('kVal').innerText = data.potassium || 0;
        
        updateBar('barN', data.nitrogen, 200);
        updateBar('barP', data.phosphorus, 100);
        updateBar('barK', data.potassium, 200);
    }
});

function updateBar(id, val, max) {
    let pct = (val / max) * 100;
    if (pct > 100) pct = 100;
    document.getElementById(id).style.width = pct + "%";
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
        btnOn.classList.remove('btn-light');
        btnOn.classList.add('btn-light', 'active'); 
        iconDiv.classList.add('fa-spin', 'opacity-100');
        statusText.innerText = "STATUS: PUMPING...";
    } else {
        btnOn.classList.add('btn-light');
        iconDiv.classList.remove('fa-spin', 'opacity-100');
        iconDiv.classList.add('opacity-50');
        statusText.innerText = "STATUS: IDLE";
    }
});

document.getElementById('btnPumpOn').addEventListener('click', () => set(pumpRef, true));
document.getElementById('btnPumpOff').addEventListener('click', () => set(pumpRef, false));

// ==========================================
// 7. EXPORT LOGIC (Attach to Window)
// ==========================================
const logsTable = document.getElementById('logsTableBody');

onValue(logsRef, (snapshot) => {
    const data = snapshot.val();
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
});

// EXPORT TO EXCEL
window.exportToExcel = function() {
    const table = document.getElementById("logsTableExport");
    const wb = XLSX.utils.table_to_book(table, {sheet: "Sheet1"});
    XLSX.writeFile(wb, 'AquaFert_Logs.xlsx');
}

// EXPORT TO WORD
window.exportToWord = function() {
    const tableHTML = document.getElementById("logsTableExport").outerHTML;
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Log Export</title></head><body>";
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(header + tableHTML + "</body></html>");
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = 'AquaFert_Logs.doc';
    fileDownload.click();
    document.body.removeChild(fileDownload);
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
        document.getElementById('settingMoisture').value = d.minMoisture || 30;
        document.getElementById('settingNitrogen').value = d.targetNitrogen || 100;
    }
});

document.getElementById('btnSaveSettings').addEventListener('click', () => {
    set(settingsRef, {
        minMoisture: parseInt(document.getElementById('settingMoisture').value),
        targetNitrogen: parseInt(document.getElementById('settingNitrogen').value)
    }).then(() => alert("Configuration Saved!"));
});

// Connection Status
onValue(connectedRef, (snap) => {
    const statusDiv = document.getElementById('connectionStatus');
    if (snap.val() === true) {
        statusDiv.innerText = "Online";
        statusDiv.className = "text-success small fw-bold";
    } else {
        statusDiv.innerText = "Offline";
        statusDiv.className = "text-danger small fw-bold";
    }
});