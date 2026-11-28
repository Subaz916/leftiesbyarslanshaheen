    const BULK_PICKUP_ADDRESS = "Lefties Brand Studio, Model Town, Lahore";
    const BULK_PICKUP_TIMING = "Monday to Saturday, 11:00 AM to 7:00 PM";

    function updateBulkBusinessFields() {
      const isOnline = document.getElementById("bulk-business-type").value === "Online Seller";
      document.getElementById("bulk-store-url-field").classList.toggle("hidden", !isOnline);
      document.getElementById("bulk-store-url").required = isOnline;
    }

    function updateBulkReceiveFields() {
      const isPickup = document.getElementById("bulk-receive-type").value === "Pickup";
      document.getElementById("bulk-delivery-method-field").classList.toggle("hidden", isPickup);
      document.getElementById("bulk-pickup-method-field").classList.toggle("hidden", !isPickup);
      document.getElementById("bulk-pickup-note").classList.toggle("hidden", !isPickup);
      document.getElementById("bulk-address-section").classList.toggle("hidden", isPickup);
      ["bulk-address-street", "bulk-address-city", "bulk-address-state", "bulk-address-pincode"].forEach((id) => {
        document.getElementById(id).required = !isPickup;
      });
    }

    function getBulkGroups(category) {
      if (category === "Kids Collections") {
        return Array.from({ length: 12 }, (_, index) => {
          const number = index + 1;
          return { label: `Age ${number} ${number === 1 ? "Year" : "Years"}`, value: `${number} ${number === 1 ? "Year" : "Years"}` };
        });
      }
      if (category === "Men Collections") {
        return [
          { label: "MXL", value: "MXL" },
          { label: "DXL", value: "DXL" }
        ];
      }
      return [{ label: "Standard", value: "Standard" }];
    }

    function getSelectedBulkCollections() {
      const checked = [...document.querySelectorAll("[data-bulk-collection]")]
        .filter((input) => input.checked)
        .map((input) => input.dataset.bulkCollection);
      if (checked.length) return checked;
      const first = document.querySelector("[data-bulk-collection]");
      return first ? [first.dataset.bulkCollection] : [];
    }

    function renderBulkCollectionOptions() {
      const host = document.getElementById("bulk-collection-filter");
      if (!host) return;
      const previous = new Set(getSelectedBulkCollections());
      const categories = [...new Set(PRODUCTS.map((product) => product.category).filter(Boolean))];
      const selected = previous.size ? previous : new Set(categories.includes("Kids Collections") ? ["Kids Collections"] : categories.slice(0, 1));
      host.innerHTML = categories.map((category) => `
        <label class="flex items-center gap-2 px-3 py-2 rounded-full border border-charcoal/15 bg-ivory text-xs font-semibold cursor-pointer hover:border-terracotta transition">
          <input type="checkbox" data-bulk-collection="${escapeHTML(category)}" class="w-4 h-4 accent-terracotta" ${selected.has(category) ? "checked" : ""} />
          <span>${escapeHTML(category)}</span>
        </label>`).join("");
    }

    function renderBulkProducts() {
      const host = document.getElementById("bulk-product-list");
      const filter = document.getElementById("bulk-collection-filter");
      if (!host || !filter) return;
      const collections = getSelectedBulkCollections();
      const hint = document.getElementById("bulk-size-hint");
      if (hint) {
        const labels = [];
        if (collections.includes("Kids Collections")) labels.push("Kids: ages 1 to 12 years");
        if (collections.includes("Men Collections")) labels.push("Men: MXL and DXL");
        hint.textContent = labels.length ? `Choose quantities separately (${labels.join("; ")}).` : "Choose quantities for selected collections.";
      }
      const indexedProducts = PRODUCTS.map((product, index) => ({ product, index }));
      host.innerHTML = collections.map((category) => {
        const groups = getBulkGroups(category);
        const categoryProducts = indexedProducts.filter((item) => item.product.category === category);
        return groups.map((group, groupIndex) => {
          const products = categoryProducts.map(({ product, index }) => {
            const image = product.images && product.images[0] ? product.images[0] : "";
            return `
              <label class="flex items-start gap-2 p-2 rounded-xl border border-charcoal/10 bg-ivory cursor-pointer hover:border-terracotta transition">
                <input type="checkbox" data-bulk-check data-product-index="${index}" data-size="${escapeHTML(group.value)}" class="mt-1 w-4 h-4 accent-terracotta shrink-0" />
                ${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(product.name)}" class="w-10 h-12 rounded-lg object-cover bg-sand shrink-0" />` : ""}
                <span class="min-w-0 flex-1">
                  <span class="block text-xs font-semibold truncate">${escapeHTML(product.name)}</span>
                  <span class="block text-[11px] text-muted mt-0.5">${escapeHTML(product.category)}</span>
                  <input type="number" min="1" value="1" data-bulk-qty data-product-index="${index}" data-size="${escapeHTML(group.value)}" class="mt-2 w-20 px-2 py-1 text-xs rounded-lg border border-charcoal/20 bg-sand" />
                </span>
              </label>`;
          }).join("") || '<p class="text-xs text-muted">No products available yet.</p>';
          return `
            <details class="rounded-2xl border border-charcoal/10 bg-sand/40" ${groupIndex === 0 ? "open" : ""}>
              <summary class="cursor-pointer px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">${escapeHTML(category)} — ${escapeHTML(group.label)}</summary>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 border-t border-charcoal/10">${products}</div>
            </details>`;
        }).join("");
      }).join("");
      updateBulkSummary();
    }

    function getBulkSelection() {
      return [...document.querySelectorAll("[data-bulk-check]")].map((check) => {
        if (!check.checked) return null;
        const index = Number(check.dataset.productIndex);
        const sizeLabel = check.dataset.size;
        const product = PRODUCTS[index];
        const qtyInput = document.querySelector(`[data-bulk-qty][data-product-index="${index}"][data-size="${sizeLabel}"]`);
        if (!product || !qtyInput) return null;
        const qty = Math.max(1, Number(qtyInput.value) || 1);
        return {
          id: product.id,
          name: product.name,
          sku: product.sku,
          size: sizeLabel,
          qty
        };
      }).filter(Boolean);
    }

    function updateBulkSummary() {
      const items = getBulkSelection();
      const pieces = items.reduce((sum, item) => sum + item.qty, 0);
      const text = `${items.length} products selected • ${pieces} pieces`;
      const count = document.getElementById("bulk-item-count");
      const sideCount = document.getElementById("bulk-item-count-side");
      if (count) count.textContent = text;
      if (sideCount) sideCount.textContent = String(items.length);
    }

    function animateBulkTicketSteps() {
      document.querySelectorAll(".bulk-ticket-step").forEach((step, index) => {
        step.classList.remove("is-complete");
        void step.offsetWidth;
        setTimeout(() => step.classList.add("is-complete"), 350 + (index * 350));
      });
    }

    function submitBulkForm(event) {
      event.preventDefault();
      const businessType = document.getElementById("bulk-business-type").value;
      const storeUrl = document.getElementById("bulk-store-url").value.trim();
      if (businessType === "Online Seller" && !storeUrl) {
        showToast("Store URL is required for Online Seller.");
        return;
      }
      const items = getBulkSelection();
      if (!items.length) {
        showToast("Select at least one product.");
        return;
      }
      const isPickup = document.getElementById("bulk-receive-type").value === "Pickup";
      const button = document.getElementById("bulk-submit-btn");
      const payload = {
        businessType,
        storeUrl: businessType === "Online Seller" ? storeUrl : "",
        receiveType: isPickup ? "Pickup" : "Delivery",
        deliveryMethod: isPickup ? "" : document.getElementById("bulk-delivery-method").value,
        pickupMethod: isPickup ? document.getElementById("bulk-pickup-method").value : "",
        pickupLocation: isPickup ? BULK_PICKUP_ADDRESS : "",
        pickupTiming: isPickup ? BULK_PICKUP_TIMING : "",
        shopName: document.getElementById("bulk-shop-name").value.trim(),
        contactName: document.getElementById("bulk-contact-name").value.trim(),
        phone: document.getElementById("bulk-phone").value.trim(),
        whatsapp: document.getElementById("bulk-whatsapp").value.trim(),
        address: isPickup ? { street: "", city: "", state: "", pincode: "" } : {
          street: document.getElementById("bulk-address-street").value.trim(),
          city: document.getElementById("bulk-address-city").value.trim(),
          state: document.getElementById("bulk-address-state").value.trim(),
          pincode: document.getElementById("bulk-address-pincode").value.trim()
        },
        items,
        notes: document.getElementById("bulk-notes").value.trim()
      };
      button.disabled = true;
      const inquiry = submitBulkInquiry(payload);
      document.getElementById("bulk-form").classList.add("hidden");
      document.getElementById("bulk-success").classList.remove("hidden");
      document.getElementById("bulk-success-id").textContent = inquiry.id;
      const inquiryUrl = `bulk-order.html?ID=${encodeURIComponent(inquiry.id)}`;
      const orderNumberLink = document.getElementById("ORDERNUMBER");
      orderNumberLink.href = inquiryUrl;
      orderNumberLink.textContent = inquiryUrl;
      history.replaceState(null, "", inquiryUrl);
      const ticket = document.querySelector(".bulk-ticket");
      ticket.style.animation = "none";
      void ticket.offsetWidth;
      ticket.style.animation = "";
      animateBulkTicketSteps();
      showToast("Bulk inquiry submitted.");
      smoothScrollTop();
      button.disabled = false;
    }

    document.addEventListener("DOMContentLoaded", () => {
      const urlInquiryId = new URLSearchParams(location.search).get("ID");
      if (urlInquiryId) {
        document.getElementById("bulk-form").classList.add("hidden");
        document.getElementById("bulk-success").classList.remove("hidden");
        document.getElementById("bulk-success-id").textContent = urlInquiryId;
        const orderNumberLink = document.getElementById("ORDERNUMBER");
        orderNumberLink.href = `bulk-order.html?ID=${encodeURIComponent(urlInquiryId)}`;
        orderNumberLink.textContent = `bulk-order.html?ID=${urlInquiryId}`;
        animateBulkTicketSteps();
      }
      document.getElementById("bulk-form").addEventListener("submit", submitBulkForm);
      const productList = document.getElementById("bulk-product-list");
      productList.addEventListener("change", updateBulkSummary);
      productList.addEventListener("input", updateBulkSummary);
      document.getElementById("bulk-business-type").addEventListener("change", updateBulkBusinessFields);
      document.getElementById("bulk-receive-type").addEventListener("change", updateBulkReceiveFields);
      document.getElementById("bulk-collection-filter").addEventListener("change", renderBulkProducts);
      updateBulkBusinessFields();
      updateBulkReceiveFields();
      renderBulkCollectionOptions();
      renderBulkProducts();
      onStoreUpdated(() => {
        renderBulkCollectionOptions();
        renderBulkProducts();
      });
    });
