import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://192.168.120.133:5000/api';

const AddOffer = () => {
  // New: selectionType controls which field is shown - MUST start empty!
  const [selectionType, setSelectionType] = useState(''); // Keep this empty to show only dropdown first
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'PERCENTAGE',
    discountValue: '',
    applicableProducts: [],
    applicableCategories: [],
    applicableSubcategories: [],
    startDate: '',
    endDate: '',
    minOrderValue: '',
    maxDiscount: '',
    usageLimit: ''
  });

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [existingOffers, setExistingOffers] = useState([]);
  const [error, setError] = useState('');
  const [conflictError, setConflictError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        const [productsRes, categoriesRes, subcategoriesRes, offersRes] = await Promise.all([
          axios.get(`${API_BASE}/products`),
          axios.get(`${API_BASE}/categories`),
          axios.get(`${API_BASE}/subcategories`),
          axios.get(`${API_BASE}/offers`)
        ]);
        setProducts(productsRes.data || []);
        setCategories(categoriesRes.data || []);
        setSubcategories(subcategoriesRes.data || []);
        setExistingOffers(offersRes.data || []);
      } catch (err) {
        setError('Failed to load products, categories, subcategories, or existing offers');
        console.error(err);
      }
    };
    loadData();
  }, []);

  //  SIMPLE MUTUAL EXCLUSION: Either 3 products OR 1 category OR 1 subcategory
  const checkOfferConflicts = (newOfferData) => {
    const conflicts = [];
    
    // Check basic limits
    if (newOfferData.applicableProducts.length > 3) {
      conflicts.push(` Cannot select more than 3 products. Currently selected: ${newOfferData.applicableProducts.length}`);
    }
    
    if (newOfferData.applicableCategories.length > 1) {
      conflicts.push(`Cannot select more than 1 category. Currently selected: ${newOfferData.applicableCategories.length}`);
    }
    
    if (newOfferData.applicableSubcategories.length > 1) {
      conflicts.push(` Cannot select more than 1 subcategory. Currently selected: ${newOfferData.applicableSubcategories.length}`);
    }
    
    // Check mutual exclusion
    const hasProducts = newOfferData.applicableProducts.length > 0;
    const hasCategories = newOfferData.applicableCategories.length > 0;
    const hasSubcategories = newOfferData.applicableSubcategories.length > 0;
    
    const selectionCount = [hasProducts, hasCategories, hasSubcategories].filter(Boolean).length;
    
    if (selectionCount > 1) {
      conflicts.push(` Cannot mix selections. Choose either: up to 3 products OR 1 category OR 1 subcategory`);
    }
    
    // Check if selected items already have offers
    if (hasProducts) {
      for (const productId of newOfferData.applicableProducts) {
        const product = products.find(p => p._id === productId);
        
        // Only check if product has direct product offer (allow category offers to coexist)
        const hasDirectProductOffer = existingOffers.some(offer => 
          offer.applicableProducts && offer.applicableProducts.includes(productId)
        );
        
        if (hasDirectProductOffer) {
          conflicts.push(` Product "${product?.name}" already has a direct product offer`);
        }
        
        //  REMOVED: No longer preventing product offers when category has offers
        // This allows normal business practice of layered offers (product + category offers can coexist)
      }
    }
    
    if (hasCategories) {
      for (const categoryId of newOfferData.applicableCategories) {
        // Only check if category already has a direct category offer (allow product offers to coexist)
        const hasDirectCategoryOffer = existingOffers.some(offer => 
          offer.applicableCategories && offer.applicableCategories.includes(categoryId)
        );
        
        if (hasDirectCategoryOffer) {
          const category = categories.find(c => c._id === categoryId);
          conflicts.push(` Category "${category?.name}" already has a direct category offer`);
        }
        
        //  REMOVED: No longer preventing category offers when products have individual offers
        // This allows normal business practice of layered offers (product + category offers can coexist)
      }
    }
    
    return conflicts;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear conflict error when user makes changes
    setConflictError('');
  };


  const handleSelectionTypeChange = (e) => {
    const value = e.target.value;
    setSelectionType(value);
    // Reset all selection fields
    setFormData(prev => ({
      ...prev,
      applicableProducts: [],
      applicableCategories: [],
      applicableSubcategories: []
    }));
    setConflictError('');
  };

  const handleMultiSelect = (e, field) => {
    const selectedValues = Array.from(e.target.selectedOptions).map(opt => opt.value);

    // Basic validation - no toasts, just prevent selection
    if (field === 'applicableProducts' && selectedValues.length > 3) {
      return;
    }
    if (field === 'applicableCategories' && selectedValues.length > 1) {
      return;
    }
    if (field === 'applicableSubcategories' && selectedValues.length > 1) {
      return;
    }

    // Only update the selected field, clear others
    if (field === 'applicableProducts') {
      setFormData(prev => ({
        ...prev,
        applicableProducts: selectedValues,
        applicableCategories: [],
        applicableSubcategories: []
      }));
    } else if (field === 'applicableCategories') {
      setFormData(prev => ({
        ...prev,
        applicableProducts: [],
        applicableCategories: selectedValues,
        applicableSubcategories: []
      }));
    } else if (field === 'applicableSubcategories') {
      setFormData(prev => ({
        ...prev,
        applicableProducts: [],
        applicableCategories: [],
        applicableSubcategories: selectedValues
      }));
    }
    setConflictError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (new Date(formData.endDate) <= new Date(formData.startDate)) {
      alert("End date must be after start date.");
      return;
    }

    // Check for conflicts with existing offers
    const conflicts = checkOfferConflicts(formData);
    if (conflicts.length > 0) {
      setConflictError(`🚫 CANNOT SAVE - CONFLICTS FOUND:\n\n${conflicts.join('\n\n')}`);
      return;
    } else {
      setConflictError('');
    }

    try {
      await axios.post(`${API_BASE}/offers/apply`, {
        ...formData,
        discountValue: Number(formData.discountValue),
        minOrderValue: Number(formData.minOrderValue || 0),
        maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : null,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null,
      });

      // Show one simple success message
      alert("✅ Offer created successfully!");
      navigate('/admin/dashboard');
    } catch (err) {
      console.error("❌ Error saving offer:", err.response?.data || err.message);
      
      // Show backend validation errors
      if (err.response?.data?.conflicts) {
        const backendConflicts = err.response.data.conflicts.join('\n\n');
        setConflictError(`🚫 BACKEND VALIDATION FAILED:\n\n${backendConflicts}`);
      } else if (err.response?.data?.error) {
        setConflictError(`🚫 ${err.response.data.error}`);
      } else {
        setError("❌ Failed to create offer. Please try again.");
      }
    }
  };

  return (
    <div style={{
      backgroundColor: '#121212',
      color: 'white',
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'flex-start',
      padding: '4rem 1rem'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '800px',
        backgroundColor: '#1a1a1a',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 0 15px rgba(255, 77, 77, 0.2)'
      }}>
        <h2 style={{ color: '#ff4d4d', marginBottom: '1.5rem' }}>➕ Add New Offer</h2>
        {error && <p style={{ color: 'orange', backgroundColor: '#2a1a00', padding: '0.8rem', borderRadius: '4px', border: '1px solid orange' }}>{error}</p>}
        {conflictError && (
          <div style={{ 
            color: '#ff6b6b', 
            backgroundColor: '#2a0000', 
            padding: '1rem', 
            borderRadius: '6px', 
            border: '2px solid #ff6b6b',
            marginBottom: '1rem',
            whiteSpace: 'pre-line',
            fontWeight: 'bold'
          }}>
            🚫 {conflictError}
          </div>
        )}


        {/* First: Only show the selection dropdown */}
        {!selectionType ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: '#ccc', marginBottom: '2rem' }}>What would you like to put the offer on?</h3>
            <div style={{ display: 'grid', gap: '1rem', maxWidth: '400px', margin: '0 auto' }}>
              <label>
                Select Offer Target:
                <span style={{color: '#ff6b6b', fontSize: '0.9em', marginLeft: 8}}>Required</span>
              </label>
              <select
                value={selectionType}
                onChange={handleSelectionTypeChange}
                className="form-input"
                required
                style={{ fontSize: '1.1rem', padding: '1rem' }}
              >
                <option value="">-- Select What to Apply Offer On --</option>
                <option value="product">📦 Product(s)</option>
                <option value="category">📂 Category</option>
                <option value="subcategory">📋 Subcategory</option>
              </select>
            </div>
          </div>
        ) : (
          /* Show full form only after selection */
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
            <input name="title" placeholder="Title" onChange={handleChange} required className="form-input" />
            <input name="description" placeholder="Description" onChange={handleChange} required className="form-input" />

            <select name="type" onChange={handleChange} className="form-input">
              <option value="PERCENTAGE">Percentage</option>
              <option value="FLAT_AMOUNT">Flat Amount</option>
              <option value="BOGO">BOGO</option>
            </select>

            <input type="number" name="discountValue" placeholder="Discount Value" onChange={handleChange} required className="form-input" />

            <div style={{ display: 'flex', gap: '1rem' }}>
              <input type="date" name="startDate" onChange={handleChange} required className="form-input" />
              <input type="date" name="endDate" onChange={handleChange} required className="form-input" />
            </div>

            <input type="number" name="minOrderValue" placeholder="Min Order Value" onChange={handleChange} className="form-input" />
            <input type="number" name="maxDiscount" placeholder="Max Discount" onChange={handleChange} className="form-input" />
            <input type="number" name="usageLimit" placeholder="Usage Limit" onChange={handleChange} className="form-input" />

            {/* Show only the relevant field based on selectionType */}
            {selectionType === 'product' && (
              <div>
                <label>
                  Applicable Products:
                  <span style={{color: '#4CAF50', fontSize: '0.9em'}}> ✅ Max 3 products. Only products with direct product offers are disabled.</span>
                </label>
                <select
                  multiple
                  onChange={e => handleMultiSelect(e, 'applicableProducts')}
                  className="form-input"
                  size={6}
                  value={formData.applicableProducts}
                >
                  {products.map(p => {
                    // Only check if product has direct product offer (not category offers)
                    const hasDirectProductOffer = existingOffers.some(offer =>
                      offer.applicableProducts && offer.applicableProducts.includes(p._id)
                    );
                    const isDisabled = hasDirectProductOffer;
                    return (
                      <option
                        key={p._id}
                        value={p._id}
                        disabled={isDisabled}
                        style={{
                          color: hasDirectProductOffer ? '#ff6b6b' : 'white',
                          backgroundColor: hasDirectProductOffer ? '#2a0000' : 'transparent',
                          cursor: isDisabled ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {p.name} {hasDirectProductOffer ? '🚫 HAS DIRECT OFFER' : '✅ AVAILABLE'}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {selectionType === 'category' && (
              <div>
                <label>
                  Applicable Category:
                  <span style={{color: '#4CAF50', fontSize: '0.9em'}}> ✅ Max 1 category. Only categories with direct category offers are disabled.</span>
                </label>
                <select
                  multiple
                  onChange={e => handleMultiSelect(e, 'applicableCategories')}
                  className="form-input"
                  size={4}
                  value={formData.applicableCategories}
                >
                  {categories.map(c => {
                    // Only check if category has direct category offer (not individual product offers)
                    const hasDirectCategoryOffer = existingOffers.some(offer =>
                      offer.applicableCategories && offer.applicableCategories.includes(c._id)
                    );
                    const isDisabled = hasDirectCategoryOffer;
                    return (
                      <option
                        key={c._id}
                        value={c._id}
                        disabled={isDisabled}
                        style={{
                          color: hasDirectCategoryOffer ? '#ff6b6b' : 'white',
                          backgroundColor: hasDirectCategoryOffer ? '#2a0000' : 'transparent',
                          cursor: isDisabled ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {c.name} {hasDirectCategoryOffer ? '🚫 HAS DIRECT CATEGORY OFFER' : '✅ AVAILABLE'}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {selectionType === 'subcategory' && (
              <div>
                <label>
                  Applicable Subcategory:
                  <span style={{color: '#888', fontSize: '0.8em'}}> 📋 Alternative to products/categories</span>
                </label>
                <select
                  multiple
                  onChange={e => handleMultiSelect(e, 'applicableSubcategories')}
                  className="form-input"
                  size={4}
                  value={formData.applicableSubcategories}
                >
                  {subcategories.map(sc => {
                    // Check if subcategory has offer
                    const hasOffer = existingOffers.some(offer =>
                      offer.applicableSubcategories && offer.applicableSubcategories.includes(sc._id)
                    );
                    const isDisabled = hasOffer;
                    const categoryName = sc.category?.name || categories.find(c => c._id === sc.category)?.name || 'Unknown';
                    return (
                      <option
                        key={sc._id}
                        value={sc._id}
                        disabled={isDisabled}
                        style={{
                          color: hasOffer ? '#ff6b6b' : 'white',
                          backgroundColor: hasOffer ? '#2a0000' : 'transparent',
                          cursor: isDisabled ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {sc.name} ({categoryName}) {hasOffer ? '🚫 HAS OFFER' : '✅ AVAILABLE'}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={conflictError !== ''}
              style={{
                backgroundColor: conflictError ? '#666' : '#ff4d4d',
                color: 'white',
                padding: '0.75rem',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '4px',
                cursor: conflictError ? 'not-allowed' : 'pointer',
                marginTop: '1rem',
                opacity: conflictError ? 0.6 : 1
              }}
            >
              {conflictError ? '🚫 Cannot Save (Conflicts Found)' : '✅ Save Offer'}
            </button>
          </form>
        )}
      </div>

      <style>{`
        .form-input {
          width: 100%;
          padding: 0.6rem;
          background-color: #1e1e1e;
          border: 1px solid #444;
          border-radius: 4px;
          color: white;
        }

        .form-input:focus {
          outline: 2px solid #ff4d4d;
        }

        label {
          display: block;
          margin-bottom: 0.4rem;
          font-weight: bold;
          color: #ccc;
        }
      `}</style>
    </div>
  );
};

export default AddOffer;
