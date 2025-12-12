import React, { useState } from "react";
import { useInventory } from "../../context/InventoryContext";
import StockInForm from "../../components/inventory/StockInForm";
import StockOutForm from "../../components/inventory/StockOutForm";
import InventoryTable from "../../components/inventory/InventoryTable";
import "./InventoryPage.css";

/**
 * InventoryPage
 * Layout:
 *  - Top: centered primary buttons (Stock In / Stock Out)
 *  - Next row: horizontal tabs (Stock In | Stock Out) side-by-side
 *  - Next: simple filters row (Category + Name)
 *  - Next: table area
 *
 * NOTE: Stock Out tab will NOT show the black count badge; Stock In keeps the badge.
 */
const InventoryPage = () => {
  const { items, stockOuts, addItem } = useInventory();

  const [showStockIn, setShowStockIn] = useState(false);
  const [showStockOut, setShowStockOut] = useState(false);
  const [activeTab, setActiveTab] = useState("in"); // 'in' or 'out'

  // simple filters for each tab
  const [filtersIn, setFiltersIn] = useState({ category: "", name: "" });
  const [filtersOut, setFiltersOut] = useState({ category: "", name: "" });

  const openStockIn = () => {
    setShowStockIn(true);
    setActiveTab("in");
  };
  const closeStockIn = () => setShowStockIn(false);

  const openStockOut = () => {
    setShowStockOut(true);
    setActiveTab("out");
  };
  const closeStockOut = () => setShowStockOut(false);

  const handleFilterChange = (tab, key, value) => {
    if (tab === "in") setFiltersIn((p) => ({ ...p, [key]: value }));
    else setFiltersOut((p) => ({ ...p, [key]: value }));
  };

  const filtersToPass = activeTab === "in" ? filtersIn : filtersOut;

  return (
    <div className="inventory-page-root">
      {/* Top buttons */}
      <div className="top-area">
        <div className="button-row">
          <button className="btn btn-in" onClick={openStockIn}>Stock In</button>
          <button className="btn btn-out" onClick={openStockOut}>Stock Out</button>
        </div>
      </div>

      {/* Horizontal Tabs row (side-by-side) */}
      <div className="tabs-row">
        <button
          className={`tab-h ${activeTab === "in" ? "active" : ""}`}
          onClick={() => setActiveTab("in")}
        >
          Stock In
          <span className="tab-count tab-count-in">{items.length}</span>
        </button>

        <button
          className={`tab-h ${activeTab === "out" ? "active" : ""}`}
          onClick={() => setActiveTab("out")}
        >
          Stock Out
          {/* removed black count dot for stock out as requested */}
        </button>
      </div>

      {/* Filters (below tabs) */}
      <div className="filters-row" role="region" aria-label="Filters">
        <div className="filter-item">
          <label className="f-label">Category</label>
          <select
            className="f-select"
            value={filtersToPass.category}
            onChange={(e) => handleFilterChange(activeTab, "category", e.target.value)}
          >
            <option value="">All</option>
            <option value="tshirt">T-Shirt</option>
            <option value="sticker">Sticker</option>
          </select>
        </div>

        <div className="filter-item">
          <label className="f-label">Name</label>
          <input
            className="f-input"
            type="text"
            placeholder="Search by name"
            value={filtersToPass.name}
            onChange={(e) => handleFilterChange(activeTab, "name", e.target.value)}
          />
        </div>
      </div>

      {/* Table area (below filters). Table handles horizontal scrolling for small screens */}
      <div className="table-area" role="region" aria-label="Inventory table">
        {activeTab === "in" ? (
          <InventoryTable type="in" filters={filtersIn} />
        ) : (
          <InventoryTable type="out" filters={filtersOut} />
        )}
      </div>

      {/* Modals */}
      {showStockIn && (
        <StockInForm
          onSubmit={(newItem) => {
            addItem(newItem);
            closeStockIn();
            setActiveTab("in");
          }}
          onClose={closeStockIn}
        />
      )}

      {showStockOut && <StockOutForm onClose={closeStockOut} />}
    </div>
  );
};

export default InventoryPage;
