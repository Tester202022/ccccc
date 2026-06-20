/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, ShoppingCart, Send, MapPin, Truck, Store, Plus, Minus, 
  Check, Clock, MessageSquare, ChevronLeft, ChevronRight, Sparkles, 
  LayoutGrid, Smartphone, List, ArrowLeft, Eye, X, Star, Trash2
} from 'lucide-react';
import { Product, OrderItem, Order, Settings } from '../types';
import { getProductFallbackImage, getProductImageList } from '../utils';


const getDeterministicRating = (prod: Product) => {
  let sum = 0;
  const str = prod.id + (prod.name || '');
  for (let i = 0; i < str.length; i++) {
    sum += str.charCodeAt(i);
  }
  const possibleRatings = [4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.0];
  const ratingIndex = sum % possibleRatings.length;
  const rating = possibleRatings[ratingIndex];
  
  let label = 'Popular';
  if (rating === 5.0) label = 'Elite';
  else if (rating >= 4.8) label = 'Recomendado';
  else if (rating >= 4.6) label = 'Destaque';
  
  return { rating: rating.toFixed(1), label };
};

interface ClientOrderFormProps {
  settings: Settings;
  defaultLayout?: 'list' | 'one-by-one';
  onOrderSubmitted: (order: Order, whatsappMessage?: string, sheetSynced?: boolean, sheetError?: string) => void;
  onBackToShowcase?: () => void;
  onTabChange?: (tab: 'inicio' | 'pedido') => void;
}

export default function ClientOrderForm({ 
  settings, 
  defaultLayout = 'list', 
  onOrderSubmitted, 
  onBackToShowcase,
  onTabChange
}: ClientOrderFormProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const filteredProducts = selectedCategory === 'all'
    ? products
    : products.filter(p => p.category === selectedCategory);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<'inicio' | 'pedido'>('inicio');

  // Sync active navigation tab with parent
  useEffect(() => {
    onTabChange?.(activeTab);
  }, [activeTab, onTabChange]);

  // Layout & Mobile Navigation states
  const [layout, setLayout] = useState<'list' | 'one-by-one'>('list');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [videoMute, setVideoMute] = useState(true);

  // Form Fields
  const [clientType, setClientType] = useState<'predefined' | 'manual'>('manual');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState<'retirada' | 'entrega'>('entrega');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [observations, setObservations] = useState('');

  // Reset index when changing categories to keep bounds
  useEffect(() => {
    setCurrentIndex(0);
  }, [selectedCategory]);

  // Fetch products and categories on load
  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/api/products');
        if (response.ok) {
          const list = await response.json();
          setProducts(list.filter((p: Product) => p.isAvailable));
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    if (settings.categories && settings.categories.length > 0) {
      setCategories(settings.categories);
    }
  }, [settings]);

  // Local state for sizing configured for the current product indexes
  const [selectedSizes, setSelectedSizes] = useState<Record<string, { selected: boolean; quantity: number }>>({
    '15x20': { selected: false, quantity: 60 },
    '20x30': { selected: false, quantity: 60 },
    '25x35': { selected: false, quantity: 60 },
    '30x40': { selected: false, quantity: 60 },
    '40x50': { selected: false, quantity: 60 },
  });

  const [editingSize, setEditingSize] = useState<string | null>(null);
  const [modalQty, setModalQty] = useState<number>(60);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  // Track viewed products so the checkout button is only revealed once all items have been inspected
  const [viewedProductIds, setViewedProductIds] = useState<string[]>([]);

  const hasViewedAll = products.length === 0 || products.filter(p => p.isAvailable).every(p => viewedProductIds.includes(p.id));

  useEffect(() => {
    const currentProduct = filteredProducts[currentIndex];
    if (currentProduct) {
      setViewedProductIds(prev => {
        if (prev.includes(currentProduct.id)) return prev;
        return [...prev, currentProduct.id];
      });
    }
  }, [currentIndex, filteredProducts]);

  // Reset active photo index when active product changes
  useEffect(() => {
    setActivePhotoIndex(0);
  }, [currentIndex]);

  // Synchronize local size select state with cart contents for current index
  useEffect(() => {
    const currentProduct = filteredProducts[currentIndex];
    if (!currentProduct) return;

    const defaultSizes: Record<string, { selected: boolean; quantity: number }> = {
      '15x20': { selected: false, quantity: 3000 },
      '20x30': { selected: false, quantity: 3000 },
      '25x35': { selected: false, quantity: 3000 },
      '30x40': { selected: false, quantity: 3000 },
      '40x50': { selected: false, quantity: 3000 },
    };

    // Read cart elements
    cart.forEach(item => {
      if (item.product.id === currentProduct.id && item.size) {
        if (defaultSizes[item.size]) {
          defaultSizes[item.size].selected = true;
          defaultSizes[item.size].quantity = item.quantity;
        }
      }
    });

    setSelectedSizes(defaultSizes);
  }, [currentIndex, filteredProducts, cart]);

  // Cart actions
  const addToCart = (product: Product, size?: string) => {
    const actualSize = size || '30x40';
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id && item.size === actualSize);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id && item.size === actualSize
            ? { ...item, quantity: item.quantity + 1000 }
            : item
        );
      }
      return [...prev, { product, size: actualSize, quantity: 3000 }];
    });
  };

  const updateQuantity = (productId: string, size: string | undefined, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId && item.size === size) {
          const newQty = item.quantity + delta;
          const minQty = size ? 3000 : 1;
          if (newQty < minQty && delta < 0) {
            return null; // Remove from cart
          }
          return { ...item, quantity: Math.max(minQty, newQty) };
        }
        return item;
      }).filter(Boolean) as OrderItem[];
    });
  };

  const removeItemFromCart = (productId: string, size: string | undefined) => {
    setCart(prev => prev.filter(item => !(item.product.id === productId && item.size === size)));
  };

  const handleToggleSize = (sizeName: string) => {
    const product = filteredProducts[currentIndex];
    if (!product) return;

    setCart(prev => {
      const exists = prev.some(item => item.product.id === product.id && item.size === sizeName);
      if (exists) {
        return prev.filter(item => !(item.product.id === product.id && item.size === sizeName));
      } else {
        return [...prev, { product, size: sizeName, quantity: 60 }];
      }
    });
  };

  const handleChangeSizeQty = (sizeName: string, delta: number) => {
    const product = filteredProducts[currentIndex];
    if (!product) return;

    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === product.id && item.size === sizeName) {
          const newQty = Math.max(60, item.quantity + delta);
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Seu carrinho está vazio!');
      return;
    }
    if (!clientName.trim()) {
      alert('Por favor, informe seu nome!');
      return;
    }
    if (!clientPhone.trim()) {
      alert('Por favor, informe um telefone de contato!');
      return;
    }
    // Address is set default to A combinar via WhatsApp to prevent blocking form submission
    const finalAddress = deliveryAddress.trim() || 'A combinar via WhatsApp';

    setSubmitting(true);

    try {
      const orderPayload = {
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        deliveryType,
        deliveryAddress: finalAddress,
        observations: observations.trim() || undefined,
        items: cart,
        total: totalAmount
      };

      const response = await fetch('/api/orders/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Generate a well-formatted WhatsApp confirmation message
        const orderNum = result.order.orderNumber;
        const formattedDate = new Date(result.order.date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
        
        let messageText = `*📦 NOVO PEDIDO (${orderNum})*\n\n`;
        messageText += `*Cliente:* ${clientName}\n`;
        messageText += `*Contato:* ${clientPhone}\n`;
        messageText += `*Data:* ${formattedDate}\n`;
        messageText += `*Tipo:* 🚗 Entrega\n`;
        messageText += `*Endereço:* ${finalAddress}\n`;
        
        messageText += `\n*🛒 ITENS DO PEDIDO:*\n`;
        cart.forEach((item, index) => {
          const sizeTxt = item.size ? ` [Tam: ${item.size}]` : '';
          const code = (item.size && item.product.sizeCodes && item.product.sizeCodes[item.size]) || '';
          const codeTxt = code ? ` (Cód: ${code})` : '';
          messageText += `${index+1}. ${item.product.name}${sizeTxt}${codeTxt} _(x${item.quantity.toLocaleString('pt-BR')} pct)_\n`;
        });
        
        if (observations.trim()) {
          messageText += `\n\n*Observações:* _"${observations.trim()}"_`;
        }

        // Complete transition on parent
        onOrderSubmitted(result.order, messageText, result.sheetSynced, result.sheetError);
        setCart([]);
        setObservations('');
      } else {
        alert(result.message || 'Houve um problema ao processar seu pedido.');
      }
    } catch (err) {
      console.error('Error submitting order:', err);
      alert('Erro ao enviar pedido. Verifique sua conexão.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 py-2 lg:py-6 ${
      activeTab === 'inicio' 
        ? 'h-[calc(100dvh-100px)] overflow-hidden flex flex-col justify-center' 
        : 'lg:h-[calc(100dvh-120px)] lg:overflow-hidden lg:flex lg:flex-col'
    }`} id="client_order_container">
      


      {activeTab === 'inicio' && (
        <div className="max-w-md mx-auto text-center py-2 px-4 space-y-3 h-full max-h-[80vh] flex flex-col justify-center overflow-hidden touch-none select-none" id="welcome_tab_view">
          {/* Brand Presentation with no cluttered texts or badges */}
          <div className="space-y-0.5 shrink-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-[9px] font-black uppercase tracking-widest text-blue-600">
              <span className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
              Catálogo Oficial
            </span>
            <h1 className="text-xl md:text-3xl font-black tracking-tight leading-none uppercase text-slate-950 font-sans">
              SouPlastic Indústria
            </h1>
            <p className="text-blue-600 font-extrabold uppercase tracking-widest text-[9px]">
              Sacolas & Embalagens Express
            </p>
          </div>

          {/* Premium Banner centered & polished */}
          <div className="relative aspect-[16/10] w-full max-h-[24vh] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-lg group shrink">
            <img
              src="https://i.postimg.cc/Qt7txPy8/Whats-App-Image-2026-06-16-at-11-03-03.jpg"
              alt="SouPlastic Indústria"
              className="w-full h-full object-cover select-none"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Fazer Pedido button placed DIRECTLY beneath the video player as requested */}
          <div className="pt-1 shrink-0">
            <button
              onClick={() => setActiveTab('pedido')}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl shadow-lg hover:shadow-blue-600/10 transition-all transform active:scale-98 flex items-center justify-center gap-2 cursor-pointer border border-blue-500/25"
            >
              <ShoppingCart className="w-4 h-4 animate-bounce" />
              FAZER PEDIDO AGORA
            </button>
            <p className="text-[8px] text-center text-slate-400 mt-1.5 font-semibold uppercase tracking-wider">
              Abra os lançamentos e monte seu orçamento direto para o WhatsApp
            </p>
          </div>
        </div>
      )}

      {activeTab === 'pedido' && (
        <div className="fixed inset-0 z-50 bg-[#f8fafc] lg:relative lg:inset-auto lg:bg-transparent flex flex-col h-[100dvh] lg:h-full lg:grid lg:grid-cols-12 lg:gap-6 overflow-hidden" id="catalog_section">
        
          {/* Left Column: Product Selector, constrained with inner scroll so page NEVER scrolls */}
          <div className="lg:col-span-7 flex flex-col h-full overflow-hidden bg-white lg:rounded-3xl lg:border lg:border-slate-100 lg:shadow-xs">
            
            {/* Mobile Header (Only on mobile/tablet screen) */}
            <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-slate-100 shrink-0 select-none">
              <div className="flex items-center gap-1">
                <span className="text-[12px] font-black tracking-widest uppercase text-blue-600 leading-none">SouPlastic</span>
              </div>
              <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest">PEDIDO & ORÇAMENTO</div>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:flex items-center justify-between bg-slate-100/50 p-4 shrink-0 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600 animate-pulse" />
                <span className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">
                  Lançamentos em Destaque
                </span>
              </div>
              <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                Montando Orçamento
              </span>
            </div>


            
            {loading ? (
              <div className="flex flex-col items-center justify-center p-12 bg-white flex-1">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                <p className="text-slate-400 text-xs">Acessando catálogo...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center bg-white flex-1 flex flex-col justify-center items-center">
                <ShoppingBag className="w-12 h-12 text-slate-200 mb-3" />
                <p className="text-slate-600 font-bold text-sm">Sem produtos nesta categoria</p>
                <p className="text-slate-400 text-xs mt-1">Configure produtos no painel administrador.</p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0 overflow-hidden" id="stories_mode_container">
                {(() => {
                  const product = filteredProducts[currentIndex];
                  if (!product) return null;

                  return (
                    <div className="flex-1 flex flex-col min-h-0 justify-between bg-slate-50 animate-fade-in">
                      
                      {/* Product Image Slider (iFood style cover colored canvas) */}
                      {(() => {
                        const productImages = getProductImageList(product);
                        const currentImg = productImages[0] || getProductFallbackImage(product);
                        return (
                          <div className="h-[170px] min-[375px]:h-[210px] sm:h-[280px] md:h-[310px] lg:h-[360px] w-full relative overflow-hidden bg-white select-none shrink-0 rounded-b-[2rem] border-b border-slate-150 shadow-2xs">
                            
                            {/* SVG Geometric pattern decoration on background */}
                            <div className="absolute inset-0 opacity-40 pointer-events-none">
                              <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                  <pattern id="grid_pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3"/>
                                  </pattern>
                                </defs>
                                <rect width="100%" height="100%" fill="url(#grid_pattern)" />
                              </svg>
                            </div>

                            {/* Floating Page indicator (Centered at the top) */}
                            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                              <div className="px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700/20 text-white text-[10px] font-black tracking-widest uppercase shadow-md leading-none">
                                {currentIndex + 1} / {filteredProducts.length}
                              </div>
                            </div>



                            {/* Center-floating high quality product image with shadow */}
                            <img 
                              src={currentImg} 
                              alt={product.name} 
                              className="w-full h-full object-contain p-3 transition-all duration-500 scale-100 hover:scale-102" 
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                const fallback = getProductFallbackImage(product);
                                if (target.src !== fallback) {
                                  target.src = fallback;
                                }
                              }}
                            />
                            
                            {/* Subtle dark bottom scrim overlay */}
                            

                            {/* Configured Item count badge floating */}
                            {cart.some(item => item.product.id === product.id) && (
                              <div className="absolute bottom-4 left-4 z-20">
                                <span className="px-2.5 py-1 bg-emerald-600 border border-emerald-500/20 text-white text-[9px] font-black tracking-widest uppercase rounded flex items-center gap-1.5 shadow-md">
                                  <Check className="w-2.5 h-2.5" />
                                  Conf.- {cart.filter(item => item.product.id === product.id).length} tam.
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Overlapping Curved Body Container (iFood sheet look) */}
                      <div className="-mt-6 rounded-t-[32px] bg-white relative z-10 border-t border-slate-100/50 shadow-2xl flex-1 flex flex-col min-h-0 overflow-hidden">
                        <div className="p-4 sm:p-5 lg:p-6 flex-1 overflow-y-auto space-y-3 sm:space-y-4 min-h-0">
                          
                          <div className="space-y-4">
                            {/* iFood Row: Ratings badge */}
                            <div className="shrink-0 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  {(() => {
                                    const { rating, label } = getDeterministicRating(product);
                                    return (
                                      <span className="px-2 py-0.5 bg-amber-500 text-white text-[9px] font-black rounded flex items-center gap-1 shadow-2xs uppercase tracking-wider">
                                        <Star className="w-2.5 h-2.5 fill-white stroke-[2.5]" />
                                        {rating} ({label})
                                      </span>
                                    );
                                  })()}
                                  <span className="text-[8px] uppercase font-black tracking-widest text-[#001D3D] bg-[#001D3D]/5 px-2 py-0.5 rounded">
                                    Alta Qualidade
                                  </span>
                                </div>
                              </div>

                              {/* Title & Description of Product */}
                              <div className="space-y-0.5">
                                <h3 className="text-base sm:text-lg lg:text-xl font-black text-slate-900 font-sans tracking-tight leading-tight uppercase">
                                  {product.name}
                                </h3>
                                {product.description && (
                                  <p className="text-[11px] sm:text-xs text-slate-500 leading-normal sm:leading-relaxed font-semibold line-clamp-2">
                                    {product.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Sizes grid styled exactly like custom interactive add-ons */}
                            <div className="space-y-1.5 pt-3 border-t border-slate-100 shrink-0">
                              <p className="text-[10px] font-black text-[#001d3d] uppercase tracking-widest flex items-center gap-1 pb-1">
                                <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                                Escolha seus tamanhos:
                              </p>
                              
                              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5" id="sizing_grid_selector">
                                {Object.entries(selectedSizes)
                                  .filter(([sizeName]) => {
                                    const code = product.sizeCodes?.[sizeName];
                                    return code && code.trim() !== "";
                                  })
                                  .map(([sizeName, val]: [string, any]) => {
                                    return (
                                      <div 
                                        key={sizeName}
                                        onClick={() => {
                                          setEditingSize(sizeName);
                                          setModalQty(val.selected ? val.quantity : 60);
                                        }}
                                        className={`p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer flex flex-col items-center justify-center text-center select-none active:scale-95 duration-100 ${
                                          val.selected 
                                            ? 'border-blue-600 bg-blue-50/20 shadow-3xs ring-1 ring-blue-600' 
                                            : 'border-slate-200 hover:border-blue-200 bg-slate-50/25 hover:bg-slate-50'
                                        }`}
                                      >
                                        <span className={`text-[11px] sm:text-xs font-black tracking-tight ${val.selected ? 'text-blue-700 font-extrabold' : 'text-slate-700 font-bold'}`}>
                                          {sizeName}
                                        </span>
                                        {product.sizeCodes?.[sizeName] && (
                                          <span className="text-[8px] font-extrabold text-slate-500 font-mono">
                                            {product.sizeCodes[sizeName]}
                                          </span>
                                        )}
                                        {val.selected ? (
                                          <span className="text-[9px] font-black text-blue-600 font-mono mt-0.5 leading-none">
                                            {val.quantity.toLocaleString('pt-BR')} pct
                                          </span>
                                        ) : (
                                          <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 mt-0.5 leading-none">
                                            Toque p/ add
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Sticky action order footer looking 100% exactly like iFood button style */}
                        <div className="p-4 bg-white border-t border-slate-120/70 shrink-0 space-y-3 shadow-[0_-8px_24px_rgba(15,23,42,0.06)] relative z-20">
                            
                            {/* Selected summary description overlay */}
                            {cart.some(item => item.product.id === product.id) ? (
                              <div className="flex justify-between items-center bg-blue-50/30 p-2.5 rounded-xl border border-blue-100/50">
                                <div className="flex items-center gap-1.5">
                                  <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                                  <span className="text-[10px] uppercase font-black text-slate-700">Tamanhos configurados</span>
                                </div>
                                <span className="text-[10px] text-blue-700 font-black tracking-wide font-mono bg-blue-100/60 px-2 py-0.5 rounded-md">
                                  {cart.filter(item => item.product.id === product.id).reduce((sum, i) => sum + i.quantity, 0).toLocaleString('pt-BR')} pct
                                </span>
                              </div>
                            ) : null}

                            {/* Voltar and Proximo / Finalizar Pedido Navigation Row */}
                            <div className="flex gap-3 w-full select-none pt-1">
                              {currentIndex === filteredProducts.length - 1 ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (cart.length > 0) {
                                      if (hasViewedAll) {
                                        setIsCartOpen(true);
                                      } else {
                                        alert(`Por favor, visualize todos os produtos (${viewedProductIds.length}/${products.filter(p => p.isAvailable).length}) para concluir.`);
                                      }
                                    } else {
                                      alert('Selecione pelo menos um tamanho e quantidade antes de finalizar o pedido!');
                                    }
                                  }}
                                  disabled={cart.length > 0 && !hasViewedAll}
                                  className={`w-full py-4 text-white font-black rounded-xl flex items-center justify-center gap-2.5 shadow-md active:scale-98 transition-all tracking-wider uppercase text-sm cursor-pointer ${
                                    cart.length > 0
                                      ? (hasViewedAll ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/25' : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none')
                                      : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                                  }`}
                                >
                                  <ShoppingBag className="w-5 h-5" />
                                  Finalizar Pedido
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={currentIndex === 0}
                                    onClick={() => {
                                      if (currentIndex > 0) {
                                        setCurrentIndex(prev => prev - 1);
                                      }
                                    }}
                                    className={`flex-1 py-3.5 font-black rounded-xl flex items-center justify-center gap-1 bg-white border uppercase text-xs transition-transform active:scale-98 cursor-pointer ${
                                      currentIndex === 0
                                        ? 'border-slate-150 text-slate-300 bg-slate-50 cursor-not-allowed shadow-none'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700 shadow-3xs'
                                    }`}
                                  >
                                    <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                                    Voltar
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (currentIndex < filteredProducts.length - 1) {
                                        setCurrentIndex(prev => prev + 1);
                                      }
                                    }}
                                    className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl flex items-center justify-center gap-1 shadow-md hover:shadow-blue-500/10 transition-transform active:scale-98 tracking-wider uppercase text-xs cursor-pointer"
                                  >
                                    Próximo
                                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                      </div>

                    </div>
                  );
                })()}
              

            </div>
          )}
        </div>

        {/* Right Column: Traditional Checkout Panel & Summary, constrained, never causes body scroll */}
        <div className="hidden lg:flex lg:col-span-5 flex-col h-full overflow-hidden" id="desktop_checkout_aside">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 lg:p-8 flex-col flex h-full justify-between space-y-4">
            
            <div className="space-y-4 flex-1 flex flex-col overflow-hidden min-h-0">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wider pb-3 border-b border-slate-100 shrink-0">
                <ShoppingBag className="w-5 h-5 text-blue-600 animate-bounce" />
                Resumo do Pedido ({totalItems.toLocaleString('pt-BR')} itens)
              </h2>

            {cart.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500 font-bold">Carrinho Vazio</p>
                <p className="text-xs text-slate-400 mt-1 max-w-[200px] mx-auto">Adicione produtos ao pedido para prosseguir para o WhatsApp.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                {cart.map((item, index) => (
                  <div key={`${item.product.id}-${item.size || ''}-${index}`} className="py-3 flex items-center justify-between text-sm">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-900 leading-tight">
                        {item.product.name} {item.size ? `${item.size}; ` : ''}{item.quantity.toLocaleString('pt-BR')} pct
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => removeItemFromCart(item.product.id, item.size)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Remover Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="border-t border-slate-100 pt-6 space-y-4">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Identificação do Cliente</h3>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-600">Nome ou Razão Social <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Seu Nome / Razão Social"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-600">WhatsApp / Telefone <span className="text-red-500">*</span></label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Ex: (11) 99999-9999"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || cart.length === 0 || !hasViewedAll}
                className={`w-full mt-2 py-4 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-transform active:scale-98 shadow-xs cursor-pointer ${
                  (cart.length === 0 || !hasViewedAll) ? 'bg-slate-350 cursor-not-allowed shadow-none' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 animate-pulse" />
                    Finalizar Pedido
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

      </div>
      )}

      {/* MOBILE LOWER FLOAT BAR (IF PRODUCTS ARE ADDED AND USER IS IN PORTRAIT PHONES) */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md p-4 border-t border-slate-100 shadow-xl flex flex-col gap-2 lg:hidden animate-slide-up select-none">
          <button
            type="button"
            disabled={!hasViewedAll}
            onClick={() => {
              if (hasViewedAll) {
                setIsCartOpen(true);
              }
            }}
            className={`w-full py-3 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 transform active:scale-95 transition-all cursor-pointer ${
              hasViewedAll 
                ? 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg' 
                : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Finalizar Pedido
          </button>
          {!hasViewedAll && (
            <div className="text-center font-bold text-[10px] text-slate-500 uppercase tracking-widest flex items-center justify-center gap-1.5 leading-snug">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse shrink-0" />
              <span>Visualize todos os produtos para liberar ({viewedProductIds.length}/{products.filter(p => p.isAvailable).length})</span>
            </div>
          )}
        </div>
      )}

      {/* MOBILE SLIDE-UP CHECKOUT DRAWER (MOBILE BOTTOM SHEET CORTINA) */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden lg:hidden" id="mobile_checkout_drawer">
            
            {/* Dark mask overlay backdrop */}
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 0.5 }}
               exit={{ opacity: 0 }}
               onClick={() => setIsCartOpen(false)}
               className="absolute inset-0 bg-slate-950 cursor-pointer"
            />

            {/* Bottom sliding up drawer envelope */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[32px] shadow-2xl border-t border-slate-100 max-h-[92vh] overflow-y-auto flex flex-col justify-between"
            >
              
              {/* Drawer handle indicator */}
              <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto my-3 shrink-0" />

              <div className="px-6 pb-6 space-y-6 flex-1">
                
                {/* Header title */}
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-blue-600" />
                    Carrinho Móvel
                  </h3>
                  <button 
                    onClick={() => setIsCartOpen(false)}
                    className="p-2 border border-slate-100 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Items collection list mapping */}
                {cart.length === 0 ? (
                  <div className="py-12 text-center">
                    <ShoppingCart className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                    <p className="text-slate-400 text-sm font-semibold">O carrinho continua sem itens.</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-56 overflow-y-auto pr-1">
                    {cart.map((item, index) => (
                      <div key={`${item.product.id}-${item.size || ''}-${index}`} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center text-xs">
                        <div className="space-y-0.5 min-w-0 flex-1 pr-2">
                          <p className="font-bold text-slate-900 truncate">
                            {item.product.name} {item.size ? `${item.size}; ` : ''}{item.quantity.toLocaleString('pt-BR')} pct
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => removeItemFromCart(item.product.id, item.size)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover Item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Form configuration and identify inputs */}
                {cart.length > 0 && (
                  <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                    <div className="space-y-4 pt-2 border-t border-slate-100">
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Dados Para Faturamento</h4>

                      {/* Name input */}
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-600">Seu Nome / Razão Social <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="Digite seu nome ou empresa"
                          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 text-xs focus:outline-none focus:ring-1.5 focus:ring-blue-500"
                          required
                        />
                      </div>

                      {/* Phone contact */}
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-600">WhatsApp para contato <span className="text-red-500">*</span></label>
                        <input
                          type="tel"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          placeholder="Ex: (11) 99999-9999"
                          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 text-xs focus:outline-none focus:ring-1.5 focus:ring-blue-500"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || cart.length === 0 || !hasViewedAll}
                      className={`w-full py-4 text-white font-black rounded-2xl text-sm flex items-center justify-center gap-2 active:scale-98 transition-transform cursor-pointer ${
                        (submitting || cart.length === 0 || !hasViewedAll) ? 'bg-slate-350 cursor-not-allowed shadow-none' : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      {submitting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Enviando...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          Finalizar Pedido
                        </>
                      )}
                    </button>
                  </form>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sizing quantity selector modal dialog overlay */}
      {editingSize && (() => {
        const sizeName = editingSize;
        const isSelected = selectedSizes[sizeName]?.selected;
        const product = filteredProducts[currentIndex];
        if (!product) return null;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none animate-fade-in" id="quantity_modal_overlay">
            <div 
              className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-100 max-h-[90vh] flex flex-col animate-scale-up"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div>
                  <span className="text-[10px] uppercase font-black text-blue-600 tracking-wider">Ajustar Quantidade</span>
                  <h4 className="text-base font-black text-slate-900 mt-0.5">Tamanho {sizeName}</h4>
                </div>
                <button 
                  type="button"
                  onClick={() => setEditingSize(null)}
                  className="w-8 h-8 rounded-full bg-slate-200/55 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body with Minus/Plus selectors */}
              <div className="p-8 flex flex-col items-center justify-center space-y-6">
                <p className="text-xs font-semibold text-slate-400 text-center uppercase tracking-wide">
                  Informe a quantidade desejada:
                </p>
                
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => setModalQty(prev => Math.max(60, prev - 20))}
                    disabled={modalQty <= 60}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md ${
                      modalQty <= 60 
                        ? 'text-slate-350 bg-slate-100 border border-slate-250 cursor-not-allowed shadow-none' 
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 active:scale-95 hover:border-slate-300 pointer-events-auto'
                    }`}
                  >
                    <Minus className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  <div className="flex flex-col items-center">
                    <span className="text-3xl font-black text-slate-800 font-mono tracking-tight">
                      {modalQty.toLocaleString('pt-BR')}
                    </span>
                    <span className="text-[9px] uppercase font-black text-slate-400 tracking-widest mt-1">pacotes (pct)</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModalQty(prev => prev + 20)}
                    className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center transition-all active:scale-95 shadow-md shadow-blue-600/15 hover:bg-blue-700 pointer-events-auto"
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </div>

                <p className="text-[10px] text-slate-400 font-medium text-center bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  Quantidade mínima de <span className="font-bold text-slate-700 font-mono">60 pct</span> por tamanho.
                </p>
              </div>

              {/* Footer/Actions */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex gap-3">
                {isSelected && (
                  <button
                    type="button"
                    onClick={() => {
                      // Remove size from cart
                      setCart(prev => prev.filter(item => !(item.product.id === product.id && item.size === sizeName)));
                      setEditingSize(null);
                    }}
                    className="px-4 py-3 border border-red-200 hover:border-red-300 bg-red-50 hover:bg-red-100/50 text-red-600 font-extrabold text-xs tracking-wider rounded-xl transition-all uppercase flex-1 cursor-pointer text-center"
                  >
                    Remover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    // Update/Add size to cart with selected qty
                    setCart(prev => {
                      const itemExists = prev.some(item => item.product.id === product.id && item.size === sizeName);
                      if (itemExists) {
                        return prev.map(item => 
                          item.product.id === product.id && item.size === sizeName
                            ? { ...item, quantity: modalQty }
                            : item
                        );
                      } else {
                        return [...prev, { product, size: sizeName, quantity: modalQty }];
                      }
                    });
                    setEditingSize(null);
                  }}
                  className="py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs tracking-wider rounded-xl transition-all uppercase flex-1 cursor-pointer shadow-lg shadow-blue-500/10 text-center"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
