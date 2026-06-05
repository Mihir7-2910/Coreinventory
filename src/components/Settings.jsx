import React, { useState } from 'react';
import { Home, Layers, Plus, Trash2, ShieldCheck, MapPin } from 'lucide-react';
import { saveDB } from '../utils/storage';

export default function Settings({ db, onUpdateDB }) {
  const [activeSubTab, setActiveSubTab] = useState('warehouses'); // 'warehouses' | 'locations' | 'categories'

  // Forms states
  const [newWh, setNewWh] = useState({ name: '', code: '' });
  const [newLoc, setNewLoc] = useState({ name: '', code: '', warehouseId: db.warehouses[0]?.id || '' });
  const [newCat, setNewCat] = useState('');

  const handleAddWarehouse = (e) => {
    e.preventDefault();
    if (!newWh.name || !newWh.code) return;

    const codeUpper = newWh.code.toUpperCase();
    const exists = db.warehouses.some(w => w.code === codeUpper || w.name.toLowerCase() === newWh.name.toLowerCase());
    
    if (exists) {
      alert('A warehouse with this name or code already exists.');
      return;
    }

    const newWarehouse = {
      id: `wh-${Date.now()}`,
      name: newWh.name,
      code: codeUpper
    };

    const updatedDB = { ...db };
    updatedDB.warehouses.push(newWarehouse);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
    setNewWh({ name: '', code: '' });
  };

  const handleAddLocation = (e) => {
    e.preventDefault();
    if (!newLoc.name || !newLoc.code || !newLoc.warehouseId) return;

    const codeUpper = newLoc.code.toUpperCase();
    const exists = db.locations.some(l => l.code === codeUpper);
    if (exists) {
      alert(`A location with SKU code "${codeUpper}" already exists.`);
      return;
    }

    const newLocation = {
      id: `loc-${Date.now()}`,
      warehouseId: newLoc.warehouseId,
      name: newLoc.name,
      code: codeUpper
    };

    const updatedDB = { ...db };
    updatedDB.locations.push(newLocation);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
    setNewLoc({ name: '', code: '', warehouseId: db.warehouses[0]?.id || '' });
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCat.trim()) return;

    const catTrimmed = newCat.trim();
    const exists = db.categories.some(c => c.toLowerCase() === catTrimmed.toLowerCase());
    if (exists) {
      alert('Category already exists.');
      return;
    }

    const updatedDB = { ...db };
    updatedDB.categories.push(catTrimmed);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
    setNewCat('');
  };

  const handleDeleteCategory = (catToDelete) => {
    // Check if category is used by any product
    const isUsed = db.products.some(p => p.category === catToDelete);
    if (isUsed) {
      alert(`Cannot delete category "${catToDelete}". It is currently assigned to one or more products.`);
      return;
    }

    const confirmDel = window.confirm(`Delete category "${catToDelete}"?`);
    if (!confirmDel) return;

    const updatedDB = { ...db };
    updatedDB.categories = updatedDB.categories.filter(c => c !== catToDelete);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
  };

  const handleDeleteLocation = (locId, locName) => {
    // Check if location has stock balances
    const hasBalances = db.products.some(prod => (prod.stockLevels?.[locId] || 0) > 0);
    if (hasBalances) {
      alert(`Cannot delete location "${locName}". There is active stock stored in this location.`);
      return;
    }

    const confirmDel = window.confirm(`Are you sure you want to delete storage location "${locName}"?`);
    if (!confirmDel) return;

    const updatedDB = { ...db };
    updatedDB.locations = updatedDB.locations.filter(l => l.id !== locId);
    saveDB(updatedDB);
    onUpdateDB(updatedDB);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '24px', minHeight: 'calc(100vh - 150px)', alignItems: 'stretch' }}>
      
      {/* Settings Navigation Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button 
          className={`sidebar-item ${activeSubTab === 'warehouses' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('warehouses')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <Home size={16} />
          <span>Warehouses</span>
        </button>
        
        <button 
          className={`sidebar-item ${activeSubTab === 'locations' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('locations')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <MapPin size={16} />
          <span>Storage Locations</span>
        </button>

        <button 
          className={`sidebar-item ${activeSubTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('categories')}
          style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
        >
          <Layers size={16} />
          <span>Product Categories</span>
        </button>
      </div>

      {/* Main Settings Panel Content */}
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        
        {activeSubTab === 'warehouses' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ borderBottom: '1px solid var(--card-border)', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Warehouse Management</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Define structural business units like regional hubs, storerooms, or staging locations.
              </p>
            </div>

            {/* Create Warehouse Form */}
            <form onSubmit={handleAddWarehouse} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '12px', alignItems: 'end', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
              <div className="form-group">
                <label>Warehouse Name *</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '14px' }}
                  placeholder="e.g. Central distribution Hub"
                  value={newWh.name}
                  onChange={(e) => setNewWh({ ...newWh, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Code (2-3 chars) *</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '14px' }}
                  placeholder="CDH"
                  value={newWh.code}
                  onChange={(e) => setNewWh({ ...newWh, code: e.target.value })}
                  maxLength={5}
                  required
                />
              </div>

              <button type="submit" className="btn" style={{ height: '40px' }}>
                <Plus size={16} /> Add Warehouse
              </button>
            </form>

            {/* List Warehouses */}
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Warehouse Name</th>
                    <th>Ref Code</th>
                    <th>Linked Locations</th>
                  </tr>
                </thead>
                <tbody>
                  {db.warehouses.map(wh => {
                    const linkedLocCount = db.locations.filter(l => l.warehouseId === wh.id).length;
                    return (
                      <tr key={wh.id}>
                        <td style={{ fontWeight: 600 }}>{wh.name}</td>
                        <td><span className="sku-text">{wh.code}</span></td>
                        <td>{linkedLocCount} locations</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeSubTab === 'locations' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ borderBottom: '1px solid var(--card-border)', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Storage Location Zones</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Specify physical shelves, production staging tracks, or specific aisles within your warehouses.
              </p>
            </div>

            {/* Create Location Form */}
            <form onSubmit={handleAddLocation} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '12px', alignItems: 'end', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
              <div className="form-group">
                <label>Location Shelf Name *</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '14px' }}
                  placeholder="e.g. Rack A - Shelf 2"
                  value={newLoc.name}
                  onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Aisle Code SKU (Unique) *</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '14px' }}
                  placeholder="MW-RACK-A2"
                  value={newLoc.code}
                  onChange={(e) => setNewLoc({ ...newLoc, code: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Parent Warehouse *</label>
                <select 
                  className="select-input"
                  value={newLoc.warehouseId}
                  onChange={(e) => setNewLoc({ ...newLoc, warehouseId: e.target.value })}
                >
                  {db.warehouses.map(wh => (
                    <option key={wh.id} value={wh.id}>{wh.name}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn" style={{ height: '40px' }}>
                <Plus size={16} /> Add Location
              </button>
            </form>

            {/* List Locations */}
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Location shelf Name</th>
                    <th>SKU Location Code</th>
                    <th>Warehouse Hub</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {db.locations.map(loc => {
                    const parentWhName = db.warehouses.find(w => w.id === loc.warehouseId)?.name || 'Unknown';
                    return (
                      <tr key={loc.id}>
                        <td style={{ fontWeight: 600 }}>{loc.name}</td>
                        <td><span className="sku-text">{loc.code}</span></td>
                        <td>{parentWhName}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button 
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--danger)', padding: '6px' }}
                            onClick={() => handleDeleteLocation(loc.id, loc.name)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeSubTab === 'categories' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ borderBottom: '1px solid var(--card-border)', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Product Category Configuration</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Group your inventory components to enable granular filters on the dashboards.
              </p>
            </div>

            {/* Create Category Form */}
            <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '12px', alignItems: 'end', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Category Label Name *</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '14px' }}
                  placeholder="e.g. Electrical Components"
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn" style={{ height: '40px' }}>
                <Plus size={16} /> Add Category
              </button>
            </form>

            {/* List Categories */}
            <div className="table-container" style={{ maxWidth: '600px' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Linked SKUs</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {db.categories.map((cat, idx) => {
                    const linkedProductsCount = db.products.filter(p => p.category === cat).length;
                    return (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{cat}</td>
                        <td>{linkedProductsCount} SKUs</td>
                        <td style={{ textAlign: 'right' }}>
                          <button 
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--danger)', padding: '6px' }}
                            onClick={() => handleDeleteCategory(cat)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
