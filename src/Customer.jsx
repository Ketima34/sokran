import { useState } from 'react';

const PRODUCTS = [
  {
    id: 1,
    name: 'បង្អែមត្រសក់ស្រូវ',
    description: '1 item = 1$',
    type: 'count',
    priceLabel: '$1 per item',
    min: 1,
    step: 1,
  },
  {
    id: 2,
    name: 'ចេកឆាបក្រឡុក',
    description: '1.5g = 1$',
    type: 'weight',
    priceLabel: '1.5g = $1',
    min: 1.5,
    step: 0.5,
    gramsPerDollar: 1.5,
  },
];

function Customer() {
  const [selectedProduct, setSelectedProduct] = useState(PRODUCTS[0]);
  const [quantity, setQuantity] = useState(1);
  const [weightUnit, setWeightUnit] = useState('g');
  const [customerName, setCustomerName] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [message, setMessage] = useState('');

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    setQuantity(product.min);
    setWeightUnit('g');
    setShowPayment(false);
    setMessage('');
  };

  const getEffectiveQuantity = () => {
    if (selectedProduct.type === 'weight') {
      return weightUnit === 'kg' ? quantity * 1000 : quantity;
    }
    return quantity;
  };

  const getTotal = () => {
    if (selectedProduct.type === 'count') {
      return quantity * selectedProduct.step;
    }

    return (getEffectiveQuantity() / selectedProduct.gramsPerDollar).toFixed(2);
  };

  const handleBuy = () => {
    if (!customerName.trim()) {
      setMessage('Please enter your name before buying.');
      return;
    }

    if (quantity < selectedProduct.min) {
      setMessage(`Minimum quantity is ${selectedProduct.min}.`);
      return;
    }

    const receiptData = {
      name: customerName,
      item: selectedProduct.name,
      quantity: quantity,
      unit: selectedProduct.type === 'count' ? 'item(s)' : weightUnit,
      total: getTotal(),
    };
    setReceipt(receiptData);
    setShowPayment(true);
    setMessage('');
  };

  const handleConfirmPaid = async () => {
    try {
      // Create customer
      const customerRes = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: customerName }),
      });
      const customerData = await customerRes.json();
      if (!customerRes.ok) throw new Error(customerData.error);

      // Create order
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: customerData.id,
          items: [{ item_id: selectedProduct.id, quantity: quantity }]
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderData.error);

      setMessage('Payment confirmed! Order placed successfully.');
      setShowPayment(false);
      setReceipt(null);
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="customer-view">
      <div className="shop-grid">
        <div className="product-panel">
          <h2>Select Item</h2>
          <div className="product-list">
            {PRODUCTS.map((product) => (
              <button
                key={product.id}
                type="button"
                className={`product-card ${product.id === selectedProduct.id ? 'selected' : ''}`}
                onClick={() => handleProductSelect(product)}
              >
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <small>{product.priceLabel}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="order-panel">
          <div className="order-card">
            <h2>Place Order</h2>

            <div className="field">
              <label htmlFor="customer-name">Customer name</label>
              <input
                id="customer-name"
                type="text"
                placeholder="Enter your name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Selected item</label>
              <div className="total-value" style={{ fontSize: '1rem', fontWeight: 600 }}>
                {selectedProduct.name}
              </div>
            </div>

            <div className="item-config">
              {selectedProduct.type === 'count' ? (
                <div className="field">
                  <label htmlFor="item-quantity">How many items?</label>
                  <input
                    id="item-quantity"
                    type="number"
                    min={selectedProduct.min}
                    step={selectedProduct.step}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                </div>
              ) : (
                <>
                  <div className="field">
                    <label htmlFor="item-quantity">Weight amount</label>
                    <input
                      id="item-quantity"
                      type="number"
                      min={weightUnit === 'kg' ? 0.002 : selectedProduct.min}
                      step={selectedProduct.step}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="item-unit">Unit</label>
                    <select
                      id="item-unit"
                      value={weightUnit}
                      onChange={(e) => setWeightUnit(e.target.value)}
                    >
                      <option value="g">Gram (g)</option>
                      <option value="kg">Kilogram (kg)</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="field">
              <label>Total</label>
              <div className="total-value">${Number(getTotal()).toFixed(2)}</div>
            </div>

            <button className="primary-button" onClick={handleBuy}>Buy and Pay</button>

            {message && <div className="message">{message}</div>}

            {showPayment && receipt && (
              <div className="payment-panel">
                <h3>Receipt & Payment</h3>
                <div className="receipt-box">
                  <div className="receipt-item"><span>Name</span><strong>{receipt.name}</strong></div>
                  <div className="receipt-item"><span>Item</span><strong>{receipt.item}</strong></div>
                  <div className="receipt-item"><span>Quantity</span><strong>{receipt.quantity} {receipt.unit}</strong></div>
                  <div className="receipt-item"><span>Total</span><strong>${Number(receipt.total).toFixed(2)}</strong></div>
                  <div className="receipt-item"><span>Note</span><small>Please scan the QR and confirm payment.</small></div>
                </div>
                <div className="qr-box">
                  <div className="qr-title">ACLEDA Bank QR</div>
                  <img src="/acleda-qr.png" alt="ACLEDA QR code" className="qr-image" />
                  <p>Scan this QR code to pay.</p>
                </div>
                <button className="primary-button" onClick={handleConfirmPaid}>Confirm Payment Received</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Customer;