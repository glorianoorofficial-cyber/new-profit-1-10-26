
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, Megaphone, PlusCircle, Table, BarChart3, Users, 
  LogOut, DollarSign, TrendingUp, Package, Bot, AlertTriangle, 
  CheckCircle2, Loader2, ShieldCheck, Link, Globe, Key, Lock, User,
  Plus, RotateCcw, Shield, Trash2, Calendar, ChevronRight, Settings, Info, List,
  Printer, Save, Search, FileText, Send, Sparkles, Terminal, Code, Cpu, Eye, UserPlus, Fingerprint,
  TrendingDown, ShoppingCart, Percent, Trash, History, ExternalLink, X, Edit, Filter, Download,
  Wallet, FileUp, UserCheck, UserX, Zap
} from 'lucide-react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { GoogleGenAI } from "@google/genai";
import { ViewType, AuthUser, UserAccount, ProductEntry, OrderBatch, DailyCost, ChatMessage, AgentTask } from './types';
import OrdersPage from './OrdersPage';
import UserManagementPage from './UserManagementPage';
import InvoiceImporter from './InvoiceImporter';
import TrendingProductsHub from './TrendingProductsHub';
import { ApiService } from './api';

export const PERMISSIONS = [
  { id: 'view_dashboard', label: 'View Dashboard' },
  { id: 'ad_cost_manager', label: 'Ad & Cost Manager' },
  { id: 'add_entry', label: 'Ad Entry (Add Data)' },
  { id: 'view_data_sheet', label: 'View Data Sheet' },
  { id: 'view_summary', label: 'View Summary Report' },
  { id: 'admin_users', label: 'Admin (Manage Users)' }
];

const MasterModal = ({ 
  title, 
  items, 
  type, 
  isOpen, 
  onClose,
  newItemName,
  setNewItemName,
  newItemRate,
  setNewItemRate,
  handleAddItem,
  handleDeleteItem,
  startEditingMaster,
  editingMasterName,
  setEditingMasterName
}: { 
  title: string, 
  items: any[], 
  type: 'page' | 'product', 
  isOpen: boolean, 
  onClose: () => void,
  newItemName: string,
  setNewItemName: (v: string) => void,
  newItemRate: string,
  setNewItemRate: (v: string) => void,
  handleAddItem: (type: 'page' | 'product') => void,
  handleDeleteItem: (type: 'page' | 'product', name: string) => void,
  startEditingMaster: (item: any) => void,
  editingMasterName: string | null,
  setEditingMasterName: (v: string | null) => void
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-300">
        <div className="flex justify-between items-center mb-8">
          <h3 className="text-xl font-black text-slate-800 tracking-tight">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>
        
        <div className="space-y-4 mb-8">
          <div className={`flex ${type === 'product' ? 'flex-col' : ''} gap-2`}>
            <input 
              type="text" 
              placeholder={`Item name...`}
              className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-50 font-bold text-sm"
              value={newItemName}
              onChange={e => setNewItemName(e.target.value)}
            />
            {type === 'product' && (
              <input 
                type="number" 
                placeholder="Default Rate (TK)"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-50 font-bold text-sm"
                value={newItemRate}
                onChange={e => setNewItemRate(e.target.value)}
              />
            )}
            <div className="flex gap-2">
              <button 
                onClick={() => handleAddItem(type)}
                className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100"
              >
                {editingMasterName ? 'Update' : 'Add'} {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
              {editingMasterName && (
                <button 
                  onClick={() => { setEditingMasterName(null); setNewItemName(''); setNewItemRate(''); }}
                  className="px-4 py-3 bg-slate-100 text-slate-600 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
          {items.map(item => {
            const itemName = typeof item === 'string' ? item : item.name;
            const itemLabel = typeof item === 'string' ? item : `${item.name} (৳${item.rate})`;
            return (
              <div key={itemName} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-2xl group hover:border-indigo-200 transition-all">
                <span className="font-bold text-sm text-slate-700">{itemLabel}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => startEditingMaster(item)}
                    className="p-2 text-slate-300 hover:text-indigo-500 transition-colors"
                  >
                    <Edit size={16} />
                  </button>
                  <button 
                    onClick={() => handleDeleteItem(type, itemName)}
                    className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
          {items.length === 0 && (
            <p className="text-center py-8 text-slate-400 font-bold italic text-xs">No {type}s added yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  
  // Cloud-synced state
  const [managedPages, setManagedPages] = useState<string[]>([]);
  const [managedProducts, setManagedProducts] = useState<{name: string, rate: number}[]>([]);
  const [entries, setEntries] = useState<OrderBatch[]>([]);
  const [dailyCosts, setDailyCosts] = useState<DailyCost[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [salaryConfigs, setSalaryConfigs] = useState<Record<string, { id: string, name: string, monthly: number }[]>>({});
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});

  // Sync with cloud on login
  useEffect(() => {
    if (user) {
      const syncData = async () => {
        setIsSyncing(true);
        try {
          const [master, costs, batchEntries, salaries, att, allUsers] = await Promise.all([
            ApiService.fetchMasterData(),
            ApiService.fetchAdCosts(),
            ApiService.fetchEntries(),
            ApiService.fetchSalaryConfigs(),
            ApiService.fetchAttendance(),
            ApiService.fetchUsers()
          ]);
          setManagedPages(master.pages);
          setManagedProducts(master.products);
          setDailyCosts(costs);
          setEntries(batchEntries);
          setSalaryConfigs(salaries);
          setAttendance(att);
          setUsers(allUsers);
        } catch (e) {
          console.error("Cloud synchronization failed", e);
        } finally {
          setIsSyncing(false);
        }
      };
      syncData();
    }
  }, [user]);

  const [isPageModalOpen, setIsPageModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemRate, setNewItemRate] = useState<string>('');
  const [editingMasterName, setEditingMasterName] = useState<string | null>(null);

  const [adFilter, setAdFilter] = useState({ q: '', date: '' });
  const [sheetDateFilter, setSheetDateFilter] = useState('');
  const [summaryTab, setSummaryTab] = useState<'matrix' | 'category'>('matrix');
  const [sumMonthFilter, setSumMonthFilter] = useState('');
  const [sumDayFilter, setSumDayFilter] = useState('');
  
  const [batchForm, setBatchForm] = useState<Omit<OrderBatch, 'id'>>({
    date: new Date().toISOString().split('T')[0],
    pageName: '',
    products: [{ id: '1', name: '', quantity: 0, salePrice: 0, buyPrice: 0 }],
    sharedCosts: { dollar: 0, rate: 0, adCost: 0, salary: 0, returnExpected: 20 },
    officeCosts: { totalOrders: 0, mngSalary: 0, officeCost: 0, bonus: 0, manualAdjust: 0 },
    logistics: { deliveryCharge: 120, packingCost: 10, codPercentage: 1 }
  });

  const currentBatchQty = useMemo(() => {
    return batchForm.products.reduce((sum: number, p) => sum + (Number(p.quantity) || 0), 0);
  }, [batchForm.products]);

  const currentAdCostH = useMemo(() => {
    return (Number(batchForm.sharedCosts.dollar) || 0) * (Number(batchForm.sharedCosts.rate) || 0);
  }, [batchForm.sharedCosts.dollar, batchForm.sharedCosts.rate]);

  const [editingCostId, setEditingCostId] = useState<string | null>(null);
  const [adForm, setAdForm] = useState({
    date: new Date().toISOString().split('T')[0],
    pageName: '',
    dollar: 0,
    rate: 0,
    salary: 0
  });

  const liveTotalAdCost = useMemo(() => {
    return (Number(adForm.dollar) || 0) * (Number(adForm.rate) || 0);
  }, [adForm.dollar, adForm.rate]);

  const filteredAdCosts = useMemo(() => {
    return dailyCosts.filter(cost => {
      const matchesSearch = cost.pageName.toLowerCase().includes(adFilter.q.toLowerCase());
      const matchesDate = adFilter.date ? cost.date === adFilter.date : true;
      return matchesSearch && matchesDate;
    });
  }, [dailyCosts, adFilter]);

  const dashboardStats = useMemo(() => {
    const totalAdCost = dailyCosts.reduce((acc: number, curr) => acc + curr.totalAdCost, 0);
    const totalProfit = entries.reduce((acc: number, entry) => {
      const entryProfit = entry.products.reduce((pAcc: number, p) => pAcc + ((p.salePrice - p.buyPrice) * (Number(p.quantity) || 0)), 0);
      return acc + entryProfit;
    }, 0);
    const totalOrders = entries.reduce((acc: number, entry) => {
      const entryOrders = entry.products.reduce((pAcc: number, p) => pAcc + (Number(p.quantity) || 0), 0);
      return acc + entryOrders;
    }, 0);
    return { totalProfit, totalAdCost, totalOrders };
  }, [entries, dailyCosts]);

  const flattenedSheetRows = useMemo(() => {
    const dateFilteredEntries = sheetDateFilter 
      ? entries.filter(e => e.date === sheetDateFilter) 
      : entries;

    const rows: any[] = [];
    dateFilteredEntries.forEach(batch => {
      const batchQty = batch.products.reduce((acc: number, p) => acc + (Number(p.quantity) || 0), 0);
      batch.products.forEach(product => {
        const qty = Number(product.quantity) || 0;
        if (qty === 0) return;
        const unitBatchAd = batchQty > 0 ? (batch.sharedCosts.dollar * batch.sharedCosts.rate) / batchQty : 0;
        const unitBatchSalary = batchQty > 0 ? batch.sharedCosts.salary / batchQty : 0;
        const totalUnitCost = product.buyPrice + unitBatchAd + unitBatchSalary + (product.salePrice * batch.logistics.codPercentage / 100) + (product.salePrice * batch.sharedCosts.returnExpected / 100) + batch.logistics.deliveryCharge + batch.logistics.packingCost;
        rows.push({
          date: batch.date, page: batch.pageName, product: product.name, buyPrice: product.buyPrice,
          dollar: batch.sharedCosts.dollar, rate: batch.sharedCosts.rate, calculatedDollar: unitBatchAd,
          pageSalary: unitBatchSalary, mngSalary: 0, bonus: 0, officeCost: 0, cod: 0, returnCost: 0,
          delivery: batch.logistics.deliveryCharge, packing: batch.logistics.packingCost,
          total: product.salePrice, profit: product.salePrice - totalUnitCost, qty: qty
        });
      });
    });
    return rows;
  }, [entries, sheetDateFilter]);

  const summaryData = useMemo(() => {
    const filteredEntries = entries.filter(e => {
      if (sumDayFilter) return e.date === sumDayFilter;
      if (sumMonthFilter) return e.date.startsWith(sumMonthFilter);
      return true;
    });

    const dates = Array.from(new Set(filteredEntries.map(e => e.date))).sort();
    const pages = Array.from(new Set(filteredEntries.map(e => e.pageName))).sort();
    const matrix: Record<string, Record<string, number>> = {};
    pages.forEach((p: string) => {
      matrix[p] = {};
      dates.forEach((d: string) => {
        const pageDayEntries = filteredEntries.filter(e => e.pageName === p && e.date === d);
        let dayProfit = 0;
        pageDayEntries.forEach(batch => {
          const batchQty = batch.products.reduce((acc: number, prod) => acc + (Number(prod.quantity) || 0), 0);
          batch.products.forEach(prod => {
            const qty = Number(prod.quantity) || 0;
            const unitBatchAd = batchQty > 0 ? (batch.sharedCosts.dollar * batch.sharedCosts.rate) / batchQty : 0;
            const unitBatchSalary = batchQty > 0 ? batch.sharedCosts.salary / batchQty : 0;
            const unitCOD = (prod.salePrice * batch.logistics.codPercentage) / 100;
            const unitReturn = (prod.salePrice * batch.sharedCosts.returnExpected) / 100;
            const totalUnitCost = prod.buyPrice + unitBatchAd + unitBatchSalary + unitCOD + unitReturn + batch.logistics.deliveryCharge + batch.logistics.packingCost;
            dayProfit += (prod.salePrice - totalUnitCost) * qty;
          });
        });
        (matrix[p] as Record<string, number>)[d] = dayProfit;
      });
    });

    const breakdown: Record<string, Record<string, number>> = {};
    const categories = ['TOTAL MAILER DAM', 'TOTAL DOLLAR', 'TOTAL SALARY', 'BONUS', 'OFFICE COST', 'COD', 'RETURN COST', 'DELIVERY CHARGE', 'PACKING COST', 'TOTAL COST', 'TOTAL ORDER', 'TOTAL DELIVERED AMOUNT', 'NET PROFIT'];

    categories.forEach((cat: string) => {
      breakdown[cat] = {};
      dates.forEach((d: string) => {
        const dayEntries = filteredEntries.filter(e => e.date === d);
        let val = 0;
        dayEntries.forEach(batch => {
          const batchQty = batch.products.reduce((acc, prod) => acc + (Number(prod.quantity) || 0), 0);
          switch(cat) {
            case 'TOTAL MAILER DAM': val += batch.products.reduce((acc, p) => acc + (p.buyPrice * p.quantity), 0); break;
            case 'TOTAL DOLLAR': val += (batch.sharedCosts.dollar * batch.sharedCosts.rate); break;
            case 'TOTAL SALARY': val += batch.sharedCosts.salary; break;
            case 'TOTAL ORDER': val += batchQty; break;
            case 'TOTAL DELIVERED AMOUNT': val += batch.products.reduce((acc, p) => acc + (p.salePrice * p.quantity), 0); break;
          }
        });
        (breakdown[cat] as Record<string, number>)[d] = val;
      });
    });
    return { dates, pages, matrix, breakdown };
  }, [entries, sumMonthFilter, sumDayFilter]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const matchedUser = await ApiService.login(credentials.username);
      
      if (matchedUser) {
        // Support both schema variations (isActive vs is_active)
        const active = matchedUser.isActive !== false && matchedUser.is_active !== false;
        
        if (!active) {
          alert('Account deactivated.');
        } else if (matchedUser.password === credentials.password) {
          setUser({ ...matchedUser, token: 'session-' + Date.now() });
        } else {
          alert('Invalid password.');
        }
      } else {
        alert('Username not found.');
      }
    } catch (err) {
      console.error("Login component error:", err);
      alert('Authentication failure. Database unreachable or configuration error.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAddBatch = async () => {
    if (currentBatchQty === 0) return alert('Batch orders cannot be zero');
    const newBatch: OrderBatch = { 
      ...batchForm, 
      id: Date.now().toString(),
      sharedCosts: { ...batchForm.sharedCosts, adCost: currentAdCostH },
      officeCosts: { ...batchForm.officeCosts, totalOrders: currentBatchQty }
    };
    setIsSyncing(true);
    await ApiService.saveEntry(newBatch);
    setEntries(prev => [newBatch, ...prev]);
    setIsSyncing(false);
    alert('Entry pushed to cloud!');
    setBatchForm(prev => ({ ...prev, products: [{ id: '1', name: '', quantity: 0, salePrice: 0, buyPrice: 0 }] }));
  };

  const handleSaveAdCost = async () => {
    if (!adForm.pageName) return alert('Select a page');
    const totalAdCost = liveTotalAdCost;
    const costData: DailyCost = { ...adForm, id: editingCostId || Date.now().toString(), totalAdCost };
    
    setIsSyncing(true);
    await ApiService.saveAdCost(costData);
    if (editingCostId) {
      setDailyCosts(prev => prev.map(c => c.id === editingCostId ? costData : c));
      setEditingCostId(null);
    } else {
      setDailyCosts(prev => [costData, ...prev]);
    }
    setIsSyncing(false);
    setAdForm({ date: new Date().toISOString().split('T')[0], pageName: '', dollar: 0, rate: 0, salary: 0 });
    alert('Cost updated in cloud!');
  };

  const handleAddItem = async (type: 'page' | 'product') => {
    const trimmedName = newItemName.trim();
    if (!trimmedName) return;
    setIsSyncing(true);
    if (type === 'page') {
      await ApiService.savePage(trimmedName);
      setManagedPages(prev => [...prev, trimmedName]);
    } else {
      const rate = Number(newItemRate) || 0;
      await ApiService.saveProduct(trimmedName, rate);
      setManagedProducts(prev => [...prev, { name: trimmedName, rate }]);
    }
    setIsSyncing(false);
    setNewItemName(''); setNewItemRate('');
  };

  const handleDeleteItem = async (type: 'page' | 'product', name: string) => {
    if (!confirm(`Remove ${name}?`)) return;
    setIsSyncing(true);
    if (type === 'page') {
      await ApiService.deletePage(name);
      setManagedPages(prev => prev.filter(p => p !== name));
    } else {
      await ApiService.deleteProduct(name);
      setManagedProducts(prev => prev.filter(p => p.name !== name));
    }
    setIsSyncing(false);
  };

  const handleLogout = () => { 
    setUser(null); 
    setCredentials({ username: '', password: '' }); 
    setCurrentView('dashboard'); 
    setEntries([]);
    setDailyCosts([]);
  };

  const SidebarItem = ({ active, onClick, icon, label }: any) => (
    <button onClick={onClick} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all duration-300 group ${active ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
      <div className={`${active ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`}>{icon}</div>
      <span className="font-bold text-sm tracking-tight">{label}</span>
    </button>
  );

  const MetricCard = ({ label, value, icon, color }: any) => (
    <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <div className={`p-2.5 rounded-xl ${color}`}>{icon}</div>
      </div>
      <h4 className="text-2xl font-black text-slate-900 tracking-tight">{value}</h4>
    </div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_left,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black">
        <div className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[2.5rem] shadow-2xl">
          <div className="text-center mb-10 text-white">
            <div className="inline-flex p-4 bg-indigo-50/20 rounded-3xl text-indigo-400 mb-4 ring-1 ring-indigo-500/50"><ShieldCheck size={40} /></div>
            <h1 className="text-3xl font-black tracking-tight mb-2">Profit Suite</h1>
            <p className="text-slate-400 text-sm font-medium tracking-wide uppercase">Enterprise Cloud Login</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Username</label><div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} /><input type="text" required value={credentials.username} onChange={e => setCredentials({...credentials, username: e.target.value})} className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 text-white transition-all" placeholder="admin" /></div></div>
            <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Password</label><div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} /><input type="password" required value={credentials.password} onChange={e => setCredentials({...credentials, password: e.target.value})} className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 text-white transition-all" placeholder="••••••••" /></div></div>
            <button type="submit" disabled={loginLoading} className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black flex items-center justify-center gap-2 transition-all">{loginLoading ? <Loader2 size={24} className="animate-spin" /> : 'Sign In'}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f1f5f9] text-slate-900 font-sans">
      <MasterModal isOpen={isPageModalOpen} onClose={() => setIsPageModalOpen(false)} title="Manage Pages" items={managedPages} type="page" newItemName={newItemName} setNewItemName={setNewItemName} newItemRate={newItemRate} setNewItemRate={setNewItemRate} handleAddItem={handleAddItem} handleDeleteItem={handleDeleteItem} startEditingMaster={(i) => setNewItemName(i)} editingMasterName={null} setEditingMasterName={() => {}} />
      <MasterModal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} title="Manage Products" items={managedProducts} type="product" newItemName={newItemName} setNewItemName={setNewItemName} newItemRate={newItemRate} setNewItemRate={setNewItemRate} handleAddItem={handleAddItem} handleDeleteItem={handleDeleteItem} startEditingMaster={(i) => {setNewItemName(i.name); setNewItemRate(i.rate.toString())}} editingMasterName={null} setEditingMasterName={() => {}} />
      
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col p-6 sticky top-0 h-screen overflow-y-auto z-50 print:hidden">
        <div className="mb-8 flex items-center gap-3"><div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100"><TrendingUp size={20} /></div><div><h1 className="text-lg font-black text-slate-800 leading-none">ProfitSuite</h1><p className="text-[9px] text-indigo-500 uppercase font-black tracking-widest mt-1">Enterprise Cloud</p></div></div>
        <nav className="flex-1 space-y-1">
          <SidebarItem active={currentView === 'dashboard'} onClick={() => setCurrentView('dashboard')} icon={<LayoutDashboard size={18} />} label="Dashboard" />
          <SidebarItem active={currentView === 'orders'} onClick={() => setCurrentView('orders')} icon={<ShoppingCart size={18} />} label="Orders Manage" />
          <SidebarItem active={currentView === 'ad-manager'} onClick={() => setCurrentView('ad-manager')} icon={<Megaphone size={18} />} label="Ad & Cost Manager" />
          <SidebarItem active={currentView === 'add-entry'} onClick={() => setCurrentView('add-entry')} icon={<PlusCircle size={18} />} label="Add Data Entry" />
          <SidebarItem active={currentView === 'data-sheet'} onClick={() => setCurrentView('data-sheet')} icon={<Table size={18} />} label="Data Sheet" />
          <SidebarItem active={currentView === 'summary-report'} onClick={() => setCurrentView('summary-report')} icon={<BarChart3 size={18} />} label="Summary Report" />
        </nav>
        {isSyncing && <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase mb-4 flex items-center gap-2"><Loader2 size={12} className="animate-spin" /> Cloud Sync Active</div>}
        <div className="mt-auto pt-6 border-t border-slate-100 text-xs font-bold"><button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all"><LogOut size={16} /> Sign Out</button></div>
      </aside>

      <main className="flex-1 p-10 overflow-y-auto bg-slate-50/30 print:p-0 print:bg-white">
        {currentView === 'dashboard' ? (
          <div className="max-w-7xl mx-auto space-y-10">
            <header><h2 className="text-3xl font-black text-slate-800 tracking-tight">Executive Dashboard</h2><p className="text-slate-500 font-medium">Real-time global synchronization active</p></header>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <MetricCard label="Total Profits" value={`৳${dashboardStats.totalProfit.toLocaleString()}`} icon={<DollarSign className="text-emerald-500" />} color="bg-emerald-50" />
              <MetricCard label="Ad Spend" value={`৳${dashboardStats.totalAdCost.toLocaleString()}`} icon={<Megaphone className="text-blue-500" />} color="bg-blue-50" />
              <MetricCard label="Total Units" value={dashboardStats.totalOrders.toString()} icon={<Package className="text-indigo-500" />} color="bg-indigo-50" />
              <MetricCard label="Efficiency" value={dashboardStats.totalAdCost > 0 ? `${((dashboardStats.totalProfit / dashboardStats.totalAdCost) * 100).toFixed(0)}%` : '0%'} icon={<TrendingUp className="text-amber-500" />} color="bg-amber-50" />
            </div>
          </div>
        ) : currentView === 'ad-manager' ? (
          <div className="max-w-7xl mx-auto space-y-8">
            <header><h2 className="text-2xl font-black text-slate-800 tracking-tight">Ad Manager (Cloud Sync)</h2></header>
            <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <FormInput label="Date" type="date" value={adForm.date} onChange={(e: any) => setAdForm({...adForm, date: e.target.value})} />
              <FormSelect label="Page" options={managedPages} value={adForm.pageName} onChange={(e: any) => setAdForm({...adForm, pageName: e.target.value})} />
              <FormInput label="Dollar ($)" type="number" value={adForm.dollar || ''} onChange={(e: any) => setAdForm({...adForm, dollar: Number(e.target.value)})} />
              <FormInput label="Rate" type="number" value={adForm.rate || ''} onChange={(e: any) => setAdForm({...adForm, rate: Number(e.target.value)})} />
              <button onClick={handleSaveAdCost} className="h-[52px] bg-indigo-600 text-white rounded-xl font-black text-sm hover:bg-indigo-700">Save to Cloud</button>
            </div>
            <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-400 font-black uppercase text-[10px] tracking-widest border-b"><tr><th className="p-6">Date</th><th className="p-6">Page</th><th className="p-6">Cost</th><th className="p-6 text-right">Actions</th></tr></thead>
                <tbody className="divide-y font-bold">
                  {filteredAdCosts.map(cost => (
                    <tr key={cost.id} className="hover:bg-slate-50/50"><td className="p-6">{cost.date}</td><td className="p-6">{cost.pageName}</td><td className="p-6 text-indigo-600">৳{cost.totalAdCost.toFixed(2)}</td><td className="p-6 text-right"><button onClick={async () => { if(confirm('Remove?')){ await ApiService.deleteAdCost(cost.id); setDailyCosts(p => p.filter(x => x.id !== cost.id)); } }} className="text-rose-400"><Trash2 size={16}/></button></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : currentView === 'add-entry' ? (
          <div className="max-w-7xl mx-auto space-y-8">
             <header className="flex justify-between items-center"><h2 className="text-2xl font-black text-slate-800 tracking-tight">Data Entry</h2><div className="flex gap-2"><button onClick={() => setIsPageModalOpen(true)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs">Pages</button><button onClick={() => setIsProductModalOpen(true)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs">Products</button></div></header>
             <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
                <div className="grid grid-cols-2 gap-4"><FormInput label="Date" type="date" value={batchForm.date} onChange={(e: any) => setBatchForm({...batchForm, date: e.target.value})} /><FormSelect label="Page Name" options={managedPages} value={batchForm.pageName} onChange={(e: any) => setBatchForm({...batchForm, pageName: e.target.value})} /></div>
                <div className="space-y-4">
                   {batchForm.products.map((p, idx) => (
                      <div key={p.id} className="grid grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                         <FormSelect label="Product" options={managedProducts.map(mp => mp.name)} value={p.name} onChange={(e: any) => {const mp = managedProducts.find(m => m.name === e.target.value); const updated = [...batchForm.products]; updated[idx] = { ...updated[idx], name: e.target.value, buyPrice: mp?.rate || 0 }; setBatchForm({...batchForm, products: updated}); }} />
                         <FormInput label="Quantity" type="number" value={p.quantity || ''} onChange={(e: any) => { const updated = [...batchForm.products]; updated[idx].quantity = Number(e.target.value); setBatchForm({...batchForm, products: updated}); }} />
                         <FormInput label="Sale Price" type="number" value={p.salePrice || ''} onChange={(e: any) => { const updated = [...batchForm.products]; updated[idx].salePrice = Number(e.target.value); setBatchForm({...batchForm, products: updated}); }} />
                         <FormInput label="Buy Price" type="number" value={p.buyPrice || ''} onChange={(e: any) => { const updated = [...batchForm.products]; updated[idx].buyPrice = Number(e.target.value); setBatchForm({...batchForm, products: updated}); }} />
                      </div>
                   ))}
                </div>
                <button onClick={handleAddBatch} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all"><PlusCircle size={20}/> Push to Cloud Sheet</button>
             </div>
          </div>
        ) : currentView === 'data-sheet' ? (
          <div className="max-w-[1400px] mx-auto space-y-8">
            <header className="flex justify-between items-center"><div><h2 className="text-2xl font-black text-slate-800 tracking-tight">Calculation Sheet</h2></div></header>
            <div className="bg-white rounded-[1.5rem] border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-[10px]">
                <thead className="bg-slate-50 text-slate-500 font-black uppercase tracking-wider border-b">
                  <tr><th className="px-4 py-4 border-r">Date</th><th className="px-4 py-4 border-r">Page</th><th className="px-4 py-4 border-r">Product</th><th className="px-4 py-4 border-r text-center">Profit</th><th className="px-4 py-4 text-center">Total Sale</th></tr>
                </thead>
                <tbody className="divide-y font-bold">
                  {flattenedSheetRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50"><td className="px-4 py-3 border-r">{row.date}</td><td className="px-4 py-3 border-r">{row.page}</td><td className="px-4 py-3 border-r">{row.product} (x{row.qty})</td><td className={`px-4 py-3 border-r text-right font-black ${row.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>৳{row.profit.toFixed(2)}</td><td className="px-4 py-3 text-right font-black text-indigo-700">৳{row.total.toFixed(2)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : currentView === 'summary-report' ? (
          <div className="max-w-7xl mx-auto space-y-8">
             <header><h2 className="text-2xl font-black text-slate-800 tracking-tight">Summary Report</h2></header>
             <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
                <table className="w-full text-left text-xs font-bold">
                   <thead className="bg-slate-50 border-b uppercase"><tr><th className="p-4">Category</th>{summaryData.dates.map(d => <th key={d} className="p-4 text-center">{d}</th>)}</tr></thead>
                   <tbody className="divide-y font-medium">
                      {Object.keys(summaryData.breakdown).map(cat => (
                        <tr key={cat}><td className="p-4 font-black">{cat}</td>{summaryData.dates.map(d => <td key={d} className="p-4 text-center">{summaryData.breakdown[cat][d]}</td>)}</tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        ) : currentView === 'orders' ? <OrdersPage user_id={user.username} /> : null}
      </main>
    </div>
  );
};

export const FormInput = ({ label, dark, ...props }: any) => (
  <div className="flex flex-col gap-2 w-full"><label className={`text-[10px] font-black uppercase tracking-widest ml-1 ${dark ? 'text-indigo-200' : 'text-slate-400'}`}>{label}</label><input {...props} className={`w-full px-5 py-3.5 rounded-2xl outline-none focus:ring-4 font-bold text-sm transition-all border ${dark ? 'bg-indigo-500 border-indigo-400 text-white placeholder:text-indigo-300 focus:ring-indigo-400/30' : 'bg-slate-50 border-slate-100 text-slate-800 focus:ring-indigo-50 focus:border-indigo-200'}`} /></div>
);

export const FormSelect = ({ label, options, ...props }: any) => (
  <div className="flex flex-col gap-2 w-full"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label><select {...props} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-200 font-bold text-sm transition-all text-slate-800 cursor-pointer"><option value="">Select...</option>{options.map((o: any) => <option key={o} value={o}>{o}</option>)}</select></div>
);

export default App;
