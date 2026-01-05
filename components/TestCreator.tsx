
import React, { useState } from 'react';
import { Test, Question, PerformanceLevel } from '../types';
import { saveTest } from '../store';

interface Props {
  onSuccess: () => void;
}

const TestCreator: React.FC<Props> = ({ onSuccess }) => {
  const [step, setStep] = useState(1);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState('');
  const [showLevelsEditor, setShowLevelsEditor] = useState(false);
  
  const [basicInfo, setBasicInfo] = useState({
    title: '',
    subject: '',
    grade: '',
    date: new Date().toISOString().split('T')[0],
    questionCount: 10,
    objectivesInput: 'تذكر, تطبيق, استدلال'
  });

  const [performanceLevels, setPerformanceLevels] = useState<PerformanceLevel[]>([
    { label: 'ممتاز', minPercentage: 90, color: '#10b981' },
    { label: 'جيد جداً', minPercentage: 80, color: '#3b82f6' },
    { label: 'جيد', minPercentage: 65, color: '#8b5cf6' },
    { label: 'مقبول', minPercentage: 50, color: '#f59e0b' },
    { label: 'ضعيف', minPercentage: 0, color: '#ef4444' },
  ]);

  const [questions, setQuestions] = useState<Question[]>([]);

  const objectiveCategories = basicInfo.objectivesInput.split(/,|،/).map(o => o.trim()).filter(o => o);

  const handleNext = () => {
    if (step === 1) {
      const initialQuestions: Question[] = Array.from({ length: basicInfo.questionCount }, (_, i) => ({
        id: crypto.randomUUID(),
        number: i + 1,
        maxScore: 1,
        objectiveType: objectiveCategories[0] || 'عام'
      }));
      setQuestions(initialQuestions);
      setStep(2);
    } else {
      const newTest: Test = {
        id: crypto.randomUUID(),
        ...basicInfo,
        objectiveCategories,
        performanceLevels,
        questions,
        createdAt: Date.now()
      };
      saveTest(newTest);
      onSuccess();
    }
  };

  const updateQuestion = (id: string, field: keyof Question, value: any) => {
    setQuestions(qs => qs.map(q => q.id === id ? { ...q, [field]: value } : q));
  };

  const applyToAll = (field: keyof Question, value: any) => {
    setQuestions(qs => qs.map(q => ({ ...q, [field]: value })));
  };

  const updateLevel = (index: number, field: keyof PerformanceLevel, value: any) => {
    const updated = [...performanceLevels];
    updated[index] = { ...updated[index], [field]: value };
    setPerformanceLevels(updated);
  };

  const processBulkQuestions = () => {
    if (!bulkData.trim()) return;
    const lines = bulkData.split('\n').filter(l => l.trim());
    const newQs: Question[] = lines.map((line, index) => {
      const cols = line.split(/\t|,/).map(c => c.trim());
      const objective = cols[0] || objectiveCategories[0] || 'عام';
      const score = parseFloat(cols[1]) || 1;
      
      return {
        id: crypto.randomUUID(),
        number: index + 1,
        maxScore: score,
        objectiveType: objective
      };
    });

    setQuestions(newQs);
    setBasicInfo({ ...basicInfo, questionCount: newQs.length });
    setShowBulkModal(false);
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in pb-20">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">إعداد الاختبار</h2>
          <div className="flex items-center mt-4">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold transition-all ${step >= 1 ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-500'}`}>1</div>
            <div className={`h-1 w-16 mx-2 transition-all ${step >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold transition-all ${step >= 2 ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-500'}`}>2</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {step === 1 ? (
          <div className="p-8 space-y-8">
            <h3 className="text-lg font-bold text-gray-700 border-b border-gray-50 pb-4">المعلومات الأساسية</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-500">عنوان الاختبار</label>
                <input 
                  type="text" 
                  value={basicInfo.title}
                  onChange={e => setBasicInfo({...basicInfo, title: e.target.value})}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-blue-500 outline-none transition-all text-lg font-medium"
                  placeholder="مثال: الاختبار الفتري"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-500">المادة</label>
                <input 
                  type="text" 
                  value={basicInfo.subject}
                  onChange={e => setBasicInfo({...basicInfo, subject: e.target.value})}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="block text-sm font-bold text-gray-500">الأهداف التقويمية (افصل بينها بفاصلة)</label>
                <input 
                  type="text" 
                  value={basicInfo.objectivesInput}
                  onChange={e => setBasicInfo({...basicInfo, objectivesInput: e.target.value})}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-blue-500 outline-none transition-all bg-slate-50"
                  placeholder="مثال: تذكر، تطبيق، استدلال أو A01, A02, A03"
                />
                <p className="text-[10px] text-gray-400 mt-1 italic">سيتم استخدام هذه الأهداف لتصنيف الأسئلة في الخطوة التالية.</p>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-500">عدد الأسئلة</label>
                <input 
                  type="number" 
                  value={basicInfo.questionCount}
                  onChange={e => setBasicInfo({...basicInfo, questionCount: parseInt(e.target.value) || 0})}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-500">الصف</label>
                <input 
                  type="text" 
                  value={basicInfo.grade}
                  onChange={e => setBasicInfo({...basicInfo, grade: e.target.value})}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-blue-500 outline-none transition-all"
                />
              </div>
            </div>

            {/* Performance Levels Settings */}
            <div className="pt-6 border-t border-gray-50">
              <button 
                type="button"
                onClick={() => setShowLevelsEditor(!showLevelsEditor)}
                className="text-blue-600 font-bold text-sm flex items-center hover:underline"
              >
                <i className={`fas fa-chevron-${showLevelsEditor ? 'up' : 'down'} ml-2`}></i>
                إعدادات مستويات أداء الطلاب (متقدم)
              </button>
              
              {showLevelsEditor && (
                <div className="mt-6 bg-slate-50 p-6 rounded-3xl border border-gray-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {performanceLevels.map((lvl, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-2">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-bold text-gray-400">مستوى {idx + 1}</span>
                        <input 
                          type="color" 
                          value={lvl.color} 
                          onChange={e => updateLevel(idx, 'color', e.target.value)}
                          className="w-6 h-6 rounded border-none bg-transparent cursor-pointer"
                        />
                      </div>
                      <input 
                        type="text" 
                        value={lvl.label}
                        onChange={e => updateLevel(idx, 'label', e.target.value)}
                        className="text-sm font-bold border-b border-gray-100 focus:border-blue-400 outline-none p-1"
                        placeholder="المسمى..."
                      />
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-gray-400">يبدأ من %</span>
                        <input 
                          type="number" 
                          value={lvl.minPercentage}
                          onChange={e => updateLevel(idx, 'minPercentage', parseInt(e.target.value) || 0)}
                          className="w-16 text-xs border border-gray-100 rounded p-1"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-[65vh]">
            <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center">
              <div className="flex space-x-2 space-x-reverse">
                <button onClick={() => setShowBulkModal(true)} className="text-emerald-600 text-xs font-bold border border-emerald-200 bg-white px-3 py-1.5 rounded-lg hover:bg-emerald-50">
                  استيراد سريع
                </button>
              </div>
              <div className="flex space-x-2 space-x-reverse">
                <span className="text-[10px] text-gray-400 ml-2">تطبيق للكل:</span>
                <button onClick={() => applyToAll('maxScore', 1)} className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] font-bold">درجة واحدة</button>
                {objectiveCategories.slice(0, 3).map(obj => (
                  <button key={obj} onClick={() => applyToAll('objectiveType', obj)} className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] font-bold">هدف: {obj}</button>
                ))}
              </div>
            </div>
            <div className="overflow-auto flex-grow custom-scrollbar">
              <table className="w-full text-right">
                <thead className="sticky top-0 bg-white shadow-sm z-10">
                  <tr className="bg-gray-50 text-gray-500 text-[11px] font-bold uppercase">
                    <th className="px-6 py-4 w-16 text-center">#</th>
                    <th className="px-6 py-4">الهدف التقويمي</th>
                    <th className="px-6 py-4 w-40 text-center">الدرجة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {questions.map((q) => (
                    <tr key={q.id} className="hover:bg-blue-50/20">
                      <td className="px-6 py-4 text-center font-bold text-blue-600">{q.number}</td>
                      <td className="px-6 py-4">
                        <select 
                          value={q.objectiveType}
                          onChange={e => updateQuestion(q.id, 'objectiveType', e.target.value)}
                          className="w-full bg-white px-3 py-2 rounded-xl border border-gray-100 text-sm focus:border-blue-400 outline-none"
                        >
                          {objectiveCategories.map(obj => (
                            <option key={obj} value={obj}>{obj}</option>
                          ))}
                          {objectiveCategories.length === 0 && <option value="عام">عام</option>}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <input 
                          type="number" 
                          step="0.5"
                          value={q.maxScore}
                          onChange={e => updateQuestion(q.id, 'maxScore', parseFloat(e.target.value) || 0)}
                          className="w-24 bg-white px-3 py-2 rounded-xl border border-gray-100 text-sm text-center focus:border-blue-400 outline-none mx-auto block"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="p-8 bg-slate-50 border-t border-gray-100 flex justify-between items-center">
          {step === 2 && (
            <button onClick={() => setStep(1)} className="text-gray-500 font-bold hover:underline">رجوع</button>
          )}
          <button 
            onClick={handleNext}
            className="mr-auto px-12 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-xl shadow-blue-100 flex items-center"
          >
            {step === 1 ? 'الانتقال للأسئلة' : 'حفظ الاختبار'}
            {/* Fix syntax error in icon template literal */}
            <i className={`fas ${step === 1 ? 'fa-arrow-left' : 'fa-check'} mr-3`}></i>
          </button>
        </div>
      </div>

      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden p-6">
            <h3 className="font-bold text-lg mb-4">استيراد الأسئلة (اسم الهدف [تاب] الدرجة)</h3>
            <textarea 
              value={bulkData}
              onChange={e => setBulkData(e.target.value)}
              className="w-full h-48 p-4 rounded-xl border border-gray-200 outline-none font-mono text-sm mb-4"
              placeholder="تذكر	1&#10;تطبيق	2..."
            ></textarea>
            <div className="flex justify-end space-x-2 space-x-reverse">
              <button onClick={() => setShowBulkModal(false)} className="px-4 py-2 text-gray-500">إلغاء</button>
              <button onClick={processBulkQuestions} className="px-6 py-2 bg-emerald-600 text-white rounded-xl font-bold">استيراد</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestCreator;
