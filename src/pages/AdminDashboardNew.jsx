  // Fix: Add missing editSubcategory function for subcategory edit button
  const editSubcategory = async (subcat) => {
    setSubcategory({ ...subcat });
    setIsEditing(true);
    // Always load categories from backend for edit
    try {
      const catRes = await axios.get(`${API_BASE}/categories/all`);
      setDialogCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } catch (err) {
      setDialogCategories([]);
    }
    setSubcategoryDialog(true);
  };
  // Fix: Add missing editCategory function for category edit button
  const editCategory = async (cat) => {
    setCategory({ ...cat });
    setIsEditing(true);
    setCategoryDialog(true);
  };
// Set all products to in stock
  const setAllProductsInStock = async (toastRef, setProductsFn, productsList) => {
    try {
      // Optimistically update UI
      if (typeof setProductsFn === 'function') {
        setProductsFn(prevProducts => prevProducts.map(p => ({ ...p, inStock: true })));
      }
      // Update backend for every product (even if already in stock, to ensure sync)
      await Promise.all((productsList || []).map(async (product) => {
        try {
          await updateProductStock(product._id, true, product.inStock);
        } catch (err) {
          // Ignore individual errors, will be handled by updateProductStock
        }
      }));
      if (typeof showSuccess === 'function') {
        showSuccess('All products set to In Stock!');
      } else if (toastRef && toastRef.current) {
        toastRef.current.show({ severity: 'success', summary: 'Success', detail: 'All products set to In Stock!' });
      }
    } catch (err) {
      let errorMsg = 'Failed to set all products in stock.';
      if (err && err.message) {
        errorMsg += ' ' + err.message;
      }
      if (typeof showError === 'function') {
        showError(errorMsg);
      } else if (toastRef && toastRef.current) {
        toastRef.current.show({ severity: 'error', summary: 'Error', detail: errorMsg });
      }
    }
  };
import React, { useState, useEffect, useRef } from 'react';
import useProductSocket from '../hooks/useProductSocket';
import { FaUpload } from 'react-icons/fa';
import { io } from 'socket.io-client';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { InputText } from 'primereact/inputtext';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { MultiSelect } from 'primereact/multiselect';
import { TabView, TabPanel } from 'primereact/tabview';
import { Toast } from 'primereact/toast';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import 'primereact/resources/themes/bootstrap4-dark-blue/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

function AdminDashboard() {
  // ...existing state declarations...
  const [setAllLoading, setSetAllLoading] = useState(false);
  // ...existing code...

  // Fix: Replace setAllLoading() with setSetAllLoading() in button click handler
  // Example handler (update your actual handler accordingly):
  const handleSetAllInStock = async () => {
    setSetAllLoading(true);
    try {
      await setAllProductsInStock(toast, setProducts, products);
    } finally {
      setSetAllLoading(false);
    }
  };
  // --- Custom hooks and logic moved inside component ---
  // --- Product filter states, force default to 'all' ---
  const [productSearch, setProductSearch] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productStockFilter, setProductStockFilter] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState(''); 
  const [productPriceMin, setProductPriceMin] = useState('');
  const [productPriceMax, setProductPriceMax] = useState('');

  // On mount, always reset filters and fetch products
  useEffect(() => {
    setProductSearch('');
    setProductStockFilter('');
    setProductStatusFilter('');
    setProductPriceMin('');
    setProductPriceMax('');
    fetchAllData();
  }, []);

  // Search/filter state for categories and offers
  const [categorySearch, setCategorySearch] = useState('');
  const [offerSearch, setOfferSearch] = useState('');


  // --- Data state declarations (must be before any reference to products, categories, offers) ---
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [offers, setOffers] = useState([]);

  // Analytics widget counts (dynamic)
  const totalProducts = products.length;
  const totalCategories = categories.length;
  const totalOffers = offers.length;

  // Filtered products for search and advanced filters (dynamic)
  // Show all products by default, only filter if a filter is set
  const filteredProducts = products.filter(p => {
    if (
      !productSearch &&
      productStockFilter === '' &&
      productStatusFilter === '' &&
      !productPriceMin &&
      !productPriceMax
    ) {
      return true; // No filters, show all
    }
    let match = true;
    if (productSearch && !p.name?.toLowerCase().includes(productSearch.toLowerCase())) match = false;
    if (productStockFilter !== '' && String(p.inStock) !== productStockFilter) match = false;
    if (productStatusFilter !== '' && String(p.isActive) !== productStatusFilter) match = false;
    if (productPriceMin && Number(p.price) < Number(productPriceMin)) match = false;
    if (productPriceMax && Number(p.price) > Number(productPriceMax)) match = false;
    return match;
  });

  // Filtered categories, subcategories, and offers for search (dynamic)
  const filteredCategories = categories.filter(c =>
    c.name?.toLowerCase().includes(categorySearch.toLowerCase())
  );
  const filteredSubcategories = subcategories.filter(s =>
    s.name?.toLowerCase().includes(categorySearch.toLowerCase())
  );
  const filteredOffers = offers.filter(o =>
    o.title?.toLowerCase().includes(offerSearch.toLowerCase())
  );

  // --- Subcategories tab: always render from backend data ---
  // Example JSX for subcategories tab:
  // <div>
  //   {filteredSubcategories.length === 0 ? (
  //     <div>No subcategories found. Please add one.</div>
  //   ) : (
  //     <table>
  //       <thead>
  //         <tr><th>Name</th><th>Category</th></tr>
  //       </thead>
  //       <tbody>
  //         {filteredSubcategories.map(subcat => (
  //           <tr key={subcat._id}>
  //             <td>{subcat.name}</td>
  //             <td>{subcat.category?.name || 'Unknown'}</td>
  //           </tr>
  //         ))}
  //       </tbody>
  //     </table>
  //   )}
  // </div>

  // --- Role-based access: mock roles for demo ---
  const ROLES = ['admin', 'manager', 'viewer'];
  const ROLE_PERMISSIONS = {
    admin: { canEdit: true, canDelete: true, canAdd: true },
    manager: { canEdit: true, canDelete: false, canAdd: true },
    viewer: { canEdit: false, canDelete: false, canAdd: false }
  };

  // --- Role-based access state ---
  const [adminUser, setAdminUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('adminUser')) || { username: 'admin', role: 'admin' };
    } catch {
      return { username: 'admin', role: 'admin' };
    }
  });
  const [role, setRole] = useState(adminUser.role || 'admin');
  const permissions = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.admin;

  // --- Activity log state ---
  const [activityLog, setActivityLog] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('adminActivityLog')) || [];
    } catch {
      return [];
    }
  });

  // --- Theme toggle state ---
  const [darkTheme, setDarkTheme] = useState(() => {
    return localStorage.getItem('adminTheme') === 'dark';
  });

  // --- Confirmation/Undo state ---
  const [undoAction, setUndoAction] = useState(null);
  const [undoVisible, setUndoVisible] = useState(false);

  // --- Inline editing state ---
  const [editingProductId, setEditingProductId] = useState(null);
  const [inlineEditProduct, setInlineEditProduct] = useState({});

  // --- Activity log helper ---
  const logActivity = (action, details) => {
    const entry = {
      time: new Date().toLocaleString(),
      user: adminUser.username,
      role,
      action,
      details
    };
    setActivityLog(prev => {
      const updated = [entry, ...prev].slice(0, 50);
      localStorage.setItem('adminActivityLog', JSON.stringify(updated));
      return updated;
    });
  };

  // --- Confirmation/Undo helpers ---
  const showUndo = (action, revertFn) => {
    setUndoAction(() => revertFn);
    setUndoVisible(true);
    setTimeout(() => setUndoVisible(false), 5000);
  };
  const handleUndo = () => {
    if (undoAction) undoAction();
    setUndoAction(null);
    setUndoVisible(false);
  };

  // Bulk actions
  const handleBulkDelete = async () => {
    if (selectedProducts.length === 0) return showError('No products selected.');
    if (!window.confirm(`Delete ${selectedProducts.length} selected products?`)) return;
    const toDelete = [...selectedProducts];
    try {
      await Promise.all(toDelete.map(p => axios.delete(`${API_BASE}/products/${p._id || p}`)));
      showSuccess('Products deleted!');
      logActivity('Bulk Delete', `${toDelete.length} products`);
      showUndo('Bulk Delete', async () => {
        showSuccess('Undo not implemented for delete.');
      });
      setSelectedProducts([]);
      fetchAllData();
    } catch (err) {
      showError('Bulk delete failed.');
    }
  };

  const handleBulkStatus = async (isActive) => {
    if (selectedProducts.length === 0) return showError('No products selected.');
    try {
      await Promise.all(selectedProducts.map(p => axios.patch(`${API_BASE}/products/${p._id || p}`, { isActive }))); 
      showSuccess(`Products ${isActive ? 'activated' : 'deactivated'}!`);
      logActivity('Bulk Status', `${selectedProducts.length} products set to ${isActive}`);
      showUndo('Bulk Status', async () => {
        showSuccess('Undo not implemented for status.');
      });
      setSelectedProducts([]);
      fetchAllData();
    } catch (err) {
      showError('Bulk status update failed.');
    }
  };

  // Fix: handleBulkAssignOffer map syntax
  const handleBulkAssignOffer = async (offerId) => {
    if (!offerId || selectedProducts.length === 0) return;
    try {
      await Promise.all(selectedProducts.map(p => axios.patch(`${API_BASE}/products/${p._id || p}/assign-offer`, { offerId })));
      showSuccess('Offer assigned to selected products!');
      fetchAllData();
    } catch (err) {
      showError('Failed to assign offer');
    }
  };

  // Handle image upload and preview
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setProduct(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };
  const navigate = useNavigate();
  const toast = useRef(null);


  const [categoryDialog, setCategoryDialog] = useState(false);
  const [subcategoryDialog, setSubcategoryDialog] = useState(false);
  const [productDialog, setProductDialog] = useState(false);
  const [offerDialog, setOfferDialog] = useState(false);
  const [category, setCategory] = useState({});
  const [subcategory, setSubcategory] = useState({});
  const [product, setProduct] = useState({});
  const [offer, setOffer] = useState({
    title: '',
    description: '',
    type: '',
    discountValue: 0,
    startDate: '',
    endDate: '',
    minOrderValue: 0,
    maxDiscount: 0,
    usageLimit: null,
    applicableProducts: [],
    applicableCategories: [],
    isActive: true
  });
  const [offerSelectionType, setOfferSelectionType] = useState(''); // New: for dropdown-first behavior
  const [isEditing, setIsEditing] = useState(false);

  // Dialog-specific lists
  const [dialogCategories, setDialogCategories] = useState([]);
  const [dialogSubcategories, setDialogSubcategories] = useState([]);
  const [dialogProducts, setDialogProducts] = useState([]);

  const API_BASE = 'http://localhost:5000/api';

  const fetchAllData = async () => {
    try {
      // Clear any cached data first
      setProducts([]);
      const [productRes, categoryRes, subcategoryRes, offerRes] = await Promise.all([
        axios.get(`${API_BASE}/products`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/categories`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/subcategories`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/offers`).catch(() => ({ data: [] }))
      ]);
      const backendProducts = productRes.data || [];
      const backendCategories = categoryRes.data || [];
      const backendSubcategories = subcategoryRes.data || [];
      const backendOffers = offerRes.data || [];

      // Process backend products if available
      if (backendProducts.length > 0) {
        const processedProducts = backendProducts.map(product => {
          let categoryId = product.category;
          let categoryName = '';
          if (categoryId && typeof categoryId === 'object') {
            categoryName = categoryId.name || '';
            categoryId = categoryId._id || categoryId;
          }
          let subcategoryId = product.subcategory;
          let subcategoryName = '';
          if (subcategoryId && typeof subcategoryId === 'object') {
            subcategoryName = subcategoryId.name || '';
            subcategoryId = subcategoryId._id || subcategoryId;
          }
          return {
            ...product,
            inStock: product.inStock !== undefined ? product.inStock : (product.stock > 0),
            isActive: product.isActive !== undefined ? product.isActive : true,
            categoryId,
            categoryName,
            subcategoryId,
            subcategoryName
          };
        });
        setProducts(processedProducts);
      } else {
        setProducts([]);
      }
      if (backendCategories.length > 0) {
        setCategories(backendCategories);
      } else {
        setCategories([]);
      }
      if (backendSubcategories.length > 0) {
        setSubcategories(backendSubcategories);
      } else {
        setSubcategories([]);
      }
      if (backendOffers.length > 0) {
        const processedOffers = backendOffers.map(offer => ({
          ...offer,
          type: offer.type === 'FLAT_AMOUNT' ? 'FIXED' : offer.type
        }));
        setOffers(processedOffers);
      } else {
        setOffers([]);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      showError('Failed to load data from backend.');
      setProducts([]);
      setCategories([]);
      setSubcategories([]);
      setOffers([]);
    }
  };

  const showSuccess = (msg) =>
    toast.current?.show({ severity: 'success', summary: 'Success', detail: msg });
  const showError = (msg) =>
    toast.current?.show({ severity: 'error', summary: 'Error', detail: msg });

  const getCategoryName = (id) =>
    categories.find((c) => c._id === id)?.name || 'Unknown';
  const getSubcategoryName = (id) =>
    subcategories.find((s) => s._id === id)?.name || 'Unknown';

  const openNewCategory = () => {
    setCategory({});
    setIsEditing(false);
    setCategoryDialog(true);
  };

  const openNewSubcategory = async () => {
    setSubcategory({});
    setIsEditing(false);
    // Always load categories from backend for subcategory form
    try {
      const catRes = await axios.get(`${API_BASE}/categories/all`);
      setDialogCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } catch (err) {
      setDialogCategories([]);
    }
    setSubcategoryDialog(true);
  };

  const openNewProduct = async () => {
    setProduct({});
    setIsEditing(false);
    // Always load categories and subcategories from backend for product form
    try {
      const catRes = await axios.get(`${API_BASE}/categories/all`);
      setDialogCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } catch (err) {
      setDialogCategories([]);
    }
    try {
      const subRes = await axios.get(`${API_BASE}/subcategories/all`);
      setDialogSubcategories(Array.isArray(subRes.data) ? subRes.data : []);
    } catch (err) {
      setDialogSubcategories([]);
    }
    setDialogProducts([]);
    setProductDialog(true);
  };

  const editProduct = async (prod) => {
    setProduct({ ...prod });
    setIsEditing(true);
    // Fetch categories and subcategories for edit
    try {
      const catRes = await axios.get(`${API_BASE}/categories`);
      setDialogCategories(catRes.data);
    } catch {
      setDialogCategories([]);
    }
    try {
      const subRes = await axios.get(`${API_BASE}/subcategories?categoryId=${prod.categoryId}`);
      setDialogSubcategories(subRes.data);
    } catch {
      setDialogSubcategories([]);
    }
    setProductDialog(true);
  };

  const handleProductCategoryChange = async (categoryId) => {
    setProduct((prev) => ({ ...prev, categoryId, subcategoryId: '', referenceProductId: '' }));
    // Fetch subcategories for selected category
    try {
      const res = await axios.get(`${API_BASE}/subcategories?categoryId=${categoryId}`);
      setDialogSubcategories(Array.isArray(res.data) ? res.data : []);
    } catch {
      setDialogSubcategories([]);
      showError('Failed to load subcategories.');
    }
    setDialogProducts([]); // Clear products until subcategory is selected
  };
  const handleProductSubcategoryChange = async (subcategoryId) => {
    setProduct((prev) => ({ ...prev, subcategoryId, referenceProductId: '' }));
    // Fetch products for selected subcategory
    try {
      const res = await axios.get(`${API_BASE}/products?subcategoryId=${subcategoryId}`);
      setDialogProducts(Array.isArray(res.data) ? res.data : []);
    } catch {
      setDialogProducts([]);
      showError('Failed to load products for subcategory.');
    }
  };

  const openNewOffer = async () => {
    setOffer({
      title: '',
      description: '',
      type: '',
      discountValue: 0,
      startDate: '',
      endDate: '',
      minOrderValue: 0,
      maxDiscount: 0,
      usageLimit: null,
      applicableProducts: [],
      applicableCategories: [],
      isActive: true
    });
    setOfferSelectionType('');
    // Always load products and categories from backend for offer form
    try {
      const prodRes = await axios.get(`${API_BASE}/products`);
      setDialogProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
    } catch (err) {
      setDialogProducts([]);
    }
    try {
      const catRes = await axios.get(`${API_BASE}/categories/all`);
      setDialogCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } catch (err) {
      setDialogCategories([]);
    }
    setIsEditing(false);
    setOfferDialog(true);
  };

  const editOffer = async (off) => {
    const offerToEdit = {
      ...off,
      type: off.type === 'FLAT_AMOUNT' ? 'FIXED' : off.type,
      startDate: off.startDate ? new Date(off.startDate).toISOString().split('T')[0] : '',
      endDate: off.endDate ? new Date(off.endDate).toISOString().split('T')[0] : '',
      discountValue: off.discountValue || 0,
      minOrderValue: off.minOrderValue || 0,
      maxDiscount: off.maxDiscount || 0,
      usageLimit: off.usageLimit || null,
      applicableProducts: off.applicableProducts 
        ? off.applicableProducts.map(p => typeof p === 'object' ? p._id : p)
        : [],
      applicableCategories: off.applicableCategories 
        ? off.applicableCategories.map(c => typeof c === 'object' ? c._id : c)
        : [],
      isActive: off.isActive !== undefined ? off.isActive : true
    };
    setOffer(offerToEdit);
    setIsEditing(true);
    // Fetch products/categories for edit
    if (offerToEdit.applicableProducts?.length) {
      try {
        const prodRes = await axios.get(`${API_BASE}/products`);
        setDialogProducts(prodRes.data);
      } catch {
        setDialogProducts([]);
      }
    }
    if (offerToEdit.applicableCategories?.length) {
      try {
        const catRes = await axios.get(`${API_BASE}/categories`);
        setDialogCategories(catRes.data);
      } catch {
        setDialogCategories([]);
      }
    }
    setOfferDialog(true);
  };

  const handleOfferTargetTypeChange = async (type) => {
    setOfferSelectionType(type);
    setOffer((prev) => ({ ...prev, applicableProducts: [], applicableCategories: [] }));
    if (type === 'product') {
      try {
        const res = await axios.get(`${API_BASE}/products`);
        setDialogProducts(res.data);
      } catch {
        setDialogProducts([]);
      }
    } else if (type === 'category') {
      try {
        const res = await axios.get(`${API_BASE}/categories`);
        setDialogCategories(res.data);
      } catch {
        setDialogCategories([]);
      }
    }
  };

  const hideDialog = () => {
    setCategoryDialog(false);
    setSubcategoryDialog(false);
    setProductDialog(false);
    setOfferDialog(false);
    setDialogCategories([]);
    setDialogSubcategories([]);
    setDialogProducts([]);
  };

  const saveCategory = async () => {
    if (!category.name?.trim()) return;
    try {
      if (isEditing) {
        await axios.put(`${API_BASE}/categories/${category._id}`, category);
        showSuccess('Category updated!');
        fetchAllData();
      } else {
        const response = await axios.post(`${API_BASE}/categories/addCategory`, category);
        showSuccess('Category added!');
        setCategories(prev => [...prev, response.data]);
        fetchAllData();
      }
      hideDialog();
    } catch (err) {
      showError('Error saving category');
    }
  };

  const saveSubcategory = async () => {
    if (!subcategory.name?.trim() || !subcategory.categoryId) return;
    try {
      if (isEditing) {
        await axios.put(`${API_BASE}/subcategories/${subcategory._id}`, subcategory);
        showSuccess('Subcategory updated!');
        fetchAllData();
      } else {
        const response = await axios.post(`${API_BASE}/subcategories`, subcategory);
        showSuccess('Subcategory added!');
        setSubcategories(prev => [...prev, response.data]);
        fetchAllData();
      }
      hideDialog();
    } catch (err) {
      showError('Error saving subcategory');
    }
  };

  const updateProductStock = async (productId, newInStock, prevValue) => {
    try {
      setSavingStockId(productId);
      // Optimistically update UI
      setProducts(prevProducts => prevProducts.map(p =>
        p._id === productId ? { ...p, inStock: newInStock } : p
      ));
      setStockKey(k => k + 1);
      // Call backend
      const response = await axios.patch(`${API_BASE}/products/${productId}/stock`, { inStock: newInStock });
      // Use backend response if available
      if (response.data && response.data._id) {
        setProducts(prevProducts => prevProducts.map(p =>
          p._id === productId ? { ...p, ...response.data } : p
        ));
      }
      // Notify user interface about stock changes
      localStorage.setItem('adminProductsUpdated', Date.now().toString());
      window.dispatchEvent(new CustomEvent('productsUpdated', { detail: response.data }));
      showSuccess(`Product stock updated to ${newInStock ? 'In Stock' : 'Out of Stock'}!`);
    } catch (error) {
      // Revert UI
      setProducts(prevProducts => prevProducts.map(p =>
        p._id === productId ? { ...p, inStock: prevValue } : p
      ));
      showError('Error updating product stock: ' + (error.response?.data?.error || error.message));
    } finally {
      setSavingStockId(null);
    }
  };

  const saveProduct = async () => {
    console.log('[DEBUG] Save button clicked', product);
    if (!product.name?.trim() || !product.price || !product.categoryId || !product.subcategoryId) {
      console.warn('[DEBUG] Required product fields missing:', product);
      return;
    }
    try {
      // Clean up the product data for backend compatibility
      const productData = {
        name: product.name,
        description: product.description,
        price: product.price,
        image: product.image,
        categoryId: product.categoryId,
        subcategoryId: product.subcategoryId,
        inStock: product.inStock !== undefined ? product.inStock : true,
        isActive: product.isActive !== undefined ? product.isActive : true
      };

      let response;
      if (isEditing) {
        window.alert('API CALL: PUT /products/' + product._id);
        console.log('[API] PUT Product:', `${API_BASE}/products/${product._id}`, productData);
        response = await axios.put(`${API_BASE}/products/${product._id}`, productData);
        // Update the local state immediately to reflect changes
        setProducts(prevProducts => 
          prevProducts.map(p => 
            p._id === product._id ? { ...p, ...response.data } : p
          )
        );
        showSuccess('Product updated successfully!');
      } else {
        window.alert('API CALL: POST /products');
        console.log('[API] POST Product:', `${API_BASE}/products`, productData);
        response = await axios.post(`${API_BASE}/products`, productData);
        // Add the new product to local state
        setProducts(prevProducts => [...prevProducts, response.data]);
        showSuccess('Product added successfully!');
      }
      // Force refresh the data to sync with backend
      setTimeout(() => {
        fetchAllData();
      }, 500);
      // Notify user interface about product changes
      localStorage.setItem('adminProductsUpdated', Date.now().toString());
      window.dispatchEvent(new CustomEvent('productsUpdated', { detail: response.data }));
      hideDialog();
    } catch (error) {
      window.alert('API ERROR: Product');
      console.error('Error saving product:', error);
      showError('Error saving product: ' + (error.response?.data?.error || error.message));
    }
  };

  const saveOffer = async () => {
    if (!offer.title?.trim() || !offer.type || !offer.discountValue || !offer.startDate || !offer.endDate) {
      showError('Please fill all required fields');
      return;
    }
    
    try {
      console.log(' [ADMIN] Saving offer:', offer);
      
      // Convert FIXED to FLAT_AMOUNT for backend compatibility
      const offerData = {
        ...offer,
        type: offer.type === 'FIXED' ? 'FLAT_AMOUNT' : offer.type,
        isActive: offer.isActive !== undefined ? offer.isActive : true
      };
      
      console.log(' [ADMIN] Offer data to save:', offerData);

      let response;
      if (isEditing) {
        response = await axios.put(`${API_BASE}/offers/${offer._id}`, offerData);
        console.log('[ADMIN] Offer updated, response:', response.data);
        showSuccess('Offer updated successfully!');
      } else {
        response = await axios.post(`${API_BASE}/offers`, offerData);
        console.log(' [ADMIN] Offer created, response:', response.data);
        showSuccess('Offer created successfully!');
      }
      
      fetchAllData();
      hideDialog();
      
      // Notify products page about offer changes
      console.log('[ADMIN] Triggering offer update notification');
      localStorage.setItem('adminOffersUpdated', Date.now().toString());
      
      // Also try to dispatch a custom event
      window.dispatchEvent(new CustomEvent('offersUpdated', { detail: offerData }));
      
    } catch (error) {
      console.error(' [ADMIN] Error saving offer:', error);
      console.error(' [ADMIN] Error response:', error.response?.data);
      showError('Error saving offer: ' + (error.response?.data?.error || error.message));
    }
  };

  // Delete functions
  const deleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await axios.delete(`${API_BASE}/products/${productId}`);
        showSuccess('Product deleted successfully!');
        fetchAllData();
      } catch (error) {
        console.error('Error deleting product:', error);
        showError('Error deleting product');
      }
    }
  };

  const deleteCategory = async (categoryId) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await axios.delete(`${API_BASE}/categories/${categoryId}`);
        showSuccess('Category deleted successfully!');
        fetchAllData();
      } catch (error) {
        console.error('Error deleting category:', error);
        showError('Error deleting category');
      }
    }
  };

  const deleteSubcategory = async (subcategoryId) => {
    if (window.confirm('Are you sure you want to delete this subcategory?')) {
      try {
        await axios.delete(`${API_BASE}/subcategories/${subcategoryId}`);
        showSuccess('Subcategory deleted successfully!');
        fetchAllData();
      } catch (error) {
        console.error('Error deleting subcategory:', error);
        showError('Error deleting subcategory');
      }
    }
  };

  const deleteOffer = async (offerId) => {
    if (window.confirm('Are you sure you want to delete this offer?')) {
      try {
        await axios.delete(`${API_BASE}/offers/${offerId}`);
        showSuccess('Offer deleted successfully!');
        fetchAllData();
        
        // Notify products page about offer changes
        localStorage.setItem('adminOffersUpdated', Date.now().toString());
      } catch (error) {
        console.error('Error deleting offer:', error);
        showError('Error deleting offer');
      }
    }
  };

  const actionTemplate = (rowData, { editFunction, deleteFunction }) => (
    <div style={{ display: 'flex', gap: '5px' }}>
      <Button
        icon="pi pi-pencil"
        className="p-button-rounded p-button-warning"
        onClick={() => editFunction(rowData)}
        size="small"
        tooltip="Edit"
      />
      <Button
        icon="pi pi-trash"
        className="p-button-rounded p-button-danger"
        onClick={() => deleteFunction(rowData._id)}
        size="small"
        tooltip="Delete"
      />
    </div>
  );

  const priceTemplate = (row) => `₹${row.price}`;
  const [savingStockId, setSavingStockId] = useState(null);
  const [stockKey, setStockKey] = useState(0);
  // Removed duplicate stockTemplate function. Only the latest version remains below.

  const activeTemplate = (row) => (
    <Tag
      value={row.isActive ? 'Active' : 'Inactive'}
      severity={row.isActive ? 'success' : 'danger'}
    />
  );

  const stockTemplate = (row) => {
    const product = products.find(p => p._id === row._id) || row;
    // Always coerce inStock to boolean (handle string 'true'/'false' from backend or dropdown)
    let isInStock = product.inStock;
    if (typeof isInStock === 'string') {
      isInStock = isInStock === 'true';
    } else if (typeof isInStock !== 'boolean') {
      isInStock = true;
    }
    const isSaving = savingStockId === row._id;
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Tag
          value={isInStock ? 'In Stock' : 'Out of Stock'}
          severity={isInStock ? 'success' : 'danger'}
          style={{ fontSize: '0.8rem', fontWeight: 'bold' }}
        />
        <Dropdown
          key={stockKey + '-' + row._id + '-' + isInStock}
          value={isInStock}
          options={[
            { label: 'In Stock', value: true },
            { label: 'Out of Stock', value: false }
          ]}
          onChange={async (e) => {
            // Always coerce dropdown value to boolean
            const newValue = typeof e.value === 'string' ? e.value === 'true' : !!e.value;
            const prevValue = isInStock;
            await updateProductStock(row._id, newValue, prevValue);
          }}
          style={{ width: '120px' }}
          className="p-button-sm"
          disabled={isSaving}
          loading={isSaving}
        />
      </div>
    );
  };
  // ...existing code...
  // --- UI Improvements ---
  // Add a modern container and card style for product list
  // Example: Wrap product table in a card, add subtle shadow, spacing, and rounded corners
  // You can further style your DataTable, Dialogs, and buttons for a cleaner look

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: darkTheme ? '#181818' : '#fff',
        background: darkTheme
          ? 'linear-gradient(135deg, #181818 0%, #1a1a2a 50%, #222244 100%)'
          : 'linear-gradient(135deg, #fff 0%, #ffeaea 50%, #ffe0e0 100%)',
        color: darkTheme ? 'white' : '#222',
        padding: 0,
        margin: 0,
        width: '100vw',
        fontFamily: 'Inter, Arial, sans-serif',
        transition: 'background 0.3s, color 0.3s',
      }}
    >
      <Toast ref={toast} />
      {/* Theme toggle and role switcher */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 16, padding: 12 }}>
        <span style={{ fontWeight: 500 }}>Theme:</span>
        <Button
          label={darkTheme ? 'Dark' : 'Light'}
          icon={darkTheme ? 'pi pi-moon' : 'pi pi-sun'}
          onClick={() => {
            setDarkTheme((prev) => {
              localStorage.setItem('adminTheme', !prev ? 'dark' : 'light');
              return !prev;
            });
          }}
          className={darkTheme ? 'p-button-secondary' : 'p-button-warning'}
        />
        <span style={{ fontWeight: 500 }}>Role:</span>
        <Dropdown
          value={role}
          options={ROLES.map(r => ({ label: r.charAt(0).toUpperCase() + r.slice(1), value: r }))}
          onChange={e => {
            setRole(e.value);
            setAdminUser(u => ({ ...u, role: e.value }));
            localStorage.setItem('adminUser', JSON.stringify({ ...adminUser, role: e.value }));
            logActivity('Role Change', e.value);
          }}
          style={{ minWidth: 120 }}
        />
        <span style={{ fontWeight: 500 }}>User: {adminUser.username}</span>
      </div>
      {/* Undo Snackbar */}
      {undoVisible && (
        <div style={{
          position: 'fixed',
          bottom: 30,
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#222',
          color: '#fff',
          padding: '12px 32px',
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          zIndex: 9999,
        }}>
          <span>Action performed. <Button label="Undo" onClick={handleUndo} className="p-button-text p-button-warning" style={{ marginLeft: 12 }} /></span>
        </div>
      )}
      {/* Analytics Widgets */}
      <div style={{
        display: 'flex',
        gap: '2rem',
        justifyContent: 'center',
        margin: '30px 0 10px 0',
        flexWrap: 'wrap',
      }}>
        <div style={{
          background: 'linear-gradient(90deg, #ff4d4d, #ff9999)',
          color: 'white',
          borderRadius: '16px',
          padding: '1.2rem 2.5rem',
          minWidth: '180px',
          textAlign: 'center',
          boxShadow: '0 2px 12px rgba(255,0,0,0.15)',
        }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 'bold' }}>{totalProducts}</div>
          <div style={{ fontSize: '1.1rem', marginTop: 4 }}>Products</div>
        </div>
        <div style={{
          background: 'linear-gradient(90deg, #ffb84d, #ffe0b3)',
          color: '#333',
          borderRadius: '16px',
          padding: '1.2rem 2.5rem',
          minWidth: '180px',
          textAlign: 'center',
          boxShadow: '0 2px 12px rgba(255,128,0,0.10)',
        }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 'bold' }}>{totalCategories}</div>
          <div style={{ fontSize: '1.1rem', marginTop: 4 }}>Categories</div>
        </div>
        <div style={{
          background: 'linear-gradient(90deg, #4dd2ff, #b3f0ff)',
          color: '#222',
          borderRadius: '16px',
          padding: '1.2rem 2.5rem',
          minWidth: '180px',
          textAlign: 'center',
          boxShadow: '0 2px 12px rgba(0,128,255,0.10)',
        }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 'bold' }}>{totalOffers}</div>
          <div style={{ fontSize: '1.1rem', marginTop: 4 }}>Offers</div>
        </div>
      </div>
      <div style={{
        width: '100%',
        textAlign: 'center',
        padding: '30px 20px',
        background: 'linear-gradient(45deg, #ff0000, #cc0000, #990000)',
        boxShadow: '0 4px 20px rgba(255, 0, 0, 0.4)',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ 
            color: 'white', 
            fontSize: '2.5rem',
            fontWeight: 'bold',
            textShadow: '2px 2px 4px rgba(0,0,0,0.7)',
            margin: 0,
            marginBottom: '8px'
          }}> ShopItDown Admin</h1>
          <p style={{ 
            color: 'rgba(255,255,255,0.9)', 
            fontSize: '1.1rem',
            margin: 0
          }}>Fashion Store Management System</p>
        </div>
        <Button 
          label="Logout" 
          icon="pi pi-sign-out" 
          onClick={() => {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('isAdminLoggedIn');
            localStorage.removeItem('adminUser');
            navigate('/login');
          }}
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.2)', 
            borderColor: 'white',
            color: 'white',
            fontSize: '1.1rem',
            padding: '12px 24px'
          }}
        />
      </div>

      {/* Main Content Container */}
      <div style={{
        width: '100%',
        padding: '0 15px',
        maxWidth: '1600px',
        margin: '0 auto'
      }}>

      <TabView>
        {/* Products */}
        <TabPanel header=" Products">
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <h3 style={{ color: '#ff4d4d', margin: 0 }}>Products Management</h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Removed Set All In Stock button */}
              <InputText
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                placeholder="Search products..."
                style={{ minWidth: 140, marginRight: 8 }}
              />
              {/* Removed Stock filter dropdown */}
              <Dropdown
                value={productStatusFilter}
                options={[
                  { label: 'All Status', value: '' },
                  { label: 'Active', value: 'true' },
                  { label: 'Inactive', value: 'false' }
                ]}
                onChange={e => setProductStatusFilter(e.value)}
                style={{ minWidth: 120 }}
                placeholder="Status"
              />
              <InputText
                value={productPriceMin}
                onChange={e => setProductPriceMin(e.target.value)}
                placeholder="Min Price"
                style={{ width: 90 }}
                type="number"
              />
              <InputText
                value={productPriceMax}
                onChange={e => setProductPriceMax(e.target.value)}
                placeholder="Max Price"
                style={{ width: 90 }}
                type="number"
              />
              <Button 
                label="Clear" 
                icon="pi pi-times" 
                onClick={() => {
                  setProductSearch(''); setProductStockFilter(''); setProductStatusFilter(''); setProductPriceMin(''); setProductPriceMax('');
                }}
                className="p-button-secondary"
                style={{ marginLeft: 4 }}
              />
              <Button 
                label="Refresh" 
                icon="pi pi-refresh" 
                onClick={() => window.location.reload()} 
                style={{ backgroundColor: '#28a745', borderColor: '#28a745' }}
              />
              {/* API_BASE for all API calls, change here if needed */}
              {/* Place this at the top of your file for easy config: */}
              {/* const API_BASE = 'http://localhost:5000/api'; */}
              <Button 
                label="Add Product" 
                icon="pi pi-plus" 
                onClick={async () => {
                  // Fetch categories only, subcategories will be fetched on category change
                  try {
                    const catRes = await fetch(`${API_BASE}/categories`);
                    const cats = await catRes.json();
                    setDialogCategories(cats);
                    setDialogSubcategories([]); // Clear subcategories initially
                  } catch (err) {
                    setDialogCategories([]);
                    setDialogSubcategories([]);
                  }
                  openNewProduct();
                }} 
                style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }}
              />
            </div>
          </div>
          {/* Offers section removed as per user request. Offers will now only show on top of each product in the user products page. */}

          {/* Bulk Actions Bar */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
            <span style={{ color: '#fff', fontWeight: 500 }}>Bulk Actions:</span>
            <Button label="Delete" icon="pi pi-trash" className="p-button-danger" onClick={handleBulkDelete} disabled={selectedProducts.length === 0} />
            <Button label="Activate" icon="pi pi-check" className="p-button-success" onClick={() => handleBulkStatus(true)} disabled={selectedProducts.length === 0} />
            <Button label="Deactivate" icon="pi pi-times" className="p-button-warning" onClick={() => handleBulkStatus(false)} disabled={selectedProducts.length === 0} />
            <Dropdown 
              value={null}
              options={offers.map(o => ({ label: o.title, value: o._id }))}
              onChange={e => handleBulkAssignOffer(e.value)}
              placeholder="Assign Offer"
              style={{ minWidth: 150 }}
              disabled={selectedProducts.length === 0 || offers.length === 0}
            />
            <span style={{ color: '#aaa', fontSize: 13 }}>
              {selectedProducts.length > 0 ? `${selectedProducts.length} selected` : 'No selection'}
            </span>
          </div>
          <div style={{ overflowX: 'auto', borderRadius: 8, boxShadow: darkTheme ? '0 2px 12px rgba(0,0,0,0.25)' : '0 2px 12px rgba(255,0,0,0.10)' }}>
            <DataTable
              key={products.map(p => p._id + p.inStock).join('-') + '-' + stockKey}
              value={filteredProducts}
              paginator
              rows={10}
              dataKey="_id"
              style={{ backgroundColor: darkTheme ? '#1a1a1a' : '#fff', minWidth: 900 }}
              className={darkTheme ? 'p-datatable-dark' : ''}
              emptyMessage="No products found. Add some products to get started."
              selection={selectedProducts}
              onSelectionChange={e => setSelectedProducts(e.value)}
              selectionMode="checkbox"
              responsiveLayout="scroll"
            >
              <Column selectionMode="multiple" headerStyle={{ width: '3em' }} />
              <Column
                field="name"
                header="Product Name"
                sortable
                body={row =>
                  editingProductId === row._id ? (
                    <InputText
                      value={inlineEditProduct.name || ''}
                      onChange={e => setInlineEditProduct({ ...inlineEditProduct, name: e.target.value })}
                      style={{ minWidth: 120 }}
                    />
                  ) : (
                    row.name
                  )
                }
              />
              <Column
                body={row =>
                  editingProductId === row._id ? (
                    <InputText
                      value={inlineEditProduct.price || ''}
                      onChange={e => setInlineEditProduct({ ...inlineEditProduct, price: e.target.value })}
                      style={{ minWidth: 80 }}
                      type="number"
                    />
                  ) : (
                    priceTemplate(row)
                  )
                }
                header="Price"
                sortable
              />
              <Column
                body={row =>
                  editingProductId === row._id ? (
                    <Dropdown
                      value={inlineEditProduct.categoryId || ''}
                      options={categories.map(c => ({ label: c.name, value: c._id }))}
                      onChange={e => setInlineEditProduct({ ...inlineEditProduct, categoryId: e.value })}
                      style={{ minWidth: 120 }}
                    />
                  ) : (
                    getCategoryName(row.categoryId)
                  )
                }
                header="Category"
                sortable
              />
              <Column
                body={row =>
                  editingProductId === row._id ? (
                    <Dropdown
                      value={inlineEditProduct.subcategoryId || ''}
                      options={subcategories.filter(s => {
                        const categoryId = s.category?._id || s.category || s.categoryId;
                        return categoryId === inlineEditProduct.categoryId;
                      }).map(s => ({ label: s.name, value: s._id }))}
                      onChange={e => setInlineEditProduct({ ...inlineEditProduct, subcategoryId: e.value })}
                      style={{ minWidth: 120 }}
                    />
                  ) : (
                    getSubcategoryName(row.subcategoryId)
                  )
                }
                header="Subcategory"
                sortable
              />
              {/* Stock column with dropdown */}
              <Column
                field="inStock"
                header="Stock"
                body={row => (
                  <select
                    value={row.inStock ? 'in' : 'out'}
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      color: row.inStock ? '#22c55e' : '#ef4444',
                      backgroundColor: row.inStock ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      padding: '0.2rem 0.5rem',
                      borderRadius: '12px',
                      border: `1px solid ${row.inStock ? '#22c55e' : '#ef4444'}`,
                      minWidth: '110px'
                    }}
                    onChange={async (e) => {
                      const newStock = e.target.value === 'in';
                      try {
                        await axios.patch(`${API_BASE}/products/${row._id}/stock`, { inStock: newStock });
                        fetchAllData();
                        showSuccess(`Product "${row.name}" is now ${newStock ? 'In Stock' : 'Out of Stock'}`);
                        logActivity('Set Stock', `${row.name} set to ${newStock ? 'In Stock' : 'Out of Stock'}`);
                      } catch (err) {
                        showError('Failed to update stock status');
                      }
                    }}
                  >
                    <option value="in">In Stock</option>
                    <option value="out">Out of Stock</option>
                  </select>
                )}
                sortable
              />
              <Column
                body={row =>
                  editingProductId === row._id ? (
                    <Dropdown
                      value={inlineEditProduct.isActive !== undefined ? inlineEditProduct.isActive : true}
                      options={[
                        { label: 'Active', value: true },
                        { label: 'Inactive', value: false }
                      ]}
                      onChange={e => setInlineEditProduct({ ...inlineEditProduct, isActive: e.value })}
                      style={{ minWidth: 100 }}
                    />
                  ) : (
                    activeTemplate(row)
                  )
                }
                header="Status"
                sortable
              />
              <Column
                field="description"
                header="Description"
                body={row =>
                  editingProductId === row._id ? (
                    <InputText
                      value={inlineEditProduct.description || ''}
                      onChange={e => setInlineEditProduct({ ...inlineEditProduct, description: e.target.value })}
                      style={{ minWidth: 120 }}
                    />
                  ) : (
                    row.description
                  )
                }
              />
              <Column
                body={row =>
                  editingProductId === row._id ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Button
                        label="Save"
                        icon="pi pi-check"
                        className="p-button-success p-button-sm"
                        onClick={async () => {
                          try {
                            await axios.put(`${API_BASE}/products/${row._id}`, inlineEditProduct);
                            setProducts(prev => prev.map(p => p._id === row._id ? { ...p, ...inlineEditProduct } : p));
                            setEditingProductId(null);
                            setInlineEditProduct({});
                            showSuccess('Product updated (inline)!');
                            logActivity('Inline Edit Product', inlineEditProduct.name);
                            showUndo('Inline Edit', async () => {
                              showSuccess('Undo not implemented for inline edit.');
                            });
                            fetchAllData();
                          } catch (err) {
                            showError('Inline edit failed');
                          }
                        }}
                        style={{ minWidth: 60 }}
                      />
                      <Button
                        label="Cancel"
                        icon="pi pi-times"
                        className="p-button-secondary p-button-sm"
                        onClick={() => {
                          setEditingProductId(null);
                          setInlineEditProduct({});
                        }}
                        style={{ minWidth: 60 }}
                      />
                    </div>
                  ) : (
                    actionTemplate(row, { editFunction: editProduct, deleteFunction: deleteProduct })
                  )
                }
                header="Actions"
              />
            </DataTable>
          </div>
      {/* Activity Log Panel */}
      <div style={{ margin: '30px auto 0 auto', maxWidth: 900, background: darkTheme ? '#181818' : '#fff', borderRadius: 12, boxShadow: darkTheme ? '0 2px 12px rgba(0,0,0,0.25)' : '0 2px 12px rgba(255,0,0,0.10)', padding: 24 }}>
        <h3 style={{ color: darkTheme ? '#4dd2ff' : '#ff4d4d', marginBottom: 12 }}>Activity Log</h3>
        <div style={{ maxHeight: 220, overflowY: 'auto', fontSize: 14 }}>
          {activityLog.length === 0 ? (
            <div style={{ color: '#aaa' }}>No recent activity.</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: darkTheme ? '#222' : '#ffeaea' }}>
                  <th style={{ padding: 6, textAlign: 'left' }}>Time</th>
                  <th style={{ padding: 6, textAlign: 'left' }}>User</th>
                  <th style={{ padding: 6, textAlign: 'left' }}>Role</th>
                  <th style={{ padding: 6, textAlign: 'left' }}>Action</th>
                  <th style={{ padding: 6, textAlign: 'left' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {activityLog.map((log, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: 6 }}>{log.time}</td>
                    <td style={{ padding: 6 }}>{log.user}</td>
                    <td style={{ padding: 6 }}>{log.role}</td>
                    <td style={{ padding: 6 }}>{log.action}</td>
                    <td style={{ padding: 6 }}>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
        </TabPanel>

        {/* Categories */}
        <TabPanel header=" Categories">
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ color: '#ff4d4d', margin: 0 }}>Categories Management</h3>
            <Button 
              label="Add Category" 
              icon="pi pi-plus" 
              onClick={openNewCategory} 
              style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }}
            />
          </div>
          <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
            <InputText
              value={categorySearch}
              onChange={e => setCategorySearch(e.target.value)}
              placeholder="Search categories..."
              style={{ minWidth: 180 }}
            />
          </div>
          <DataTable 
            value={filteredCategories} 
            paginator 
            rows={10} 
            dataKey="_id" 
            style={{ backgroundColor: '#1a1a1a' }}
            className="p-datatable-dark"
          >
            <Column field="name" header="Name" sortable />
            <Column field="description" header="Description" />
            <Column body={(row) => actionTemplate(row, { editFunction: editCategory, deleteFunction: deleteCategory })} header="Actions" />
          </DataTable>
        </TabPanel>

        {/* Subcategories */}
        <TabPanel header="Subcategories">
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ color: '#ff4d4d', margin: 0 }}>Subcategories Management</h3>
            <Button 
              label="Add Subcategory" 
              icon="pi pi-plus" 
              onClick={openNewSubcategory} 
              style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }}
            />
          </div>
          <DataTable 
            value={subcategories} 
            paginator 
            rows={10} 
            dataKey="_id" 
            style={{ backgroundColor: '#1a1a1a' }}
            className="p-datatable-dark"
          >
            <Column field="name" header="Name" sortable />
            <Column body={row => {
              // Handle both populated and non-populated category data
              const categoryId = row.category?._id || row.category || row.categoryId;
              return row.category?.name || getCategoryName(categoryId);
            }} header="Parent Category" />
            <Column field="description" header="Description" />
            <Column body={(row) => actionTemplate(row, { editFunction: editSubcategory, deleteFunction: deleteSubcategory })} header="Actions" />
          </DataTable>
        </TabPanel>

        {/* Offers */}
        <TabPanel header=" Offers">
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ color: '#ff4d4d', margin: 0 }}>Offers Management</h3>
            <Button 
              label="Add Offer" 
              icon="pi pi-plus" 
              onClick={openNewOffer} 
              style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }}
            />
          </div>

          <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
            <InputText
              value={offerSearch}
              onChange={e => setOfferSearch(e.target.value)}
              placeholder="Search offers..."
              style={{ minWidth: 180 }}
            />
          </div>
          <DataTable 
            value={filteredOffers} 
            paginator 
            rows={10} 
            dataKey="_id" 
            style={{ backgroundColor: '#1a1a1a' }}
            className="p-datatable-dark"
            emptyMessage="No offers found. Create some exciting offers for your customers!"
            showGridlines
          >
            <Column field="title" header="Title" sortable style={{ minWidth: '150px' }} />
            <Column field="description" header="Description" style={{ minWidth: '200px' }} />
            <Column field="type" header="Type" sortable style={{ minWidth: '100px' }} />
            <Column
              header="Discount"
              body={(row) => {
                if (row.type === 'PERCENTAGE') {
                  return `${row.discountValue}%`;
                } else if (row.type === 'FIXED') {
                  return `₹${row.discountValue}`;
                } else if (row.type === 'BOGO') {
                  return 'Buy 2 Get 1';
                }
                return `${row.discountValue}`;
              }}
              sortable
            />
            <Column
              header="Validity"
              body={(row) => {
                if (!row.startDate || !row.endDate) return 'Invalid Date';
                const start = new Date(row.startDate).toLocaleDateString();
                const end = new Date(row.endDate).toLocaleDateString();
                return `${start} - ${end}`;
              }}
            />
            <Column 
              field="minOrderValue" 
              header="Min Order" 
              body={(row) => `₹${row.minOrderValue || 0}`} 
            />
            <Column
              field="maxDiscount"
              header="Max Discount"
              body={(row) => (row.maxDiscount ? `₹${row.maxDiscount}` : '-')}
            />
            <Column
              header="Applicable To"
              body={(row) => {
                const hasProducts = row.applicableProducts && row.applicableProducts.length > 0;
                const hasCategories = row.applicableCategories && row.applicableCategories.length > 0;
                
                if (!hasProducts && !hasCategories) {
                  return <Tag value="All Products" severity="info" />;
                }
                
                let text = '';
                if (hasProducts) {
                  text += `${row.applicableProducts.length} Products`;
                }
                if (hasCategories) {
                  if (text) text += ', ';
                  text += `${row.applicableCategories.length} Categories`;
                }
                
                return <Tag value={text} severity="secondary" />;
              }}
            />
            <Column
              header="Status"
              body={(row) => (
                <Tag
                  value={row.isActive ? 'Active' : 'Inactive'}
                  severity={row.isActive ? 'success' : 'danger'}
                />
              )}
              sortable
            />
            <Column body={(row) => actionTemplate(row, { editFunction: editOffer, deleteFunction: deleteOffer })} header="Actions" />
          </DataTable>
        </TabPanel>
      </TabView>
      </div>

      {/* Category Dialog */}
      <Dialog
        visible={categoryDialog}
        style={{ width: '400px' }}
        header={isEditing ? 'Edit Category' : 'Add Category'}
        modal
        onHide={hideDialog}
      >
        <div className="p-fluid">
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Name</label>
            <InputText 
              value={category.name || ''} 
              onChange={(e) => setCategory({ ...category, name: e.target.value })} 
              placeholder="Enter category name"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Description</label>
            <InputText
              value={category.description || ''}
              onChange={(e) => setCategory({ ...category, description: e.target.value })}
              placeholder="Enter category description"
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button label="Cancel" onClick={hideDialog} className="p-button-secondary" />
          <Button label="Save" onClick={saveCategory} style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }} />
        </div>
      </Dialog>

      {/* Subcategory Dialog */}
      <Dialog
        visible={subcategoryDialog}
        style={{ width: '400px' }}
        header={isEditing ? 'Edit Subcategory' : 'Add Subcategory'}
        modal
        onHide={hideDialog}
      >
        <div className="p-fluid">
          <label>Name</label>
          <InputText
            value={subcategory.name || ''}
            onChange={(e) => setSubcategory({ ...subcategory, name: e.target.value })}
          />
          <label>Description</label>
          <InputText
            value={subcategory.description || ''}
            onChange={(e) => setSubcategory({ ...subcategory, description: e.target.value })}
          />
          <label>Category</label>
          <Dropdown
            value={subcategory.categoryId || ''}
            options={categories.map((c) => ({ label: c.name, value: c._id }))}
            onChange={(e) => setSubcategory({ ...subcategory, categoryId: e.value })}
            placeholder="Select category"
          />
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button label="Cancel" onClick={hideDialog} className="p-button-secondary" />
          <Button label="Save" onClick={saveSubcategory} style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }} />
        </div>
      </Dialog>

      {/* Product Dialog */}
      <Dialog
        visible={productDialog}
        style={{ width: '500px' }}
        header={isEditing ? 'Edit Product' : 'Add Product'}
        modal
        onHide={hideDialog}
      >
        <div className="p-fluid">
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Product Name</label>
            <InputText
              value={product.name || ''}
              onChange={(e) => setProduct({ ...product, name: e.target.value })}
              placeholder="Enter product name"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Price (₹)</label>
            <InputText
              value={product.price || ''}
              onChange={(e) => setProduct({ ...product, price: parseFloat(e.target.value) || 0 })}
              placeholder="Enter price"
              type="number"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Category</label>
            <Dropdown
              value={product.categoryId || ''}
              options={dialogCategories && dialogCategories.length > 0 ? dialogCategories.map((c) => ({ label: c.name, value: c._id })) : []}
              onChange={async (e) => {
                setProduct({ ...product, categoryId: e.value, subcategoryId: '' });
                // Fetch subcategories for selected category
                try {
                  const subcatRes = await fetch(`${API_BASE}/subcategories?categoryId=${e.value}`);
                  const subcats = await subcatRes.json();
                  setDialogSubcategories(subcats);
                } catch (err) {
                  setDialogSubcategories([]);
                }
              }}
              placeholder="Select category"
              emptyMessage="No available options"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Subcategory</label>
            <Dropdown
              value={product.subcategoryId || ''}
              options={dialogSubcategories && dialogSubcategories.length > 0 ? dialogSubcategories.map((s) => ({ label: s.name, value: s._id })) : []}
              onChange={(e) => setProduct({ ...product, subcategoryId: e.value })}
              placeholder="Select subcategory"
              emptyMessage="No available options"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Stock Status</label>
            <Dropdown
              value={product.inStock !== undefined ? product.inStock : true}
              options={[
                { label: 'In Stock', value: true },
                { label: 'Out of Stock', value: false }
              ]}
              onChange={(e) => setProduct({ ...product, inStock: e.value })}
              placeholder="Select stock status"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Description</label>
            <InputText
              value={product.description || ''}
              onChange={(e) => setProduct({ ...product, description: e.target.value })}
              placeholder="Enter product description"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Product Image</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label htmlFor="product-image-upload" style={{ cursor: 'pointer', color: '#ff4d4d', display: 'flex', alignItems: 'center', gap: 6 }}>
                <FaUpload />
                <span>Upload Image</span>
                <input
                  id="product-image-upload"
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                />
              </label>
              <InputText
                value={product.image || ''}
                onChange={(e) => {
                  setProduct({ ...product, image: e.target.value });
                  setImagePreview(e.target.value);
                }}
                placeholder="Or paste image URL"
                style={{ minWidth: 180 }}
              />
            </div>
            { (imagePreview || product.image) && (
              <div style={{ marginTop: 10 }}>
                <img
                  src={imagePreview || product.image}
                  alt="Preview"
                  style={{ maxWidth: 120, maxHeight: 120, borderRadius: 8, border: '1px solid #ccc', background: '#fff' }}
                />
              </div>
            )}
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Status</label>
            <Dropdown
              value={product.isActive !== undefined ? product.isActive : true}
              options={[
                { label: 'Active', value: true },
                { label: 'Inactive', value: false }
              ]}
              onChange={(e) => setProduct({ ...product, isActive: e.value })}
              placeholder="Select status"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Reference Product (optional)</label>
            <Dropdown
              value={product.referenceProductId || ''}
              options={dialogProducts.map((p) => ({ label: p.name, value: p._id }))}
              onChange={(e) => {
                const refProd = dialogProducts.find(prod => prod._id === e.value);
                if (refProd) {
                  setProduct({
                    ...product,
                    referenceProductId: refProd._id,
                    name: refProd.name,
                    price: refProd.price,
                    description: refProd.description,
                    image: refProd.image,
                    categoryId: refProd.categoryId,
                    subcategoryId: refProd.subcategoryId,
                    inStock: refProd.inStock,
                    isActive: refProd.isActive
                  });
                  // Optionally, fetch subcategories for the selected category
                  handleProductCategoryChange(refProd.categoryId);
                } else {
                  setProduct({ ...product, referenceProductId: e.value });
                }
              }}
              placeholder="Select existing product to copy details"
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button label="Cancel" onClick={hideDialog} className="p-button-secondary" />
          <Button label="Save" onClick={async () => {
            // Call product API with selected category/subcategory
            await saveProduct({
              ...product,
              categoryId: product.categoryId,
              subcategoryId: product.subcategoryId
            });
          }} style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }} />
        </div>
      </Dialog>

      {/* Offer Dialog */}
      <Dialog
        visible={offerDialog}
        style={{ width: '500px' }}
        header={isEditing ? 'Edit Offer' : 'Add Offer'}
        modal
        onHide={hideDialog}
      >
        {offer && (
          <div className="p-fluid">
            {/* First: Only show the selection dropdown for new offers */}
            {!isEditing && !offerSelectionType ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <h4 style={{ color: 'white', marginBottom: '2rem' }}>What would you like to put the offer on?</h4>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>
                    Select Offer Target:
                    <span style={{color: '#ff6b6b', fontSize: '0.9em', marginLeft: 8}}>Required</span>
                  </label>
                  <Dropdown
                    value={offerSelectionType}
                    options={[
                      { label: 'Product(s)', value: 'product' },
                      { label: 'Category', value: 'category' }
                    ]}
                    onChange={(e) => handleOfferTargetTypeChange(e.value)}
                    placeholder="-- Select What to Apply Offer On --"
                    style={{ fontSize: '1.1rem' }}
                  />
                </div>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Title</label>
                  <InputText
                    value={offer.title || ''}
                    onChange={(e) => setOffer({ ...offer, title: e.target.value })}
                    placeholder="Enter offer title"
                  />
                </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Description</label>
            <InputText
              value={offer.description || ''}
              onChange={(e) => setOffer({ ...offer, description: e.target.value })}
              placeholder="Enter offer description"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Type</label>
            <Dropdown
              value={offer.type || ''}
              options={[
                { label: 'Percentage', value: 'PERCENTAGE' },
                { label: 'Fixed Amount', value: 'FIXED' },
                { label: 'Buy One Get One (BOGO)', value: 'BOGO' }
              ]}
              onChange={(e) => setOffer({ ...offer, type: e.value })}
              placeholder="Select offer type"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Discount Value</label>
            <InputText
              value={offer.discountValue || ''}
              onChange={(e) => {
                const value = parseFloat(e.target.value) || 0;
                if (value >= 0) {
                  setOffer({ ...offer, discountValue: value });
                }
              }}
              placeholder="Enter discount value"
              type="number"
              min="0"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Start Date</label>
            <InputText
              value={offer.startDate || ''}
              onChange={(e) => setOffer({ ...offer, startDate: e.target.value })}
              type="date"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>End Date</label>
            <InputText
              value={offer.endDate || ''}
              onChange={(e) => setOffer({ ...offer, endDate: e.target.value })}
              type="date"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Min Order Value (₹)</label>
            <InputText
              value={offer.minOrderValue || ''}
              onChange={(e) => {
                const value = parseFloat(e.target.value) || 0;
                if (value >= 0) {
                  setOffer({ ...offer, minOrderValue: value });
                }
              }}
              placeholder="Enter minimum order value"
              type="number"
              min="0"
            />
          </div>
                   <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Max Discount (₹)</label>
            <InputText
              value={offer.maxDiscount || ''}
              onChange={(e) => {
                const value = parseFloat(e.target.value) || 0;
                if (value >= 0) {
                  setOffer({ ...offer, maxDiscount: value });
                }
              }}
              placeholder="Enter maximum discount"
              type="number"
              min="0"
            />
          </div>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Usage Limit</label>
            <InputText
              value={offer.usageLimit || ''}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                if (isNaN(value) || value >= 0) {
                  setOffer({ ...offer, usageLimit: isNaN(value) ? null : value });
                }
              }}
              placeholder="Enter usage limit (leave empty for unlimited)"
              type="number"
              min="0"
            />
          </div>
          
          {/* Show product selection if product type is selected */}
          {offerSelectionType === 'product' && (
            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>
                Select Products (Max 3)
              </label>
              <MultiSelect
                value={offer.applicableProducts || []}
                options={dialogProducts.map(p => ({ label: p.name, value: p._id }))}
                onChange={(e) => {
                  if (e.value.length <= 3) {
                    setOffer({ ...offer, applicableProducts: e.value });
                  }
                }}
                placeholder="Select products"
                maxSelectedLabels={3}
                selectionLimit={3}
              />
            </div>
          )}

          {/* Show category selection if category type is selected */}
          {offerSelectionType === 'category' && (
            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>
                Select Category (Only 1)
              </label>
              <Dropdown
                value={offer.applicableCategories?.[0] || ''}
                options={dialogCategories.map(c => ({ label: c.name, value: c._id }))}
                onChange={(e) => setOffer({ ...offer, applicableCategories: [e.value] })}
                placeholder="Select category"
              />
            </div>
          )}
          
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: 'white', marginBottom: '5px', display: 'block' }}>Status</label>
            <Dropdown
              value={offer.isActive !== undefined ? offer.isActive : true}
              options={[
                { label: 'Active', value: true },
                { label: 'Inactive', value: false }
              ]}
              onChange={(e) => setOffer({ ...offer, isActive: e.value })}
              placeholder="Select status"
            />
          </div>
              </>
            )}
          </div>
        )}
        <div className="mt-3 flex justify-end gap-2">
          <Button label="Cancel" onClick={hideDialog} className="p-button-secondary" />
          <Button label="Save" onClick={saveOffer} style={{ backgroundColor: '#ff0000', borderColor: '#ff0000' }} />
        </div>
      </Dialog>
    </div>
  );
}

export default AdminDashboard;
