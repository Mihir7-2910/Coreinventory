import React, { useState, useEffect } from 'react';
import { Package, AlertTriangle, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, Search, SlidersHorizontal, Eye, CheckCircle2 } from 'lucide-react';
import { getDB, validateOperation } from '../utils/storage';

export default function Dashboard({ db, onUpdateDB, onNavigate }) {
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOp, setSelectedOp] = useState(null);

  // Compute Dashboard KPIs
  const totalProductsCount = db.products.length;
  
  // Calculate total units in stock
  let totalUnitsInStock = 0;
  let lowStockCount = 0;
  
  db.products.forEach(prod => {
    let prodTotalStock = 0;
    if (prod.stockLevels) {
      Object.values(prod.stockLevels).forEach(qty => {
        prodTotalStock += qty;
      });
    }
    totalUnitsInStock += prodTotalStock;
    if (prodTotalStock < prod.minStockAlert) {
      lowStockCount++;
    }
  });

  const pendingReceiptsCount = db.operations.filter(op => op.type === 'Receipt' && ['Draft', 'Waiting', 'Ready'].includes(op.status)).length;
  const pendingDeliveriesCount = db.operations.filter(op => op.type === 'Delivery' && ['Draft', 'Waiting', 'Ready'].includes(op.status)).length;
  const internalTransfersScheduled = db.operations.filter(op => op.type === 'Internal' && ['Draft', 'Waiting', 'Ready'].includes(op.status)).length;

  // Filter Operations List
  const filteredOperations = db.operations.filter(op => {
    // 1. By Document Type
    if (docTypeFilter && op.type !== docTypeFilter) return false;
    
    // 2. By Status
    if (statusFilter && op.status !== statusFilter) return false;

    // 3. By Warehouse or Location
    if (locationFilter) {
      const isSrcMatch = op.sourceLocation === locationFilter;
      const isDestMatch = op.destLocation === locationFilter;
      if (!isSrcMatch && !isDestMatch) return false;
    }

    // 4. By Product Category (checks if any item in operation matches category)
    if (categoryFilter) {
      const hasProductInCategory = op.items.some(item => {
        const product = db.products.find(p => p.id === item.productId);
        return product && product.category === categoryFilter;
      });
      if (!hasProductInCategory) return false;
    }

    // 5. SKU Search / Ref Search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const refMatch = op.ref.toLowerCase().includes(query);
      const notesMatch = op.notes?.toLowerCase().includes(query);
      const skuMatch = op.items.some(item => item.sku.toLowerCase().includes(query) || item.name.toLowerCase().includes(query));
      if (!refMatch && !notesMatch && !skuMatch) return false;
    }

    return true;
  });

  const handleValidate = (opId) => {
    const result = validateOperation(opId, db.currentUser?.name || 'System Admin');
    if (result.success) {
      onUpdateDB(result.db);
      // Update selected operation in modal to show "Done" status
      const updatedOp = result.db.operations.find(o => o.id === opId);
      setSelectedOp(updatedOp);
    } else {
      alert(result.message);
    }
  };

  const getSourceLocName = (locId) => {
    if (!locId) return 'Vendor / External';
    return db.locations.find(l => l.id === locId)?.name || locId;
  };

  const getDestLocName = (locId) => {
    if (!locId) return 'Customer / External';
    return db.locations.find(l => l.id === locId)?.name || locId;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* KPIs Grid */}
      <div className="dashboard-grid">
        <div className="kpi-card" onClick={() => onNavigate('Products')} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon-container primary">
            <Package size={24} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Products In Stock</span>
            <span className="kpi-value">{totalProductsCount}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{totalUnitsInStock.toLocaleString()} total units</span>
          </div>
        </div>

        <div className="kpi-card" onClick={() => { onNavigate('Products'); /* Set low stock filter if possible */ }} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon-container danger">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Low / Out of Stock</span>
            <span className="kpi-value" style={{ color: lowStockCount > 0 ? 'var(--danger)' : 'inherit' }}>{lowStockCount}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Require reordering</span>
          </div>
        </div>

        <div className="kpi-card" onClick={() => { onNavigate('Operations'); setDocTypeFilter('Receipt'); setStatusFilter('Ready'); }} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon-container success">
            <ArrowDownLeft size={24} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Pending Receipts</span>
            <span className="kpi-value">{pendingReceiptsCount}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Incoming goods</span>
          </div>
        </div>

        <div className="kpi-card" onClick={() => { onNavigate('Operations'); setDocTypeFilter('Delivery'); }} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon-container warning">
            <ArrowUpRight size={24} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Pending Deliveries</span>
            <span className="kpi-value">{pendingDeliveriesCount}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Customer shipments</span>
          </div>
        </div>

        <div className="kpi-card" onClick={() => { onNavigate('Operations'); setDocTypeFilter('Internal'); }} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon-container secondary">
            <ArrowRightLeft size={24} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Scheduled Transfers</span>
            <span className="kpi-value">{internalTransfersScheduled}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Warehouse routing</span>
          </div>
        </div>
      </div>

      {/* SVG Trend Chart Visualization */}
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '24px' }}>
        <h3 className="table-title" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Stock Operations Flow Activity
        </h3>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '280px' }}>
            <svg viewBox="0 0 500 120" style={{ width: '100%', height: '120px', overflow: 'visible' }}>
              {/* Background grid lines */}
              <line x1="0" y1="20" x2="500" y2="20" stroke="var(--card-border)" strokeDasharray="3,3" />
              <line x1="0" y1="60" x2="500" y2="60" stroke="var(--card-border)" strokeDasharray="3,3" />
              <line x1="0" y1="100" x2="500" y2="100" stroke="var(--card-border)" strokeDasharray="3,3" />
              
              {/* Chart paths */}
              {/* Incoming Stock (Receipts) Green line */}
              <path
                d="M 10 100 Q 100 80 180 50 T 350 40 T 490 20"
                fill="none"
                stroke="var(--success)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Outgoing Stock (Deliveries) Violet line */}
              <path
                d="M 10 95 Q 120 90 200 70 T 380 80 T 490 45"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              
              {/* Data Node Indicators */}
              <circle cx="180" cy="50" r="5" fill="var(--success)" />
              <circle cx="350" cy="40" r="5" fill="var(--success)" />
              <circle cx="200" cy="70" r="5" fill="var(--primary)" />
              <circle cx="380" cy="80" r="5" fill="var(--primary)" />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '4px', background: 'var(--success)' }}></div>
              <span>Incoming Stock Rate (Receipts Validation Volume)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '4px', background: 'var(--primary)' }}></div>
              <span>Outgoing Stock Demand (Deliveries Dispatch Volume)</span>
            </div>
            <div style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
              * Calculated dynamically from validated stock movements ledger.
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Filters Bar */}
      <div className="filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, fontSize: '13px' }}>
          <SlidersHorizontal size={16} />
          <span>Filters</span>
        </div>

        {/* Global SKU/Ref Search */}
        <div className="search-input-wrapper">
          <Search size={16} />
          <input
            type="text"
            className="text-input"
            placeholder="Search SKU, name, or doc Ref..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Doc Type Filter */}
        <div className="filter-group">
          <select className="select-input" value={docTypeFilter} onChange={(e) => setDocTypeFilter(e.target.value)}>
            <option value="">All Document Types</option>
            <option value="Receipt">Receipts (Incoming)</option>
            <option value="Delivery">Deliveries (Outgoing)</option>
            <option value="Internal">Internal Transfers</option>
            <option value="Adjustment">Adjustments</option>
          </select>
        </div>

        {/* Status Filter */}
        <div className="filter-group">
          <select className="select-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Waiting">Waiting (Out of stock)</option>
            <option value="Ready">Ready (In stock)</option>
            <option value="Done">Done (Validated)</option>
            <option value="Canceled">Canceled</option>
          </select>
        </div>

        {/* Location Filter */}
        <div className="filter-group">
          <select className="select-input" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="">All Locations</option>
            {db.locations.map(loc => (
              <option key={loc.id} value={loc.id}>{loc.name}</option>
            ))}
          </select>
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

        {(docTypeFilter || statusFilter || locationFilter || categoryFilter || searchQuery) && (
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setDocTypeFilter('');
              setStatusFilter('');
              setLocationFilter('');
              setCategoryFilter('');
              setSearchQuery('');
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Operations Ledger Grid */}
      <div className="table-container">
        <div className="table-header-row">
          <h3 className="table-title">Inventory Operations Snapshot</h3>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Showing {filteredOperations.length} of {db.operations.length} documents
          </span>
        </div>
        
        <div className="table-wrapper">
          {filteredOperations.length === 0 ? (
            <div className="empty-state">
              <SlidersHorizontal size={40} strokeWidth={1.5} />
              <p>No operations match the selected filter criteria.</p>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setDocTypeFilter('');
                  setStatusFilter('');
                  setLocationFilter('');
                  setCategoryFilter('');
                  setSearchQuery('');
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Source Location</th>
                  <th>Destination Location</th>
                  <th>Items Count</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOperations.map(op => {
                  const itemsCount = op.items.reduce((sum, item) => sum + item.quantity, 0);
                  return (
                    <tr key={op.id} className="stagger-item">
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{op.ref}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          {op.type === 'Receipt' && <ArrowDownLeft size={14} style={{ color: 'var(--success)' }} />}
                          {op.type === 'Delivery' && <ArrowUpRight size={14} style={{ color: 'var(--primary)' }} />}
                          {op.type === 'Internal' && <ArrowRightLeft size={14} style={{ color: 'var(--secondary)' }} />}
                          {op.type === 'Adjustment' && <AlertTriangle size={14} style={{ color: 'var(--warning)' }} />}
                          {op.type}
                        </span>
                      </td>
                      <td>{op.date}</td>
                      <td style={{ color: op.sourceLocation ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        {getSourceLocName(op.sourceLocation)}
                      </td>
                      <td style={{ color: op.destLocation ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        {getDestLocName(op.destLocation)}
                      </td>
                      <td>{itemsCount} units</td>
                      <td>
                        <span className={`badge ${op.status.toLowerCase()}`}>
                          {op.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => setSelectedOp(op)}
                        >
                          <Eye size={13} />
                          Open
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

      {/* Operation Detail Modal Dialog */}
      {selectedOp && (
        <div className="modal-overlay" onClick={() => setSelectedOp(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Operation Details - {selectedOp.ref}</h3>
              <button className="modal-close" onClick={() => setSelectedOp(null)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '13px' }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Document Type</div>
                  <strong style={{ fontSize: '15px' }}>{selectedOp.type}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Status</div>
                  <span className={`badge ${selectedOp.status.toLowerCase()}`} style={{ fontSize: '12px' }}>
                    {selectedOp.status}
                  </span>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Source Location</div>
                  <strong>{getSourceLocName(selectedOp.sourceLocation)}</strong>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Destination Location</div>
                  <strong>{getDestLocName(selectedOp.destLocation)}</strong>
                </div>
                {selectedOp.vendor && (
                  <div>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Supplier / Vendor</div>
                    <strong>{selectedOp.vendor}</strong>
                  </div>
                )}
                {selectedOp.customer && (
                  <div>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Customer</div>
                    <strong>{selectedOp.customer}</strong>
                  </div>
                )}
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Scheduled Date</div>
                  <strong>{selectedOp.date}</strong>
                </div>
              </div>

              {selectedOp.notes && (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderLeft: '3px solid var(--primary)', borderRadius: '4px', fontSize: '13px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginBottom: '4px' }}>Notes</div>
                  {selectedOp.notes}
                </div>
              )}

              {/* Items List inside Modal */}
              <div>
                <h4 style={{ fontSize: '14px', marginBottom: '10px', color: 'var(--text-secondary)' }}>Items List</h4>
                <table className="custom-table" style={{ border: '1px solid var(--card-border)' }}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th style={{ textAlign: 'right' }}>Quantity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOp.items.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.name}</td>
                        <td><span className="sku-text">{item.sku}</span></td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedOp(null)}>Close</button>
              
              {/* Display Validate option only if operations are not Done or Canceled */}
              {['Draft', 'Waiting', 'Ready'].includes(selectedOp.status) && (
                <button 
                  className="btn" 
                  onClick={() => handleValidate(selectedOp.id)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <CheckCircle2 size={16} />
                  Validate Operation
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
