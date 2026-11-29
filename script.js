
    // =========================================================================
    // 1. PKR CURRENCY FORMATTER & CONSTANTS
    // =========================================================================
    let FREE_SHIPPING_THRESHOLD = 5000;
    let COD_SHIPPING_FEE = 250;
    const DEVICE_ID_STORAGE_KEY = "lefties-device-id";
    const VISITOR_SESSION_KEY = "lefties-visitor-session";
    const VISITOR_GEO_KEY = "lefties-visitor-geo";
    const VISITOR_VISIT_KEY = "lefties-visitor-visit-sent";
    let visitorHeartbeatTimer = 0;
    let visitorGeoPromise = null;
    let scrollAnimationFrame = 0;

    function prefersReducedMotion() {
      return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    function easeInOutCubic(value) {
      return value < 0.5
        ? 4 * value * value * value
        : 1 - Math.pow(-2 * value + 2, 3) / 2;
    }

    function animateScrollTo(targetTop, duration = 1100) {
      if (scrollAnimationFrame) cancelAnimationFrame(scrollAnimationFrame);
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const target = Math.min(Math.max(0, targetTop), maxScroll);
      const start = window.scrollY || window.pageYOffset || 0;
      const distance = target - start;
      if (Math.abs(distance) < 2) return;
      if (prefersReducedMotion()) {
        window.scrollTo(0, target);
        return;
      }
      const startedAt = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        window.scrollTo(0, start + distance * easeInOutCubic(progress));
        if (progress < 1) {
          scrollAnimationFrame = requestAnimationFrame(step);
        } else {
          scrollAnimationFrame = 0;
        }
      };
      scrollAnimationFrame = requestAnimationFrame(step);
    }

    function smoothScrollToElement(element, offset = 88) {
      if (!element) return;
      const top = element.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - offset;
      animateScrollTo(top);
    }

    function smoothScrollTop() {
      animateScrollTo(0);
    }

    const DEFAULT_PRODUCT_INFO = {

      craftPoints: [
        "Designed & pattern-graded at Lefties Brand Arslan Shaheen Atelier",
        "Pre-shrunk, enzyme-washed yarns for zero color fade",
        "Reinforced double-needle seams and custom engraved hardware"
      ],
      sizeRows: [
        { fit: "Standard Fit (S/M)", chest: '40" – 42"', length: '28"', shoulder: '18.5"' },
        { fit: "Relaxed Oversized (L/XL)", chest: '44" – 46"', length: '29.5"', shoulder: '20"' },
        { fit: "Tailored Custom / XXL", chest: '48" – 50"', length: '31"', shoulder: '21.5"' }
      ],
      codText: "Pay in cash (PKR) at your doorstep upon receiving your parcel via TCS / Leopards Courier.",
      exchangeText: "Open-parcel inspection permitted. Size or color exchanges processed within 7 days of delivery."
    };

    const DEFAULT_DELIVERY_SETTINGS = {
      mode: "charge",
      charge: 250,
      freeThreshold: 5000
    };

    const BUSINESS_WHATSAPP_NUMBER = "+92 308 6510341";
    const DEFAULT_ADMIN_PASSWORD = "arslanadmin";
    let adminPasswordHash = "";
    let storeHydrated = false;
    let storeReadyResolver = null;
    const storeReady = new Promise((resolve) => { storeReadyResolver = resolve; });
    const storeUpdateCallbacks = [];
    let persistQueue = Promise.resolve();

    function onStoreUpdated(callback) {
      if (storeHydrated) callback();
      else storeUpdateCallbacks.push(callback);
    }

    function notifyStoreUpdateCallbacks(clear = true) {
      const callbacks = [...storeUpdateCallbacks];
      callbacks.forEach((callback) => callback());
      if (clear) storeUpdateCallbacks.length = 0;
    }

    let lastOrderId = "";

    const ORDER_STATUS_STEPS = [
      "Pending Verification",
      "Order Verified",
      "Preparing Parcel",
      "Handed to Courier",
      "Out for Delivery",
      "Delivered — Pay Cash",
      "Place Product Review"
    ];

    function formatPKR(amount) {
      return "Rs. " + Math.round(amount).toLocaleString("en-PK");
    }

    // =========================================================================
    // 2. PRODUCT CATALOG DATA WITH VARIANTS & MULTI-ANGLE GALLERIES (PKR)
    // =========================================================================
    const DEFAULT_PRODUCTS = [];
    const DEFAULT_AGE_VARIANTS = [
      { label: "1-2 Years", delta: 0, code: "1-2Y" },
      { label: "3-4 Years", delta: 0, code: "3-4Y" },
      { label: "5-6 Years", delta: 0, code: "5-6Y" },
      { label: "7-8 Years", delta: 0, code: "7-8Y" },
      { label: "9-10 Years", delta: 0, code: "9-10Y" }
    ];

    function normalizeProductVariants(product) {
      const normalized = { ...product, inStock: product.inStock !== false };
      if (Array.isArray(product.ageVariants) && product.ageVariants.length) return normalized;
      if (Array.isArray(product.fitVariants) && product.fitVariants.length) {
        normalized.ageVariants = product.fitVariants.map((variant) => ({
          label: variant.label || "Age",
          delta: Number(variant.delta) || 0,
          code: variant.code || variantCodeFallback(variant.label)
        }));
      } else {
        normalized.ageVariants = JSON.parse(JSON.stringify(DEFAULT_AGE_VARIANTS));
      }
      return normalized;
    }

    function variantCodeFallback(label) {
      return String(label || "AGE").replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase() || "AGE";
    }

    function getCartVariantLabel(item) {
      if (!item) return "";
      if (item.ageLabel) return item.ageLabel;
      return [item.color, item.fitLabel, item.editionLabel].filter(Boolean).join(" / ");
    }

    function defaultProducts() {
      return JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    }


    let PRODUCTS = defaultProducts();

    function saveProducts(nextProducts) {
      PRODUCTS = nextProducts;
      persistStore();
    }

    function resetProducts() {
      PRODUCTS = defaultProducts();
      persistStore();
    }

    function getDefaultSiteConfig() {
      return {
        brandName: "LEFTIES BRAND",
        brandSub: "ARSLAN SHAHEEN",
        favicon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23141414'/%3E%3Ctext x='32' y='43' text-anchor='middle' font-family='serif' font-size='34' fill='%23C85A32'%3EL%3C/text%3E%3C/svg%3E",
        topBanner: "Complimentary Nationwide COD Delivery on Orders Over Rs. 5,000 • Open-Parcel Inspection Available",
        whatsappBusiness: BUSINESS_WHATSAPP_NUMBER,
        footerDescription: "Contemporary Pakistani & international fashion house dedicated to architectural tailoring, heavyweight street essentials, and nationwide Cash on Delivery.",
        footerCopyright: "© 2026 Lefties Brand Arslan Shaheen. All rights reserved. Prices in PKR (Rs.).",
        sections: {
          banner: true, hero: true, philosophy: true, categories: true,
          featured: true, newArrivals: true, editorial: true, catalog: true,
          newsletter: true, footer: true
        },
        philosophy: [
          {
            title: "Cash on Delivery",
            text: "All Pakistan. Pay in PKR at your door. Free over Rs. 5,000.",
            icon: "fa-truck-fast"
          },
          {
            title: "Made with Care",
            text: "Small-batch tailoring designed by Arslan Shaheen.",
            icon: "fa-scissors"
          },
          {
            title: "7-Day Size Exchange",
            text: "Check your parcel at home. Easy doorstep swap.",
            icon: "fa-arrows-rotate"
          }
        ],
        productInfo: JSON.parse(JSON.stringify(DEFAULT_PRODUCT_INFO)),
        delivery: { ...DEFAULT_DELIVERY_SETTINGS },
        slides: [],

        categories: [],

        footerColumns: [
          {
            title: "Collections", enabled: true,
            links: []

          },
          {
            title: "Customer Care", enabled: true,
            links: [
              { label: "My Orders", href: "orders.html" },
              { label: "Track COD Order", href: "track-order.html" },
              { label: "B2B Bulk Order", href: "bulk-order.html" },
              { label: "Privacy & Policy", href: "privacy-policy.html" }

            ]
          }
        ]
      };
    }

    function mergeSiteConfig(saved) {
      const defaults = getDefaultSiteConfig();
      if (!saved) return defaults;
      return {
        ...defaults,
        ...saved,
        sections: { ...defaults.sections, ...(saved.sections || {}) },
        philosophy: Array.isArray(saved.philosophy) ? saved.philosophy : defaults.philosophy,
        productInfo: {
          ...defaults.productInfo,
          ...(saved.productInfo || {}),
          craftPoints: Array.isArray(saved.productInfo?.craftPoints) ? saved.productInfo.craftPoints : defaults.productInfo.craftPoints,
          sizeRows: Array.isArray(saved.productInfo?.sizeRows) ? saved.productInfo.sizeRows : defaults.productInfo.sizeRows
        },
        delivery: { ...defaults.delivery, ...(saved.delivery || {}) },
        slides: Array.isArray(saved.slides) ? saved.slides : defaults.slides,
        categories: Array.isArray(saved.categories) ? saved.categories : defaults.categories,
        footerColumns: Array.isArray(saved.footerColumns) ? saved.footerColumns : defaults.footerColumns
      };
    }

    let siteConfig = mergeSiteConfig(null);

    function getProductInfoSettings() {
      const saved = siteConfig.productInfo || {};
      return {
        craftPoints: Array.isArray(saved.craftPoints) && saved.craftPoints.length ? saved.craftPoints : DEFAULT_PRODUCT_INFO.craftPoints,
        sizeRows: Array.isArray(saved.sizeRows) && saved.sizeRows.length ? saved.sizeRows : DEFAULT_PRODUCT_INFO.sizeRows,
        codText: saved.codText || DEFAULT_PRODUCT_INFO.codText,
        exchangeText: saved.exchangeText || DEFAULT_PRODUCT_INFO.exchangeText
      };
    }

    function getDeliverySettings() {
      const saved = siteConfig.delivery || {};
      const charge = Number(saved.charge);
      const freeThreshold = Number(saved.freeThreshold);
      const mode = saved.mode === "free" || saved.mode === "charge" ? saved.mode : DEFAULT_DELIVERY_SETTINGS.mode;
      return {
        mode,
        charge: Number.isFinite(charge) && charge >= 0 ? charge : DEFAULT_DELIVERY_SETTINGS.charge,
        freeThreshold: Number.isFinite(freeThreshold) && freeThreshold >= 0 ? freeThreshold : DEFAULT_DELIVERY_SETTINGS.freeThreshold
      };
    }


    function saveSiteConfig(nextConfig) {
      siteConfig = nextConfig;
      persistStore();
      applySiteConfig();
    }

    function resetSiteConfig() {
      siteConfig = getDefaultSiteConfig();
      persistStore();
      applySiteConfig();
    }

    function applySiteConfig() {
      const delivery = getDeliverySettings();
      FREE_SHIPPING_THRESHOLD = delivery.freeThreshold;
      COD_SHIPPING_FEE = delivery.charge;
      let favicon = document.querySelector("link[rel='icon']");
      if (!favicon) {
        favicon = document.createElement("link");
        favicon.rel = "icon";
        document.head.appendChild(favicon);
      }
      if (siteConfig.favicon) favicon.href = siteConfig.favicon;

      document.querySelectorAll("[data-brand-main]").forEach((el) => { el.textContent = siteConfig.brandName; });
      document.querySelectorAll("[data-brand-sub]").forEach((el) => { el.textContent = siteConfig.brandSub; });
      document.querySelectorAll("[data-top-banner]").forEach((el) => { el.textContent = siteConfig.topBanner; });
      document.querySelectorAll("[data-footer-description]").forEach((el) => { el.textContent = siteConfig.footerDescription; });
      document.querySelectorAll("[data-footer-copyright]").forEach((el) => { el.textContent = siteConfig.footerCopyright; });
      document.querySelectorAll("[data-section]").forEach((el) => {
        el.classList.toggle("hidden", siteConfig.sections[el.dataset.section] === false);
      });
    }

    // =========================================================================
    // 3. CUSTOMER REVIEWS & SUPABASE ORDERS STATE
    // =========================================================================
    let reviews = [
      {
        id: 101,
        name: "Tariq Mahmood (Lahore)",
        product: "Arslan Structured Wool Overcoat",
        rating: 5,
        date: "2 days ago",
        comment: "Ordered via Cash on Delivery to DHA Lahoreâ€”arrived in 48 hours. The wool weight and shoulder drape rival luxury houses."
      },
      {
        id: 102,
        name: "Ayesha Siddiqui (Islamabad)",
        product: "Desert Sand Draped Trench",
        rating: 5,
        date: "1 week ago",
        comment: "Effortlessly chic. Open-parcel inspection gave me complete confidence before paying Rs. 11,400 at my doorstep."
      },
      {
        id: 103,
        name: "Hamza Tariq (Karachi)",
        product: "Atelier 520gsm Boxy Hoodie",
        rating: 5,
        date: "2 weeks ago",
        comment: "Picked the Relaxed Oversized (L/XL) variantâ€”the 520gsm fleece is super plush and holds its boxy cut after washing."
      },
      {
        id: 104,
        name: "Usman Ghani (Gojra)",
        product: "Sienna Full-Grain Leather Tote",
        rating: 5,
        date: "3 weeks ago",
        comment: "Top-notch leather craftsmanship and smooth COD delivery to Gojra. Lefties Brand Arslan Shaheen never disappoints."
        }
      ];

    let cart = [];
    let placedOrders = [];
    let productReviews = [];
    let bulkInquiries = [];
    let lastBulkInquiryId = "";
    let complaints = [];
    let lastComplaintId = "";
    let onCartChanged = null;


    function saveCart() {
      persistStore();
      notifyCartChanged();
    }

    function getDeviceId() {
      let deviceId = "";
      if (typeof localStorage !== "undefined") {
        try {
          deviceId = localStorage.getItem(DEVICE_ID_STORAGE_KEY) || "";
        } catch (error) {
          deviceId = "";
        }
      }
      if (!deviceId) {
        deviceId = typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `DEV-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        if (typeof localStorage !== "undefined") {
          try {
            localStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
          } catch (error) {}
        }
      }
      return deviceId;
    }

    function getVisitorSessionId() {
      let sessionId = "";
      try {
        sessionId = sessionStorage.getItem(VISITOR_SESSION_KEY) || "";
        if (!sessionId) {
          sessionId = `SES-${Date.now()}-${Math.random().toString(36).slice(2)}`;
          sessionStorage.setItem(VISITOR_SESSION_KEY, sessionId);
        }
      } catch (error) {
        sessionId = `SES-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      }
      return sessionId;
    }

    function getVisitorContext() {
      const userAgent = navigator.userAgent || "";
      const isTablet = /ipad|tablet/i.test(userAgent);
      const isMobile = !isTablet && /mobile|android|iphone|ipod/i.test(userAgent);
      let browser = "Other";
      if (/Edg\//.test(userAgent)) browser = "Edge";
      else if (/OPR\//.test(userAgent)) browser = "Opera";
      else if (/Firefox\//.test(userAgent)) browser = "Firefox";
      else if (/Chrome\//.test(userAgent)) browser = "Chrome";
      else if (/Safari\//.test(userAgent)) browser = "Safari";
      let os = "Other";
      if (/Windows NT/.test(userAgent)) os = "Windows";
      else if (/Android/.test(userAgent)) os = "Android";
      else if (/iPad/.test(userAgent)) os = "iPadOS";
      else if (/iPhone/.test(userAgent)) os = "iOS";
      else if (/Macintosh/.test(userAgent)) os = "macOS";
      else if (/Linux/.test(userAgent)) os = "Linux";
      let referrer = "";
      try {
        if (document.referrer) referrer = new URL(document.referrer).hostname;
      } catch (error) {}
      const path = window.location.pathname.replace(/^\/+/, "") || "index.html";
      return {
        device_id: getDeviceId(),
        session_id: getVisitorSessionId(),
        page: document.body.dataset.page || path.replace(/\.html$/, ""),
        path,
        query: window.location.search ? window.location.search.slice(1) : "",
        device_type: isTablet ? "Tablet" : isMobile ? "Mobile" : "Desktop",
        browser,
        os,
        language: navigator.language || "",
        timezone: typeof Intl !== "undefined" && Intl.DateTimeFormat
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || ""
          : "",
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        referrer,
        user_agent: userAgent
      };
    }

    function getVisitorGeo() {
      if (visitorGeoPromise) return visitorGeoPromise;
      try {
        const cached = sessionStorage.getItem(VISITOR_GEO_KEY);
        if (cached) return Promise.resolve(JSON.parse(cached));
      } catch (error) {}
      visitorGeoPromise = fetch("https://ipwho.is/", { cache: "no-store" })
        .then((response) => response.ok ? response.json() : null)
        .then((data) => {
          if (!data || data.success === false) return {};
          const geo = {
            country: data.country || "",
            country_code: data.country_code || "",
            region: data.region || "",
            city: data.city || "",
            ip_timezone: data.timezone && data.timezone.id ? data.timezone.id : ""
          };
          try {
            sessionStorage.setItem(VISITOR_GEO_KEY, JSON.stringify(geo));
          } catch (error) {}
          return geo;
        })
        .catch(() => ({}))
        .finally(() => {
          visitorGeoPromise = null;
        });
      return visitorGeoPromise;
    }

    async function sendVisitorEvent(eventType, extra = {}) {
      if (!supabaseConfigured() || typeof document === "undefined") return false;
      if ((document.body.dataset.page || "") === "admin") return false;
      const context = getVisitorContext();
      const geo = await getVisitorGeo();
      const event = {
        occurred_at: new Date().toISOString(),
        event_type: eventType,
        ...context,
        ...geo,
        ...extra
      };
      try {
        return await saveAnalyticsEvent(event);
      } catch (error) {
        return false;
      }
    }

    function trackProductView(product) {
      if (!product) return;
      sendVisitorEvent("product_view", {
        product_id: String(product.id || ""),
        product_name: String(product.name || "")
      });
    }

    function initVisitorTracking() {
      if ((document.body.dataset.page || "") === "admin") return;
      let visitSent = false;
      try {
        visitSent = sessionStorage.getItem(VISITOR_VISIT_KEY) === "1";
        sessionStorage.setItem(VISITOR_VISIT_KEY, "1");
      } catch (error) {
        visitSent = true;
      }
      if (!visitSent) sendVisitorEvent("visit");
      if (visitorHeartbeatTimer) clearInterval(visitorHeartbeatTimer);
      visitorHeartbeatTimer = window.setInterval(() => {
        if (!document.hidden) sendVisitorEvent("heartbeat");
      }, 45000);
    }

    function getMyOrders() {
      const deviceId = getDeviceId();
      return placedOrders.filter((order) => order.deviceId === deviceId);
    }

    function saveOrders() {
      persistStore();
      renderOrderBadges();
    }

    function saveProductReviews() {

      persistStore();
    }

    function saveBulkInquiries() {
      persistStore();
    }

    function submitBulkInquiry(data) {
      const now = new Date();
      const sequence = String(Date.now()).slice(-6);
      const inquiry = {
        ...data,
        id: `B2B-${now.getFullYear()}-${sequence}`,
        inquiryDate: now.toISOString(),
        status: "New",
        deviceId: getDeviceId()
      };
      bulkInquiries.unshift(inquiry);
      lastBulkInquiryId = inquiry.id;
      saveBulkInquiries();
      return inquiry;
    }

    function adminSetBulkInquiryStatus(id, status) {
      const inquiry = bulkInquiries.find((item) => item.id === id);
      if (!inquiry) return;
      inquiry.status = status;
      saveBulkInquiries();
    }

    function adminDeleteBulkInquiry(id) {
      if (!confirm("Delete this bulk inquiry?")) return;
      const existed = bulkInquiries.some((item) => item.id === id);
      bulkInquiries = bulkInquiries.filter((item) => item.id !== id);
      saveBulkInquiries();
      if (typeof renderAllAdmin === "function") renderAllAdmin();
      if (existed && typeof showToast === "function") showToast("Bulk inquiry deleted.");
    }

    function adminDeleteAllBulkInquiries() {
      if (!confirm("Delete all bulk inquiries?")) return;
      const count = bulkInquiries.length;
      bulkInquiries = [];
      lastBulkInquiryId = "";
      saveBulkInquiries();
      if (typeof renderAllAdmin === "function") renderAllAdmin();
      if (typeof showToast === "function") showToast(count ? `${count} bulk inquiries deleted.` : "No bulk inquiries to delete.");
    }

    function getBulkInquiryItemSummary(inquiry) {
      return (inquiry.items || []).map((item) => {
        const size = item.size || item.age;
        return `${item.name}${size ? " (" + size + ")" : ""} × ${item.qty}`;
      }).join(", ");
    }

    function saveComplaints() {
      persistStore();
    }

    function submitComplaint(data) {
      const now = new Date();
      const sequence = String(Date.now()).slice(-6);
      const complaint = {
        ...data,
        id: `CMP-${now.getFullYear()}-${sequence}`,
        complaintDate: now.toISOString(),
        status: "New",
        deviceId: getDeviceId()
      };
      complaints.unshift(complaint);
      lastComplaintId = complaint.id;
      saveComplaints();
      return complaint;
    }

    function getMyComplaints() {
      const deviceId = getDeviceId();
      return complaints.filter((complaint) => complaint.deviceId === deviceId);
    }

    function adminSetComplaintStatus(id, status) {
      const complaint = complaints.find((item) => item.id === id);
      if (!complaint) return;
      complaint.status = status;
      saveComplaints();
    }

    function adminDeleteComplaint(id) {
      if (!confirm("Delete this complaint?")) return;
      const existed = complaints.some((item) => item.id === id);
      complaints = complaints.filter((item) => item.id !== id);
      saveComplaints();
      if (typeof renderAllAdmin === "function") renderAllAdmin();
      if (existed && typeof showToast === "function") showToast("Complaint deleted.");
    }

    function adminDeleteAllComplaints() {
      if (!confirm("Delete all complaints?")) return;
      const count = complaints.length;
      complaints = [];
      lastComplaintId = "";
      saveComplaints();
      if (typeof renderAllAdmin === "function") renderAllAdmin();
      if (typeof showToast === "function") showToast(count ? `${count} complaints deleted.` : "No complaints to delete.");
    }

    function getStoreStateSnapshot() {

      return {
        products: PRODUCTS,
        siteConfig,
        cart,
        placedOrders,
        productReviews,
        bulkInquiries,
        complaints,
        lastOrderId,
        lastBulkInquiryId,
        lastComplaintId

      };
    }

    function persistStore() {
      const snapshot = {
        ...getStoreStateSnapshot(),
        adminPasswordHash
      };
      persistQueue = persistQueue
        .catch(() => {})
        .then(() => saveStoreStateToSupabase(snapshot).catch(() => {}))
        .then(() => saveStoreStateCache(snapshot).catch(() => {}));
      return persistQueue;

    }

    async function hashAdminPassword(value) {
      const data = new TextEncoder().encode("lefties-admin-salt:" + String(value));
      const buffer = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buffer)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    async function verifyAdminPassword(value) {
      return Boolean(adminPasswordHash) && (await hashAdminPassword(value)) === adminPasswordHash;
    }

    async function setAdminPassword(value) {
      adminPasswordHash = await hashAdminPassword(value);
      await persistStore();
    }

    async function applyStoreData(data) {
      if (Array.isArray(data.products)) PRODUCTS = data.products.map(normalizeProductVariants);
      if (data.siteConfig) siteConfig = mergeSiteConfig(data.siteConfig);
      if (Array.isArray(data.cart)) cart = data.cart;
      if (Array.isArray(data.placedOrders)) placedOrders = data.placedOrders;
      if (Array.isArray(data.productReviews)) productReviews = data.productReviews;
      if (Array.isArray(data.bulkInquiries)) bulkInquiries = data.bulkInquiries;
      if (Array.isArray(data.complaints)) complaints = data.complaints;
      if (data.lastOrderId) lastOrderId = data.lastOrderId;
      if (data.lastBulkInquiryId) lastBulkInquiryId = data.lastBulkInquiryId;
      if (data.lastComplaintId) lastComplaintId = data.lastComplaintId;
      adminPasswordHash = data.adminPasswordHash || adminPasswordHash || (await hashAdminPassword(DEFAULT_ADMIN_PASSWORD));
    }

    async function hydrateStore() {
      const cached = await loadStoreStateCache();
      if (cached && Object.keys(cached).length) {
        await applyStoreData(cached);
        notifyStoreUpdateCallbacks(false);
      }

      const remote = await loadStoreStateFromSupabase();
      if (remote) {
        await applyStoreData(remote);
        await saveStoreStateCache({ ...getStoreStateSnapshot(), adminPasswordHash });
      } else if (!adminPasswordHash) {
        adminPasswordHash = await hashAdminPassword(DEFAULT_ADMIN_PASSWORD);
      }
    }


    async function applyStoreStateSnapshot(data) {
      if (Array.isArray(data.products)) PRODUCTS = data.products.map(normalizeProductVariants);

      if (data.siteConfig) siteConfig = mergeSiteConfig(data.siteConfig);
      if (Array.isArray(data.cart)) cart = data.cart;
      if (Array.isArray(data.placedOrders)) placedOrders = data.placedOrders;
      if (Array.isArray(data.productReviews)) productReviews = data.productReviews;
      if (Array.isArray(data.bulkInquiries)) bulkInquiries = data.bulkInquiries;
      if (Array.isArray(data.complaints)) complaints = data.complaints;
      if (data.lastOrderId) lastOrderId = data.lastOrderId;
      if (data.lastBulkInquiryId) lastBulkInquiryId = data.lastBulkInquiryId;
      if (data.lastComplaintId) lastComplaintId = data.lastComplaintId;
      await persistStore();

    }

    function setLastOrderId(orderId) {
      lastOrderId = orderId;
      persistStore();
    }

    function getLastOrderId() {
      return lastOrderId;
    }

    function isCompletedOrder(order) {
      const status = String(order.status || "").toLowerCase();
      const deliveredStage = Array.isArray(order.timeline) && order.timeline.some((stage) => /delivered/i.test(stage.label) && stage.done);
      return Boolean(order.completedAt) || status.includes("delivered") || status.includes("completed") || deliveredStage;
    }

    function getEligibleOrderForProduct(productId) {
      const id = Number(productId);
      return placedOrders.find((order) =>
        isCompletedOrder(order) &&
        order.items.some((item) => Number(item.id) === id) &&
        !productReviews.some((review) => review.productId === id && review.orderId === order.orderId)
      ) || null;
    }

    function getProductReviews(productId, productName) {
      const seeded = reviews
        .filter((review) => review.product === productName)
        .map((review) => ({ ...review, images: [], seeded: true }));
      const custom = productReviews.filter((review) => review.productId === Number(productId));
      return [...custom, ...seeded];
    }

    function notifyCartChanged() {
      renderCartBadges();
      if (typeof onCartChanged === "function") onCartChanged();
    }

    function renderCartBadges() {
      document.querySelectorAll("[data-cart-badge]").forEach((el) => {
        el.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
      });
    }

    function renderOrderBadges() {
      document.querySelectorAll("[data-orders-badge]").forEach((el) => {
        el.textContent = getMyOrders().length;
      });

    }

    function addItemToCart(newItem) {
      const sourceProduct = PRODUCTS.find((product) => product.id === Number(newItem.id));
      if (sourceProduct && sourceProduct.inStock === false) {
        showToast(`${sourceProduct.name} is out of stock.`);
        return;
      }
      const existing = cart.find((item) => item.key === newItem.key);
      if (existing) existing.qty += newItem.qty;
      else cart.push({ ...newItem });
      saveCart();
      showToast(`Added "${newItem.name}" (${formatPKR(newItem.unitPrice)}) to bag`);
    }

    function updateCartQty(index, delta) {
      if (!cart[index]) return;
      cart[index].qty += delta;
      if (cart[index].qty <= 0) cart.splice(index, 1);
      saveCart();
    }

    function removeCartItem(index) {
      cart.splice(index, 1);
      saveCart();
    }

    function clearCart() {
      cart = [];
      saveCart();
    }

    function getCartTotals() {
      const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
      const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
      const delivery = getDeliverySettings();
      FREE_SHIPPING_THRESHOLD = delivery.freeThreshold;
      COD_SHIPPING_FEE = delivery.charge;
      const freeByThreshold = delivery.mode === "charge" && delivery.freeThreshold > 0 && subtotal >= delivery.freeThreshold;
      const shipping = subtotal === 0 || delivery.mode === "free" || freeByThreshold ? 0 : delivery.charge;

      return { totalCount, subtotal, shipping, grandTotal: subtotal + shipping };
    }

    function findProduct(productId) {
      return PRODUCTS.find((p) => p.id === Number(productId)) || null;
    }

    function openProductDetailPage(productId) {
      window.location.href = "product.html?id=" + productId;
    }

    function showToast(message) {
      const toast = document.getElementById("toast-notification");
      const label = document.getElementById("toast-message");
      if (!toast || !label) return;
      label.textContent = message;
      toast.classList.remove("opacity-0", "translate-y-3");
      toast.classList.add("opacity-100", "translate-y-0");
      if (window.toastTimeout) clearTimeout(window.toastTimeout);
      window.toastTimeout = setTimeout(() => {
        toast.classList.remove("opacity-100", "translate-y-0");
        toast.classList.add("opacity-0", "translate-y-3");
      }, 3200);
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    function normalizeWhatsAppNumber(value) {
      let number = String(value || "").replace(/\D/g, "");
      if (!number) return "";
      if (number.startsWith("00")) number = number.slice(2);
      else if (number.startsWith("0")) number = "92" + number.slice(1);
      return number;
    }

    function getOrderDetailsLines(order, heading) {
      const lines = [
        "LEFTIES BRAND - ARSLAN SHAHEEN",
        heading,
        "",
        "Order Reference: " + order.orderId,
        "Order Date: " + order.orderDate,
        "Status: " + (order.status || "Pending Verification"),
        "",
        "CUSTOMER DETAILS",
        "Name: " + (order.customer.fullName || "Not provided"),
        "Phone: " + (order.customer.phone || "Not provided"),
        "Email: " + (order.customer.email || "Not provided"),
        "City: " + (order.customer.city || "Not provided"),
        "Address: " + (order.customer.address || "Not provided"),
        "Landmark: " + (order.customer.landmark || "Not provided"),
        "",
        "ORDER ITEMS"
      ];

      (order.items || []).forEach((item, idx) => {
        lines.push((idx + 1) + ". " + item.name);
        lines.push("   Age: " + getCartVariantLabel(item));

        lines.push("   Quantity: " + item.qty);
        lines.push("   Unit Price: " + formatPKR(item.unitPrice));
        lines.push("   Line Total: " + formatPKR(item.unitPrice * item.qty));
      });

      lines.push("");
      lines.push("CHARGES");
      lines.push("Subtotal: " + formatPKR(order.subtotal));
      lines.push("Nationwide COD Delivery: " + (order.shipping === 0 ? "FREE" : formatPKR(order.shipping)));
      lines.push("Total Payable on Delivery: " + formatPKR(order.grandTotal));
      return lines;
    }

    function buildOrderWhatsAppLink(order) {
      const number = normalizeWhatsAppNumber(siteConfig.whatsappBusiness || BUSINESS_WHATSAPP_NUMBER);
      if (!number || !order) return "";

      const lines = getOrderDetailsLines(order, "COD ORDER VERIFICATION");
      lines.push("");
      lines.push("Please confirm this Cash on Delivery order.");

      return "https://wa.me/" + number + "?text=" + encodeURIComponent(lines.join("\n"));
    }

    function openOrderWhatsApp(orderId) {
      const order = placedOrders.find((item) => item.orderId === orderId);
      const link = buildOrderWhatsAppLink(order);
      if (!link) {
        showToast("Business WhatsApp number is not configured.");
        return;
      }
      window.open(link, "_blank", "noopener");
    }

    function buildCustomerWhatsAppLink(orderId) {
      const order = placedOrders.find((item) => item.orderId === orderId);
      if (!order) return "";
      const number = normalizeWhatsAppNumber(order.customer.phone);
      if (!number) return "";
      const lines = getOrderDetailsLines(order, "COD ORDER CONFIRMATION");
      lines.push("");
      lines.push("Thank you for shopping with Lefties Brand Arslan Shaheen.");
      lines.push("Your order is confirmed. Payment will be collected in cash on delivery.");
      lines.push("Please reply to this message if any detail needs correction.");
      return "https://wa.me/" + number + "?text=" + encodeURIComponent(lines.join("\n"));
    }

    function sendCustomerWhatsApp(orderId) {
      const link = buildCustomerWhatsAppLink(orderId);
      if (!link) {
        showToast("Customer WhatsApp number is missing or invalid.");
        return;
      }
      window.open(link, "_blank", "noopener");
    }

    function getOrderStatusIndex(order) {
      const exact = ORDER_STATUS_STEPS.indexOf(order.status);
      if (exact >= 0) return exact;
      const status = String(order.status || "").toLowerCase();
      if (status.includes("verified")) return 1;
      if (status.includes("prepar")) return 2;
      if (status.includes("courier")) return 3;
      if (status.includes("out for delivery")) return 4;
      if (status.includes("delivered") || status.includes("completed")) return 5;
      return 0;
    }

    function setOrderStatus(orderId, status) {
      if (!ORDER_STATUS_STEPS.includes(status)) return false;
      const order = placedOrders.find((item) => item.orderId === orderId);
      if (!order) return false;

      const statusIndex = ORDER_STATUS_STEPS.indexOf(status);
      order.status = status;
      if (status === "Delivered — Pay Cash") order.completedAt = new Date().toISOString();
      else delete order.completedAt;

      if (Array.isArray(order.timeline)) {
        order.timeline.forEach((stage, idx) => {
          stage.done = idx <= statusIndex;
        });
      }
      saveOrders();
      return true;
    }

    function deleteOrder(orderId) {
      const index = placedOrders.findIndex((order) => order.orderId === orderId);
      if (index < 0) return false;
      const [removed] = placedOrders.splice(index, 1);
      productReviews = productReviews.filter((review) => review.orderId !== removed.orderId);
      if (lastOrderId === removed.orderId) lastOrderId = "";
      saveOrders();
      saveProductReviews();
      return true;
    }

    function deleteAllOrders() {
      if (placedOrders.length === 0) return 0;
      const deletedIds = new Set(placedOrders.map((order) => order.orderId));
      const count = placedOrders.length;
      placedOrders = [];
      productReviews = productReviews.filter((review) => !deletedIds.has(review.orderId));
      lastOrderId = "";
      saveOrders();
      saveProductReviews();
      return count;
    }

    function getSalesSummary() {

      const totalOrders = placedOrders.length;
      const revenue = placedOrders.reduce((sum, order) => sum + Number(order.grandTotal || 0), 0);
      const itemsSold = placedOrders.reduce((sum, order) => sum + (order.items || []).reduce((qty, item) => qty + Number(item.qty || 0), 0), 0);
      const pending = placedOrders.filter((order) => getOrderStatusIndex(order) < 5).length;
      const delivered = placedOrders.filter((order) => getOrderStatusIndex(order) >= 5).length;
      const productCounts = {};

      placedOrders.forEach((order) => {
        (order.items || []).forEach((item) => {
          productCounts[item.name] = (productCounts[item.name] || 0) + Number(item.qty || 0);
        });
      });

      const topProducts = Object.entries(productCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, qty]) => ({ name, qty }));

      return { totalOrders, revenue, itemsSold, pending, delivered, topProducts };
    }

    function renderReceipt(order) {
      if (!order) return;
      const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
      };
      set("receipt-order-id", order.orderId);
      set("receipt-order-date", order.orderDate);
      set("receipt-customer-name", order.customer.fullName);
      set("receipt-customer-phone", order.customer.phone);
      set("receipt-customer-email", order.customer.email || "No email provided");
      set("receipt-customer-city", `${order.customer.city}, Pakistan`);
      set("receipt-customer-address", order.customer.address);
      set("receipt-customer-landmark", order.customer.landmark ? `Landmark: ${order.customer.landmark}` : "");
      set("receipt-subtotal", formatPKR(order.subtotal));
      set("receipt-shipping", order.shipping === 0 ? "FREE" : formatPKR(order.shipping));
      set("receipt-grand-total", formatPKR(order.grandTotal));

      const tbody = document.getElementById("receipt-items-tbody");
      if (tbody) {
        tbody.innerHTML = order.items.map((item) => `
          <tr>
            <td class="py-3 pr-2">
              <p class="font-semibold text-charcoal">${escapeHTML(item.name)}</p>
              <p class="text-[11px] text-muted">AGE: ${escapeHTML(getCartVariantLabel(item))}</p>

            </td>
            <td class="py-3 text-center font-medium text-charcoal">${item.qty}</td>
            <td class="py-3 text-right font-semibold text-charcoal">${formatPKR(item.unitPrice * item.qty)}</td>
          </tr>
        `).join("");
      }
    }

    document.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      showToast("Right click is disabled on this website.");
    });

    function ensurePreloader() {
      if (document.getElementById("site-preloader")) return;
      const preloader = document.createElement("div");
      preloader.id = "site-preloader";
      preloader.setAttribute("role", "status");
      preloader.setAttribute("aria-live", "polite");
      preloader.innerHTML = `
        <div class="site-preloader-card">
          <div class="site-preloader-ring"></div>
          <div class="site-preloader-title">Lefties</div>
        </div>
      `;
      (document.body || document.documentElement).appendChild(preloader);
    }

    function ensureAIFloatingButton() {
      if ((document.body && document.body.dataset.page) === "lefi-ai") return;
      if (document.getElementById("lefi-ai-floating-btn")) return;
      const button = document.createElement("a");
      button.id = "lefi-ai-floating-btn";
      button.href = "LEFI-AI.html";
      button.className = "ai-floating-btn group fixed bottom-20 right-5 z-50 w-14 h-14 rounded-full bg-charcoal text-ivory grid place-items-center shadow-2xl hover:bg-terracotta transition";
      button.setAttribute("aria-label", "Open Lefi AI");
      button.innerHTML = `
        <span class="ai-floating-ring"></span>
        <i class="fa-solid fa-robot text-lg relative"></i>
        <span class="ai-floating-label">Ask Lefi AI</span>
      `;
      (document.body || document.documentElement).appendChild(button);
    }

    function hidePreloader() {
      const preloader = document.getElementById("site-preloader");
      if (!preloader || preloader.classList.contains("is-hidden")) return;
      preloader.classList.add("is-hidden");
      setTimeout(() => preloader.remove(), 400);
    }

    ensurePreloader();
    const hydrationPromise = hydrateStore();

    document.addEventListener("DOMContentLoaded", () => {
      document.addEventListener("click", (event) => {
        const target = event.target;
        if (!target || typeof target.closest !== "function") return;
        const anchor = target.closest('a[href^="#"]');
        if (!anchor) return;
        const id = anchor.getAttribute("href").slice(1);
        if (!id) return;
        const section = document.getElementById(id);
        if (!section) return;
        event.preventDefault();
        smoothScrollToElement(section);
        try {
          history.replaceState(null, "", `#${id}`);
        } catch (error) {}
      });

      ensureAIFloatingButton();
      initVisitorTracking();
      applySiteConfig();
      renderCartBadges();
      renderOrderBadges();
      if (storeReadyResolver) storeReadyResolver();

      hydrationPromise.then(() => {
        storeHydrated = true;
        applySiteConfig();
        renderCartBadges();
        renderOrderBadges();
        notifyStoreUpdateCallbacks(true);
        hidePreloader();
      }).catch(() => {
        showToast("Database load failed. Check supabase.js settings.");
        hidePreloader();
      });
    });
