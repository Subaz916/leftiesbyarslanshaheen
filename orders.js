    function openInvoice(idx) {
      const order = placedOrders[idx];
      if (!order) return;
      renderReceipt(order);
      document.getElementById("order-invoice-view").classList.remove("hidden");
      document.getElementById("order-invoice-view").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function renderOrdersList() {
      const listEl = document.getElementById("my-orders-list");
      if (!listEl) return;

      if (placedOrders.length === 0) {
        listEl.innerHTML = `
          <div class="text-center py-16 bg-sand/50 rounded-3xl border border-charcoal/10 space-y-3">
            <p class="font-serif text-2xl font-semibold text-charcoal">No COD Orders Yet</p>
            <p class="text-xs sm:text-sm text-muted max-w-sm mx-auto">Once you place a Cash on Delivery order, your official invoice and tracking reference will appear here.</p>
            <a href="index.html" class="inline-block mt-2 px-6 py-3 rounded-full bg-charcoal text-ivory text-xs font-semibold">Start Shopping</a>
          </div>`;
        return;
      }

      listEl.innerHTML = placedOrders.map((ord, idx) => `
        <div class="p-4 sm:p-5 rounded-2xl bg-sand/70 border border-charcoal/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-sm font-bold text-terracotta">${ord.orderId}</span>
              <span class="px-2.5 py-0.5 rounded-full ${isCompletedOrder(ord) ? "bg-terracotta/10 text-terracotta" : "bg-emerald-900/10 text-emerald-900"} text-[10px] font-bold uppercase">${escapeHTML(ord.status || "Pending Verification")}</span>
            </div>
            <p class="text-xs text-muted">${ord.orderDate} &bull; Delivering to <strong class="text-charcoal">${escapeHTML(ord.customer.city)}</strong></p>
            <p class="text-xs font-semibold text-charcoal">${ord.items.length} ${ord.items.length === 1 ? "item" : "items"} &bull; Payable: ${formatPKR(ord.grandTotal)}</p>
          </div>
          <div class="flex flex-wrap gap-2 shrink-0">
            <button onclick="window.location.href='track-order.html?id=${ord.orderId}'" class="px-4 py-2.5 rounded-full bg-sand hover:bg-charcoal/10 text-charcoal text-xs font-semibold transition">Track</button>
            ${isCompletedOrder(ord) && ord.items[0] ? `<button onclick="window.location.href='product.html?id=${ord.items[0].id}'" class="px-4 py-2.5 rounded-full bg-terracotta hover:bg-terracottaDark text-white text-xs font-semibold transition">Write Review</button>` : ""}
            <button onclick="openInvoice(${idx})" class="px-4 py-2.5 rounded-full bg-charcoal hover:bg-terracotta text-ivory text-xs font-semibold transition">View Invoice</button>
          </div>
        </div>`).join("");
    }

    document.addEventListener("DOMContentLoaded", async () => {
      await storeReady;
      renderOrdersList();
      const requestedId = new URLSearchParams(window.location.search).get("id");
      if (requestedId) {
        const idx = placedOrders.findIndex((o) => o.orderId === requestedId);
        if (idx >= 0) openInvoice(idx);
      }
      if (!storeHydrated) onStoreUpdated(() => {
        renderOrdersList();
        if (requestedId) {
          const idx = placedOrders.findIndex((o) => o.orderId === requestedId);
          if (idx >= 0) openInvoice(idx);
        }
      });
    });
