"use client";

import { AIContextProvider } from "ambient-context";
import { ProductCard } from "./components/ProductCard";
import { ChatButton } from "./components/ChatButton";

const PRODUCTS = [
  { id: "p1", name: "Mango Wood Side Table", price: 189, inStock: true },
  { id: "p2", name: "Linen Throw Pillow", price: 42, inStock: true },
  { id: "p3", name: "Ceramic Pour-Over Kettle", price: 78, inStock: false },
  { id: "p4", name: "Walnut Cutting Board", price: 64, inStock: true },
  { id: "p5", name: "Wool Area Rug 5x7", price: 320, inStock: true },
  { id: "p6", name: "Brass Desk Lamp", price: 145, inStock: true },
  { id: "p7", name: "Glass Decanter", price: 56, inStock: false },
  { id: "p8", name: "Marble Mortar & Pestle", price: 88, inStock: true },
  { id: "p9", name: "Cast Iron Skillet 12in", price: 95, inStock: true },
  { id: "p10", name: "Hand-Thrown Stoneware Bowl", price: 38, inStock: true },
];

export default function Page() {
  return (
    <AIContextProvider pageContext="Products index — category: home goods, sort: price asc">
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px 240px" }}>
        <h1 style={{ fontSize: 28, marginBottom: 8 }}>Home goods</h1>
        <p style={{ color: "#555", marginBottom: 32 }}>
          Scroll the page, then open the chat. The chat sees only the products
          currently in your viewport.
        </p>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 24 }}>
          {PRODUCTS.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </main>
      <ChatButton />
    </AIContextProvider>
  );
}
