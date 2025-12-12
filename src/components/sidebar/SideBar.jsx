import React, { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import "./SideBar.css";

const sideBarItems = [
  { label: "Inventory", path: "/inventory" },
  { label: "Dashboard", path: "/dashboard" },
  { label: "Sales", path: "/sales" },
  { label: "Insights", path: "/insights" },
];

const SideBar = () => {
  const [open, setOpen] = useState(false);
  const sidebarRef = useRef(null);

  const handleToggle = () => setOpen(!open);
  const handleClose = () => setOpen(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="sb-topbar">
        <button
          className="sb-hamburger"
          onClick={handleToggle}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? (
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path d="M18 6 L6 18 M6 6 L18 18" stroke="currentColor" strokeWidth="2" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path d="M3 7h18M3 12h18M3 17h18" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}
        </button>
        <div className="sb-topbar-title">Dashboard</div>
      </div>

      {/* Sidebar */}
      <nav
        ref={sidebarRef}
        className={`sidebar ${open ? "open" : ""}`}
        aria-label="Main navigation"
      >
        {/* Header */}
        <div className="sb-header">
          <div className="sb-logo">LOGO</div>
        </div>

        {/* MENU (now flex-start) */}
        <ul className="sb-menu">
          {sideBarItems.map((item) => (
            <li key={item.path} className="sb-menu-item">
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  isActive ? "menu-link active" : "menu-link"
                }
                onClick={handleClose}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* overlay */}
      <div
        className={`sb-overlay ${open ? "visible" : ""}`}
        onClick={handleClose}
      />
    </>
  );
};

export default SideBar;
