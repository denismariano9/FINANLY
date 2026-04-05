/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Calendar, 
  Target, 
  Bell, 
  Trash2, 
  CheckCircle2,
  PieChart as PieChartIcon,
  LayoutDashboard,
  ArrowUpRight,
  ArrowDownRight,
  X
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { format, isAfter, parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { pt } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, Goal, Reminder, CATEGORIES, TransactionType } from './types';
import { cn, formatCurrency } from './lib/utils';

export default function App() {
  // State
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('finanly_transactions');
    return saved ? JSON.parse(saved) : [];
  });
  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem('finanly_goals');
    return saved ? JSON.parse(saved) : [];
  });
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem('finanly_reminders');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'goals' | 'reminders'>('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'transaction' | 'goal' | 'reminder'>('transaction');
  const [transactionType, setTransactionType] = useState<TransactionType>('expense');

  // Persistence
  useEffect(() => {
    localStorage.setItem('finanly_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('finanly_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('finanly_reminders', JSON.stringify(reminders));
  }, [reminders]);

  // Calculations
  const totals = useMemo(() => {
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    return { income, expenses, balance: income - expenses };
  }, [transactions]);

  const chartData = useMemo(() => {
    const last6Months = Array.from({ length: 6 }).map((_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      const monthStr = format(date, 'MMM', { locale: pt });
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);

      const monthTransactions = transactions.filter(t => {
        const tDate = parseISO(t.date);
        return tDate >= monthStart && tDate <= monthEnd;
      });

      return {
        name: monthStr,
        receitas: monthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0),
        despesas: monthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0),
      };
    });
    return last6Months;
  }, [transactions]);

  const categoryData = useMemo(() => {
    const categories: Record<string, number> = {};
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        categories[t.category] = (categories[t.category] || 0) + t.amount;
      });
    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  // Handlers
  const addTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      description: formData.get('description') as string,
      amount: parseFloat(formData.get('amount') as string),
      date: formData.get('date') as string,
      category: formData.get('category') as string,
      type: formData.get('type') as TransactionType,
    };
    setTransactions([newTransaction, ...transactions]);
    setIsModalOpen(false);
  };

  const addGoal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newGoal: Goal = {
      id: crypto.randomUUID(),
      name: formData.get('name') as string,
      targetAmount: parseFloat(formData.get('targetAmount') as string),
      currentAmount: parseFloat(formData.get('currentAmount') as string) || 0,
      deadline: formData.get('deadline') as string,
    };
    setGoals([...goals, newGoal]);
    setIsModalOpen(false);
  };

  const addReminder = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newReminder: Reminder = {
      id: crypto.randomUUID(),
      title: formData.get('title') as string,
      dueDate: formData.get('dueDate') as string,
      amount: parseFloat(formData.get('amount') as string),
      isPaid: false,
    };
    setReminders([...reminders, newReminder]);
    setIsModalOpen(false);
  };

  const deleteTransaction = (id: string) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const toggleReminderPaid = (id: string) => {
    setReminders(reminders.map(r => r.id === id ? { ...r, isPaid: !r.isPaid } : r));
  };

  const deleteReminder = (id: string) => {
    setReminders(reminders.filter(r => r.id !== id));
  };

  const deleteGoal = (id: string) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Sidebar / Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 flex justify-around items-center z-40 md:top-0 md:bottom-auto md:flex-col md:w-64 md:h-full md:border-t-0 md:border-r md:py-8 md:justify-start md:gap-8">
        <div className="hidden md:flex items-center gap-2 mb-8 px-4">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white">
            <Wallet size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight">Finanly</span>
        </div>

        <button 
          onClick={() => setActiveTab('dashboard')}
          className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all md:flex-row md:w-full md:gap-3 md:px-4",
            activeTab === 'dashboard' ? "text-blue-600 bg-blue-50" : "text-slate-500 hover:bg-slate-100"
          )}
        >
          <LayoutDashboard size={24} />
          <span className="text-[10px] font-medium md:text-sm">Dashboard</span>
        </button>

        <button 
          onClick={() => setActiveTab('transactions')}
          className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all md:flex-row md:w-full md:gap-3 md:px-4",
            activeTab === 'transactions' ? "text-blue-600 bg-blue-50" : "text-slate-500 hover:bg-slate-100"
          )}
        >
          <Calendar size={24} />
          <span className="text-[10px] font-medium md:text-sm">Gastos</span>
        </button>

        <button 
          onClick={() => setActiveTab('goals')}
          className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all md:flex-row md:w-full md:gap-3 md:px-4",
            activeTab === 'goals' ? "text-blue-600 bg-blue-50" : "text-slate-500 hover:bg-slate-100"
          )}
        >
          <Target size={24} />
          <span className="text-[10px] font-medium md:text-sm">Metas</span>
        </button>

        <button 
          onClick={() => setActiveTab('reminders')}
          className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all md:flex-row md:w-full md:gap-3 md:px-4",
            activeTab === 'reminders' ? "text-blue-600 bg-blue-50" : "text-slate-500 hover:bg-slate-100"
          )}
        >
          <Bell size={24} />
          <span className="text-[10px] font-medium md:text-sm">Lembretes</span>
        </button>

        <button 
          onClick={() => {
            setModalType('transaction');
            setIsModalOpen(true);
          }}
          className="md:mt-auto bg-blue-600 text-white p-3 rounded-full shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all md:rounded-xl md:w-full md:flex md:items-center md:justify-center md:gap-2"
        >
          <Plus size={24} />
          <span className="hidden md:inline font-semibold">Novo Registro</span>
        </button>
      </nav>

      {/* Main Content */}
      <main className="pb-24 pt-6 px-4 md:pl-72 md:pt-10 md:pr-10 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <header className="flex justify-between items-end">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Olá, Denis!</h1>
                  <p className="text-slate-500">Aqui está o resumo das suas finanças.</p>
                </div>
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-slate-400 uppercase tracking-wider">Saldo Total</p>
                  <p className={cn("text-2xl font-bold", totals.balance >= 0 ? "text-emerald-600" : "text-rose-600")}>
                    {formatCurrency(totals.balance)}
                  </p>
                </div>
              </header>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                      <TrendingUp size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Receitas</p>
                      <p className="text-xl font-bold text-emerald-600">{formatCurrency(totals.income)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 w-fit px-2 py-1 rounded-lg">
                    <ArrowUpRight size={14} />
                    <span>+12.5% este mês</span>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center">
                      <TrendingDown size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Despesas</p>
                      <p className="text-xl font-bold text-rose-600">{formatCurrency(totals.expenses)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 w-fit px-2 py-1 rounded-lg">
                    <ArrowDownRight size={14} />
                    <span>-4.2% este mês</span>
                  </div>
                </div>

                <div className="bg-blue-600 p-6 rounded-3xl shadow-xl shadow-blue-100 text-white">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                      <Wallet size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-blue-100 font-medium">Saldo Atual</p>
                      <p className="text-xl font-bold">{formatCurrency(totals.balance)}</p>
                    </div>
                  </div>
                  <p className="text-xs text-blue-100">Atualizado agora mesmo</p>
                </div>
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <TrendingUp size={20} className="text-blue-600" />
                    Fluxo de Caixa
                  </h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(v) => `€${v}`} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          formatter={(value: number) => formatCurrency(value)}
                        />
                        <Bar dataKey="receitas" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="despesas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <PieChartIcon size={20} className="text-blue-600" />
                    Gastos por Categoria
                  </h3>
                  <div className="h-64 w-full flex items-center justify-center">
                    {categoryData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {categoryData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center text-slate-400">
                        <PieChartIcon size={48} className="mx-auto mb-2 opacity-20" />
                        <p>Nenhum gasto registrado</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Transactions & Reminders */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold">Transações Recentes</h3>
                    <button onClick={() => setActiveTab('transactions')} className="text-blue-600 text-sm font-semibold hover:underline">Ver tudo</button>
                  </div>
                  <div className="space-y-4">
                    {transactions.slice(0, 5).map(t => (
                      <div key={t.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-2xl transition-all">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center",
                            t.type === 'income' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                          )}>
                            {t.type === 'income' ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                          </div>
                          <div>
                            <p className="font-semibold text-sm">{t.description}</p>
                            <p className="text-xs text-slate-400">{t.category} • {format(parseISO(t.date), 'dd MMM', { locale: pt })}</p>
                          </div>
                        </div>
                        <p className={cn("font-bold text-sm", t.type === 'income' ? "text-emerald-600" : "text-rose-600")}>
                          {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount)}
                        </p>
                      </div>
                    ))}
                    {transactions.length === 0 && <p className="text-center text-slate-400 py-4">Nenhuma transação encontrada.</p>}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold">Lembretes</h3>
                    <button onClick={() => setActiveTab('reminders')} className="text-blue-600 text-sm font-semibold hover:underline">Ver tudo</button>
                  </div>
                  <div className="space-y-4">
                    {reminders.filter(r => !r.isPaid).slice(0, 4).map(r => (
                      <div key={r.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl">
                        <div className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate">{r.title}</p>
                          <p className="text-xs text-slate-400">Vence {format(parseISO(r.dueDate), 'dd/MM')}</p>
                        </div>
                        <p className="font-bold text-xs text-slate-700">{formatCurrency(r.amount)}</p>
                      </div>
                    ))}
                    {reminders.filter(r => !r.isPaid).length === 0 && <p className="text-center text-slate-400 py-4">Tudo em dia!</p>}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'transactions' && (
            <motion.div 
              key="transactions"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <header className="flex justify-between items-center">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Folha de Gastos</h1>
                  <p className="text-slate-500">Gerencie todos os seus registos financeiros.</p>
                </div>
                <button 
                  onClick={() => { setModalType('transaction'); setIsModalOpen(true); }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-700 transition-all"
                >
                  <Plus size={20} />
                  <span>Adicionar</span>
                </button>
              </header>

              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wider">Data</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wider">Descrição</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wider">Categoria</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wider">Valor</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map(t => (
                        <tr key={t.id} className="hover:bg-slate-50 transition-all">
                          <td className="px-6 py-4 text-sm text-slate-600">{format(parseISO(t.date), 'dd/MM/yyyy')}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center",
                                t.type === 'income' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                              )}>
                                {t.type === 'income' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                              </div>
                              <span className="font-medium text-slate-900">{t.description}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">{t.category}</span>
                          </td>
                          <td className={cn("px-6 py-4 font-bold", t.type === 'income' ? "text-emerald-600" : "text-rose-600")}>
                            {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => deleteTransaction(t.id)} className="text-slate-400 hover:text-rose-600 transition-all">
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {transactions.length === 0 && (
                    <div className="py-20 text-center text-slate-400">
                      <Calendar size={48} className="mx-auto mb-4 opacity-20" />
                      <p>Nenhuma transação registrada ainda.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'goals' && (
            <motion.div 
              key="goals"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <header className="flex justify-between items-center">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Objetivos Mensais</h1>
                  <p className="text-slate-500">Planeie e acompanhe os seus objetivos financeiros.</p>
                </div>
                <button 
                  onClick={() => { setModalType('goal'); setIsModalOpen(true); }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-700 transition-all"
                >
                  <Plus size={20} />
                  <span>Novo Objetivo</span>
                </button>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {goals.map(goal => {
                  const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                  return (
                    <div key={goal.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                          <Target size={24} />
                        </div>
                        <button onClick={() => deleteGoal(goal.id)} className="text-slate-300 hover:text-rose-600 transition-all opacity-0 group-hover:opacity-100">
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <h3 className="text-xl font-bold mb-1">{goal.name}</h3>
                      <p className="text-sm text-slate-500">Prazo: {format(parseISO(goal.deadline), 'dd/MM/yyyy')}</p>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm font-bold">
                          <span>{progress.toFixed(0)}% concluído</span>
                          <span>{formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}</span>
                        </div>
                        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="h-full bg-blue-600 rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
                {goals.length === 0 && (
                  <div className="col-span-full py-20 bg-white rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
                    <Target size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Você ainda não definiu nenhuma meta.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'reminders' && (
            <motion.div 
              key="reminders"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <header className="flex justify-between items-center">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Lembretes de Pagamento</h1>
                  <p className="text-slate-500">Nunca mais se esqueça de pagar uma conta.</p>
                </div>
                <button 
                  onClick={() => { setModalType('reminder'); setIsModalOpen(true); }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-700 transition-all"
                >
                  <Plus size={20} />
                  <span>Novo Lembrete</span>
                </button>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reminders.sort((a, b) => parseISO(a.dueDate).getTime() - parseISO(b.dueDate).getTime()).map(reminder => (
                  <div key={reminder.id} className={cn(
                    "p-5 rounded-3xl border transition-all flex flex-col justify-between h-40",
                    reminder.isPaid ? "bg-slate-50 border-slate-100 opacity-60" : "bg-white border-slate-100 shadow-sm"
                  )}>
                    <div className="flex justify-between items-start">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center",
                        reminder.isPaid ? "bg-slate-200 text-slate-500" : "bg-amber-50 text-amber-600"
                      )}>
                        <Bell size={20} />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => toggleReminderPaid(reminder.id)} className={cn(
                          "p-2 rounded-lg transition-all",
                          reminder.isPaid ? "text-emerald-600 bg-emerald-50" : "text-slate-300 hover:text-emerald-600 hover:bg-emerald-50"
                        )}>
                          <CheckCircle2 size={20} />
                        </button>
                        <button onClick={() => deleteReminder(reminder.id)} className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                    <div>
                      <h3 className={cn("font-bold text-lg", reminder.isPaid && "line-through")}>{reminder.title}</h3>
                      <div className="flex justify-between items-end mt-2">
                        <p className="text-sm text-slate-500">Vence em {format(parseISO(reminder.dueDate), 'dd/MM/yyyy')}</p>
                        <p className="text-xl font-black text-slate-900">{formatCurrency(reminder.amount)}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {reminders.length === 0 && (
                  <div className="col-span-full py-20 bg-white rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
                    <Bell size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Nenhum lembrete configurado.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h2 className="text-xl font-bold">
                  {modalType === 'transaction' && 'Nova Transação'}
                  {modalType === 'goal' && 'Novo Objetivo'}
                  {modalType === 'reminder' && 'Novo Lembrete'}
                </h2>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={
                modalType === 'transaction' ? addTransaction : 
                modalType === 'goal' ? addGoal : 
                addReminder
              } className="p-6 space-y-4">
                {modalType === 'transaction' && (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Descrição</label>
                      <input name="description" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="Ex: Aluguel, Supermercado..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Valor (€)</label>
                        <input name="amount" type="number" step="0.01" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="0,00" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Data</label>
                        <input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Tipo</label>
                      <select 
                        name="type" 
                        value={transactionType}
                        onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      >
                        <option value="expense">Despesa</option>
                        <option value="income">Receita</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Categoria</label>
                      <select name="category" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none">
                        {transactionType === 'expense' 
                          ? CATEGORIES.expense.map(c => <option key={c} value={c}>{c}</option>)
                          : CATEGORIES.income.map(c => <option key={c} value={c}>{c}</option>)
                        }
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'goal' && (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Nome do Objetivo</label>
                      <input name="name" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="Ex: Viagem, Carro Novo..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Valor Alvo (€)</label>
                        <input name="targetAmount" type="number" step="0.01" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="0,00" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Valor Inicial (€)</label>
                        <input name="currentAmount" type="number" step="0.01" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="0,00" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Prazo</label>
                      <input name="deadline" type="date" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                    </div>
                  </>
                )}

                {modalType === 'reminder' && (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Título do Lembrete</label>
                      <input name="title" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="Ex: Conta de Luz, Internet..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Valor (€)</label>
                        <input name="amount" type="number" step="0.01" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="0,00" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Vencimento</label>
                        <input name="dueDate" type="date" required className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                      </div>
                    </div>
                  </>
                )}

                <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
                  Guardar Registo
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
