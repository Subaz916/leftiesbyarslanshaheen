    const pdpState = {
      product: null,
      selectedImageIdx: 0,
      selectedAgeIdx: 0,
      qty: 1
    };

    function getCurrentPDPUnitPrice() {
      const { product, selectedAgeIdx } = pdpState;
      const ageDelta = Number((product.ageVariants || [])[selectedAgeIdx]?.delta) || 0;
      return product.basePrice + ageDelta;
    }

    function renderPDPGallery() {
      const { product, selectedImageIdx } = pdpState;
      const mainImg = document.getElementById("pdp-main-img");
      mainImg.src = product.images[selectedImageIdx] || product.images[0];
      mainImg.alt = product.name;
      document.getElementById("pdp-thumbnails").innerHTML = product.images.map((imgUrl, idx) => `
        <button type="button" onclick="selectPDPImage(${idx})"
          class="aspect-[3/4] rounded-2xl overflow-hidden border-2 transition ${
            idx === selectedImageIdx ? "border-terracotta shadow-md" : "border-transparent opacity-70 hover:opacity-100"
          }">
          <img src="${imgUrl}" alt="Angle ${idx + 1}" class="w-full h-full object-cover" />
        </button>`).join("");
    }

    function renderPDPVariantsAndPricing() {
      const { product, selectedAgeIdx, qty } = pdpState;
      const ageVariants = product.ageVariants || [];
      const selectedAge = ageVariants[selectedAgeIdx] || ageVariants[0];
      const selectedAgeName = document.getElementById("pdp-selected-age-name");
      if (selectedAgeName) selectedAgeName.textContent = selectedAge ? selectedAge.label : "";
      const ageContainer = document.getElementById("pdp-age-variants");
      if (ageContainer) {
        ageContainer.innerHTML = ageVariants.map((v, idx) => {
          const active = idx === selectedAgeIdx;
          const deltaLabel = Number(v.delta) === 0 ? "Included" : `+${formatPKR(Number(v.delta))}`;
          return `
            <button type="button" onclick="selectPDPAge(${idx})"
              class="p-3 rounded-2xl border text-left transition ${
                active ? "border-terracotta bg-terracotta/10 ring-1 ring-terracotta" : "border-charcoal/15 bg-sand/50 hover:border-charcoal"
              }">
              <span class="block text-xs font-bold text-charcoal">${escapeHTML(v.label)}</span>
              <span class="block text-[11px] font-medium ${active ? "text-terracotta" : "text-muted"} mt-0.5">${deltaLabel}</span>
            </button>`;
        }).join("");
      }

      const unitPrice = getCurrentPDPUnitPrice();
      const totalDelta = unitPrice - product.basePrice;
      const dynamicSKU = `${product.sku}-${selectedAge ? selectedAge.code : "AGE"}`;

      document.getElementById("pdp-sku-label").textContent = `SKU: ${dynamicSKU}`;
      document.getElementById("pdp-dynamic-price").textContent = formatPKR(unitPrice);
      document.getElementById("pdp-compare-price").textContent = formatPKR(product.comparePrice + totalDelta);
      document.getElementById("pdp-qty-val").textContent = qty;
      document.getElementById("pdp-add-to-bag-btn").textContent = `Add to Cart — ${formatPKR(unitPrice * qty)}`;
    }

    function getPDPProductUrl(product) {
      return `${window.location.origin}/product.html?id=${encodeURIComponent(product.id)}`;
    }

    function getPDPPreviewImageUrl(product) {
      if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        return (product.images || [])[0] || "";
      }
      return `${window.location.origin}/api/product-og?id=${encodeURIComponent(product.id)}`;
    }

    function getPDPSizeSummary(product) {
      const variants = Array.isArray(product.ageVariants)
        ? product.ageVariants.map((variant) => String(variant.label || "").trim()).filter(Boolean)
        : [];
      if (/kid|child|baby/i.test(String(product.category || "")) && variants.length > 1) {
        const ages = variants.map((label) => Number.parseInt(label, 10)).filter((age) => Number.isFinite(age)).sort((a, b) => a - b);
        if (ages.length > 1) return `AGES ${ages[0]}–${ages[ages.length - 1]} AVAILABLE`;
      }
      if (variants.length) {
        const labels = variants.slice(0, 4).map((label) => label.toUpperCase()).join(" • ");
        return `SIZES ${labels}${variants.length > 4 ? " + MORE" : ""}`;
      }
      const fits = Array.isArray(product.productInfo && product.productInfo.sizeRows)
        ? product.productInfo.sizeRows.map((row) => String(row.fit || "").trim()).filter(Boolean)
        : [];
      if (fits.length) return `FITS ${fits.slice(0, 3).map((label) => label.toUpperCase()).join(" • ")}`;
      return "SIZES AVAILABLE ON PRODUCT PAGE";
    }

    function setPDPHeadMeta(attribute, key, content) {
      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    }

    function updatePDPProductMeta(product) {
      const url = getPDPProductUrl(product);
      const image = getPDPPreviewImageUrl(product);
      const price = formatPKR(getCurrentPDPUnitPrice());
      const availability = getPDPSizeSummary(product);
      const title = `${product.name} — ${price} | Lefties Brand Arslan Shaheen`;
      const description = `${product.name} in ${product.category}. ${price}. ${availability}. Cash on delivery available across Pakistan.`;
      document.title = title;
      setPDPHeadMeta("property", "og:type", "product");
      setPDPHeadMeta("property", "og:site_name", "Lefties Brand Arslan Shaheen");
      setPDPHeadMeta("property", "og:title", title);
      setPDPHeadMeta("property", "og:description", description);
      setPDPHeadMeta("property", "og:url", url);
      if (image) {
        setPDPHeadMeta("property", "og:image", image);
        setPDPHeadMeta("property", "og:image:type", "image/png");
        setPDPHeadMeta("property", "og:image:width", "1080");
        setPDPHeadMeta("property", "og:image:height", "1920");
        setPDPHeadMeta("property", "og:image:alt", `${product.name} ${price} ${availability}`);
        setPDPHeadMeta("name", "twitter:image", image);
      }
      setPDPHeadMeta("property", "product:price:amount", String(Number(product.basePrice) || 0));
      setPDPHeadMeta("property", "product:price:currency", "PKR");
      setPDPHeadMeta("name", "twitter:card", "summary_large_image");
      setPDPHeadMeta("name", "twitter:title", title);
      setPDPHeadMeta("name", "twitter:description", description);
      let canonical = document.head.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.setAttribute("rel", "canonical");
        document.head.appendChild(canonical);
      }
      canonical.setAttribute("href", url);
    }

    function setupPDPCopyUrl(product) {
      const block = document.getElementById("pdp-copy-url-block");
      const input = document.getElementById("pdp-copy-url");
      const button = document.getElementById("pdp-copy-url-btn");
      if (!block || !input || !button) return;
      block.classList.remove("hidden");
      const url = getPDPProductUrl(product);
      input.value = url;
      button.addEventListener("click", async () => {
        const original = button.innerHTML;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(url);
          } else {
            input.focus();
            input.select();
            if (!document.execCommand("copy")) throw new Error("Copy command failed");
          }
          button.innerHTML = '<i class="fa-solid fa-check mr-1"></i>Copied';
          showToast("Product link copied.");
        } catch (error) {
          input.focus();
          input.select();
          showToast("Copy failed. Select the link and copy it.");
        }
        setTimeout(() => {
          button.innerHTML = original;
        }, 1400);
      });
    }

    const pdpReviewState = { eligibleOrder: null, images: [], rating: 5 };

    function renderPDPReviews() {
      const list = getProductReviews(pdpState.product.id, pdpState.product.name);
      document.getElementById("pdp-product-reviews").innerHTML = list.map((rev) => `
        <article class="p-4 sm:p-5 rounded-2xl bg-sand/60 border border-charcoal/10 space-y-2">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h4 class="text-sm font-bold text-charcoal">${escapeHTML(rev.name)}</h4>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-900/10 text-emerald-900 text-[10px] font-bold uppercase tracking-wider">
                  <i class="fa-solid fa-check"></i> Verified Buyer
                </span>
              </div>
              <p class="text-[11px] text-muted mt-0.5">${escapeHTML(rev.orderId || rev.date || "Verified order")}</p>
            </div>
            <span class="text-terracotta text-xs tracking-wider shrink-0">${"★".repeat(rev.rating)}${"☆".repeat(5 - rev.rating)}</span>
          </div>
          <p class="text-xs sm:text-sm text-charcoal/85 leading-relaxed">${escapeHTML(rev.comment)}</p>
          ${rev.images && rev.images.length ? `
            <div class="grid grid-cols-3 gap-2 pt-1">
              ${rev.images.map((src) => `<img src="${src}" alt="Customer photo" class="w-full aspect-square object-cover rounded-xl border border-charcoal/10 cursor-zoom-in" onclick="window.open(this.src, '_blank')" />`).join("")}
            </div>` : ""}
        </article>`).join("");
    }

    function setPDPReviewStars(val) {
      pdpReviewState.rating = val;
      document.getElementById("pdp-review-rating-value").value = val;
      document.getElementById("pdp-selected-rating-label").textContent = `${val} out of 5`;
      document.querySelectorAll(".pdp-star-btn").forEach((btn) => {
        const on = Number(btn.dataset.val) <= val;
        btn.classList.toggle("text-terracotta", on);
        btn.classList.toggle("text-charcoal/25", !on);
      });
    }

    function renderPDPReviewAccess() {
      const order = getEligibleOrderForProduct(pdpState.product.id);
      pdpReviewState.eligibleOrder = order;
      const formWrap = document.getElementById("pdp-review-form-wrap");
      const locked = document.getElementById("pdp-review-locked");
      const lockedTitle = document.getElementById("pdp-review-locked-title");
      const lockedText = document.getElementById("pdp-review-locked-text");

      if (order) {
        formWrap.classList.remove("hidden");
        locked.classList.add("hidden");
        document.getElementById("pdp-reviewer-name").value = order.customer.fullName || "";
      } else {
        formWrap.classList.add("hidden");
        locked.classList.remove("hidden");
        const alreadyReviewed = placedOrders.some((placed) =>
          isCompletedOrder(placed) &&
          placed.items.some((item) => Number(item.id) === pdpState.product.id) &&
          productReviews.some((review) => review.orderId === placed.orderId && review.productId === pdpState.product.id)
        );
        lockedTitle.textContent = alreadyReviewed ? "You Already Reviewed This Piece" : "Review Unlocks After Delivery";
        lockedText.innerHTML = alreadyReviewed
          ? "Your verified review is published above. Thank you for shopping with Lefties Brand Arslan Shaheen."
          : "Review unlocks when the store owner updates your COD order to delivered. Then return here to upload photos and publish your verified review.";
      }
    }

    function renderPDPReviewPreview() {
      document.getElementById("pdp-review-image-preview").innerHTML = pdpReviewState.images.map((src, idx) => `
        <div class="relative aspect-square rounded-xl overflow-hidden border border-charcoal/15 bg-sand">
          <img src="${src}" alt="Review preview ${idx + 1}" class="w-full h-full object-cover" />
          <button type="button" onclick="removePDPReviewImage(${idx})" class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-charcoal/80 text-ivory text-[10px] hover:bg-terracotta flex items-center justify-center">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>`).join("");
    }

    function removePDPReviewImage(idx) {
      pdpReviewState.images.splice(idx, 1);
      renderPDPReviewPreview();
    }

    function compressReviewImage(file) {
      return new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/")) { reject(new Error("Only image files are allowed.")); return; }
        if (file.size > 5 * 1024 * 1024) { reject(new Error("Each image must be under 5MB.")); return; }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error("Could not load image."));
          img.onload = () => {
            const maxSide = 900;
            const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.78));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function handlePDPReviewImages(e) {
      const files = Array.from(e.target.files || []).slice(0, 3);
      try {
        const images = [];
        for (const file of files) images.push(await compressReviewImage(file));
        pdpReviewState.images = images;
        renderPDPReviewPreview();
      } catch (err) {
        showToast(err.message);
        e.target.value = "";
      }
    }

    async function submitPDPReview(e) {
      e.preventDefault();
      const order = pdpReviewState.eligibleOrder;
      if (!order) {
        showToast("Review unlocks after your COD order is marked delivered.");
        return;
      }

      const name = document.getElementById("pdp-reviewer-name").value.trim();
      const comment = document.getElementById("pdp-review-comment").value.trim();
      if (!name || !comment) {
        showToast("Add your name and review text.");
        return;
      }

      productReviews.unshift({
        id: Date.now(),
        productId: pdpState.product.id,
        product: pdpState.product.name,
        orderId: order.orderId,
        name,
        rating: pdpReviewState.rating,
        date: new Date().toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" }),
        comment,
        images: [...pdpReviewState.images]
      });
      saveProductReviews();
      const reviewedOrder = placedOrders.find((placed) => placed.orderId === order.orderId);
      if (reviewedOrder && Array.isArray(reviewedOrder.timeline)) {
        reviewedOrder.timeline.forEach((stage) => {
          if (/review/i.test(stage.label)) stage.done = true;
        });
        saveOrders();
      }
      document.getElementById("pdp-review-comment").value = "";
      document.getElementById("pdp-review-images").value = "";
      pdpReviewState.images = [];
      renderPDPReviewPreview();
      renderPDPReviews();
      renderPDPReviewAccess();
      setPDPReviewStars(5);
      showToast("Thank you! Your verified review is now shown under this product.");
    }

    function selectPDPImage(idx) { pdpState.selectedImageIdx = idx; renderPDPGallery(); }
    function selectPDPAge(idx) { pdpState.selectedAgeIdx = idx; renderPDPVariantsAndPricing(); }

    function currentPDPSelection() {
      const { product, selectedAgeIdx, qty } = pdpState;
      const age = (product.ageVariants || [])[selectedAgeIdx] || { label: "Age", code: "AGE", delta: 0 };
      const unitPrice = getCurrentPDPUnitPrice();
      const key = `${product.sku}-${age.code}`;
      return {
        key, id: product.id, sku: key, name: product.name, unitPrice,
        image: product.images[0], ageLabel: age.label, qty
      };
    }

    function renderProductInfoPanels() {
      const globalInfo = getProductInfoSettings();
      const productInfo = pdpState.product && pdpState.product.productInfo ? pdpState.product.productInfo : {};
      const info = {
        ...globalInfo,
        craftPoints: Array.isArray(productInfo.craftPoints) && productInfo.craftPoints.length ? productInfo.craftPoints : globalInfo.craftPoints,
        sizeRows: Array.isArray(productInfo.sizeRows) && productInfo.sizeRows.length ? productInfo.sizeRows : globalInfo.sizeRows,
        codText: productInfo.codText || globalInfo.codText,
        exchangeText: productInfo.exchangeText || globalInfo.exchangeText
      };
      const delivery = getDeliverySettings();
      const craftText = document.getElementById("pdp-craft-text");
      if (craftText) craftText.textContent = productInfo.craftText || (pdpState.product ? pdpState.product.description : "");
      const craftPoints = document.getElementById("pdp-craft-points");
      if (craftPoints) {
        craftPoints.innerHTML = info.craftPoints.map((point) => `<li>${escapeHTML(point)}</li>`).join("");
      }

      const sizeBody = document.getElementById("pdp-sizeguide-body");
      if (sizeBody) {
        sizeBody.innerHTML = info.sizeRows.map((row) => `
          <tr>
            <td class="p-2.5 font-medium">${escapeHTML(row.fit)}</td>
            <td class="p-2.5">${escapeHTML(row.chest)}</td>
            <td class="p-2.5">${escapeHTML(row.length)}</td>
            <td class="p-2.5">${escapeHTML(row.shoulder)}</td>
          </tr>`).join("");
      }

      const codPolicy = document.getElementById("pdp-cod-policy-text");
      if (codPolicy) {
        const freeLine = delivery.mode === "free"
          ? "Free delivery on all orders."
          : delivery.freeThreshold > 0
            ? `Free delivery on orders above ${formatPKR(delivery.freeThreshold)} (flat ${formatPKR(delivery.charge)} below ${formatPKR(delivery.freeThreshold)}).`
            : `Flat ${formatPKR(delivery.charge)} delivery on every order.`;
        codPolicy.innerHTML = `
          <p><strong class="text-charcoal">Nationwide Cash on Delivery:</strong> ${escapeHTML(info.codText)} ${freeLine}</p>
          <p><strong class="text-charcoal">7-Day Hassle-Free Exchange:</strong> ${escapeHTML(info.exchangeText)}</p>`;
      }
    }

    let pdpInfoInitialized = false;

    function initPDPInfoPanels() {
      renderProductInfoPanels();
      if (pdpInfoInitialized) return;
      pdpInfoInitialized = true;

      document.querySelectorAll(".pdp-info-tab").forEach((tabBtn) => {
        tabBtn.addEventListener("click", () => {
          const target = tabBtn.dataset.pdptab;
          document.querySelectorAll(".pdp-info-tab").forEach((b) => {
            b.classList.remove("border-terracotta", "text-charcoal");
            b.classList.add("border-transparent", "text-muted");
          });
          tabBtn.classList.remove("border-transparent", "text-muted");
          tabBtn.classList.add("border-terracotta", "text-charcoal");
          document.querySelectorAll(".pdp-tab-panel").forEach((panel) => {
            panel.classList.add("hidden", "is-hidden");
          });
          const panel = document.getElementById(`pdp-tab-${target}`);
          if (panel) panel.classList.remove("hidden", "is-hidden");
        });
      });
    }

    let pdpInitialized = false;

    function initPDPPage() {
      const product = findProduct(new URLSearchParams(window.location.search).get("id"));
      if (!product) {
        if (!storeHydrated) {
          onStoreUpdated(initPDPPage);
          return;
        }
        const titleEl = document.getElementById("pdp-title");
        if (titleEl) titleEl.textContent = "Product not found";
        const descEl = document.getElementById("pdp-short-desc");
        if (descEl) descEl.textContent = "Open a product from the store to see live details, sizing, and delivery policy.";
        ["pdp-add-to-bag-btn", "pdp-buy-cod-btn", "pdp-qty-minus", "pdp-qty-plus"].forEach((id) => {
          const btn = document.getElementById(id);
          if (btn) btn.disabled = true;
        });
        const copyBlock = document.getElementById("pdp-copy-url-block");
        if (copyBlock) copyBlock.classList.add("hidden");
        return;
      }
      if (pdpInitialized) return;
      pdpInitialized = true;

      ["pdp-add-to-bag-btn", "pdp-buy-cod-btn", "pdp-qty-minus", "pdp-qty-plus"].forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) {
          btn.disabled = false;
          btn.classList.remove("opacity-50", "cursor-not-allowed");
        }
      });

      Object.assign(pdpState, { product, selectedImageIdx: 0, selectedAgeIdx: 0, qty: 1 });
      trackProductView(product);
      updatePDPProductMeta(product);

      document.getElementById("pdp-breadcrumb-cat").textContent = product.category;
      document.getElementById("pdp-breadcrumb-name").textContent = product.name;
      document.getElementById("pdp-category-label").textContent = product.category;
      document.getElementById("pdp-title").textContent = product.name;
      document.getElementById("pdp-short-desc").textContent = product.description;
      document.getElementById("pdp-craft-text").textContent = product.description;

      const badgeEl = document.getElementById("pdp-badge");
      if (product.inStock === false) {
        badgeEl.textContent = "OUT";
        badgeEl.classList.remove("hidden");
        badgeEl.classList.remove("bg-terracotta");
        badgeEl.classList.add("bg-red-700");
      } else if (product.badge) {
        badgeEl.textContent = product.badge;
        badgeEl.classList.remove("hidden");
        badgeEl.classList.remove("bg-red-700");
        badgeEl.classList.add("bg-terracotta");
      } else {
        badgeEl.classList.add("hidden");
      }

      setupPDPCopyUrl(product);
      renderPDPGallery();
      renderPDPVariantsAndPricing();
      renderPDPReviews();
      renderProductInfoPanels();
      renderPDPReviewAccess();
      setPDPReviewStars(5);
      renderPDPReviewPreview();

      document.querySelectorAll(".pdp-star-btn").forEach((btn) => {
        btn.addEventListener("click", () => setPDPReviewStars(Number(btn.dataset.val)));
      });
      document.getElementById("pdp-review-images").addEventListener("change", handlePDPReviewImages);
      document.getElementById("pdp-review-form").addEventListener("submit", submitPDPReview);

      document.getElementById("pdp-qty-minus").addEventListener("click", () => {
        if (pdpState.qty > 1) { pdpState.qty -= 1; renderPDPVariantsAndPricing(); }
      });
      document.getElementById("pdp-qty-plus").addEventListener("click", () => {
        pdpState.qty += 1; renderPDPVariantsAndPricing();
      });
      const addBtn = document.getElementById("pdp-add-to-bag-btn");
      const buyBtn = document.getElementById("pdp-buy-cod-btn");
      if (product.inStock === false) {
        [addBtn, buyBtn].forEach((btn) => {
          btn.disabled = true;
          btn.classList.add("opacity-50", "cursor-not-allowed");
        });
      }
      addBtn.addEventListener("click", () => addItemToCart(currentPDPSelection()));
      buyBtn.addEventListener("click", () => {
        if (product.inStock === false) return;
        addItemToCart(currentPDPSelection());
        window.location.href = "checkout.html";
      });

    }

    document.addEventListener("DOMContentLoaded", () => {
      initPDPInfoPanels();
      if (!storeHydrated) onStoreUpdated(initPDPInfoPanels);
    });

    document.addEventListener("DOMContentLoaded", async () => {
      await storeReady;
      initPDPPage();
    });
