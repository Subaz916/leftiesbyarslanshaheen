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
      return window.location.href.split("?")[0].split("#")[0] + "?id=" + encodeURIComponent(product.id);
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

    const pdpSharePreviewState = { url: "", filename: "", text: "" };

    function getPDPShareImageSource(product) {
      return product.images[pdpState.selectedImageIdx] || product.images[0] || "";
    }

    function getPDPSizeAgeLabels(product) {
      return (product.ageVariants || []).map((variant) => String(variant.label || "").trim()).filter(Boolean);
    }

    function buildPDPWhatsAppText(product) {
      const labels = getPDPSizeAgeLabels(product);
      const comparePrice = Number(product.comparePrice) || 0;
      const details = String(product.description || "").trim();
      const shortDetails = details.length > 160 ? details.slice(0, 157) + "..." : details;
      const lines = [
        "*LEFTIES BRAND*",
        "*ARSLAN SHAHEEN*",
        "",
        "*PRODUCT*",
        String(product.name || ""),
        ""
      ];
      if (shortDetails) lines.push("*DETAILS*", shortDetails, "");
      lines.push(`*PRICE* ${formatPKR(product.basePrice)}`);
      if (comparePrice > Number(product.basePrice)) lines.push(`Old price: ${formatPKR(comparePrice)}`);
      lines.push("", `*CATEGORY* ${product.category}`, `*SKU* ${product.sku}`, "", "*AVAILABLE SIZES OR AGES*");
      lines.push(labels.length ? labels.join("  |  ") : "Ready stock");
      lines.push("", "*PAYMENT*", "Cash on Delivery available", "", "*ORDER HERE*", getPDPProductUrl(product));
      return lines.join("\n");
    }

    function loadPDPShareImage(src) {
      return new Promise((resolve) => {
        if (!src) { resolve(null); return; }
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    }

    function drawPDPRoundedRect(ctx, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + width, y, x + width, y + height, r);
      ctx.arcTo(x + width, y + height, x, y + height, r);
      ctx.arcTo(x, y + height, x, y, r);
      ctx.arcTo(x, y, x + width, y, r);
      ctx.closePath();
    }

    function drawPDPWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
      const words = String(text || "").trim().split(/\s+/).filter(Boolean);
      const lines = [];
      let current = "";
      words.forEach((word) => {
        const test = current ? current + " " + word : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      });
      if (current) lines.push(current);
      const visible = lines.slice(0, maxLines);
      if (lines.length > maxLines && visible.length) {
        let last = visible[visible.length - 1];
        while (last.length && ctx.measureText(last + "...").width > maxWidth) last = last.slice(0, -1);
        visible[visible.length - 1] = last + "...";
      }
      visible.forEach((line, idx) => ctx.fillText(line, x, y + idx * lineHeight));
      return y + visible.length * lineHeight;
    }

    function drawPDPLabels(ctx, labels, x, y, maxWidth) {
      ctx.font = "600 24px Inter, Arial, sans-serif";
      ctx.textBaseline = "alphabetic";
      let cursorX = x;
      let cursorY = y;
      const gap = 12;
      const height = 44;
      labels.forEach((label) => {
        const width = Math.min(maxWidth, Math.ceil(ctx.measureText(label).width) + 34);
        if (cursorX + width > x + maxWidth) {
          cursorX = x;
          cursorY += height + gap;
        }
        drawPDPRoundedRect(ctx, cursorX, cursorY, width, height, 22);
        ctx.fillStyle = "#F2EFE9";
        ctx.fill();
        ctx.fillStyle = "#141414";
        ctx.fillText(label, cursorX + 17, cursorY + 29);
        cursorX += width + gap;
      });
      return cursorY + height;
    }

    function drawPDPTrackedText(ctx, text, x, y, spacing) {
      let cursorX = x;
      String(text || "").split("").forEach((char) => {
        ctx.fillText(char, cursorX, y);
        cursorX += ctx.measureText(char).width + spacing;
      });
      return cursorX;
    }

    function drawPDPSoftCard(ctx, x, y, width, height, radius) {
      ctx.save();
      ctx.shadowColor = "rgba(20, 20, 20, 0.16)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 14;
      drawPDPRoundedRect(ctx, x, y, width, height, radius);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
    }

    function drawPDPPill(ctx, text, x, y, background, color) {
      const label = String(text || "").toUpperCase();
      ctx.font = "700 20px Inter, Arial, sans-serif";
      const width = Math.ceil(ctx.measureText(label).width) + 34;
      const height = 42;
      drawPDPRoundedRect(ctx, x, y, width, height, height / 2);
      ctx.fillStyle = background;
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(label, x + 17, y + 28);
      return x + width;
    }

    async function createPDPShareBlob(product) {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Image generation failed.");

      const background = ctx.createLinearGradient(0, 0, 0, canvas.height);
      background.addColorStop(0, "#FAF9F6");
      background.addColorStop(0.58, "#F5F0E8");
      background.addColorStop(1, "#EDE4D8");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#E3CDB8";
      ctx.beginPath();
      ctx.arc(980, 420, 250, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#D8C4AF";
      ctx.beginPath();
      ctx.arc(90, 1520, 220, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#141414";
      ctx.fillRect(0, 0, canvas.width, 250);
      ctx.fillStyle = "#C85A32";
      ctx.fillRect(70, 176, 86, 6);
      ctx.fillStyle = "#FAF9F6";
      ctx.font = "700 52px Georgia, serif";
      drawPDPTrackedText(ctx, "LEFTIES BRAND", 70, 104, 5);
      ctx.fillStyle = "#C85A32";
      ctx.font = "700 22px Inter, Arial, sans-serif";
      drawPDPTrackedText(ctx, "ARSLAN SHAHEEN", 72, 155, 3);
      drawPDPPill(ctx, product.inStock === false ? "Out of stock" : "COD available", 800, 74, "#C85A32", "#FFFFFF");

      drawPDPSoftCard(ctx, 64, 292, 952, 810, 46);
      const image = await loadPDPShareImage(getPDPShareImageSource(product));
      const boxX = 84;
      const boxY = 312;
      const boxW = 912;
      const boxH = 770;
      drawPDPRoundedRect(ctx, boxX, boxY, boxW, boxH, 36);
      ctx.fillStyle = "#F2EFE9";
      ctx.fill();
      if (image) {
        ctx.save();
        drawPDPRoundedRect(ctx, boxX, boxY, boxW, boxH, 36);
        ctx.clip();
        const imageRatio = image.width / image.height;
        const boxRatio = boxW / boxH;
        let sx = 0;
        let sy = 0;
        let sw = image.width;
        let sh = image.height;
        if (imageRatio > boxRatio) {
          sh = image.height;
          sw = sh * boxRatio;
          sx = (image.width - sw) / 2;
        } else {
          sw = image.width;
          sh = sw / boxRatio;
          sy = (image.height - sh) / 2;
        }
        ctx.drawImage(image, sx, sy, sw, sh, boxX, boxY, boxW, boxH);
        const shade = ctx.createLinearGradient(0, boxY + boxH - 230, 0, boxY + boxH);
        shade.addColorStop(0, "rgba(20, 20, 20, 0)");
        shade.addColorStop(1, "rgba(20, 20, 20, 0.58)");
        ctx.fillStyle = shade;
        ctx.fillRect(boxX, boxY + boxH - 230, boxW, 230);
        ctx.restore();
      } else {
        ctx.fillStyle = "#5C5A55";
        ctx.font = "600 30px Inter, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Product image unavailable", boxX + boxW / 2, boxY + boxH / 2);
        ctx.textAlign = "left";
      }
      ctx.font = "700 20px Inter, Arial, sans-serif";
      const skuLabel = String(product.sku || `LB-${product.id}`);
      const skuWidth = Math.ceil(ctx.measureText(skuLabel.toUpperCase()).width) + 34;
      drawPDPPill(ctx, product.category || "Collection", boxX + 24, boxY + 24, "rgba(250, 249, 246, 0.94)", "#141414");
      drawPDPPill(ctx, skuLabel, boxX + boxW - skuWidth - 24, boxY + 24, "rgba(20, 20, 20, 0.78)", "#FFFFFF");
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 22px Inter, Arial, sans-serif";
      drawPDPTrackedText(ctx, "SELECTED PIECE", boxX + 28, boxY + boxH - 30, 2);

      drawPDPSoftCard(ctx, 64, 1128, 952, 414, 42);
      drawPDPPill(ctx, "Lefties Originals", 94, 1158, "#F2EFE9", "#141414");
      ctx.fillStyle = "#141414";
      ctx.font = "700 46px Georgia, serif";
      let y = drawPDPWrappedText(ctx, String(product.name || "").toUpperCase(), 94, 1246, 820, 54, 2);
      const details = String(product.description || "").trim();
      const shortDetails = details.length > 150 ? details.slice(0, 147) + "..." : details;
      if (shortDetails) {
        ctx.fillStyle = "#5C5A55";
        ctx.font = "500 24px Inter, Arial, sans-serif";
        y = drawPDPWrappedText(ctx, shortDetails, 94, Math.min(y + 28, 1390), 820, 30, 2);
      }
      ctx.fillStyle = "#C85A32";
      ctx.font = "700 20px Inter, Arial, sans-serif";
      drawPDPTrackedText(ctx, "PRICE", 94, 1480, 2);
      ctx.fillStyle = "#141414";
      ctx.font = "700 50px Inter, Arial, sans-serif";
      ctx.fillText(formatPKR(product.basePrice), 94, 1525);
      const comparePrice = Number(product.comparePrice) || 0;
      if (comparePrice > Number(product.basePrice)) {
        ctx.fillStyle = "#5C5A55";
        ctx.font = "500 26px Inter, Arial, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`Was ${formatPKR(comparePrice)}`, 986, 1522);
        ctx.textAlign = "left";
      }

      ctx.save();
      ctx.shadowColor = "rgba(20, 20, 20, 0.22)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      drawPDPRoundedRect(ctx, 64, 1562, 952, 258, 42);
      ctx.fillStyle = "#141414";
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#FAF9F6";
      ctx.font = "700 22px Inter, Arial, sans-serif";
      drawPDPTrackedText(ctx, "AVAILABLE SIZES OR AGES", 94, 1614, 2);
      ctx.fillStyle = "#C85A32";
      ctx.fillRect(94, 1630, 86, 4);
      const labels = getPDPSizeAgeLabels(product);
      if (labels.length) {
        drawPDPLabels(ctx, labels, 94, 1660, 884);
      } else {
        ctx.fillStyle = "#FAF9F6";
        ctx.font = "600 28px Inter, Arial, sans-serif";
        ctx.fillText("Ready stock", 94, 1712);
      }

      ctx.fillStyle = "#C85A32";
      ctx.fillRect(0, 1830, canvas.width, 90);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 22px Inter, Arial, sans-serif";
      drawPDPTrackedText(ctx, "CASH ON DELIVERY AVAILABLE", 70, 1871, 2);
      ctx.font = "600 16px Inter, Arial, sans-serif";
      drawPDPWrappedText(ctx, getPDPProductUrl(product), 70, 1902, 940, 20, 1);

      return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Image generation failed.")), "image/png");
      });
    }

    function pdpBlobToFile(blob, filename) {
      if (typeof File !== "function") return null;
      return new File([blob], filename, { type: blob.type || "image/png" });
    }

    function downloadPDPBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    function closePDPSharePreview() {
      const modal = document.getElementById("pdp-share-modal");
      if (!modal) return;
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      if (pdpSharePreviewState.url) URL.revokeObjectURL(pdpSharePreviewState.url);
      pdpSharePreviewState.url = "";
    }

    function openPDPSharePreview(product, blob, text, filename) {
      const modal = document.getElementById("pdp-share-modal");
      const preview = document.getElementById("pdp-share-preview-img");
      const textArea = document.getElementById("pdp-share-text");
      const downloadBtn = document.getElementById("pdp-share-download-btn");
      const nativeBtn = document.getElementById("pdp-share-native-btn");
      const whatsappLink = document.getElementById("pdp-share-whatsapp-link");
      const copyBtn = document.getElementById("pdp-share-copy-text-btn");
      const closeBtn = document.getElementById("pdp-share-close-btn");
      if (!modal || !preview || !textArea || !downloadBtn || !nativeBtn || !whatsappLink || !copyBtn || !closeBtn) return;

      closePDPSharePreview();
      const previewUrl = URL.createObjectURL(blob);
      pdpSharePreviewState = { url: previewUrl, filename, text };
      preview.src = previewUrl;
      textArea.value = text;
      whatsappLink.href = "https://wa.me/?text=" + encodeURIComponent(text);

      const file = pdpBlobToFile(blob, filename);
      const canShareFile = Boolean(file && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file], text }));
      nativeBtn.classList.toggle("hidden", !canShareFile);
      nativeBtn.onclick = async () => {
        try {
          await navigator.share({ files: [file], title: product.name, text });
          closePDPSharePreview();
        } catch (error) {
          if (!error || error.name !== "AbortError") showToast("Sharing failed. Use Download Image and Open WhatsApp.");
        }
      };
      downloadBtn.onclick = () => downloadPDPBlob(blob, filename);
      copyBtn.onclick = async () => {
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
          } else {
            textArea.focus();
            textArea.select();
            if (!document.execCommand("copy")) throw new Error("Copy command failed");
          }
          showToast("WhatsApp text copied.");
        } catch (error) {
          textArea.focus();
          textArea.select();
          showToast("Copy failed. Select the text and copy it.");
        }
      };
      closeBtn.onclick = closePDPSharePreview;
      modal.onclick = (event) => { if (event.target === modal) closePDPSharePreview(); };
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }

    function setupPDPWhatsAppShare(product) {
      const button = document.getElementById("pdp-whatsapp-btn");
      if (!button) return;
      button.addEventListener("click", async () => {
        const original = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i>Preparing';
        const text = buildPDPWhatsAppText(product);
        try {
          const blob = await createPDPShareBlob(product);
          const filename = `lefties-product-${product.id}.png`;
          const file = pdpBlobToFile(blob, filename);
          if (file && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file], text })) {
            try {
              await navigator.share({ files: [file], title: product.name, text });
              showToast("Product image and text ready for WhatsApp.");
            } catch (error) {
              if (!error || error.name !== "AbortError") throw error;
            }
          } else {
            downloadPDPBlob(blob, filename);
            openPDPSharePreview(product, blob, text, filename);
            showToast("Image downloaded. Open WhatsApp and attach it.");
          }
        } catch (error) {
          window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
          showToast("WhatsApp opened with product text.");
        } finally {
          button.disabled = false;
          button.innerHTML = original;
        }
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
      setupPDPWhatsAppShare(product);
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
