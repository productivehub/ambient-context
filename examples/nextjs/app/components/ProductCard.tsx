"use client";

import { useRegisterAIContext } from "ambient-context";

export interface Product {
  id: string;
  name: string;
  price: number;
  inStock: boolean;
}

export function ProductCard({ product }: { product: Product }) {
  const ref = useRegisterAIContext(
    product.id,
    `${product.name} — $${product.price} — ${product.inStock ? "in stock" : "sold out"}`,
  );

  return (
    <article
      ref={ref}
      style={{
        background: "#fff",
        border: "1px solid #e5e5e5",
        borderRadius: 12,
        padding: 24,
        minHeight: 220,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div>
        <h2 style={{ margin: 0, fontSize: 18 }}>{product.name}</h2>
        <p style={{ color: "#666", marginTop: 8 }}>
          {product.inStock ? "In stock" : "Sold out"}
        </p>
      </div>
      <div style={{ fontSize: 20, fontWeight: 600 }}>${product.price}</div>
    </article>
  );
}
