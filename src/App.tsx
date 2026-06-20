/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, ClipboardList, Package, Settings as SettingsIcon, 
  ChevronRight, ArrowLeft, CheckCircle2, QrCode, ArrowUpRight, 
  Lock, KeyRound, Eye, EyeOff, Save, Plus, Trash2, Edit2, 
  HelpCircle, RefreshCw, Smartphone, Phone, Clock, FileSpreadsheet,
  Check, X, Upload, Loader2
} from 'lucide-react';

import ClientOrderForm from './components/ClientOrderForm';
import TutorialModal from './components/TutorialModal';
import { Product, Order, Settings, OrderStatus } from './types';
import { getProductFallbackImage } from './utils';

export default function App() {
  const [settings, setSettings] = useState<Settings>({
    shopName: "SouPlastic Indústria",
    webhookUrl: "",
    categories: ["Sacolas de Papel", "Sacolas Plásticas", "Caixas e Correios", "Sacolas Personalizadas"],
    predefinedClients: ["Lojista Alpha", "Boutique Silva", "Atacado Souza", "Mercado Estrela", "Emporium Delivery"]
  });

  // Navigation and View States
  const [view, setView] = useState<'showcase' | 'client' | 'success' | 'admin'>('client');
  const [activeFormTab, setActiveFormTab] = useState<'inicio' | 'pedido'>('inicio');
  const [initialLayout, setInitialLayout] = useState<'list' | 'one-by-one'>('list');
  const [lastSubmittedOrder, setLastSubmittedOrder] = useState<Order | null>(null);
  const [whatsappMessage, setWhatsappMessage] = useState<string>('');
  const [sheetsSyncResult, setSheetsSyncResult] = useState<{ synced: boolean, error?: string } | null>(null);
  const [showThankYou, setShowThankYou] = useState(false);

  // Admin Portal state
  const [adminPassword, setAdminPassword] = useState('');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [adminTab, setAdminTab] = useState<'orders' | 'products' | 'settings'>('orders');
  
  // Admin Data states
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  // Editing/Adding states in admin
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    category: 'Geral',
    isAvailable: true,
    imageUrl: '',
    sizeCodes: {}
  });

  // Image Upload States & Handlers
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const handleImageFileChange = async (index: number, file: File) => {
    if (!file) return;

    // Check size limit (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      alert("A imagem ultrapassa o limite de 5MB. Por favor, otimize a imagem.");
      return;
    }

    setUploadingIndex(index);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, base64 })
        });
        const data = await response.json();
        if (data.success) {
          const currentImages = (newProduct.imageUrl || '').split(',').map(url => url.trim());
          const currentUrls = [
            currentImages[0] || '',
            currentImages[1] || '',
            currentImages[2] || '',
            currentImages[3] || '',
          ];
          currentUrls[index] = data.url;
          const joined = currentUrls.filter(Boolean).join(',');
          setNewProduct(prev => ({ ...prev, imageUrl: joined }));
        } else {
          alert('Erro no upload: ' + (data.message || 'Falha de resposta.'));
        }
      } catch (err: any) {
        console.error('File Upload Error:', err);
        alert('Erro de conexão ao enviar imagem ao servidor. Garanta que o servidor esteja executando.');
      } finally {
        setUploadingIndex(null);
      }
    };
    reader.readAsDataURL(file);
  };

  // Settings editing states
  const [tempSettings, setTempSettings] = useState<Settings | null>(null);
  const [newPredefinedClient, setNewPredefinedClient] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');

  // Status updates & general reload states
  const [reloadingOrders, setReloadingOrders] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Initialize and load default configs
  useEffect(() => {
    async function fetchConfig() {
      try {
        const response = await fetch('/api/settings');
        if (response.ok) {
          const data = await response.json();
          setSettings(data);
          setTempSettings(data);
        }
      } catch (err) {
        console.error('Error loading settings', err);
      }
    }
    fetchConfig();
  }, []);

  // Fetch orders and products for administrative panel on authentication or view switch
  const loadAdminData = async () => {
    setReloadingOrders(true);
    try {
      const ordersRes = await fetch('/api/orders');
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setOrders(ordersData);
      }
      
      const prodRes = await fetch('/api/products');
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(prodData);
      }
    } catch (err) {
      console.error('Error fetching admin data', err);
    } finally {
      setReloadingOrders(false);
    }
  };

  useEffect(() => {
    if (isAdminAuthenticated) {
      loadAdminData();
    }
  }, [isAdminAuthenticated]);

  // Handle Order success transition from client form
  const handleOrderSubmitted = (order: Order, waMessage: string, sheetSynced?: boolean, sheetError?: string) => {
    setLastSubmittedOrder(order);
    setWhatsappMessage(waMessage);
    setSheetsSyncResult(sheetSynced !== undefined ? { synced: !!sheetSynced, error: sheetError } : null);
    setShowThankYou(false);
    setView('success');
  };

  // Admin login check
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setIsAdminAuthenticated(true);
        setView('admin');
        setAdminPassword('');
      } else {
        alert('Senha incorreta!');
      }
    } catch (err) {
      alert('Erro na autenticação.');
    }
  };

  // Order status update handler
  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus, notes?: string) => {
    try {
      const response = await fetch('/api/orders/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status, adminNotes: notes })
      });
      if (response.ok) {
        // Reload local list
        loadAdminData();
      }
    } catch (err) {
      console.error('Error updating order', err);
    }
  };

  // Manage products
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name) {
      alert('O Nome do produto é obrigatório');
      return;
    }

    let updatedList = [...products];

    const sanitizedProduct = {
      ...newProduct,
      price: newProduct.price !== undefined ? Number(newProduct.price) : 0,
      category: newProduct.category || 'Geral'
    };

    if (editingProduct) {
      // Edit mode
      updatedList = products.map(p => p.id === editingProduct.id ? { ...p, ...sanitizedProduct as Product } : p);
    } else {
      // Add mode
      const newItem: Product = {
        id: `p_${Date.now()}`,
        name: sanitizedProduct.name || '',
        description: sanitizedProduct.description || '',
        price: sanitizedProduct.price,
        category: sanitizedProduct.category,
        isAvailable: sanitizedProduct.isAvailable !== undefined ? sanitizedProduct.isAvailable : true,
        imageUrl: sanitizedProduct.imageUrl || '',
        sizeCodes: sanitizedProduct.sizeCodes || {}
      };
      updatedList.push(newItem);
    }

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedList)
      });

      if (response.ok) {
        setProducts(updatedList);
        setIsAddingProduct(false);
        setEditingProduct(null);
        setNewProduct({
          name: '',
          description: '',
          price: 0,
          category: settings.categories[0] || 'Bolos',
          isAvailable: true,
          imageUrl: '',
          sizeCodes: {}
        });
      }
    } catch (err) {
      alert('Erro ao salvar produto.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (deletingProductId !== productId) {
      setDeletingProductId(productId);
      // Automatically reset if administrative worker forgot
      setTimeout(() => {
        setDeletingProductId(currentId => currentId === productId ? null : currentId);
      }, 4000);
      return;
    }

    const updatedList = products.filter(p => p.id !== productId);
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedList)
      });
      if (response.ok) {
        setProducts(updatedList);
        setDeletingProductId(null);
      }
    } catch (err) {
      alert('Erro ao excluir produto.');
    }
  };

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setNewProduct(product);
    setIsAddingProduct(true);
  };

  // Manage Settings changes
  const handleSaveSettings = async () => {
    if (!tempSettings) return;
    setSavingSettings(true);

    try {
      const payload: any = {
        shopName: tempSettings.shopName,
        webhookUrl: tempSettings.webhookUrl,
        categories: tempSettings.categories,
        predefinedClients: tempSettings.predefinedClients
      };

      if (newAdminPass.trim() !== '') {
        payload.adminPassword = newAdminPass;
      }

      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setSettings(tempSettings);
        setNewAdminPass('');
        alert('Configurações atualizadas com sucesso!');
      }
    } catch (err) {
      alert('Erro ao salvar configurações.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Predefined clients helpers
  const addPredefinedClient = () => {
    if (!newPredefinedClient.trim() || !tempSettings) return;
    if (tempSettings.predefinedClients?.includes(newPredefinedClient.trim())) {
      alert('Este cliente já está cadastrado!');
      return;
    }
    const updated = [...(tempSettings.predefinedClients || []), newPredefinedClient.trim()];
    setTempSettings({ ...tempSettings, predefinedClients: updated });
    setNewPredefinedClient('');
  };

  const removePredefinedClient = (client: string) => {
    if (!tempSettings) return;
    const updated = (tempSettings.predefinedClients || []).filter(c => c !== client);
    setTempSettings({ ...tempSettings, predefinedClients: updated });
  };

  // Categories helpers
  const addCategory = () => {
    if (!newCategory.trim() || !tempSettings) return;
    if (tempSettings.categories.includes(newCategory.trim())) {
      alert('Esta categoria já existe!');
      return;
    }
    const updated = [...tempSettings.categories, newCategory.trim()];
    setTempSettings({ ...tempSettings, categories: updated });
    setNewCategory('');
  };

  const removeCategory = (cat: string) => {
    if (!tempSettings) return;
    if (tempSettings.categories.length <= 1) {
      alert('Você precisa ter pelo menos 1 categoria ativa!');
      return;
    }
    const updated = tempSettings.categories.filter(c => c !== cat);
    setTempSettings({ ...tempSettings, categories: updated });
  };

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col justify-between">
      
      {/* Visual Navigation Bar (Hidden on Mobile when configuring an order in the Client view) */}
      <header className={`${view === 'client' && activeFormTab === 'pedido' ? 'hidden lg:block' : 'block'} sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-40 px-6 py-4`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('client')}>
            <img 
              src="https://i.postimg.cc/7ZSqp7jq/images.png" 
              alt="SouPlastic Logo" 
              className="w-10 h-10 object-contain rounded-xl bg-slate-50 border border-slate-100 p-0.5 shadow-3xs" 
              referrerPolicy="no-referrer" 
            />
            <div>
              <span className="font-bold text-slate-900 tracking-tight block text-base md:text-lg">
                {settings.shopName}
              </span>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-blue-600 block">
                Portal de Pedidos & Orçamentos
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {view === 'admin' ? (
              <button
                onClick={() => setView('client')}
                className="px-4 py-2 hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs md:text-sm font-semibold rounded-xl flex items-center gap-1.5 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Volar para Pedidos (Cliente)
              </button>
            ) : (
              isAdminAuthenticated ? (
                <button
                  onClick={() => setView('admin')}
                  className="px-4 py-2 bg-slate-950 text-white hover:bg-slate-800 text-xs md:text-sm font-semibold rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <ClipboardList className="w-4 h-4" />
                  Painel de Controle
                </button>
              ) : (
                <button
                  onClick={() => setShowPasswordField(!showPasswordField)}
                  className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-500 hover:text-slate-700 transition-colors flex items-center gap-1.5 px-3"
                  title="Acesso Administrador"
                >
                  <Lock className="w-4 h-4" />
                  <span className="text-xs font-semibold hidden md:inline">Admin</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Floating Password Form */}
        <AnimatePresence>
          {showPasswordField && !isAdminAuthenticated && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute right-6 top-18 bg-white border border-slate-100 shadow-xl rounded-2xl p-4 w-72 z-50 space-y-3"
            >
              <form onSubmit={handleAdminLogin} className="space-y-2">
                <input
                  type="password"
                  placeholder="Senha"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1.5 focus:ring-emerald-500"
                  required
                  autoFocus
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-slate-950 hover:bg-slate-800 text-white py-1.5 rounded-lg text-xs font-bold transition-all"
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordField(false)}
                    className="px-3 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs text-slate-500"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Container */}
      <main className={`flex-1 ${view === 'client' ? 'h-[calc(100dvh-80px)] overflow-hidden pb-0' : 'pb-16'}`}>
        
        {/* VIEW 0 & VIEW 1: Portal de Vendas Direto e Vitrine de Produtos */}
        {(view === 'client' || view === 'showcase') && (
          <ClientOrderForm 
            settings={settings} 
            defaultLayout="list"
            onOrderSubmitted={handleOrderSubmitted} 
            onTabChange={setActiveFormTab}
          />
        )}

        {/* VIEW 2: Order Submission Success */}
        {view === 'success' && lastSubmittedOrder && (
          <div className="max-w-md mx-auto px-4 py-4 text-center flex flex-col justify-center h-[calc(100dvh-100px)] overflow-hidden select-none" id="order_success_panel">
            {showThankYou ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 py-6"
              >
                <div className="text-6xl animate-bounce">😊</div>
                <div className="space-y-3">
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-snug uppercase">
                    OBRIGADO PELA PREFERÊNCIA!
                  </h1>
                  <p className="text-blue-600 font-extrabold uppercase tracking-widest text-sm">
                    A SouPlastic Agradece!
                  </p>
                </div>
                <div className="pt-6">
                  <button
                    onClick={() => {
                      setShowThankYou(false);
                      setView('client');
                    }}
                    className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm rounded-xl shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
                  >
                    REALIZAR NOVO PEDIDO
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-4 flex flex-col justify-between h-full py-2">
                <div className="space-y-2">
                  <div className="inline-flex p-2.5 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h1 className="text-xl font-black tracking-tight text-slate-900">
                    Pedido Enviado!
                  </h1>
                  <p className="text-slate-500 text-xs max-w-xs mx-auto leading-normal">
                    Seu pedido <strong className="text-slate-800">#{lastSubmittedOrder.orderNumber}</strong> foi gravado localmente com sucesso.
                  </p>
                </div>

                {/* Compacted Quick Summary Card */}
                <div className="bg-white p-3 rounded-2xl border border-slate-100 text-left space-y-2 shadow-2xs flex-1 flex flex-col justify-between min-h-0">
                  <div className="text-[11px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100/60 pb-1">
                    Detalhamento do Pedido
                  </div>
                  <div className="space-y-1 text-xs text-slate-600 flex-1 overflow-y-auto pr-1">
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-400 font-medium">Cliente:</span>
                      <strong className="text-slate-850 truncate max-w-[180px]">{lastSubmittedOrder.clientName}</strong>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-400 font-medium">Tipo:</span>
                      <span className="font-extrabold text-blue-600 uppercase text-[10px] tracking-wider bg-blue-50 px-2 py-0.2 rounded">
                        Entrega
                      </span>
                    </div>

                    <div className="pt-1.5 space-y-1">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">Sacolas/Itens:</span>
                      <ul className="text-xs space-y-1 pl-1 list-none font-medium text-slate-800">
                        {lastSubmittedOrder.items.map((i, idx) => {
                          const sizeTxt = i.size ? ` [${i.size}]` : '';
                          const code = (i.size && i.product.sizeCodes && i.product.sizeCodes[i.size]) || '';
                          const codeTxt = code ? ` (${code})` : '';
                          return (
                            <li key={idx} className="truncate">
                              • {i.product.name}{sizeTxt}{codeTxt} <strong className="text-blue-600 font-mono text-[11px] ml-1">x{i.quantity} pct</strong>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* WhatsApp Action Area */}
                <div className="space-y-2 mt-auto">
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setShowThankYou(true)}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Smartphone className="w-4 h-4" />
                    CONFIRMAR VIA WHATSAPP
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
                  </a>
                  <button
                    onClick={() => setView('client')}
                    className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    Voltar / Fazer outro pedido
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: Admin Console Panel */}
        {view === 'admin' && isAdminAuthenticated && (
          <div className="max-w-7xl mx-auto px-4 py-8 md:py-12" id="admin_dashboard">
            
            {/* Admin Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-slate-900 text-white text-[10px] font-bold tracking-widest rounded-md uppercase">
                    Administrador
                  </span>
                  <span className="text-slate-400 text-xs flex items-center gap-1">
                    • Painel Interno de Controle
                  </span>
                </div>
                <h1 className="text-2xl md:text-4xl font-extrabold text-slate-950 mt-1">Gestão de Pedidos</h1>
              </div>

              {/* Segmented Controller Tab */}
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start md:self-auto">
                <button
                  onClick={() => setAdminTab('orders')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    adminTab === 'orders'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  Pedidos ({orders.length})
                </button>
                <button
                  onClick={() => setAdminTab('products')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    adminTab === 'products'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  Cardápio
                </button>
                <button
                  onClick={() => setAdminTab('settings')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    adminTab === 'settings'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <SettingsIcon className="w-4 h-4" />
                  Planilha & Ajustes
                </button>
              </div>
            </div>

            {/* --- ADMIN TAB 1: ORDERS LIST --- */}
            {adminTab === 'orders' && (
              <div className="space-y-6">
                
                {/* Actions Toolbar */}
                <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100">
                  <p className="text-sm font-semibold text-slate-500">
                    Acompanhamento de pedidos em ordem cronológica reversa.
                  </p>
                  <button
                    onClick={loadAdminData}
                    disabled={reloadingOrders}
                    className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 duration-200 flex items-center gap-1 text-xs font-medium text-slate-600"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${reloadingOrders ? 'animate-spin' : ''}`} />
                    Atualizar Lista
                  </button>
                </div>

                {/* Orders Content */}
                {orders.length === 0 ? (
                  <div className="py-24 text-center bg-white rounded-3xl border border-slate-100">
                    <ClipboardList className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                    <h3 className="font-semibold text-slate-800 text-lg">Nenhum pedido recebido ainda</h3>
                    <p className="text-slate-400 text-sm mt-1 max-w-xs mx-auto">
                      Seus clientes verão seus produtos cadastrados e poderão preencher solicitações rascunhadas.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {orders.map((order) => (
                      <div 
                        key={order.id} 
                        className="bg-white p-6 rounded-3xl border border-slate-100 shadow-2xs hover:shadow-xs transition-shadow space-y-6"
                      >
                        {/* Order Header / Client Information */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-50 pb-4">
                          <div className="flex items-center gap-3">
                            <span className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center font-mono">
                              {order.orderNumber.replace('#', '')}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-extrabold text-slate-900 text-base">{order.clientName}</h3>
                                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                                  order.deliveryType === 'entrega' 
                                    ? 'bg-sky-50 text-sky-700 border border-sky-100' 
                                    : 'bg-amber-50 text-amber-700 border border-amber-100'
                                }`}>
                                  {order.deliveryType === 'entrega' ? 'Entregar' : 'Retirar'}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                                <span className="flex items-center gap-1">
                                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                                  {order.clientPhone}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  {new Date(order.date).toLocaleString('pt-BR')}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Order Status Controller */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400 mr-1">Status:</span>
                            <select
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                              className={`text-xs font-bold rounded-xl px-3 py-2 border focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all ${
                                order.status === 'Pendente' 
                                  ? 'text-amber-700 border-amber-200 bg-amber-50/50'
                                  : order.status === 'Em Produção'
                                  ? 'text-blue-700 border-blue-200 bg-blue-50/50'
                                  : order.status === 'Enviado'
                                  ? 'text-indigo-700 border-indigo-200 bg-indigo-50/50'
                                  : order.status === 'Entregue'
                                  ? 'text-emerald-700 border-emerald-200 bg-emerald-50/50'
                                  : 'text-rose-700 border-rose-200 bg-rose-50/50'
                              }`}
                            >
                              <option value="Pendente">Pendente</option>
                              <option value="Em Produção">Em Produção</option>
                              <option value="Enviado">Enviado</option>
                              <option value="Entregue">Entregue</option>
                              <option value="Cancelado">Cancelado</option>
                            </select>
                          </div>
                        </div>

                        {/* Order Body / Items list & Address */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                          
                          {/* Items and Total column */}
                          <div className="space-y-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Produtos do Pedido</h4>
                            <ul className="divide-y divide-slate-100">
                              {order.items.map((item, index) => (
                                <li key={index} className="py-2.5 flex justify-between">
                                  <div className="space-y-0.5">
                                    <div className="font-medium text-slate-900">
                                      {item.product.name} {item.size && (
                                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 bg-emerald-50 text-emerald-700 font-extrabold rounded-md border border-emerald-150">
                                          {item.size}
                                        </span>
                                      )}
                                      {item.size && item.product.sizeCodes?.[item.size] && (
                                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-700 font-extrabold font-mono rounded-md border border-blue-150">
                                          Cód: {item.product.sizeCodes[item.size]}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 font-bold">
                                      {item.quantity} pacotes (pct)
                                    </p>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Address & Observations column */}
                          <div className="space-y-4">
                            {order.deliveryType === 'entrega' && (
                              <div className="space-y-1">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Endereço de Entrega</span>
                                <p className="text-slate-700 font-medium leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                                  {order.deliveryAddress || 'Não especificado'}
                                </p>
                              </div>
                            )}

                            {order.observations && (
                              <div className="space-y-1">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Observações do Cliente</span>
                                <p className="text-slate-600 italic bg-sky-50/40 p-3 rounded-xl border border-sky-100">
                                  "{order.observations}"
                                </p>
                              </div>
                            )}

                            {/* Internal Admin Notes */}
                            <div className="space-y-1">
                              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Notas Admin (Uso Interno)</span>
                              <input
                                type="text"
                                placeholder="Insira notas internas (Ex: Pago por pix, aguardando motoboy)"
                                defaultValue={order.adminNotes || ''}
                                onBlur={(e) => handleUpdateOrderStatus(order.id, order.status, e.target.value)}
                                className="w-full text-xs font-mono border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1.5 focus:ring-emerald-500 transition-colors"
                              />
                            </div>
                          </div>

                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* --- ADMIN TAB 2: CATALÓGO E PRODUTOS --- */}
            {adminTab === 'products' && (
              <div className="space-y-6">
                
                {/* Header Actions Card */}
                <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Cardápio de Produtos</h2>
                    <p className="text-xs text-slate-500 mt-1">Crie, modifique ou desative os produtos que aparecem para seus clientes nas solicitações.</p>
                  </div>
                  {!isAddingProduct && (
                    <button
                      onClick={() => {
                        setEditingProduct(null);
                        setNewProduct({
                          name: '',
                          description: '',
                          price: 0,
                          category: settings.categories[0] || 'Geral',
                          isAvailable: true,
                          sizeCodes: {}
                        });
                        setIsAddingProduct(true);
                      }}
                      className="px-5 py-2.5 bg-slate-950 text-white font-semibold rounded-xl text-sm hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Novo Produto
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Products Form (Conditional panel on screen side) */}
                  {isAddingProduct && (
                    <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                        <h3 className="font-extrabold text-slate-900 text-sm uppercase">
                          {editingProduct ? 'Editar Produto' : 'Adicionar Produto'}
                        </h3>
                        <button
                          onClick={() => {
                            setIsAddingProduct(false);
                            setEditingProduct(null);
                          }}
                          className="text-xs text-slate-400 hover:text-slate-600"
                        >
                          Fechar
                        </button>
                      </div>

                      <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
                        
                        {/* Name */}
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-600">Nome do Produto *</label>
                          <input
                            type="text"
                            value={newProduct.name || ''}
                            onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                            placeholder="Bolo Formigueiro"
                            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-1.5 focus:ring-emerald-500"
                            required
                          />
                        </div>

                        {/* Description */}
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-600">Descrição Detalhada</label>
                          <textarea
                            value={newProduct.description || ''}
                            onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                            placeholder="Recheio cremoso e cobertura..."
                            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-1.5 focus:ring-emerald-500 h-20 resize-none"
                          />
                        </div>

                        {/* Image Fields - File Upload and URL inputs */}
                        <div className="space-y-2 border border-slate-100 p-3 bg-slate-50 rounded-2xl">
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Imagens do Produto (Até 4 fotos)</label>
                          <div className="space-y-2.5">
                            {[0, 1, 2, 3].map((index) => {
                              const currentImages = (newProduct.imageUrl || '').split(',').map(url => url.trim());
                              const val = currentImages[index] || '';
                              return (
                                <div key={index} className="space-y-1 bg-white p-2 border border-slate-100 rounded-xl">
                                  <div className="flex justify-between items-center">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Foto {index + 1}</span>
                                    {val && (
                                      <a href={val} target="_blank" rel="noreferrer" className="text-[10px] text-emerald-600 hover:underline flex items-center gap-0.5 font-semibold">
                                        Visualizar Original ↗
                                      </a>
                                    )}
                                  </div>
                                  
                                  <div className="flex gap-2 items-center">
                                    {val && (
                                      <img
                                        src={val}
                                        alt={`Foto ${index + 1}`}
                                        className="w-10 h-10 object-contain rounded-lg bg-slate-50 border border-slate-250 shrink-0"
                                        referrerPolicy="no-referrer"
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=150&q=80';
                                        }}
                                      />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      {uploadingIndex === index ? (
                                        <div className="flex items-center gap-1.5 py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 font-semibold">
                                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                                          <span>Enviando foto ao Railway...</span>
                                        </div>
                                      ) : (
                                        <div className="flex gap-1.5 items-center">
                                          <input
                                            type="text"
                                            value={val}
                                            onChange={(e) => {
                                              const currentUrls = [
                                                currentImages[0] || '',
                                                currentImages[1] || '',
                                                currentImages[2] || '',
                                                currentImages[3] || '',
                                              ];
                                              currentUrls[index] = e.target.value.trim();
                                              const joined = currentUrls.filter(Boolean).join(',');
                                              setNewProduct(prev => ({ ...prev, imageUrl: joined }));
                                            }}
                                            placeholder="URL da imagem (ou Faça Upload)"
                                            className="flex-1 min-w-0 border border-slate-200 rounded-lg px-2 py-1 bg-white text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:outline-none"
                                          />
                                          <label className="shrink-0">
                                            <span className="px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 hover:border-blue-300 text-blue-700 font-bold text-[10px] rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-3xs">
                                              <Upload className="w-3 h-3" />
                                              Upload
                                            </span>
                                            <input
                                              type="file"
                                              accept="image/*"
                                              className="hidden"
                                              onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                  handleImageFileChange(index, file);
                                                }
                                              }}
                                            />
                                          </label>
                                          {val && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const currentUrls = [
                                                  currentImages[0] || '',
                                                  currentImages[1] || '',
                                                  currentImages[2] || '',
                                                  currentImages[3] || '',
                                                ];
                                                currentUrls[index] = '';
                                                const joined = currentUrls.filter(Boolean).join(',');
                                                setNewProduct(prev => ({ ...prev, imageUrl: joined }));
                                              }}
                                              title="Limpar imagem"
                                              className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-55 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100 cursor-pointer shrink-0"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <p className="text-[10px] text-slate-400 leading-normal">Escolha arquivos locais direto de seu computador ou dispositivo (envia direto para o servidor Railway), ou se preferir, mantenha/insira os links normais de suas fotos.</p>
                        </div>

                        {/* Codigos por Tamanho */}
                        <div className="space-y-2 border border-slate-100 p-3 bg-slate-50 rounded-2xl">
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Códigos de Produto por Tamanho</label>
                          <div className="space-y-1.5 mt-2">
                            {['15x20', '20x30', '25x35', '30x40', '40x50'].map((size) => {
                              const sizeCode = (newProduct.sizeCodes || {})[size] || '';
                              return (
                                <div key={size} className="flex items-center gap-2">
                                  <span className="text-xs font-semibold text-slate-600 w-16 shrink-0">{size}:</span>
                                  <input
                                    type="text"
                                    value={sizeCode}
                                    onChange={(e) => {
                                      const updatedCodes = {
                                        ...(newProduct.sizeCodes || {}),
                                        [size]: e.target.value
                                      };
                                      setNewProduct(prev => ({ ...prev, sizeCodes: updatedCodes }));
                                    }}
                                    placeholder="Ex: 872382"
                                    className="flex-1 border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono focus:ring-1 focus:ring-emerald-500 bg-white"
                                  />
                                </div>
                              );
                            })}
                          </div>
                          <p className="text-[9px] text-slate-400">Cadastre o código/SKU correspondente a cada tamanho. Eles serão exibidos no pedido final e na planilha vinculada.</p>
                        </div>

                        {/* Price & Category removed as requested */}

                        {/* IsAvailable Switch */}
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
                          <div>
                            <span className="block font-bold text-slate-800 text-xs">Exibir no Cardápio</span>
                            <span className="block text-[10px] text-slate-400">Ative para permitir novos pedidos.</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={newProduct.isAvailable !== false}
                            onChange={(e) => setNewProduct({ ...newProduct, isAvailable: e.target.checked })}
                            className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded"
                          />
                        </div>

                        <div className="flex gap-2 pt-2">
                          <button
                            type="submit"
                            className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors"
                          >
                            Salvar Alterações
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingProduct(false);
                              setEditingProduct(null);
                            }}
                            className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Products list (Occupies full content or side of form) */}
                  <div className={`${isAddingProduct ? 'lg:col-span-8' : 'lg:col-span-12'} grid grid-cols-1 md:grid-cols-2 gap-4`}>
                    {products.length === 0 ? (
                      <div className="col-span-full py-24 text-center bg-white rounded-3xl border border-slate-100">
                        <Package className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                        <h3 className="font-semibold text-slate-800 text-lg">Sem produtos cadastrados</h3>
                        <p className="text-slate-400 text-sm mt-1">
                          Adicione produtos acima para preencher o formulário para seus clientes.
                        </p>
                      </div>
                    ) : (
                      products.map(product => (
                        <div 
                          key={product.id}
                          className={`bg-white p-5 rounded-3xl border border-slate-100 shadow-2xs flex flex-col justify-between space-y-4 ${
                            !product.isAvailable ? 'opacity-60 border-slate-100 outline-1 outline-dashed outline-slate-200' : ''
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3 mb-2">
                              {/* Removed category & price as requested */}
                            </div>

                            <div className="flex gap-3 items-start">
                              <img 
                                src={getProductFallbackImage(product)} 
                                alt={product.name} 
                                className="w-16 h-16 object-cover rounded-2xl border border-slate-100 bg-slate-50 flex-shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0">
                                <h3 className="font-extrabold text-slate-900 leading-tight text-sm tracking-tight">{product.name}</h3>
                                <p className="text-slate-400 text-[11px] mt-1 leading-relaxed line-clamp-2">
                                  {product.description || 'Sem descrição cadastrada.'}
                                </p>
                                {product.sizeCodes && Object.values(product.sizeCodes).some(Boolean) && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {Object.entries(product.sizeCodes).map(([size, code]) => (
                                      code ? (
                                        <span key={size} className="text-[9px] font-mono bg-slate-50 border border-slate-150 px-1.5 py-0.5 rounded text-slate-600 font-bold">
                                          {size}: <span className="text-blue-600 font-extrabold">{code}</span>
                                        </span>
                                      ) : null
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-slate-50/80 flex items-center justify-between">
                            <span className={`text-[10px] font-bold ${
                              product.isAvailable 
                                ? 'text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md' 
                                : 'text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md'
                            }`}>
                              {product.isAvailable ? 'Disponível' : 'Indisponível'}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleEditClick(product)}
                                className="p-2 border border-slate-100 hover:bg-slate-50 rounded-xl text-slate-600 hover:text-slate-900 transition-colors"
                                title="Editar"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product.id)}
                                className={`p-2 border transition-all rounded-xl flex items-center gap-1 text-[11px] font-bold leading-none ${
                                  deletingProductId === product.id
                                    ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                                    : 'border-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                                }`}
                                title={deletingProductId === product.id ? "Clique novamente para confirmar!" : "Excluir"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {deletingProductId === product.id && <span>Excluir?</span>}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                </div>

              </div>
            )}

            {/* --- ADMIN TAB 3: CONFIG SPAN AND WEBHOOKS INFO --- */}
            {adminTab === 'settings' && tempSettings && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* General adjustments form */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* Webhook API Google Sheets settings */}
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs p-6 md:p-8 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                            Integração com Planilha Google
                          </h3>
                        </div>
                        <p className="text-xs text-slate-400">Insira sua URL longa do Apps Script para sincronizar todos os pedidos instantaneamente.</p>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => setIsTutorialOpen(true)}
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold rounded-xl flex items-center gap-1 transition-colors"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        Ver Passo a Passo (Manual)
                      </button>
                    </div>

                    <div className="space-y-2 pt-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Endpoint / Google Webhook URL</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          placeholder="Ex: https://script.google.com/macros/s/.../exec"
                          value={tempSettings.webhookUrl}
                          onChange={(e) => setTempSettings({ ...tempSettings, webhookUrl: e.target.value })}
                          className="flex-1 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleSaveSettings}
                          disabled={savingSettings}
                          className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-2xs hover:scale-[1.01] active:scale-[0.99] shrink-0 cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          {savingSettings ? 'Gravando...' : 'Salvar Link'}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Ao colar o seu link obtido do Google Apps Script acima, clique em <strong>Salvar Link</strong> para gravar a alteração. O sistema disparará uma notificação segura para sua planilha sempre que um cliente fechar um pedido.
                      </p>
                    </div>
                  </div>

                  {/* Business config and auth password changes */}
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs p-6 md:p-8 space-y-5">
                    <h3 className="font-extrabold text-slate-900 text-base">Configurações do Estabelecimento</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Name of business */}
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-600">Título do Formulário (Nome de sua Loja)</label>
                        <input
                          type="text"
                          value={tempSettings.shopName}
                          onChange={(e) => setTempSettings({ ...tempSettings, shopName: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-1.5 focus:ring-emerald-500"
                        />
                      </div>

                      {/* Modify admin password */}
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-600">Alterar Senha do Administrador</label>
                        <input
                          type="password"
                          placeholder="Nova senha de administrador"
                          value={newAdminPass}
                          onChange={(e) => setNewAdminPass(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-1.5 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-slate-50">
                      <button
                        onClick={handleSaveSettings}
                        disabled={savingSettings}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-all flex items-center gap-1.5 shadow-xs"
                      >
                        <Save className="w-4 h-4" />
                        {savingSettings ? 'Gravando...' : 'Salvar Alterações'}
                      </button>
                    </div>
                  </div>

                  {/* Product Categories configuration card */}
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs p-6 md:p-8 space-y-4">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">Categorias do Cardápio</h3>
                      <p className="text-xs text-slate-400 mt-1">Insira as marcas de separação dos produtos no catálogo.</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {tempSettings.categories.map(cat => (
                        <span 
                          key={cat} 
                          className="inline-flex items-center gap-1 px-3 py-1 bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
                        >
                          {cat}
                          <button
                            type="button"
                            onClick={() => removeCategory(cat)}
                            className="text-slate-400 hover:text-rose-600 font-bold transition-colors ml-1"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-2 max-w-sm pt-2">
                      <input
                        type="text"
                        placeholder="Ex: Sobremesas"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className="flex-1 border border-slate-200 rounded-xl px-3.5 py-1.5 text-xs focus:outline-none focus:ring-1.5 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={addCategory}
                        className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all"
                      >
                        Adicionar
                      </button>
                    </div>
                  </div>

                </div>

                {/* Specific Clients configuration (Right Column - 4 cols on Desktop) */}
                <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-100 shadow-2xs p-6 space-y-5">
                  <div className="space-y-1">
                    <h3 className="font-extrabold text-slate-950 text-base">Clientes Específicos</h3>
                    <p className="text-xs text-slate-400">Cadastre os nomes dos seus clientes de forma predefinida para que eles não precisem digitar e possam faturar de forma ágil.</p>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {tempSettings.predefinedClients && tempSettings.predefinedClients.length > 0 ? (
                      tempSettings.predefinedClients.map(client => (
                        <div key={client} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-medium text-slate-700">
                          <span>{client}</span>
                          <button
                            type="button"
                            onClick={() => removePredefinedClient(client)}
                            className="text-slate-400 hover:text-rose-600 transition-colors"
                            title="Remover"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 italic text-xs text-center py-4">Nenhum cliente específico cadastrado.</p>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-50">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide">Novo Cliente Específico</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Ex: Mercadinho do João"
                        value={newPredefinedClient}
                        onChange={(e) => setNewPredefinedClient(e.target.value)}
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1.5 focus:ring-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={addPredefinedClient}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all"
                      >
                        Gravar
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </main>

      {/* Footer Branding Statement */}
      {!(view === 'client' && activeFormTab === 'inicio') && (
        <footer className="py-6 border-t border-slate-100 text-center text-xs text-slate-400">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-3">
            <p>© 2026 {settings.shopName}. Sistema Próprio de Solicitações.</p>
            <div className="flex items-center gap-1 text-slate-350">
              <span>Interface de Alta Performance sem Cookies de Rastreamento</span>
            </div>
          </div>
        </footer>
      )}

      {/* Manual tutorial modal popup */}
      <TutorialModal isOpen={isTutorialOpen} onClose={() => setIsTutorialOpen(false)} />

    </div>
  );
}
