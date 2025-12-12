import React, { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { useInventory } from "../../context/InventoryContext";
import "./StockOutForm.css";

/**
 * StockOutForm - modal with live preview & available-qty validation
 *
 * Inputs:
 *  - identifier (string) : last 5 of id or full id or name
 *  - quantity (number)
 *  - note (optional)
 *
 * Behaviors:
 *  - Live-match preview: shows matched product details (name, category, size, color, supplier, available qty)
 *  - Inline validation: if requested quantity > available, show message and disable submit
 *  - On submit: calls addStockOut (context) to register stock-out record
 */
const StockOutForm = ({ onClose }) => {
  const { addStockOut, findMatchingItem } = useInventory();

  const [identifier, setIdentifier] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});

  // matched item (live)
  const matchedItem = useMemo(() => {
    if (!identifier.trim()) return null;
    return findMatchingItem(identifier.trim());
  }, [identifier, findMatchingItem]);

  // available quantity from matched item
  const availableQty = matchedItem ? Number(matchedItem.quantity || 0) : 0;

  // whether requested quantity exceeds available
  const exceedsAvailable = () => {
    const q = Number(quantity);
    if (!matchedItem) return false; // if no matched item, allow creating no-data record
    if (!quantity) return false;
    return !isNaN(q) && q > availableQty;
  };

  useEffect(() => {
    const el = document.getElementById("stockout-identifier");
    if (el) el.focus();
  }, []);

  const validate = () => {
    const e = {};
    if (!identifier.trim()) e.identifier = "Enter item id (last 5 chars) or exact name";
    const q = Number(quantity);
    if (!quantity || isNaN(q) || q <= 0) e.quantity = "Quantity must be a positive number";

    // Additional validation: if matched and q > available
    if (matchedItem && !isNaN(q) && q > availableQty) {
      e.quantity = `Only ${availableQty} available for matched item (ID ending ${String(matchedItem.id).slice(-5)})`;
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    const rec = {
      id: uuidv4(),
      identifier: identifier.trim(),
      quantity: Number(quantity),
      dateTime: new Date().toISOString(),
      note: note.trim() || null,
    };

    addStockOut(rec);

    // reset and close
    setIdentifier("");
    setQuantity("");
    setNote("");
    setErrors({});
    if (onClose) onClose();
  };

  return (
    <div className="so-overlay">
      <div className="so-modal" role="dialog" aria-modal="true" aria-label="Stock Out">
        <div className="so-header">
          <h3>Stock Out</h3>
          <button type="button" className="so-close" onClick={onClose}>×</button>
        </div>

        <form className="so-form" onSubmit={handleSubmit} noValidate>
          <div className="so-grid">
            <div className="so-left">
              <div className="so-row">
                <label htmlFor="stockout-identifier">Item ID (last 5 chars) or exact name</label>
                <input
                  id="stockout-identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. a1b2c or tshirt-001"
                  autoComplete="off"
                />
                {errors.identifier && <div className="so-error">{errors.identifier}</div>}
              </div>

              <div className="so-row">
                <label htmlFor="stockout-quantity">Quantity</label>
                <input
                  id="stockout-quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
                {errors.quantity && <div className="so-error">{errors.quantity}</div>}

                {/* inline availability hint */}
                {matchedItem && quantity && !isNaN(Number(quantity)) && (
                  <div className={`so-hint ${exceedsAvailable() ? "warn" : "ok"}`}>
                    {exceedsAvailable()
                      ? `Requested exceeds available (${availableQty}). Reduce quantity.`
                      : `Available: ${availableQty}`}
                  </div>
                )}
              </div>

              <div className="so-row">
                <label htmlFor="stockout-note">Note (optional)</label>
                <input id="stockout-note" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>

              <div className="so-actions">
                <button type="button" onClick={onClose} className="btn-cancel">Cancel</button>
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={Boolean(Object.keys(errors).length) || exceedsAvailable()}
                >
                  Submit
                </button>
              </div>
            </div>

            <div className="so-right" aria-live="polite">
              <div className="preview-header">Preview</div>

              {matchedItem ? (
                <div className="preview-card">
                  <div className="pc-row"><span className="pc-label">Matched ID</span><span className="pc-value mono">{matchedItem.id}</span></div>
                  <div className="pc-row"><span className="pc-label">Name</span><span className="pc-value">{matchedItem.name}</span></div>
                  <div className="pc-row"><span className="pc-label">Category</span><span className="pc-value">{matchedItem.category}</span></div>
                  <div className="pc-row"><span className="pc-label">Size</span><span className="pc-value">{matchedItem.size || "-"}</span></div>
                  <div className="pc-row"><span className="pc-label">Color</span><span className="pc-value">{matchedItem.color || "-"}</span></div>
                  <div className="pc-row"><span className="pc-label">Supplier</span><span className="pc-value">{matchedItem.supplierName || "-"}</span></div>
                  <div className="pc-row"><span className="pc-label">Available</span><span className="pc-value">{availableQty}</span></div>
                </div>
              ) : (
                <div className="preview-empty">
                  <div className="no-match-title">No match found</div>
                  <div className="no-match-desc">If you submit now a "no such data" record will be created containing the identifier and note.</div>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockOutForm;
