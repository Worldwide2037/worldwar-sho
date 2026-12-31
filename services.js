// ماژول مستقل بخش خدمات NEX
// برای اضافه‌کردن یا ویرایش سرویس‌ها، محتوای این فایل را تغییر دهید.

function renderNexServices() {
    const container = document.getElementById('tab-services');
    if (!container) return;

    container.innerHTML = `
        <div class="services-header"><h3>خدمات پرکاربرد</h3></div>
        <div class="services-grid">
            <div class="service-item"><i class="fas fa-sparkles" style="color: #2a9df4;"></i><span style="color: #2a9df4;">هوش مصنوعی</span></div>
            <div class="service-item"><i class="fas fa-wifi"></i><span>بسته اینترنت</span></div>
            <div class="service-item"><i class="fas fa-battery-full"></i><span>شارژ</span></div>
            <div class="service-item"><i class="fas fa-ticket-alt"></i><span>قبض</span></div>
            <div class="service-item"><i class="fas fa-exchange-alt"></i><span>کارت به کارت</span></div>
            <div class="service-item"><i class="fas fa-plane-departure"></i><span>عوارض خروج</span></div>
            <button class="service-item botfather-service" type="button" onclick="openChat('BOTFATHER', 'botfather')" aria-label="باز کردن BOTFATHER">
                <i class="fas fa-robot"></i><span>BOTFATHER<br>@BOTFATHER</span>
            </button>
        </div>
    `;
}

document.addEventListener('DOMContentLoaded', renderNexServices);
