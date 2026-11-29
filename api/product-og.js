import { ImageResponse } from "@vercel/og";
import { formatPrice, getAvailabilityText, getProductById } from "./_data.js";

export const config = { runtime: "edge" };

function node(type, props = {}, ...children) {
  return { type, props: { ...props, children } };
}

export default async function handler(request) {
  const url = new URL(request.url);
  const product = await getProductById(url.searchParams.get("id") || "");
  const id = product ? String(product.id) : url.searchParams.get("id") || "";
  const name = product ? String(product.name || "Lefties Product") : "Lefties Product";
  const category = product ? String(product.category || "Lefties Collections") : "Lefties Collections";
  const price = product ? formatPrice(product.basePrice) : "";
  const comparePrice = product && Number(product.comparePrice) > Number(product.basePrice)
    ? formatPrice(product.comparePrice)
    : "";
  const availability = getAvailabilityText(product);
  const shareLink = `${url.host}/product.html?id=${encodeURIComponent(id)}`;
  let imageUrl = product && Array.isArray(product.images) && product.images.length ? String(product.images[0]) : "";
  if (imageUrl && imageUrl.startsWith("/")) imageUrl = `${url.origin}${imageUrl}`;

  const imageNode = imageUrl
    ? node("img", {
        src: imageUrl,
        alt: name,
        style: { width: "1080px", height: "980px", objectFit: "cover" }
      })
    : node("div", {
        style: {
          width: "1080px",
          height: "980px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F2EFE9",
          color: "#141414",
          fontSize: "104px",
          fontWeight: 700,
          letterSpacing: "8px"
        }
      }, "LEFTIES");

  const card = node("div", {
    style: {
      width: "1080px",
      height: "1920px",
      display: "flex",
      flexDirection: "column",
      backgroundColor: "#FAF9F6",
      color: "#141414"
    }
  },
    node("div", {
      style: {
        width: "1080px",
        height: "120px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 64px",
        backgroundColor: "#141414",
        color: "#FAF9F6"
      }
    },
      node("div", { style: { fontSize: "34px", fontWeight: 700, letterSpacing: "5px" } }, "LEFTIES BRAND"),
      node("div", { style: { fontSize: "24px", color: "#E5DEC9" } }, "ARSLAN SHAHEEN")
    ),
    imageNode,
    node("div", {
      style: {
        width: "1080px",
        height: "820px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "44px 64px",
        backgroundColor: "#FAF9F6"
      }
    },
      node("div", {
        style: {
          display: "flex",
          flexDirection: "column"
        }
      },
        node("div", {
          style: {
            fontSize: "22px",
            fontWeight: 600,
            letterSpacing: "4px",
            color: "#C85A32",
            textTransform: "uppercase",
            marginBottom: "14px"
          }
        }, category),
        node("div", {
          style: {
            fontSize: "64px",
            lineHeight: "70px",
            fontWeight: 700,
            maxHeight: "210px",
            overflow: "hidden"
          }
        }, name),
        node("div", {
          style: {
            fontSize: "32px",
            fontWeight: 700,
            color: "#141414",
            marginTop: "18px",
            maxWidth: "952px",
            overflow: "hidden"
          }
        }, availability)
      ),
      node("div", {
        style: {
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between"
        }
      },
        node("div", {
          style: {
            display: "flex",
            flexDirection: "column"
          }
        },
          node("div", { style: { fontSize: "22px", color: "#5C5A55", marginBottom: "6px" } }, "PRICE"),
          node("div", { style: { fontSize: "76px", fontWeight: 700, color: "#C85A32" } }, price || "Rs. 0")
        ),
        comparePrice
          ? node("div", {
              style: {
                fontSize: "34px",
                color: "#5C5A55",
                textDecoration: "line-through",
                marginBottom: "10px"
              }
            }, comparePrice)
          : node("div", { style: { fontSize: "28px", color: "#5C5A55", marginBottom: "10px" } }, "COD AVAILABLE")
      ),
      node("div", {
        style: {
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          height: "92px",
          padding: "0 28px",
          borderRadius: "46px",
          backgroundColor: "#141414",
          color: "#FAF9F6"
        }
      },
        node("div", { style: { fontSize: "18px", color: "#E5DEC9", letterSpacing: "3px", marginBottom: "6px" } }, "VIEW PRODUCT"),
        node("div", { style: { fontSize: "26px", fontWeight: 600, maxWidth: "890px", overflow: "hidden" } }, shareLink)
      ),
      node("div", {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "2px solid #141414",
          paddingTop: "20px",
          fontSize: "24px",
          fontWeight: 600,
          letterSpacing: "2px"
        }
      },
        node("div", {}, "SHOP NOW • COD AVAILABLE"),
        node("div", { style: { color: "#C85A32" } }, "LEFTIES")
      )
    )
  );

  return new ImageResponse(card, {
    width: 1080,
    height: 1920
  });
}
