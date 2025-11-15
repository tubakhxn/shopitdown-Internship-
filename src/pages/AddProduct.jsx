import { useState } from "react";
import axios from "axios";

export default function AddProduct() {
  const [form, setForm] = useState({
    name: "",
    price: "",
    stock: "",
    description: "",
    category: "",
    subcategory: "",
    offerText: "",
    offerColor: "#ff9900",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const productRes = await axios.post("http://192.168.120.133:5000/api/products", {
        name: form.name,
        price: form.price,
        stock: form.stock,
        description: form.description,
        category: form.category,
        subcategory: form.subcategory,
      });

      if (form.offerText) {
        await axios.post("http://192.168.120.133:5000/api/offers", {
          productId: productRes.data._id,
          offerText: form.offerText,
          tagColor: form.offerColor,
        });
      }

      alert("Product (and offer if added) successfully created!");
    } catch (error) {
      console.error("Error creating product/offer:", error);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <h2 className="text-red-500 text-2xl mb-6 font-bold">Add Product with Offer</h2>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
        <input name="name" onChange={handleChange} placeholder="Product Name" className="p-2 bg-neutral-800 w-full rounded" />
        <input name="price" onChange={handleChange} placeholder="Price" className="p-2 bg-neutral-800 w-full rounded" />
        <input name="stock" onChange={handleChange} placeholder="Stock" className="p-2 bg-neutral-800 w-full rounded" />
        <input name="description" onChange={handleChange} placeholder="Description" className="p-2 bg-neutral-800 w-full rounded" />
        <input name="category" onChange={handleChange} placeholder="Category" className="p-2 bg-neutral-800 w-full rounded" />
        <input name="subcategory" onChange={handleChange} placeholder="Subcategory" className="p-2 bg-neutral-800 w-full rounded" />
        <input name="offerText" onChange={handleChange} placeholder="Offer (e.g. 60% OFF)" className="p-2 bg-neutral-800 w-full rounded" />
        <label className="block text-sm text-gray-400">Choose Offer Color:</label>
        <input type="color" name="offerColor" defaultValue="#ff9900" onChange={handleChange} className="w-16 h-8" />
        <button type="submit" className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded">
          Submit
        </button>
      </form>
    </div>
  );
}
