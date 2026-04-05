# Shop App Setup Instructions

## Current Setup (Frontend + In-Memory Database)

The app is currently running with:
- **Frontend**: HTML/CSS/JavaScript in the `frontend/` folder
- **Backend**: Node.js/Express with in-memory data storage (no MySQL required)
- **Features**: Customer ordering with MULTIPLE ITEMS, admin dashboard, QR payment integration

## Running the App

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   node server.js
   ```

3. Open http://localhost:8888 in your browser

## Features
- **Customer Side**:
  - Select multiple items using checkboxes
  - Set quantity for each selected item
  - Enter name and see combined total
  - Receipt shows all items with individual prices
  - Pay with ACLEDA QR PNG
- **Admin Side**: View orders after payment, mark as served, cancel orders
- **Items**: បង្អែមត្រសក់ស្រូវ ($1 each), ចេកឆាបក្រឡុក ($1 per 1.5g)
- **Data Storage**: In-memory (resets on server restart)

## How to Use Multi-Item Ordering:
1. **Check boxes** next to items you want to buy
2. **Set quantities** for each selected item (appears below each checked item)
3. **Enter customer name**
4. **Click "Buy and Pay"** to see receipt with all items
5. **Scan QR and confirm payment** - creates separate orders for each item

## Database Setup (Optional - for persistent data)

To use MySQL instead of in-memory storage:

1. Install MySQL
2. Create database: `CREATE DATABASE shop_db;`
3. Run setup script: `mysql -u root -p shop_db < database-setup.sql`
4. Uncomment database code in `server.js`
5. Comment out in-memory routes in `server.js`

## Notes
- QR code: `frontend/acleda-qr.png`
- Orders saved only after payment confirmation
- Each selected item creates a separate order record
- Admin can mark orders as served or cancel them
