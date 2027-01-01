// Dikla Cosmetics — Interactive Storefront Logic (Vanilla JS)

(function () {
  const SHIPPING_FEE = 35;
  let activeFilter = "bestsellers";
  let cart = JSON.parse(localStorage.getItem("dk_cart_v1") || "[]");

  // Elements
  const productsGrid = document.getElementById("productsGrid");
  const treatmentsGrid = document.getElementById("treatmentsGrid");
  const filterPills = document.querySelectorAll(".filter-pill");
  const showAllBtn = document.getElementById("showAllBtn");
  const shopToggleWrap = document.getElementById("shopToggleWrap");

  const backdrop = document.getElementById("backdrop");
  const cartDrawer = document.getElementById("cartDrawer");
  const cartItemsEl = document.getElementById("cartItems");
  const cartCountEl = document.getElementById("cartCount");
  const cartSubtotalEl = document.getElementById("cartSubtotal");
  const cartShippingEl = document.getElementById("cartShipping");
  const cartTotalEl = document.getElementById("cartTotal");

  const mobileDrawer = document.getElementById("mobileDrawer");
  const searchModal = document.getElementById("searchModal");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");

  const productModal = document.getElementById("productModal");
  const productModalBody = document.getElementById("productModalBody");

  const treatmentModal = document.getElementById("treatmentModal");
  const treatmentModalBody = document.getElementById("treatmentModalBody");
  let activeTreatment = null;

  const legalModal = document.getElementById("legalModal");
  const legalModalTitle = document.getElementById("legalModalTitle");
  const legalModalContent = document.getElementById("legalModalContent");

  const checkoutModal = document.getElementById("checkoutModal");
  const checkoutModalBody = document.getElementById("checkoutModalBody");

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  // Helpers
  function formatILS(num) {
    return `${num.toLocaleString("he-IL")} ₪`;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  function saveCart() {
    localStorage.setItem("dk_cart_v1", JSON.stringify(cart));
    renderCart();
  }

  function closeAllOverlays() {
    // Pause any playing clinic video inside treatment modal
    treatmentModalBody.querySelectorAll("video").forEach((v) => v.pause());
    backdrop.hidden = true;
    cartDrawer.hidden = true;
    mobileDrawer.hidden = true;
    searchModal.hidden = true;
    productModal.hidden = true;
    treatmentModal.hidden = true;
    legalModal.hidden = true;
    checkoutModal.hidden = true;
    document.body.style.overflow = "";
    const menuBtn = document.getElementById("mobileMenuOpen");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }

  function openOverlay(el) {
    closeAllOverlays();
    backdrop.hidden = false;
    el.hidden = false;
    document.body.style.overflow = "hidden";
  }

  // Render Products
  function renderProducts(filterKey) {
    activeFilter = filterKey;
    filterPills.forEach((pill) => {
      const isMatch = pill.dataset.filter === filterKey;
      pill.classList.toggle("active", isMatch);
      pill.setAttribute("aria-selected", String(isMatch));
    });

    const filtered =
      filterKey === "all"
        ? PRODUCTS
        : PRODUCTS.filter((p) => p.categories.includes(filterKey));

    productsGrid.innerHTML = filtered
      .map(
        (p) => `
      <article class="product-card">
        <div class="product-media" data-quick-view="${p.id}">
          <img src="${p.image}" alt="${p.title}" loading="lazy" />
          ${p.badge ? `<span class="product-tag">${p.badge}</span>` : ""}
          <button type="button" class="quick-view-pill" data-quick-view="${p.id}">צפייה מהירה</button>
        </div>
        <div class="product-body">
          <h3 class="product-title" data-quick-view="${p.id}">${p.title}</h3>
          <p class="product-short">${p.shortDesc}</p>
          <div class="product-footer">
            <div class="product-price-row">
              <span class="product-price">${p.displayPrice}</span>
              <span class="product-vat">כולל מע"מ</span>
            </div>
            <button type="button" class="add-to-cart-btn" data-add-id="${p.id}">הוספה לסל</button>
          </div>
        </div>
      </article>
    `
      )
      .join("");

    shopToggleWrap.style.display = filterKey === "all" ? "none" : "block";
  }

  // Render Treatments (clickable cards opening full examples, photos & videos modal)
  function renderTreatments() {
    treatmentsGrid.innerHTML = TREATMENTS.map(
      (t) => `
      <article class="treatment-card" data-open-treatment="${t.id}">
        <div class="treatment-media">
          <img src="${t.image}" alt="${t.title}" loading="lazy" />
          ${t.badge ? `<span class="treatment-media-badge">${t.badge}</span>` : ""}
        </div>
        <div class="treatment-body">
          <h3>${t.title}</h3>
          <p>${t.summary}</p>
          <div class="treatment-card-actions">
            <button type="button" class="treatment-open-btn" data-open-treatment="${t.id}">
              להסבר מלא ודוגמאות ←
            </button>
            <a href="#contact" class="treatment-book-mini" data-select-treatment="${t.title}">
              תיאום תור
            </a>
          </div>
        </div>
      </article>
    `
    ).join("");
  }

  function renderTreatmentMediaStage(mediaItem) {
    const stage = document.getElementById("treatmentGalleryStage");
    const caption = document.getElementById("treatmentMediaCaption");
    if (!stage || !mediaItem) return;

    stage.querySelectorAll("video").forEach((v) => v.pause());

    if (mediaItem.type === "video") {
      stage.innerHTML = `
        <video controls playsinline preload="metadata" poster="${mediaItem.poster || ""}">
          <source src="${mediaItem.src}" type="video/mp4" />
          הדפדפן שלך אינו תומך בהפעלת וידאו.
        </video>
      `;
    } else {
      stage.innerHTML = `<img src="${mediaItem.src}" alt="${mediaItem.caption || ""}" />`;
    }
    if (caption) caption.textContent = mediaItem.caption || "";
  }

  function openTreatmentModal(treatmentId) {
    const t = TREATMENTS.find((item) => item.id === treatmentId);
    if (!t) return;
    activeTreatment = t;

    const firstMedia = t.media[0];
    const waText = encodeURIComponent(`היי דיקלה, אשמח לפרטים ותיאום לגבי "${t.title}"`);

    treatmentModalBody.innerHTML = `
      <div class="treatment-gallery">
        <div class="treatment-gallery-stage" id="treatmentGalleryStage"></div>
        <p class="treatment-media-caption" id="treatmentMediaCaption"></p>
        ${
          t.media.length > 1
            ? `<div class="treatment-thumbs">
                ${t.media
                  .map(
                    (m, idx) => `
                  <button type="button" class="treatment-thumb ${idx === 0 ? "active" : ""}" data-treatment-thumb="${idx}" aria-label="${m.caption || `דוגמה ${idx + 1}`}">
                    <img src="${m.type === "video" ? m.poster : m.src}" alt="" />
                    ${m.type === "video" ? `<span class="thumb-video-icon" aria-hidden="true">▶</span>` : ""}
                  </button>
                `
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div class="treatment-modal-info">
        ${t.badge ? `<span class="section-pill">${t.badge}</span>` : ""}
        <h3>${t.title}</h3>
        <div class="treatment-modal-subtitle">${t.subtitle}</div>
        ${t.sessions ? `<div class="treatment-session-note">משך / סדרה מומלצת: ${t.sessions}</div>` : ""}
        ${t.description.map((para) => `<p>${para}</p>`).join("")}
        <ul class="treatment-benefits-list">
          ${t.benefits.map((b) => `<li>${b}</li>`).join("")}
        </ul>
        <div class="cart-actions">
          <a href="#contact" class="btn btn-primary btn-full" data-book-from-modal="${t.title}">לתיאום ייעוץ או תור לטיפול זה</a>
          <a href="https://wa.me/972547780402?text=${waText}" target="_blank" rel="noopener" class="btn btn-outline btn-full">שאלה מהירה בוואטסאפ על הטיפול</a>
        </div>
      </div>
    `;

    renderTreatmentMediaStage(firstMedia);
    openOverlay(treatmentModal);
  }

  // Cart Operations
  function addToCart(productId, triggerBtn) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const existing = cart.find((item) => item.id === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id: productId, qty: 1 });
    }
    saveCart();
    showToast(`"${product.title}" נוסף לסל הקניות`);

    if (triggerBtn) {
      const originalText = triggerBtn.textContent;
      triggerBtn.textContent = "נוסף לסל ✓";
      triggerBtn.classList.add("added");
      setTimeout(() => {
        triggerBtn.textContent = originalText;
        triggerBtn.classList.remove("added");
      }, 1100);
    }
  }

  function updateQty(productId, delta) {
    const item = cart.find((i) => i.id === productId);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((i) => i.id !== productId);
    }
    saveCart();
  }

  function getSelectedShipping() {
    const checked = document.querySelector('input[name="shippingMethod"]:checked');
    return checked && checked.value === "pickup" ? 0 : SHIPPING_FEE;
  }

  function renderCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    cartCountEl.textContent = String(totalCount);

    if (cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <p><strong>סל הקניות שלך ריק כרגע</strong></p>
          <p>הוסיפי מוצרים מהחנות ונשמח להכין לך משלוח מהיר או איסוף מהקליניקה.</p>
        </div>
      `;
      cartSubtotalEl.textContent = "0 ₪";
      cartShippingEl.textContent = "0 ₪";
      cartTotalEl.textContent = "0 ₪";
      return;
    }

    let subtotal = 0;
    cartItemsEl.innerHTML = cart
      .map((entry) => {
        const p = PRODUCTS.find((prod) => prod.id === entry.id);
        if (!p) return "";
        subtotal += p.price * entry.qty;
        return `
          <div class="cart-item">
            <img src="${p.image}" alt="${p.title}" />
            <div>
              <div class="cart-item-title">${p.title}</div>
              <div class="cart-item-price">${formatILS(p.price * entry.qty)}</div>
              <div class="cart-item-controls">
                <div class="qty-box">
                  <button type="button" data-qty-delta="-1" data-qty-id="${p.id}" aria-label="הפחתת כמות">−</button>
                  <span>${entry.qty}</span>
                  <button type="button" data-qty-delta="1" data-qty-id="${p.id}" aria-label="הגדלת כמות">+</button>
                </div>
                <button type="button" class="remove-btn" data-remove-id="${p.id}">הסרה</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    const shipping = getSelectedShipping();
    cartSubtotalEl.textContent = formatILS(subtotal);
    cartShippingEl.textContent = shipping === 0 ? "חינם" : formatILS(shipping);
    cartTotalEl.textContent = formatILS(subtotal + shipping);
  }

  // Quick View Modal (100% standalone — zero links to old site)
  function openQuickView(productId) {
    const p = PRODUCTS.find((item) => item.id === productId);
    if (!p) return;
    const waText = encodeURIComponent(`היי דיקלה, אשמח לשאול לגבי "${p.title}"`);

    productModalBody.innerHTML = `
      <div class="product-modal-img">
        <img src="${p.image}" alt="${p.title}" />
      </div>
      <div class="product-modal-info">
        ${p.badge ? `<span class="section-pill">${p.badge}</span>` : ""}
        <h3>${p.title}</h3>
        <div class="product-modal-price">${p.displayPrice} <span class="product-vat">כולל מע"מ</span></div>
        <p>${p.shortDesc}</p>
        <div class="ingredient-chips">
          ${p.ingredients.map((ing) => `<span class="ingredient-chip">${ing}</span>`).join("")}
        </div>
        <div class="modal-usage-box">
          <strong>איך להשתמש?</strong>
          <span>${p.usage}</span>
        </div>
        <div class="cart-actions">
          <button type="button" class="btn btn-primary btn-full" data-modal-add="${p.id}">הוספה לסל הקניות</button>
          <a href="https://wa.me/972547780402?text=${waText}" target="_blank" rel="noopener" class="btn btn-outline btn-full">שאלה על המוצר בוואטסאפ</a>
        </div>
      </div>
    `;
    openOverlay(productModal);
  }

  // Local Checkout Flow (ready to wire to real payment gateway / backend later)
  async function submitOrder(orderPayload) {
    // Future integration hook:
    // Replace this mock return with fetch('/api/checkout', { method: 'POST', body: JSON.stringify(orderPayload) })
    const orderNumber = `DK-${Math.floor(1000 + Math.random() * 9000)}`;
    return { ok: true, orderNumber, orderPayload };
  }

  function openCheckoutModal() {
    if (cart.length === 0) {
      showToast("הוסיפי קודם מוצר אחד לפחות לסל");
      return;
    }

    const subtotal = cart.reduce((sum, entry) => {
      const p = PRODUCTS.find((prod) => prod.id === entry.id);
      return sum + (p ? p.price * entry.qty : 0);
    }, 0);
    const shipping = getSelectedShipping();
    const isPickup = shipping === 0;
    const total = subtotal + shipping;

    const itemsHtml = cart
      .map((entry) => {
        const p = PRODUCTS.find((prod) => prod.id === entry.id);
        if (!p) return "";
        return `
          <div class="checkout-mini-item">
            <span>${p.title} × ${entry.qty}</span>
            <strong>${formatILS(p.price * entry.qty)}</strong>
          </div>
        `;
      })
      .join("");

    checkoutModalBody.innerHTML = `
      <div class="checkout-grid">
        <form id="localCheckoutForm" novalidate>
          <div class="form-group">
            <label for="coName">שם מלא</label>
            <input type="text" id="coName" required placeholder="שם פרטי ומשפחה" />
          </div>
          <div class="form-group">
            <label for="coPhone">טלפון</label>
            <input type="tel" id="coPhone" required placeholder="050-0000000" />
          </div>
          <div class="form-group">
            <label for="coEmail">אימייל לקבלה</label>
            <input type="email" id="coEmail" required placeholder="name@example.com" />
          </div>
          ${
            !isPickup
              ? `
          <div class="form-group">
            <label for="coCity">עיר וכתובת למשלוח</label>
            <input type="text" id="coCity" required placeholder="רחוב, מספר בית, דירה ועיר" />
          </div>
          `
              : `<div class="treatment-session-note">איסוף עצמי מהקליניקה: דוד מסיקה 12, בת ים (בתיאום מראש, ללא עלות)</div>`
          }
          <div class="checkout-payment-notice">
            <strong>מצב בנייה / תצוגה מקדימה</strong>
            חיבור סליקת האשראי יתבצע בשלב העלייה לאוויר. כרגע ניתן לבדוק את תהליך ההזמנה כאן או לשלוח הזמנה ישירות בוואטסאפ.
          </div>
          <button type="submit" class="btn btn-primary btn-full">אישור הזמנה (דמו מקומי)</button>
          <p class="form-note" id="coError" role="status" aria-live="polite"></p>
        </form>

        <div class="checkout-summary-box">
          <h4>סיכום הזמנה</h4>
          <div class="checkout-items-list">${itemsHtml}</div>
          <div class="cart-summary-lines">
            <div class="summary-row"><span>סכום ביניים</span><strong>${formatILS(subtotal)}</strong></div>
            <div class="summary-row"><span>${isPickup ? "איסוף עצמי" : "משלוח עד הבית"}</span><span>${isPickup ? "חינם" : formatILS(shipping)}</span></div>
            <div class="summary-row total-row"><span>סה"כ (כולל מע"מ)</span><strong>${formatILS(total)}</strong></div>
          </div>
        </div>
      </div>
    `;

    openOverlay(checkoutModal);

    const form = document.getElementById("localCheckoutForm");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const name = document.getElementById("coName").value.trim();
      const phone = document.getElementById("coPhone").value.trim();
      const email = document.getElementById("coEmail").value.trim();
      const addressEl = document.getElementById("coCity");
      const address = addressEl ? addressEl.value.trim() : "איסוף עצמי מהקליניקה בבת ים";
      const errEl = document.getElementById("coError");

      if (!name || !phone || !email || (!isPickup && !address)) {
        errEl.style.color = "#c53030";
        errEl.textContent = "נא למלא את כל שדות החובה.";
        return;
      }

      const payload = {
        customer: { name, phone, email, address },
        shippingMethod: isPickup ? "pickup" : "delivery",
        items: cart.map((entry) => {
          const p = PRODUCTS.find((prod) => prod.id === entry.id);
          return { id: entry.id, title: p.title, qty: entry.qty, unitPrice: p.price };
        }),
        subtotal,
        shipping,
        total
      };

      const res = await submitOrder(payload);
      if (res.ok) {
        const waSummary = encodeURIComponent(
          `היי דיקלה, ביצעתי הזמנה #${res.orderNumber}:\n` +
            payload.items.map((i) => `• ${i.title} × ${i.qty}`).join("\n") +
            `\nסה"כ: ${formatILS(total)}\nשם: ${name} (${phone})`
        );
        cart = [];
        saveCart();

        checkoutModalBody.innerHTML = `
          <div class="checkout-success-box">
            <div class="checkout-success-icon">✓</div>
            <h3>ההזמנה נקלטה בהצלחה (#${res.orderNumber})</h3>
            <p>תודה ${name}! זהו אישור דמו מקומי — בשלב העלייה לאוויר יחובר כאן תשלום אשראי מלא ומערכת הזמנות.</p>
            <div class="cart-actions" style="max-width:340px;margin-inline:auto;">
              <a href="https://wa.me/972547780402?text=${waSummary}" target="_blank" rel="noopener" class="btn btn-primary btn-full">שליחת סיכום ההזמנה בוואטסאפ</a>
              <button type="button" class="btn btn-outline btn-full" data-close-modal>חזרה לאתר</button>
            </div>
          </div>
        `;
      }
    });
  }

  // Search Modal
  function renderSearch(query) {
    const q = query.trim().toLowerCase();
    const matches = q
      ? PRODUCTS.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.shortDesc.toLowerCase().includes(q) ||
            p.ingredients.some((i) => i.toLowerCase().includes(q))
        )
      : PRODUCTS.slice(0, 6);

    if (matches.length === 0) {
      searchResults.innerHTML = `<p style="text-align:center;color:var(--ink-muted);padding:16px;">לא נמצאו מוצרים התואמים לחיפוש "${query}".</p>`;
      return;
    }

    searchResults.innerHTML = matches
      .map(
        (p) => `
      <div class="search-item" data-search-pick="${p.id}">
        <img src="${p.image}" alt="${p.title}" />
        <div>
          <div style="font-weight:600;font-size:0.95rem;">${p.title}</div>
          <div style="color:var(--brand);font-weight:600;font-size:0.88rem;">${p.displayPrice}</div>
        </div>
      </div>
    `
      )
      .join("");
  }

  // Legal Modal
  function openLegal(docKey) {
    const doc = LEGAL_DOCS[docKey];
    if (!doc) return;
    legalModalTitle.textContent = doc.title;
    legalModalContent.innerHTML = doc.html;
    openOverlay(legalModal);
  }

  // Event Listeners
  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => renderProducts(pill.dataset.filter));
  });

  showAllBtn.addEventListener("click", () => renderProducts("all"));

  document.addEventListener("click", (e) => {
    // Filter jump links
    const jump = e.target.closest("[data-filter-jump]");
    if (jump) {
      renderProducts(jump.dataset.filterJump);
      if (!mobileDrawer.hidden) closeAllOverlays();
    }

    // Add to cart from card
    const addBtn = e.target.closest("[data-add-id]");
    if (addBtn) {
      addToCart(addBtn.dataset.addId, addBtn);
      return;
    }

    // Add to cart from modal
    const modalAdd = e.target.closest("[data-modal-add]");
    if (modalAdd) {
      addToCart(modalAdd.dataset.modalAdd);
      openOverlay(cartDrawer);
      return;
    }

    // Quick view
    const qv = e.target.closest("[data-quick-view]");
    if (qv) {
      openQuickView(qv.dataset.quickView);
      return;
    }

    // Search pick
    const sp = e.target.closest("[data-search-pick]");
    if (sp) {
      openQuickView(sp.dataset.searchPick);
      return;
    }

    // Cart qty & remove
    const qtyBtn = e.target.closest("[data-qty-id]");
    if (qtyBtn) {
      updateQty(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.qtyDelta));
      return;
    }
    const remBtn = e.target.closest("[data-remove-id]");
    if (remBtn) {
      cart = cart.filter((i) => i.id !== remBtn.dataset.removeId);
      saveCart();
      return;
    }

    // Treatment prefill in contact form (don't open modal when clicking direct "תיאום תור")
    const trLink = e.target.closest("[data-select-treatment]");
    if (trLink) {
      const topicSelect = document.getElementById("leadTopic");
      const val = trLink.dataset.selectTreatment;
      if (topicSelect) {
        for (const opt of topicSelect.options) {
          if (opt.value.includes(val.split(" ")[0])) {
            topicSelect.value = opt.value;
            break;
          }
        }
      }
      return;
    }

    // Book from inside treatment modal
    const bookModalBtn = e.target.closest("[data-book-from-modal]");
    if (bookModalBtn) {
      const topicSelect = document.getElementById("leadTopic");
      const val = bookModalBtn.dataset.bookFromModal;
      if (topicSelect) {
        for (const opt of topicSelect.options) {
          if (opt.value.includes(val.split(" ")[0])) {
            topicSelect.value = opt.value;
            break;
          }
        }
      }
      closeAllOverlays();
      return;
    }

    // Treatment gallery thumbnail switch
    const thumbBtn = e.target.closest("[data-treatment-thumb]");
    if (thumbBtn && activeTreatment) {
      const idx = Number(thumbBtn.dataset.treatmentThumb);
      treatmentModalBody.querySelectorAll(".treatment-thumb").forEach((el, i) => {
        el.classList.toggle("active", i === idx);
      });
      renderTreatmentMediaStage(activeTreatment.media[idx]);
      return;
    }

    // Open treatment modal (card or spotlight)
    const openTr = e.target.closest("[data-open-treatment]");
    if (openTr) {
      openTreatmentModal(openTr.dataset.openTreatment);
      return;
    }

    // Legal docs
    const legalBtn = e.target.closest("[data-legal]");
    if (legalBtn) {
      document.getElementById("a11yPanel").hidden = true;
      openLegal(legalBtn.dataset.legal);
      return;
    }

    // Close modal button
    if (e.target.closest("[data-close-modal]")) {
      closeAllOverlays();
    }
  });

  // Header & Drawer Triggers
  document.getElementById("cartOpen").addEventListener("click", () => openOverlay(cartDrawer));
  document.getElementById("cartClose").addEventListener("click", closeAllOverlays);

  document.getElementById("mobileMenuOpen").addEventListener("click", (e) => {
    e.currentTarget.setAttribute("aria-expanded", "true");
    openOverlay(mobileDrawer);
  });
  document.getElementById("mobileMenuClose").addEventListener("click", closeAllOverlays);

  document.getElementById("searchOpen").addEventListener("click", () => {
    openOverlay(searchModal);
    renderSearch(searchInput.value);
    setTimeout(() => searchInput.focus(), 60);
  });
  searchInput.addEventListener("input", () => renderSearch(searchInput.value));

  backdrop.addEventListener("click", closeAllOverlays);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllOverlays();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 860 && !mobileDrawer.hidden) {
      closeAllOverlays();
    }
  });

  // Shipping radio update
  document.querySelectorAll('input[name="shippingMethod"]').forEach((radio) => {
    radio.addEventListener("change", renderCart);
  });

  // Local Checkout trigger (zero redirect to old site)
  document.getElementById("checkoutBtn").addEventListener("click", openCheckoutModal);

  // WhatsApp Order Button
  document.getElementById("whatsappOrderBtn").addEventListener("click", () => {
    if (cart.length === 0) {
      showToast("הוסיפי קודם מוצר אחד לפחות לסל");
      return;
    }
    const lines = cart.map((entry) => {
      const p = PRODUCTS.find((prod) => prod.id === entry.id);
      return `• ${p.title} × ${entry.qty} (${formatILS(p.price * entry.qty)})`;
    });
    const shippingText = getSelectedShipping() === 0 ? "איסוף עצמי מהקליניקה" : "משלוח עד הבית (35 ₪)";
    const text = `היי דיקלה, אשמח להזמין:\n${lines.join("\n")}\nאופן קבלה: ${shippingText}`;
    window.open(`https://wa.me/972547780402?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  });

  // Contact Form
  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("leadName").value.trim();
    const phone = document.getElementById("leadPhone").value.trim();
    const topic = document.getElementById("leadTopic").value;

    if (!name || !phone) {
      contactFeedback.style.color = "#c53030";
      contactFeedback.textContent = "נא למלא שם ומספר טלפון כדי שנוכל לחזור אלייך.";
      return;
    }

    contactFeedback.style.color = "var(--success)";
    contactFeedback.textContent = `תודה ${name}! הפרטים נשמרו — נחזור אלייך בהקדם בנושא "${topic}".`;
    contactForm.reset();
    showToast("הפנייה נשלחה בהצלחה ✓");
  });

  // Accessibility Panel
  const a11yToggle = document.getElementById("a11yToggle");
  const a11yPanel = document.getElementById("a11yPanel");
  a11yToggle.addEventListener("click", () => {
    const isHidden = a11yPanel.hidden;
    a11yPanel.hidden = !isHidden;
    a11yToggle.setAttribute("aria-expanded", String(isHidden));
  });
  document.getElementById("a11yClose").addEventListener("click", () => {
    a11yPanel.hidden = true;
    a11yToggle.setAttribute("aria-expanded", "false");
  });
  document.getElementById("a11yFontInc").addEventListener("click", () => {
    document.body.classList.toggle("a11y-large");
  });
  document.getElementById("a11yContrast").addEventListener("click", () => {
    document.body.classList.toggle("a11y-contrast");
  });
  document.getElementById("a11yLinks").addEventListener("click", () => {
    document.body.classList.toggle("a11y-links");
  });
  document.getElementById("a11yReset").addEventListener("click", () => {
    document.body.classList.remove("a11y-large", "a11y-contrast", "a11y-links");
  });

  // Init
  renderProducts("bestsellers");
  renderTreatments();
  renderCart();
})();
