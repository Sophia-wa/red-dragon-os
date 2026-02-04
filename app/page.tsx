'use client';

import React, { useState, useEffect } from 'react';
import { 
  Terminal, Activity, Code2, TrendingUp, CheckSquare, 
  ShieldAlert, Plus, Trash2, Clock, Wifi, Settings
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function Dashboard() {
  // --- ESTADOS (A Memória do Componente) ---
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [balance, setBalance] = useState(5000.00); // Seu saldo inicial
  const [tempBalance, setTempBalance] = useState(5000.00); // Temporary value while editing
  const [savingBalance, setSavingBalance] = useState(false); // Saving indicator
  
  // Estado das Tarefas (Lista Dinâmica)
  const [tasks, setTasks] = useState<{ id: number; text: string; done: boolean }[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [loading, setLoading] = useState(true);

  // Estado do Flashcard de Vocabulário
  const [vocabulary, setVocabulary] = useState<{ id: number; hanzi: string; pinyin: string; translation: string }[]>([]);
  const [currentWord, setCurrentWord] = useState<{ hanzi: string; pinyin: string; translation: string } | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [loadingVocab, setLoadingVocab] = useState(true);

  // Teacher Mode - Modal State
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [newWord, setNewWord] = useState({
    hanzi: '',
    pinyin: '',
    translation: '',
    category: 'Basic'
  });
  const [savingWord, setSavingWord] = useState(false);
  const [wordSaved, setWordSaved] = useState(false);

  // --- LÓGICA (As Funções) ---

  // Fetch tasks, balance, and vocabulary from Supabase on page load
  useEffect(() => {
    fetchTasks();
    fetchBalance();
    fetchVocabulary();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('id', { ascending: true });

      if (error) throw error;

      // Map Supabase data (is_done) to local state (done)
      const mappedTasks = data?.map((task: any) => ({
        id: task.id,
        text: task.text,
        done: task.is_done
      })) || [];

      setTasks(mappedTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  // 1. Função para Adicionar Tarefa
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault(); // Não recarregar a página
    if (!newTaskText.trim()) return; // Não aceita vazio

    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert([
          { text: newTaskText, is_done: false }
        ])
        .select();

      if (error) throw error;

      if (data && data.length > 0) {
        const newTask = {
          id: data[0].id,
          text: data[0].text,
          done: data[0].is_done
        };
        setTasks([...tasks, newTask]); // Adiciona na lista
      }
      setNewTaskText(''); // Limpa o campo
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  // 2. Função para Marcar/Desmarcar (Toggle)
  const toggleTask = async (id: number) => {
    try {
      const task = tasks.find(t => t.id === id);
      if (!task) return;

      const { error } = await supabase
        .from('tasks')
        .update({ is_done: !task.done })
        .eq('id', id);

      if (error) throw error;

      setTasks(tasks.map(task => 
        task.id === id ? { ...task, done: !task.done } : task
      ));
    } catch (error) {
      console.error('Error toggling task:', error);
    }
  };

  // 3. Função para Deletar
  const deleteTask = async (id: number) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTasks(tasks.filter(task => task.id !== id));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  // --- FINANCIAL FUNCTIONS ---

  // Fetch most recent balance from Supabase
  const fetchBalance = async () => {
    try {
      const { data, error } = await supabase
        .from('finances')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) throw error;

      if (data && data.length > 0) {
        const latestAmount = parseFloat(data[0].amount);
        setBalance(latestAmount);
        setTempBalance(latestAmount);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Save balance to Supabase
  const saveBalance = async () => {
    if (tempBalance === balance || isNaN(tempBalance)) return; // No change or invalid value

    try {
      setSavingBalance(true);
      const { error } = await supabase
        .from('finances')
        .insert([
          { 
            amount: tempBalance, 
            description: 'Manual Update',
            created_at: new Date().toISOString()
          }
        ]);

      if (error) throw error;

      setBalance(tempBalance); // Update the confirmed balance
    } catch (error) {
      console.error('Error saving balance:', error);
    } finally {
      setSavingBalance(false);
    }
  };

  // Handle Enter key press
  const handleBalanceKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur(); // Trigger onBlur
    }
  };

  // --- VOCABULARY FLASHCARD FUNCTIONS ---

  // Fetch all vocabulary words from Supabase
  const fetchVocabulary = async () => {
    try {
      setLoadingVocab(true);
      const { data, error } = await supabase
        .from('vocabulary')
        .select('*');

      if (error) throw error;

      if (data && data.length > 0) {
        setVocabulary(data);
        // Set a random initial word
        const randomIndex = Math.floor(Math.random() * data.length);
        setCurrentWord(data[randomIndex]);
      }
    } catch (error) {
      console.error('Error fetching vocabulary:', error);
    } finally {
      setLoadingVocab(false);
    }
  };

  // Handle Reveal/Next button click
  const handleFlashcardAction = () => {
    if (isRevealed) {
      // Next word - pick random word different from current
      if (vocabulary.length > 0) {
        let newWord;
        if (vocabulary.length === 1) {
          newWord = vocabulary[0];
        } else {
          do {
            const randomIndex = Math.floor(Math.random() * vocabulary.length);
            newWord = vocabulary[randomIndex];
          } while (newWord.hanzi === currentWord?.hanzi && vocabulary.length > 1);
        }
        setCurrentWord(newWord);
        setIsRevealed(false);
      }
    } else {
      // Reveal
      setIsRevealed(true);
    }
  };

  // Teacher Mode - Save new word to Supabase
  const saveNewWord = async () => {
    if (!newWord.hanzi.trim() || !newWord.pinyin.trim() || !newWord.translation.trim()) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setSavingWord(true);
      const { data, error } = await supabase
        .from('vocabulary')
        .insert([
          {
            hanzi: newWord.hanzi,
            pinyin: newWord.pinyin,
            translation: newWord.translation,
            category: newWord.category
          }
        ])
        .select();

      if (error) throw error;

      // Add to local vocabulary list
      if (data && data.length > 0) {
        setVocabulary([...vocabulary, data[0]]);
      }

      // Show success indicator
      setWordSaved(true);
      setTimeout(() => setWordSaved(false), 2000);

      // Clear form and close modal
      setNewWord({ hanzi: '', pinyin: '', translation: '', category: 'Basic' });
      setShowTeacherModal(false);
    } catch (error) {
      console.error('Error saving word:', error);
      alert('Error saving word. Please try again.');
    } finally {
      setSavingWord(false);
    }
  };

  // Contador Regressivo (Tsinghua 2029)
  useEffect(() => {
    const targetDate = new Date('2029-01-01T00:00:00').getTime();
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 font-mono selection:bg-[#FF0033] selection:text-white overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#FF0033]/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="flex h-screen">
        {/* SIDEBAR */}
        <aside className="w-20 md:w-64 border-r border-white/10 bg-black/40 backdrop-blur-md flex flex-col justify-between p-4 z-10">
          <div>
            <Link href="/" className="flex items-center gap-3 text-[#FF0033] mb-12 px-2 hover:text-red-500 transition-colors cursor-pointer">
              <Terminal size={28} />
              <span className="hidden md:block font-bold tracking-widest text-lg">RED_DRAGON</span>
            </Link>
            <nav className="space-y-2">
              <button className="w-full flex items-center gap-4 px-4 py-3 rounded-lg bg-[#FF0033]/10 text-[#FF0033] border-l-2 border-[#FF0033] transition-all">
                <Activity size={20} /> <span className="hidden md:block">Dashboard</span>
              </button>
              <Link href="/ops" className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-white/5 transition-all">
                <Code2 size={20} /> <span className="hidden md:block">Ops Center</span>
              </Link>
              <Link href="/finance" className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-white/5 transition-all">
                <TrendingUp size={20} /> <span className="hidden md:block">Finance</span>
              </Link>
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
              <h1 className="text-3xl font-bold text-white mb-1">Welcome back, Commander.</h1>
              <p className="text-sm text-gray-500 flex items-center gap-2">
                <ShieldAlert size={14} className="text-[#FF0033]" />
                SECURITY LEVEL: ALPHA // TARGET: TSINGHUA_2029
              </p>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* CARD 1: COUNTDOWN */}
            <div className="col-span-1 lg:col-span-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-6 hover:border-[#FF0033]/50 transition-colors">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-gray-400 text-sm uppercase tracking-wider flex items-center gap-2">
                  <Clock size={16} className="text-[#FF0033]" /> Mission Countdown
                </h3>
                <span className="text-[10px] bg-[#FF0033] text-black px-2 py-0.5 font-bold rounded">TARGET LOCKED</span>
              </div>
              <div className="grid grid-cols-4 gap-4 text-center">
                {[{v: timeLeft.days, l: 'DAYS'}, {v: timeLeft.hours, l: 'HOURS'}, {v: timeLeft.minutes, l: 'MIN'}, {v: timeLeft.seconds, l: 'SEC'}].map((t, i) => (
                  <div key={i} className="bg-white/5 rounded-lg p-4 border border-white/5">
                    <div className="text-3xl font-bold text-white font-mono">{t.v}</div>
                    <div className="text-[10px] text-gray-500">{t.l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* CARD 2: MANDARIN PROTOCOL FLASHCARD */}
            <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-6 hover:border-[#00F0FF]/50 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-400 text-sm uppercase tracking-wider flex items-center gap-2">
                  <span className="text-[#00F0FF]">汉</span> Mandarin Protocol
                </h3>
                <button
                  onClick={() => setShowTeacherModal(true)}
                  className="w-6 h-6 flex items-center justify-center bg-[#00F0FF]/10 border border-[#00F0FF] text-[#00F0FF] rounded hover:bg-[#00F0FF]/20 transition-all"
                  title="Add new word"
                >
                  <Plus size={14} />
                </button>
              </div>
              
              {loadingVocab ? (
                <div className="flex items-center justify-center h-[200px]">
                  <p className="text-xs text-gray-600">Loading vocabulary...</p>
                </div>
              ) : currentWord ? (
                <div className="flex flex-col items-center justify-center min-h-[200px] gap-4">
                  {/* Hanzi - Large Display */}
                  <div className="text-7xl font-bold text-[#00F0FF] mb-2 transition-all duration-300">
                    {currentWord.hanzi}
                  </div>

                  {/* Pinyin & Translation - Revealed with Animation */}
                  <div className={`text-center space-y-2 transition-all duration-500 ${
                    isRevealed ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 h-0 overflow-hidden'
                  }`}>
                    <p className="text-lg text-white font-mono">{currentWord.pinyin}</p>
                    <p className="text-sm text-gray-400 italic">{currentWord.translation}</p>
                  </div>

                  {/* Action Button */}
                  <button 
                    onClick={handleFlashcardAction}
                    className="mt-4 px-6 py-2 bg-[#00F0FF]/10 border border-[#00F0FF] text-[#00F0FF] rounded-lg hover:bg-[#00F0FF]/20 transition-all font-mono text-sm uppercase tracking-wider"
                  >
                    {isRevealed ? '→ Next Word' : 'Reveal'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[200px]">
                  <p className="text-xs text-gray-600">No vocabulary words found</p>
                </div>
              )}
            </div>

            {/* CARD 3: INTERACTIVE TASKS (O NOVO!) */}
            <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-6 hover:border-white/30 transition-colors">
              <h3 className="text-gray-400 text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
                <CheckSquare size={16} /> Huawei Tasks
              </h3>
              
              {/* Input de Nova Tarefa */}
              <form onSubmit={addTask} className="flex gap-2 mb-4">
                <input 
                  type="text" 
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="New Protocol..."
                  className="bg-white/5 border border-white/10 rounded px-3 py-1 text-sm text-white focus:outline-none focus:border-[#FF0033] w-full"
                />
                <button type="submit" className="bg-[#FF0033] text-black p-1 rounded hover:bg-red-500">
                  <Plus size={16} />
                </button>
              </form>

              {/* Lista de Tarefas */}
              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                {loading ? (
                  <p className="text-xs text-gray-600 text-center py-4">Loading protocols...</p>
                ) : (
                  <>
                    {tasks.map((task) => (
                      <div key={task.id} className="flex items-center justify-between group">
                        <div className="flex items-center gap-3 text-sm cursor-pointer" onClick={() => toggleTask(task.id)}>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                            task.done ? 'bg-[#FF0033] border-[#FF0033]' : 'border-gray-600'
                          }`}>
                            {task.done && <CheckSquare size={10} className="text-black" />}
                          </div>
                          <span className={`${task.done ? 'text-gray-600 line-through' : 'text-white'}`}>
                            {task.text}
                          </span>
                        </div>
                        <button onClick={() => deleteTask(task.id)} className="text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {tasks.length === 0 && <p className="text-xs text-gray-600 text-center py-4">No active protocols.</p>}
                  </>
                )}
              </div>
            </div>

             {/* CARD 4: FINANCIAL (EDITABLE) */}
             <div className="lg:col-span-3 bg-gradient-to-r from-gray-900 to-black border border-white/10 rounded-xl p-6">
                <div className="flex justify-between items-center">
                   <div>
                      <h3 className="text-gray-400 text-sm uppercase flex items-center gap-2">
                        War Chest (Savings)
                        {savingBalance && (
                          <span className="text-[10px] text-[#FF0033] animate-pulse">Saving...</span>
                        )}
                      </h3>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl font-bold text-white">$</span>
                        <input 
                          type="number" 
                          value={tempBalance}
                          onChange={(e) => setTempBalance(parseFloat(e.target.value))}
                          onBlur={saveBalance}
                          onKeyDown={handleBalanceKeyDown}
                          className="bg-transparent text-3xl font-bold text-white focus:outline-none w-[200px]"
                          disabled={savingBalance}
                        />
                        <span className="text-sm text-gray-500 font-normal">USD</span>
                      </div>
                   </div>
                   <div className="text-right hidden sm:block">
                      <p className="text-green-500 text-sm flex items-center gap-1 justify-end">
                         <TrendingUp size={14} /> Available
                      </p>
                      <p className="text-xs text-gray-600">
                        {savingBalance ? 'Syncing to database...' : 'Click number to edit'}
                      </p>
                   </div>
                </div>
             </div>

          </div>
        </main>
      </div>

      {/* TEACHER MODE MODAL */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0a0a0a] border-2 border-[#00F0FF] rounded-xl p-8 w-full max-w-md shadow-2xl shadow-[#00F0FF]/20 animate-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[#00F0FF] flex items-center gap-2">
                <Plus size={20} />
                Teacher Mode
              </h2>
              <button
                onClick={() => setShowTeacherModal(false)}
                className="text-gray-500 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Success Indicator */}
            {wordSaved && (
              <div className="mb-4 p-3 bg-green-500/10 border border-green-500 rounded-lg text-green-500 text-sm text-center animate-in fade-in duration-200">
                ✓ Word saved successfully!
              </div>
            )}

            {/* Form Fields */}
            <div className="space-y-4">
              {/* Hanzi Field */}
              <div>
                <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Hanzi (Character)
                </label>
                <input
                  type="text"
                  value={newWord.hanzi}
                  onChange={(e) => setNewWord({ ...newWord, hanzi: e.target.value })}
                  placeholder="例: 你好"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#00F0FF] transition-colors"
                />
              </div>

              {/* Pinyin Field */}
              <div>
                <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Pinyin (Pronunciation)
                </label>
                <input
                  type="text"
                  value={newWord.pinyin}
                  onChange={(e) => setNewWord({ ...newWord, pinyin: e.target.value })}
                  placeholder="nǐ hǎo"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#00F0FF] transition-colors"
                />
              </div>

              {/* Translation Field */}
              <div>
                <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Translation
                </label>
                <input
                  type="text"
                  value={newWord.translation}
                  onChange={(e) => setNewWord({ ...newWord, translation: e.target.value })}
                  placeholder="Hello"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#00F0FF] transition-colors"
                />
              </div>

              {/* Category Dropdown */}
              <div>
                <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Category
                </label>
                <select
                  value={newWord.category}
                  onChange={(e) => setNewWord({ ...newWord, category: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#00F0FF] transition-colors cursor-pointer"
                >
                  <option value="Basic" className="bg-[#0a0a0a]">Basic</option>
                  <option value="Tech" className="bg-[#0a0a0a]">Tech</option>
                  <option value="HSK" className="bg-[#0a0a0a]">HSK</option>
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowTeacherModal(false)}
                className="flex-1 px-4 py-2 bg-white/5 border border-white/10 text-white rounded-lg hover:bg-white/10 transition-colors"
                disabled={savingWord}
              >
                Cancel
              </button>
              <button
                onClick={saveNewWord}
                disabled={savingWord}
                className="flex-1 px-4 py-2 bg-[#00F0FF] text-black rounded-lg hover:bg-[#00F0FF]/80 transition-colors font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingWord ? 'Saving...' : 'Save Word'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}