import { useEffect, useState } from "react";

const STORAGE_KEY = "seller-dashboard-v1";

const DEFAULT_COLUMNS = [
  { key: "name", label: "Product Name", type: "text", builtin: true },
  { key: "category", label: "Category", type: "text", builtin: true },
  { key: "price", label: "Price (₹)", type: "number", builtin: true },
  { key: "stock", label: "Stock", type: "number", builtin: true },
  { key: "status", label: "Status", type: "select", builtin: true },
];

const DEFAULT_PRODUCTS = [
  { id: 1, name: "Wireless Mouse", category: "Electronics", price: 799, stock: 25, status: "Active" },
  { id: 2, name: "Cotton T-Shirt", category: "Clothing", price: 499, stock: 0, status: "Out of Stock" },
  { id: 3, name: "Steel Water Bottle", category: "Home", price: 349, stock: 60, status: "Active" },
];

const STATUS_OPTIONS = ["Active", "Draft", "Out of Stock"];

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { columns: DEFAULT_COLUMNS, products: DEFAULT_PRODUCTS };
}

function emptyForm(columns) {
  const f = {};
  columns.forEach((c) => (f[c.key] = c.key === "status" ? "Active" : ""));
  return f;
}

export default function App() {
  const [data, setData] = useState(load);
  const { columns, products } = data;

  const [form, setForm] = useState(() => emptyForm(columns));
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [newColName, setNewColName] = useState("");
  const [newColType, setNewColType] = useState("text");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }, [data]);

  const setProducts = (fn) => setData((d) => ({ ...d, products: fn(d.products) }));
  const setColumns = (fn) => setData((d) => ({ ...d, columns: fn(d.columns) }));

  const handleChange = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!String(form.name || "").trim()) return;
    if (editingId !== null) {
      setProducts((list) => list.map((p) => (p.id === editingId ? { ...p, ...form } : p)));
    } else {
      setProducts((list) => [...list, { ...form, id: Date.now() }]);
    }
    cancelEdit();
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    const f = emptyForm(columns);
    columns.forEach((c) => (f[c.key] = product[c.key] ?? ""));
    setForm(f);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm(columns));
  };

  const deleteProduct = (id) => {
    if (!window.confirm("Delete this product?")) return;
    setProducts((list) => list.filter((p) => p.id !== id));
    if (editingId === id) cancelEdit();
  };

  const addColumn = (e) => {
    e.preventDefault();
    const label = newColName.trim();
    if (!label) return;
    const key = "c_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_") + "_" + Date.now().toString(36);
    setColumns((cols) => [...cols, { key, label, type: newColType, builtin: false }]);
    setForm((f) => ({ ...f, [key]: "" }));
    setNewColName("");
  };

  const deleteColumn = (key) => {
    if (!window.confirm("Remove this column and its data?")) return;
    setColumns((cols) => cols.filter((c) => c.key !== key));
    setProducts((list) =>
      list.map((p) => {
        const { [key]: _removed, ...rest } = p;
        return rest;
      })
    );
    setForm((f) => {
      const { [key]: _removed, ...rest } = f;
      return rest;
    });
  };

  const visible = products.filter((p) =>
    columns.some((c) => String(p[c.key] ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  const totalValue = products.reduce((s, p) => s + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
  const lowStock = products.filter((p) => Number(p.stock) <= 5).length;

  const renderInput = (c) => {
    if (c.key === "status") {
      return (
        <select value={form[c.key] ?? "Active"} onChange={(e) => handleChange(c.key, e.target.value)}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    }
    return (
      <input
        type={c.type === "number" ? "number" : c.type === "date" ? "date" : "text"}
        value={form[c.key] ?? ""}
        onChange={(e) => handleChange(c.key, e.target.value)}
        required={c.key === "name"}
        min={c.type === "number" ? "0" : undefined}
      />
    );
  };

  return (
    <div className="container">
      <header>
        <h1>Seller Dashboard</h1>
        <p>Manage your products. Data is saved in your browser.</p>
      </header>

      <section className="stats">
        <div className="stat"><span>Products</span><strong>{products.length}</strong></div>
        <div className="stat"><span>Inventory value</span><strong>₹{totalValue.toLocaleString("en-IN")}</strong></div>
        <div className="stat"><span>Low / no stock</span><strong>{lowStock}</strong></div>
      </section>

      <section className="card">
        <h2>{editingId !== null ? "Edit product" : "Add product"}</h2>
        <form onSubmit={handleSubmit} className="form-grid">
          {columns.map((c) => (
            <label key={c.key}>
              {c.label}
              {renderInput(c)}
            </label>
          ))}
          <div className="form-actions">
            <button type="submit" className="btn primary">
              {editingId !== null ? "Save changes" : "Add product"}
            </button>
            {editingId !== null && (
              <button type="button" className="btn" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Columns</h2>
        <div className="chips">
          {columns.map((c) => (
            <span className="chip" key={c.key}>
              {c.label}
              {!c.builtin && (
                <button title="Remove column" onClick={() => deleteColumn(c.key)}>×</button>
              )}
            </span>
          ))}
        </div>
        <form onSubmit={addColumn} className="inline-form">
          <input
            placeholder="New column name (e.g. SKU, Brand)"
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
          />
          <select value={newColType} onChange={(e) => setNewColType(e.target.value)}>
            <option value="text">Text</option>
            <option value="number">Number</option>
            <option value="date">Date</option>
          </select>
          <button className="btn primary" type="submit">Add column</button>
        </form>
      </section>

      <section className="card">
        <div className="table-head">
          <h2>Products</h2>
          <input
            className="search"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="empty">No products found.</td>
                </tr>
              )}
              {visible.map((p) => (
                <tr key={p.id} className={editingId === p.id ? "editing" : ""}>
                  {columns.map((c) => (
                    <td key={c.key}>
                      {c.key === "status" ? (
                        <span className={"badge " + String(p.status || "").replace(/\s/g, "").toLowerCase()}>{p.status}</span>
                      ) : c.key === "price" && p.price !== "" && p.price != null ? (
                        "₹" + Number(p.price).toLocaleString("en-IN")
                      ) : (
                        p[c.key] ?? ""
                      )}
                    </td>
                  ))}
                  <td className="actions">
                    <button className="btn small" onClick={() => startEdit(p)}>Edit</button>
                    <button className="btn small danger" onClick={() => deleteProduct(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
