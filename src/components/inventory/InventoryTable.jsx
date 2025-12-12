import React, { useMemo } from "react";
import { useInventory } from "../../context/InventoryContext";
import "./InventoryTable.css";

/* helper: Title Case each word */
const toTitleCase = (value) => {
  if (value === null || value === undefined) return value;
  return String(value)
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((word) => (word.length ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
};

/* utility: parse date-only string (YYYY-MM-DD) => Date at start of day */
const parseDateStart = (d) => {
  if (!d) return null;
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day, 0, 0, 0, 0);
};
/* parse date-only string => Date at end of day */
const parseDateEnd = (d) => {
  if (!d) return null;
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day, 23, 59, 59, 999);
};

/* helper: show last 5 chars with safe handling */
const last5 = (id) => {
  if (!id) return "-";
  const s = String(id);
  return s.length <= 5 ? s : s.slice(-5);
};

const InventoryTable = ({ type = "in", filters = {} }) => {
  const { items, stockOuts } = useInventory();

  // Filtering helpers
  const filterItems = (rows) => {
    const { category, name, from, to } = filters || {};
    const fCategory = (category || "").trim().toLowerCase();
    const fName = (name || "").trim().toLowerCase();
    const fromDate = parseDateStart(from);
    const toDate = parseDateEnd(to);

    return rows.filter((it) => {
      if (fCategory && String((it.category || "")).toLowerCase() !== fCategory) return false;
      if (fName && !String((it.name || "")).toLowerCase().includes(fName)) return false;
      if (fromDate || toDate) {
        const dt = it.dateTime ? new Date(it.dateTime) : null;
        if (!dt) return false;
        if (fromDate && dt < fromDate) return false;
        if (toDate && dt > toDate) return false;
      }
      return true;
    });
  };

  const filterOuts = (rows) => {
    const { category, name, from, to } = filters || {};
    const fCategory = (category || "").trim().toLowerCase();
    const fName = (name || "").trim().toLowerCase();
    const fromDate = parseDateStart(from);
    const toDate = parseDateEnd(to);

    return rows.filter((s) => {
      if (fCategory && String((s.category || "")).toLowerCase() !== fCategory) return false;
      if (fName && !(String((s.name || "")).toLowerCase().includes(fName) || String((s.identifier || "")).toLowerCase().includes(fName))) return false;
      if (fromDate || toDate) {
        const dt = s.dateTime ? new Date(s.dateTime) : null;
        if (!dt) return false;
        if (fromDate && dt < fromDate) return false;
        if (toDate && dt > toDate) return false;
      }
      return true;
    });
  };

  const filteredItems = useMemo(() => (type === "in" ? filterItems(items || []) : []), [items, filters, type]);
  const filteredOuts = useMemo(() => (type === "out" ? filterOuts(stockOuts || []) : []), [stockOuts, filters, type]);

  // value calculations for filtered sets
  const currentInventoryValue = useMemo(() => {
    return (filteredItems || []).reduce((acc, it) => {
      const price = Number(it.pricePerPiece) || 0;
      const qty = Number(it.quantity) || 0;
      const t = price * qty;
      return acc + (isNaN(t) ? 0 : t);
    }, 0);
  }, [filteredItems]);

  const totalValueOut = useMemo(() => {
    return (filteredOuts || []).reduce((acc, s) => {
      const v = Number(s.valueOut) || 0;
      return acc + (isNaN(v) ? 0 : v);
    }, 0);
  }, [filteredOuts]);

  // RENDER
  if (type === "in") {
    if (!filteredItems || filteredItems.length === 0) {
      return <p className="empty-text">Nothing here for now.</p>;
    }

    return (
      <div className="table-section">
        <div className="table-wrap">
          <table className="inv-table" role="table" aria-label="Stock in table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Name</th>
                <th>Size</th>
                <th>Color</th>
                <th>Quantity</th>
                <th>Supplier</th>
                <th>Date & Time</th>
                <th>Price / piece</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((it) => (
                <tr key={it.id}>
                  <td className="mono" title={it.id}>{last5(it.id)}</td>
                  <td>{toTitleCase(it.category)}</td>
                  <td>{toTitleCase(it.name)}</td>
                  <td>{toTitleCase(it.size) || "-"}</td>
                  <td>{toTitleCase(it.color) || "-"}</td>
                  <td>{it.quantity}</td>
                  <td>{toTitleCase(it.supplierName) || "-"}</td>
                  <td>{it.dateTime ? new Date(it.dateTime).toLocaleString() : "-"}</td>
                  <td className="mono">{Number(it.pricePerPiece).toFixed(2)}</td>
                  <td className="mono">{(Number(it.quantity) * Number(it.pricePerPiece)).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="inventory-total-below">
          <div className="total-block">
            <div className="total-label">Current Inventory Value</div>
            <div className="total-value">₹ {currentInventoryValue.toFixed(2)}</div>
          </div>
        </div>
      </div>
    );
  }

  // stock-out tab
  if (!filteredOuts || filteredOuts.length === 0) {
    return <p className="empty-text">Nothing here for now.</p>;
  }

  return (
    <div className="table-section">
      <div className="table-wrap">
        <table className="inv-table" role="table" aria-label="Stock out table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Identifier</th>
              <th>Name</th>
              <th>Category</th>
              <th>Size</th>
              <th>Color</th>
              <th>Supplier</th>
              <th>Quantity</th>
              <th>Date & Time</th>
              <th>Note</th>
              <th>Matched</th>
              <th>Value Out</th>
            </tr>
          </thead>
          <tbody>
            {filteredOuts.map((s) => (
              <tr key={s.id} className={s.noSuchData ? "stockout-row no-match" : "stockout-row"}>
                <td className="mono" title={s.id}>{last5(s.id)}</td>
                <td className="mono">{s.identifier || "-"}</td>
                <td>{toTitleCase(s.name) || "-"}</td>
                <td>{toTitleCase(s.category) || "-"}</td>
                <td>{toTitleCase(s.size) || "-"}</td>
                <td>{toTitleCase(s.color) || "-"}</td>
                <td>{toTitleCase(s.supplierName) || "-"}</td>
                <td>{s.quantity}</td>
                <td>{s.dateTime ? new Date(s.dateTime).toLocaleString() : "-"}</td>
                <td>{s.note || "-"}</td>
                <td>{s.noSuchData ? <span className="no-data">No such data</span> : `Yes (${s.matchedItemId ? last5(s.matchedItemId) : "-"})`}</td>
                <td className="mono">₹ {(Number(s.valueOut) || 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="inventory-total-below">
        <div className="total-block">
          <div className="total-label">Value Out</div>
          <div className="total-value-out">₹ {totalValueOut.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
};

export default InventoryTable;
