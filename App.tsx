
import React, { useState, useEffect } from 'react';
import { getTests, deleteTest } from './store';
import { Test } from './types';
import Dashboard from './components/Dashboard';
import TestCreator from './components/TestCreator';
import ScoreEntry from './components/ScoreEntry';
import AnalysisReport from './components/AnalysisReport';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'create' | 'entry' | 'analysis'>('dashboard');
  const [tests, setTests] = useState<Test[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);

  useEffect(() => {
    setTests(getTests());
  }, [activeTab]);

  const handleCreateSuccess = () => {
    setActiveTab('dashboard');
  };

  const handleEditTest = (id: string) => {
    setSelectedTestId(id);
    setActiveTab('entry');
  };

  const handleAnalyzeTest = (id: string) => {
    setSelectedTestId(id);
    setActiveTab('analysis');
  };

  const handleDelete = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا الاختبار وجميع بياناته؟')) {
      deleteTest(id);
      setTests(getTests());
    }
  };

  const NavItem = ({ id, icon, label }: { id: typeof activeTab, icon: string, label: string }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        if (id !== 'analysis' && id !== 'entry') setSelectedTestId(null);
      }}
      className={`flex items-center space-x-2 space-x-reverse px-4 py-3 rounded-lg transition-all duration-200 ${
        activeTab === id 
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <i className={`fas ${icon} w-5 text-center`}></i>
      <span className="font-semibold">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-l border-gray-200 p-6 flex flex-col shadow-sm sticky top-0 h-auto md:h-screen">
        <div className="flex items-center mb-10">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white mr-3 ml-3">
            <i className="fas fa-chart-line text-xl"></i>
          </div>
          <h1 className="text-xl font-bold text-gray-800 leading-tight">منصة التحليل الذكية</h1>
        </div>

        <nav className="flex flex-col space-y-2 flex-grow">
          <NavItem id="dashboard" icon="fa-home" label="الرئيسية" />
          <NavItem id="create" icon="fa-plus-circle" label="إنشاء اختبار" />
          <NavItem id="entry" icon="fa-edit" label="إدخال الدرجات" />
          <NavItem id="analysis" icon="fa-chart-pie" label="التحليل الإحصائي" />
        </nav>

        <div className="mt-auto pt-6 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-400">© 2025 محمود محمد</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-4 md:p-8 overflow-y-auto custom-scrollbar">
        {activeTab === 'dashboard' && (
          <Dashboard 
            tests={tests} 
            onEdit={handleEditTest} 
            onAnalyze={handleAnalyzeTest} 
            onDelete={handleDelete}
            onCreateNew={() => setActiveTab('create')}
          />
        )}
        {activeTab === 'create' && (
          <TestCreator onSuccess={handleCreateSuccess} />
        )}
        {activeTab === 'entry' && (
          <ScoreEntry testId={selectedTestId} tests={tests} onBack={() => setActiveTab('dashboard')} />
        )}
        {activeTab === 'analysis' && (
          <AnalysisReport testId={selectedTestId} tests={tests} />
        )}
      </main>
    </div>
  );
};

export default App;
