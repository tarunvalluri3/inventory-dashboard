import React, { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { useInventory } from "../../context/InventoryContext";
import "./StockInForm.css";

/**
 * StockInForm - improved with:
 * - ID copy button (copies last 5 chars)
 * - Live preview + total calc + projected inventory value
 * - Duplicate-detection suggestion with prefill button
 * - Smart defaults for supplier, category, size (persisted in localStorage)
 *
 * Props:
 *  - onSubmit(newItem) optional (if not provided we call addItem from context directly)
 *  - onClose()
 */
const STORAGE_KEYS = {
  lastSupplier: "inv_lastSupplier",
  lastCategory: "inv_lastCategory",
  lastSize: "inv_lastSize",
};

const toTitleCase = (val) => {
  if (val === null || val === undefined) return val;
  return String(val)
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
};

const StockInForm = ({ onSubmit: onSubmitProp, onClose }) => {
  const { items, addItem } = useInventory();

  const [id] = useState(() => uuidv4());
  const [category, setCategory] = useState(() => localStorage.getItem(STORAGE_KEYS.lastCategory) || "tshirt");
  const [name, setName] = useState("");
  const [size, setSize] = useState(() => localStorage.getItem(STORAGE_KEYS.lastSize) || "");
  const [color, setColor] = useState("");
  const [quantity, setQuantity] = useState("");
  const [supplierName, setSupplierName] = useState(() => localStorage.getItem(STORAGE_KEYS.lastSupplier) || "");
  const [pricePerPiece, setPricePerPiece] = useState("");
  const [errors, setErrors] = useState({});
  const [suggestion, setSuggestion] = useState(null); // matched existing item suggestion

  // compute total price live
  const totalPrice = useMemo(() => {
    const q = Number(quantity) || 0;
    const p = Number(pricePerPiece) || 0;
    const t = q * p;
    return isNaN(t) ? 0 : t;
  }, [quantity, pricePerPiece]);

  // current inventory value (sum of all item totals)
  const inventoryValue = useMemo(() => {
    return items.reduce((acc, it) => {
      const t = Number(it.totalPrice ?? (it.quantity * it.pricePerPiece) ?? 0);
      return acc + (isNaN(t) ? 0 : t);
    }, 0);
  }, [items]);

  const projectedInventoryValue = useMemo(() => inventoryValue + totalPrice, [inventoryValue, totalPrice]);

  // duplicate detection: find item with same name+size+color (case-insensitive)
  useEffect(() => {
    if (!name.trim()) {
      setSuggestion(null);
      return;
    }
    const n = name.trim().toLowerCase();
    const s = size.trim().toLowerCase();
    const c = color.trim().toLowerCase();
    const found = items.find(
      (it) =>
        String(it.name || "").trim().toLowerCase() === n &&
        String(it.size || "").trim().toLowerCase() === s &&
        String(it.color || "").trim().toLowerCase() === c
    );
    setSuggestion(found || null);
  }, [name, size, color, items]);

  useEffect(() => {
    // autofocus name input when modal opens
    const el = document.getElementById("stockin-name");
    if (el) el.focus();
  }, []);

  const validate = () => {
    const e = {};
    if (!category) e.category = "Category required";
    if (!name.trim()) e.name = "Name required";
    const q = Number(quantity);
    if (!quantity || isNaN(q) || q <= 0) e.quantity = "Quantity must be > 0";
    const p = Number(pricePerPiece);
    if (pricePerPiece === "" || isNaN(p) || p < 0) e.pricePerPiece = "Price must be ≥ 0";
    if (!supplierName.trim()) e.supplierName = "Supplier required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCopyLast5 = async () => {
    try {
      const last5 = String(id).slice(-5);
      await navigator.clipboard.writeText(last5);
      const btn = document.getElementById("copy-last5-btn");
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = prev), 1000);
      }
    } catch (err) {
      console.error("copy failed", err);
      window.alert("Copy failed — please copy manually: " + String(id).slice(-5));
    }
  };

  const handlePrefillSuggestion = () => {
    if (!suggestion) return;
    setCategory(suggestion.category || "");
    setName(suggestion.name || "");
    setSize(suggestion.size || "");
    setColor(suggestion.color || "");
    setSupplierName(suggestion.supplierName || "");
    setPricePerPiece(String(suggestion.pricePerPiece ?? ""));
    setQuantity(String(suggestion.quantity ?? ""));
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    const now = new Date().toISOString();
    const newItem = {
      id,
      category,
      name: name.trim(),
      size: size.trim(),
      color: color.trim(),
      quantity: Number(quantity),
      supplierName: supplierName.trim(),
      dateTime: now,
      pricePerPiece: Number(pricePerPiece),
      totalPrice: Number(totalPrice),
    };

    // persist smart defaults
    try {
      localStorage.setItem(STORAGE_KEYS.lastSupplier, supplierName.trim());
      localStorage.setItem(STORAGE_KEYS.lastCategory, category);
      localStorage.setItem(STORAGE_KEYS.lastSize, size.trim());
    } catch (err) {
      // ignore storage errors
    }

    // call provided onSubmit or context addItem
    if (typeof onSubmitProp === "function") {
      onSubmitProp(newItem);
    } else {
      addItem(newItem);
    }

    if (onClose) onClose();
  };

  return (
    <div className="si-overlay">
      <div className="si-modal" role="dialog" aria-modal="true" aria-label="Stock In">
        <div className="si-header">
          <h3>Stock In</h3>
          <button type="button" className="si-close" onClick={onClose}>×</button>
        </div>

        <form className="si-form" onSubmit={handleSubmit} noValidate>
          <div className="si-grid">
            {/* LEFT: inputs */}
            <div className="si-left">
              <div className="si-row">
                <label>ID (auto)</label>
                <div className="id-row">
                  <div className="id-value mono" title={id}>{id}</div>
                  <button type="button" id="copy-last5-btn" className="id-copy" onClick={handleCopyLast5}>
                    Copy last5
                  </button>
                </div>
              </div>

              <div className="si-row">
                <label htmlFor="stockin-category">Category</label>
                <select id="stockin-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="tshirt">T-Shirt</option>
                  <option value="sticker">Sticker</option>
                </select>
                {errors.category && <div className="si-error">{errors.category}</div>}
              </div>

              <div className="si-row">
                <label htmlFor="stockin-name">Name</label>
                <input id="stockin-name" value={name} onChange={(e) => setName(e.target.value)} />
                {errors.name && <div className="si-error">{errors.name}</div>}
              </div>

              <div className="si-row two-col">
                <div className="two-col-inner">
                  <label>Size</label>
                  <input value={size} onChange={(e) => setSize(e.target.value)} />
                </div>
                <div className="two-col-inner">
                  <label>Color</label>
                  <input value={color} onChange={(e) => setColor(e.target.value)} />
                </div>
              </div>

              <div className="si-row two-col">
                <div className="two-col-inner">
                  <label>Quantity</label>
                  <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                  {errors.quantity && <div className="si-error">{errors.quantity}</div>}
                </div>
                <div className="two-col-inner">
                  <label>Price per piece</label>
                  <input type="number" min="0" step="0.01" value={pricePerPiece} onChange={(e) => setPricePerPiece(e.target.value)} />
                  {errors.pricePerPiece && <div className="si-error">{errors.pricePerPiece}</div>}
                </div>
              </div>

              <div className="si-row">
                <label>Supplier name</label>
                <input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
                {errors.supplierName && <div className="si-error">{errors.supplierName}</div>}
              </div>

              <div className="si-actions">
                <button type="button" onClick={onClose} className="btn-cancel">Cancel</button>
                <button type="submit" className="btn-submit">Submit</button>
              </div>

              {/* duplicate suggestion (non-blocking) */}
              {suggestion && (
                <div className="si-suggestion">
                  <div className="suggest-title">Similar item found</div>
                  <div className="suggest-row">
                    <div className="suggest-info">
                      <div className="mono">{String(suggestion.id).slice(-5)}</div>
                      <div>{toTitleCase(suggestion.name)}</div>
                      <div>Qty: {suggestion.quantity}</div>
                    </div>
                    <div>
                      <button type="button" className="btn-prefill" onClick={handlePrefillSuggestion}>Prefill</button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: live preview */}
            <div className="si-right" aria-live="polite">
              <div className="preview-header">Preview</div>
              <div className="preview-card">
                <div className="pc-row"><span className="pc-label">Name</span><span className="pc-value">{toTitleCase(name) || "-"}</span></div>
                <div className="pc-row"><span className="pc-label">Category</span><span className="pc-value">{toTitleCase(category) || "-"}</span></div>
                <div className="pc-row"><span className="pc-label">Size</span><span className="pc-value">{toTitleCase(size) || "-"}</span></div>
                <div className="pc-row"><span className="pc-label">Color</span><span className="pc-value">{toTitleCase(color) || "-"}</span></div>
                <div className="pc-row"><span className="pc-label">Supplier</span><span className="pc-value">{toTitleCase(supplierName) || "-"}</span></div>
                <div className="pc-row"><span className="pc-label">Quantity</span><span className="pc-value mono">{quantity || "0"}</span></div>
                <div className="pc-row"><span className="pc-label">Price / piece</span><span className="pc-value mono">{pricePerPiece ? Number(pricePerPiece).toFixed(2) : "0.00"}</span></div>
                <div className="pc-row total-row"><span className="pc-label">Total</span><span className="pc-value mono">₹ {totalPrice.toFixed(2)}</span></div>

                <div className="divider" />

                <div className="pc-row"><span className="pc-label">Current Inventory Value</span><span className="pc-value mono">₹ {inventoryValue.toFixed(2)}</span></div>
                <div className="pc-row projected"><span className="pc-label">Projected Value</span><span className="pc-value mono">₹ {projectedInventoryValue.toFixed(2)}</span></div>

                <div className="id-last5">
                  <div className="id-last5-label">ID (last5)</div>
                  <div className="id-last5-value mono">{String(id).slice(-5)}</div>
                  <button type="button" className="id-copy-small" onClick={handleCopyLast5}>Copy</button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockInForm;
