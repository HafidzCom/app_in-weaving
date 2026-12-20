// =========================================================================
// 0. KONFIGURASI BRIDGE GOOGLE APPS SCRIPT API (WAJIB ISI URL /exec ANDA!)
// =========================================================================
const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbxqBQoA3KWTcy26MVn5_8NrJh_WJ6ONuHuOl4xW8h8rrRU_hLGx-amtqUm5vTMqTggU/exec';

(function initGasBridge() {
    if (typeof window.google !== 'undefined' && window.google.script && window.google.script.run) return;
    function createRunner(successHandler, failureHandler, userObject) {
        return new Proxy({}, {
            get: function(_target, prop) {
                if (prop === 'withSuccessHandler') return (fn) => createRunner(fn, failureHandler, userObject);
                if (prop === 'withFailureHandler') return (fn) => createRunner(successHandler, fn, userObject);
                if (prop === 'withUserObject')     return (obj) => createRunner(successHandler, failureHandler, obj);
                if (prop === 'then') return undefined;

                return function() {
                    const args = Array.prototype.slice.call(arguments);
                    if (!GAS_API_URL || GAS_API_URL.includes('GANTI_DENGAN_ID_DEPLOYMENT_ANDA')) {
                        const err = new Error('URL Backend Apps Script (GAS_API_URL) belum diisi di app.js.');
                        if (typeof failureHandler === 'function') failureHandler(err, userObject);
                        return;
                    }
                    fetch(GAS_API_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                        body: JSON.stringify({ action: String(prop), args: args }),
                        redirect: 'follow'
                    })
                    .then((res) => {
                        if (!res.ok) throw new Error('HTTP ' + res.status);
                        return res.json();
                    })
                    .then((payload) => {
                        if (payload && payload.__rpcError) throw new Error(payload.message || 'Server error');
                        if (typeof successHandler === 'function') {
                            successHandler(payload ? payload.result : undefined, userObject);
                        }
                    })
                    .catch((err) => {
                        if (typeof failureHandler === 'function') failureHandler(err, userObject);
                    });
                };
            }
        });
    }

    window.google = window.google || {};
    window.google.script = window.google.script || {};
    window.google.script.run = createRunner(null, null, null);
})();

// =========================================================================
// 0B. PENGENDALI INSTALL PWA (POPUP OTOMATIS BELUM TERINSTALL + LOGO)
// =========================================================================
window.deferredInstallPrompt = null;
window._installPopupShown = false;

window.isAppInstalled = function() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.matchMedia('(display-mode: window-controls-overlay)').matches ||
           window.navigator.standalone === true;
};

window.isIosDevice = function() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
};

window.tutupPopupBelumInstall = function(ingatSesi) {
    let el = document.getElementById('pwaBelumInstallModal');
    if (el) el.remove();
    if (ingatSesi) sessionStorage.setItem('skip_install_modal', '1');
};

window.tampilkanPopupBelumInstall = function() {
    if (window.isAppInstalled()) return;
    if (document.getElementById('pwaBelumInstallModal')) return;

    const isIos = window.isIosDevice();
    const siapInstall = !!window.deferredInstallPrompt;

    document.body.insertAdjacentHTML('beforeend', `
    <div id="pwaBelumInstallModal" class="fixed inset-0 z-[100001] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-200 shadow-2xl text-center animate-fade-in">
            <div class="relative w-20 h-20 mx-auto mb-3">
                <div class="w-20 h-20 rounded-2xl bg-slate-50 border-2 border-cyan-200 shadow-md p-1.5 flex items-center justify-center overflow-hidden">
                    <img src="./icon_192.png" alt="Logo App.in-Weaving" class="w-full h-full object-contain">
                </div>
                <span class="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-500 text-white border-2 border-white flex items-center justify-center shadow">
                    <span class="material-icons-round text-[16px]">download</span>
                </span>
            </div>

            <span class="inline-block bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full mb-2">
                Aplikasi Belum Terinstall
            </span>
            <h3 class="text-base font-black text-slate-800 leading-tight mb-1.5">Install App.in-Weaving</h3>
            <p class="text-[11px] font-medium text-slate-500 leading-relaxed mb-4">
                Aplikasi belum terpasang di perangkat ini. Install sekarang agar berjalan layar penuh seperti aplikasi asli dan dapat disematkan ke <b>Layar Utama Android</b>, <b>Taskbar</b>, atau <b>Start Bar Windows</b>.
            </p>

            <div id="pwaModalHint" class="hidden text-left bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 text-[10px] font-medium text-slate-600 leading-relaxed space-y-1.5"></div>

            <div class="space-y-2">
                <button id="btnModalInstallNow" type="button" onclick="window.triggerPwaInstall()" class="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-black text-xs py-3 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                    <span class="material-icons-round text-base">${isIos ? 'ios_share' : 'install_mobile'}</span>
                    ${siapInstall ? 'INSTALL APLIKASI SEKARANG' : (isIos ? 'CARA INSTALL DI IPHONE / IPAD' : 'INSTALL APLIKASI SEKARANG')}
                </button>
                <button type="button" onclick="window.tutupPopupBelumInstall(true)" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[11px] py-2.5 rounded-xl transition-all cursor-pointer">
                    Nanti Saja (Lanjut di Browser)
                </button>
            </div>
        </div>
    </div>`);
};

window.updateInstallUI = function() {
    const installed = window.isAppInstalled();
    const btnHdr = document.getElementById('btnInstallPwaHeader');
    const banner = document.getElementById('pwaInstallBanner');

    if (btnHdr) btnHdr.classList.toggle('hidden', installed);
    if (banner) banner.classList.toggle('hidden', installed || sessionStorage.getItem('hide_pwa_banner') === '1');

    // Jika popup sedang terbuka & browser baru saja siap install, segarkan tombolnya
    const btnModal = document.getElementById('btnModalInstallNow');
    const hintBox = document.getElementById('pwaModalHint');
    if (btnModal && window.deferredInstallPrompt) {
        btnModal.innerHTML = `<span class="material-icons-round text-base">install_mobile</span> INSTALL APLIKASI SEKARANG`;
        if (hintBox) hintBox.classList.add('hidden');
    }

    // Tampilkan popup otomatis 1x saat dibuka lewat browser (belum terinstall)
    const appReady = document.getElementById('appBottomMenu') && !document.getElementById('appBottomMenu').classList.contains('hidden');
    if (!installed && appReady && !window._installPopupShown && sessionStorage.getItem('skip_install_modal') !== '1') {
        window._installPopupShown = true;
        setTimeout(() => {
            if (!window.isAppInstalled()) window.tampilkanPopupBelumInstall();
        }, 600);
    }
};

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.deferredInstallPrompt = e;
    window.updateInstallUI();
});

window.addEventListener('appinstalled', () => {
    window.deferredInstallPrompt = null;
    window.tutupPopupBelumInstall(false);
    window.updateInstallUI();
    window.showPostInstallGuide();
});

window.triggerPwaInstall = async function() {
    if (window.isAppInstalled()) {
        window.showPostInstallGuide();
        return;
    }
    if (window.deferredInstallPrompt) {
        window.deferredInstallPrompt.prompt();
        const choice = await window.deferredInstallPrompt.userChoice;
        window.deferredInstallPrompt = null;
        window.updateInstallUI();
        if (choice && choice.outcome === 'accepted') {
            window.tutupPopupBelumInstall(false);
            window.showToast('Memasang App.in-Weaving...', 'info');
        }
        return;
    }

    // Fallback jika dibuka di iOS Safari atau browser yang tidak memicu prompt otomatis (mis. browser dalam WhatsApp)
    if (!document.getElementById('pwaBelumInstallModal')) {
        window.tampilkanPopupBelumInstall();
    }
    const hintBox = document.getElementById('pwaModalHint');
    if (hintBox) {
        hintBox.classList.remove('hidden');
        if (window.isIosDevice()) {
            hintBox.innerHTML = `
                <b class="text-slate-800 block">Langkah Install di iPhone / iPad (Safari):</b>
                <div>1. Ketuk ikon <b>Share</b> (kotak dengan panah ke atas) di bawah layar.</div>
                <div>2. Pilih <b>Add to Home Screen / Tambahkan ke Layar Utama</b>.</div>
                <div>3. Ketuk <b>Add / Tambah</b>.</div>`;
        } else {
            hintBox.innerHTML = `
                <b class="text-slate-800 block">Install Manual dari Menu Browser:</b>
                <div>• <b>Android (Chrome):</b> Pastikan dibuka di <b>Google Chrome</b> (bukan browser dalam WhatsApp), lalu ketuk titik tiga <b>⋮</b> di kanan atas → pilih <b>Install aplikasi / Tambahkan ke Layar Utama</b>.</div>
                <div>• <b>PC (Chrome / Edge):</b> Klik ikon <b>Install</b> di ujung kanan kotak alamat URL, atau klik menu <b>⋮</b> → <b>Apps / Simpan &amp; bagikan</b> → <b>Install App.in-Weaving</b>.</div>`;
        }
    }
};

window.showPostInstallGuide = function() {
    let old = document.getElementById('pwaGuideModal');
    if (old) old.remove();
    document.body.insertAdjacentHTML('beforeend', `
    <div id="pwaGuideModal" class="fixed inset-0 z-[100001] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-sm w-full p-5 border border-slate-200 shadow-2xl animate-fade-in">
            <div class="flex items-center gap-3 border-b border-slate-100 pb-3 mb-3">
                <img src="./logo_192.png" alt="Logo" class="w-12 h-12 rounded-xl border border-slate-200 shadow-sm bg-white p-0.5 object-contain">
                <div>
                    <h3 class="text-sm font-black text-emerald-600">Aplikasi Berhasil Terpasang!</h3>
                    <p class="text-[10px] font-bold text-slate-500">App.in-Weaving siap digunakan seperti aplikasi asli</p>
                </div>
            </div>
            <div class="space-y-2.5 text-[11px] text-slate-600 font-medium leading-relaxed mb-4">
                <div class="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex items-start gap-2">
                    <span class="material-icons-round text-cyan-600 text-lg shrink-0">desktop_windows</span>
                    <div>
                        <b class="text-slate-800 block">Windows (Taskbar, Start Bar, Desktop):</b>
                        Centang <b>Pin to taskbar</b>, <b>Pin to Start</b>, atau <b>Desktop shortcut</b> pada dialog browser. Atau klik menu <b>⋮</b> di pojok kanan atas jendela aplikasi → <b>Pin to taskbar</b>.
                    </div>
                </div>
                <div class="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex items-start gap-2">
                    <span class="material-icons-round text-emerald-600 text-lg shrink-0">android</span>
                    <div>
                        <b class="text-slate-800 block">Android:</b>
                        Ikon <b>App.in-Weaving</b> otomatis terpasang di <b>Layar Utama / App Drawer</b> layaknya aplikasi Android asli.
                    </div>
                </div>
            </div>
            <button type="button" onclick="document.getElementById('pwaGuideModal').remove()" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 rounded-xl shadow active:scale-95 transition-all">MENGERTI</button>
        </div>
    </div>`);
};

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
            console.warn('SW registration skipped:', err);
        });
    });
}

// =========================================================================
// 1. STATE GLOBAL, HELPER AMAN & TOAST MODERN
// =========================================================================
let db = {
    mesin: [], jadwal: [], grup_mesin: [], artikel: [], detail_artikel: [],
    weaving_order: [], suplier: [], informasi: [], sdm: null, stop: [],
    user_list: [], sudah_efisiensi: [], sudah_potong: [], server_shift: null
};
window.activeMenu = '';
window.currentUser = null;
window.sessionToken = null;
window.isTabLocked = false;

const PETA_GRUP_AREA = {
    'GM.01': 'PN', 'GM.02': 'ITM', 'GM.03': 'PC', 'GM.04': 'SL',
    'GM.05': 'SB', 'GM.06': 'SK',  'GM.07': 'GH9'
};

window.appEsc = function(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
};
window.dtEsc = window.appEsc;

window.getGrupArea = function(m) {
    if (!m) return 'LAIN';
    let g = String(m.id_grup_mesin || m.id_grupmesin || m.id_grup || '').trim().toUpperCase();
    if (PETA_GRUP_AREA[g]) return PETA_GRUP_AREA[g];
    let id = String(m.id_mesin || m.no_mesin || '').trim().toUpperCase();
    if (PETA_GRUP_AREA[id.substring(0, 5)]) return PETA_GRUP_AREA[id.substring(0, 5)];
    let pref = id.split('-')[0];
    if (['PN', 'ITM', 'PC', 'SL', 'SB', 'SK', 'GH9'].indexOf(pref) > -1) return pref;
    return 'LAIN';
};

window.isMesinJalan = function(m) {
    if (!m) return false;
    let st = String(m.status || '').trim().toUpperCase();
    if (st === 'A' || st === 'ACTIVE') return true;
    if (st === 'NA' || st === 'NON ACTIVE' || st === 'STOP') return false;
    let sk = String(m.saklar || m.status_saklar || '').trim();
    if (sk === '1') return true;
    if (sk === '2') return false;
    let sm = String(m.status_mesin || '').trim().toUpperCase();
    return (sm === '' || sm === 'RUNNING' || sm === 'SETTING');
};

if (localStorage.getItem('theme_dark') === 'true') {
    document.documentElement.classList.add('dark');
}

window.setSplashState = function(pesan, isError) {
    let st = document.getElementById('splashStatus');
    let sp = document.getElementById('splashSpinner');
    let rb = document.getElementById('splashRetryBtn');
    if (st) {
        st.innerText = pesan;
        st.className = isError ? 'text-rose-400 text-xs font-bold leading-relaxed' : 'text-slate-300 text-xs font-medium tracking-wide';
    }
    if (sp) {
        sp.innerText = isError ? 'error_outline' : 'autorenew';
        sp.className = isError ? 'material-icons-round text-rose-500 text-3xl mb-2' : 'material-icons-round text-cyan-400 animate-spin text-2xl mb-2';
    }
    if (rb) rb.classList.toggle('hidden', !isError);
};

window.showToast = function(teks, tipe) {
    let el = document.getElementById('appGlobalToast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'appGlobalToast';
        el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:76px;z-index:99999;max-width:92%;padding:9px 16px;border-radius:999px;font:700 11px Inter,system-ui,sans-serif;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.32);transition:opacity .2s;pointer-events:none;text-align:center;display:flex;align-items:center;gap:6px;';
        document.body.appendChild(el);
    }
    const warna = tipe === 'ok' ? '#059669' : (tipe === 'err' ? '#e11d48' : (tipe === 'warning' ? '#d97706' : '#1e293b'));
    const ikon  = tipe === 'ok' ? 'check_circle' : (tipe === 'err' ? 'error' : (tipe === 'warning' ? 'warning' : 'sync'));
    el.style.background = warna;
    el.innerHTML = `<span class="material-icons-round" style="font-size:15px">${ikon}</span><span>${window.appEsc(teks)}</span>`;
    el.style.opacity = '1';
    clearTimeout(window.globalToastTimer);
    if (tipe !== 'info') window.globalToastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2800);
};
window.dtToast = window.showToast;

window.handleAuthExpired = function(msg) {
    window.currentUser = null;
    window.sessionToken = null;
    if (typeof window.updateGlobalUserInfo === 'function') window.updateGlobalUserInfo();
    window.showToast(msg || "Sesi berakhir, silakan masuk kembali", "warning");
    if (typeof window.bukaModalAkun === 'function') window.bukaModalAkun();
};

window.cekInformasiBaru = function(data) {
    let currentCount = typeof data === 'number' ? data : (Array.isArray(data) ? data.length : 0);
    if (currentCount === 0) return;
    let savedCount = parseInt(localStorage.getItem('app_info_count'), 10) || 0;
    if (currentCount > savedCount) {
        let audio = document.getElementById('notifSound');
        if (audio) audio.play().catch(() => {});
        window.showToast("Ada pengumuman baru di Dashboard!", "info");
        let btnInfo = document.getElementById('nav-dashboard');
        if (btnInfo && !document.getElementById('badgeInfo')) {
            btnInfo.insertAdjacentHTML('beforeend',
                '<span id="badgeInfo" class="absolute top-1 right-1/4 flex h-2.5 w-2.5"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 border border-slate-900"></span></span>');
        }
        localStorage.setItem('app_info_count', currentCount);
    } else if (savedCount === 0) {
        localStorage.setItem('app_info_count', currentCount);
    }
};

setInterval(() => {
    if (!window.isTabLocked && !document.hidden && window.currentUser !== null) {
        google.script.run.withSuccessHandler(cnt => window.cekInformasiBaru(cnt)).cekInfoTerbaru_Live();
    }
}, 120000);

const IDLE_LIMIT_MS = 10 * 60 * 1000;
let lastActivityTs = Date.now();
const touchActivity = () => { lastActivityTs = Date.now(); };
['touchstart', 'click', 'keydown', 'scroll'].forEach(ev =>
    document.addEventListener(ev, touchActivity, { passive: true, capture: true })
);

function cekIdleTimeout() {
    if (window.currentUser !== null && (Date.now() - lastActivityTs) >= IDLE_LIMIT_MS) {
        if (typeof window.logoutApp === 'function') window.logoutApp(true);
        if (typeof window.showAppAlert === 'function') {
            window.showAppAlert("Sesi Berakhir", "Tidak ada aktivitas selama 10 menit. Sesi otomatis ditutup.", "warning");
        }
    }
}
setInterval(cekIdleTimeout, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) cekIdleTimeout(); });

window.pantauProses = function(namaProses, idTombol, opsi) {
    opsi = opsi || {};
    let sudahBeres = false, waktuMulai = Date.now();
    let elTombol = typeof idTombol === 'string' ? document.getElementById(idTombol) : (idTombol || null);
    let teksAsliTombol = elTombol ? elTombol.innerHTML : null;
    let timerTampil = null;

    let timerPeringatan = setTimeout(() => {
        if (sudahBeres) return;
        timerTampil = setInterval(() => {
            if (sudahBeres) { clearInterval(timerTampil); return; }
            let detik = Math.floor((Date.now() - waktuMulai) / 1000);
            if (elTombol) elTombol.innerHTML = `<span class="material-icons-round animate-spin" style="font-size:14px;vertical-align:middle;">autorenew</span> Memproses... (${detik}d)`;
        }, 1000);
        if (!opsi.diam) window.showToast(`"${namaProses}" agak lambat, menunggu server...`, "warning");
    }, 6000);

    let timerTimeout = setTimeout(() => {
        if (sudahBeres) return;
        sudahBeres = true;
        clearTimeout(timerPeringatan);
        if (timerTampil) clearInterval(timerTampil);
        if (elTombol) { elTombol.innerHTML = teksAsliTombol; elTombol.disabled = false; }
        if (idTombol === 'splashStatus') {
            window.setSplashState("Server tidak merespons (timeout 30 detik). Periksa koneksi internet atau URL Backend.", true);
        } else if (typeof window.showAppAlert === 'function') {
            window.showAppAlert("Waktu Tunggu Habis", `Server tidak merespons setelah 30 detik untuk "${namaProses}".`, "error");
        }
    }, 30000);

    return {
        selesai: function() {
            let sempatTimeout = sudahBeres;
            sudahBeres = true;
            clearTimeout(timerPeringatan);
            clearTimeout(timerTimeout);
            if (timerTampil) clearInterval(timerTampil);
            if (elTombol) { elTombol.innerHTML = teksAsliTombol; elTombol.disabled = false; }
            return sempatTimeout;
        }
    };
};

document.addEventListener('touchmove', function(e) {
    if (!e.target.closest('.overflow-y-auto, .overflow-x-auto, .custom-scrollbar')) e.preventDefault();
}, { passive: false });

const appWrapperUtama = document.getElementById('appWrapperUtama');
function syncPosisiVisual() {
    if (!window.visualViewport || !appWrapperUtama) return;
    let offsetTop = window.visualViewport.offsetTop || 0;
    appWrapperUtama.style.transform = offsetTop > 0.5 ? `translateY(${-offsetTop}px)` : '';
}
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => setTimeout(syncPosisiVisual, 50));
    window.visualViewport.addEventListener('scroll', syncPosisiVisual);
}
document.addEventListener('focusout', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
        setTimeout(() => { syncPosisiVisual(); window.scrollTo({ top: 0, behavior: 'smooth' }); }, 150);
    }
}, true);

window.switchMenu = function(namaMenu, elemenDiklik) {
    try {
        if (window.activeMenu === 'Efisiensi' && namaMenu !== 'Efisiensi' && typeof window.efiFlush === 'function') {
            window.efiFlush();
        }
    } catch (e) {}

    window.activeMenu = namaMenu;
    document.querySelectorAll('.nav-item').forEach(m => {
        m.classList.remove('text-cyan-400', 'drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]');
        m.classList.add('text-slate-400');
        let t = m.querySelector('span:nth-child(2)');
        if (t) { t.classList.remove('font-bold'); t.classList.add('font-medium'); }
    });
    if (elemenDiklik) {
        elemenDiklik.classList.remove('text-slate-400');
        elemenDiklik.classList.add('text-cyan-400', 'drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]');
        let t = elemenDiklik.querySelector('span:nth-child(2)');
        if (t) { t.classList.remove('font-medium'); t.classList.add('font-bold'); }
    }

    const contentArea = document.getElementById('appContentArea');
    ['layarDashboard', 'formProduksi', 'formPotong', 'formDowntime'].forEach(id => {
        let el = document.getElementById(id);
        if (el) {
            if (contentArea && el.parentElement !== contentArea) contentArea.appendChild(el);
            el.classList.add('hidden'); el.classList.remove('flex'); el.style.display = 'none';
        }
    });

    let target = 'layarDashboard';
    if (namaMenu === 'Efisiensi') target = 'formProduksi';
    else if (namaMenu === 'Potong') target = 'formPotong';
    else if (namaMenu === 'Downtime') target = 'formDowntime';

    let targetEl = document.getElementById(target);
    if (targetEl) {
        targetEl.classList.remove('hidden'); targetEl.classList.add('flex'); targetEl.style.display = 'flex';
    } else {
        window.showToast(`Modul "${namaMenu}" tidak ditemukan.`, 'err');
        return;
    }

    try {
        if (namaMenu === 'Efisiensi' && typeof window.efiFilterMesin === 'function') window.efiFilterMesin();
        else if (namaMenu === 'Potong' && typeof window.hpFilterMesin === 'function') window.hpFilterMesin();
        else if (namaMenu === 'Downtime' && typeof window.dtRenderList === 'function') window.dtRenderList();
        else if (namaMenu === 'Dashboard') {
            let badge = document.getElementById('badgeInfo');
            if (badge) badge.remove();
            if (typeof window.updateDashboardSummary === 'function') window.updateDashboardSummary();
            let btnInfo = document.getElementById('tabInformasi');
            if (typeof window.loadInfoContent === 'function' && btnInfo) window.loadInfoContent('informasi', btnInfo);
        }
    } catch (errRender) { console.error(`Error render menu ${namaMenu}:`, errRender); }
};

window.muatDataServer = function(isRefresh) {
    let btnRef = document.getElementById('btnRefreshGlobal');
    if (btnRef) btnRef.classList.add('animate-spin');
    if (!isRefresh) window.setSplashState("Mengambil data dari server...", false);
    let _p = !isRefresh ? window.pantauProses('Memuat Data Awal', 'splashStatus', { diam: true }) : null;

    google.script.run.withSuccessHandler(function(res) {
        if (_p) _p.selesai();
        if (btnRef) btnRef.classList.remove('animate-spin');

        if (res && res.success) {
            try {
                const sdmCache = db.sdm;
                db = res.data || {};
                if (isRefresh && sdmCache) db.sdm = sdmCache;

                window.cekInformasiBaru(db.informasi);
                if (typeof window.initEfisiensiForm === 'function') window.initEfisiensiForm();
                if (typeof window.hpInitForm === 'function') window.hpInitForm();
                if (typeof window.dtInit === 'function') window.dtInit(!isRefresh);

                if (!isRefresh) {
                    window.startAppDirectly();
                    window.updateInstallUI();
                } else {
                    window.updateGlobalUserInfo();
                    window.updateDashboardSummary();
                    if (window.activeMenu === 'Dashboard') {
                        let btnInfo = document.getElementById('tabInformasi');
                        if (btnInfo) window.loadInfoContent('informasi', btnInfo);
                    }
                    window.showToast("Data berhasil disegarkan âœ“", "ok");
                }
            } catch (errInit) {
                console.error('Init error:', errInit);
                window.setSplashState("Error menyiapkan tampilan: " + (errInit.message || errInit), true);
            }
        } else {
            let msg = (res && res.message) || "Server mengembalikan respons gagal.";
            if (!isRefresh) window.setSplashState("Gagal memuat data: " + msg, true);
            else window.showAppAlert("Gagal Memuat Data", msg, "error");
        }
    }).withFailureHandler(function(err) {
        if (_p) _p.selesai();
        if (btnRef) btnRef.classList.remove('animate-spin');
        let msg = (err && err.message) ? err.message : "Tidak dapat terhubung ke server.";
        if (!isRefresh) window.setSplashState("Gagal terhubung: " + msg, true);
        else window.showAppAlert("Gagal Terhubung", msg, "error");
    }).getInitDataEntryKilat();
};

// =========================================================================
// 2. LOGIKA MODUL DASHBOARD
// =========================================================================
window.sdmDataState = [];
window.isLoggingIn = false;

window.isJadwalLibur = function(valRegu) {
    let r = String(valRegu || '').trim().toUpperCase();
    return (r === '' || r === 'L' || r === 'LIBUR' || r === '-');
};

window.startAppDirectly = function() {
    let splash = document.getElementById('splashScreen');
    try {
        document.getElementById('appBottomMenu').classList.remove('hidden');
        window.syncDarkModeIcon();
        window.updateGlobalUserInfo();
        window.updateDashboardSummary();
        let btnDash = document.getElementById('nav-dashboard');
        if (btnDash) window.switchMenu('Dashboard', btnDash);
    } catch (e) { console.error(e); }

    if (splash) {
        setTimeout(() => {
            splash.style.opacity = '0';
            setTimeout(() => { splash.style.display = 'none'; }, 450);
        }, 120);
    }
};

window.updateDashboardSummary = function() {
    let mesinList = db.mesin || [];
    let jln = 0, stp = 0, targetEfi = 0;
    let shiftChar = (document.getElementById('akunShiftView') && document.getElementById('akunShiftView').value || 'Pagi').charAt(0).toLowerCase();

    mesinList.forEach(m => {
        if (window.isMesinJalan(m)) {
            jln++;
            if (String(m[shiftChar] || '').trim().toUpperCase() === 'Y') targetEfi++;
        } else { stp++; }
    });
    let sudah = (window.mesinSudahInput || db.sudah_efisiensi || []).length;
    let totalShiftEfi = Math.max(targetEfi + sudah, sudah);

    let elJ = document.getElementById('dashStatJalan');
    let elS = document.getElementById('dashStatStop');
    let elE = document.getElementById('dashStatEfi');
    if (elJ) elJ.innerText = jln;
    if (elS) elS.innerText = stp;
    if (elE) elE.innerText = `${sudah}/${totalShiftEfi}`;
};

window.showAppAlert = function(title, message, type = 'error', callback = null) {
    let e = document.getElementById('customAppAlert');
    if (e) e.remove();

    let i  = type === 'success' ? 'task_alt' : (type === 'warning' ? 'warning' : 'error_outline');
    let c  = type === 'success' ? 'text-emerald-500' : (type === 'warning' ? 'text-amber-500' : 'text-rose-500');
    let bg = type === 'success' ? 'bg-emerald-50' : (type === 'warning' ? 'bg-amber-50' : 'bg-rose-50');
    let b  = type === 'success' ? 'bg-emerald-600 hover:bg-emerald-700' : (type === 'warning' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-rose-600 hover:bg-rose-700');

    window.closeCustomAlert = function() {
        let el = document.getElementById('customAppAlert');
        if (el) el.remove();
        if (callback && typeof callback === 'function') callback();
    };

    const esc = window.appEsc;
    document.body.insertAdjacentHTML('beforeend', `
    <div id="customAppAlert" class="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
        <div class="bg-white w-full max-w-[300px] rounded-2xl shadow-2xl p-6 text-center animate-fade-in border border-slate-200">
            <div class="mx-auto w-14 h-14 ${bg} rounded-full flex items-center justify-center mb-3.5 border-4 border-white shadow-inner">
                <span class="material-icons-round ${c} text-3xl">${i}</span>
            </div>
            <h3 class="text-sm font-black text-slate-800 mb-1.5">${esc(title)}</h3>
            <p class="text-[11px] font-semibold text-slate-500 leading-relaxed whitespace-pre-line">${esc(message)}</p>
            <button onclick="window.closeCustomAlert()" class="w-full mt-5 ${b} text-white font-black text-xs py-2.5 rounded-xl shadow-md active:scale-95 transition-all tracking-widest">TUTUP</button>
        </div>
    </div>`);
};

window.bukaModalAkun = function() {
    window.populateDropdownUser();
    let modal = document.getElementById('modalAkunLogin');
    let alertBox = document.getElementById('akunAlert');
    if (alertBox) alertBox.classList.add('hidden');
    if (modal) {
        modal.classList.remove('hidden'); modal.classList.add('flex');
        setTimeout(() => { let pass = document.getElementById('akunPassword'); if (pass && !pass.disabled) pass.focus(); }, 120);
    }
};

window.tutupModalAkun = function() {
    let modal = document.getElementById('modalAkunLogin');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

window.toggleDarkMode = function() {
    let isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme_dark', isDark ? 'true' : 'false');
    window.syncDarkModeIcon();
};

window.syncDarkModeIcon = function() {
    let ic = document.getElementById('iconDarkModeHeader');
    if (!ic) return;
    let isDark = document.documentElement.classList.contains('dark');
    ic.innerText = isDark ? 'light_mode' : 'dark_mode';
    ic.className = isDark ? 'material-icons-round text-[15px] text-amber-400' : 'material-icons-round text-[15px] text-slate-300';
};

window.loadInfoContent = function(kategori, el) {
    document.querySelectorAll('.info-tab').forEach(t =>
        t.className = "info-tab flex-1 py-2.5 text-[11px] font-bold text-slate-400 transition-colors relative text-center border-b-2 border-transparent"
    );
    if (el) el.className = "info-tab flex-1 py-2.5 text-[11px] font-black text-cyan-600 transition-colors relative text-center border-b-2 border-cyan-500";

    let area = document.getElementById('infoContentArea');
    if (!area) return;
    area.innerHTML = '';

    if (kategori === 'sdm') {
        window.markAsRead('sdm');
        area.innerHTML = `
        <div class="grid grid-cols-12 gap-2 mb-3">
            <input type="date" id="filterSDMTgl" onchange="window.applyFilterSDM()" class="col-span-5 border border-slate-300 p-2 rounded-xl text-[11px] outline-none focus:border-cyan-500 bg-white font-bold text-slate-700">
            <select id="filterSDMShift" onchange="window.applyFilterSDM()" class="col-span-4 border border-slate-300 p-2 rounded-xl text-[11px] outline-none focus:border-cyan-500 bg-white font-bold text-slate-700">
                <option value="">Semua Shift</option><option value="Pagi">Pagi</option><option value="Sore">Sore</option><option value="Malam">Malam</option>
            </select>
            <select id="filterSDMRegu" onchange="window.applyFilterSDM()" class="col-span-3 border border-slate-300 p-2 rounded-xl text-[11px] outline-none focus:border-cyan-500 bg-white font-bold text-slate-700">
                <option value="">Regu</option><option value="RG.A">RG.A</option><option value="RG.B">RG.B</option><option value="RG.C">RG.C</option><option value="RG.D">RG.D</option>
            </select>
        </div>
        <div id="sdmListContainer"><div class="text-center py-12 text-xs font-bold text-slate-400 flex flex-col items-center gap-2"><span class="material-icons-round animate-spin text-cyan-500 text-2xl">autorenew</span><span>Memuat Data SDM...</span></div></div>`;

        const tampilkanSdm = () => {
            window.rebuildSdmDataState();
            let ss = db.server_shift || {};
            let elTgl = document.getElementById('filterSDMTgl');
            let elShf = document.getElementById('filterSDMShift');
            if (elTgl && !elTgl.value) elTgl.value = ss.tgl || new Date().toISOString().split('T')[0];
            if (elShf && (ss.shift || (document.getElementById('akunShiftView') || {}).value)) {
                elShf.value = ss.shift || document.getElementById('akunShiftView').value;
            }
            window.applyFilterSDM();
        };

        if (db.sdm !== null) tampilkanSdm();
        else {
            google.script.run.withSuccessHandler(res => {
                db.sdm = (res && res.success) ? (res.data || []) : [];
                tampilkanSdm();
            }).withFailureHandler(() => {
                let c = document.getElementById('sdmListContainer');
                if (c) c.innerHTML = `<div class="text-center text-xs text-rose-500 py-8 font-bold">Gagal memuat data SDM. Coba lagi.</div>`;
            }).getSdmData();
        }
        return;
    }

    ['pengumuman', 'produksi', 'mesin'].forEach(c => window.markAsRead(c));
    const esc = window.appEsc;
    let today = new Date(); today.setHours(0, 0, 0, 0);

    let groups = [
        { key: 'pengumuman', title: 'PENGUMUMAN', icon: 'campaign', color: 'text-cyan-600', border: 'border-cyan-500' },
        { key: 'produksi',   title: 'INFORMASI PRODUKSI', icon: 'precision_manufacturing', color: 'text-emerald-600', border: 'border-emerald-500' },
        { key: 'mesin',      title: 'INFORMASI MESIN', icon: 'build_circle', color: 'text-amber-600', border: 'border-amber-500' }
    ];
    let isLog = window.currentUser !== null;

    groups.forEach(grp => {
        let dList = (db.informasi || []).filter(i => {
            if (String(i.kategori || '').toLowerCase() !== grp.key) return false;
            if (i.kadaluwarsa && String(i.kadaluwarsa).trim() !== '') {
                let expDate = window.parseDateInfo(i.kadaluwarsa);
                if (expDate && expDate < today) return false;
            }
            return true;
        }).sort((a, b) => {
            const rank = (st) => { let s = String(st || '').toUpperCase().trim(); return s === 'TOP' ? 1 : (s === 'PRIORITAS' ? 2 : 3); };
            let rA = rank(a.status), rB = rank(b.status);
            if (rA !== rB) return rA - rB;
            return (window.parseDateInfo(b.tanggal) || 0) - (window.parseDateInfo(a.tanggal) || 0);
        });

        let btnTambahProdHtml = '', formTambahProdHtml = '';
        if (grp.key === 'produksi') {
            let btnAct = isLog ? "document.getElementById('formTambahInfo').classList.toggle('hidden')" : "window.bukaModalAkun()";
            let btnCls = isLog ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-slate-200 text-slate-600 hover:bg-slate-300";
            btnTambahProdHtml = `<button onclick="${btnAct}" class="px-2.5 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer ${btnCls}"><span class="material-icons-round text-[13px]">${isLog ? 'add_circle' : 'lock'}</span> TAMBAH INFO</button>`;
            formTambahProdHtml = `
            <div id="formTambahInfo" class="hidden bg-white p-3.5 rounded-xl border border-emerald-300 shadow-sm mb-3">
                <input type="text" id="infoJudulProd" class="w-full border border-slate-300 p-2 rounded-lg text-xs font-bold mb-2 outline-none focus:border-cyan-500" placeholder="Judul Informasi Produksi...">
                <textarea id="infoIsiProd" class="w-full border border-slate-300 p-2 rounded-lg text-xs font-medium mb-2 h-16 resize-none custom-scrollbar outline-none focus:border-cyan-500" placeholder="Rincian informasi..."></textarea>
                <div class="grid grid-cols-2 gap-2 mb-3">
                    <div><label class="text-[9px] font-bold text-slate-500 block mb-1">Status Prioritas</label><select id="infoStatusProd" class="w-full border border-slate-300 p-2 rounded-lg text-xs font-bold outline-none focus:border-cyan-500 bg-white"><option value="Normal">Normal</option><option value="Prioritas">Prioritas</option><option value="TOP">TOP</option></select></div>
                    <div><label class="text-[9px] font-bold text-slate-500 block mb-1">Kadaluwarsa <span class="font-normal text-slate-400">(Opsional)</span></label><input type="date" id="infoExpiredProd" class="w-full border border-slate-300 p-2 rounded-lg text-xs font-bold outline-none focus:border-cyan-500 bg-white"></div>
                </div>
                <button onclick="window.submitInfoData('produksi')" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 rounded-lg shadow flex justify-center items-center gap-1.5 active:scale-95 transition-all cursor-pointer"><span class="material-icons-round text-[15px]">send</span> KIRIM INFORMASI</button>
            </div>`;
        }

        let cardsHtml = dList.length === 0
            ? `<div class="bg-white/60 rounded-xl p-4 border border-dashed border-slate-200 text-center"><p class="text-slate-400 text-[11px] font-semibold">Belum ada ${grp.title.toLowerCase()} aktif.</p></div>`
            : dList.map(d => {
                let sUpp = String(d.status || '').toUpperCase().trim();
                let warnaBatas = sUpp === 'TOP' ? 'border-l-rose-500' : (sUpp === 'PRIORITAS' ? 'border-l-amber-500' : 'border-l-cyan-500');
                let ic = esc(d.ikon || (sUpp === 'TOP' ? 'priority_high' : (sUpp === 'PRIORITAS' ? 'warning' : 'notifications')));
                let statusBadge = sUpp === 'TOP'
                    ? `<span class="bg-rose-500 text-white px-2 py-0.5 rounded text-[8px] font-black tracking-widest uppercase ml-2 animate-pulse shadow-sm">TOP</span>`
                    : (sUpp === 'PRIORITAS' ? `<span class="bg-amber-500 text-white px-2 py-0.5 rounded text-[8px] font-black tracking-widest uppercase ml-2 shadow-sm">PRIORITAS</span>` : '');
                let expText = (d.kadaluwarsa && String(d.kadaluwarsa).trim() !== '') ? ` <span class="text-rose-400 font-black">&bull; Berakhir: ${esc(d.kadaluwarsa)}</span>` : '';

                return `
                <div class="bg-white rounded-xl p-3 border border-slate-200 shadow-sm border-l-4 ${warnaBatas} flex gap-3 mb-2.5">
                    <div class="flex-none"><div class="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200"><span class="material-icons-round text-slate-500 text-lg">${ic}</span></div></div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-xs font-black text-slate-800 mb-0.5 flex items-center flex-wrap">${esc(d.judul)} ${statusBadge}</h3>
                        <p class="text-[9px] font-bold text-slate-400 mb-1 uppercase tracking-wider">${esc(d.tanggal)}${expText}</p>
                        <p class="text-[11px] text-slate-600 font-medium whitespace-pre-line leading-relaxed">${esc(d.isi)}</p>
                    </div>
                </div>`;
            }).join('');

        area.insertAdjacentHTML('beforeend', `
        <div class="mb-4">
            <div class="flex items-center justify-between border-b-2 ${grp.border} pb-1.5 mb-2.5">
                <div class="flex items-center gap-1.5"><span class="material-icons-round ${grp.color} text-[18px]">${grp.icon}</span><h2 class="text-[11px] font-black text-slate-700 uppercase tracking-wider">${grp.title} <span class="text-slate-400 font-bold">(${dList.length})</span></h2></div>
                ${btnTambahProdHtml}
            </div>
            ${formTambahProdHtml}
            <div>${cardsHtml}</div>
        </div>`);
    });
};

window.populateDropdownUser = function() {
    let sel = document.getElementById('akunUsername'), pass = document.getElementById('akunPassword');
    let btn = document.getElementById('btnAkunLogin'), banner = document.getElementById('akunLiburBanner');
    let reguView = document.getElementById('akunReguView'), list = db.user_list || [];
    if (!sel || !reguView) return;

    let reguAktif = reguView.value.toUpperCase().trim();
    let libur = window.isJadwalLibur(reguAktif);
    if (banner) banner.classList.toggle('hidden', !libur);

    if (libur) {
        sel.innerHTML = '<option value="">-- Sedang Libur --</option>'; sel.disabled = true; sel.classList.add('locked-input', 'opacity-60');
        if (pass) { pass.value = ''; pass.placeholder = 'Dinonaktifkan (Shift Libur)'; pass.disabled = true; pass.classList.add('locked-input', 'opacity-60'); }
        if (btn) { btn.disabled = true; btn.className = 'w-full bg-slate-300 text-slate-500 font-black text-xs py-3 rounded-xl cursor-not-allowed flex items-center justify-center gap-1.5'; btn.innerHTML = `<span class="material-icons-round text-[16px]">event_busy</span> SHIFT LIBUR`; }
        return;
    }

    sel.disabled = false; sel.classList.remove('locked-input', 'opacity-60');
    if (pass) { pass.placeholder = 'Masukkan kata sandi...'; pass.disabled = false; pass.classList.remove('locked-input', 'opacity-60'); }
    if (btn) { btn.disabled = false; btn.className = 'w-full bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs py-3 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer'; btn.innerHTML = `<span class="material-icons-round text-[16px]">how_to_reg</span> VALIDASI IDENTITAS`; }

    let coreMatch = reguAktif.match(/[A-D]/), coreRegu = coreMatch ? coreMatch[0] : '';
    let cocok = list.filter(u => {
        let roleUser = String(u.role || '').toUpperCase().trim();
        return roleUser === reguAktif || (coreRegu && roleUser.endsWith(coreRegu));
    });
    if (cocok.length === 0) cocok = list;

    const esc = window.appEsc;
    let opts = '<option value="">-- Pilih Nama --</option>', seen = new Set();
    cocok.forEach(u => {
        let nm = u.nama_lengkap || u.id_user;
        if (nm && !seen.has(nm)) { seen.add(nm); opts += `<option value="${esc(nm)}">${esc(nm)}</option>`; }
    });
    sel.innerHTML = opts;
    if (sel.options.length > 1) sel.selectedIndex = 1;
};

window.updateGlobalUserInfo = function() {
    let isLoggedIn = window.currentUser !== null && !!window.sessionToken;
    let nameToDisplay = isLoggedIn ? (window.currentUser.nama_lengkap || window.currentUser.id_user) : "";

    let today = new Date(), offset = today.getTimezoneOffset() * 60000;
    let hour = today.getHours(), shiftVal = 'Malam', defaultObj = new Date(today);
    if (hour >= 0 && hour < 7) { shiftVal = 'Malam'; defaultObj.setDate(defaultObj.getDate() - 1); }
    else if (hour >= 7 && hour < 15) { shiftVal = 'Pagi'; }
    else if (hour >= 15 && hour < 23) { shiftVal = 'Sore'; }

    let tglStr = (db.server_shift && db.server_shift.tgl) || (new Date(defaultObj.getTime() - offset)).toISOString().split('T')[0];
    if (db.server_shift && db.server_shift.shift) shiftVal = db.server_shift.shift;
    let tglParts = tglStr.split('-'), tglFormat = `${tglParts[2]}-${tglParts[1]}-${tglParts[0]}`;

    let namaRegu = (db.server_shift && db.server_shift.regu) || 'Libur';
    if (namaRegu === 'Libur' && db.jadwal) {
        let jd01 = db.jadwal.find(j => j.tanggal === tglStr);
        if (jd01 && jd01[shiftVal.toLowerCase()]) namaRegu = String(jd01[shiftVal.toLowerCase()]).trim().toUpperCase();
    }
    let sedangLibur = window.isJadwalLibur(namaRegu);

    let regInput = document.getElementById('akunReguView'); if (regInput) regInput.value = namaRegu;
    let shfInput = document.getElementById('akunShiftView'); if (shfInput) shfInput.value = shiftVal;
    let btnIn = document.getElementById('headerBtnLogin'); if (btnIn) btnIn.classList.toggle('hidden', isLoggedIn);
    let btnOut = document.getElementById('headerBtnLogout'); if (btnOut) btnOut.classList.toggle('hidden', !isLoggedIn);

    document.querySelectorAll('.bg-slate-900.text-white.flex.justify-between').forEach(header => {
        if (!header.classList.contains('user-injected')) {
            header.classList.add('user-injected');
            let rightWrapper = document.createElement('div');
            rightWrapper.className = 'user-injected-wrapper flex items-center gap-2 transition-opacity duration-200';
            rightWrapper.innerHTML = `<div class="flex items-center border-l border-slate-700 pl-2.5 shrink-0"><div class="flex flex-col text-right"><span class="text-[10px] font-black text-cyan-400 uppercase leading-tight mb-0.5 app-uname"></span><span class="text-[8px] font-bold text-slate-300 leading-tight mb-0.5 app-ushift"></span><span class="text-[9px] font-black text-white leading-tight app-utgl"></span></div></div>`;
            header.appendChild(rightWrapper);
        }
        let u = header.querySelector('.app-uname'); if (u) u.innerText = nameToDisplay;
        let s = header.querySelector('.app-ushift'); if (s) s.innerText = `${namaRegu} / ${shiftVal}`;
        let t = header.querySelector('.app-utgl'); if (t) t.innerText = tglFormat;
        let wrapper = header.querySelector('.user-injected-wrapper');
        if (wrapper) wrapper.classList.toggle('hidden', !isLoggedIn);
    });

    const lockConfigs = [
        { id: 'formProduksi', judul: 'Efisiensi Mesin', ikon: 'speed',              textC: 'text-cyan-600', bgC: 'bg-cyan-50', icC: 'text-cyan-500' },
        { id: 'formPotong',   judul: 'Hasil Potong',    ikon: 'content_cut',        textC: 'text-blue-600', bgC: 'bg-blue-50', icC: 'text-blue-500' },
        { id: 'formDowntime', judul: 'Modul Downtime',  ikon: 'power_settings_new', textC: 'text-rose-600', bgC: 'bg-rose-50', icC: 'text-rose-500' }
    ];

    lockConfigs.forEach(cfg => {
        let formEl = document.getElementById(cfg.id);
        if (!formEl) return;
        Array.from(formEl.children).forEach(c => {
            if (!c.classList.contains('auth-lock-screen') && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') c.style.display = '';
        });

        let lockScreen = formEl.querySelector('.auth-lock-screen');
        if (isLoggedIn) { if (lockScreen) lockScreen.remove(); return; }
        if (!lockScreen) {
            lockScreen = document.createElement('div');
            lockScreen.className = 'auth-lock-screen absolute top-[60px] bottom-[62px] inset-x-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] px-4';
            formEl.appendChild(lockScreen);
        }

        lockScreen.innerHTML = sedangLibur
            ? `<div class="bg-white p-6 rounded-2xl border border-amber-300 shadow-2xl text-center max-w-[290px] w-full animate-fade-in"><div class="w-14 h-14 mx-auto rounded-full bg-amber-50 flex items-center justify-center mb-3 border-2 border-amber-200"><span class="material-icons-round text-amber-500 text-3xl">event_busy</span></div><h2 class="font-black text-sm text-amber-600 mb-1 uppercase tracking-wide">Shift Sedang Libur (L)</h2><p class="text-[11px] font-medium text-slate-500 leading-relaxed">Jadwal shift ${window.appEsc(shiftVal)} hari ini libur. Input pada modul <b>${cfg.judul}</b> dinonaktifkan sementara.</p></div>`
            : `<div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xl text-center max-w-[290px] w-full animate-fade-in"><div class="w-14 h-14 mx-auto rounded-full ${cfg.bgC} flex items-center justify-center mb-3 border-2 border-white shadow-inner"><span class="material-icons-round ${cfg.icC} text-3xl">${cfg.ikon}</span></div><h2 class="font-black text-base ${cfg.textC} mb-1">${cfg.judul}</h2><p class="text-[11px] font-medium text-slate-500 leading-relaxed mb-4">Sesi dikunci. Silakan validasi identitas terlebih dahulu untuk mulai bekerja.</p><button onclick="window.bukaModalAkun()" class="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"><span class="material-icons-round text-sm">login</span> MASUK SEKARANG</button></div>`;
    });
};

window.loginDariAkun = function() {
    if (window.isLoggingIn) return;
    let reguView = document.getElementById('akunReguView');
    if (reguView && window.isJadwalLibur(reguView.value)) {
        window.showToast("Shift sedang libur (L), login dinonaktifkan.", "warning");
        return;
    }

    let u = document.getElementById('akunUsername').value;
    let p = document.getElementById('akunPassword').value.trim();
    let alertBox = document.getElementById('akunAlert'), btn = document.getElementById('btnAkunLogin');
    if (!u || !p) { alertBox.innerText = "Silakan pilih nama dan masukkan kata sandi!"; alertBox.classList.remove('hidden'); return; }

    window.isLoggingIn = true; btn.disabled = true;
    btn.innerHTML = `<span class="material-icons-round animate-spin text-sm">autorenew</span> MEMVERIFIKASI...`;
    alertBox.classList.add('hidden');

    google.script.run.withSuccessHandler(res => {
        btn.disabled = false; btn.innerHTML = `<span class="material-icons-round text-[16px]">how_to_reg</span> VALIDASI IDENTITAS`;
        window.isLoggingIn = false;
        if (res && res.success && res.token) {
            window.currentUser = res.user; window.sessionToken = res.token;
            document.getElementById('akunPassword').value = '';
            window.tutupModalAkun(); window.updateGlobalUserInfo();
            window.showToast(`Selamat bertugas, ${res.user.nama_lengkap} âœ“`, "ok");
            if (window.activeMenu === 'Dashboard') window.loadInfoContent('informasi', document.getElementById('tabInformasi'));
            if (typeof window.efiTanyaSisaAntrian === 'function') window.efiTanyaSisaAntrian();
        } else {
            alertBox.innerText = (res && res.message) || "Kata sandi salah!"; alertBox.classList.remove('hidden');
        }
    }).withFailureHandler(err => {
        btn.disabled = false; btn.innerHTML = `<span class="material-icons-round text-[16px]">how_to_reg</span> VALIDASI IDENTITAS`;
        window.isLoggingIn = false;
        alertBox.innerText = "Gagal terhubung ke server: " + (err && err.message ? err.message : ""); alertBox.classList.remove('hidden');
    }).loginUserServer(u, p);
};

window.logoutApp = function(silent) {
    if (window.sessionToken) google.script.run.logoutUserServer(window.sessionToken);
    window.currentUser = null; window.sessionToken = null;
    window.updateGlobalUserInfo();
    if (!silent) window.showToast("Sesi ditutup", "info");
    let btnDash = document.getElementById('nav-dashboard');
    if (btnDash) window.switchMenu('Dashboard', btnDash);
};

window.checkUnreadInfo = function() {
    let rMap = JSON.parse(localStorage.getItem('weaving_read_info') || '{}');
    let unreadInfo = (db.informasi || []).filter(x => ['pengumuman', 'produksi', 'mesin'].includes(String(x.kategori || '').toLowerCase())).some(item => !rMap[item.judul || item.tanggal]);
    let bInfo = document.getElementById('badge-informasi');
    if (bInfo) bInfo.classList.toggle('hidden', !unreadInfo);
};

window.markAsRead = function(cat) {
    let rMap = JSON.parse(localStorage.getItem('weaving_read_info') || '{}');
    (db.informasi || []).filter(x => String(x.kategori || '').toLowerCase() === cat).forEach(item => { rMap[item.judul || item.tanggal] = true; });
    localStorage.setItem('weaving_read_info', JSON.stringify(rMap));
    window.checkUnreadInfo();
};

window.parseDateInfo = function(dateStr) {
    if (!dateStr) return null;
    let s = String(dateStr).trim();
    if (s.includes('/')) { let p = s.split('/'); return new Date(p[2], p[1] - 1, p[0]); }
    return new Date(s);
};

window.normalizeRegu = function(v) {
    let s = String(v || '').toUpperCase().replace(/[^A-Z]/g, '').replace(/^(REGU|RG)/, '');
    return /^[A-D]$/.test(s) ? 'RG.' + s : '';
};

window.rebuildSdmDataState = function(sourceArr) {
    let src = sourceArr || db.sdm || [];
    window.sdmDataState = src.map(s => {
        let idSdm = String(s.id_sdm || '').trim();
        if (idSdm.length >= 10 && /^\d{8}$/.test(idSdm.substring(2, 10))) {
            let t = idSdm.substring(2, 10); s.tanggal = `${t.substring(0, 4)}-${t.substring(4, 6)}-${t.substring(6, 8)}`;
            let parts = idSdm.split(/[\/-]/);
            if (parts.length >= 4) { s.shift = parts[2].charAt(0).toUpperCase() + parts[2].slice(1).toLowerCase(); s.regu = parts[3]; }
        }
        return s;
    });
    return window.sdmDataState;
};

window.submitInfoData = function(kategori) {
    let j = document.getElementById('infoJudulProd').value.trim();
    let i = document.getElementById('infoIsiProd').value.trim();
    let statusVal = document.getElementById('infoStatusProd').value;
    let expVal = document.getElementById('infoExpiredProd').value;
    if (!j || !i) { window.showAppAlert("Peringatan", "Judul dan rincian wajib diisi!", "warning"); return; }

    let tglObj = new Date(), d = String(tglObj.getDate()).padStart(2, '0'), m = String(tglObj.getMonth() + 1).padStart(2, '0');
    let tglHariIni = `${d}/${m}/${tglObj.getFullYear()}`, expFormatted = '';
    if (expVal) { let parts = expVal.split('-'); if (parts.length === 3) expFormatted = `${parts[2]}/${parts[1]}/${parts[0]}`; }

    let newInfo = {
        kategori, judul: j, tanggal: tglHariIni, kadaluwarsa: expFormatted, isi: i, status: statusVal,
        warna: statusVal === 'TOP' ? 'border-l-rose-500' : (statusVal === 'Prioritas' ? 'border-l-amber-500' : 'border-l-cyan-500'),
        ikon: statusVal === 'TOP' ? 'priority_high' : (statusVal === 'Prioritas' ? 'warning' : 'info')
    };
    let btn = document.querySelector('#formTambahInfo button');
    btn.disabled = true; btn.innerHTML = '<span class="material-icons-round animate-spin text-sm">autorenew</span> MENGIRIM...';
    let _pInfo = window.pantauProses('Simpan Informasi', btn);

    google.script.run.withSuccessHandler(res => {
        _pInfo.selesai();
        if (res && res.authExpired) { window.handleAuthExpired(res.message); return; }
        if (res && res.success) {
            db.informasi.unshift(newInfo);
            window.showToast("Informasi berhasil dikirim âœ“", "ok");
            window.loadInfoContent('informasi', document.getElementById('tabInformasi'));
        } else { window.showAppAlert("Gagal", (res && res.message) || "Gagal menyimpan", "error"); }
    }).withFailureHandler(err => {
        if (!_pInfo.selesai()) window.showAppAlert("Terputus", err.message, "error");
    }).saveInformasi(newInfo, window.sessionToken);
};

window.formatKeterangan = function(textStr) {
    const esc = window.appEsc;
    if (!textStr || textStr === '-') return '-';
    return String(textStr).split('\n').map(line => {
        if (line.includes('||')) {
            let [nm, kt] = line.split('||');
            return `<span class="font-bold text-slate-700">${esc(nm.trim())}</span> <span class="text-[9px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 block mt-0.5 mb-1.5">${esc(kt.trim() || 'Tanpa Ket')}</span>`;
        }
        return esc(line);
    }).join('\n');
};

window.parseJmlMesin = function(str) {
    let result = {};
    if (!str || String(str).trim() === '' || String(str).trim() === '-') return result;
    String(str).split('||').forEach(seg => {
        let parts = seg.split('='); if (parts.length < 2) return;
        let label = parts[0].trim().toUpperCase(), value = parts.slice(1).join('=').trim(); if (!value) return;
        if (label.includes('GH9')) result.gh9 = value;
        else if (label.includes('SK') && label.includes('SL')) result.sk_sl = value;
        else if (label.includes('ITM')) result.itm_pn = value;
    });
    return result;
};

window.refreshDataSdm = function() {
    let c = document.getElementById('sdmListContainer');
    if (c) c.innerHTML = `<div class="text-center py-12 text-xs font-bold text-slate-400 flex flex-col items-center gap-2"><span class="material-icons-round animate-spin text-cyan-500 text-2xl">autorenew</span><span>Memeriksa Data SDM terbaru...</span></div>`;
    google.script.run.withSuccessHandler(res => {
        db.sdm = (res && res.success) ? (res.data || []) : [];
        window.rebuildSdmDataState(); window.applyFilterSDM();
        window.showToast("Data SDM diperbarui", "ok");
    }).withFailureHandler(() => {
        window.showToast("Gagal memeriksa Data SDM", "err"); window.applyFilterSDM();
    }).getSdmData(true);
};

window.applyFilterSDM = function() {
    let fTgl   = (document.getElementById('filterSDMTgl') || {}).value || '';
    let fTgl8  = fTgl ? fTgl.replace(/-/g, '') : '';
    let fShift = ((document.getElementById('filterSDMShift') || {}).value || '').trim().toLowerCase();
    let fRegu  = ((document.getElementById('filterSDMRegu') || {}).value || '').trim().toUpperCase();
    let container = document.getElementById('sdmListContainer');
    if (!container) return;

    let filteredData = window.sdmDataState.filter(s => {
        let idSdm = String(s.id_sdm || '').trim().toUpperCase();
        let sTgl = String(s.tanggal || '').trim(), sShf = String(s.shift || '').trim().toLowerCase(), sReg = String(s.regu || '').trim().toUpperCase();
        let matchTgl = fTgl === '' || sTgl === fTgl || (idSdm.length >= 10 && idSdm.substring(2, 10) === fTgl8);
        let matchShift = fShift === '' || sShf === fShift || idSdm.includes('/' + fShift.toUpperCase() + '/') || idSdm.includes('-' + fShift.toUpperCase() + '-');
        let matchRegu = fRegu === '' || sReg === fRegu || (idSdm.length >= 4 && idSdm.slice(-4) === fRegu);
        return matchTgl && matchShift && matchRegu;
    });

    const esc = window.appEsc;
    if (filteredData.length === 0) {
        let tglLabel = fTgl ? fTgl.split('-').reverse().join('-') : 'Semua Tanggal';
        let shfLabel = fShift ? ('Shift ' + fShift.charAt(0).toUpperCase() + fShift.slice(1)) : 'Semua Shift';
        let regLabel = fRegu ? (' â€¢ ' + fRegu) : '';
        container.innerHTML = `<div class="flex items-center justify-center min-h-[50vh] px-2"><div class="bg-white border border-slate-200 rounded-2xl shadow-md p-6 max-w-sm w-full text-center animate-fade-in"><div class="w-16 h-16 mx-auto rounded-2xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center mb-4 shadow-inner"><span class="material-icons-round text-amber-500 text-3xl">manage_accounts</span></div><div class="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full text-[10px] font-black text-slate-600 mb-3"><span class="material-icons-round text-[13px] text-cyan-600">event_note</span><span>${esc(tglLabel)} &bull; ${esc(shfLabel)}${esc(regLabel)}</span></div><h3 class="text-sm font-black text-slate-800 tracking-wide mb-1.5">SDM Belum Diatur</h3><p class="text-[11px] font-medium text-slate-500 leading-relaxed mb-5">Data SDM untuk tanggal dan shift tersebut belum diatur. Silakan hubungi <b>atasan / supervisor</b> Anda untuk pengaturan SDM.</p><button type="button" onclick="window.refreshDataSdm()" class="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black shadow-sm active:scale-95 transition-all cursor-pointer"><span class="material-icons-round text-[16px]">refresh</span> CEK ULANG DATA SDM</button></div></div>`;
        return;
    }

    container.innerHTML = filteredData.map(s => {
        const buildBox = (title, content, extraCls = '') => (content && String(content).trim() !== '' && String(content).trim() !== '-')
            ? `<div class="bg-slate-50 border border-slate-200 p-2 rounded-lg ${extraCls}"><span class="block text-[10px] font-black text-slate-700 mb-1 uppercase tracking-wider">${esc(title)}</span><span class="block text-[11px] text-slate-600 font-medium leading-relaxed whitespace-pre-line">${window.formatKeterangan(content)}</span></div>` : '';
        let mc = window.parseJmlMesin(s.jml_mesin);
        let ketHTML = (s.keterangan && s.keterangan !== '-')
            ? `<div class="px-3 pb-3 mt-1"><div class="bg-amber-50 border border-amber-200 p-2.5 rounded-lg"><span class="block text-[10px] font-black text-amber-700 mb-1.5 uppercase tracking-wider flex items-center gap-1"><span class="material-icons-round text-[12px]">edit_note</span> KETERANGAN LAPORAN</span><ul class="list-disc pl-4 text-[10px] text-amber-800 font-medium leading-relaxed">${String(s.keterangan).split('\n').map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : '';

        return `
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-3.5">
            <div class="bg-slate-800 text-white px-4 py-2.5 flex justify-between items-center"><div class="flex items-center gap-2"><span class="material-icons-round text-cyan-400 text-[18px]">calendar_month</span><span class="font-extrabold text-xs tracking-wider">${esc(s.tanggal || '-')}</span></div><span class="bg-cyan-500 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-sm">${esc(s.regu || '-')} / ${esc(s.shift || '-')}</span></div>
            <div class="grid grid-cols-3 divide-x divide-slate-100 bg-white border-b border-slate-100 p-3 text-center">
                <div><span class="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Hadir</span><span class="block text-lg font-black text-emerald-500">${parseInt(s.jumlah, 10) || 0}</span></div>
                <div><span class="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Absen</span><span class="block text-lg font-black text-rose-500">${!s.absen || s.absen === '-' ? 0 : (String(s.absen).match(/org/g) || []).length}</span></div>
                <div><span class="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Support</span><span class="block text-lg font-black text-blue-500">${!s.support || s.support === '-' ? 0 : (String(s.support).match(/org/g) || []).length}</span></div>
            </div>
            <div class="p-3 grid grid-cols-2 gap-2 pb-0">${buildBox('Boiler', s.boiler)}${buildBox('WarpSiz', s.warpsiz)}${buildBox('GH9' + (mc.gh9 ? ` (${mc.gh9})` : ''), s.gh9)}${buildBox('SK & SL' + (mc.sk_sl ? ` (${mc.sk_sl})` : ''), s.sk_sl)}${buildBox('ITM, PN, PC, SB' + (mc.itm_pn ? ` (${mc.itm_pn})` : ''), s.itm_pn)}</div>
            <div class="px-3 pb-3">${buildBox('Sambung', s.sambung, 'mt-2')}</div>
            <div class="px-3 pb-2">
                <div class="bg-rose-50 border border-rose-200 p-2 rounded-lg mb-2"><span class="block text-[10px] font-black text-rose-700 mb-1 uppercase tracking-wider flex items-center gap-1"><span class="material-icons-round text-[12px]">person_off</span> KARYAWAN ABSEN</span><span class="block text-[10px] text-rose-600 font-medium whitespace-pre-line">${s.absen && s.absen !== '-' ? esc(s.absen) : 'Tidak ada absensi'}</span></div>
                <div class="bg-blue-50 border border-blue-200 p-2 rounded-lg"><span class="block text-[10px] font-black text-blue-700 mb-1 uppercase tracking-wider flex items-center gap-1"><span class="material-icons-round text-[12px]">group_add</span> KARYAWAN SUPPORT</span><span class="block text-[10px] text-blue-600 font-medium whitespace-pre-line">${s.support && s.support !== '-' ? esc(s.support) : 'Tidak ada bantuan'}</span></div>
            </div>
            ${ketHTML}
        </div>`;
    }).join('');
};

// =========================================================================
// 3. LOGIKA MODUL EFISIENSI V5
// =========================================================================
const AREAS_LIST = ['PN', 'ITM', 'PC', 'SB', 'SL', 'SK', 'GH9'];
let efiDataState = { speed: 0, konstanta: 0, target: 0, c_tipe: 'Y', pick_artikel: 1, pick_sekarang: 0, total_output: 0, area: 'PN' };
window.mesinSudahInput = [];

const EFI_LS_KEY = 'efiQueue_v5';
window.efiQueue = []; window.efiSnaps = {}; window.efiFlushing = false; window.efiFlushAgain = false; window.efiNeedReapply = false;

window.efiUpdateQueueUI = function() {
    let n = window.efiQueue.length;
    let banner = document.getElementById('efiQueueBanner'), txt = document.getElementById('efiQueueText'), badge = document.getElementById('navBadgeEfi');
    if (banner) banner.classList.toggle('hidden', n === 0);
    if (txt) txt.innerText = `${n} mesin menunggu dikirim ke server`;
    if (badge) { badge.innerText = n; badge.classList.toggle('hidden', n === 0); }
};

window.efiQueueSave = function() { try { localStorage.setItem(EFI_LS_KEY, JSON.stringify(window.efiQueue)); } catch (e) {} window.efiUpdateQueueUI(); };
window.efiQueueLoad = function() {
    try { window.efiQueue = JSON.parse(localStorage.getItem(EFI_LS_KEY) || '[]') || []; } catch (e) { window.efiQueue = []; }
    if (window.efiQueue.length) window.efiNeedReapply = true;
    window.efiUpdateQueueUI();
};
window.efiFindMesin = function(id) { return (db.mesin || []).find(x => x.id_mesin === id || x.no_mesin === id); };

window.efiApplyLocalMesin = function(p) {
    let m = window.efiFindMesin(p.id_mesin);
    if (!m) return null;
    let snap = Object.assign({}, m);
    let pk = parseFloat(p.pick_sekarang) || 0;
    ['c_kain', 'c_lalu', 'pick_sebelumnya', 'pick'].forEach(k => { if (k in m) m[k] = pk; });
    let kol = String(p.id_produksi || '').slice(-1).toLowerCase();
    if ((kol === 'p' || kol === 's' || kol === 'm') && (kol in m)) m[kol] = 'N';
    if ('potong' in m) m.potong = 0;
    return snap;
};

window.efiReapplyAntrian = function() {
    if (!window.efiNeedReapply || !db.mesin) return;
    window.efiQueue.forEach(p => { if (!(p.id_mesin in window.efiSnaps)) window.efiSnaps[p.id_mesin] = window.efiApplyLocalMesin(p); });
    window.efiNeedReapply = false;
};

window.efiFlush = function() {
    if (window.efiQueue.length === 0 || !window.sessionToken) return;
    if (window.efiFlushing) { window.efiFlushAgain = true; return; }
    window.efiFlushing = true;
    const batch = window.efiQueue.slice();
    window.showToast(`Menyimpan ${batch.length} mesin ke server...`, 'info');

    const selesai = function() {
        window.efiFlushing = false; window.efiUpdateQueueUI();
        if (typeof window.updateDashboardSummary === 'function') window.updateDashboardSummary();
        if (window.efiFlushAgain) { window.efiFlushAgain = false; window.efiFlush(); }
    };

    google.script.run.withSuccessHandler(res => {
        if (res && res.authExpired) { window.efiFlushing = false; window.handleAuthExpired(res.message); return; }
        if (!res || !res.results) { window.showToast('Gagal menyimpan, data aman ditahan di perangkat', 'err'); return selesai(); }
        const ditolak = [];
        batch.forEach(p => {
            const r = res.results.find(x => x.id_mesin === p.id_mesin);
            if (r && r.success === false) ditolak.push({ p, msg: r.message });
            else if (!(p.id_mesin in window.efiSnaps)) window.efiApplyLocalMesin(p);
        });
        window.efiQueue = window.efiQueue.filter(p => !batch.includes(p));
        window.efiQueueSave();
        batch.forEach(p => { if (!ditolak.some(d => d.p === p)) delete window.efiSnaps[p.id_mesin]; });

        if (ditolak.length) {
            ditolak.forEach(d => {
                const sn = window.efiSnaps[d.p.id_mesin], m = window.efiFindMesin(d.p.id_mesin);
                if (sn && m) Object.assign(m, sn);
                delete window.efiSnaps[d.p.id_mesin];
                window.mesinSudahInput = window.mesinSudahInput.filter(id => id !== d.p.id_mesin);
            });
            window.efiFilterMesin();
            window.showAppAlert('Sebagian Gagal', ditolak.map(d => `${d.p.id_mesin}: ${d.msg || 'ditolak'}`).join('\n'), 'error');
        } else { window.showToast(`${batch.length} mesin berhasil disimpan âœ“`, 'ok'); }
        selesai();
    }).withFailureHandler(() => {
        window.showToast('Koneksi terputus, data aman di perangkat', 'err'); selesai();
    }).saveEfisiensiBatch(batch, window.sessionToken);
};

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') window.efiFlush(); });
window.addEventListener('pagehide', () => window.efiFlush());
window.addEventListener('beforeunload', (e) => { if (window.efiQueue.length === 0) return; window.efiFlush(); e.preventDefault(); e.returnValue = ''; return ''; });

window.efiTanyaSisaAntrian = function() {
    if (window.efiQueue.length === 0 || window.efiFlushing || !window.sessionToken) return;
    if (typeof window.dtModal !== 'function') { window.efiFlush(); return; }
    const esc = window.appEsc, ids = window.efiQueue.map(p => esc(p.id_mesin));
    const daftar = ids.slice(0, 12).join(', ') + (ids.length > 12 ? ` ... (+${ids.length - 12})` : '');
    window.dtModal({
        title: 'Data Efisiensi Belum Terkirim',
        bodyHtml: `<div class="text-[11px] font-bold text-slate-600 leading-relaxed">Ada <b>${ids.length}</b> mesin dari sesi sebelumnya yang belum dikirim:<br><span class="text-cyan-700">${daftar}</span><br><br>Kirim ke server sekarang?</div>`,
        confirmText: 'KIRIM SEKARANG', confirmClass: 'bg-emerald-600',
        onConfirm: function(ov) { if (ov) ov.remove(); window.efiFlush(); }
    });
};

window.efiQueueLoad();

window.initEfisiensiForm = function() {
    let ss = db.server_shift || {};
    let tgl = ss.tgl || new Date().toISOString().split('T')[0], shift = ss.shift || 'Pagi', regu = ss.regu || 'RG.A', kode = ss.regu_kode || 'A';
    let tEl = document.getElementById('efiTgl'); if (tEl) tEl.value = tgl;
    let sEl = document.getElementById('efiShift'); if (sEl) sEl.value = shift;
    let rEl = document.getElementById('efiRegu'); if (rEl) { rEl.value = regu; rEl.dataset.kode = kode; }
    let idProdEl = document.getElementById('efiIdProd');
    if (idProdEl) idProdEl.value = `RG.${kode}-${tgl.replace(/-/g, '')}-${shift.charAt(0).toUpperCase()}`;

    window.efiReapplyAntrian();
    let idProdNow = idProdEl ? idProdEl.value : '';
    let antri = window.efiQueue.filter(p => p.id_produksi === idProdNow).map(p => p.id_mesin);
    window.mesinSudahInput = Array.from(new Set((db.sudah_efisiensi || []).concat(antri)));
    window.efiSetFilterArea(efiDataState.area || 'PN', true);
};

window.efiGetListArea = function(area) {
    let sCol = (document.getElementById('efiShift').value || 'pagi').toLowerCase().charAt(0);
    return (db.mesin || []).filter(m => {
        if (!window.isMesinJalan(m) || window.getGrupArea(m) !== area) return false;
        if (sCol && String(m[sCol] || '').trim().toUpperCase() !== 'Y') return false;
        return !window.mesinSudahInput.includes(m.id_mesin || m.no_mesin);
    }).map((m, i) => ({ m, i, u: parseFloat(String(m.urutan || '').replace(',', '.')) }))
      .sort((a, b) => { let aH = !isNaN(a.u), bH = !isNaN(b.u); return (aH && bH) ? ((a.u - b.u) || (a.i - b.i)) : (aH ? -1 : (bH ? 1 : a.i - b.i)); })
      .map(x => x.m);
};

window.efiUpdateAreaBadges = function() {
    AREAS_LIST.forEach(a => {
        let btn = document.getElementById('efiBtnArea' + a); if (!btn) return;
        let sisa = window.efiGetListArea(a).length, aktif = (a === efiDataState.area);
        let badge = sisa > 0 ? `<span class="ml-1 px-1.5 rounded-full text-[9px] ${aktif ? 'bg-white/25 text-white' : 'bg-slate-600 text-slate-200'}">${sisa}</span>` : `<span class="ml-1 text-emerald-300 text-[10px]">âœ“</span>`;
        btn.innerHTML = a + badge;
        btn.className = aktif
            ? 'flex-none px-3 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap text-white shadow-sm ring-1 bg-cyan-600 ring-cyan-400 transition-colors flex items-center'
            : 'flex-none px-3 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors flex items-center';
    });
};

window.efiSetFilterArea = function(area, skipFlush) { if (!skipFlush) window.efiFlush(); efiDataState.area = area; window.efiFilterMesin(); };
window.efiNavMesin = function(delta) { let sel = document.getElementById('efiMesin'); if (!sel || sel.options.length <= 1) return; sel.selectedIndex = (sel.selectedIndex + delta + sel.options.length) % sel.options.length; window.efiHitungTarget(); };

window.efiFilterMesin = function() {
    window.efiUpdateAreaBadges();
    let sel = document.getElementById('efiMesin'), f = window.efiGetListArea(efiDataState.area);
    if (f.length > 0) {
        const esc = window.appEsc;
        sel.innerHTML = f.map(m => { let id = m.id_mesin || m.no_mesin; return `<option value="${esc(id)}">${esc(id)}</option>`; }).join('');
        sel.selectedIndex = 0; window.efiHitungTarget();
    } else {
        sel.innerHTML = '<option value="">-- Selesai Semua --</option>'; window.efiFlush();
        document.getElementById('efiKain').value = ''; document.getElementById('efiPickSblm').value = '0';
        document.getElementById('efiPotong').value = '0'; document.getElementById('efiInputUtama').value = '';
        document.getElementById('valHasilKecil').innerText = '0 Mtr'; document.getElementById('efiSpeed').innerText = '0';
        document.getElementById('efiKons').innerText = '0'; document.getElementById('efiPickArt').innerText = '1'; document.getElementById('efiTarget').innerText = '0';
        let mEl = document.getElementById('efiMonitor'); mEl.innerText = '0'; mEl.className = "text-4xl font-black text-white drop-shadow-md transition-colors duration-200";
    }
};

window.efiHitungTarget = function() {
    let selMesin = document.getElementById('efiMesin'), idMesin = selMesin ? selMesin.value : '';
    if (!idMesin) return;
    let m = window.efiFindMesin(idMesin); if (!m) return;

    let jenisKain = m.jenis_kain || m.artikel || '-';
    document.getElementById('efiKain').value = jenisKain;
    efiDataState.c_tipe = String(m.counter || 'Y').toUpperCase().trim();
    document.getElementById('efiTipeCounter').value = efiDataState.c_tipe;
    document.getElementById('efiPickSblm').value = parseFloat(String(m.c_kain || m.c_lalu || m.pick_sebelumnya || m.pick || 0).replace(',', '.')) || 0;

    let idGrupMsn = String(m.id_grup_mesin || m.id_grupmesin || idMesin.substring(0, 5)).toUpperCase().trim();
    let gO = (db.grup_mesin || []).find(x => String(x.id_grupmesin || x.id_grup_mesin || x.id_grup || '').toUpperCase().trim() === idGrupMsn);
    efiDataState.speed = gO ? (parseFloat(String(gO.speed || 0).replace(',', '.')) || 0) : 0;
    document.getElementById('efiSpeed').innerText = efiDataState.speed;

    let jenisKainUtuh = jenisKain.toUpperCase().trim();
    let art = (db.artikel || []).find(x => String(x.jenis_kain || '').toUpperCase().trim() === jenisKainUtuh);
    if (!art) { let partKain = jenisKainUtuh.split(/[\s-]/)[0]; art = (db.artikel || []).find(x => String(x.id_artikel || '').toUpperCase() === partKain); }

    let konstanta = art ? (parseFloat(String(art.konstanta || '0').replace(',', '.')) || 0) : 0;
    efiDataState.konstanta = konstanta; document.getElementById('efiKons').innerText = konstanta;

    let kW = art ? String(art.konst_weaving || art.kons_marketing || '').toLowerCase() : '';
    let pickArtikel = kW.includes('x') ? (parseFloat(kW.split('x').pop().trim()) || 1) : (parseFloat(kW) || 1);
    efiDataState.pick_artikel = pickArtikel > 0 ? pickArtikel : 1;
    document.getElementById('efiPickArt').innerText = efiDataState.pick_artikel;

    let target = (efiDataState.speed > 0 && konstanta > 0) ? (efiDataState.speed * konstanta) : 0;
    efiDataState.target = target; document.getElementById('efiTarget').innerText = target > 0 ? target.toFixed(2) : '0';

    let lblInput = document.getElementById('lblInputUtama'), inputEl = document.getElementById('efiInputUtama');
    let lblKecil = document.getElementById('lblHasilKecil'), valKecil = document.getElementById('valHasilKecil');
    if (efiDataState.c_tipe === 'N') {
        lblInput.innerText = 'TOTAL OUTPUT (METER)'; lblInput.className = 'text-[10px] font-black text-emerald-600 tracking-wider uppercase';
        inputEl.className = 'w-full border-2 border-emerald-400 bg-white p-2.5 rounded-xl text-3xl font-black text-center text-emerald-800 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm transition-colors';
        lblKecil.innerText = 'Estimasi Pick :'; valKecil.className = 'text-emerald-700 font-black text-[10px]';
    } else {
        lblInput.innerText = 'PICK SEKARANG (AKHIR)'; lblInput.className = 'text-[10px] font-black text-cyan-600 tracking-wider uppercase';
        inputEl.className = 'w-full border-2 border-cyan-400 bg-white p-2.5 rounded-xl text-3xl font-black text-center text-cyan-800 outline-none focus:ring-2 focus:ring-cyan-500 shadow-sm transition-colors';
        lblKecil.innerText = 'Estimasi Output :'; valKecil.className = 'text-cyan-700 font-black text-[10px]';
    }

    inputEl.value = '';
    document.getElementById('efiPotong').value = parseFloat(String(m.potong || 0).replace(',', '.')) || 0;
    window.efiKalkulasiSilang();
    setTimeout(() => inputEl.focus(), 100);
};

window.efiKalkulasiSilang = function() {
    let valPickSblm = parseFloat(document.getElementById('efiPickSblm').value) || 0;
    let valPotong = parseFloat(document.getElementById('efiPotong').value) || 0;
    let inputUtama = document.getElementById('efiInputUtama'), valInput = parseFloat(inputUtama.value) || 0;
    let pickKain = efiDataState.pick_artikel || 1, mEl = document.getElementById('efiMonitor');

    if (inputUtama.value.trim() === '' && valPotong === 0) {
        mEl.innerText = '0'; mEl.className = "text-4xl font-black text-white drop-shadow-md transition-colors duration-200";
        document.getElementById('valHasilKecil').innerText = efiDataState.c_tipe === 'N' ? '0 Pick' : '0 Mtr';
        efiDataState.pick_sekarang = 0; efiDataState.total_output = 0; return;
    }

    let netOutputMeter = 0, pickSekarang = 0;
    if (efiDataState.c_tipe === 'Y') {
        pickSekarang = valInput;
        netOutputMeter = (((pickSekarang + valPotong) - valPickSblm) / pickKain) * 2.54;
        document.getElementById('valHasilKecil').innerText = netOutputMeter !== 0 ? netOutputMeter.toFixed(2) + ' Mtr' : '0 Mtr';
        efiDataState.pick_sekarang = pickSekarang; efiDataState.total_output = netOutputMeter;
    } else {
        netOutputMeter = (valInput + valPotong) - valPickSblm;
        pickSekarang = Math.round((netOutputMeter * pickKain) / 2.54);
        document.getElementById('valHasilKecil').innerText = pickSekarang !== 0 ? pickSekarang + ' Pick' : '0 Pick';
        efiDataState.pick_sekarang = valInput; efiDataState.total_output = netOutputMeter;
    }

    let efi = efiDataState.target > 0 ? (netOutputMeter / efiDataState.target) * 100 : 0;
    mEl.innerText = Math.round(efi);
    mEl.className = efi >= 85 ? "text-4xl font-black text-emerald-400 drop-shadow-md transition-colors duration-200"
        : (efi >= 60 ? "text-4xl font-black text-amber-400 drop-shadow-md transition-colors duration-200" : "text-4xl font-black text-rose-500 drop-shadow-md transition-colors duration-200");
};

window.efiSubmitData = function(e) {
    e.preventDefault();
    let idProd = document.getElementById('efiIdProd').value.trim(), idMesin = document.getElementById('efiMesin').value.trim();
    let mainInput = document.getElementById('efiInputUtama').value.trim();
    if (!idProd || !idMesin) { window.showAppAlert("Peringatan", "Pilih mesin aktif terlebih dahulu.", "warning"); return; }
    if (!mainInput) { window.showAppAlert("Peringatan", "Kolom input wajib diisi.", "warning"); return; }
    if (window.efiQueue.some(q => q.id_mesin === idMesin)) { window.showToast(`${idMesin} sudah di antrian`, 'info'); return; }

    let efiValue = efiDataState.target > 0 ? (efiDataState.total_output / efiDataState.target) * 100 : 0;
    const payload = {
        id_produksi: idProd, id_mesin: idMesin, jenis_kain: document.getElementById('efiKain').value,
        total: efiDataState.total_output ? parseFloat(efiDataState.total_output.toFixed(2)) : 0,
        target: parseFloat(efiDataState.target.toFixed(2)), efisiensi: parseFloat(efiValue.toFixed(1)),
        pick_sekarang: parseFloat(efiDataState.pick_sekarang) || 0,
        pick_sebelumnya: parseFloat(document.getElementById('efiPickSblm').value) || 0,
        potong: parseFloat(document.getElementById('efiPotong').value) || 0, c_tipe: efiDataState.c_tipe
    };

    window.efiSnaps[idMesin] = window.efiApplyLocalMesin(payload);
    window.efiQueue.push(payload); window.efiQueueSave(); window.mesinSudahInput.push(idMesin);
    document.getElementById('efiInputUtama').value = ''; document.getElementById('efiPotong').value = '0';
    window.showToast(`${idMesin} masuk antrian (${window.efiQueue.length})`, 'ok');
    window.efiFilterMesin(); window.updateDashboardSummary();
};

// =========================================================================
// 4. LOGIKA MODUL HASIL POTONG V5
// =========================================================================
let hpDataState = { counter_mesin: 'N', pick_artikel: 1, pot_terakhir: 0, area: 'PN', id_wo: '', target_wo: 0 };
window.mesinSudahPotong = []; window.hpPending = {};

window.hpInitForm = function() {
    let ss = db.server_shift || {};
    let tEl = document.getElementById('hpTgl'); if (tEl) tEl.value = ss.tgl || new Date().toISOString().split('T')[0];
    let sEl = document.getElementById('hpShift'); if (sEl) sEl.value = ss.shift || 'Pagi';
    let rEl = document.getElementById('hpRegu'); if (rEl) { rEl.value = ss.regu || 'RG.A'; rEl.dataset.kode = ss.regu_kode || 'A'; }
    window.mesinSudahPotong = (db.sudah_potong || []).slice();
    window.setupDropdownPakan();
    window.hpSetFilterArea(hpDataState.area || 'PN');
};

window.setupDropdownPakan = function() {
    const esc = window.appEsc;
    let html = `<option value="">-- Pilih Pakan --</option>`;
    (db.suplier || []).forEach(s => {
        let idSup = String(s.id_suplier || '').trim(), namaSup = String(s.suplier || idSup).trim();
        if (idSup) html += `<option value="${esc(idSup)}">${esc(namaSup)}</option>`;
    });
    let s1 = document.getElementById('pakan1'), s2 = document.getElementById('pakan2');
    if (s1) s1.innerHTML = html; if (s2) s2.innerHTML = html;
};

window.togglePakan = function() {
    let rb = document.querySelector('input[name="radioPakan"]:checked'), s2 = document.getElementById('pakan2');
    if (!s2) return;
    if (rb && rb.value === "2") s2.classList.remove('hidden'); else { s2.classList.add('hidden'); s2.value = ""; }
};

window.hpGetListArea = function(area) {
    return (db.mesin || []).filter(m => window.isMesinJalan(m) && window.getGrupArea(m) === area && !window.mesinSudahPotong.includes(m.id_mesin || m.no_mesin))
      .map((m, i) => ({ m, i, u: parseFloat(String(m.urutan || '').replace(',', '.')) }))
      .sort((a, b) => { let aH = !isNaN(a.u), bH = !isNaN(b.u); return (aH && bH) ? ((a.u - b.u) || (a.i - b.i)) : (aH ? -1 : (bH ? 1 : a.i - b.i)); })
      .map(x => x.m);
};

window.hpUpdateAreaBadges = function() {
    AREAS_LIST.forEach(a => {
        let btn = document.getElementById('hpBtnArea' + a); if (!btn) return;
        let sisa = window.hpGetListArea(a).length, aktif = (a === hpDataState.area);
        let badge = sisa > 0 ? `<span class="ml-1 px-1.5 rounded-full text-[9px] ${aktif ? 'bg-white/25 text-white' : 'bg-slate-600 text-slate-200'}">${sisa}</span>` : `<span class="ml-1 text-emerald-300 text-[10px]">âœ“</span>`;
        btn.innerHTML = a + badge;
        btn.className = aktif
            ? 'flex-none px-3 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap text-white shadow-sm ring-1 bg-cyan-600 ring-cyan-400 transition-colors flex items-center'
            : 'flex-none px-3 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors flex items-center';
    });
};

window.hpSetFilterArea = function(area) { hpDataState.area = area; window.hpFilterMesin(); };

window.hpFilterMesin = function() {
    window.hpUpdateAreaBadges();
    let sM = document.getElementById('hpMesin'), f = window.hpGetListArea(hpDataState.area);
    if (f.length > 0) {
        const esc = window.appEsc;
        sM.innerHTML = f.map(m => { let id = m.id_mesin || m.no_mesin; return `<option value="${esc(id)}">${esc(id)}</option>`; }).join('');
        sM.selectedIndex = 0; window.hpTrigerDariMesin();
    } else {
        sM.innerHTML = `<option value="">-- Selesai Semua --</option>`; window.hpResetDashboardWO();
        document.getElementById('hpInputUtama').value = ''; document.getElementById('valHasilKecilHp').innerText = '0 Mtr';
        document.getElementById('hpLusi').innerText = '-'; document.getElementById('hpKainAngka').value = '';
    }
};

window.hpCekTipeMesin = function() {
    let iM = document.getElementById('hpMesin').value;
    let lblInput = document.getElementById('lblInputUtamaHp'), inputEl = document.getElementById('hpInputUtama');
    let lblKecil = document.getElementById('lblHasilKecilHp'), valKecil = document.getElementById('valHasilKecilHp');
    let m = (db.mesin || []).find(x => (x.id_mesin || x.no_mesin) === iM);
    if (!m) { hpDataState.counter_mesin = 'N'; return; }

    hpDataState.counter_mesin = String(m.counter || 'N').toUpperCase().trim();
    if (hpDataState.counter_mesin === 'Y') {
        lblInput.innerText = 'NILAI COUNTER'; lblInput.className = 'text-[10px] font-black text-cyan-600 tracking-wider uppercase';
        inputEl.className = 'w-full border-2 border-cyan-400 bg-white p-2.5 rounded-xl text-3xl font-black text-center text-cyan-800 outline-none focus:ring-2 focus:ring-cyan-500 shadow-sm transition-colors';
        inputEl.placeholder = 'Ketik counter...'; lblKecil.innerText = 'Estimasi :'; valKecil.innerText = '0 Mtr';
    } else {
        lblInput.innerText = 'PANJANG KAIN (METER)'; lblInput.className = 'text-[10px] font-black text-emerald-600 tracking-wider uppercase';
        inputEl.className = 'w-full border-2 border-emerald-400 bg-white p-2.5 rounded-xl text-3xl font-black text-center text-emerald-800 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm transition-colors';
        inputEl.placeholder = 'Ketik meter...'; lblKecil.innerText = 'Estimasi :'; valKecil.innerText = '0 Counter';
    }
    inputEl.value = ''; window.hpHitungKalkulasiSilang();
};

window.hpTrigerDariMesin = function() {
    window.hpCekTipeMesin();
    let iM = document.getElementById('hpMesin').value;
    let m = (db.mesin || []).find(x => (x.id_mesin || x.no_mesin) === iM);
    if (!m) { window.hpResetDashboardWO(); return; }

    let jK = String(m.jenis_kain || m.artikel || '').trim();
    document.getElementById('hpLusi').innerText = m.lusi || '-';
    document.getElementById('hpKainAngka').value = m.jml_kain || m.kain || '1';

    let pakanStr = String(m.pakan || '').trim();
    if (pakanStr.includes('/') || pakanStr.includes(',') || pakanStr.includes('&')) {
        let rb2 = document.querySelector('input[name="radioPakan"][value="2"]'); if (rb2) rb2.checked = true;
        window.togglePakan(); let parts = pakanStr.split(/[\/,&]/);
        document.getElementById('pakan1').value = (parts[0] || '').trim(); document.getElementById('pakan2').value = (parts[1] || '').trim();
    } else {
        let rb1 = document.querySelector('input[name="radioPakan"][value="1"]'); if (rb1) rb1.checked = true;
        window.togglePakan(); document.getElementById('pakan1').value = pakanStr;
    }

    let woCocok = m.id_wo ? (db.weaving_order || []).find(w => String(w.id_wo || '').trim().toUpperCase() === String(m.id_wo).trim().toUpperCase()) : null;
    if (!woCocok && jK) {
        woCocok = (db.weaving_order || []).find(w => {
            let st = String(w.status || '').toLowerCase();
            return (st === 'running' || st === '') && String(w.jenis_kain || '').toUpperCase().trim() === jK.toUpperCase();
        });
    }

    if (woCocok) window.hpSetWOAktif(woCocok);
    else {
        window.hpResetDashboardWO(); document.getElementById('hpDashKain').innerText = jK || '-';
        let reguStr = (document.getElementById('hpRegu') && document.getElementById('hpRegu').value) || 'RG.A';
        let t8 = (document.getElementById('hpTgl') && document.getElementById('hpTgl').value.replace(/-/g, '')) || window.dtTgl8();
        document.getElementById('hpIdHasil').value = `${reguStr}-${t8}/${iM.includes('/') ? iM.split('/')[1] : iM}`;
    }
};

window.hpShowWOModal = function() {
    let jk = document.getElementById('hpDashKain').innerText;
    let listWO = (db.weaving_order || []).filter(w => {
        let st = String(w.status || '').toLowerCase();
        if (st !== 'running' && st !== '') return false;
        return (!jk || jk === '-') ? true : (String(w.jenis_kain || '').toUpperCase().trim() === jk.toUpperCase());
    });
    if (listWO.length === 0) { window.showAppAlert('WO Tidak Ditemukan', `Tidak ada Weaving Order aktif untuk kain ${jk}.`, 'warning'); return; }

    window.hpTempWOList = listWO;
    const esc = window.appEsc;
    let listHtml = listWO.map((w, idx) => {
        let dP = parseFloat(w.proses_weaving || 0) || 0, dT = parseFloat(String(w.quantity || 0).replace(',', '.')) || 0;
        return `<div onclick="window.hpPilihWODariList(${idx})" class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm mb-2 cursor-pointer hover:border-cyan-400 hover:bg-cyan-50 active:scale-[0.98] transition-all"><div class="flex justify-between items-center mb-1"><span class="text-xs font-black text-cyan-700">${esc(w.id_wo)}</span><span class="text-[10px] font-bold text-slate-400">${esc(w.jenis_kain)}</span></div><div class="flex justify-between text-[10px] font-bold text-slate-500"><span>Proses: ${dP.toLocaleString('id-ID')}</span><span>Target: ${dT.toLocaleString('id-ID')}</span></div></div>`;
    }).join('');
    window.dtModal({ title: `Pilih WO Aktif (${esc(jk)})`, bodyHtml: `<div class="max-h-[50vh] overflow-y-auto custom-scrollbar">${listHtml}</div>`, confirmClass: 'hidden', onConfirm: function() {} });
};

window.hpPilihWODariList = function(idx) { let wo = window.hpTempWOList[idx]; window.dtModalClose(); if (wo) window.hpSetWOAktif(wo); };

window.hpSetWOAktif = function(wo) {
    hpDataState.id_wo = wo.id_wo || '';
    let jK = wo.jenis_kain || '', dP = parseFloat(wo.proses_weaving || 0) || 0, dT = parseFloat(String(wo.quantity || 0).replace(',', '.')) || 0;
    let pct = dT > 0 ? Math.min(100, Math.round((dP / dT) * 100)) : 0;

    document.getElementById('hpDashWO').innerText = hpDataState.id_wo;
    document.getElementById('hpDashKain').innerText = jK;
    document.getElementById('hpDashProses').innerText = dP.toLocaleString('id-ID');
    document.getElementById('hpDashTarget').innerText = dT.toLocaleString('id-ID');
    document.getElementById('hpDashPct').innerText = pct + '%';
    document.getElementById('hpDashProgress').style.width = pct + '%';
    hpDataState.target_wo = dT;

    let jenisKainUtuh = jK.toUpperCase().trim();
    let art = (db.artikel || []).find(x => String(x.jenis_kain || '').toUpperCase().trim() === jenisKainUtuh);
    if (!art) { let pK = jenisKainUtuh.split(/[\s-]/)[0]; art = (db.artikel || []).find(x => String(x.id_artikel || '').toUpperCase() === pK); }
    let kW = art ? String(art.konst_weaving || art.kons_marketing || '').toLowerCase() : '';
    let pA = kW.includes('x') ? (parseFloat(kW.split('x').pop().trim()) || 1) : (parseFloat(kW) || 1);
    hpDataState.pick_artikel = pA > 0 ? pA : 1; document.getElementById('hpPick').innerText = hpDataState.pick_artikel;

    let pT = parseInt(wo.pot_terakhir || 0, 10) || 0;
    hpDataState.pot_terakhir = pT; document.getElementById('hpUrut').innerText = String(pT).padStart(4, '0');

    let reguStr = (document.getElementById('hpRegu') && document.getElementById('hpRegu').value) || 'RG.A';
    let t8 = (document.getElementById('hpTgl') && document.getElementById('hpTgl').value.replace(/-/g, '')) || window.dtTgl8();
    let iM = document.getElementById('hpMesin').value || '';
    document.getElementById('hpIdHasil').value = `${reguStr}-${t8}/${iM.includes('/') ? iM.split('/')[1] : iM}`;
    setTimeout(() => { let el = document.getElementById('hpInputUtama'); if (el) { el.focus(); el.select(); } }, 100);
};

window.hpResetDashboardWO = function() {
    document.getElementById('hpDashWO').innerText = '-'; document.getElementById('hpDashKain').innerText = '-';
    document.getElementById('hpDashProses').innerText = '0'; document.getElementById('hpDashTarget').innerText = '0';
    document.getElementById('hpDashPct').innerText = '0%'; document.getElementById('hpDashProgress').style.width = '0%';
    document.getElementById('hpPick').innerText = '0'; document.getElementById('hpUrut').innerText = '0000';
    document.getElementById('hpIdHasil').value = ''; hpDataState.id_wo = ''; hpDataState.target_wo = 0;
};

window.hpHitungKalkulasiSilang = function() {
    let inputUtama = document.getElementById('hpInputUtama'), valInput = parseFloat(inputUtama ? inputUtama.value : 0) || 0;
    let pickArtikel = hpDataState.pick_artikel || 1, elCounter = document.getElementById('hpCounter'), elMeter = document.getElementById('hpMeter'), valKecil = document.getElementById('valHasilKecilHp');
    if (!inputUtama || inputUtama.value.trim() === '') { elCounter.value = '0'; elMeter.value = '0'; valKecil.innerText = hpDataState.counter_mesin === 'Y' ? '0 Mtr' : '0 Counter'; return; }
    if (hpDataState.counter_mesin === 'Y') {
        let meterBulat = Math.round((valInput / pickArtikel) * 2.54);
        elCounter.value = valInput; elMeter.value = meterBulat; valKecil.innerText = meterBulat + ' Mtr';
    } else {
        let meterBulat = Math.round(valInput), vC = Math.round((meterBulat / 2.54) * pickArtikel);
        elMeter.value = meterBulat; elCounter.value = vC; valKecil.innerText = vC + ' Counter';
    }
};

window.hpSubmitData = function(e) {
    e.preventDefault();
    let idMesin = document.getElementById('hpMesin').value.trim(), idW = hpDataState.id_wo, mainInput = document.getElementById('hpInputUtama').value.trim();
    if (!idMesin) { window.showAppAlert("Peringatan", "Pilih mesin aktif terlebih dahulu.", "warning"); return; }
    if (!idW) { window.showAppAlert("Peringatan", "Pilih No WO terlebih dahulu dengan menekan teks 'NO. WO'.", "warning"); return; }
    if (!mainInput) { window.showAppAlert("Peringatan", "Kolom input potongan wajib diisi.", "warning"); return; }
    if (window.hpPending[idMesin]) { window.showToast(`${idMesin} masih menyimpan...`, 'info'); return; }

    let rb = document.querySelector('input[name="radioPakan"]:checked');
    let valPakan1 = document.getElementById('pakan1').value, valPakan2 = document.getElementById('pakan2').value;
    let hasilPakanFinal = (rb && rb.value === "2" && valPakan2) ? `${valPakan1}/${valPakan2}` : valPakan1;
    let ptgKe = parseInt(document.getElementById('hpPotongKe').value, 10) || 1;
    let kainKe = Math.min(3, Math.max(1, parseInt(document.getElementById('hpKainAngka').value, 10) || 1));
    let lusi = document.getElementById('hpLusi').innerText || '';

    const payload = {
        id_hasil_base: document.getElementById('hpIdHasil').value, id_wo: idW, jenis_kain: document.getElementById('hpDashKain').innerText,
        counter: document.getElementById('hpCounter').value, panjang: document.getElementById('hpMeter').value,
        pot_terakhir: hpDataState.pot_terakhir, potong_ke: ptgKe, kain_ke: kainKe,
        tanggal: document.getElementById('hpTgl').value, shift: document.getElementById('hpShift').value || 'Pagi',
        regu: (document.getElementById('hpRegu').dataset.kode || 'A'), id_mesin: idMesin,
        id_pakan: hasilPakanFinal, lusi_pakan: lusi + "/" + hasilPakanFinal, id_warping: ''
    };

    window.hpPending[idMesin] = true; window.mesinSudahPotong.push(idMesin);
    let woDb = (db.weaving_order || []).find(w => w.id_wo === idW);
    let rollBackProses = woDb ? (parseFloat(woDb.proses_weaving) || 0) : 0, rollBackPot = woDb ? (parseInt(woDb.pot_terakhir, 10) || 0) : 0;
    let totalRows = kainKe * ptgKe, totalPanjang = (Math.round(parseFloat(payload.panjang) || 0)) * totalRows;
    if (woDb) { woDb.proses_weaving = rollBackProses + totalPanjang; woDb.pot_terakhir = rollBackPot + (totalRows * 2); }
    let mLokal = (db.mesin || []).find(x => (x.id_mesin || x.no_mesin) === idMesin), snapPotongMsn = mLokal ? mLokal.potong : 0;
    if (mLokal) mLokal.potong = totalPanjang;

    document.getElementById('hpInputUtama').value = ''; document.getElementById('hpPotongKe').value = '1';
    window.hpFilterMesin(); window.showToast(`Menyimpan potong ${idMesin}...`, 'info');

    const rollbackHp = () => {
        window.mesinSudahPotong = window.mesinSudahPotong.filter(id => id !== idMesin);
        if (woDb) { woDb.proses_weaving = rollBackProses; woDb.pot_terakhir = rollBackPot; }
        if (mLokal) mLokal.potong = snapPotongMsn;
        window.hpFilterMesin();
    };

    google.script.run.withSuccessHandler(res => {
        delete window.hpPending[idMesin];
        if (res && res.authExpired) { rollbackHp(); window.handleAuthExpired(res.message); return; }
        if (res && res.success) {
            if (woDb && res.pot_terakhir !== undefined) woDb.pot_terakhir = res.pot_terakhir;
            window.showToast(`Potong ${idMesin} tersimpan âœ“`, 'ok');
        } else { rollbackHp(); window.showAppAlert("Gagal Menyimpan", (res && res.message) || "Gagal menyimpan data potong", "error"); }
    }).withFailureHandler(err => {
        delete window.hpPending[idMesin]; rollbackHp(); window.showAppAlert("Terputus", err.message, "error");
    }).saveHasilProduksiMulti(payload, window.sessionToken);
};

// =========================================================================
// 5. LOGIKA MODUL DOWNTIME V5
// =========================================================================
window.dtState = { status: 'Semua', area: 'ALL', search: '' };
window.dtCurrentFiltered = []; window.dtPending = {};

window.dtInit = function(resetFilter) { if (resetFilter) window.dtState = { status: 'Semua', area: 'ALL', search: '' }; window.dtRenderList(); };
window.dtSetFilterStatus = function(status) { window.dtState.status = status; window.dtRenderList(); };
window.dtSetFilterArea = function(area) { window.dtState.area = area; window.dtRenderList(); };
window.dtSetSearch = function(q) {
    window.dtState.search = String(q || '').trim().toLowerCase();
    let clr = document.getElementById('dtClearSearch'); if (clr) clr.classList.toggle('hidden', !window.dtState.search);
    window.dtRenderList();
};

window.dtGetJamSekarang = function() {
    let a = new Date(), o = a.getTimezoneOffset() * 60000;
    return `${(new Date(a.getTime() - o)).toISOString().split('T')[0]} ${String(a.getHours()).padStart(2, '0')}:${String(a.getMinutes()).padStart(2, '0')}:00`;
};
window.dtTgl8 = function() { let d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };

window.dtGetShiftReguAktif = function() {
    let ss = db.server_shift || {}, shiftStr = ss.shift || 'Pagi', reguKode = ss.regu_kode || 'A';
    let ushift = document.querySelector('.app-ushift');
    if (ushift && ushift.innerText && ushift.innerText.includes('/')) {
        let parts = ushift.innerText.split('/'), mR = parts[0].match(/[A-D]/i);
        if (mR) reguKode = mR[0].toUpperCase();
        if (parts[1]) shiftStr = parts[1].trim();
    }
    return { shiftChar: shiftStr.charAt(0).toUpperCase(), reguChar: reguKode };
};

window.dtRenderList = function() {
    let container = document.getElementById('dtListContainer'); if (!container || !db.mesin) return;
    let dataSemua = db.mesin, countStatus = { Semua: dataSemua.length, Stop: 0, Jalan: 0 };
    let countArea = { SL: 0, SK: 0, PN: 0, ITM: 0, PC: 0, SB: 0, GH9: 0 };

    dataSemua.forEach(m => {
        let area = window.getGrupArea(m);
        if (window.isMesinJalan(m)) countStatus.Jalan++; else countStatus.Stop++;
        if (countArea[area] !== undefined) countArea[area]++;
    });

    let q = window.dtState.search;
    let filteredData = dataSemua.filter(m => {
        let area = window.getGrupArea(m), st = window.isMesinJalan(m) ? 'Jalan' : 'Stop';
        if (window.dtState.status !== 'Semua' && window.dtState.status !== st) return false;
        if (window.dtState.area !== 'ALL' && window.dtState.area !== area) return false;
        if (q && !`${m.id_mesin || ''} ${m.jenis_kain || ''} ${m.id_stop || ''} ${m.area || ''}`.toLowerCase().includes(q)) return false;
        return true;
    });
    window.dtCurrentFiltered = filteredData;

    const setStBtn = (id, label, active, color) => {
        let el = document.getElementById(id); if (!el) return;
        el.innerText = label;
        el.className = active
            ? `flex-1 text-center py-1.5 rounded-lg text-xs font-black transition-all bg-${color}-600 text-white shadow-sm`
            : `flex-1 text-center py-1.5 rounded-lg text-xs font-bold transition-all bg-white text-${color}-700 border border-slate-200`;
    };
    setStBtn('dtBtnStSemua', `Semua (${countStatus.Semua})`, window.dtState.status === 'Semua', 'slate');
    setStBtn('dtBtnStStop',  `Stop (${countStatus.Stop})`,   window.dtState.status === 'Stop',  'rose');
    setStBtn('dtBtnStJalan', `Jalan (${countStatus.Jalan})`, window.dtState.status === 'Jalan', 'emerald');

    let pillsEl = document.getElementById('dtAreaPills');
    if (pillsEl) {
        let sx = pillsEl.scrollLeft;
        const navCls = (a) => a ? 'flex-none px-3 py-1 rounded-full text-[11px] font-black whitespace-nowrap bg-slate-800 text-white shadow-sm' : 'flex-none px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap bg-slate-100 text-slate-600 border border-slate-200';
        pillsEl.innerHTML = `<button type="button" onclick="window.dtSetFilterArea('ALL')" class="${navCls(window.dtState.area === 'ALL')}">SEMUA</button>` +
            ['SL', 'SK', 'PN', 'PC', 'ITM', 'SB', 'GH9'].map(a => `<button type="button" onclick="window.dtSetFilterArea('${a}')" class="${navCls(window.dtState.area === a)}">${a}: ${countArea[a]}</button>`).join('');
        pillsEl.scrollLeft = sx;
    }

    let massBox = document.getElementById('dtMassalBox');
    if (massBox) {
        let dis = filteredData.length === 0 ? 'opacity-40 pointer-events-none' : 'active:scale-95';
        if (window.dtState.status === 'Stop') massBox.innerHTML = `<button type="button" onclick="window.dtProsesMassal('ON')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black py-1.5 px-2.5 rounded-xl shadow-sm flex items-center gap-1 ${dis}"><span class="material-icons-round text-[14px]">power_settings_new</span>HIDUPKAN</button>`;
        else if (window.dtState.status === 'Jalan') massBox.innerHTML = `<button type="button" onclick="window.dtProsesMassal('OFF')" class="bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black py-1.5 px-2.5 rounded-xl shadow-sm flex items-center gap-1 ${dis}"><span class="material-icons-round text-[14px]">power_settings_new</span>MATIKAN</button>`;
        else massBox.innerHTML = `<span class="text-[10px] font-black text-slate-500 bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl">${filteredData.length} MC</span>`;
    }

    if (filteredData.length === 0) {
        container.innerHTML = `<div class="text-center text-xs text-slate-400 mt-8 font-semibold border-2 border-dashed border-slate-200 bg-white p-6 rounded-xl">Tidak ada mesin yang cocok dengan filter ini.</div>`;
        return;
    }

    const esc = window.appEsc;
    const fmtTgl = (v) => {
        if (!v || v === '-') return '-';
        let s = String(v).trim(), d = new Date(s.replace(' ', 'T'));
        if (isNaN(d.getTime())) return s;
        const p = (n) => String(n).padStart(2, '0');
        return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
    };

    container.innerHTML = filteredData.map(m => {
        let idFull = m.id_mesin || m.no_mesin || '-', isJalan = window.isMesinJalan(m), jenisKain = m.jenis_kain || m.artikel || '-';
        let gedung = m.area ? `<span class="text-[8px] font-black px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 border border-slate-200">${esc(m.area)}</span>` : '';
        let awalStop = m.awal_stop || '', ketStop = m.id_stop || m.ket_stop || '-', teksDurasi = '';
        if (!isJalan && awalStop) {
            let tMulai = new Date(String(awalStop).trim().replace(' ', 'T'));
            if (!isNaN(tMulai.getTime())) {
                let mnt = Math.max(0, Math.floor((Date.now() - tMulai.getTime()) / 60000));
                teksDurasi = mnt >= 60 ? ` â€¢ ${Math.floor(mnt / 60)}j ${mnt % 60}m` : ` â€¢ ${mnt}m`;
            }
        }
        let cardCls = isJalan ? 'bg-white border-slate-200' : 'bg-rose-50/50 border-rose-200', stripe = isJalan ? '#10b981' : '#e11d48';
        let toggleSwitch = isJalan
            ? `<div data-id="${esc(idFull)}" data-st="Jalan" data-awal="" onclick="window.dtToggleSaklar(this.dataset.id, this.dataset.st, this.dataset.awal)" class="shrink-0 w-11 h-6 bg-emerald-100 border border-emerald-300 rounded-full relative cursor-pointer shadow-inner flex items-center active:scale-95 transition-transform"><div class="w-4 h-4 bg-emerald-500 rounded-full absolute right-1 shadow"></div></div>`
            : `<div data-id="${esc(idFull)}" data-st="Stop" data-awal="${esc(awalStop)}" onclick="window.dtToggleSaklar(this.dataset.id, this.dataset.st, this.dataset.awal)" class="shrink-0 w-11 h-6 bg-rose-100 border border-rose-300 rounded-full relative cursor-pointer shadow-inner flex items-center active:scale-95 transition-transform"><div class="w-4 h-4 bg-rose-600 rounded-full absolute left-1 shadow"></div></div>`;

        let ketStopLabel = (!isJalan && String(ketStop).toUpperCase().startsWith('DT-07'))
            ? `<button type="button" onclick="window.dtModalEditDT07('${esc(idFull)}', '${esc(ketStop)}')" class="shrink-0 bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded-md text-[10px] font-black flex items-center gap-1 cursor-pointer active:scale-95 shadow-sm">${esc(ketStop)} <span class="material-icons-round text-[11px]">edit</span></button>`
            : (!isJalan ? `<span class="shrink-0 bg-rose-500 text-white px-2 py-0.5 rounded-md text-[10px] font-black">${esc(ketStop)}</span>` : '');

        let tengah = isJalan
            ? `<div data-id="${esc(idFull)}" onclick="window.dtGantiKain(this.dataset.id)" class="flex-1 min-w-0 flex items-center gap-0.5 cursor-pointer active:opacity-60"><span class="truncate text-[11px] font-bold text-slate-600 underline decoration-dotted decoration-slate-400 underline-offset-2">${esc(jenisKain)}</span><span class="material-icons-round shrink-0 text-[18px] text-slate-400">arrow_drop_down</span></div>`
            : `<div class="flex-1 min-w-0 flex items-center gap-1.5">${ketStopLabel}<span class="truncate text-[10px] font-bold text-rose-600">${esc(fmtTgl(awalStop))}<span class="text-rose-500/80 font-semibold">${teksDurasi}</span></span></div>`;

        return `<div class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${cardCls} shadow-sm" style="border-left:4px solid ${stripe}"><div class="shrink-0 min-w-[3.8rem]"><h3 class="text-[13px] font-black text-slate-800 leading-tight">${esc(idFull)}</h3><div class="mt-0.5 flex items-center gap-1">${gedung}</div></div>${tengah}${toggleSwitch}</div>`;
    }).join('');
};

window.dtModalClose = () => { let o = document.getElementById('dtModalOverlay'); if (o) o.remove(); };

window.dtModal = function(opt) {
    window.dtModalClose();
    let ov = document.createElement('div');
    ov.id = 'dtModalOverlay';
    ov.className = 'fixed inset-0 bg-slate-950/65 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm';
    ov.innerHTML = `<div class="bg-white rounded-2xl w-full max-w-sm p-4 shadow-2xl border border-slate-200 animate-fade-in"><h3 class="text-sm font-black text-slate-800 mb-2">${opt.title}</h3><div class="mb-3">${opt.bodyHtml || ''}</div><div class="flex gap-2"><button id="dtModalCancel" type="button" class="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">Batal</button><button id="dtModalOk" type="button" class="flex-1 py-2.5 rounded-xl text-white text-xs font-black ${opt.confirmClass || 'bg-cyan-600'}">${opt.confirmText || 'OK'}</button></div></div>`;
    document.body.appendChild(ov);
    document.getElementById('dtModalCancel').onclick = () => ov.remove();
    document.getElementById('dtModalOk').onclick = () => opt.onConfirm(ov);
};

window.dtModalEditDT07 = function(idMesin, currentKode) {
    let m = String(currentKode).match(/DT-07\.(\d+)/i), currNum = m ? parseInt(m[1], 10) : 0;
    let listDT07 = (db.stop || []).filter(s => {
        let k = String(s.kode_stop || s.kode || '').toUpperCase();
        if (!k.startsWith('DT-07')) return false;
        let km = k.match(/DT-07\.(\d+)/i);
        return (km ? parseInt(km[1], 10) : 0) > currNum;
    });
    if (listDT07.length === 0) { window.showToast('Tidak ada tahapan selanjutnya.', 'warning'); return; }
    const esc = window.appEsc;
    let listHtml = listDT07.map(s => {
        let kode = esc(s.kode_stop || s.kode), ket = esc(s.ket_stop || s.keterangan || s.nama_stop || '');
        return `<div onclick="window.dtKirimEditDT07('${esc(idMesin)}', '${kode}')" class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3 cursor-pointer hover:border-rose-400 hover:bg-rose-50 active:scale-[0.98] transition-all mb-1.5"><div class="bg-rose-100 text-rose-600 font-black text-[11px] px-2 py-1 rounded-md shrink-0 border border-rose-200">${kode}</div><div class="text-[11px] font-bold text-slate-700 leading-tight">${ket}</div></div>`;
    }).join('');
    window.dtModal({ title: `Tahapan ${esc(currentKode)} (${esc(idMesin)})`, bodyHtml: `<div class="text-[10px] font-bold text-slate-500 mb-2">Pilih tahapan selanjutnya:</div><div class="max-h-[50vh] overflow-y-auto custom-scrollbar">${listHtml}</div>`, confirmClass: 'hidden', onConfirm: function() {} });
};

window.dtKirimEditDT07 = function(idMesin, newKode) {
    window.dtModalClose();
    let msnInfo = window.dtCariMesin(idMesin), oldKode = msnInfo ? (msnInfo.id_stop || '') : '';
    if (msnInfo) { msnInfo.id_stop = newKode; msnInfo.ket_stop = newKode; }
    window.dtRenderList(); window.showToast('Memperbarui tahapan...', 'info');

    google.script.run.withSuccessHandler(res => {
        if (res && res.authExpired) { if (msnInfo) { msnInfo.id_stop = oldKode; msnInfo.ket_stop = oldKode; } window.dtRenderList(); window.handleAuthExpired(res.message); return; }
        if (res && res.success) window.showToast('Tahapan diperbarui âœ“', 'ok');
        else { if (msnInfo) { msnInfo.id_stop = oldKode; msnInfo.ket_stop = oldKode; } window.dtRenderList(); window.showAppAlert('Gagal', (res && res.message) || 'Gagal update', 'error'); }
    }).withFailureHandler(err => {
        if (msnInfo) { msnInfo.id_stop = oldKode; msnInfo.ket_stop = oldKode; } window.dtRenderList(); window.showAppAlert('Terputus', err.message, 'error');
    }).updateAlasanStopDowntime({ id_mesin: idMesin, new_kode: newKode }, window.sessionToken);
};

window.dtStopState = { search: '' };
window.dtShowModalStop = function(idMesin, reguChar, shiftChar) {
    window.dtAktifMesin = { idMesin, reguChar, shiftChar }; window.dtStopState.search = '';
    const esc = window.appEsc; window.dtModalClose();
    let ov = document.createElement('div');
    ov.id = 'dtModalOverlay';
    ov.className = 'fixed inset-0 bg-slate-950/65 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm';
    ov.innerHTML = `<div class="bg-white rounded-2xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden h-[75vh] animate-fade-in"><div class="bg-rose-600 text-white p-4 flex justify-between items-center shrink-0"><div><h3 class="text-sm font-black">Matikan Mesin ${esc(idMesin)}</h3><p class="text-[9px] font-medium opacity-90 mt-0.5">Tap pilihan alasan stop di bawah</p></div><button type="button" onclick="window.dtModalClose()" class="text-white bg-rose-700/50 p-1 rounded-lg"><span class="material-icons-round">close</span></button></div><div class="p-3 shrink-0 bg-slate-50 border-b border-slate-200"><div class="relative"><span class="material-icons-round absolute left-3 top-2.5 text-slate-400 text-[18px]">search</span><input type="text" id="dtSearchStop" placeholder="Cari kode atau keterangan stop..." oninput="window.dtStopState.search=this.value.toLowerCase(); window.dtRenderListStop();" class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-bold outline-none focus:border-rose-500 bg-white"></div></div><div id="dtListStopContainer" class="flex-1 overflow-y-auto custom-scrollbar p-3 bg-slate-100 space-y-2"></div></div>`;
    document.body.appendChild(ov); window.dtRenderListStop();
    setTimeout(() => { let el = document.getElementById('dtSearchStop'); if (el) el.focus(); }, 100);
};

window.dtRenderListStop = function() {
    let container = document.getElementById('dtListStopContainer'); if (!container) return;
    let q = window.dtStopState.search;
    let arr = (db.stop || []).filter(s => !q || `${s.id_stop || ''} ${s.kode_stop || ''} ${s.kode || ''} ${s.ket_stop || ''} ${s.keterangan || ''}`.toLowerCase().includes(q));
    if (arr.length === 0) { container.innerHTML = `<div class="text-center p-4 text-[11px] font-bold text-slate-400">Tidak ditemukan</div>`; return; }
    const esc = window.appEsc;
    container.innerHTML = arr.map(s => {
        let idStop = esc(s.id_stop || s.kode_stop || s.kode), kode = esc(s.kode_stop || s.kode || s.id_stop), ket = esc(s.ket_stop || s.keterangan || s.nama_stop || '');
        return `<div data-idstop="${idStop}" data-kode="${kode}" onclick="window.dtPilihStopKode(this.dataset.idstop, this.dataset.kode)" class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3 cursor-pointer hover:border-rose-400 hover:bg-rose-50 active:scale-[0.98] transition-all select-none"><div class="bg-rose-100 text-rose-600 font-black text-[11px] px-2 py-1 rounded-lg min-w-[3.5rem] text-center shrink-0 border border-rose-200">${kode}</div><div class="text-[11px] font-bold text-slate-700 leading-tight">${ket}</div></div>`;
    }).join('');
};

window.dtPilihStopKode = function(idStop, kodeStop) {
    let { idMesin, reguChar, shiftChar } = window.dtAktifMesin;
    window.dtModalClose();
    window.dtSubmitToggle({ aksi: 'OFF', id_mesin: idMesin, id_stop: idStop, kode_stop: kodeStop, jam_stop: window.dtGetJamSekarang(), shift: shiftChar, regu_char: reguChar });
};

window.dtKainState = { search: '', category: 'ALL' };
window.dtShowModalKain = function(idMesin, reguChar, shiftChar, jamAwalStop, isGanti) {
    window.dtAktifMesin = { idMesin, reguChar, shiftChar, jamAwalStop, isGanti };
    window.dtKainState = { search: '', category: 'ALL' };
    const esc = window.appEsc; window.dtModalClose();
    let titleTxt = isGanti ? `Ganti Kain ${esc(idMesin)}` : `Nyalakan Mesin ${esc(idMesin)}`, bgClass = isGanti ? 'bg-cyan-600' : 'bg-emerald-600';
    let ov = document.createElement('div');
    ov.id = 'dtModalOverlay';
    ov.className = 'fixed inset-0 bg-slate-950/65 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm';
    ov.innerHTML = `<div class="bg-white rounded-2xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden h-[82vh] animate-fade-in"><div class="${bgClass} text-white p-4 flex justify-between items-center shrink-0"><div><h3 class="text-sm font-black">${titleTxt}</h3><p class="text-[9px] font-medium opacity-90 mt-0.5">Tap jenis kain yang akan dijalankan</p></div><button type="button" onclick="window.dtModalClose()" class="text-white bg-black/20 p-1 rounded-lg"><span class="material-icons-round">close</span></button></div><div class="bg-slate-800 p-2 shrink-0 flex gap-1.5 overflow-x-auto custom-scrollbar">${[['ALL','Semua'],['M3','Rayon'],['M4','Cotton'],['M5','TC/CVC'],['M6','RC'],['M7','Polyester']].map(([k,l]) => `<button type="button" onclick="window.dtSetKatKain('${k}')" data-kat="${k}" class="dt-kat-btn px-3 py-1.5 rounded-lg text-[10px] font-black whitespace-nowrap ${k==='ALL' ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-300'}">${l}</button>`).join('')}</div><div class="p-3 shrink-0 bg-slate-50 border-b border-slate-200"><div class="relative"><span class="material-icons-round absolute left-3 top-2.5 text-slate-400 text-[18px]">search</span><input type="text" id="dtSearchKain" placeholder="Cari jenis kain atau ID artikel..." oninput="window.dtKainState.search=this.value.toLowerCase(); window.dtRenderListKain();" class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-bold outline-none focus:border-cyan-500 bg-white"></div></div><div id="dtListKainContainer" class="flex-1 overflow-y-auto custom-scrollbar p-3 bg-slate-100 space-y-2"></div></div>`;
    document.body.appendChild(ov); window.dtRenderListKain();
    setTimeout(() => { let el = document.getElementById('dtSearchKain'); if (el) el.focus(); }, 100);
};

window.dtSetKatKain = function(kat) {
    window.dtKainState.category = kat;
    let activeBg = window.dtAktifMesin.isGanti ? 'bg-cyan-500' : 'bg-emerald-500';
    document.querySelectorAll('.dt-kat-btn').forEach(btn => {
        btn.className = (btn.dataset.kat === kat)
            ? `dt-kat-btn px-3 py-1.5 rounded-lg text-[10px] font-black whitespace-nowrap text-white ${activeBg}`
            : 'dt-kat-btn px-3 py-1.5 rounded-lg text-[10px] font-black whitespace-nowrap bg-slate-700 text-slate-300';
    });
    window.dtRenderListKain();
};

window.dtRenderListKain = function() {
    let container = document.getElementById('dtListKainContainer'); if (!container) return;
    let arr = (db.detail_artikel || []).filter(a => a && a.jenis_kain);
    if (window.dtKainState.category !== 'ALL') {
        let p = window.dtKainState.category;
        arr = arr.filter(a => String(a.id_artikel || '').toUpperCase().startsWith(p) || String(a.jenis_kain || '').toUpperCase().startsWith(p));
    }
    let q = window.dtKainState.search;
    if (q) arr = arr.filter(a => `${a.jenis_kain} ${a.id_artikel}`.toLowerCase().includes(q));
    if (arr.length === 0) { container.innerHTML = `<div class="text-center p-4 text-[11px] font-bold text-slate-400">Kain tidak ditemukan</div>`; return; }

    const esc = window.appEsc;
    container.innerHTML = arr.map(a => {
        let idArt = esc(a.id_artikel), jenis = esc(a.jenis_kain);
        return `<div data-id="${idArt}" data-jenis="${jenis}" onclick="window.dtPilihKainItem(this.dataset.id, this.dataset.jenis)" class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.98] transition-all select-none"><div class="text-[11px] font-bold text-slate-700 leading-tight pr-2">${jenis}</div><div class="bg-slate-100 text-slate-500 font-black text-[9px] px-2 py-1 rounded-md shrink-0 border border-slate-200">${idArt}</div></div>`;
    }).join('');
};

window.dtPilihKainItem = function(idArtikel, jenisKain) {
    window.dtModalClose();
    if (window.dtAktifMesin.isGanti) {
        window.dtSubmitGantiKain({ id_mesin: window.dtAktifMesin.idMesin, id_artikel: idArtikel, jenis_kain: jenisKain });
    } else {
        let { idMesin, reguChar, shiftChar, jamAwalStop } = window.dtAktifMesin;
        window.dtSubmitToggle({ aksi: 'ON', id_mesin: idMesin, awal_stop: jamAwalStop || '', jam_start: window.dtGetJamSekarang(), shift: shiftChar, regu_char: reguChar, id_artikel: idArtikel, jenis_kain: jenisKain });
    }
};

window.dtGantiKain = function(idMesin) {
    if (!db.detail_artikel || db.detail_artikel.length === 0) { window.showAppAlert("Data Artikel Kosong", "Segarkan data terlebih dahulu.", "error"); return; }
    window.dtShowModalKain(idMesin, null, null, null, true);
};

window.dtToggleSaklar = function(idMesin, statusSekarang, jamAwalStop) {
    if (window.dtPending[idMesin]) { window.showToast(`${idMesin} masih menyimpan...`, 'info'); return; }
    let { shiftChar, reguChar } = window.dtGetShiftReguAktif();
    if (statusSekarang === 'Jalan') window.dtShowModalStop(idMesin, reguChar, shiftChar);
    else window.dtShowModalKain(idMesin, reguChar, shiftChar, jamAwalStop, false);
};

window.dtProsesMassal = function(aksi) {
    if (!window.dtCurrentFiltered || window.dtCurrentFiltered.length === 0) return;
    let { shiftChar, reguChar } = window.dtGetShiftReguAktif();

    if (aksi === 'ON') {
        let validIds = window.dtCurrentFiltered.filter(m => {
            let kode = m.id_stop || '';
            let stopData = (db.stop || []).find(s => s.id_stop === kode || s.kode_stop === kode);
            return stopData && String(stopData.status).trim() === '3';
        }).map(m => m.id_mesin || m.no_mesin);

        if (validIds.length === 0) { window.showAppAlert('Peringatan', 'Tidak ada mesin dengan kode stop berstatus 3 yang bisa dihidupkan massal dari daftar ini.', 'warning'); return; }
        window.dtModal({
            title: `Hidupkan Massal (${window.dtState.area})`,
            bodyHtml: `<div class="text-[11px] font-bold text-slate-600">Sistem menyaring <b>${validIds.length}</b> mesin (status stop 3). Hidupkan serentak sekarang?</div>`,
            confirmText: 'YA, HIDUPKAN', confirmClass: 'bg-emerald-600',
            onConfirm: function() { window.dtModalClose(); window.dtSubmitMassal({ aksi: 'ON', jam_jam: window.dtGetJamSekarang(), shift: shiftChar, regu_char: reguChar, mesin_ids: validIds }); }
        });
    } else if (aksi === 'OFF') {
        let targetIds = window.dtCurrentFiltered.map(m => m.id_mesin || m.no_mesin);
        let stopList = (db.stop || []).filter(s => String(s.status || '').trim() === '3');
        const esc = window.appEsc;
        let listHtml = stopList.map(s => {
            let idStop = esc(s.id_stop || s.kode_stop || s.kode), kode = esc(s.kode_stop || s.kode || s.id_stop), ket = esc(s.ket_stop || s.keterangan || s.nama_stop || '');
            return `<div data-idstop="${idStop}" data-kode="${kode}" onclick="window.dtKirimMassalOff(this.dataset.idstop, this.dataset.kode)" class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3 cursor-pointer hover:border-rose-400 hover:bg-rose-50 active:scale-[0.98] mb-1.5"><div class="bg-rose-100 text-rose-600 font-black text-[11px] px-2 py-1 rounded-md min-w-[3.2rem] text-center border border-rose-200">${kode}</div><div class="text-[11px] font-bold text-slate-700 leading-tight">${ket}</div></div>`;
        }).join('') || `<div class="text-center text-[10px] text-slate-400 py-4 font-bold">Data stop (status=3) tidak ditemukan.</div>`;

        window.dtMassalTemp = { targetIds, shiftChar, reguChar };
        window.dtModal({ title: `Matikan Massal (${targetIds.length} Mesin)`, bodyHtml: `<div class="text-[10px] font-bold text-slate-500 mb-2">Pilih alasan stop:</div><div class="max-h-[50vh] overflow-y-auto custom-scrollbar">${listHtml}</div>`, confirmClass: 'hidden', onConfirm: function() {} });
    }
};

window.dtKirimMassalOff = function(idStop, kodeStop) {
    let t = window.dtMassalTemp || {}; window.dtModalClose();
    window.dtSubmitMassal({ aksi: 'OFF', id_stop: idStop, kode_stop: kodeStop, jam_jam: window.dtGetJamSekarang(), shift: t.shiftChar, regu_char: t.reguChar, mesin_ids: t.targetIds });
};

window.dtCariMesin = (id) => (db.mesin || []).find(x => (x.id_mesin || x.no_mesin) === id);
window.dtSnapMesin = (m) => m ? Object.assign({}, m) : null;
window.dtRestoreMesin = (m, snap) => { if (!m || !snap) return; Object.keys(m).forEach(k => { if (!(k in snap)) delete m[k]; }); Object.assign(m, snap); };

window.dtApplyLocal = function(m, aksi, p, massal) {
    if (aksi === 'OFF') {
        let kodeStop = String(p.kode_stop || p.id_stop || '').toUpperCase().trim();
        let kosong = !massal && (kodeStop === 'TO' || kodeStop === 'GK' || kodeStop === 'TK');
        Object.assign(m, { status: 'NA', status_mesin: 'STOP', saklar: '2', id_stop: kodeStop, awal_stop: p.jam_stop || p.jam_jam || '' });
        if (kosong) {
            ['jenis_kain', 'jml_kain', 'kain', 'artikel', 'id_wo', 'lusi', 'pakan', 'c_kain', 'c_lalu', 'potong'].forEach(f => { m[f] = ''; });
            ['p', 's', 'm'].forEach(f => { m[f] = 'N'; });
        }
    } else {
        Object.assign(m, { status: 'A', status_mesin: 'RUNNING', saklar: '1', id_stop: '', awal_stop: '' });
        let sk = String(p.shift || 'P').trim().charAt(0).toLowerCase();
        if (sk === 'p' || sk === 's' || sk === 'm') m[sk] = 'Y';
        if (p.jenis_kain) m.jenis_kain = p.jenis_kain;
    }
};

window.dtMergeServer = function(res) {
    if (!res || !res.mesin) return;
    (Array.isArray(res.mesin) ? res.mesin : [res.mesin]).forEach(row => {
        let m = window.dtCariMesin(row.id_mesin || row.no_mesin);
        if (m) Object.assign(m, row);
    });
};

window.dtSubmitToggle = function(payload) {
    let id = payload.id_mesin, m = window.dtCariMesin(id);
    if (window.dtPending[id]) { window.showToast(`${id} masih menyimpan...`, 'info'); return; }
    window.dtPending[id] = true;
    let snap = window.dtSnapMesin(m);
    if (m) window.dtApplyLocal(m, payload.aksi, payload, false);
    window.dtRenderList(); window.updateDashboardSummary();

    const rollback = () => { window.dtRestoreMesin(m, snap); window.dtRenderList(); window.updateDashboardSummary(); };

    google.script.run.withSuccessHandler(res => {
        delete window.dtPending[id];
        if (res && res.authExpired) { rollback(); window.handleAuthExpired(res.message); return; }
        if (res && res.success) {
            if (m && res.kain !== null && res.kain !== undefined) { m.jml_kain = res.kain; m.kain = res.kain; }
            window.dtMergeServer(res); window.dtRenderList();
            window.showToast(`${id} ${payload.aksi === 'ON' ? 'dinyalakan' : 'dimatikan'} âœ“`, 'ok');
        } else { rollback(); window.showAppAlert("Gagal", (res && res.message) || "Gagal menyimpan", "error"); }
    }).withFailureHandler(err => {
        delete window.dtPending[id]; rollback(); window.showAppAlert("Terputus", err.message, "error");
    }).saveDowntime(payload, window.sessionToken);
};

window.dtSubmitMassal = function(payload) {
    let ids = (payload.mesin_ids || []).filter(id => !window.dtPending[id]);
    if (ids.length === 0) { window.showToast('Mesin masih menyimpan...', 'info'); return; }
    payload.mesin_ids = ids; ids.forEach(id => { window.dtPending[id] = true; });
    window.showToast(`Memproses serentak ${ids.length} mesin...`, 'info');

    let ops = [];
    ids.forEach(id => { let m = window.dtCariMesin(id); if (!m) return; ops.push({ m, snap: window.dtSnapMesin(m) }); window.dtApplyLocal(m, payload.aksi, payload, true); });
    window.dtRenderList(); window.updateDashboardSummary();

    const lepas = () => ids.forEach(id => { delete window.dtPending[id]; });
    const rollback = () => { ops.forEach(op => window.dtRestoreMesin(op.m, op.snap)); window.dtRenderList(); window.updateDashboardSummary(); };

    google.script.run.withSuccessHandler(res => {
        lepas();
        if (res && res.authExpired) { rollback(); window.handleAuthExpired(res.message); return; }
        if (res && res.success) { window.dtMergeServer(res); window.dtRenderList(); window.showToast(res.message, 'ok'); }
        else { rollback(); window.showAppAlert("Gagal", (res && res.message) || "Gagal menyimpan", "error"); }
    }).withFailureHandler(err => {
        lepas(); rollback(); window.showAppAlert("Terputus", err.message, "error");
    }).saveDowntimeMassal(payload, window.sessionToken);
};

window.dtSubmitGantiKain = function(payload) {
    let id = payload.id_mesin, m = window.dtCariMesin(id);
    if (window.dtPending[id]) { window.showToast(`${id} masih menyimpan...`, 'info'); return; }
    window.dtPending[id] = true;
    let snap = m ? { jenis_kain: m.jenis_kain, jml_kain: m.jml_kain, kain: m.kain } : null;
    if (m) m.jenis_kain = payload.jenis_kain;
    window.dtRenderList();

    const rollback = () => { if (m && snap) Object.assign(m, snap); window.dtRenderList(); };

    google.script.run.withSuccessHandler(res => {
        delete window.dtPending[id];
        if (res && res.authExpired) { rollback(); window.handleAuthExpired(res.message); return; }
        if (res && res.success) {
            if (m) { m.jenis_kain = res.jenis_kain || payload.jenis_kain; if (res.kain !== null && res.kain !== undefined) { m.jml_kain = res.kain; m.kain = res.kain; } }
            window.dtRenderList(); window.showToast(`Jenis kain ${id} tersimpan âœ“`, 'ok');
        } else { rollback(); window.showAppAlert("Gagal", (res && res.message) || "Gagal menyimpan", "error"); }
    }).withFailureHandler(err => {
        delete window.dtPending[id]; rollback(); window.showAppAlert("Terputus", err.message, "error");
    }).ubahJenisKain(payload, window.sessionToken);
};

// =========================================================================
// 6. PENGAMAN SINGLE-INSTANCE (1x PER PERANGKAT) & STARTUP APLIKASI
// =========================================================================
(function() {
    const LOCK_KEY = 'app_weaving_active_tab_v5', CH_NAME = 'app_weaving_single_instance_v5', TTL_MS = 6000;
    let MY_TAB_ID = '';
    try {
        MY_TAB_ID = sessionStorage.getItem('app_weaving_tab_uid') || '';
        if (!MY_TAB_ID) { MY_TAB_ID = 'T-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('app_weaving_tab_uid', MY_TAB_ID); }
    } catch (e) { MY_TAB_ID = 'T-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }

    let hbTimer = null, sudahPernahMuat = false, bc = null;
    try { if ('BroadcastChannel' in window) bc = new BroadcastChannel(CH_NAME); } catch (e) {}

    const bacaKunci  = () => { try { let r = localStorage.getItem(LOCK_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
    const tulisKunci = () => { try { localStorage.setItem(LOCK_KEY, JSON.stringify({ id: MY_TAB_ID, ts: Date.now() })); } catch (e) {} };
    const lepasKunci = () => { try { let c = bacaKunci(); if (c && c.id === MY_TAB_ID) localStorage.removeItem(LOCK_KEY); } catch (e) {} };
    const adaTabLainAktif = () => { let c = bacaKunci(); return !!(c && c.id && c.id !== MY_TAB_ID && (Date.now() - c.ts) < TTL_MS); };

    function tampilkanBlokir(pesanJudul, pesanIsi) {
        window.isTabLocked = true;
        if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
        let sp = document.getElementById('splashScreen'); if (sp) sp.style.display = 'none';
        let ov = document.getElementById('singleInstanceOverlay');
        if (!ov) { ov = document.createElement('div'); ov.id = 'singleInstanceOverlay'; ov.className = 'fixed inset-0 z-[100000] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-5'; document.body.appendChild(ov); }
        ov.innerHTML = `<div class="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl border border-slate-200 animate-fade-in"><div class="w-16 h-16 mx-auto rounded-full bg-amber-50 border-2 border-amber-200 flex items-center justify-center mb-4"><span class="material-icons-round text-amber-500 text-4xl">tab_unselected</span></div><h2 class="text-sm font-black text-slate-800 uppercase tracking-wide mb-2">${window.appEsc(pesanJudul)}</h2><p class="text-[11px] font-medium text-slate-500 leading-relaxed mb-5">${window.appEsc(pesanIsi)}</p><div class="space-y-2"><button type="button" onclick="window.ambilAlihTabIni()" class="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs py-3 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"><span class="material-icons-round text-base">swap_horiz</span> AMBIL ALIH DI SINI</button><button type="button" onclick="window.close()" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer">TUTUP TAB INI</button></div></div>`;
    }

    function hapusBlokir() { window.isTabLocked = false; let ov = document.getElementById('singleInstanceOverlay'); if (ov) ov.remove(); }

    function mulaiHeartbeat() {
        tulisKunci();
        if (hbTimer) clearInterval(hbTimer);
        hbTimer = setInterval(() => {
            if (window.isTabLocked) return;
            let cur = bacaKunci();
            if (cur && cur.id && cur.id !== MY_TAB_ID && (Date.now() - cur.ts) < TTL_MS) {
                tampilkanBlokir("Aplikasi Dipindahkan", "Sesi aplikasi telah diambil alih oleh tab lain di perangkat ini."); return;
            }
            tulisKunci();
        }, 2000);
    }

    window.ambilAlihTabIni = function() {
        hapusBlokir(); tulisKunci();
        if (bc) { try { bc.postMessage({ type: 'TAKEOVER', id: MY_TAB_ID }); } catch (e) {} }
        mulaiHeartbeat();
        if (!sudahPernahMuat) {
            sudahPernahMuat = true;
            let sp = document.getElementById('splashScreen'); if (sp) { sp.style.display = 'flex'; sp.style.opacity = '1'; }
            window.muatDataServer(false);
        } else { window.muatDataServer(true); }
    };

    if (bc) {
        bc.onmessage = function(ev) {
            let msg = ev.data || {}; if (msg.id === MY_TAB_ID) return;
            if (msg.type === 'PING' && !window.isTabLocked) { try { bc.postMessage({ type: 'PONG', id: MY_TAB_ID }); } catch (e) {} }
            else if (msg.type === 'PONG' && !sudahPernahMuat) tampilkanBlokir("Aplikasi Sudah Terbuka", "App.in-Weaving hanya boleh dijalankan 1x pada perangkat ini.");
            else if (msg.type === 'TAKEOVER' && !window.isTabLocked) tampilkanBlokir("Aplikasi Dipindahkan", "Sesi aplikasi telah diambil alih oleh tab lain di perangkat ini.");
        };
    }

    window.addEventListener('storage', function(e) {
        if (e.key !== LOCK_KEY || window.isTabLocked) return;
        let cur = bacaKunci();
        if (cur && cur.id && cur.id !== MY_TAB_ID) tampilkanBlokir("Aplikasi Dipindahkan", "Sesi aplikasi telah diambil alih oleh tab lain di perangkat ini.");
    });
    window.addEventListener('pagehide', lepasKunci);
    window.addEventListener('beforeunload', lepasKunci);

    function mulaiAplikasi() {
        if (adaTabLainAktif()) { tampilkanBlokir("Aplikasi Sudah Terbuka", "App.in-Weaving sudah berjalan di tab lain pada perangkat ini."); return; }
        if (bc) { try { bc.postMessage({ type: 'PING', id: MY_TAB_ID }); } catch (e) {} }
        setTimeout(function() {
            if (window.isTabLocked) return;
            if (adaTabLainAktif()) { tampilkanBlokir("Aplikasi Sudah Terbuka", "App.in-Weaving sudah berjalan di tab lain pada perangkat ini."); return; }
            mulaiHeartbeat(); sudahPernahMuat = true; window.muatDataServer(false);
        }, 150);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulaiAplikasi);
    else mulaiAplikasi();
})();
