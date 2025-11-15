import React, { useState } from 'react';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { useNavigate } from 'react-router-dom';

export default function SellerDashboard() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [product, setProduct] = useState({ name: '', price: '', description: '', image: '', categoryId: '', subcategoryId: '' });
  const [products, setProducts] = useState([]);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const navigate = useNavigate();

  const fetchCategories = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/categories/all');
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      setCategories([]);
    }
    // Initially, no subcategories loaded until category is selected
    setSubcategories([]);
  };

  React.useEffect(() => {
    const seller = localStorage.getItem('sellerUser');
    if (!seller) navigate('/seller-login');
    fetchProducts();
    fetchCategories();
  }, [navigate]);

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/products');
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      setMessage('Failed to fetch products');
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await fetch('http://localhost:5000/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
      setMessage('Product added!');
      setProduct({ name: '', price: '', description: '' });
      setShowAddForm(false);
      fetchProducts();
    } catch (err) {
      setMessage('Failed to add product');
    }
  };

  const handleEditProduct = (prod) => {
    setEditId(prod._id);
    setProduct({
      name: prod.name,
      price: prod.price,
      description: prod.description,
      image: prod.image || '',
      categoryId: prod.category?._id || '',
      subcategoryId: prod.subcategory?._id || ''
    });
    setShowAddForm(true);
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://localhost:5000/api/products/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
      setMessage('Product updated!');
      setProduct({ name: '', price: '', description: '' });
      setEditId(null);
      setShowAddForm(false);
      fetchProducts();
    } catch (err) {
      setMessage('Failed to update product');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await fetch(`http://localhost:5000/api/products/${id}`, { method: 'DELETE' });
      setMessage('Product deleted!');
      fetchProducts();
    } catch (err) {
      setMessage('Failed to delete product');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1a0000 0%, #330000 100%)', color: '#fff', padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <Button label="Logout" icon="pi pi-sign-out" onClick={() => {
          localStorage.removeItem('sellerUser');
          localStorage.removeItem('isSellerLoggedIn');
          localStorage.removeItem('sellerToken');
          navigate('/seller-login');
        }} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', padding: '0.7rem 2rem', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }} />
      </div>
      {/* Hide chatbot if prop is set */}
      {typeof hideChatIcon !== 'undefined' && hideChatIcon && null}
      <h1 style={{ color: '#dc2626', fontSize: '2.2rem', textAlign: 'center', fontWeight: 'bold', marginBottom: '2rem' }}>Seller Dashboard</h1>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <button onClick={() => { setShowAddForm(v => !v); setEditId(null); setProduct({ name: '', price: '', description: '' }); }} style={{ background: '#fff', color: '#dc2626', border: '2px solid #dc2626', borderRadius: '8px', padding: '1rem 2rem', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer' }}>
          {showAddForm ? (editId ? 'Cancel Edit' : 'Hide Add Product') : 'Add Product'}
        </button>
      </div>
      {/* Product List */}
      <div style={{ maxWidth: 900, margin: '0 auto', marginBottom: '2rem', background: '#220000', borderRadius: '12px', boxShadow: '0 2px 8px #dc2626', padding: '2rem' }}>
        <h2 style={{ color: '#fff', fontSize: '1.3rem', marginBottom: '1rem', textAlign: 'center' }}>All Products</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
          <thead>
            <tr style={{ background: '#330000', color: '#dc2626' }}>
              <th>Name</th>
              <th>Price</th>
              <th>Description</th>
              <th>Image</th>
              <th>Category</th>
              <th>Subcategory</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(prod => (
              <tr key={prod._id} style={{ borderBottom: '1px solid #dc2626' }}>
                <td>{prod.name}</td>
                <td>₹{prod.price}</td>
                <td>{prod.description}</td>
                <td>{prod.image ? <img src={prod.image} alt="img" style={{ width: 60, borderRadius: 8 }} /> : 'No image'}</td>
                <td>{prod.category?.name || ''}</td>
                <td>{prod.subcategory?.name || ''}</td>
                <td>
                  <button onClick={() => handleEditProduct(prod)} style={{ marginRight: 8, background: '#fff', color: '#dc2626', border: '1px solid #dc2626', borderRadius: 6, padding: '0.4rem 1rem', fontWeight: 'bold', cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleDeleteProduct(prod._id)} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '0.4rem 1rem', fontWeight: 'bold', cursor: 'pointer' }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Add/Edit Product Form */}
      {showAddForm && (
        <form onSubmit={editId ? handleUpdateProduct : handleAddProduct} style={{ maxWidth: 400, margin: '0 auto', background: '#330000', padding: '2rem', borderRadius: '12px', boxShadow: '0 2px 8px #dc2626' }}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#fff', fontWeight: 'bold' }}>Product Name</label>
            <InputText value={product.name} onChange={e => setProduct(p => ({ ...p, name: e.target.value }))} required style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#fff', fontWeight: 'bold' }}>Price</label>
            <InputText type="number" value={product.price} onChange={e => setProduct(p => ({ ...p, price: e.target.value }))} required style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#fff', fontWeight: 'bold' }}>Description</label>
            <InputText value={product.description} onChange={e => setProduct(p => ({ ...p, description: e.target.value }))} required style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#fff', fontWeight: 'bold' }}>Image URL</label>
            <InputText value={product.image} onChange={e => setProduct(p => ({ ...p, image: e.target.value }))} style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#fff', fontWeight: 'bold' }}>Category</label>
            <Dropdown value={product.categoryId} options={categories.map(c => ({ label: c.name, value: c._id }))}
              onChange={async e => {
                setProduct(p => ({ ...p, categoryId: e.value, subcategoryId: '' }));
                // Fetch subcategories for selected category
                try {
                  const res = await fetch(`http://localhost:5000/api/subcategories?categoryId=${e.value}`);
                  const data = await res.json();
                  setSubcategories(data);
                } catch {
                  setSubcategories([]);
                }
              }}
              placeholder="Select Category" style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#fff', fontWeight: 'bold' }}>Subcategory</label>
            <Dropdown value={product.subcategoryId} options={subcategories.map(s => ({ label: s.name, value: s._id }))} onChange={e => setProduct(p => ({ ...p, subcategoryId: e.value }))} placeholder="Select Subcategory" style={{ width: '100%' }} disabled={!product.categoryId} />
          </div>
          <Button type="submit" label={editId ? 'Update Product' : 'Add Product'} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', padding: '0.9rem 2rem', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer' }} />
        </form>
      )}
      {message && <div style={{ color: '#00e676', textAlign: 'center', marginTop: '2rem', fontWeight: 'bold' }}>{message}</div>}
    </div>
  );
}
