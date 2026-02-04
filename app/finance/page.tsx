'use client';

import React, { useState, useEffect } from 'react';
import { 
  Terminal, Activity, Code2, TrendingUp, 
  ShieldAlert, Plus, Trash2, DollarSign,
  Wifi, Settings, ArrowLeft, ArrowUp, ArrowDown
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface Transaction {
  id: number;
  amount: number;
  description: string;
  created_at: string;
}

export default function FinancePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [newAmount, setNewAmount] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Fetch transactions from Supabase
  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('finances')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add new transaction
  const addTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAmount || !newDescription.trim()) return;

    try {
      setSaving(true);
      const amount = parseFloat(newAmount);
      const { data, error } = await supabase
        .from('finances')
        .insert([
          {
            amount: amount,
            description: newDescription,
            created_at: new Date().toISOString()
          }
        ])
        .select();

      if (error) throw error;

      if (data && data.length > 0) {
        setTransactions([...transactions, data[0]]);
      }

      setNewAmount('');
      setNewDescription('');
    } catch (error) {
      console.error('Error adding transaction:', error);
    } finally {
      setSaving(false);
    }
  };

  // Delete transaction
  const deleteTransaction = async (id: number) => {
    try {
      const { error } = await supabase
        .from('finances')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTransactions(transactions.filter(t => t.id !== id));
    } catch (error) {
      console.error('Error deleting transaction:', error);
    }
  };

  // Prepare chart data
  const chartData = transactions.map(t => ({
    date: new Date(t.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    amount: t.amount,
    fullDate: new Date(t.created_at).toLocaleString()
  }));

  // Calculate current balance
  const currentBalance = transactions.reduce((sum, t) => sum + t.amount, 0);

  // Get latest transactions (reverse order for display)
  const latestTransactions = [...transactions].reverse().slice(0, 10);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 font-mono selection:bg-[#FF0033] selection:text-white overflow-hidden relative">
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-[#00FF88]/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[#00F0FF]/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="flex h-screen">
        {/* SIDEBAR */}
        <aside className="w-20 md:w-64 border-r border-white/10 bg-black/40 backdrop-blur-md flex flex-col justify-between p-4 z-10">
          <div>
            <Link href="/" className="flex items-center gap-3 text-[#FF0033] mb-12 px-2 hover:text-red-500 transition-colors cursor-pointer">
              <Terminal size={28} />
              <span className="hidden md:block font-bold tracking-widest text-lg">RED_DRAGON</span>
            </Link>
            <nav className="space-y-2">
              <Link href="/" className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-white/5 transition-all">
                <Activity size={20} /> <span className="hidden md:block">Dashboard</span>
              </Link>
              <Link href="/ops" className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-white/5 transition-all">
                <Code2 size={20} /> <span className="hidden md:block">Ops Center</span>
              </Link>
              <button className="w-full flex items-center gap-4 px-4 py-3 rounded-lg bg-[#FF0033]/10 text-[#FF0033] border-l-2 border-[#FF0033] transition-all">
                <TrendingUp size={20} /> <span className="hidden md:block">Finance</span>
              </button>
              <button className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-white/5 transition-all">
                <Settings size={20} /> <span className="hidden md:block">System</span>
              </button>
            </nav>
          </div>
          <div className="border-t border-white/10 pt-4 px-4">
             <div className="flex items-center gap-3">
                <Wifi size={16} className="text-[#00F0FF] animate-pulse" />
                <span className="text-xs font-bold text-white hidden md:block">SYSTEM ONLINE</span>
             </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 p-8 overflow-y-auto relative z-10">
          <header className="flex justify-between items-end mb-10 border-b border-white/5 pb-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Link href="/" className="text-gray-500 hover:text-[#FF0033] transition-colors">
                  <ArrowLeft size={20} />
                </Link>
                <h1 className="text-3xl font-bold text-white">Finance Control</h1>
              </div>
              <p className="text-sm text-gray-500 flex items-center gap-2">
                <ShieldAlert size={14} className="text-[#00FF88]" />
                CAPITAL OPERATIONS // RESOURCE TRACKING
              </p>
            </div>
            
            {/* Current Balance Display */}
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Current Balance</p>
              <p className={`text-3xl font-bold ${currentBalance >= 0 ? 'text-[#00FF88]' : 'text-[#FF0033]'}`}>
                ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </header>

          {/* Quick Transaction Form */}
          <div className="mb-6 bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-4">
            <h3 className="text-xs text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Plus size={14} /> Quick Transaction
            </h3>
            <form onSubmit={addTransaction} className="flex gap-3">
              <input 
                type="number"
                step="0.01"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="Amount (+ or -)"
                className="w-32 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#00FF88] transition-colors"
              />
              <input 
                type="text" 
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Description (e.g., Freelance, Course)"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#00FF88] transition-colors"
              />
              <button 
                type="submit" 
                disabled={saving}
                className="bg-[#00FF88] text-black px-6 py-2 rounded-lg hover:bg-green-400 transition-colors font-bold flex items-center gap-2 disabled:opacity-50"
              >
                <DollarSign size={16} />
                <span className="hidden md:inline">{saving ? 'Saving...' : 'Add'}</span>
              </button>
            </form>
            <p className="text-xs text-gray-600 mt-2">
              Tip: Use negative values for expenses (e.g., -200)
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-600">Loading financial data...</p>
            </div>
          ) : (
            <>
              {/* Chart Section */}
              <div className="mb-6 bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-6">
                <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-4">
                  Balance Evolution
                </h3>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00FF88" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#00FF88" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis 
                        dataKey="date" 
                        stroke="#666" 
                        style={{ fontSize: '12px' }}
                      />
                      <YAxis 
                        stroke="#666" 
                        style={{ fontSize: '12px' }}
                        tickFormatter={(value) => `$${value}`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#0a0a0a', 
                          border: '1px solid #333',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                        formatter={(value: any) => [`$${value.toFixed(2)}`, 'Amount']}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="amount" 
                        stroke="#00FF88" 
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorAmount)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-gray-600 py-20">No transaction data yet</p>
                )}
              </div>

              {/* Transaction History */}
              <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-6">
                <h3 className="text-sm text-gray-400 uppercase tracking-wider mb-4 flex items-center justify-between">
                  <span>Recent Transactions</span>
                  <span className="text-xs bg-white/10 px-2 py-0.5 rounded">{transactions.length} total</span>
                </h3>
                
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                  {latestTransactions.map((transaction) => (
                    <div 
                      key={transaction.id}
                      className="bg-white/5 border border-white/10 rounded-lg p-4 hover:border-white/30 transition-colors group flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`p-2 rounded-lg ${
                          transaction.amount >= 0 
                            ? 'bg-[#00FF88]/10 text-[#00FF88]' 
                            : 'bg-[#FF0033]/10 text-[#FF0033]'
                        }`}>
                          {transaction.amount >= 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium">{transaction.description}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(transaction.created_at).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                        <div className={`text-lg font-bold ${
                          transaction.amount >= 0 ? 'text-[#00FF88]' : 'text-[#FF0033]'
                        }`}>
                          {transaction.amount >= 0 ? '+' : ''}${transaction.amount.toFixed(2)}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteTransaction(transaction.id)}
                        className="ml-4 p-2 text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete transaction"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}

                  {transactions.length === 0 && (
                    <p className="text-center text-gray-600 py-8">No transactions yet</p>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
