import React, { useState } from 'react';
import { Search, Filter, History, Download, ArrowUpRight, ArrowDownLeft, ArrowRightLeft, AlertTriangle } from 'lucide-react';

export default function MoveHistory({ db }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  const getProductName = (productId) => {
    return db.products.find(p => p.id === productId)?.name || 'Unknown Product';
  };

  const getLocName = (locId) => {
    if (!locId) return '-';
    return db.locations.find(l => l.id === locId)?.name || locId;
  };

  const formatDate = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString();
    } catch (e) {
      return isoString;
    }
  };

  // Filter ledger list
  const filteredLedger = db.ledger.filter(entry => {
    // 1. Search Query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const refMatch = entry.ref.toLowerCase().includes(query);
      const skuMatch = entry.sku.toLowerCase().includes(query);
      const prodNameMatch = getProductName(entry.productId).toLowerCase().includes(query);
      if (!refMatch && !skuMatch && !prodNameMatch) return false;
    }

    // 2. Type Filter
    if (typeFilter && entry.type !== typeFilter) return false;

    // 3. Location Filter
    if (locationFilter) {
      if (entry.sourceLocationId !== locationFilter && entry.destLocationId !== locationFilter) return false;
    }

    return true;
  });

  // Simulated export to CSV function
  const handleExportCSV = () => {
    if (filteredLedger.length === 0) {
      alert('No data to export.');
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Timestamp,SKU,Product,Reference,Type,Source Location,Destination Location,Quantity Shift,User\n";

    filteredLedger.forEach(entry => {
      const row = [
        entry.timestamp,
        entry.sku,
        `"${getProductName(entry.productId)}"`,
        entry.ref,
        entry.type,
        `"${getLocName(entry.sourceLocationId)}"`,
        `"${getLocName(entry.destLocationId)}"`,
        entry.quantity,
        `"${entry.user}"`
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `stock_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Filters & Export Control */}
      <div className="filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 600, fontSize: '13px' }}>
          <History size={16} />
          <span>Ledger Audit Controls</span>
        </div>

        {/* Global Search */}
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

        {/* Type Filter */}
        <div className="filter-group">
          <select className="select-input" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Movement Types</option>
            <option value="Receipt">Receipts (Incoming)</option>
            <option value="Delivery">Deliveries (Outgoing)</option>
            <option value="Internal">Internal Transfers</option>
            <option value="Adjustment">Adjustments</option>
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

        {/* Export CSV button */}
        <button 
          className="btn btn-secondary" 
          onClick={handleExportCSV}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Download size={15} />
          Export CSV
        </button>
      </div>

      {/* Ledger Log Records */}
      <div className="table-container">
        <div className="table-header-row">
          <h3 className="table-title">Stock Ledger Move History</h3>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Showing {filteredLedger.length} of {db.ledger.length} immutable records
          </span>
        </div>

        <div className="table-wrapper">
          {filteredLedger.length === 0 ? (
            <div className="empty-state">
              <History size={40} strokeWidth={1.5} />
              <p>No ledger transactions match the search filters.</p>
            </div>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>SKU / Product</th>
                  <th>Reference</th>
                  <th>Type</th>
                  <th>Source Location</th>
                  <th>Destination Location</th>
                  <th style={{ textAlign: 'right' }}>Quantity Shift</th>
                  <th>Handled By</th>
                </tr>
              </thead>
              <tbody>
                {filteredLedger.map(entry => (
                  <tr key={entry.id} className="stagger-item">
                    <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {formatDate(entry.timestamp)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span className="sku-text" style={{ width: 'fit-content' }}>{entry.sku}</span>
                        <span style={{ fontWeight: 500 }}>{getProductName(entry.productId)}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{entry.ref}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                        {entry.type === 'Receipt' && <ArrowDownLeft size={12} style={{ color: 'var(--success)' }} />}
                        {entry.type === 'Delivery' && <ArrowUpRight size={12} style={{ color: 'var(--primary)' }} />}
                        {entry.type === 'Internal' && <ArrowRightLeft size={12} style={{ color: 'var(--secondary)' }} />}
                        {entry.type === 'Adjustment' && <AlertTriangle size={12} style={{ color: 'var(--warning)' }} />}
                        {entry.type}
                      </span>
                    </td>
                    <td>{getLocName(entry.sourceLocationId)}</td>
                    <td>{getLocName(entry.destLocationId)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }} className={`ledger-qty ${entry.quantity > 0 ? 'add' : 'sub'}`}>
                      {entry.quantity > 0 ? `+${entry.quantity}` : entry.quantity}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{entry.user}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}
