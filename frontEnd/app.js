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

const customerTab = document.getElementById('customer-tab');
const adminTab = document.getElementById('admin-tab');
const customerView = document.getElementById('customer-view');
const adminView = document.getElementById('admin-view');
const productList = document.getElementById('product-list');
const itemConfig = document.getElementById('item-config');
const totalDisplay = document.getElementById('total-display');
const buyButton = document.getElementById('buy-button');
const paymentPanel = document.getElementById('payment-panel');
const receiptBox = document.getElementById('receipt-box');
const confirmPaidButton = document.getElementById('confirm-paid-button');
const paymentNote = document.getElementById('payment-note');
const customerNameInput = document.getElementById('customer-name');
const paymentProofInput = document.getElementById('payment-proof');
const adminOrdersContainer = document.getElementById('admin-orders');
const adminEmpty = document.getElementById('admin-empty');
const refreshOrdersButton = document.getElementById('refresh-orders');

let selectedProducts = []; // Changed from single selectedProduct to array
let orderData = null;
let adminOrders = [];

// Handle file input display for mobile users
function handleFileInputChange(event) {
  const file = event.target.files[0];
  const label = event.target.parentElement.querySelector('label');
  
  if (file) {
    // Show selected file name
    const fileName = file.name.length > 20 ? file.name.substring(0, 17) + '...' : file.name;
    label.textContent = `Selected: ${fileName}`;
    label.style.color = 'var(--primary)';
  } else {
    label.textContent = 'Upload Payment Proof (Required)';
    label.style.color = 'initial';
  }
}

function setActiveTab(tab) {
  const customerActive = tab === 'customer';
  customerTab.classList.toggle('active', customerActive);
  adminTab.classList.toggle('active', !customerActive);
  customerView.classList.toggle('active', customerActive);
  adminView.classList.toggle('active', !customerActive);
  if (!customerActive) {
    loadAdminOrders();
  }
}

function renderProductList() {
  productList.innerHTML = PRODUCTS.map((product) => {
    const isSelected = selectedProducts.some(p => p.id === product.id);
    return `
      <div class="product-card ${isSelected ? 'selected' : ''}" data-id="${product.id}">
        <div class="product-header">
          <input type="checkbox" id="product-${product.id}" ${isSelected ? 'checked' : ''} />
          <label for="product-${product.id}" class="product-label">
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <small>${product.priceLabel}</small>
          </label>
        </div>
        ${isSelected ? renderProductQuantity(product) : ''}
      </div>
    `;
  }).join('');

  // Add event listeners for checkboxes
  productList.querySelectorAll('.product-card input[type="checkbox"]').forEach((checkbox) => {
    checkbox.addEventListener('change', (e) => {
      const productId = Number(e.target.closest('.product-card').dataset.id);
      const product = PRODUCTS.find(p => p.id === productId);

      if (e.target.checked) {
        // Add product to selection
        selectedProducts.push({
          ...product,
          quantity: product.min,
          unit: 'g'
        });
      } else {
        // Remove product from selection
        selectedProducts = selectedProducts.filter(p => p.id !== productId);
      }

      renderProductList();
      updateTotal();
      hidePaymentPanel();
    });
  });

  // Add event listeners for quantity inputs
  productList.querySelectorAll('.quantity-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const productId = Number(e.target.closest('.product-card').dataset.id);
      const productIndex = selectedProducts.findIndex(p => p.id === productId);
      if (productIndex !== -1) {
        selectedProducts[productIndex].quantity = Number(e.target.value);
        updateTotal();
        hidePaymentPanel();
      }
    });
  });

  // Add event listeners for unit selects
  productList.querySelectorAll('.unit-select').forEach((select) => {
    select.addEventListener('change', (e) => {
      const productId = Number(e.target.closest('.product-card').dataset.id);
      const productIndex = selectedProducts.findIndex(p => p.id === productId);
      if (productIndex !== -1) {
        selectedProducts[productIndex].unit = e.target.value;
        updateTotal();
        hidePaymentPanel();
      }
    });
  });
}

function renderProductQuantity(product) {
  const selectedProduct = selectedProducts.find(p => p.id === product.id);
  if (!selectedProduct) return '';

  if (product.type === 'count') {
    return `
      <div class="product-quantity">
        <label>How many items?</label>
        <input type="number" class="quantity-input" min="${product.min}" step="${product.step}" value="${selectedProduct.quantity}" />
      </div>
    `;
  } else {
    return `
      <div class="product-quantity">
        <label>Weight amount</label>
        <div class="quantity-row">
          <input type="number" class="quantity-input" min="${product.min}" step="${product.step}" value="${selectedProduct.quantity}" />
          <select class="unit-select">
            <option value="g" ${selectedProduct.unit === 'g' ? 'selected' : ''}>Gram (g)</option>
            <option value="kg" ${selectedProduct.unit === 'kg' ? 'selected' : ''}>Kilogram (kg)</option>
          </select>
        </div>
      </div>
    `;
  }
}

function updateTotal() {
  let total = 0;
  selectedProducts.forEach(product => {
    let quantity = product.quantity;
    if (product.type === 'weight' && product.unit === 'kg') {
      quantity *= 1000;
    }

    if (product.type === 'count') {
      total += quantity * product.step;
    } else {
      total += quantity / product.gramsPerDollar;
    }
  });

  totalDisplay.textContent = `$${Number(total).toFixed(2)}`;
}

function hidePaymentPanel() {
  paymentPanel.classList.add('hidden');
  paymentNote.textContent = '';
}

function showReceipt() {
  const customerName = customerNameInput.value.trim();

  let receiptItems = `<div class="receipt-item"><span>Name</span><strong>${customerName}</strong></div>`;

  selectedProducts.forEach(product => {
    let quantity = product.quantity;
    let unitLabel = product.type === 'count' ? 'item(s)' : `${quantity} ${product.unit}`;
    let itemTotal = 0;

    if (product.type === 'count') {
      itemTotal = quantity * product.step;
    } else {
      const actualQuantity = product.unit === 'kg' ? quantity * 1000 : quantity;
      itemTotal = actualQuantity / product.gramsPerDollar;
    }

    receiptItems += `
      <div class="receipt-item"><span>${product.name}</span><strong>${unitLabel} - $${Number(itemTotal).toFixed(2)}</strong></div>
    `;
  });

  const total = selectedProducts.reduce((sum, product) => {
    let quantity = product.quantity;
    if (product.type === 'weight' && product.unit === 'kg') {
      quantity *= 1000;
    }
    return sum + (product.type === 'count' ? quantity * product.step : quantity / product.gramsPerDollar);
  }, 0);

  receiptItems += `
    <div class="receipt-item"><span>Total</span><strong>$${Number(total).toFixed(2)}</strong></div>
    <div class="receipt-item"><span>Note</span><small>Please scan the QR and confirm payment.</small></div>
  `;

  receiptBox.innerHTML = receiptItems;
}

async function createCustomer(name) {
  const response = await fetch('/api/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'Failed to save customer');
  }
  return data.id;
}

async function createOrder(customerId, itemId, quantity, paymentProof) {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customer_id: customerId, item_id: itemId, quantity, payment_proof: paymentProof }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'Failed to create order');
  }
  return data;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

function displayMessage(message, isError = false) {
  paymentNote.textContent = message;
  paymentNote.style.color = isError ? '#b00020' : '#0b6631';
}

async function handleBuy() {
  const customerName = customerNameInput.value.trim();
  if (!customerName) {
    displayMessage('Please enter your name before buying.', true);
    return;
  }

  if (selectedProducts.length === 0) {
    displayMessage('Please select at least one item.', true);
    return;
  }

  // Validate quantities for all selected products
  for (const product of selectedProducts) {
    if (product.quantity < product.min) {
      displayMessage(`Minimum quantity for ${product.name} is ${product.min}.`, true);
      return;
    }
  }

  showReceipt();
  paymentPanel.classList.remove('hidden');
  paymentNote.textContent = 'After scanning the QR and paying, click Confirm Payment Received.';
}

async function handleConfirmPaid() {
  const customerName = customerNameInput.value.trim();
  const paymentFile = paymentProofInput.files[0];

  if (!paymentFile) {
    displayMessage('Please upload a payment proof image.', true);
    return;
  }

  // Validate file type
  if (!paymentFile.type.startsWith('image/')) {
    displayMessage('Please upload a valid image file.', true);
    return;
  }

  // Validate file size (max 5MB)
  if (paymentFile.size > 5 * 1024 * 1024) {
    displayMessage('Image file is too large. Please choose a smaller image (max 5MB).', true);
    return;
  }

  confirmPaidButton.disabled = true;
  displayMessage('Converting image and saving orders...');

  try {
    // Convert image to base64
    const paymentProof = await fileToBase64(paymentFile);

    const customerId = await createCustomer(customerName);

    // Create orders for each selected product
    for (const product of selectedProducts) {
      let quantity = product.quantity;
      if (product.type === 'weight' && product.unit === 'kg') {
        quantity *= 1000; // Convert kg to grams for storage
      }
      await createOrder(customerId, product.id, quantity, paymentProof);
    }

    displayMessage('Payment confirmed. Orders added to admin dashboard.');
    selectedProducts = []; // Clear selection
    renderProductList();
    updateTotal();
    paymentProofInput.value = ''; // Clear file input
    loadAdminOrders();
  } catch (error) {
    displayMessage(error.message, true);
  } finally {
    confirmPaidButton.disabled = false;
  }
}

function buildAdminOrderCard(order) {
  const card = document.createElement('article');
  card.className = 'order-card-admin';

  const createdAt = new Date(order.created_at).toLocaleString('km-KH', {
    hour12: false,
  });

  card.innerHTML = `
    <div class="order-row"><span>Customer</span><strong>${order.customer_name}</strong></div>
    <div class="order-row"><span>Item</span><strong>${order.item_name}</strong></div>
    <div class="order-row"><span>Quantity</span><strong>${order.quantity}</strong></div>
    <div class="order-row"><span>Total</span><strong>$${Number(order.total_money).toFixed(2)}</strong></div>
    <div class="order-row"><span>Received</span><strong>${createdAt}</strong></div>
    <div class="order-row"><span>Status</span><span class="order-status ${order.status || 'new'}">${(order.status || 'new').toUpperCase()}</span></div>
    ${order.payment_proof ? `<div class="order-row"><span>Payment Proof</span><div class="payment-image-container"><img src="${order.payment_proof}" alt="Payment proof" class="payment-image" /></div></div>` : ''}
  `;

  const actionRow = document.createElement('div');
  actionRow.className = 'order-actions';

  const serveButton = document.createElement('button');
  serveButton.type = 'button';
  serveButton.className = 'secondary-button';
  serveButton.textContent = 'Mark Served';
  serveButton.addEventListener('click', async () => {
    await updateOrderStatus(order.id, 'served');
  });

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'secondary-button';
  cancelButton.textContent = 'Cancel Order';
  cancelButton.addEventListener('click', async () => {
    if (!confirm('Delete this order?')) return;
    await deleteOrder(order.id);
  });

  actionRow.appendChild(serveButton);
  actionRow.appendChild(cancelButton);
  card.appendChild(actionRow);

  // Add click handler for payment image
  if (order.payment_proof) {
    const paymentImage = card.querySelector('.payment-image');
    if (paymentImage) {
      paymentImage.addEventListener('click', () => {
        openModal(order.payment_proof);
      });
    }
  }

  return card;
}

async function loadAdminOrders() {
  adminOrdersContainer.innerHTML = '<p>Loading orders...</p>';
  adminEmpty.classList.add('hidden');

  try {
    const response = await fetch('/api/orders');
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Could not load orders.');
    }

    adminOrders = data;
    adminOrdersContainer.innerHTML = '';

    if (adminOrders.length === 0) {
      adminEmpty.classList.remove('hidden');
      return;
    }

    adminOrders.forEach((order) => {
      adminOrdersContainer.appendChild(buildAdminOrderCard(order));
    });
  } catch (error) {
    adminOrdersContainer.innerHTML = `<div class="note">${error.message}</div>`;
  }
}

async function updateOrderStatus(orderId, status) {
  try {
    const response = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Could not update order.');
    }
    loadAdminOrders();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteOrder(orderId) {
  try {
    const response = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Could not delete order.');
    }
    loadAdminOrders();
  } catch (error) {
    alert(error.message);
  }
}

customerTab.addEventListener('click', () => setActiveTab('customer'));
adminTab.addEventListener('click', () => setActiveTab('admin'));
buyButton.addEventListener('click', handleBuy);
confirmPaidButton.addEventListener('click', handleConfirmPaid);
refreshOrdersButton.addEventListener('click', loadAdminOrders);

// Modal functionality
const imageModal = document.getElementById('image-modal');
const modalImage = document.getElementById('modal-image');
const closeModal = document.querySelector('.close-modal');

function openModal(imageSrc) {
  modalImage.src = imageSrc;
  imageModal.classList.remove('hidden');
}

function closeModalHandler() {
  imageModal.classList.add('hidden');
  modalImage.src = '';
}

// Event listeners for modal
closeModal.addEventListener('click', closeModalHandler);
imageModal.addEventListener('click', (e) => {
  if (e.target === imageModal) {
    closeModalHandler();
  }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !imageModal.classList.contains('hidden')) {
    closeModalHandler();
  }
});

// File input change handler for better mobile UX
paymentProofInput.addEventListener('change', handleFileInputChange);

renderProductList();
updateTotal();
