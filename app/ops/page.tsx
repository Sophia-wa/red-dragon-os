'use client';

import React, { useState, useEffect } from 'react';
import { 
  Terminal, Activity, Code2, TrendingUp, 
  ShieldAlert, Plus, Trash2, ChevronLeft, ChevronRight, 
  Wifi, Settings, ArrowLeft
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface Task {
  id: number;
  text: string;
  status: 'todo' | 'in_progress' | 'done';
}

export default function OpsCenter() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTaskText, setNewTaskText] = useState('');

  // Fetch tasks from Supabase
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('id', { ascending: true });

      if (error) throw error;

      const mappedTasks: Task[] = data?.map((task: any) => ({
        id: task.id,
        text: task.text,
        status: task.status || 'todo'
      })) || [];

      setTasks(mappedTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add new task
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert([
          { text: newTaskText, status: 'todo', is_done: false }
        ])
        .select();

      if (error) throw error;

      if (data && data.length > 0) {
        const newTask: Task = {
          id: data[0].id,
          text: data[0].text,
          status: data[0].status
        };
        setTasks([...tasks, newTask]);
      }
      setNewTaskText('');
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  // Move task to different status
  const moveTask = async (taskId: number, newStatus: 'todo' | 'in_progress' | 'done') => {
    try {
      const isDone = newStatus === 'done';
      const { error } = await supabase
        .from('tasks')
        .update({ status: newStatus, is_done: isDone })
        .eq('id', taskId);

      if (error) throw error;

      setTasks(tasks.map(task => 
        task.id === taskId ? { ...task, status: newStatus } : task
      ));
    } catch (error) {
      console.error('Error moving task:', error);
    }
  };

  // Delete task
  const deleteTask = async (taskId: number) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId);

      if (error) throw error;

      setTasks(tasks.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  // Get tasks by status
  const getTasksByStatus = (status: 'todo' | 'in_progress' | 'done') => {
    return tasks.filter(task => task.status === status);
  };

  // Kanban Column Component
  const KanbanColumn = ({ 
    title, 
    status, 
    color, 
    canMoveLeft, 
    canMoveRight 
  }: { 
    title: string; 
    status: 'todo' | 'in_progress' | 'done'; 
    color: string;
    canMoveLeft: boolean;
    canMoveRight: boolean;
  }) => {
    const columnTasks = getTasksByStatus(status);

    return (
      <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
          <h3 className={`text-sm uppercase tracking-wider font-bold flex items-center gap-2 ${color}`}>
            {title}
            <span className="text-xs bg-white/10 px-2 py-0.5 rounded">{columnTasks.length}</span>
          </h3>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto max-h-[calc(100vh-250px)] pr-2">
          {columnTasks.map((task) => (
            <div 
              key={task.id}
              className="bg-white/5 border border-white/10 rounded-lg p-3 hover:border-white/30 transition-colors group"
            >
              <p className="text-white text-sm mb-3">{task.text}</p>
              
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {canMoveLeft && (
                    <button
                      onClick={() => {
                        const newStatus = status === 'done' ? 'in_progress' : 'todo';
                        moveTask(task.id, newStatus);
                      }}
                      className="p-1 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                      title="Move left"
                    >
                      <ChevronLeft size={14} />
                    </button>
                  )}
                  {canMoveRight && (
                    <button
                      onClick={() => {
                        const newStatus = status === 'todo' ? 'in_progress' : 'done';
                        moveTask(task.id, newStatus);
                      }}
                      className="p-1 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                      title="Move right"
                    >
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => deleteTask(task.id)}
                  className="p-1 text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Delete task"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}

          {columnTasks.length === 0 && (
            <p className="text-xs text-gray-600 text-center py-8">No tasks here</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 font-mono selection:bg-[#FF0033] selection:text-white overflow-hidden relative">
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-[#FF0033]/10 rounded-full blur-[120px] pointer-events-none" />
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
              <button className="w-full flex items-center gap-4 px-4 py-3 rounded-lg bg-[#FF0033]/10 text-[#FF0033] border-l-2 border-[#FF0033] transition-all">
                <Code2 size={20} /> <span className="hidden md:block">Ops Center</span>
              </button>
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
              <div className="flex items-center gap-3 mb-2">
                <Link href="/" className="text-gray-500 hover:text-[#FF0033] transition-colors">
                  <ArrowLeft size={20} />
                </Link>
                <h1 className="text-3xl font-bold text-white">Ops Center</h1>
              </div>
              <p className="text-sm text-gray-500 flex items-center gap-2">
                <ShieldAlert size={14} className="text-[#FF0033]" />
                MISSION CONTROL // KANBAN PROTOCOL
              </p>
            </div>
          </header>

          {/* Add New Task Form */}
          <div className="mb-6 bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-4">
            <form onSubmit={addTask} className="flex gap-3">
              <input 
                type="text" 
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="+ New Mission Protocol..."
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#FF0033] transition-colors"
              />
              <button 
                type="submit" 
                className="bg-[#FF0033] text-black px-6 py-2 rounded-lg hover:bg-red-500 transition-colors font-bold flex items-center gap-2"
              >
                <Plus size={16} />
                <span className="hidden md:inline">Deploy</span>
              </button>
            </form>
          </div>

          {/* Kanban Board */}
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-600">Loading mission data...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <KanbanColumn 
                title="To Do" 
                status="todo" 
                color="text-gray-400"
                canMoveLeft={false}
                canMoveRight={true}
              />
              <KanbanColumn 
                title="In Progress" 
                status="in_progress" 
                color="text-[#00F0FF]"
                canMoveLeft={true}
                canMoveRight={true}
              />
              <KanbanColumn 
                title="Done" 
                status="done" 
                color="text-[#FF0033]"
                canMoveLeft={true}
                canMoveRight={false}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
