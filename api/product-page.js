import { formatPrice, getAvailabilityText, getProductById } from "./_data.js";

export const config = { runtime: "edge" };

function escapeHTML(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

export default async function handler(request) {
  const url = new URL(request.url);
  const rawId = url.searchParams.get("id") || "";
  const product = await getProductById(rawId);
  const id = product ? String(product.id) : rawId;
  const name = product ? String(product.name || "Lefties Product") : "Lefties Product";
  const category = product ? String(product.category || "Lefties Collections") : "Lefties Collections";
  const price = product ? formatPrice(product.basePrice) : "";
  const availability = getAvailabilityText(product);
  const canonical = `${url.origin}/product.html?id=${encodeURIComponent(id)}`;
  const ogImage = `${url.origin}/api/product-og?id=${encodeURIComponent(id)}`;
  const title = product ? `${name} — ${price} | Lefties Brand Arslan Shaheen` : "Product Details — Lefties Brand Arslan Shaheen";
  const description = product
    ? `${name} in ${category}. ${price}. ${availability}. Cash on delivery available across Pakistan.`
    : "Explore Lefties Brand Arslan Shaheen products, pricing, sizes, and cash on delivery.";
  const redirectTarget = product ? `/product-static.html?id=${encodeURIComponent(id)}` : "/all-products.html";
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHTML(title)}</title>
  <meta name="description" content="${escapeHTML(description)}" />
  <meta property="og:type" content="${product ? "product" : "website"}" />
  <meta property="og:site_name" content="Lefties Brand Arslan Shaheen" />
  <meta property="og:title" content="${escapeHTML(title)}" />
  <meta property="og:description" content="${escapeHTML(description)}" />
  <meta property="og:url" content="${escapeHTML(canonical)}" />
  <meta property="og:image" content="${escapeHTML(ogImage)}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1080" />
  <meta property="og:image:height" content="1920" />
  <meta property="og:image:alt" content="${escapeHTML(`${name} ${price} ${availability}`)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHTML(title)}" />
  <meta name="twitter:description" content="${escapeHTML(description)}" />
  <meta name="twitter:image" content="${escapeHTML(ogImage)}" />
  ${product ? `<meta property="product:price:amount" content="${escapeHTML(Number(product.basePrice) || 0)}" /><meta property="product:price:currency" content="PKR" />` : ""}
  <link rel="canonical" href="${escapeHTML(canonical)}" />
  <script>location.replace(${JSON.stringify(redirectTarget)});</script>
</head>
<body>
  <a href="${escapeHTML(redirectTarget)}">Open product</a>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=300"
    }
  });
}
