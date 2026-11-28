/* =========================================================
   Body Scent — script.js (ใช้ร่วมกันทุกหน้า)
   - product.html : #filter-bar, #product-list
   - order.html   : #orderForm, #customerName, #contact, #items, #total, #note
   - admin.html   : #ordersTable tbody
   ========================================================= */

var APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwZ7UrdizV7v3io5GdJqt2BFjldatJYH0Tqr5OTTYL7eA80TccFC8Dea4sqKgTVebfFRA/exec';

var ORDERS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSNZfKjxx0bD2peUMZxv6mH-Q9GglSukdWlPFrakuI_oxK5BeFyoRVEBG_PpKf3rs8RGLP__PNr7pin/pub?gid=0&single=true&output=csv';

var MOODS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'fresh', label: 'Fresh' },
  { key: 'sweet', label: 'Sweet' },
  { key: 'confident', label: 'Confident' },
  { key: 'romance', label: 'Romance' }
];

document.addEventListener('DOMContentLoaded', function () {
  if (document.getElementById('product-list')) initProductPage();
  if (document.getElementById('orderForm')) initOrderPage();
  if (document.getElementById('ordersTable')) initAdminPage();
});

/* ---------------------------------------------------------
   Helpers
   --------------------------------------------------------- */
function formatPrice(n) {
  return Number(n).toLocaleString('th-TH') + ' บาท';
}

/* ชื่อที่ส่งไปหน้า order เช่น "น้ำหอมฉีดตัว Fresh เล็ก 30ml" */
function getItemLabel(p) {
  return p.size ? p.name + ' ' + p.size : p.name;
}

/* ---------------------------------------------------------
   1) หน้า product.html
   --------------------------------------------------------- */
function initProductPage() {
  var listEl = document.getElementById('product-list');
  var barEl = document.getElementById('filter-bar');
  var products = [];
  var currentMood = 'all';

  var param = new URLSearchParams(window.location.search).get('mood');
  if (param) {
    param = param.toLowerCase();
    var valid = MOODS.some(function (m) { return m.key === param; });
    if (valid) currentMood = param;
  }

  function renderFilters() {
    if (!barEl) return;
    barEl.innerHTML = '';
    MOODS.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (m.key === currentMood ? ' is-active' : '');
      btn.textContent = m.label;
      btn.addEventListener('click', function () {
        currentMood = m.key;
        renderFilters();
        renderProducts();
      });
      barEl.appendChild(btn);
    });
  }

  function createCard(p) {
    var card = document.createElement('article');
    card.className = 'product-card';
    card.setAttribute('data-mood', p.mood);

    var imgWrap = document.createElement('div');
    imgWrap.className = 'product-card__image';
    var img = document.createElement('img');
    img.src = p.image;
    img.alt = p.name;
    img.loading = 'lazy';
    imgWrap.appendChild(img);

    var body = document.createElement('div');
    body.className = 'product-card__body';

    var moodLabel = document.createElement('span');
    moodLabel.className = 'product-card__mood';
    var dot = document.createElement('span');
    dot.className = 'mood-dot';
    moodLabel.appendChild(dot);
    moodLabel.appendChild(document.createTextNode(p.mood));

    var name = document.createElement('h3');
    name.className = 'product-card__name';
    name.textContent = p.name;

    var meta = document.createElement('p');
    meta.className = 'product-card__meta';
    meta.textContent = p.size ? p.size : (p.type === 'rollon' ? 'โรลออน' : '');

    var footer = document.createElement('div');
    footer.className = 'product-card__footer';

    var price = document.createElement('span');
    price.className = 'price';
    price.textContent = formatPrice(p.price);

    var buy = document.createElement('a');
    buy.className = 'btn btn--gold';
    buy.textContent = 'สั่งซื้อ';
    buy.href =
      'order.html?item=' + encodeURIComponent(getItemLabel(p)) +
      '&price=' + encodeURIComponent(p.price);

    footer.appendChild(price);
    footer.appendChild(buy);

    body.appendChild(moodLabel);
    body.appendChild(name);
    body.appendChild(meta);
    body.appendChild(footer);

    card.appendChild(imgWrap);
    card.appendChild(body);
    return card;
  }

  function renderProducts() {
    listEl.innerHTML = '';
    var filtered = products.filter(function (p) {
      return currentMood === 'all' || p.mood === currentMood;
    });

    if (filtered.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'text-center';
      empty.textContent = 'ไม่พบสินค้า';
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach(function (p) {
      listEl.appendChild(createCard(p));
    });
  }

  renderFilters();

  fetch('products.json')
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      products = data;
      renderProducts();
    })
    .catch(function (err) {
      console.error(err);
      listEl.innerHTML = '';
      var msg = document.createElement('p');
      msg.className = 'text-center';
      msg.textContent = 'โหลดข้อมูลสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
      listEl.appendChild(msg);
    });
}

/* ---------------------------------------------------------
   2) หน้า order.html
   --------------------------------------------------------- */
function initOrderPage() {
  var form = document.getElementById('orderForm');
  var itemsEl = document.getElementById('items');
  var totalEl = document.getElementById('total');

  /* เติมค่าจาก URL parameter ทันทีที่โหลดหน้า (ทั้ง items และ total) */
  var params = new URLSearchParams(window.location.search);
  var item = params.get('item');
  var price = params.get('price');
  if (item !== null && itemsEl) itemsEl.value = item;
  if (price !== null && totalEl) totalEl.value = price;

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var payload = {
      customerName: document.getElementById('customerName').value,
      contact: document.getElementById('contact').value,
      items: document.getElementById('items').value,
      total: document.getElementById('total').value,
      note: document.getElementById('note').value
    };

    var submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
    .then(() => { window.location.href = 'thankyou.html'; })
    .catch(error => {
      console.error(error);
      if (submitBtn) submitBtn.disabled = false;
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    });
  });
}

/* ---------------------------------------------------------
   3) หน้า admin.html
   --------------------------------------------------------- */

/* Parse CSV เอง: รองรับ "..." ที่มี comma / ขึ้นบรรทัดใหม่ / "" (escape quote) */
function parseCSV(text) {
  var rows = [];
  var row = [];
  var field = '';
  var inQuotes = false;

  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); // ตัด BOM

  for (var i = 0; i < text.length; i++) {
    var c = text[i];

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function initAdminPage() {
  var tbody = document.querySelector('#ordersTable tbody');
  var COLS = 6;

  function showMessage(text) {
    tbody.innerHTML = '';
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = COLS;
    td.textContent = text;
    td.style.textAlign = 'center';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  showMessage('กำลังโหลดข้อมูล...');

  fetch(ORDERS_CSV_URL, { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    })
    .then(function (text) {
      var rows = parseCSV(text);

      /* ตัดแถวหัวตาราง (แถวแรก) และแถวว่าง */
      var data = rows.slice(1).filter(function (r) {
        return r.some(function (cell) { return cell.trim() !== ''; });
      });

      /* ล่าสุดขึ้นก่อน (Sheet เพิ่มแถวต่อท้ายเสมอ จึงกลับลำดับ) */
      data.reverse();

      if (data.length === 0) {
        showMessage('ยังไม่มีรายการสั่งซื้อ');
        return;
      }

      tbody.innerHTML = '';
      data.forEach(function (r) {
        var tr = document.createElement('tr');
        for (var i = 0; i < COLS; i++) {
          var td = document.createElement('td');
          td.textContent = r[i] !== undefined ? r[i] : '';
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
    })
    .catch(function (err) {
      console.error(err);
      showMessage('โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    });
}
