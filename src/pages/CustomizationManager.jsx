import React, { useState, useEffect } from 'react';

export default function CustomizationManager() {
  const [customizations, setCustomizations] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCustomization, setEditingCustomization] = useState(null);
  const [newCustomization, setNewCustomization] = useState({
    categoryName: '',
    subcategoryName: '',
    sizes: [],
    colors: []
  });

  useEffect(() => {
    fetchCustomizations();
  }, []);

  const fetchCustomizations = async () => {
    try {
      const response = await fetch('http://192.168.120.133:5000/api/customizations');
      const data = await response.json();
      if (response.ok) {
        setCustomizations(data);
      }
    } catch (error) {
      console.error('Error fetching customizations:', error);
    }
  };

  const handleAddCustomization = async (e) => {
    e.preventDefault();
    try {
      const url = editingCustomization 
        ? `http://192.168.120.133:5000/api/customizations/${editingCustomization._id}`
        : 'http://192.168.120.133:5000/api/customizations';
      
      const method = editingCustomization ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          categoryName: newCustomization.categoryName,
          subcategoryName: newCustomization.subcategoryName,
          sizes: newCustomization.sizes,
          colors: newCustomization.colors
        })
      });

      if (response.ok) {
        alert(editingCustomization ? 'Customization updated!' : 'Customization added!');
        resetForm();
        fetchCustomizations();
      } else {
        alert('Failed to save customization');
      }
    } catch (error) {
      console.error('Error saving customization:', error);
      alert('Error saving customization');
    }
  };

  const handleEditCustomization = (customization) => {
    setEditingCustomization(customization);
    setNewCustomization({
      categoryName: customization.categoryName || '',
      subcategoryName: customization.subcategoryName || '',
      sizes: customization.sizes || [],
      colors: customization.colors || []
    });
    setShowAddForm(true);
  };

  const handleDeleteCustomization = async (customizationId) => {
    if (!confirm('Are you sure you want to delete this customization?')) return;

    try {
      const response = await fetch(`http://192.168.120.133:5000/api/customizations/${customizationId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        alert('Customization deleted!');
        fetchCustomizations();
      } else {
        alert('Failed to delete customization');
      }
    } catch (error) {
      console.error('Error deleting customization:', error);
      alert('Error deleting customization');
    }
  };

  const resetForm = () => {
    setNewCustomization({
      categoryName: '',
      subcategoryName: '',
      sizes: [],
      colors: []
    });
    setShowAddForm(false);
    setEditingCustomization(null);
  };

  const addSize = () => {
    const size = prompt("Enter size (e.g., S, M, L, XL):");
    if (size && size.trim() && !newCustomization.sizes.includes(size.trim())) {
      setNewCustomization({
        ...newCustomization,
        sizes: [...newCustomization.sizes, size.trim()]
      });
    }
  };

  const removeSize = (index) => {
    setNewCustomization({
      ...newCustomization,
      sizes: newCustomization.sizes.filter((_, i) => i !== index)
    });
  };

  const addColor = () => {
    const color = prompt("Enter color (e.g., Red, Blue, Black):");
    if (color && color.trim() && !newCustomization.colors.includes(color.trim())) {
      setNewCustomization({
        ...newCustomization,
        colors: [...newCustomization.colors, color.trim()]
      });
    }
  };

  const removeColor = (index) => {
    setNewCustomization({
      ...newCustomization,
      colors: newCustomization.colors.filter((_, i) => i !== index)
    });
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#111', 
      color: '#fff',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <h1 style={{ color: '#dc2626', marginBottom: '2rem' }}>Customization Manager</h1>
        
        {/* Quick Stats */}
        <div style={{ 
          background: '#222', 
          padding: '1.5rem', 
          borderRadius: '8px',
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ margin: 0, color: '#dc2626' }}>Total Customizations: {customizations.length}</h3>
            <p style={{ margin: '0.5rem 0 0 0', color: '#ccc' }}>Manage sizes and colors for all products</p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            style={{
              padding: '1rem 2rem',
              background: showAddForm ? '#6b7280' : '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '1rem'
            }}
          >
            {showAddForm ? 'Cancel' : '+ Add Customization'}
          </button>
        </div>

        {/* Add/Edit Form */}
        {showAddForm && (
          <div style={{ 
            background: '#222', 
            padding: '2rem', 
            borderRadius: '8px',
            marginBottom: '2rem',
            border: '2px solid #dc2626'
          }}>
            <h2 style={{ margin: '0 0 1.5rem 0', color: '#dc2626' }}>
              {editingCustomization ? 'Edit Customization' : 'Add New Customization'}
            </h2>
            
            <form onSubmit={handleAddCustomization}>
              <div style={{ display: 'grid', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <input
                    type="text"
                    placeholder="Category Name (required)"
                    value={newCustomization.categoryName}
                    onChange={(e) => setNewCustomization({...newCustomization, categoryName: e.target.value})}
                    required
                    style={{
                      padding: '1rem',
                      border: '2px solid #444',
                      borderRadius: '8px',
                      backgroundColor: '#333',
                      color: '#fff',
                      fontSize: '1rem'
                    }}
                  />
                  
                  <input
                    type="text"
                    placeholder="Subcategory Name (optional)"
                    value={newCustomization.subcategoryName}
                    onChange={(e) => setNewCustomization({...newCustomization, subcategoryName: e.target.value})}
                    style={{
                      padding: '1rem',
                      border: '2px solid #444',
                      borderRadius: '8px',
                      backgroundColor: '#333',
                      color: '#fff',
                      fontSize: '1rem'
                    }}
                  />
                </div>

                {/* Sizes Section */}
                <div style={{ 
                  background: '#333', 
                  padding: '1.5rem', 
                  borderRadius: '8px',
                  border: '1px solid #444'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, color: '#dc2626' }}>Sizes</h3>
                    <button
                      type="button"
                      onClick={addSize}
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#dc2626',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      + Add Size
                    </button>
                  </div>
                  
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {newCustomization.sizes.length === 0 ? (
                      <p style={{ color: '#888', fontStyle: 'italic' }}>No sizes added yet. Click "Add Size" to start.</p>
                    ) : (
                      newCustomization.sizes.map((size, index) => (
                        <span
                          key={index}
                          style={{
                            background: '#222',
                            padding: '0.75rem 1rem',
                            borderRadius: '20px',
                            border: '1px solid #555',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '1rem'
                          }}
                        >
                          {size}
                          <button
                            type="button"
                            onClick={() => removeSize(index)}
                            style={{
                              background: '#dc2626',
                              color: 'white',
                              border: 'none',
                              borderRadius: '50%',
                              width: '24px',
                              height: '24px',
                              cursor: 'pointer',
                              fontSize: '14px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            ×
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Colors Section */}
                <div style={{ 
                  background: '#333', 
                  padding: '1.5rem', 
                  borderRadius: '8px',
                  border: '1px solid #444'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, color: '#dc2626' }}>Colors</h3>
                    <button
                      type="button"
                      onClick={addColor}
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#dc2626',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      + Add Color
                    </button>
                  </div>
                  
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {newCustomization.colors.length === 0 ? (
                      <p style={{ color: '#888', fontStyle: 'italic' }}>No colors added yet. Click "Add Color" to start.</p>
                    ) : (
                      newCustomization.colors.map((color, index) => (
                        <span
                          key={index}
                          style={{
                            background: '#222',
                            padding: '0.75rem 1rem',
                            borderRadius: '20px',
                            border: '1px solid #555',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '1rem'
                          }}
                        >
                          {color}
                          <button
                            type="button"
                            onClick={() => removeColor(index)}
                            style={{
                              background: '#dc2626',
                              color: 'white',
                              border: 'none',
                              borderRadius: '50%',
                              width: '24px',
                              height: '24px',
                              cursor: 'pointer',
                              fontSize: '14px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            ×
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <button
                  type="submit"
                  style={{
                    padding: '1rem 2rem',
                    background: '#dc2626',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '1.1rem'
                  }}
                >
                  {editingCustomization ? 'Update Customization' : 'Save Customization'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    padding: '1rem 2rem',
                    background: '#6b7280',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '1.1rem'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Customizations List */}
        <div style={{ 
          background: '#222', 
          padding: '2rem', 
          borderRadius: '8px'
        }}>
          <h2 style={{ margin: '0 0 1.5rem 0', color: '#dc2626' }}>All Customizations</h2>
          
          {customizations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>
              <h3>No customizations found</h3>
              <p>Add your first customization to get started!</p>
            </div>
          ) : (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
              gap: '1.5rem'
            }}>
              {customizations.map(customization => (
                <div key={customization._id} style={{ 
                  background: '#333', 
                  padding: '1.5rem', 
                  borderRadius: '8px',
                  border: '1px solid #444'
                }}>
                  <div style={{ marginBottom: '1rem' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#dc2626' }}>
                      {customization.categoryName}
                    </h3>
                    {customization.subcategoryName && (
                      <p style={{ margin: 0, color: '#ccc', fontSize: '0.9rem' }}>
                        Subcategory: {customization.subcategoryName}
                      </p>
                    )}
                  </div>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#fff', fontSize: '1rem' }}>Sizes:</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {customization.sizes && customization.sizes.length > 0 ? (
                        customization.sizes.map((size, index) => (
                          <span key={index} style={{ 
                            background: '#444', 
                            padding: '0.5rem 1rem', 
                            borderRadius: '15px',
                            fontSize: '0.9rem',
                            color: '#fff'
                          }}>
                            {size}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: '#888', fontStyle: 'italic' }}>No sizes</span>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#fff', fontSize: '1rem' }}>Colors:</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {customization.colors && customization.colors.length > 0 ? (
                        customization.colors.map((color, index) => (
                          <span key={index} style={{ 
                            background: '#444', 
                            padding: '0.5rem 1rem', 
                            borderRadius: '15px',
                            fontSize: '0.9rem',
                            color: '#fff'
                          }}>
                            {color}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: '#888', fontStyle: 'italic' }}>No colors</span>
                      )}
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => handleEditCustomization(customization)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: '#6b7280',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteCustomization(customization._id)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: '#dc2626',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
