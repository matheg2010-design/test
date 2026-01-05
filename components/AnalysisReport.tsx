
import React, { useMemo, useState } from 'react';
import { Test, TestData } from '../types';
import { getScoresForTest } from '../store';
import { calculateCTT } from '../analysisUtils';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend
} from 'recharts';

interface Props {
  testId: string | null;
  tests: Test[];
}

// تعريف XLSX لمنع أخطاء TypeScript في البيئة المتغيرة
declare var XLSX: any;

const AnalysisReport: React.FC<Props> = ({ testId, tests }) => {
  const [selectedId, setSelectedId] = useState(testId || (tests.length > 0 ? tests[0].id : ''));
  const [activeReport, setActiveReport] = useState<'items' | 'students'>('items');
  const [searchQuery, setSearchQuery] = useState('');
  
  const selectedTest = tests.find(t => t.id === selectedId);
  const testData = useMemo(() => getScoresForTest(selectedId), [selectedId]);
  
  const analysis = useMemo(() => {
    if (selectedTest && testData) {
      return calculateCTT(selectedTest, testData.studentScores);
    }
    return null;
  }, [selectedTest, testData]);

  const objectivesRadarData = useMemo(() => {
    if (!selectedTest || !testData) return [];
    const objStats: Record<string, { total: number, max: number }> = {};
    
    selectedTest.questions.forEach(q => {
      if (!objStats[q.objectiveType]) objStats[q.objectiveType] = { total: 0, max: 0 };
      const avgScore = testData.studentScores.reduce((sum, s) => sum + (s.scores[q.id] || 0), 0) / testData.studentScores.length;
      objStats[q.objectiveType].total += avgScore;
      objStats[q.objectiveType].max += q.maxScore;
    });

    return Object.entries(objStats).map(([key, val]) => ({
      subject: key,
      A: Math.round((val.total / (val.max || 1)) * 100),
      fullMark: 100
    }));
  }, [selectedTest, testData]);

  const filteredStudents = useMemo(() => {
    if (!analysis) return [];
    return analysis.individualStudents
      .filter(s => s.studentName.includes(searchQuery) || s.studentId.includes(searchQuery))
      .sort((a, b) => b.percentage - a.percentage);
  }, [analysis, searchQuery]);

  const handleExportExcel = () => {
    if (!analysis || !selectedTest) return;

    // 1. بيانات الطلاب
    const studentsData = analysis.individualStudents.map(s => {
      const row: any = {
        'اسم الطالب': s.studentName,
        'رقم الجلوس': s.studentId,
        'الدرجة الكلية': s.totalScore.toFixed(1),
        'النسبة المئوية': `${Math.round(s.percentage)}%`,
        'المستوى': s.level,
        'الاحتياج العلاجي': s.remedialNeeds.join('، ') || 'لا يوجد'
      };
      
      // إضافة تفاصيل الأهداف
      Object.entries(s.objectivePerformance).forEach(([obj, pct]) => {
        row[`هدف: ${obj}`] = `${Math.round(pct as number)}%`;
      });
      
      return row;
    });

    // 2. بيانات المفردات
    const itemsData = analysis.questions.map((q, idx) => ({
      'رقم السؤال': idx + 1,
      'الهدف التقويمي': selectedTest.questions.find(sq => sq.id === q.questionId)?.objectiveType,
      'معامل الصعوبة': q.difficultyIndex.toFixed(2),
      'معامل التمييز': q.discriminationIndex.toFixed(2),
      'التوصية': q.recommendation
    }));

    const wb = XLSX.utils.book_new();
    const wsStudents = XLSX.utils.json_to_sheet(studentsData);
    const wsItems = XLSX.utils.json_to_sheet(itemsData);

    XLSX.utils.book_append_sheet(wb, wsStudents, "تقرير الطلاب");
    XLSX.utils.book_append_sheet(wb, wsItems, "تحليل المفردات");

    XLSX.writeFile(wb, `تقرير_اختبار_${selectedTest.title}.xlsx`);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  if (!analysis || !selectedTest) {
    return (
      <div className="bg-white p-20 rounded-3xl text-center border-2 border-dashed border-gray-100">
        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
          <i className="fas fa-chart-line text-2xl"></i>
        </div>
        <h3 className="text-xl font-bold text-gray-700">بانتظار البيانات...</h3>
        <p className="text-gray-400 mt-2 text-sm">اختر اختباراً يحتوي على درجات طلاب للبدء في التحليل الذكي.</p>
        <select 
          value={selectedId}
          onChange={e => setSelectedId(e.target.value)}
          className="mt-6 px-4 py-2 border rounded-xl no-print"
        >
          {tests.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="text-right">
          <h2 className="text-2xl font-bold text-gray-800">{selectedTest.title}</h2>
          <div className="flex gap-4 mt-2 no-print">
            <button 
              onClick={() => setActiveReport('items')}
              className={`text-xs font-bold px-4 py-1.5 rounded-full transition-all ${activeReport === 'items' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}
            >
              تحليل المفردات
            </button>
            <button 
              onClick={() => setActiveReport('students')}
              className={`text-xs font-bold px-4 py-1.5 rounded-full transition-all ${activeReport === 'students' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}
            >
              تقرير الطلاب وخطط العلاج
            </button>
          </div>
        </div>
        <div className="flex gap-4 mt-4 md:mt-0 no-print">
          <select 
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            className="px-4 py-2 rounded-xl border border-gray-100 font-bold"
          >
            {tests.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <div className="flex gap-2">
            <button 
                onClick={handleExportExcel}
                className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold shadow-lg shadow-emerald-50 text-sm flex items-center"
                title="تصدير Excel"
            >
                <i className="fas fa-file-excel ml-2"></i>
                Excel
            </button>
            <button 
                onClick={handlePrintPDF}
                className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold shadow-lg shadow-blue-50 text-sm flex items-center"
                title="تصدير PDF"
            >
                <i className="fas fa-file-pdf ml-2"></i>
                PDF
            </button>
          </div>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="المتوسط العام" value={`${Math.round((analysis.overall.mean / analysis.overall.maxPossible) * 100)}%`} sub={`${analysis.overall.mean.toFixed(1)} / ${analysis.overall.maxPossible}`} icon="fa-bullseye" color="blue" />
        <StatCard label="معامل الصعوبة" value={analysis.overall.mean > analysis.overall.maxPossible / 2 ? 'متوسط' : 'صعب'} sub={(analysis.overall.mean / analysis.overall.maxPossible).toFixed(2)} icon="fa-tachometer-alt" color="amber" />
        <StatCard label="ثبات الاختبار" value={analysis.overall.cronbachAlpha.toFixed(2)} sub={analysis.overall.cronbachAlpha > 0.7 ? 'موثوق' : 'غير كافٍ'} icon="fa-check-double" color="emerald" />
        <StatCard label="عدد الطلاب" value={analysis.overall.totalStudents} sub="طالب مسجل" icon="fa-user-graduate" color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Student Levels Analysis */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-700 mb-6 flex items-center">
            <i className="fas fa-layer-group ml-3 text-emerald-500"></i>
            توزيع مستويات الأداء
          </h3>
          <div className="h-64 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-1/2 h-full">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={analysis.studentLevels}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {analysis.studentLevels.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full md:w-1/2 space-y-2 mt-4 md:mt-0">
              {analysis.studentLevels.map(l => (
                <div key={l.level} className="flex justify-between items-center text-xs">
                  <div className="flex items-center">
                    <div className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: l.color }}></div>
                    <span className="text-gray-600 mr-2">{l.level}</span>
                  </div>
                  <span className="font-bold">{l.count} ({l.percentage.toFixed(0)}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Objective Performance Radar */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-700 mb-6 flex items-center">
            <i className="fas fa-crosshairs ml-3 text-purple-500"></i>
            الأداء حسب الأهداف التقويمية (%)
          </h3>
          <div className="h-64">
            <ResponsiveContainer>
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={objectivesRadarData}>
                <PolarGrid stroke="#f1f5f9" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }} />
                <Radar
                  name="الأداء"
                  dataKey="A"
                  stroke="#8b5cf6"
                  fill="#8b5cf6"
                  fillOpacity={0.6}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {activeReport === 'items' ? (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b border-gray-100 flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-700">تحليل مفردات الاختبار (CTT)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-gray-50 text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                  <th className="px-6 py-4 text-right">رقم</th>
                  <th className="px-6 py-4 text-right">الهدف</th>
                  <th className="px-6 py-4 text-right">معامل الصعوبة</th>
                  <th className="px-6 py-4 text-right">معامل التمييز</th>
                  <th className="px-6 py-4 text-right">الحالة والتوصية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {analysis.questions.map((q, idx) => {
                  const question = selectedTest.questions.find(sq => sq.id === q.questionId);
                  const diffColor = q.difficultyIndex < 0.3 ? 'bg-red-500' : q.difficultyIndex > 0.8 ? 'bg-emerald-500' : 'bg-blue-500';
                  const diffText = q.difficultyIndex < 0.3 ? 'صعب' : q.difficultyIndex > 0.8 ? 'سهل' : 'متوسط';
                  const discColor = q.discriminationIndex < 0.2 ? 'text-red-500' : q.discriminationIndex > 0.4 ? 'text-emerald-600' : 'text-blue-600';
                  const discLabel = q.discriminationIndex < 0.2 ? 'ضعيف' : q.discriminationIndex > 0.4 ? 'ممتاز' : 'جيد';

                  return (
                    <tr key={q.questionId} className="hover:bg-slate-50/50 group">
                      <td className="px-6 py-4 font-bold text-gray-700">س{idx + 1}</td>
                      <td className="px-6 py-4 text-xs font-medium text-blue-500">{question?.objectiveType}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span>{q.difficultyIndex.toFixed(2)}</span>
                            <span className="text-gray-400">{diffText}</span>
                          </div>
                          <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full ${diffColor}`} style={{ width: `${q.difficultyIndex * 100}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className={`text-xs font-bold ${discColor}`}>{q.discriminationIndex.toFixed(2)}</span>
                          <span className="text-[10px] text-gray-400 font-bold">{discLabel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-2">
                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${q.status === 'POOR' ? 'bg-red-500' : q.status === 'FAIR' ? 'bg-amber-400' : 'bg-emerald-500'}`}></div>
                          <span className="text-xs text-gray-500 leading-relaxed">{q.recommendation}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <h3 className="text-lg font-bold text-gray-700">تحليل أداء الطلاب وتحديد احتياجات الدعم</h3>
              <p className="text-xs text-gray-400 mt-1">يتم تحديد "خطة علاجية" للطلاب الذين يقل أداؤهم عن 60% في أي من مجالات التقويم.</p>
            </div>
            <div className="relative no-print">
              <i className="fas fa-search absolute right-4 top-1/2 -translate-y-1/2 text-gray-300"></i>
              <input 
                type="text" 
                placeholder="بحث عن طالب..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pr-10 pl-4 py-2 border border-gray-100 rounded-xl text-sm focus:border-blue-500 outline-none w-64 shadow-sm"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-gray-50 text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                  <th className="px-6 py-4 text-right">اسم الطالب</th>
                  <th className="px-6 py-4 text-right">الدرجة والنسبة</th>
                  <th className="px-6 py-4 text-right">الأداء حسب المجالات (%)</th>
                  <th className="px-6 py-4 text-right">الخطة العلاجية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredStudents.map((student) => (
                  <tr key={student.studentId} className="hover:bg-slate-50/50 group transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-gray-700">{student.studentName}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{student.studentId}</span>
                        <div className="mt-1">
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold text-white" style={{ backgroundColor: student.color }}>
                            {student.level}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-bold text-blue-600 text-sm">
                          {student.totalScore.toFixed(1)} <span className="text-[10px] text-gray-400 font-normal">/ {analysis.overall.maxPossible}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-600">{Math.round(student.percentage)}%</span>
                          <div className="w-16 h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500" style={{ width: `${student.percentage}%` }}></div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2">
                        {Object.entries(student.objectivePerformance).map(([obj, pctValue]) => {
                          const pct = pctValue as number;
                          return (
                            <div key={obj} className="flex flex-col">
                              <div className="flex justify-between items-center text-[9px] mb-0.5">
                                <span className="text-gray-500 font-bold truncate max-w-[60px]">{obj}</span>
                                <span className={pct < 60 ? 'text-red-500 font-bold' : 'text-gray-600'}>{Math.round(pct)}%</span>
                              </div>
                              <div className="w-full h-1 bg-gray-50 rounded-full overflow-hidden">
                                <div className={`h-full ${pct < 60 ? 'bg-red-400' : 'bg-emerald-400'}`} style={{ width: `${pct}%` }}></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {student.remedialNeeds.length > 0 ? (
                        <div className="bg-red-50 p-3 rounded-2xl border border-red-100 shadow-sm">
                          <div className="flex items-center text-red-700 text-[10px] font-bold mb-1">
                            <i className="fas fa-exclamation-triangle ml-2"></i>
                            مطلوب تدخل علاجي
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {student.remedialNeeds.map(need => (
                              <span key={need} className="bg-white px-2 py-0.5 rounded-lg text-[9px] font-bold text-red-600 border border-red-200">
                                {need}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center text-emerald-600 text-[10px] font-bold">
                          <i className="fas fa-check-circle ml-2 text-sm"></i>
                          أداء متزن ومستقر
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, sub, icon, color }: any) => (
  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 relative overflow-hidden group hover:border-blue-200 transition-all">
    <div className={`absolute -right-4 -bottom-4 text-${color}-50 text-6xl opacity-20 group-hover:scale-110 transition-transform`}>
      <i className={`fas ${icon}`}></i>
    </div>
    <p className="text-xs font-bold text-gray-400 mb-1">{label}</p>
    <p className="text-2xl font-bold text-gray-800">{value}</p>
    <p className="text-[10px] text-gray-400 mt-1">{sub}</p>
  </div>
);

export default AnalysisReport;
