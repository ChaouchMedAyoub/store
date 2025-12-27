let storeProducts = JSON.parse(localStorage.getItem('products')) || [];
let myCart = [];
let isAdmin = false;
let syncSecs = 5;
let activePayment = null;

// --- 1. الوظائف المساعدة والبدء ---
window.onload = () => {
    renderStore();
    startSync();
};

// نظام إشعارات حديث (Toast) بدلاً من alert
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    const color = type === 'success' ? 'var(--primary)' : 'var(--accent)';
    
    toast.style.borderLeftColor = color;
    toast.innerHTML = `<i class="fas ${icon}" style="color:${color}; font-size:1.2rem;"></i> <b>${message}</b>`;
    
    container.appendChild(toast);
    
    // إخفاء الإشعار بعد 3 ثواني
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// التحديث التلقائي
function startSync() {
    setInterval(() => {
        syncSecs--;
        document.getElementById('sync-timer').innerText = syncSecs;
        if(syncSecs <= 0) {
            syncData();
            syncSecs = 5;
        }
    }, 1000);
}

function syncData() {
    const serverData = JSON.parse(localStorage.getItem('products')) || [];
    // تحديث فقط إذا كان هناك اختلاف في البيانات لتجنب "الرمشة"
    if(JSON.stringify(serverData) !== JSON.stringify(storeProducts)) {
        storeProducts = serverData;
        
        // إذا كنا في صفحة المتجر، نحدث العرض
        if(!document.getElementById('store-section').classList.contains('hidden')) {
            renderStore(document.getElementById('main-search').value);
        }
        
        // تدوير أيقونة التحديث
        const icon = document.getElementById('sync-icon');
        icon.style.transition = 'transform 0.5s';
        icon.style.transform = 'rotate(360deg)';
        setTimeout(() => icon.style.transform = 'none', 500);
    }
}

// --- 2. التنقل (Tabs) ---
function switchTab(id) {
    document.querySelectorAll('.tab-content').forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('fade-in'); // إعادة تفعيل الانيميشن
    });
    
    const target = document.getElementById(id + '-section');
    target.classList.remove('hidden');
    void target.offsetWidth; // Trigger Reflow
    target.classList.add('fade-in');
    
    // تحديث حالة الروابط
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active-link'));
    if(id === 'store') document.getElementById('btn-store').classList.add('active-link');

    if(id === 'cart') renderCartPage();
}

// --- 3. إدارة المتجر ---
function renderStore(filter = "") {
    const grid = document.getElementById('products-grid');
    grid.innerHTML = '';
    
    const filtered = storeProducts.filter(p => p.name.toLowerCase().includes(filter.toLowerCase()));

    filtered.forEach(p => {
        const deleteBtn = isAdmin ? 
            `<button class="delete-badge" onclick="deleteFromStore(${p.id})"><i class="fas fa-trash"></i></button>` : '';
            
        grid.innerHTML += `
            <div class="card">
                ${deleteBtn}
                <img src="${p.image}" class="card-img" alt="${p.name}">
                <div class="card-body">
                    <h4 class="card-title">${p.name}</h4>
                    <span class="card-price">${p.price.toLocaleString()} $</span>
                    <button class="btn-add" onclick="addToMyCart(${p.id})">
                        <i class="fas fa-cart-plus"></i> إضافة للسلة
                    </button>
                </div>
            </div>
        `;
    });
}

function searchProducts() {
    renderStore(document.getElementById('main-search').value);
}

function addNewProductToStore() {
    const name = document.getElementById('prod-name').value;
    const price = document.getElementById('prod-price').value;
    const imgInput = document.getElementById('prod-image');

    if(!name || !price || !imgInput.files[0]) return showToast("يرجى ملء جميع الحقول!", "error");

    const reader = new FileReader();
    reader.onload = (e) => {
        const newProd = { id: Date.now(), name, price: parseFloat(price), image: e.target.result };
        storeProducts.push(newProd);
        localStorage.setItem('products', JSON.stringify(storeProducts));
        
        showToast("تم نشر المنتج بنجاح");
        
        // تنظيف الحقول
        document.getElementById('prod-name').value = '';
        document.getElementById('prod-price').value = '';
        document.getElementById('img-preview-area').innerHTML = '<i class="fas fa-cloud-upload-alt fa-3x"></i><p>اضغط لرفع صورة المنتج</p>';
        document.getElementById('img-preview-area').style.backgroundImage = 'none';
        
        switchTab('store');
        renderStore();
    };
    reader.readAsDataURL(imgInput.files[0]);
}

function deleteFromStore(id) {
    if(confirm("هل أنت متأكد من حذف المنتج نهائياً؟")) {
        storeProducts = storeProducts.filter(p => p.id !== id);
        localStorage.setItem('products', JSON.stringify(storeProducts));
        renderStore();
        showToast("تم حذف المنتج", "error");
    }
}

// --- 4. السلة والدفع ---
function addToMyCart(id) {
    const item = storeProducts.find(p => p.id === id);
    myCart.push(item);
    updateCartBadge();
    showToast(`تمت إضافة ${item.name} للسلة`);
}

function updateCartBadge() {
    document.getElementById('cart-badge').innerText = myCart.length;
    // تأثير نبض عند إضافة عنصر
    const badge = document.getElementById('cart-badge');
    badge.style.transform = "scale(1.5)";
    setTimeout(() => badge.style.transform = "scale(1)", 200);
}

function renderCartPage() {
    const list = document.getElementById('cart-display-list');
    list.innerHTML = '';
    let total = 0;

    if(myCart.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;"><i class="fas fa-shopping-basket fa-3x"></i><p>السلة فارغة</p></div>';
    }

    myCart.forEach((item, idx) => {
        total += item.price;
        list.innerHTML += `
            <div class="cart-item">
                <img src="${item.image}">
                <div style="flex:1">
                    <h4 style="margin:0">${item.name}</h4>
                    <span style="color:var(--primary); font-weight:bold;">${item.price} $</span>
                </div>
                <button onclick="removeFromCart(${idx})" style="background:none; border:none; color:var(--accent); cursor:pointer;">
                    <i class="fas fa-times-circle fa-lg"></i>
                </button>
            </div>
        `;
    });

    document.getElementById('sub-total').innerText = total + " $";
    document.getElementById('total-price').innerText = total + " $";
}

function removeFromCart(index) {
    myCart.splice(index, 1);
    updateCartBadge();
    renderCartPage();
}

function setPayment(type) {
    activePayment = type;
    document.querySelectorAll('.payment-inputs').forEach(el => el.classList.add('hidden'));
    document.getElementById(type === 'card' ? 'form-card' : 'form-cash').classList.remove('hidden');
    // إضافة أنيميشن بسيط للحقل
    document.getElementById(type === 'card' ? 'form-card' : 'form-cash').classList.add('fade-in');
}

function confirmPurchase() {
    if(myCart.length === 0) return showToast("السلة فارغة!", "error");
    if(!activePayment) return showToast("اختر طريقة الدفع", "error");

    if(activePayment === 'card') {
        const num = document.getElementById('c-num').value;
        const date = document.getElementById('c-date').value;
        const cvv = document.getElementById('c-cvv').value;

        if(num.length !== 16 || isNaN(num)) return showToast("رقم البطاقة خاطئ", "error");
        if(!date.includes('/')) return showToast("التاريخ غير صالح", "error");
        if(cvv.length !== 3) return showToast("CVV خاطئ", "error");
    } else {
        const name = document.getElementById('u-name').value;
        const phone = document.getElementById('u-phone').value;
        if(name.length < 3 || phone.length < 8) return showToast("يرجى إدخال بيانات صحيحة", "error");
    }

    showToast("🎉 تم الطلب بنجاح! شكراً لك");
    myCart = [];
    updateCartBadge();
    setTimeout(() => switchTab('store'), 2000);
}

// --- 5. تسجيل الدخول والمودال ---
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function login() {
    const email = document.getElementById('login-email').value;
    if(email === 'admin@gmail.adm') {
        isAdmin = true;
        document.getElementById('seller-menu-item').classList.remove('hidden');
        document.getElementById('login-menu-item').classList.add('hidden');
        document.getElementById('logout-menu-item').classList.remove('hidden');
        closeModal('login-modal');
        renderStore();
        showToast("مرحباً بالمدير 👨‍💼");
    } else {
        showToast("البريد غير مصرح به", "error");
    }
}

function logout() { location.reload(); }

// معاينة الصورة عند الرفع
function previewImage(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('img-preview-area');
            preview.style.backgroundImage = `url(${e.target.result})`;
            preview.innerHTML = ''; // إخفاء الأيقونة والنص
            preview.style.border = '2px solid var(--primary)';
        }
        reader.readAsDataURL(input.files[0]);
    }
}