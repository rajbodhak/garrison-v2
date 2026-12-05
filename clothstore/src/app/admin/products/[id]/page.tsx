"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ProductForm, { type ProductData } from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ProductData | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    fetch(`/api/products/${id}`).then(async (r) => {
      if (!r.ok) return setMissing(true);
      const p = await r.json();
      setData({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        mrp: p.mrp,
        categoryId: p.categoryId,
        images: p.images,
        sizes: p.sizes,
        inStock: p.inStock,
      });
    });
  }, [id]);

  if (missing) return <p>Product not found.</p>;
  if (!data) return <p className="text-sm text-gray-500">Loading…</p>;

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Edit product</h1>
      <ProductForm initial={data} />
    </div>
  );
}