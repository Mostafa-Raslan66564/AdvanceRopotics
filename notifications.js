const NOTIFICATION_HISTORY_KEY = 'csci445-notification-history';
const NOTIFICATION_ENABLED_KEY = 'csci445-notifications-enabled';
const NOTIFICATION_HISTORY_LIMIT = 40;
let notificationsEnabled = true;
let notificationHistory = [];
let activePortConflictSignature = '';
let lastGasNoticeSignature = '';
let notificationToastTimer = 0;
let notificationBannerTimer = 0;

try {
    notificationsEnabled = localStorage.getItem(NOTIFICATION_ENABLED_KEY) !== 'false';
    const savedHistory = JSON.parse(localStorage.getItem(NOTIFICATION_HISTORY_KEY) || '[]');
    if (Array.isArray(savedHistory)) notificationHistory = savedHistory.slice(0, NOTIFICATION_HISTORY_LIMIT);
} catch (error) {
    console.warn('Unable to restore notification preferences:', error);
}

function persistNotificationSettings() {
    try {
        localStorage.setItem(NOTIFICATION_ENABLED_KEY, String(notificationsEnabled));
        localStorage.setItem(NOTIFICATION_HISTORY_KEY, JSON.stringify(notificationHistory));
    } catch (error) {
        console.warn('Unable to save notification settings:', error);
    }
}

function renderNotificationHistory() {
    const list = document.getElementById('notification-history-list');
    if (!list) return;
    list.innerHTML = '';
    notificationHistory.forEach(item => {
        const row = document.createElement('article');
        row.className = 'notification-history-item ' + item.type;
        const title = document.createElement('strong');
        title.textContent = item.type === 'danger' ? 'خطر' : item.type === 'warning' ? 'تحذير' : item.type === 'success' ? 'تم' : 'معلومة';
        const message = document.createElement('span');
        message.textContent = item.message;
        const time = document.createElement('time');
        time.dateTime = item.time;
        time.textContent = new Date(item.time).toLocaleString();
        row.append(title, message, time);
        list.appendChild(row);
    });
    if (!notificationHistory.length) {
        const empty = document.createElement('p');
        empty.className = 'notification-history-empty';
        empty.textContent = 'لا توجد إشعارات بعد.';
        list.appendChild(empty);
    }
}

function updateNotificationControls() {
    const toggle = document.getElementById('notification-toggle');
    if (!toggle) return;
    toggle.textContent = notificationsEnabled ? '🔔 الإشعارات مفعّلة' : '🔕 الإشعارات مكتومة';
    toggle.setAttribute('aria-pressed', String(notificationsEnabled));
}

function initNotifications() {
    if (document.getElementById('notification-root')) return;
    const root = document.createElement('section');
    root.id = 'notification-root';
    root.className = 'notification-root';
    root.innerHTML = `
        <div class="notification-actions">
            <button id="notification-toggle" type="button" aria-pressed="true">🔔 الإشعارات مفعّلة</button>
            <button id="notification-history-toggle" type="button" aria-expanded="false">📜 السجل</button>
        </div>
        <aside id="notification-history" class="notification-history" hidden aria-label="سجل الإشعارات">
            <div class="notification-history-heading"><b>سجل الإشعارات</b><button id="notification-history-clear" type="button">مسح السجل</button></div>
            <div id="notification-history-list"></div>
        </aside>
        <div id="notification-banner" class="notification-banner" role="alert" hidden></div>
        <div id="notification-toast" class="notification-toast" role="status" aria-live="polite" hidden></div>`;
    document.body.appendChild(root);
    document.getElementById('notification-toggle').addEventListener('click', toggleNotificationMute);
    document.getElementById('notification-history-toggle').addEventListener('click', () => {
        const panel = document.getElementById('notification-history');
        const open = panel.hidden;
        panel.hidden = !open;
        document.getElementById('notification-history-toggle').setAttribute('aria-expanded', String(open));
        if (open) renderNotificationHistory();
    });
    document.getElementById('notification-history-clear').addEventListener('click', () => {
        notificationHistory = [];
        persistNotificationSettings();
        renderNotificationHistory();
    });
    updateNotificationControls();
}

async function toggleNotificationMute() {
    notificationsEnabled = !notificationsEnabled;
    if (notificationsEnabled && 'Notification' in window && Notification.permission === 'default') {
        try {
            await Notification.requestPermission();
        } catch (error) {
            console.warn('Unable to request Web Notifications permission:', error);
        }
    }
    updateNotificationControls();
    persistNotificationSettings();
}

function notifyUser(message, options = {}) {
    const type = options.type || 'info';
    const entry = { type, message: String(message), time: new Date().toISOString() };
    notificationHistory.unshift(entry);
    notificationHistory = notificationHistory.slice(0, NOTIFICATION_HISTORY_LIMIT);
    persistNotificationSettings();
    if (!notificationsEnabled) return;
    if (!document.getElementById('notification-root')) initNotifications();

    const toast = document.getElementById('notification-toast');
    toast.textContent = entry.message;
    toast.className = 'notification-toast ' + type;
    toast.hidden = false;
    clearTimeout(notificationToastTimer);
    notificationToastTimer = setTimeout(() => { toast.hidden = true; }, 3500);

    if (type === 'warning' || type === 'danger') {
        const banner = document.getElementById('notification-banner');
        banner.textContent = entry.message;
        banner.className = 'notification-banner ' + type;
        banner.hidden = false;
        clearTimeout(notificationBannerTimer);
        notificationBannerTimer = setTimeout(() => { banner.hidden = true; }, 7000);
    }

    if (options.web && 'Notification' in window && Notification.permission === 'granted') {
        try {
            new Notification('منصة CSCI445 للروبوتات', { body: entry.message, tag: 'csci445-' + type });
        } catch (error) {
            console.warn('Unable to display Web Notification:', error);
        }
    }
    if (!document.getElementById('notification-history').hidden) renderNotificationHistory();
}

function notifyGasReading(value, warningThreshold, dangerThreshold) {
    const warning = Math.min(1023, Math.max(0, parseInt(warningThreshold, 10) || 0));
    const danger = Math.max(warning, Math.min(1023, Math.max(0, parseInt(dangerThreshold, 10) || warning)));
    const type = value >= danger ? 'danger' : value >= warning ? 'warning' : 'success';
    const signature = type + ':' + value;
    if (signature === lastGasNoticeSignature) return;
    lastGasNoticeSignature = signature;
    const status = type === 'danger' ? 'DANGER' : type === 'warning' ? 'WARNING' : 'SAFE';
    notifyUser(`قراءة الغاز الخام ${value}/1023 — الحالة: ${status}`, { type, web: type === 'danger' || type === 'warning' });
}

function notifyGasThresholdSettings() {
    const warning = stateMemory.gas.threshold;
    const danger = stateMemory.gas.dangerThreshold;
    notifyUser(`تم تحديث عتبات الغاز: تحذير ${warning} وخطر ${danger} (قراءات خام 0–1023).`, { type: 'info' });
}

function notifyPortConflicts(pinMap) {
    const conflicts = Object.entries(pinMap || {})
        .filter(([, owners]) => Array.isArray(owners) && owners.length > 1)
        .map(([pin, owners]) => `${pin}: ${owners.join('، ')}`)
        .sort();
    const signature = conflicts.join('|');
    if (!signature) {
        activePortConflictSignature = '';
        return;
    }
    if (signature === activePortConflictSignature) return;
    activePortConflictSignature = signature;
    notifyUser(`تعارض في المنافذ: ${conflicts.join(' ؛ ')}. غيّر المنافذ أو استخدم التوزيع التلقائي.`, { type: 'warning', web: true });
}

window.initNotifications = initNotifications;
window.notifyUser = notifyUser;
window.notifyGasReading = notifyGasReading;
window.notifyGasThresholdSettings = notifyGasThresholdSettings;
window.notifyPortConflicts = notifyPortConflicts;
