
import React, { useState, useEffect, useRef } from 'react';
import { Test, StudentScore } from '../types';
import { getScoresForTest, saveScores } from '../store';

interface Props {
  testId: string | null;
  tests: Test[];
  onBack: () => void;
}

const ScoreEntry: React.FC<Props> = ({ testId, tests, onBack }) => {
  const [selectedId, setSelectedId] = useState(testId || (tests.length > 0 ? tests[0].id : ''));
  const [studentScores, setStudentScores] = useState<StudentScore[]>([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteData, setPasteData] = useState('');
  
  const selectedTest = tests.find(t => t.id === selectedId);

  useEffect(() => {
    if (selectedId) {
      const data = getScoresForTest(selectedId);
      if (data) {
        setStudentScores(data.studentScores);
      } else {
        setStudentScores([]);
      }
    }
  }, [selectedId]);

  const addStudent = () => {
    const newStudent: StudentScore = {
      studentName: '',
      studentId: '',
      scores: {}
    };
    setStudentScores([...studentScores, newStudent]);
  };

  const removeStudent = (index: number) => {
    setStudentScores(studentScores.filter((_, i) => i !== index));
  };

  const updateStudent = (index: number, field: keyof StudentScore, value: any) => {
    const updated = [...studentScores];
    updated[index] = { ...updated[index], [field]: value };
    setStudentScores(updated);
  };

  const updateScore = (studentIndex: number, questionId: string, score: number) => {
    const updated = [...studentScores];
    updated[studentIndex].scores = { ...updated[studentIndex].scores, [questionId]: score };
    setStudentScores(updated);
  };

  const handleSave = () => {
    if (selectedId) {
      saveScores(selectedId, studentScores);
      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 3000);
    }
  };

  const processPaste = () => {
    if (!selectedTest || !pasteData.trim()) return;

    const rows = pasteData.split('\n').filter(row => row.trim());
    const newScores: StudentScore[] = rows.map(row => {
      // Excel/Sheets paste usually uses Tab (\t) separation
      const columns = row.split(/\t|,/).map(c => c.trim());
      const studentName = columns[0] || 'Unknown';
      const studentId = columns[1] || crypto.randomUUID().slice(0, 8);
      const scores: Record<string, number> = {};
      
      selectedTest.questions.forEach((q, idx) => {
        const val = parseFloat(columns[idx + 2]);
        scores[q.id] = isNaN(val) ? 0 : Math.min(val, q.maxScore);
      });

      return { studentName, studentId, scores };
    });

    setStudentScores([...studentScores, ...newScores]);
    setPasteData('');
    setShowPasteModal(false);
  };

  if (tests.length === 0) {
    return (
      <div className="bg-white p-12 rounded-3xl text-center border-2 border-dashed border-gray-200">
        <h3 className="text-xl font-bold text-gray-700">يرجى إنشاء اختبار أولاً</h3>
        <button onClick={onBack} className="mt-4 text-blue-600 font-bold underline">العودة للرئيسية</button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">إدخال درجات الطلاب</h2>
          <p className="text-gray-500">اختر الاختبار وأدخل الدرجات يدوياً أو الصقها من إكسيل.</p>
        </div>
        
        <div className="flex items-center space-x-4 space-x-reverse w-full md:w-auto">
          <select 
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            className="flex-grow md:flex-none px-4 py-2.5 rounded-xl border border-gray-200 focus:border-blue-500 outline-none font-bold text-gray-700 shadow-sm bg-white"
          >
            {tests.map(t => <option key={t.id} value={t.id}>{t.title} ({t.subject})</option>)}
          </select>
          <button 
            onClick={onBack}
            className="px-4 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3 justify-between items-center bg-slate-50/30">
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={addStudent}
              className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-blue-700 flex items-center shadow-md shadow-blue-50"
            >
              <i className="fas fa-plus ml-2"></i>
              إضافة طالب
            </button>
            <button 
              onClick={() => setShowPasteModal(true)}
              className="bg-white text-gray-700 border border-gray-200 px-5 py-2 rounded-xl text-sm font-bold hover:bg-gray-50 flex items-center shadow-sm"
            >
              <i className="fas fa-paste ml-2 text-blue-500"></i>
              لصق من إكسيل
            </button>
            <button 
              onClick={() => {
                if(confirm('سيتم حذف جميع الدرجات الحالية لهذا الاختبار. هل أنت متأكد؟')) setStudentScores([]);
              }}
              className="text-red-500 px-3 py-2 text-sm font-bold hover:bg-red-50 rounded-xl transition-colors"
            >
              <i className="fas fa-eraser ml-1"></i>
              مسح الكل
            </button>
          </div>
          <div className="text-sm font-bold text-gray-400 bg-white px-4 py-1.5 rounded-full border border-gray-100">
            طلاب: <span className="text-gray-800">{studentScores.length}</span>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-gray-50/80 text-gray-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4 border-b w-12 text-center">#</th>
                <th className="px-6 py-4 border-b min-w-[200px]">اسم الطالب</th>
                <th className="px-6 py-4 border-b min-w-[120px]">رقم الطالب</th>
                {selectedTest?.questions.map(q => (
                  <th key={q.id} className="px-3 py-4 border-b text-center min-w-[80px]">
                    <div className="flex flex-col items-center">
                      <span className="text-gray-800">س{q.number}</span>
                      <span className="text-[10px] font-normal text-gray-400">/{q.maxScore}</span>
                      <span className="text-[9px] text-blue-400 bg-blue-50 px-1 rounded mt-1">{q.objectiveType}</span>
                    </div>
                  </th>
                ))}
                <th className="px-6 py-4 border-b text-center bg-blue-50/30">إجمالي</th>
                <th className="px-4 py-4 border-b text-center w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {studentScores.map((student, sIdx) => {
                const total = (Object.values(student.scores) as number[]).reduce((a: number, b: number) => a + b, 0);
                return (
                  <tr key={sIdx} className="hover:bg-blue-50/20 transition-colors group">
                    <td className="px-6 py-4 text-xs text-gray-400 text-center font-mono">{sIdx + 1}</td>
                    <td className="px-6 py-4">
                      <input 
                        type="text" 
                        value={student.studentName}
                        onChange={e => updateStudent(sIdx, 'studentName', e.target.value)}
                        className="w-full bg-transparent border-b border-transparent focus:border-blue-400 focus:ring-0 text-sm font-semibold p-1 outline-none"
                        placeholder="اسم الطالب..."
                      />
                    </td>
                    <td className="px-6 py-4">
                      <input 
                        type="text" 
                        value={student.studentId}
                        onChange={e => updateStudent(sIdx, 'studentId', e.target.value)}
                        className="w-full bg-transparent border-b border-transparent focus:border-blue-400 focus:ring-0 text-sm p-1 outline-none text-gray-500"
                        placeholder="ID..."
                      />
                    </td>
                    {selectedTest?.questions.map(q => (
                      <td key={q.id} className="px-1 py-4 text-center">
                        <input 
                          type="number" 
                          step="0.1"
                          min="0"
                          max={q.maxScore}
                          value={student.scores[q.id] ?? ''}
                          onChange={e => updateScore(sIdx, q.id, parseFloat(e.target.value) || 0)}
                          className="w-14 mx-auto text-center py-1.5 rounded-lg border border-gray-100 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                        />
                      </td>
                    ))}
                    <td className="px-6 py-4 text-center bg-blue-50/10">
                      <span className="font-bold text-blue-600 text-sm">{total.toFixed(1)}</span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button 
                        onClick={() => removeStudent(sIdx)}
                        className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <i className="fas fa-trash-alt text-xs"></i>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {studentScores.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400 bg-slate-50/20">
            <i className="fas fa-keyboard text-4xl mb-4 text-gray-200"></i>
            <p className="text-sm font-medium">لا توجد سجلات. ابدأ بإضافة طالب أو الصق بيانات من إكسيل.</p>
          </div>
        )}

        <div className="p-8 bg-slate-50 border-t border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-right">
            {isSuccess && (
              <span className="text-emerald-600 font-bold text-sm flex items-center animate-pulse">
                <i className="fas fa-check-circle ml-2 text-lg"></i>
                تم حفظ البيانات بنجاح!
              </span>
            )}
            {!isSuccess && studentScores.length > 0 && (
              <span className="text-gray-400 text-xs italic">تذكر حفظ التعديلات قبل الخروج.</span>
            )}
          </div>
          <button 
            onClick={handleSave}
            disabled={studentScores.length === 0}
            className={`px-12 py-3 rounded-2xl font-bold text-white shadow-lg transition-all ${
              studentScores.length === 0 ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-100'
            }`}
          >
            حفظ جميع البيانات
          </button>
        </div>
      </div>

      {/* Bulk Paste Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-slide-up">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-blue-600 text-white">
              <h3 className="font-bold text-lg">لصق بيانات من إكسيل</h3>
              <button onClick={() => setShowPasteModal(false)} className="hover:rotate-90 transition-transform">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4 bg-blue-50 p-4 rounded-2xl border border-blue-100">
                <p className="text-xs text-blue-700 font-bold mb-2">تعليمات اللصق:</p>
                <ul className="text-xs text-blue-600 space-y-1 list-disc list-inside">
                  <li>العمود 1: اسم الطالب</li>
                  <li>العمود 2: رقم الطالب / المعرف</li>
                  <li>الأعمدة التالية: درجات الأسئلة (س1، س2، ...)</li>
                  <li>انسخ الصفوف من إكسيل والصقها هنا مباشرة.</li>
                </ul>
              </div>
              <textarea 
                value={pasteData}
                onChange={e => setPasteData(e.target.value)}
                placeholder="الصق البيانات هنا..."
                className="w-full h-64 p-4 rounded-2xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-mono transition-all resize-none"
              ></textarea>
              <div className="flex justify-end mt-6 space-x-3 space-x-reverse">
                <button 
                  onClick={() => setShowPasteModal(false)}
                  className="px-6 py-2 rounded-xl text-gray-500 font-bold hover:bg-gray-100"
                >
                  إلغاء
                </button>
                <button 
                  onClick={processPaste}
                  disabled={!pasteData.trim()}
                  className="px-8 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 disabled:bg-gray-300"
                >
                  استيراد البيانات
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScoreEntry;
