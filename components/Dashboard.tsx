
import React from 'react';
import { Test } from '../types';

interface Props {
  tests: Test[];
  onEdit: (id: string) => void;
  onAnalyze: (id: string) => void;
  onDelete: (id: string) => void;
  onCreateNew: () => void;
}

const Dashboard: React.FC<Props> = ({ tests, onEdit, onAnalyze, onDelete, onCreateNew }) => {
  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">لوحة التحكم</h2>
          <p className="text-gray-500">مرحباً بك، لديك {tests.length} اختبارات مسجلة.</p>
        </div>
        <button 
          onClick={onCreateNew}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center shadow-md shadow-blue-100"
        >
          <i className="fas fa-plus ml-2"></i>
          اختبار جديد
        </button>
      </div>

      {tests.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-gray-200">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
            <i className="fas fa-file-alt text-3xl"></i>
          </div>
          <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد اختبارات بعد</h3>
          <p className="text-gray-500 mb-6">ابدأ بإنشاء أول اختبار لك لتحليله إحصائياً.</p>
          <button 
            onClick={onCreateNew}
            className="text-blue-600 font-bold hover:underline"
          >
            اضغط هنا للبدء
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map(test => (
            <div key={test.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow group relative">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-sm font-bold">
                  {test.subject}
                </div>
                <button 
                  onClick={() => onDelete(test.id)}
                  className="text-gray-300 hover:text-red-500 transition-colors"
                >
                  <i className="fas fa-trash-alt"></i>
                </button>
              </div>
              <h4 className="text-lg font-bold text-gray-800 mb-1">{test.title}</h4>
              <p className="text-sm text-gray-500 mb-4">
                {test.grade} • {test.questions.length} أسئلة • {test.date}
              </p>
              
              <div className="flex space-x-2 space-x-reverse mt-6">
                <button 
                  onClick={() => onAnalyze(test.id)}
                  className="flex-grow bg-blue-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors"
                >
                  التحليل
                </button>
                <button 
                  onClick={() => onEdit(test.id)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-50 transition-colors"
                >
                  الدرجات
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stats Summary Section */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'إجمالي الاختبارات', value: tests.length, icon: 'fa-file-signature', color: 'blue' },
          { label: 'الأسئلة المحللة', value: tests.reduce((acc, t) => acc + t.questions.length, 0), icon: 'fa-question-circle', color: 'green' },
          { label: 'المواد الدراسية', value: new Set(tests.map(t => t.subject)).size, icon: 'fa-book', color: 'purple' },
          { label: 'تغطية مستويات بلوم', value: '100%', icon: 'fa-brain', color: 'amber' }
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className={`w-12 h-12 bg-${stat.color}-50 text-${stat.color}-600 rounded-xl flex items-center justify-center mb-4`}>
              <i className={`fas ${stat.icon} text-xl`}></i>
            </div>
            <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
