import React, { useState, useEffect } from 'react';
import { adminService, categoryService } from '../services/api';
import toast from 'react-hot-toast';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', icon: '' });

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    try {
      const res = await categoryService.getAll();
      setCategories(res.data.categories);
    } catch (err) {
      toast.error('Failed to load categories');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await adminService.updateCategory(editId, form);
        toast.success('Category updated');
      } else {
        await adminService.createCategory(form);
        toast.success('Category created');
      }
      setShowModal(false);
      setEditId(null);
      setForm({ name: '', description: '', icon: '' });
      loadCategories();
    } catch (err) {
      toast.error(err.error || 'Failed');
    }
  };

  const openEdit = (cat) => {
    setEditId(cat._id);
    setForm({ name: cat.name, description: cat.description || '', icon: cat.icon || '' });
    setShowModal(true);
  };

  const openCreate = () => {
    setEditId(null);
    setForm({ name: '', description: '', icon: '' });
    setShowModal(true);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Manage service categories</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Category</button>
      </div>

      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
          {categories.map((cat) => (
            <div key={cat._id} className="card" style={{ cursor: 'pointer' }} onClick={() => openEdit(cat)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span style={{ fontSize: 32 }}>{cat.icon || '📂'}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{cat.name}</div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>/{cat.slug}</div>
                </div>
              </div>
              {cat.description && <p style={{ fontSize: 13, color: '#6B7280' }}>{cat.description}</p>}
              <div style={{ marginTop: 8 }}>
                <span className={`badge ${cat.isActive ? 'badge-green' : 'badge-gray'}`}>
                  {cat.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{editId ? 'Edit Category' : 'New Category'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Icon (emoji)</label>
                <input className="form-input" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="🔧" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
