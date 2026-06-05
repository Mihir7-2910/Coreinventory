// Custom client-side database layer utilizing localStorage with default mock data

const DEFAULT_WAREHOUSES = [
  { id: 'wh-main', name: 'Main Warehouse', code: 'MW' },
  { id: 'wh-prod', name: 'Production Floor', code: 'PF' },
  { id: 'wh-retail', name: 'Retail Outlet', code: 'RO' }
];

const DEFAULT_LOCATIONS = [
  { id: 'loc-main-a', warehouseId: 'wh-main', name: 'Main Warehouse - Rack A', code: 'MW-RACK-A' },
  { id: 'loc-main-b', warehouseId: 'wh-main', name: 'Main Warehouse - Rack B', code: 'MW-RACK-B' },
  { id: 'loc-prod-stage', warehouseId: 'wh-prod', name: 'Production - Staging Area', code: 'PF-STAGE' },
  { id: 'loc-retail-shelf', warehouseId: 'wh-retail', name: 'Retail Outlet - Front Shelf', code: 'RO-SHELF' }
];

const DEFAULT_CATEGORIES = [
  'Raw Materials',
  'Finished Goods',
  'Components',
  'Office Supplies'
];

const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1',
    sku: 'STEEL-ROD-001',
    name: 'Steel Rods 10mm',
    category: 'Raw Materials',
    uom: 'kg',
    minStockAlert: 50,
    stockLevels: {
      'loc-main-a': 120,
      'loc-prod-stage': 20
    }
  },
  {
    id: 'prod-2',
    sku: 'CHAIR-WOOD-002',
    name: 'Ergonomic Wooden Chair',
    category: 'Finished Goods',
    uom: 'units',
    minStockAlert: 15,
    stockLevels: {
      'loc-main-b': 25,
      'loc-retail-shelf': 8
    }
  },
  {
    id: 'prod-3',
    sku: 'BOLT-HEX-003',
    name: 'Hex Head Bolt M8',
    category: 'Components',
    uom: 'units',
    minStockAlert: 500,
    stockLevels: {
      'loc-main-a': 1500,
      'loc-prod-stage': 300
    }
  },
  {
    id: 'prod-4',
    sku: 'DESK-OAK-004',
    name: 'Oak Study Desk',
    category: 'Finished Goods',
    uom: 'units',
    minStockAlert: 5,
    stockLevels: {
      'loc-main-b': 4 // Note: Total is 4, which is below minStockAlert (5)
    }
  }
];

const DEFAULT_OPERATIONS = [
  {
    id: 'op-1',
    ref: 'RC-2026-001',
    type: 'Receipt',
    vendor: 'Apex Steel Corp',
    customer: '',
    sourceLocation: '',
    destLocation: 'loc-main-a',
    date: '2026-06-01',
    status: 'Done',
    items: [
      { productId: 'prod-1', sku: 'STEEL-ROD-001', name: 'Steel Rods 10mm', quantity: 100 }
    ],
    notes: 'Initial vendor supply'
  },
  {
    id: 'op-2',
    ref: 'DO-2026-001',
    type: 'Delivery',
    vendor: '',
    customer: 'Global Builders LLC',
    sourceLocation: 'loc-main-b',
    destLocation: '',
    date: '2026-06-02',
    status: 'Done',
    items: [
      { productId: 'prod-2', sku: 'CHAIR-WOOD-002', name: 'Ergonomic Wooden Chair', quantity: 10 }
    ],
    notes: 'Customer sales order #4552'
  },
  {
    id: 'op-3',
    ref: 'IT-2026-001',
    type: 'Internal',
    vendor: '',
    customer: '',
    sourceLocation: 'loc-main-a',
    destLocation: 'loc-prod-stage',
    date: '2026-06-03',
    status: 'Done',
    items: [
      { productId: 'prod-1', sku: 'STEEL-ROD-001', name: 'Steel Rods 10mm', quantity: 30 }
    ],
    notes: 'Transfer steel rods to production line'
  },
  {
    id: 'op-4',
    ref: 'AJ-2026-001',
    type: 'Adjustment',
    vendor: '',
    customer: '',
    sourceLocation: 'loc-retail-shelf',
    destLocation: '',
    date: '2026-06-03',
    status: 'Done',
    items: [
      { productId: 'prod-2', sku: 'CHAIR-WOOD-002', name: 'Ergonomic Wooden Chair', quantity: 8, recordedQuantity: 10 }
    ],
    notes: 'Bi-weekly stock counting correction - 2 chairs damaged'
  },
  // Pending operations
  {
    id: 'op-pending-1',
    ref: 'RC-2026-002',
    type: 'Receipt',
    vendor: 'Apex Steel Corp',
    customer: '',
    sourceLocation: '',
    destLocation: 'loc-main-a',
    date: '2026-06-04',
    status: 'Ready',
    items: [
      { productId: 'prod-1', sku: 'STEEL-ROD-001', name: 'Steel Rods 10mm', quantity: 50 }
    ],
    notes: 'Incoming stock order for steel rods'
  },
  {
    id: 'op-pending-2',
    ref: 'DO-2026-002',
    type: 'Delivery',
    vendor: '',
    customer: 'Acme Retail',
    sourceLocation: 'loc-main-b',
    destLocation: '',
    date: '2026-06-05',
    status: 'Waiting', // Current stock for DESK-OAK-004 is 4, customer requested 10
    items: [
      { productId: 'prod-4', sku: 'DESK-OAK-004', name: 'Oak Study Desk', quantity: 10 }
    ],
    notes: 'Pending furniture supply'
  },
  {
    id: 'op-pending-3',
    ref: 'IT-2026-002',
    type: 'Internal',
    vendor: '',
    customer: '',
    sourceLocation: 'loc-main-a',
    destLocation: 'loc-prod-stage',
    date: '2026-06-06',
    status: 'Ready', // Source has 1500 bolts, order requests 200
    items: [
      { productId: 'prod-3', sku: 'BOLT-HEX-003', name: 'Hex Head Bolt M8', quantity: 200 }
    ],
    notes: 'Replenishing production bins'
  }
];

const DEFAULT_LEDGER = [
  {
    id: 'led-1',
    timestamp: '2026-06-01T09:30:00Z',
    productId: 'prod-1',
    sku: 'STEEL-ROD-001',
    sourceLocationId: '',
    destLocationId: 'loc-main-a',
    quantity: 100,
    type: 'Receipt',
    ref: 'RC-2026-001',
    user: 'System Admin'
  },
  {
    id: 'led-2',
    timestamp: '2026-06-02T14:15:00Z',
    productId: 'prod-2',
    sku: 'CHAIR-WOOD-002',
    sourceLocationId: 'loc-main-b',
    destLocationId: '',
    quantity: -10,
    type: 'Delivery',
    ref: 'DO-2026-001',
    user: 'System Admin'
  },
  {
    id: 'led-3',
    timestamp: '2026-06-03T10:00:00Z',
    productId: 'prod-1',
    sku: 'STEEL-ROD-001',
    sourceLocationId: 'loc-main-a',
    destLocationId: 'loc-prod-stage',
    quantity: 30, // Moves +30 to prod, -30 in source
    type: 'Internal',
    ref: 'IT-2026-001',
    user: 'System Admin'
  },
  {
    id: 'led-4',
    timestamp: '2026-06-03T16:45:00Z',
    productId: 'prod-2',
    sku: 'CHAIR-WOOD-002',
    sourceLocationId: 'loc-retail-shelf',
    destLocationId: '',
    quantity: -2,
    type: 'Adjustment',
    ref: 'AJ-2026-001',
    user: 'System Admin'
  }
];

const DEFAULT_USERS = [
  {
    email: 'admin@coreinventory.com',
    password: 'password123',
    name: 'Mihir Admin',
    role: 'Inventory Manager'
  },
  {
    email: 'staff@coreinventory.com',
    password: 'password123',
    name: 'Warehouse Operator',
    role: 'Warehouse Staff'
  }
];

export const getDB = () => {
  const db = localStorage.getItem('coreinventory_db');
  if (!db) {
    const initialDB = {
      warehouses: DEFAULT_WAREHOUSES,
      locations: DEFAULT_LOCATIONS,
      categories: DEFAULT_CATEGORIES,
      products: DEFAULT_PRODUCTS,
      operations: DEFAULT_OPERATIONS,
      ledger: DEFAULT_LEDGER,
      users: DEFAULT_USERS,
      currentUser: null
    };
    saveDB(initialDB);
    return initialDB;
  }
  return JSON.parse(db);
};

export const saveDB = (data) => {
  localStorage.setItem('coreinventory_db', JSON.stringify(data));
};

export const resetDB = () => {
  localStorage.removeItem('coreinventory_db');
  return getDB();
};

// Check if stock is available for a source location & quantity
export const checkStockAvailable = (db, productId, locationId, reqQty) => {
  const product = db.products.find(p => p.id === productId);
  if (!product) return false;
  const currentLevel = product.stockLevels[locationId] || 0;
  return currentLevel >= reqQty;
};

// Re-evaluates operations in Waiting/Ready status based on stock availability
export const updateOperationStatuses = (db) => {
  db.operations = db.operations.map(op => {
    if (op.status !== 'Draft' && op.status !== 'Waiting' && op.status !== 'Ready') {
      return op;
    }

    // Receipts are always Ready/Draft, they don't depend on source stock
    if (op.type === 'Receipt') {
      return op;
    }

    // For Delivery & Internal Transfer, verify sourceLocation has enough stock
    if (op.type === 'Delivery' || op.type === 'Internal') {
      let isAvailable = true;
      for (const item of op.items) {
        if (!checkStockAvailable(db, item.productId, op.sourceLocation, item.quantity)) {
          isAvailable = false;
          break;
        }
      }
      return {
        ...op,
        status: isAvailable ? 'Ready' : 'Waiting'
      };
    }

    return op;
  });
};

// Validates operation & updates stock levels + appends to Ledger
export const validateOperation = (opId, userName = 'System Admin') => {
  const db = getDB();
  const opIndex = db.operations.findIndex(o => o.id === opId);
  if (opIndex === -1) return { success: false, message: 'Operation not found' };

  const op = db.operations[opIndex];
  if (op.status === 'Done') return { success: false, message: 'Operation already validated' };
  if (op.status === 'Canceled') return { success: false, message: 'Operation is canceled' };

  // For Outgoing/Transfers, double check stock levels
  if (op.type === 'Delivery' || op.type === 'Internal') {
    for (const item of op.items) {
      const currentStock = db.products.find(p => p.id === item.productId)?.stockLevels[op.sourceLocation] || 0;
      if (currentStock < item.quantity) {
        return { success: false, message: `Insufficient stock for product ${item.sku} at source location.` };
      }
    }
  }

  const timestamp = new Date().toISOString();

  // Perform stock balance updates
  op.items.forEach(item => {
    const product = db.products.find(p => p.id === item.productId);
    if (!product) return;

    if (!product.stockLevels) product.stockLevels = {};

    // 1. RECEIPT: Incoming goods -> destination location stock increases
    if (op.type === 'Receipt') {
      product.stockLevels[op.destLocation] = (product.stockLevels[op.destLocation] || 0) + item.quantity;
      
      // Log to ledger
      db.ledger.unshift({
        id: `led-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp,
        productId: item.productId,
        sku: item.sku,
        sourceLocationId: '',
        destLocationId: op.destLocation,
        quantity: item.quantity,
        type: 'Receipt',
        ref: op.ref,
        user: userName
      });
    }

    // 2. DELIVERY: Outgoing goods -> source location stock decreases
    if (op.type === 'Delivery') {
      product.stockLevels[op.sourceLocation] = (product.stockLevels[op.sourceLocation] || 0) - item.quantity;

      // Log to ledger
      db.ledger.unshift({
        id: `led-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp,
        productId: item.productId,
        sku: item.sku,
        sourceLocationId: op.sourceLocation,
        destLocationId: '',
        quantity: -item.quantity,
        type: 'Delivery',
        ref: op.ref,
        user: userName
      });
    }

    // 3. INTERNAL TRANSFER: Source decreases, destination increases
    if (op.type === 'Internal') {
      product.stockLevels[op.sourceLocation] = (product.stockLevels[op.sourceLocation] || 0) - item.quantity;
      product.stockLevels[op.destLocation] = (product.stockLevels[op.destLocation] || 0) + item.quantity;

      // Log to ledger
      db.ledger.unshift({
        id: `led-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp,
        productId: item.productId,
        sku: item.sku,
        sourceLocationId: op.sourceLocation,
        destLocationId: op.destLocation,
        quantity: item.quantity,
        type: 'Internal',
        ref: op.ref,
        user: userName
      });
    }

    // 4. ADJUSTMENT: Set location stock directly to counted amount
    if (op.type === 'Adjustment') {
      const prevStock = product.stockLevels[op.sourceLocation] || 0;
      product.stockLevels[op.sourceLocation] = item.quantity;
      const difference = item.quantity - prevStock;

      // Log to ledger
      db.ledger.unshift({
        id: `led-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp,
        productId: item.productId,
        sku: item.sku,
        sourceLocationId: op.sourceLocation,
        destLocationId: '',
        quantity: difference,
        type: 'Adjustment',
        ref: op.ref,
        user: userName
      });
    }
  });

  // Mark status as Done
  op.status = 'Done';
  op.date = timestamp.split('T')[0];

  // Re-verify waiting operations
  updateOperationStatuses(db);
  saveDB(db);

  return { success: true, db };
};
