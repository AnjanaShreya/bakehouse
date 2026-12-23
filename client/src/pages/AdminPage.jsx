import { useEffect, useState } from 'react';
import { checkAuth, createProduct, deleteProduct, saveContent, setToken, updateProduct, uploadImage } from '../api/client';
import { Link, useRouter } from '../context/RouterContext';
import { useSite } from '../context/SiteContext';
import { EggDot } from '../components/common/EggDot';
import './Admin.scss';

const TABS = [
  { id: 'products', label: 'Menu Items' },
  { id: 'hero', label: 'Hero & Headings' },
  { id: 'contact', label: 'Social & Footer' },
  { id: 'grains', label: 'Our Grains' },
  { id: 'about', label: 'About Page' },
  { id: 'faq', label: 'FAQ Page' },
];

const EMPTY_PRODUCT = {
  slug: '',
  category: '',
  name: '',
  price: '',
  unit: '',
  description: '',
  tags: [],
  ingredientsText: '',
  shelfLife: '',
  image: '',
  badge: '',
  isSpecial: false,
  isEggless: true,
  isCustomizable: false,
};

function toFormProduct(p) {
  return {
    slug: p.slug || '',
    category: p.category || '',
    name: p.name || '',
    price: p.price ?? '',
    unit: p.unit || '',
    description: p.description || '',
    tags: Array.isArray(p.tags) ? p.tags : [],
    ingredientsText: (p.ingredients || []).join(', '),
    shelfLife: p.shelfLife || '',
    image: p.image || '',
    badge: p.badge || '',
    isSpecial: Boolean(p.isSpecial),
    isEggless: p.isEggless !== false,
    isCustomizable: Boolean(p.isCustomizable),
  };
}

function fromFormProduct(form) {
  return {
    slug: form.slug.trim(),
    category: form.category.trim(),
    name: form.name.trim(),
    price: Number(form.price) || 0,
    unit: form.unit.trim(),
    description: form.description.trim(),
    tags: Array.isArray(form.tags) ? form.tags : [],
    ingredients: form.ingredientsText.split(',').map((s) => s.trim()).filter(Boolean),
    shelfLife: form.shelfLife.trim(),
    image: form.image.trim(),
    badge: form.badge.trim(),
    isSpecial: Boolean(form.isSpecial),
    isEggless: Boolean(form.isEggless),
    isCustomizable: Boolean(form.isCustomizable),
  };
}

export default function AdminPage() {
  const { navigate } = useRouter();
  const { content, products, refreshSite } = useSite();

  const [authReady, setAuthReady] = useState(false);
  const [adminUser, setAdminUser] = useState('');
  const [tab, setTab] = useState('products');
  const [draft, setDraft] = useState(content);
  const [marqueeText, setMarqueeText] = useState((content.marquee || []).join(', '));
  const [categoriesText, setCategoriesText] = useState(
    (content.menu?.categories || ['All bakes', 'Brownies', 'Blondies', 'Cookies', 'Chocolates']).join(', ')
  );

  const [editingSlug, setEditingSlug] = useState(null); // null = list, 'new' = create, slug = edit
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [newCategory, setNewCategory] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [status, setStatus] = useState(null); // { type: 'ok'|'err', msg }
  const [saving, setSaving] = useState(false);

  const allCategories = content.menu?.categories?.length
    ? content.menu.categories
    : ['All bakes', 'Brownies', 'Blondies', 'Cookies', 'Chocolates'];
  const allTabLabel = allCategories[0] || 'All bakes';
  const selectableCategories = allCategories.slice(1);

  useEffect(() => {
    checkAuth().then((session) => {
      if (!session) {
        navigate('/login');
      } else {
        setAdminUser(session.user);
        setAuthReady(true);
      }
    });
  }, [navigate]);

  useEffect(() => {
    setDraft(content);
    setMarqueeText((content.marquee || []).join(', '));
    setCategoriesText(
      (content.menu?.categories || ['All bakes', 'Brownies', 'Blondies', 'Cookies', 'Chocolates']).join(', ')
    );
  }, [content]);

  const flash = (type, msg) => {
    setStatus({ type, msg });
    setTimeout(() => setStatus(null), 3500);
  };

  const handleLogout = () => {
    setToken('');
    navigate('/login');
  };

  const saveDraftContent = async () => {
    setSaving(true);
    try {
      const payload = {
        ...draft,
        marquee: marqueeText.split(',').map((s) => s.trim()).filter(Boolean),
        menu: {
          ...draft.menu,
          categories: categoriesText.split(',').map((s) => s.trim()).filter(Boolean),
        },
      };
      await saveContent(payload);
      await refreshSite();
      flash('ok', 'Site content saved and updated live!');
    } catch (err) {
      flash('err', err.message || 'Could not save content');
    } finally {
      setSaving(false);
    }
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const { url } = await uploadImage(file);
      setProductForm((prev) => ({ ...prev, image: url }));
      flash('ok', 'Image uploaded!');
    } catch (err) {
      flash('err', err.message || 'Could not upload image');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = fromFormProduct(productForm);
      if (editingSlug === 'new') {
        await createProduct(payload);
        flash('ok', `Added "${payload.name}" to the menu.`);
      } else {
        await updateProduct(editingSlug, payload);
        flash('ok', `Updated "${payload.name}".`);
      }
      await refreshSite();
      setEditingSlug(null);
    } catch (err) {
      flash('err', err.message || 'Could not save menu item');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p) => {
    if (!window.confirm(`Delete "${p.name}" from the menu?`)) return;
    try {
      await deleteProduct(p.slug);
      await refreshSite();
      flash('ok', `Deleted "${p.name}".`);
    } catch (err) {
      flash('err', err.message || 'Could not delete item');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    if (allCategories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      flash('err', `Category "${name}" already exists.`);
      return;
    }
    setSaving(true);
    try {
      const updatedCategories = [...allCategories, name];
      const payload = {
        ...draft,
        menu: { ...draft.menu, categories: updatedCategories },
      };
      await saveContent(payload);
      setCategoriesText(updatedCategories.join(', '));
      setNewCategory('');
      await refreshSite();
      flash('ok', `Added category "${name}".`);
    } catch (err) {
      flash('err', err.message || 'Could not add category');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCategory = async (cat) => {
    if (selectableCategories.length <= 1) {
      flash('err', 'Keep at least one category.');
      return;
    }
    if (!window.confirm(`Remove category "${cat}"?`)) return;
    setSaving(true);
    try {
      const updatedCategories = allCategories.filter((c) => c !== cat);
      const payload = {
        ...draft,
        menu: { ...draft.menu, categories: updatedCategories },
      };
      await saveContent(payload);
      setCategoriesText(updatedCategories.join(', '));
      await refreshSite();
      flash('ok', `Removed category "${cat}".`);
    } catch (err) {
      flash('err', err.message || 'Could not remove category');
    } finally {
      setSaving(false);
    }
  };

  if (!authReady) {
    return (
      <main className="container admin-page">
        <p>Checking session...</p>
      </main>
    );
  }

  return (
    <main className="container admin-page page-enter">
      <div className="admin-header">
        <div>
          <span className="eyebrow">Signed in as {adminUser}</span>
          <h1>Bakehouse Admin</h1>
        </div>
        <div className="admin-header__actions">
          <Link to="/" className="btn-pill btn-pill--outline">
            View Live Site ↗
          </Link>
          <button type="button" className="btn-pill btn-pill--outline" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </div>

      {status && (
        <div className={`admin-status admin-status--${status.type}`} style={{ marginBottom: 18 }}>
          {status.msg}
        </div>
      )}

      <div className="admin-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`admin-tab ${tab === t.id ? 'is-active' : ''}`}
            onClick={() => {
              setTab(t.id);
              setEditingSlug(null);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ---------- TAB: PRODUCTS ---------- */}
      {tab === 'products' && (
        <div className="admin-panel">
          <div className="admin-subcard">
            <div className="admin-subcard__head">
              <h3>Categories</h3>
              <small style={{ color: '#56584f' }}>First tab ({allTabLabel}) shows all items</small>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {selectableCategories.map((cat) => (
                <span
                  key={cat}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: '#fff',
                    border: '1px solid #d4d6ce',
                    fontSize: '0.84rem',
                  }}
                >
                  {cat}
                  <button
                    type="button"
                    aria-label={`Remove ${cat}`}
                    onClick={() => handleRemoveCategory(cat)}
                    disabled={saving}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#9e2a2b',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      lineHeight: 1,
                      padding: 0,
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form
              onSubmit={handleAddCategory}
              style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
            >
              <input
                type="text"
                placeholder="New category (e.g. Granola, Cakes)..."
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                style={{
                  flex: '1 1 220px',
                  padding: '9px 14px',
                  border: '1px solid #d4d6ce',
                  borderRadius: 999,
                  background: '#fff',
                }}
              />
              <button type="submit" className="btn-pill btn-pill--outline" disabled={saving || !newCategory.trim()}>
                + Add Category
              </button>
            </form>
          </div>

          <div className="admin-subcard__head">
            <h2>Menu Items ({products.length})</h2>
            {editingSlug === null ? (
              <button
                type="button"
                className="btn-pill btn-pill--primary"
                onClick={() => {
                  setProductForm({ ...EMPTY_PRODUCT, category: selectableCategories[0] || 'Brownies' });
                  setEditingSlug('new');
                }}
              >
                + Add Menu Item
              </button>
            ) : (
              <button type="button" className="btn-pill btn-pill--outline" onClick={() => setEditingSlug(null)}>
                ← Back to List
              </button>
            )}
          </div>

          {editingSlug === null ? (
            <div className="admin-product-list">
              {products.map((p) => (
                <div key={p.slug} className="admin-product">
                  {p.image ? (
                    <img src={p.image} alt={p.name} />
                  ) : (
                    <div
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: 10,
                        background: '#e5e6df',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: '0.7rem',
                        color: '#56584f',
                      }}
                    >
                      No photo
                    </div>
                  )}
                  <div className="admin-product__info">
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <EggDot isEggless={p.isEggless !== false} />
                      {p.name}
                    </strong>
                    <small>
                      {p.category} · ₹{p.price} · {p.unit}
                      {p.isSpecial ? ' · ★ Special' : ''}
                      {p.isCustomizable ? ' · Customizable' : ''}
                    </small>
                    <div className="admin-product__actions">
                      <button
                        type="button"
                        className="admin-btn-sm"
                        onClick={() => {
                          setProductForm(toFormProduct(p));
                          setEditingSlug(p.slug);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="admin-btn-sm admin-btn-sm--danger"
                        onClick={() => handleDeleteProduct(p)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form className="admin-form" onSubmit={handleSaveProduct}>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label>Item Name *</label>
                  <input
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Category *</label>
                  <select
                    required
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    {!selectableCategories.includes(productForm.category) && productForm.category && (
                      <option value={productForm.category}>{productForm.category}</option>
                    )}
                    {selectableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-grid-3">
                <div className="admin-field">
                  <label>Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Unit / Pack Size</label>
                  <input
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Badge (optional)</label>
                  <input
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label>Product Photo</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
                  {productForm.image && (
                    <img
                      src={productForm.image}
                      alt="Product preview"
                      style={{
                        width: 96,
                        height: 72,
                        objectFit: 'cover',
                        borderRadius: 10,
                        border: '1px solid #d4d6ce',
                        background: '#f2f1ec',
                      }}
                    />
                  )}
                  <label
                    className="btn-pill btn-pill--outline"
                    style={{ cursor: uploadingImage ? 'wait' : 'pointer', textTransform: 'none', letterSpacing: 0 }}
                  >
                    {uploadingImage ? 'Uploading...' : 'Choose Image File'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageFile}
                      disabled={uploadingImage}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <small style={{ color: '#56584f', fontSize: '0.8rem' }}>
                    JPG, PNG, WebP, or GIF (max 6 MB)
                  </small>
                </div>
              </div>

              <div className="admin-field">
                <label>Description (shown in details popup)</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                />
              </div>

              <div className="admin-field">
                <label>Ingredients (comma-separated)</label>
                <input
                  value={productForm.ingredientsText}
                  onChange={(e) => setProductForm({ ...productForm, ingredientsText: e.target.value })}
                />
              </div>

              <div className="admin-field">
                <label>Shelf Life (shown in details popup)</label>
                <input
                  value={productForm.shelfLife}
                  onChange={(e) => setProductForm({ ...productForm, shelfLife: e.target.value })}
                />
              </div>

              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={productForm.isEggless}
                  onChange={(e) => setProductForm({ ...productForm, isEggless: e.target.checked })}
                />
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <EggDot isEggless={productForm.isEggless} />
                  {productForm.isEggless ? 'Eggless (Green dot)' : 'Contains Egg (Red dot)'}
                </span>
              </label>

              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={productForm.isCustomizable}
                  onChange={(e) => setProductForm({ ...productForm, isCustomizable: e.target.checked })}
                />
                <span>Customizable (shows Customizable badge on card & popup)</span>
              </label>

              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={productForm.isSpecial}
                  onChange={(e) => setProductForm({ ...productForm, isSpecial: e.target.checked })}
                />
                <span>Feature in "Our Specials" section at the top</span>
              </label>

              <div className="admin-save-bar">
                <button type="button" className="btn-pill btn-pill--outline" onClick={() => setEditingSlug(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-pill btn-pill--primary" disabled={saving}>
                  {saving ? 'Saving...' : editingSlug === 'new' ? 'Create Item' : 'Save Item'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ---------- TAB: HERO & HEADINGS ---------- */}
      {tab === 'hero' && (
        <div className="admin-panel">
          <h2>Hero, Marquee & Section Headings</h2>

          <div className="admin-field">
            <label>Brand Name</label>
            <input
              value={draft.brandName || ''}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
            />
          </div>

          <div className="admin-subcard">
            <h3>Hero Section</h3>
            <div className="admin-field">
              <label>Eyebrow</label>
              <input
                value={draft.hero?.eyebrow || ''}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })}
              />
            </div>
            <div className="admin-grid-3">
              <div className="admin-field">
                <label>Headline Start</label>
                <input
                  value={draft.hero?.titleStart || ''}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, titleStart: e.target.value } })}
                />
              </div>
              <div className="admin-field">
                <label>Headline Italic Accent</label>
                <input
                  value={draft.hero?.titleItalic || ''}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, titleItalic: e.target.value } })}
                />
              </div>
              <div className="admin-field">
                <label>Headline End</label>
                <input
                  value={draft.hero?.titleEnd || ''}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, titleEnd: e.target.value } })}
                />
              </div>
            </div>
            <div className="admin-field">
              <label>Hero Lead Text</label>
              <textarea
                rows={2}
                value={draft.hero?.lead || ''}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, lead: e.target.value } })}
              />
            </div>
          </div>

          <div className="admin-field">
            <label>Marquee Ticker Items (comma-separated)</label>
            <input value={marqueeText} onChange={(e) => setMarqueeText(e.target.value)} />
          </div>

          <div className="admin-grid-2">
            <div className="admin-subcard">
              <h3>Our Specials Heading</h3>
              <div className="admin-field">
                <label>Eyebrow</label>
                <input
                  value={draft.specials?.eyebrow || ''}
                  onChange={(e) => setDraft({ ...draft, specials: { ...draft.specials, eyebrow: e.target.value } })}
                />
              </div>
              <div className="admin-field">
                <label>Title</label>
                <input
                  value={draft.specials?.title || ''}
                  onChange={(e) => setDraft({ ...draft, specials: { ...draft.specials, title: e.target.value } })}
                />
              </div>
            </div>

            <div className="admin-subcard">
              <h3>Menu Heading & Filter Options</h3>
              <div className="admin-field">
                <label>Title</label>
                <input
                  value={draft.menu?.title || ''}
                  onChange={(e) => setDraft({ ...draft, menu: { ...draft.menu, title: e.target.value } })}
                />
              </div>
              <div className="admin-field">
                <label>Subtitle</label>
                <input
                  value={draft.menu?.text || ''}
                  onChange={(e) => setDraft({ ...draft, menu: { ...draft.menu, text: e.target.value } })}
                />
              </div>
              <div className="admin-field">
                <label>Category Tabs (comma-separated, first is "show all")</label>
                <input
                  placeholder="All bakes, Brownies, Blondies, Cookies, Chocolates"
                  value={categoriesText}
                  onChange={(e) => setCategoriesText(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="admin-save-bar">
            <button type="button" className="btn-pill btn-pill--primary" onClick={saveDraftContent} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ---------- TAB: SOCIAL & FOOTER ---------- */}
      {tab === 'contact' && (
        <div className="admin-panel">
          <h2>WhatsApp, Instagram & Footer</h2>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>WhatsApp Number (digits with country code)</label>
              <input
                placeholder="919800000000"
                value={draft.whatsappNumber || ''}
                onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              />
            </div>
            <div className="admin-field">
              <label>Instagram Profile URL</label>
              <input
                placeholder="https://instagram.com/yourhandle"
                value={draft.instagramUrl || ''}
                onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
              />
            </div>
          </div>
          <div className="admin-field">
            <label>Default WhatsApp Message</label>
            <input
              value={draft.whatsappDefaultText || ''}
              onChange={(e) => setDraft({ ...draft, whatsappDefaultText: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Footer Description</label>
            <textarea
              rows={2}
              value={draft.footer?.description || ''}
              onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, description: e.target.value } })}
            />
          </div>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>Copyright Line</label>
              <input
                value={draft.footer?.copyright || ''}
                onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, copyright: e.target.value } })}
              />
            </div>
            <div className="admin-field">
              <label>Footer Tagline</label>
              <input
                value={draft.footer?.tagline || ''}
                onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, tagline: e.target.value } })}
              />
            </div>
          </div>
          <div className="admin-save-bar">
            <button type="button" className="btn-pill btn-pill--primary" onClick={saveDraftContent} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ---------- TAB: OUR GRAINS ---------- */}
      {tab === 'grains' && (
        <div className="admin-panel">
          <div className="admin-subcard__head">
            <h2>Our Grains Page</h2>
            <button
              type="button"
              className="admin-btn-sm"
              onClick={() => {
                const items = [...(draft.grains?.items || [])];
                items.push({ num: `0${items.length + 1}`, title: 'New grain', text: 'Description...' });
                setDraft({ ...draft, grains: { ...draft.grains, items } });
              }}
            >
              + Add Grain Card
            </button>
          </div>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>Page Title</label>
              <input
                value={draft.grains?.title || ''}
                onChange={(e) => setDraft({ ...draft, grains: { ...draft.grains, title: e.target.value } })}
              />
            </div>
            <div className="admin-field">
              <label>Subtitle</label>
              <input
                value={draft.grains?.text || ''}
                onChange={(e) => setDraft({ ...draft, grains: { ...draft.grains, text: e.target.value } })}
              />
            </div>
          </div>
          {(draft.grains?.items || []).map((g, idx) => (
            <div key={idx} className="admin-subcard">
              <div className="admin-subcard__head">
                <strong>Grain #{idx + 1}</strong>
                <button
                  type="button"
                  className="admin-btn-sm admin-btn-sm--danger"
                  onClick={() => {
                    const items = draft.grains.items.filter((_, i) => i !== idx);
                    setDraft({ ...draft, grains: { ...draft.grains, items } });
                  }}
                >
                  Remove
                </button>
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label>Number</label>
                  <input
                    value={g.num}
                    onChange={(e) => {
                      const items = [...draft.grains.items];
                      items[idx] = { ...items[idx], num: e.target.value };
                      setDraft({ ...draft, grains: { ...draft.grains, items } });
                    }}
                  />
                </div>
                <div className="admin-field">
                  <label>Title</label>
                  <input
                    value={g.title}
                    onChange={(e) => {
                      const items = [...draft.grains.items];
                      items[idx] = { ...items[idx], title: e.target.value };
                      setDraft({ ...draft, grains: { ...draft.grains, items } });
                    }}
                  />
                </div>
              </div>
              <div className="admin-field">
                <label>Description</label>
                <textarea
                  rows={2}
                  value={g.text}
                  onChange={(e) => {
                    const items = [...draft.grains.items];
                    items[idx] = { ...items[idx], text: e.target.value };
                    setDraft({ ...draft, grains: { ...draft.grains, items } });
                  }}
                />
              </div>
            </div>
          ))}
          <div className="admin-save-bar">
            <button type="button" className="btn-pill btn-pill--primary" onClick={saveDraftContent} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ---------- TAB: ABOUT ---------- */}
      {tab === 'about' && (
        <div className="admin-panel">
          <h2>About Page</h2>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>Title</label>
              <input
                value={draft.about?.title || ''}
                onChange={(e) => setDraft({ ...draft, about: { ...draft.about, title: e.target.value } })}
              />
            </div>
            <div className="admin-field">
              <label>Delivery / Pickup Note</label>
              <input
                value={draft.about?.note || ''}
                onChange={(e) => setDraft({ ...draft, about: { ...draft.about, note: e.target.value } })}
              />
            </div>
          </div>
          <div className="admin-field">
            <label>Paragraph 1</label>
            <textarea
              rows={2}
              value={draft.about?.paragraph1 || ''}
              onChange={(e) => setDraft({ ...draft, about: { ...draft.about, paragraph1: e.target.value } })}
            />
          </div>
          <div className="admin-field">
            <label>Paragraph 2</label>
            <textarea
              rows={2}
              value={draft.about?.paragraph2 || ''}
              onChange={(e) => setDraft({ ...draft, about: { ...draft.about, paragraph2: e.target.value } })}
            />
          </div>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>CTA Card Title</label>
              <input
                value={draft.about?.ctaTitle || ''}
                onChange={(e) => setDraft({ ...draft, about: { ...draft.about, ctaTitle: e.target.value } })}
              />
            </div>
            <div className="admin-field">
              <label>CTA Card Text</label>
              <input
                value={draft.about?.ctaText || ''}
                onChange={(e) => setDraft({ ...draft, about: { ...draft.about, ctaText: e.target.value } })}
              />
            </div>
          </div>
          <div className="admin-save-bar">
            <button type="button" className="btn-pill btn-pill--primary" onClick={saveDraftContent} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ---------- TAB: FAQ ---------- */}
      {tab === 'faq' && (
        <div className="admin-panel">
          <div className="admin-subcard__head">
            <h2>FAQ Page</h2>
            <button
              type="button"
              className="admin-btn-sm"
              onClick={() => {
                const items = [...(draft.faq?.items || [])];
                items.push({ q: 'New question?', a: 'Answer...' });
                setDraft({ ...draft, faq: { ...draft.faq, items } });
              }}
            >
              + Add FAQ
            </button>
          </div>
          {(draft.faq?.items || []).map((item, idx) => (
            <div key={idx} className="admin-subcard">
              <div className="admin-subcard__head">
                <strong>Question #{idx + 1}</strong>
                <button
                  type="button"
                  className="admin-btn-sm admin-btn-sm--danger"
                  onClick={() => {
                    const items = draft.faq.items.filter((_, i) => i !== idx);
                    setDraft({ ...draft, faq: { ...draft.faq, items } });
                  }}
                >
                  Remove
                </button>
              </div>
              <div className="admin-field">
                <label>Question</label>
                <input
                  value={item.q}
                  onChange={(e) => {
                    const items = [...draft.faq.items];
                    items[idx] = { ...items[idx], q: e.target.value };
                    setDraft({ ...draft, faq: { ...draft.faq, items } });
                  }}
                />
              </div>
              <div className="admin-field">
                <label>Answer</label>
                <textarea
                  rows={2}
                  value={item.a}
                  onChange={(e) => {
                    const items = [...draft.faq.items];
                    items[idx] = { ...items[idx], a: e.target.value };
                    setDraft({ ...draft, faq: { ...draft.faq, items } });
                  }}
                />
              </div>
            </div>
          ))}
          <div className="admin-save-bar">
            <button type="button" className="btn-pill btn-pill--primary" onClick={saveDraftContent} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
