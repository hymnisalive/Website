import React, { useState, useMemo, useEffect } from 'react';
import { 
  ShoppingBag, 
  Settings, 
  Plus, 
  Trash2, 
  MessageCircle, 
  Upload, 
  X, 
  Search,
  Lock,
  LogOut,
  Image as ImageIcon,
  Gamepad2
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

// --- FIREBASE INIT ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  // --- AUTH & STATE ---
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [settings, setSettings] = useState({
    whatsapp: '1234567890',
    discord: 'discord.gg/yourserver',
    storeName: 'Divine Love St',
  });
  const [categories, setCategories] = useState(['Valorant Accounts', 'Steam Games', 'VP & Points', 'OTTs']);
  const [products, setProducts] = useState([]);
  
  const [newCategory, setNewCategory] = useState('');
  const [newProduct, setNewProduct] = useState({
    title: '', price: '', category: '', description: '', image: ''
  });

  // --- FIREBASE EFFECTS ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Listen to Products
    const productsRef = collection(db, 'artifacts', appId, 'public', 'data', 'products');
    const unsubProducts = onSnapshot(productsRef, (snapshot) => {
      const prods = [];
      snapshot.forEach(d => prods.push({ id: d.id, ...d.data() }));
      setProducts(prods);
    }, (err) => console.error(err));

    // Listen to Settings & Categories
    const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main');
    const unsubSettings = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.settings) setSettings(data.settings);
        if (data.categories) setCategories(data.categories);
      } else {
        // Init default data if it doesn't exist
        setDoc(settingsRef, { settings, categories }, { merge: true });
      }
    }, (err) => console.error(err));

    return () => {
      unsubProducts();
      unsubSettings();
    };
  }, [user]);

  // --- HANDLERS ---
  const handleLogin = (e) => {
    e.preventDefault();
    if (adminPin === '7013435611') {
      setIsAdmin(true);
      setShowLogin(false);
      setAdminPin('');
    } else {
      alert('Invalid PIN.');
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const saveSettingsToCloud = async (newSettings, newCategories) => {
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main'), {
        settings: newSettings,
        categories: newCategories
      }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateSettings = (key, value) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    saveSettingsToCloud(updated, categories);
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (newCategory && !categories.includes(newCategory)) {
      const updated = [...categories, newCategory];
      setCategories(updated);
      saveSettingsToCloud(settings, updated);
      setNewCategory('');
    }
  };

  const handleDeleteCategory = (cat) => {
    const updated = categories.filter(c => c !== cat);
    setCategories(updated);
    saveSettingsToCloud(settings, updated);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.title) return;
    
    const id = Date.now().toString();
    const productData = { ...newProduct, id };
    
    setNewProduct({ title: '', price: '', category: '', description: '', image: '' });

    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', id), productData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', id));
    } catch (err) {
      console.error(err);
    }
  };

  // --- DERIVED DATA ---
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      const matchesSearch = p.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.description?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, searchQuery]);

  // --- COMPONENTS ---

  const StoreFront = () => (
    <div className="min-h-screen bg-[#0F1923] text-[#ECE8E1] font-sans selection:bg-[#FF4655] selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0F1923]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Gamepad2 className="text-[#FF4655]" size={32} />
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tighter uppercase text-white">
              {settings.storeName}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowLogin(true)}
              className="text-white/40 hover:text-[#FF4655] transition-colors bg-white/5 p-2 rounded-full shadow-sm border border-white/10"
              title="Admin Login"
            >
              <Lock size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero / Search */}
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-20 flex flex-col items-center text-center space-y-8">
        <h2 className="text-4xl md:text-6xl font-black tracking-tighter leading-tight text-white uppercase">
          PREMIUM <span className="text-[#FF4655]">GAMING</span> <br className="hidden md:block" /> ESSENTIALS.
        </h2>
        <p className="text-white/60 max-w-xl text-lg">
          Secure Valorant accounts, instant points delivery, Steam games, and premium OTT subscriptions.
        </p>
        <div className="relative w-full max-w-lg mt-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
          <input 
            type="text"
            placeholder="Search accounts, points, games..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1F2E3D] border border-white/10 shadow-sm rounded-full py-4 pl-12 pr-6 text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF4655] focus:ring-1 focus:ring-[#FF4655] transition-all"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="max-w-7xl mx-auto px-6 mb-12 flex flex-wrap justify-center gap-3">
        <button
          onClick={() => setActiveCategory('All')}
          className={`px-6 py-2.5 rounded-full text-sm font-bold tracking-wide transition-all shadow-sm ${
            activeCategory === 'All' ? 'bg-[#FF4655] text-white border border-[#FF4655]' : 'bg-[#1F2E3D] text-white/60 border border-white/10 hover:bg-white/10 hover:text-white'
          }`}
        >
          ALL
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-6 py-2.5 rounded-full text-sm font-bold tracking-wide transition-all shadow-sm ${
              activeCategory === cat ? 'bg-[#FF4655] text-white border border-[#FF4655]' : 'bg-[#1F2E3D] text-white/60 border border-white/10 hover:bg-white/10 hover:text-white'
            }`}
          >
            {cat.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        {filteredProducts.length === 0 ? (
          <div className="text-center text-white/40 py-20 bg-[#1F2E3D] rounded-3xl border border-white/10 shadow-sm">
            <Gamepad2 size={48} className="mx-auto text-white/20 mb-4" />
            <p className="font-medium">No gaming products found in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProducts.map(product => (
              <div key={product.id} className="group flex flex-col bg-[#1F2E3D] rounded-3xl overflow-hidden border border-white/10 shadow-lg hover:shadow-[#FF4655]/10 hover:border-[#FF4655]/50 transition-all duration-300">
                <div className="aspect-video bg-[#0F1923] relative overflow-hidden flex items-center justify-center border-b border-white/10">
                  {product.image ? (
                    <img src={product.image} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100" />
                  ) : (
                    <ImageIcon size={48} className="text-white/10" />
                  )}
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-lg font-bold tracking-tight text-white">{product.title || 'Unnamed Product'}</h3>
                      <p className="text-xs font-bold text-[#FF4655] uppercase tracking-wider mt-1">{product.category || 'Uncategorized'}</p>
                    </div>
                    <span className="text-md font-black text-[#FF4655] bg-[#FF4655]/10 px-3 py-1 rounded-lg border border-[#FF4655]/20">{product.price}</span>
                  </div>
                  {product.description && (
                    <p className="text-sm text-white/60 mb-6 line-clamp-2 mt-2 flex-1">{product.description}</p>
                  )}
                  
                  <div className="grid grid-cols-2 gap-3 mt-auto pt-6">
                    <a 
                      href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}?text=Hi! I'm interested in purchasing the ${product.title || 'product'}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/30 font-bold py-3 rounded-xl hover:bg-[#25D366] hover:text-black transition-colors shadow-sm"
                    >
                      <MessageCircle size={18} />
                      WhatsApp
                    </a>
                    <a 
                      href={settings.discord.startsWith('http') ? settings.discord : `https://${settings.discord}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 bg-[#5865F2]/10 text-[#5865F2] border border-[#5865F2]/30 font-bold py-3 rounded-xl hover:bg-[#5865F2] hover:text-white transition-colors shadow-sm"
                    >
                      <MessageCircle size={18} />
                      Discord
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const AdminPortal = () => (
    <div className="min-h-screen bg-[#0F1923] text-[#ECE8E1] font-sans pb-24">
      {/* Admin Header */}
      <header className="bg-[#1F2E3D] border-b border-white/10 sticky top-0 z-40 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#FF4655]/20 p-2 rounded-xl text-[#FF4655]">
              <Settings size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Store Management</h1>
          </div>
          <button 
            onClick={() => setIsAdmin(false)}
            className="flex items-center gap-2 text-white/60 hover:text-[#FF4655] transition-colors text-sm font-bold bg-white/5 px-4 py-2 rounded-full border border-white/10"
          >
            <LogOut size={16} />
            Exit Admin
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Settings & Categories */}
        <div className="space-y-8">
          {/* Store Settings */}
          <section className="bg-[#1F2E3D] border border-white/10 rounded-3xl p-6 shadow-lg">
            <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-white">
              <MessageCircle size={18} className="text-[#FF4655]" /> Contact Links
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-white/50 uppercase mb-2">Store Name</label>
                <input 
                  type="text"
                  value={settings.storeName}
                  onChange={(e) => handleUpdateSettings('storeName', e.target.value)}
                  className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-white/50 uppercase mb-2">WhatsApp Number</label>
                <input 
                  type="text"
                  value={settings.whatsapp}
                  onChange={(e) => handleUpdateSettings('whatsapp', e.target.value)}
                  className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all text-white"
                  placeholder="e.g. 1234567890"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-white/50 uppercase mb-2">Discord Link</label>
                <input 
                  type="text"
                  value={settings.discord}
                  onChange={(e) => handleUpdateSettings('discord', e.target.value)}
                  className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all text-white"
                  placeholder="e.g. discord.gg/invite"
                />
              </div>
            </div>
          </section>

          {/* Categories Management */}
          <section className="bg-[#1F2E3D] border border-white/10 rounded-3xl p-6 shadow-lg">
            <h2 className="text-lg font-bold mb-6 text-white">Categories</h2>
            <form onSubmit={handleAddCategory} className="flex gap-2 mb-6">
              <input 
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category..."
                className="flex-1 bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all text-white"
              />
              <button type="submit" className="bg-[#FF4655] text-white px-4 rounded-xl hover:bg-[#ff5e6b] transition-colors shadow-sm">
                <Plus size={20} />
              </button>
            </form>
            <div className="space-y-2">
              {categories.map(cat => (
                <div key={cat} className="flex items-center justify-between bg-[#0F1923] border border-white/5 rounded-xl px-4 py-3 text-sm font-medium text-white/80">
                  <span>{cat}</span>
                  <button onClick={() => handleDeleteCategory(cat)} className="text-[#FF4655] hover:text-white bg-white/5 p-1.5 rounded-lg shadow-sm border border-white/5 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Products */}
        <div className="lg:col-span-2 space-y-8">
          {/* Add Product Form */}
          <section className="bg-[#1F2E3D] border border-white/10 rounded-3xl p-6 shadow-lg">
            <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-white">
              <ShoppingBag size={18} className="text-[#FF4655]" /> Add New Gaming Product
            </h2>
            <form onSubmit={handleAddProduct} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-white/50 uppercase mb-2">Product Title</label>
                  <input 
                    type="text"
                    value={newProduct.title}
                    onChange={(e) => setNewProduct({...newProduct, title: e.target.value})}
                    className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all text-white"
                    placeholder="e.g. Valorant Immo Acct / 2000 VP"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white/50 uppercase mb-2">Price (Optional)</label>
                  <input 
                    type="text"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                    className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all text-white"
                    placeholder="e.g. $50.00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white/50 uppercase mb-2">Category (Optional)</label>
                  <select 
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                    className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all appearance-none text-white"
                  >
                    <option value="">Select...</option>
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-white/50 uppercase mb-2">Product Image (Optional)</label>
                  <div className="relative w-full bg-[#0F1923] border border-white/10 border-dashed rounded-xl px-4 py-3 text-sm hover:border-[#FF4655] transition-colors flex items-center justify-center cursor-pointer overflow-hidden h-[46px]">
                    {newProduct.image ? (
                       <div className="flex items-center gap-2 w-full">
                         <img src={newProduct.image} alt="preview" className="h-8 w-8 object-cover rounded shadow-sm border border-white/10" />
                         <span className="truncate flex-1 font-medium text-white/80">Image selected</span>
                         <button type="button" onClick={(e) => { e.preventDefault(); setNewProduct({...newProduct, image: ''}) }} className="text-white/40 hover:text-[#FF4655] z-10 bg-white/5 rounded-full p-1 shadow-sm"><X size={14}/></button>
                       </div>
                    ) : (
                      <div className="flex items-center gap-2 text-white/40 font-medium">
                        <Upload size={16} />
                        <span>Upload Image</span>
                      </div>
                    )}
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-white/50 uppercase mb-2">Description (Optional)</label>
                <textarea 
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
                  className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#FF4655] transition-all min-h-[100px] resize-none text-white"
                  placeholder="Details about the account, points, or subscription..."
                />
              </div>
              <button 
                type="submit"
                disabled={!newProduct.title}
                className="w-full bg-[#FF4655] text-white font-bold py-4 rounded-xl hover:bg-[#ff5e6b] transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Product to Cloud
              </button>
            </form>
          </section>

          {/* Manage Products */}
          <section className="bg-[#1F2E3D] border border-white/10 rounded-3xl p-6 shadow-lg">
            <h2 className="text-lg font-bold mb-6 text-white">Manage Products ({products.length})</h2>
            <div className="space-y-4">
              {products.map(product => (
                <div key={product.id} className="flex items-center justify-between bg-[#0F1923] border border-white/5 rounded-2xl p-4 transition-all hover:border-white/20 hover:shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-white/5 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center border border-white/10 shadow-sm">
                      {product.image ? (
                        <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon size={20} className="text-white/20" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{product.title}</h4>
                      <p className="text-xs font-medium text-white/50 mt-0.5">{product.price || 'No price'} • {product.category || 'No category'}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteProduct(product.id)}
                    className="text-[#FF4655] hover:text-white p-2 bg-white/5 rounded-xl shadow-sm border border-white/5 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {products.length === 0 && (
                <p className="text-center text-white/40 py-8 text-sm font-medium">No products added yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  // --- RENDER ---
  return (
    <>
      {isAdmin ? <AdminPortal /> : <StoreFront />}

      {/* Login Modal */}
      {showLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-[#1F2E3D] border border-white/10 p-8 rounded-3xl w-full max-w-sm relative shadow-2xl">
            <button 
              onClick={() => setShowLogin(false)}
              className="absolute top-6 right-6 text-white/40 hover:text-[#FF4655] bg-white/5 rounded-full p-1 transition-colors"
            >
              <X size={20} />
            </button>
            <div className="w-12 h-12 bg-[#FF4655]/20 rounded-2xl flex items-center justify-center mb-6 text-[#FF4655]">
              <Lock size={24} />
            </div>
            <h2 className="text-2xl font-bold mb-2 text-white">Admin Login</h2>
            <p className="text-sm font-medium text-white/50 mb-6">Enter PIN to manage gaming store.</p>
            <form onSubmit={handleLogin}>
              <input 
                type="password"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="Enter PIN"
                className="w-full bg-[#0F1923] border border-white/10 rounded-xl px-4 py-4 text-center tracking-[0.5em] focus:outline-none focus:border-[#FF4655] focus:ring-1 focus:ring-[#FF4655] mb-4 text-white font-bold"
                autoFocus
              />
              <button 
                type="submit"
                className="w-full bg-[#FF4655] text-white font-bold py-4 rounded-xl hover:bg-[#ff5e6b] transition-colors shadow-md"
              >
                Access Portal
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}