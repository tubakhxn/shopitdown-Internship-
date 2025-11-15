import React, { useState, useEffect } from 'react';

const OfferDebugger = () => {
  const [debugInfo, setDebugInfo] = useState({
    backendStatus: 'checking...',
    offers: [],
    products: [],
    offerTests: []
  });

  useEffect(() => {
    runDiagnostics();
  }, []);

  const runDiagnostics = async () => {
    const info = {
      backendStatus: 'checking...',
      offers: [],
      products: [],
      offerTests: []
    };

    try {
      // Test backend connectivity
      const testResponse = await fetch('http://192.168.120.133:5000/api/offers/test');
      if (testResponse.ok) {
        info.backendStatus = 'connected';
      } else {
        info.backendStatus = 'error: ' + testResponse.status;
      }
    } catch (error) {
      info.backendStatus = 'connection failed: ' + error.message;
    }

    try {
      // Fetch offers
      const offersResponse = await fetch('http://192.168.120.133:5000/api/offers');
      if (offersResponse.ok) {
        info.offers = await offersResponse.json();
      }
    } catch (error) {
      info.offers = ['Error fetching offers: ' + error.message];
    }

    try {
      // Fetch products
      const productsResponse = await fetch('http://192.168.120.133:5000/api/products');
      if (productsResponse.ok) {
        info.products = await productsResponse.json();
      }
    } catch (error) {
      info.products = ['Error fetching products: ' + error.message];
    }

    // Test offer matching
    if (info.offers.length > 0 && info.products.length > 0) {
      const testProduct = info.products[0];
      const testOffer = info.offers[0];
      
      info.offerTests.push({
        productName: testProduct.name,
        productId: testProduct._id,
        productCategory: testProduct.category,
        offerTitle: testOffer.title,
        offerApplicableProducts: testOffer.applicableProducts,
        offerApplicableCategories: testOffer.applicableCategories,
        shouldMatch: (!testOffer.applicableProducts || testOffer.applicableProducts.length === 0) && 
                    (!testOffer.applicableCategories || testOffer.applicableCategories.length === 0)
      });
    }

    setDebugInfo(info);
  };

  return (
    <div style={{ 
      position: 'fixed', 
      top: '10px', 
      right: '10px', 
      background: '#000', 
      color: '#fff', 
      padding: '15px', 
      borderRadius: '8px',
      border: '2px solid #dc2626',
      maxWidth: '400px',
      maxHeight: '600px',
      overflow: 'auto',
      zIndex: 9999,
      fontSize: '12px'
    }}>
      <h3 style={{ color: '#dc2626', margin: '0 0 10px 0' }}>🔍 Offer Debugger</h3>
      
      <div style={{ marginBottom: '10px' }}>
        <strong>Backend Status:</strong> {debugInfo.backendStatus}
      </div>
      
      <div style={{ marginBottom: '10px' }}>
        <strong>Offers Found:</strong> {debugInfo.offers.length}
        {debugInfo.offers.length > 0 && (
          <ul style={{ fontSize: '10px', margin: '5px 0', paddingLeft: '15px' }}>
            {debugInfo.offers.slice(0, 3).map((offer, index) => (
              <li key={index}>
                {offer.title} - {offer.type} - {offer.discountValue}
                {offer.isActive ? ' (Active)' : ' (Inactive)'}
              </li>
            ))}
          </ul>
        )}
      </div>
      
      <div style={{ marginBottom: '10px' }}>
        <strong>Products Found:</strong> {debugInfo.products.length}
        {debugInfo.products.length > 0 && (
          <ul style={{ fontSize: '10px', margin: '5px 0', paddingLeft: '15px' }}>
            {debugInfo.products.slice(0, 3).map((product, index) => (
              <li key={index}>
                {product.name} - ₹{product.price}
                {product.category && ` (${product.category.name})`}
              </li>
            ))}
          </ul>
        )}
      </div>
      
      {debugInfo.offerTests.length > 0 && (
        <div style={{ marginBottom: '10px' }}>
          <strong>Offer Test:</strong>
          <div style={{ fontSize: '10px' }}>
            Product: {debugInfo.offerTests[0].productName}<br/>
            Offer: {debugInfo.offerTests[0].offerTitle}<br/>
            Should Match: {debugInfo.offerTests[0].shouldMatch ? 'YES' : 'NO'}
          </div>
        </div>
      )}
      
      <button 
        onClick={runDiagnostics}
        style={{
          background: '#dc2626',
          color: 'white',
          border: 'none',
          padding: '5px 10px',
          borderRadius: '3px',
          cursor: 'pointer',
          fontSize: '11px'
        }}
      >
        Refresh
      </button>
    </div>
  );
};

export default OfferDebugger;
