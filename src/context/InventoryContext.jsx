import React, { createContext, useContext, useState } from "react";

/**
 * InventoryContext
 * - items: stock-in items
 * - stockOuts: stock-out records
 * - addItem(item)
 * - addStockOut(record)
 * - updateItem(id, updates)
 * - removeItem(id)
 * - findMatchingItem(identifier)
 */
const InventoryContext = createContext(null);

export const InventoryProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [stockOuts, setStockOuts] = useState([]);

  const addItem = (item) => {
    // ensure totalPrice set consistently
    const prepared = {
      ...item,
      pricePerPiece: Number(item.pricePerPiece) || 0,
      quantity: Number(item.quantity) || 0,
      totalPrice: Number(item.totalPrice ?? (item.quantity * item.pricePerPiece)) || 0,
    };
    setItems((prev) => [...prev, prepared]);
  };

  const updateItem = (id, updates) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const merged = { ...it, ...updates };
        // recalc totalPrice if quantity or pricePerPiece changed
        merged.pricePerPiece = Number(merged.pricePerPiece) || 0;
        merged.quantity = Number(merged.quantity) || 0;
        merged.totalPrice = Number(merged.quantity * merged.pricePerPiece) || 0;
        return merged;
      })
    );
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  /**
   * findMatchingItem(identifier)
   * - identifier: string entered by user
   * - returns matched item or null
   * Matching logic:
   *  - compare entered last 5 chars against each item's id last 5 chars (case-insensitive)
   *  - fallback: exact name match (case-insensitive)
   */
  const findMatchingItem = (identifier) => {
    if (!identifier) return null;
    const entered = String(identifier).trim();
    const enteredLower = entered.toLowerCase();

    // last 5 of entered
    const last5Entered = enteredLower.slice(-5);

    // try match by last5 of id
    const byId = items.find((it) => {
      if (!it.id) return false;
      const idLast5 = String(it.id).toLowerCase().slice(-5);
      return idLast5 === last5Entered;
    });
    if (byId) return byId;

    // fallback: exact name match
    const byName = items.find((it) => String(it.name || "").trim().toLowerCase() === enteredLower);
    if (byName) return byName;

    return null;
  };

  /**
   * addStockOut(record)
   * record fields provided: { id, identifier, quantity, dateTime, note }
   *
   * Uses findMatchingItem logic: if matched, reduce stock and set matchedItemId.
   * If not matched, set noSuchData = true.
   *
   * Additionally:
   * - compute valueOut for the stockOut record (qty * matched.pricePerPiece)
   * - update the matched item's totalPrice after reducing quantity
   */
  const addStockOut = (record) => {
    const qty = Number(record.quantity) || 0;
    const entered = (record.identifier || "").toString().trim();

    const matched = findMatchingItem(entered);

    const now = record.dateTime || new Date().toISOString();

    let valueOut = 0;
    if (matched) {
      const price = Number(matched.pricePerPiece) || 0;
      valueOut = price * qty;
    }

    const newRec = {
      id: record.id,
      identifier: entered || null,
      name: matched ? matched.name : record.name || null,
      category: matched ? matched.category : matched?.category || null,
      size: matched ? matched.size : null,
      color: matched ? matched.color : null,
      supplierName: matched ? matched.supplierName : null,
      quantity: qty,
      dateTime: now,
      note: record.note || null,
      matchedItemId: matched ? matched.id : null,
      noSuchData: !matched,
      valueOut: Number(valueOut) || 0,
    };

    // if matched, reduce quantity on the matched item and recalc totalPrice
    if (matched) {
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== matched.id) return it;
          const remaining = Number(it.quantity) - qty;
          const newQty = remaining > 0 ? remaining : 0;
          const newTotal = Number(newQty * (Number(it.pricePerPiece) || 0)) || 0;
          return { ...it, quantity: newQty, totalPrice: newTotal };
        })
      );
    }

    setStockOuts((prev) => [...prev, newRec]);
  };

  const value = {
    items,
    stockOuts,
    addItem,
    addStockOut,
    updateItem,
    removeItem,
    findMatchingItem,
  };

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
};

export const useInventory = () => {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error("useInventory must be used inside InventoryProvider");
  }
  return ctx;
};
