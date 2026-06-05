import React, { useState, useEffect } from 'react';
import { 
  ArrowDownLeft, ArrowUpRight, ArrowRightLeft, AlertTriangle, 
  Plus, Trash2, CheckCircle2, XCircle, Search, Calendar, User, Building, StickyNote 
} from 'lucide-react';
import { getDB, saveDB, validateOperation, checkStockAvailable, updateOperationStatuses } from '../utils/storage';

export default function Operations({ db, onUpdateDB, defaultTab = 'Receipt' }) {
  const [activeTab, setActiveTab] = useState(defaultTab); // 'Receipt' | 'Delivery' | 'Internal' | 'Adjustment'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOpId, setSelectedOpId] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // New operation creation states
  const [newOp, setNewOp] = useState({
    ref: '',
    vendor: '',
    customer: '',
    sourceLocation: '',
    destLocation: '',
    notes: '',
    items: [] // { productId, sku, name, quantity }
  });

  // Active form product-adder states
  const [currentItem, setCurrentItem] = useState({
    productId: '',
    quantity: 1
  });

  useEffect(() => {
    // Reset selection when tab changes
    setSelectedOpId(null);
    setIsCreateOpen(false);
  }, [activeTab]);

  // Set default form values based on tab
  useEffect(() => {
    if (isCreateOpen) {
      const typeCode = 
        activeTab === 'Receipt' ? 'RC' :
        activeTab === 'Delivery' ? 'DO' :
        activeTab === 'Internal' ? 'IT' : 'AJ';
      
      const newRef = `${typeCode}-${Date.now().toString().slice(-6)}`;
      
      setNewOp({
        ref: newRef,
        vendor: '',
        customer: '',
        sourceLocation: activeTab === 'Receipt' ? '' : (db.locations[0]?.id || ''),
        destLocation: activeTab === 'Delivery' ? '' : (db.locations[0]?.id || ''),
        notes: '',
        items: []
      });

      setCurrentItem({
        productId: db.products[0]?.id || '',
        quantity: 1
      });
    }
  }, [isCreateOpen, activeTab]);

  // Filter operations based on active tab & query
  const tabOperations = db.operations.filter(op => op.type === activeTab);
  
  const filteredOperations = tabOperations.filter(op => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const refMatch = op.ref.toLowerCase().includes(query);
      const partyMatch = (op.vendor || op.customer || '').toLowerCase().includes(query);
      const skuMatch = op.items.some(item => item.sku.toLowerCase().includes(query) || item.name.toLowerCase().includes(query));
      return refMatch || partyMatch || skuMatch;
    }
    return true;
  });

  // Selected Operation details
  const selectedOp = db.operations.find(o => o.id === selectedOpId) || filteredOperations[0];

  const handleAddItemToDraft = () => {
    if (!currentItem.productId || currentItem.quantity <= 0) return;
    
    const prod = db.products.find(p => p.id === currentItem.productId);
    if (!prod) return;

    // Check if product is already added in draft list
    const existingIndex = newOp.items.findIndex(i => i.productId === currentItem.productId);
    
    if (existingIndex !== -1) {
      const updatedItems = [...newOp.items];
      updatedItems[existingIndex].quantity += Number(currentItem.quantity);
      setNewOp({ ...newOp, items: updatedItems });
    } else {
      setNewOp({
        ...newOp,
        items: [...newOp.items, {
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          quantity: Number(currentItem.quantity)
        }]
      });
    }
  };

  const handleRemoveItemFromDraft = (index) => {
    const updated = newOp.items.filter((_, idx) => idx !== index);
    setNewOp({ ...newOp, items: updated });
  };

  const handleSaveOperation = (e) => {
    e.preventDefault();
    if (newOp.items.length === 0) {
      alert('Please add at least one item to the document.');
      return;
    }

    if (activeTab === 'Internal' && newOp.sourceLocation === newOp.destLocation) {
      alert('Source location and Destination location cannot be the same.');
      return;
    }

    // Set initial status based on stock availability (if outgoing/transfer)
    let status = 'Ready';
    if (activeTab === 'Delivery' || activeTab === 'Internal') {
      let stockOk = true;
      for (const item of newOp.items) {
        if (!checkStockAvailable(db, item.productId, newOp.sourceLocation, item.quantity)) {
          stockOk = false;
          break;
        }
      }
      status = stockOk ? 'Ready' : 'Waiting';
    } else if (activeTab === 'Adjustment') {
      // Adjustments have recordedQuantity fields attached to verify differences
      newOp.items = newOp.items.map(item => {
        const product = db.products.find(p => p.id === item.productId);
        const recorded = product?.stockLevels?.[newOp.sourceLocation] || 0;
        return {
          ...item,
          recordedQuantity: recorded
        };
      });
      status = 'Ready';
    }

    const newDocument = {
      id: `op-${Date.now()}`,
      ref: newOp.ref,
      type: activeTab,
      vendor: newOp.vendor,
      customer: newOp.customer,
      sourceLocation: newOp.sourceLocation,
      destLocation: newOp.destLocation,
      date: new Date().toISOString().split('T')[0],
      status,
      items: newOp.items,
      notes: newOp.notes
    };

    const updatedDB = { ...db };
    updatedDB.operations.unshift(newDocument);
    updateOperationStatuses(updatedDB);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
    
    // Select new document
    setSelectedOpId(newDocument.id);
    setIsCreateOpen(false);
  };

  const handleValidateOp = (opId) => {
    const result = validateOperation(opId, db.currentUser?.name || 'System Admin');
    if (result.success) {
      onUpdateDB(result.db);
    } else {
      alert(result.message);
    }
  };

  const handleCancelOp = (opId) => {
    const confirmCancel = window.confirm('Are you sure you want to cancel this operation? This action is permanent.');
    if (!confirmCancel) return;

    const updatedDB = { ...db };
    const idx = updatedDB.operations.findIndex(o => o.id === opId);
    if (idx !== -1) {
      updatedDB.operations[idx].status = 'Canceled';
      updateOperationStatuses(updatedDB);
      saveDB(updatedDB);
      onUpdateDB(updatedDB);
    }
  };

  const getLocName = (locId) => {
    return db.locations.find(l => l.id === locId)?.name || 'External / Outside';
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '24px', minHeight: 'calc(100vh - 150px)', alignItems: 'stretch' }}>
      
      {/* Sidebar operations switcher submenus */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button 
          className={`sidebar-item ${activeTab === 'Receipt' ? 'active' : ''}`}
          onClick={() => setActiveTab('Receipt')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <ArrowDownLeft size={16} />
          <span>Receipts</span>
        </button>
        
        <button 
          className={`sidebar-item ${activeTab === 'Delivery' ? 'active' : ''}`}
          onClick={() => setActiveTab('Delivery')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <ArrowUpRight size={16} />
          <span>Deliveries</span>
        </button>

        <button 
          className={`sidebar-item ${activeTab === 'Internal' ? 'active' : ''}`}
          onClick={() => setActiveTab('Internal')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <ArrowRightLeft size={16} />
          <span>Internal Transfers</span>
        </button>

        <button 
          className={`sidebar-item ${activeTab === 'Adjustment' ? 'active' : ''}`}
          onClick={() => setActiveTab('Adjustment')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <AlertTriangle size={16} />
          <span>Adjustments</span>
        </button>
      </div>

      {/* Main Operations panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '20px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        
        {/* Left column: List of operations of activeTab */}
        <div style={{ borderRight: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', height: '650px' }}>
          <div style={{ padding: '16px', borderBottom: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>{activeTab}s</h3>
              <button 
                className="btn btn-sm" 
                style={{ padding: '6px 10px' }}
                onClick={() => setIsCreateOpen(true)}
              >
                <Plus size={14} />
                New
              </button>
            </div>
            <div className="search-input-wrapper">
              <Search size={14} />
              <input
                type="text"
                className="text-input"
                style={{ padding: '6px 12px 6px 32px', fontSize: '12px' }}
                placeholder={`Search ${activeTab.toLowerCase()}s...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredOperations.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px 16px' }}>
                <StickyNote size={24} />
                <p style={{ fontSize: '12px' }}>No documents found.</p>
              </div>
            ) : (
              filteredOperations.map(op => (
                <div 
                  key={op.id}
                  className="stagger-item"
                  onClick={() => { setSelectedOpId(op.id); setIsCreateOpen(false); }}
                  style={{
                    padding: '16px',
                    borderBottom: '1px solid var(--card-border)',
                    cursor: 'pointer',
                    background: selectedOp?.id === op.id ? 'var(--primary-glow)' : 'transparent',
                    borderLeft: selectedOp?.id === op.id ? '3px solid var(--primary)' : '3px solid transparent',
                    transition: 'background 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, fontSize: '13px' }}>{op.ref}</span>
                    <span className={`badge ${op.status.toLowerCase()}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                      {op.status}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)' }}>
                    <span>{op.date}</span>
                    <span>{op.items.length} unique items</span>
                  </div>
                  {(op.vendor || op.customer) && (
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {op.vendor || op.customer}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right column: Document Details / Creation view */}
        <div style={{ padding: '24px', overflowY: 'auto', height: '650px' }}>
          
          {isCreateOpen ? (
            /* Creation Form */
            <form onSubmit={handleSaveOperation} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--card-border)', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Create New {activeTab}</h3>
                <span className="sku-text" style={{ fontSize: '14px' }}>Draft: {newOp.ref}</span>
              </div>

              {/* Conditional Inputs based on activeTab */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {activeTab === 'Receipt' && (
                  <div className="form-group">
                    <label>Supplier / Vendor *</label>
                    <div className="input-container">
                      <Building size={16} />
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Apex Steel Corp"
                        value={newOp.vendor}
                        onChange={(e) => setNewOp({ ...newOp, vendor: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'Delivery' && (
                  <div className="form-group">
                    <label>Customer / Recipient *</label>
                    <div className="input-container">
                      <User size={16} />
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Global Builders LLC"
                        value={newOp.customer}
                        onChange={(e) => setNewOp({ ...newOp, customer: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                )}

                {/* Source Location */}
                {['Delivery', 'Internal', 'Adjustment'].includes(activeTab) && (
                  <div className="form-group">
                    <label>
                      {activeTab === 'Adjustment' ? 'Stock Location to Verify *' : 'Source Location *'}
                    </label>
                    <select
                      className="select-input"
                      value={newOp.sourceLocation}
                      onChange={(e) => setNewOp({ ...newOp, sourceLocation: e.target.value })}
                    >
                      {db.locations.map(loc => (
                        <option key={loc.id} value={loc.id}>{loc.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Destination Location */}
                {['Receipt', 'Internal'].includes(activeTab) && (
                  <div className="form-group">
                    <label>Destination Location *</label>
                    <select
                      className="select-input"
                      value={newOp.destLocation}
                      onChange={(e) => setNewOp({ ...newOp, destLocation: e.target.value })}
                    >
                      {db.locations.map(loc => (
                        <option key={loc.id} value={loc.id}>{loc.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Operation Notes (Optional)</label>
                <textarea
                  className="form-input"
                  style={{ minHeight: '60px', paddingLeft: '14px', resize: 'vertical' }}
                  placeholder="Details about logistics, references, serial numbers..."
                  value={newOp.notes}
                  onChange={(e) => setNewOp({ ...newOp, notes: e.target.value })}
                />
              </div>

              {/* Multi-Item Adder section */}
              <div style={{ border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '16px', background: 'rgba(255,255,255,0.01)' }}>
                <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  {activeTab === 'Adjustment' ? 'Verify Product Count' : 'Add Products to Order'}
                </h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '12px', alignItems: 'end' }}>
                  <div className="form-group">
                    <label>Select SKU / Product</label>
                    <select
                      className="select-input"
                      value={currentItem.productId}
                      onChange={(e) => setCurrentItem({ ...currentItem, productId: e.target.value })}
                    >
                      {db.products.map(p => (
                        <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>{activeTab === 'Adjustment' ? 'Physical Count' : 'Quantity'}</label>
                    <input
                      type="number"
                      className="form-input"
                      style={{ paddingLeft: '14px' }}
                      min="1"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: Number(e.target.value) })}
                    />
                  </div>

                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={handleAddItemToDraft}
                    style={{ height: '40px' }}
                  >
                    Add
                  </button>
                </div>

                {/* Added Items table inside draft form */}
                {newOp.items.length > 0 && (
                  <table className="custom-table" style={{ marginTop: '16px', border: '1px solid var(--card-border)' }}>
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Product Name</th>
                        <th style={{ textAlign: 'right' }}>
                          {activeTab === 'Adjustment' ? 'Counted Balance' : 'Qty'}
                        </th>
                        <th style={{ width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {newOp.items.map((item, index) => (
                        <tr key={index}>
                          <td><span className="sku-text">{item.sku}</span></td>
                          <td>{item.name}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{item.quantity}</td>
                          <td>
                            <button 
                              type="button" 
                              onClick={() => handleRemoveItemFromDraft(index)}
                              style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>Cancel</button>
                <button type="submit" className="btn">Save Draft Document</button>
              </div>
            </form>
          ) : selectedOp ? (
            /* Selected Document Details */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--card-border)', paddingBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {selectedOp.ref}
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                    <Calendar size={12} /> Created: {selectedOp.date}
                  </span>
                </div>
                <span className={`badge ${selectedOp.status.toLowerCase()}`} style={{ fontSize: '12px', padding: '6px 12px' }}>
                  {selectedOp.status}
                </span>
              </div>

              {/* Location Summary Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', marginBottom: '6px' }}>
                    {selectedOp.type === 'Receipt' ? 'Vendor Partner' : (selectedOp.type === 'Adjustment' ? 'Adjustment Location' : 'Source Location')}
                  </div>
                  <strong style={{ fontSize: '14px' }}>
                    {selectedOp.type === 'Receipt' ? selectedOp.vendor : getLocName(selectedOp.sourceLocation)}
                  </strong>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', marginBottom: '6px' }}>
                    {selectedOp.type === 'Delivery' ? 'Customer Recipient' : (selectedOp.type === 'Adjustment' ? 'Variance Ledger' : 'Destination Location')}
                  </div>
                  <strong style={{ fontSize: '14px' }}>
                    {selectedOp.type === 'Delivery' ? selectedOp.customer : (selectedOp.type === 'Adjustment' ? 'Audit Counts' : getLocName(selectedOp.destLocation))}
                  </strong>
                </div>
              </div>

              {selectedOp.notes && (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '14px', borderRadius: 'var(--radius-md)', borderLeft: '3px solid var(--primary)', fontSize: '13px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Notes</div>
                  {selectedOp.notes}
                </div>
              )}

              {/* Items List Table */}
              <div>
                <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '10px' }}>Document Lines</h4>
                <table className="custom-table" style={{ border: '1px solid var(--card-border)' }}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      {selectedOp.type === 'Adjustment' && <th style={{ textAlign: 'right' }}>Recorded</th>}
                      <th style={{ textAlign: 'right' }}>
                        {selectedOp.type === 'Adjustment' ? 'Physical Count' : 'Ordered Qty'}
                      </th>
                      {selectedOp.type === 'Adjustment' && <th style={{ textAlign: 'right' }}>Variance</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOp.items.map((item, index) => {
                      const variance = selectedOp.type === 'Adjustment' ? (item.quantity - (item.recordedQuantity || 0)) : 0;
                      return (
                        <tr key={index}>
                          <td>{item.name}</td>
                          <td><span className="sku-text">{item.sku}</span></td>
                          {selectedOp.type === 'Adjustment' && (
                            <td style={{ textAlign: 'right' }}>{item.recordedQuantity || 0}</td>
                          )}
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{item.quantity}</td>
                          {selectedOp.type === 'Adjustment' && (
                            <td style={{ textAlign: 'right', fontWeight: 700 }} className={`ledger-qty ${variance >= 0 ? 'add' : 'sub'}`}>
                              {variance >= 0 ? `+${variance}` : variance}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Operations Validation Panel */}
              {['Draft', 'Waiting', 'Ready'].includes(selectedOp.status) && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid var(--card-border)', paddingTop: '20px', marginTop: '10px' }}>
                  <button 
                    className="btn btn-secondary btn-danger" 
                    onClick={() => handleCancelOp(selectedOp.id)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <XCircle size={16} />
                    Cancel Order
                  </button>

                  <button 
                    className="btn" 
                    onClick={() => handleValidateOp(selectedOp.id)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <CheckCircle2 size={16} />
                    Validate & Post Stock
                  </button>
                </div>
              )}

              {selectedOp.status === 'Done' && (
                <div style={{ color: 'var(--success)', background: 'var(--success-glow)', border: '1px solid var(--success)', padding: '14px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                  <CheckCircle2 size={18} />
                  <span>This document has been validated. Physical stock levels and ledgers have been updated.</span>
                </div>
              )}

              {selectedOp.status === 'Canceled' && (
                <div style={{ color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--card-border)', padding: '14px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                  <XCircle size={18} />
                  <span>This document was canceled. No ledger logs were posted.</span>
                </div>
              )}

            </div>
          ) : (
            <div className="empty-state" style={{ height: '100%' }}>
              <StickyNote size={48} strokeWidth={1.5} />
              <p>Select an operation document from the list to view its details or create a new transaction.</p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
