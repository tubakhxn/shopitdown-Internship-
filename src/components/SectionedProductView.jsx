import ProductCard from './ProductCard';

export default function SectionedProductView({ title, products, onProductSelect }) {
  return (
    <div>
      <h2>{title}</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {products.map(p => <ProductCard key={p.id} product={p} onClick={onProductSelect} />)}
      </div>
    </div>
  );
}
