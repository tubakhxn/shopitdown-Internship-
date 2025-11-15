export default function ProductCard({ product, onCustomize }) {
  const isInStock = product.inStock !== undefined ? product.inStock : (product.stock > 0);
  return (
    <div
      style={{
        background: "#232323",
        border: "2px solid #ff4c29",
        borderRadius: "12px",
        padding: "18px 16px 16px 16px",
        margin: "8px auto",
        width: "100%",
        maxWidth: 320,
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        boxSizing: "border-box"
      }}
    >
      {/* Offer label */}
      {product.isOnOffer && product.offerText && (
        <div
          style={{
            background: "#dc2626",
            color: "#fff",
            borderRadius: "8px",
            padding: "4px 12px",
            fontWeight: "bold",
            fontSize: "1rem",
            marginBottom: "8px",
            letterSpacing: "1px",
            boxShadow: "0 2px 8px rgba(220,38,38,0.15)"
          }}
        >
          {product.offerText}
        </div>
      )}
      <img
        src={product.image}
        alt={product.name}
        style={{
          width: "100%",
          maxWidth: 300,
          height: "auto",
          aspectRatio: "4/3",
          objectFit: "cover",
          borderRadius: "8px",
          marginBottom: 12
        }}
      />
      <div style={{ fontWeight: 700, color: "#fff", fontSize: 18, marginBottom: 4 }}>
        {product.name}
      </div>
      <div style={{ color: "#bbb", fontSize: 14, marginBottom: 8 }}>
        {product.description}
      </div>
      <div style={{ color: "#ff4c29", fontWeight: 700, fontSize: 18, marginBottom: 8 }}>
        ₹{product.price}
      </div>
      {isInStock && (
        <div
          style={{
            background: "#2ecc40",
            color: "#fff",
            borderRadius: 8,
            padding: "2px 10px",
            fontSize: 13,
            marginBottom: 10,
            fontWeight: 500,
            display: "inline-block"
          }}
        >
          In Stock
        </div>
      )}
      {!isInStock && (
        <div
          style={{
            background: "#ef4444",
            color: "#fff",
            borderRadius: 8,
            padding: "2px 10px",
            fontSize: 13,
            marginBottom: 10,
            fontWeight: 500,
            display: "inline-block"
          }}
        >
          Out of Stock
        </div>
      )}
      <button
        style={{
          background: "#ff4c29",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "10px 0",
          width: "100%",
          fontWeight: 600,
          fontSize: 15,
          cursor: isInStock ? "pointer" : "not-allowed",
          marginTop: 6
        }}
        onClick={() => isInStock && onCustomize && onCustomize(product)}
        disabled={!isInStock}
      >
        Customize & Add
      </button>
    </div>
  );
}
