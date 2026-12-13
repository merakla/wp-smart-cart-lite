(() => {
  const cfg = window.MeraklaCartConfig || {};
  const root = document.getElementById("merakla-cart-drawer-root");
  if (!root || !cfg.storeApiBase) return;

  let isOpen = false;
  let cartState = null;

  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  async function api(path, options = {}) {
    const res = await fetch(`${cfg.storeApiBase}${path}`, {
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Nonce: cfg.nonce || "",
      },
      ...options,
    });
    if (!res.ok) throw new Error("Cart request failed");
    return res.json();
  }

  function formatMoney(minorUnits, decimals = 2) {
    const val = (Number(minorUnits || 0) / Math.pow(10, decimals)).toFixed(decimals);
    return `${esc(cfg.currency || "$")}${val}`;
  }

  function render() {
    if (!isOpen) {
      root.innerHTML = "";
      return;
    }

    const items = cartState?.items || [];
    const totals = cartState?.totals || {};
    const decimals = Number(totals.currency_minor_unit ?? 2);

    root.innerHTML = `
      <div class="mrk-backdrop" data-mrk-close="1">
        <aside class="mrk-drawer" role="dialog" aria-modal="true" aria-label="Shopping Cart">
          <header class="mrk-header">
            <strong>Your Cart (${items.reduce((s, i) => s + i.quantity, 0)})</strong>
            <button type="button" class="mrk-close" data-mrk-close="1" aria-label="Close cart">&times;</button>
          </header>
          <div class="mrk-body">
            ${
              items.length === 0
                ? '<p class="mrk-empty">Your cart is currently empty.</p>'
                : items
                    .map(
                      (item) => `
                <div class="mrk-item">
                  <div class="mrk-item-info">
                    <div class="mrk-item-title">${esc(item.name)}</div>
                    <div class="mrk-item-price">${formatMoney(item.prices?.price, decimals)}</div>
                  </div>
                  <div class="mrk-qty">
                    <button type="button" data-mrk-qty="${esc(item.key)}" data-delta="-1" aria-label="Decrease">-</button>
                    <span>${item.quantity}</span>
                    <button type="button" data-mrk-qty="${esc(item.key)}" data-delta="1" aria-label="Increase">+</button>
                  </div>
                </div>`
                    )
                    .join("")
            }
          </div>
          <footer class="mrk-footer">
            <div class="mrk-total">
              <span>Subtotal</span>
              <strong>${formatMoney(totals.total_items, decimals)}</strong>
            </div>
            <a class="mrk-checkout" href="${esc(cfg.checkoutUrl || "/checkout")}">Proceed to Checkout</a>
          </footer>
        </aside>
      </div>
    `;
  }

  async function refreshAndOpen() {
    cartState = await api("/cart");
    isOpen = true;
    render();
  }

  root.addEventListener("click", async (e) => {
    const closeBtn = e.target.closest("[data-mrk-close]");
    if (closeBtn) {
      isOpen = false;
      render();
      return;
    }

    const qtyBtn = e.target.closest("[data-mrk-qty]");
    if (qtyBtn && cartState) {
      const key = qtyBtn.getAttribute("data-mrk-qty");
      const delta = Number(qtyBtn.getAttribute("data-delta") || 0);
      const item = (cartState.items || []).find((i) => i.key === key);
      if (!item) return;
      const nextQty = Math.max(0, item.quantity + delta);
      cartState = await api(
        nextQty === 0 ? "/cart/remove-item" : "/cart/update-item",
        {
          method: "POST",
          body: JSON.stringify(nextQty === 0 ? { key } : { key, quantity: nextQty }),
        }
      );
      render();
    }
  });

  // Intercept standard WooCommerce archive add-to-cart buttons cleanly without jQuery.
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("a.ajax_add_to_cart, button.ajax_add_to_cart");
    if (!btn) return;
    const productId = Number(btn.getAttribute("data-product_id"));
    if (!productId) return;
    e.preventDefault();
    cartState = await api("/cart/add-item", {
      method: "POST",
      body: JSON.stringify({ id: productId, quantity: 1 }),
    });
    isOpen = true;
    render();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen) {
      isOpen = false;
      render();
    }
  });

  window.MeraklaSmartCart = { open: refreshAndOpen };
})();
