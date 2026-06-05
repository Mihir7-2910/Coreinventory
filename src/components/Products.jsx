import React, { useState } from 'react';
import { Plus, Search, Filter, AlertTriangle, Layers, Edit, Eye, ShieldAlert, Settings } from 'lucide-react';
import { getDB, saveDB } from '../utils/storage';

export default function Products({ db, onUpdateDB }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    uom: 'units',
    minStockAlert: 10,
    initialStock: 0,
    initialLocation: ''
  });

  const [editFormData, setEditFormData] = useState({
    id: '',
    name: '',
    sku: '',
    category: '',
    uom: 'units',
    minStockAlert: 10
  });

  const getProductTotalStock = (product) => {
    if (!product.stockLevels) return 0;
    return Object.values(product.stockLevels).reduce((sum, qty) => sum + qty, 0);
  };

  // Filtered products list
  const filteredProducts = db.products.filter(prod => {
    const totalStock = getProductTotalStock(prod);
    
    // 1. Search Query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const nameMatch = prod.name.toLowerCase().includes(query);
      const skuMatch = prod.sku.toLowerCase().includes(query);
      if (!nameMatch && !skuMatch) return false;
    }

    // 2. Category Filter
    if (categoryFilter && prod.category !== categoryFilter) return false;

    // 3. Stock Status Filter
    if (stockStatusFilter) {
      if (stockStatusFilter === 'low' && totalStock >= prod.minStockAlert) return false;
      if (stockStatusFilter === 'out' && totalStock > 0) return false;
      if (stockStatusFilter === 'in' && totalStock === 0) return false;
    }

    return true;
  });

  const handleCreateProduct = (e) => {
    e.preventDefault();
    
    // Validations
    if (!formData.name || !formData.sku || !formData.category) {
      alert('Please fill in all required fields.');
      return;
    }

    const skuUpper = formData.sku.toUpperCase();
    const exists = db.products.some(p => p.sku === skuUpper);
    if (exists) {
      alert(`A product with SKU "${skuUpper}" already exists.`);
      return;
    }

    const newProdId = `prod-${Date.now()}`;
    const newProduct = {
      id: newProdId,
      name: formData.name,
      sku: skuUpper,
      category: formData.category,
      uom: formData.uom,
      minStockAlert: Number(formData.minStockAlert),
      stockLevels: {}
    };

    const updatedDB = { ...db };

    // Handle optional initial stock setup
    if (formData.initialStock > 0 && formData.initialLocation) {
      newProduct.stockLevels[formData.initialLocation] = Number(formData.initialStock);

      // Log initial stock load to Ledger
      updatedDB.ledger.unshift({
        id: `led-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        productId: newProdId,
        sku: skuUpper,
        sourceLocationId: '',
        destLocationId: formData.initialLocation,
        quantity: Number(formData.initialStock),
        type: 'Adjustment',
        ref: 'INITIAL-STOCK',
        user: db.currentUser?.name || 'System Admin'
      });
    }

    updatedDB.products.push(newProduct);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
    
    // Reset Form & Close Modal
    setFormData({
      name: '',
      sku: '',
      category: db.categories[0] || '',
      uom: 'units',
      minStockAlert: 10,
      initialStock: 0,
      initialLocation: db.locations[0]?.id || ''
    });
    setIsCreateModalOpen(false);
  };

  const handleEditProduct = (e) => {
    e.preventDefault();
    
    const productIndex = db.products.findIndex(p => p.id === editFormData.id);
    if (productIndex === -1) return;

    const updatedDB = { ...db };
    const oldProduct = updatedDB.products[productIndex];
    
    // Update fields
    updatedDB.products[productIndex] = {
      ...oldProduct,
      name: editFormData.name,
      category: editFormData.category,
      uom: editFormData.uom,
      minStockAlert: Number(editFormData.minStockAlert)
    };

    saveDB(updatedDB);
    onUpdateDB(updatedDB);
    setIsEditModalOpen(false);
    setSelectedProduct(updatedDB.products[productIndex]); // Update selected view
  };

  const getLocationName = (locId) => {
    return db.locations.find(l => l.id === locId)?.name || locId;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top Filter and Actions Row */}
      <div className="filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, fontSize: '13px' }}>
          <Filter size={16} />
          <span>Product Controls</span>
        </div>

        {/* Search */}
        <div className="search-input-wrapper">
          <Search size={16} />
          <input
            type="text"
            className="text-input"
            placeholder="Search SKU or product name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Category Filter */}
        <div className="filter-group">
          <select className="select-input" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {db.categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Stock Alert Filter */}
        <div className="filter-group">
          <select className="select-input" value={stockStatusFilter} onChange={(e) => setStockStatusFilter(e.target.value)}>
            <option value="">All Stock Levels</option>
            <option value="in">In Stock (Active)</option>
            <option value="low">Low Stock Alerts</option>
            <option value="out">Out of Stock (Zero Balance)</option>
          </select>
        </div>

        {/* Create Button */}
        <button 
          className="btn" 
          onClick={() => {
            setFormData({
              name: '',
              sku: '',
              category: db.categories[0] || 'Raw Materials',
              uom: 'units',
              minStockAlert: 10,
              initialStock: 0,
              initialLocation: db.locations[0]?.id || ''
            });
            setIsCreateModalOpen(true);
          }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Plus size={16} />
          Create Product
        </button>
      </div>

      {/* Product Catalog Grid */}
      <div className="table-container">
        <div className="table-header-row">
          <h3 className="table-title">Product SKU Catalog</h3>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Showing {filteredProducts.length} of {db.products.length} products
          </span>
        </div>

        <div className="table-wrapper">
          {filteredProducts.length === 0 ? (
            <div className="empty-state">
              <Layers size={40} strokeWidth={1.5} />
              <p>No products match your search or filter criteria.</p>
            </div>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>SKU / Code</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>UoM</th>
                  <th>Reordering Min</th>
                  <th>Stock Balance</th>
                  <th>Alert Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(prod => {
                  const totalStock = getProductTotalStock(prod);
                  const isLowStock = totalStock < prod.minStockAlert;
                  
                  return (
                    <tr key={prod.id} className={`stagger-item ${isLowStock ? 'low-stock-alert-row' : ''}`}>
                      <td>
                        <span className="sku-text">{prod.sku}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{prod.name}</td>
                      <td>{prod.category}</td>
                      <td>{prod.uom}</td>
                      <td>{prod.minStockAlert} {prod.uom}</td>
                      <td style={{ fontWeight: 700 }}>
                        <span style={{ color: totalStock === 0 ? 'var(--danger)' : (isLowStock ? 'var(--warning)' : 'inherit') }}>
                          {totalStock.toLocaleString()}
                        </span>
                      </td>
                      <td>
                        {totalStock === 0 ? (
                          <span className="badge canceled">Out of Stock</span>
                        ) : (
                          isLowStock ? (
                            <span className="low-stock-badge-inline">
                              <AlertTriangle size={12} />
                              Low Stock
                            </span>
                          ) : (
                            <span className="badge done">Optimal</span>
                          )
                        )}
                      </td>
                      <td style={{ textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button 
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => setSelectedProduct(prod)}
                        >
                          <Eye size={13} />
                          Details
                        </button>
                        <button 
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => {
                            setEditFormData({
                              id: prod.id,
                              name: prod.name,
                              sku: prod.sku,
                              category: prod.category,
                              uom: prod.uom,
                              minStockAlert: prod.minStockAlert
                            });
                            setIsEditModalOpen(true);
                          }}
                        >
                          <Edit size={13} />
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Product Details: {selectedProduct.name}</h3>
              <button className="modal-close" onClick={() => setSelectedProduct(null)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Profile summary */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--card-border)' }}>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>SKU Code</div>
                  <strong style={{ fontSize: '16px' }} className="sku-text">{selectedProduct.sku}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Category</div>
                  <strong>{selectedProduct.category}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Unit of Measure</div>
                  <strong>{selectedProduct.uom}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)' }}>Reordering Rule Alert Min</div>
                  <strong>{selectedProduct.minStockAlert} {selectedProduct.uom}</strong>
                </div>
              </div>

              {/* Stock availability per Location */}
              <div>
                <h4 style={{ fontSize: '14px', marginBottom: '10px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={16} />
                  Stock Availability per Storage Location
                </h4>
                <table className="custom-table" style={{ border: '1px solid var(--card-border)' }}>
                  <thead>
                    <tr>
                      <th>Storage Location</th>
                      <th>Location SKU Code</th>
                      <th style={{ textAlign: 'right' }}>Stock Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.locations.map(loc => {
                      const stock = selectedProduct.stockLevels?.[loc.id] || 0;
                      return (
                        <tr key={loc.id}>
                          <td>{loc.name}</td>
                          <td><span className="sku-text">{loc.code}</span></td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: stock === 0 ? 'var(--text-muted)' : 'inherit' }}>
                            {stock} {selectedProduct.uom}
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ background: 'rgba(255,255,255,0.02)', fontWeight: 'bold' }}>
                      <td colSpan={2}>Total Available Stock</td>
                      <td style={{ textAlign: 'right', color: 'var(--primary)' }}>
                        {getProductTotalStock(selectedProduct)} {selectedProduct.uom}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Ledger history for this product */}
              <div>
                <h4 style={{ fontSize: '14px', marginBottom: '10px', color: 'var(--text-secondary)' }}>
                  Recent Movements Ledger (Audit Trail)
                </h4>
                <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-sm)' }}>
                  <table className="custom-table" style={{ fontSize: '12px' }}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Ref</th>
                        <th>Type</th>
                        <th style={{ textAlign: 'right' }}>Qty Shift</th>
                      </tr>
                    </thead>
                    <tbody>
                      {db.ledger
                        .filter(l => l.productId === selectedProduct.id)
                        .slice(0, 5)
                        .map(led => (
                          <tr key={led.id}>
                            <td>{led.timestamp.split('T')[0]}</td>
                            <td>{led.ref}</td>
                            <td>{led.type}</td>
                            <td style={{ textAlign: 'right' }} className={`ledger-qty ${led.quantity > 0 ? 'add' : 'sub'}`}>
                              {led.quantity > 0 ? `+${led.quantity}` : led.quantity}
                            </td>
                          </tr>
                        ))}
                      {db.ledger.filter(l => l.productId === selectedProduct.id).length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                            No logged movements for this SKU.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
            
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedProduct(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Product Modal */}
      {isCreateModalOpen && (
        <div className="modal-overlay" onClick={() => setIsCreateModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Product SKU</h3>
              <button className="modal-close" onClick={() => setIsCreateModalOpen(false)}>✕</button>
            </div>
            
            <form onSubmit={handleCreateProduct}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    style={{ paddingLeft: '14px' }}
                    placeholder="e.g. Copper Tubing 1/2 inch"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label>SKU Code / Ref *</label>
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '14px' }}
                      placeholder="COPPER-TUBE-001"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Product Category *</label>
                    <select
                      className="select-input"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      {db.categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label>Unit of Measure (UoM)</label>
                    <select
                      className="select-input"
                      value={formData.uom}
                      onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                    >
                      <option value="units">units</option>
                      <option value="kg">kg</option>
                      <option value="meters">meters</option>
                      <option value="liters">liters</option>
                      <option value="boxes">boxes</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Min Reorder Threshold Level</label>
                    <input
                      type="number"
                      className="form-input"
                      style={{ paddingLeft: '14px' }}
                      value={formData.minStockAlert}
                      onChange={(e) => setFormData({ ...formData, minStockAlert: e.target.value })}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '16px', marginTop: '8px' }}>
                  <h4 style={{ fontSize: '13px', marginBottom: '10px', color: 'var(--text-secondary)' }}>
                    Initial Stock Level Setup (Optional)
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label>Opening Inventory Balance</label>
                      <input
                        type="number"
                        className="form-input"
                        style={{ paddingLeft: '14px' }}
                        placeholder="0"
                        value={formData.initialStock}
                        onChange={(e) => setFormData({ ...formData, initialStock: e.target.value })}
                        min="0"
                      />
                    </div>

                    <div className="form-group">
                      <label>Target Warehouse Location</label>
                      <select
                        className="select-input"
                        value={formData.initialLocation}
                        onChange={(e) => setFormData({ ...formData, initialLocation: e.target.value })}
                        disabled={formData.initialStock <= 0}
                      >
                        {db.locations.map(loc => (
                          <option key={loc.id} value={loc.id}>{loc.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn">Create Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {isEditModalOpen && (
        <div className="modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Product Rule: {editFormData.sku}</h3>
              <button className="modal-close" onClick={() => setIsEditModalOpen(false)}>✕</button>
            </div>
            
            <form onSubmit={handleEditProduct}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    style={{ paddingLeft: '14px' }}
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label>Category *</label>
                    <select
                      className="select-input"
                      value={editFormData.category}
                      onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    >
                      {db.categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Unit of Measure (UoM)</label>
                    <select
                      className="select-input"
                      value={editFormData.uom}
                      onChange={(e) => setEditFormData({ ...editFormData, uom: e.target.value })}
                    >
                      <option value="units">units</option>
                      <option value="kg">kg</option>
                      <option value="meters">meters</option>
                      <option value="liters">liters</option>
                      <option value="boxes">boxes</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Min Reorder Threshold Level *</label>
                  <input
                    type="number"
                    className="form-input"
                    style={{ paddingLeft: '14px' }}
                    value={editFormData.minStockAlert}
                    onChange={(e) => setEditFormData({ ...editFormData, minStockAlert: e.target.value })}
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
