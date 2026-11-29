const SUPABASE_URL = process.env.SUPABASE_URL || "https://plzjuxywmxojgarqacgd.supabase.co";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsemp1eHl3bXhvamdhcnFhY2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NjI2NzQsImV4cCI6MjExMTMzODY3NH0.a2IW1mDS0nkeUEuAjOt9cd8rPnHNEJBEsLNj9J_wTHM";

async function loadStoreState() {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/store_state?id=eq.1&select=data`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  });
  if (!response.ok) return null;
  const rows = await response.json();
  return Array.isArray(rows) && rows.length ? rows[0].data : null;
}

export async function getProductById(rawId) {
  const id = String(rawId || "").trim();
  if (!id) return null;
  const state = await loadStoreState();
  const products = Array.isArray(state && state.products) ? state.products : [];
  return products.find((product) => String(product.id) === id) || null;
}

export function formatPrice(value) {
  return `Rs. ${Math.round(Number(value) || 0).toLocaleString("en-PK")}`;
}

export function getAvailabilityText(product) {
  if (!product) return "SIZES AVAILABLE ON PRODUCT PAGE";
  const category = String(product.category || "");
  const variants = Array.isArray(product.ageVariants)
    ? product.ageVariants.map((variant) => String(variant.label || "").trim()).filter(Boolean)
    : [];
  if (/kid|child|baby/i.test(category)) {
    const ages = variants
      .map((label) => Number.parseInt(label, 10))
      .filter((age) => Number.isFinite(age))
      .sort((a, b) => a - b);
    if (ages.length > 1) return `AGES ${ages[0]}–${ages[ages.length - 1]} AVAILABLE`;
  }
  if (variants.length) {
    const labels = variants.slice(0, 4).map((label) => label.toUpperCase()).join(" • ");
    return `SIZES ${labels}${variants.length > 4 ? " + MORE" : ""}`;
  }
  const fits = Array.isArray(product.productInfo && product.productInfo.sizeRows)
    ? product.productInfo.sizeRows.map((row) => String(row.fit || "").trim()).filter(Boolean)
    : [];
  if (fits.length) {
    const labels = fits.slice(0, 3).map((label) => label.toUpperCase()).join(" • ");
    return `FITS ${labels}`;
  }
  return "SIZES AVAILABLE ON PRODUCT PAGE";
}
