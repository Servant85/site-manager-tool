
'use client';

import { useState, useMemo, useEffect, FormEvent, FC } from 'react';
import { Plus, FileText, Book, Mic, Trash2, Undo, Pencil, X } from 'lucide-react';

// --- TYPE DEFINITIONS ---
interface Project {
  id: number;
  name: string;
  status: 'active' | 'trashed';
}

interface Reference {
  id: number;
  projectId: number;
  title: string;
  type: '논문' | '기사' | '메모';
  importance: number;
  summary: string;
  status: 'active' | 'trashed';
}

// --- CONSTANTS ---
const TRASH_ID = 'TRASH';
const YELLOW_COLOR = '#FBBF24'; // Tailwind's yellow-400
const GRAY_COLOR = '#4B5563';   // Tailwind's gray-600
const INITIAL_PROJECTS: Project[] = [{ id: 1, name: '지하 공간 연구', status: 'active' }, { id: 2, name: '고강도 콘크리트', status: 'active' }];
const INITIAL_REFERENCES: Reference[] = [
  { id: 101, projectId: 1, title: '지하 공간 환기 시스템 설계', type: '논문', importance: 4, summary: '지하 공간의 쾌적한 환경을 위한 환기 시스템 설계 방안 연구.', status: 'active' },
  { id: 102, projectId: 2, title: '고강도 콘크리트 배합 기술', type: '기사', importance: 5, summary: '최신 고강도 콘크리트 기술 동향 및 실제 적용 사례 분석.', status: 'active' },
];

// --- LOCALSTORAGE HOOK ---
function useStickyState<T>(defaultValue: T, key: string): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const stickyValue = window.localStorage.getItem(key);
      if (stickyValue) {
        const parsed = JSON.parse(stickyValue);
        if (key === 'references' && Array.isArray(parsed)) {
          return parsed.map((ref: any) => ({ ...ref, importance: Number.isFinite(ref.importance) ? Number(ref.importance) : 3 }));
        }
        return parsed;
      }
      return defaultValue;
    } catch { return defaultValue; }
  });

  useEffect(() => { if (typeof window !== 'undefined') { window.localStorage.setItem(key, JSON.stringify(value)); } }, [key, value]);
  return [value, setValue];
}

// --- REFERENCE FORM MODAL ---
const ReferenceForm: FC<{ currentProjectId: number | string; onSave: (ref: Omit<Reference, 'id' | 'status'>) => void; onCancel: () => void; }> = ({ currentProjectId, onSave, onCancel }) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'논문' | '기사' | '메모'>('논문');
  const [summary, setSummary] = useState('');
  const [importance, setImportance] = useState<number>(3);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) { alert('제목과 요약은 필수입니다.'); return; }
    onSave({ title, type, summary, importance, projectId: currentProjectId as number });
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl shadow-2xl p-8 w-full max-w-lg">
        <h2 className="text-2xl font-bold text-white mb-6">새 자료 추가</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="ref-title">제목</label>
            <input id="ref-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-gray-700 text-white p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="ref-type">유형</label>
              <select id="ref-type" value={type} onChange={(e) => setType(e.target.value as any)} className="w-full bg-gray-700 text-white p-2 h-10 rounded-md border border-gray-600 focus:ring-2 focus:ring-blue-500">
                <option value="논문">논문</option> <option value="기사">기사</option> <option value="메모">메모</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-300 mb-1">중요도 (클릭 선택)</label>
              <div className="h-10 flex items-center">
                {[1, 2, 3, 4, 5].map(ratingValue => (
                    ratingValue <= importance ? (
                        <span key={ratingValue} className="text-3xl cursor-pointer" onClick={() => setImportance(ratingValue)} style={{ color: YELLOW_COLOR, lineHeight: 1 }}>★</span>
                    ) : (
                        <span key={ratingValue} className="text-3xl cursor-pointer" onClick={() => setImportance(ratingValue)} style={{ color: GRAY_COLOR, lineHeight: 1 }}>★</span>
                    )
                ))}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="ref-summary">요약</label>
            <textarea id="ref-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className="w-full bg-gray-700 text-white p-2 rounded-md border border-gray-600 focus:ring-2 focus:ring-blue-500"></textarea>
          </div>
          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onCancel} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg">취소</button>
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg">저장</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- MAIN PAGE COMPONENT ---
export default function Home() {
  const [projects, setProjects] = useStickyState<Project[]>(INITIAL_PROJECTS, 'projects');
  const [references, setReferences] = useStickyState<Reference[]>(INITIAL_REFERENCES, 'references');
  const [selectedProjectId, setSelectedProjectId] = useState<number | string>(() => projects.find(p => p.status === 'active')?.id || 0);
  const [isManageMode, setIsManageMode] = useState({ projects: false, data: false });
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [selectedItems, setSelectedItems] = useState<{ projects: number[], data: number[] }>({ projects: [], data: [] });

  const activeProjects = useMemo(() => projects.filter(p => p.status === 'active'), [projects]);
  const trashedItems = useMemo(() => references.filter(r => r.status === 'trashed'), [references]);
  const trashedProjects = useMemo(() => projects.filter(p => p.status === 'trashed'), [projects]);
  const filteredReferences = useMemo(() => references.filter(ref => ref.status === 'active' && ref.projectId === selectedProjectId), [references, selectedProjectId]);
  const currentProjectName = useMemo(() => selectedProjectId === TRASH_ID ? '휴지통' : projects.find(p => p.id === selectedProjectId)?.name || '프로젝트 선택', [projects, selectedProjectId]);

  const handleAddReference = (newRefData: Omit<Reference, 'id' | 'status'>) => {
    setReferences(prev => [{ id: Date.now(), status: 'active', ...newRefData }, ...prev]);
    setIsFormVisible(false);
  };

  const handleAddProject = () => {
    const name = window.prompt('새 프로젝트 이름을 입력하세요:');
    if (name?.trim()) {
      const newProject = { id: Date.now(), name: name.trim(), status: 'active' };
      setProjects(prev => [...prev, newProject]);
      setSelectedProjectId(newProject.id);
    }
  };

  const toggleManageMode = (type: 'projects' | 'data') => {
    setIsManageMode(prev => ({ ...prev, [type]: !prev[type] }));
    setSelectedItems(prev => ({ ...prev, [type]: [] }));
  };

  const handleSelection = (type: 'projects' | 'data', id: number) => {
    const current = selectedItems[type];
    setSelectedItems(prev => ({ ...prev, [type]: current.includes(id) ? current.filter(i => i !== id) : [...current, id] }));
  };

  const handleDelete = (type: 'projects' | 'data') => {
    const ids = selectedItems[type];
    if (ids.length === 0 || !window.confirm(`선택한 ${ids.length}개의 ${type === 'projects' ? '프로젝트와 하위 자료를' : '자료를'} 휴지통으로 보낼까요?`)) return;
    if (type === 'projects') {
      setProjects(ps => ps.map(p => ids.includes(p.id) ? { ...p, status: 'trashed' } : p));
      setReferences(rs => rs.map(r => ids.includes(r.projectId) ? { ...r, status: 'trashed' } : r));
      if (ids.includes(selectedProjectId as number)) setSelectedProjectId(activeProjects.find(p => !ids.includes(p.id))?.id || 0);
    } else {
      setReferences(rs => rs.map(r => ids.includes(r.id) ? { ...r, status: 'trashed' } : r));
    }
    toggleManageMode(type);
  };

  const handleRestore = (type: 'project' | 'reference', id: number) => {
    if (type === 'project') {
      setProjects(ps => ps.map(p => p.id === id ? { ...p, status: 'active' } : p));
      setReferences(rs => rs.map(r => r.projectId === id ? { ...r, status: 'active' } : r));
    } else {
      const ref = references.find(r => r.id === id);
      if (ref && projects.some(p => p.id === ref.projectId && p.status === 'active')) {
        setReferences(rs => rs.map(r => r.id === id ? { ...r, status: 'active' } : r));
      } else { alert('상위 프로젝트 복구 후 자료를 복구할 수 있습니다.'); }
    }
  };

  const getTypeIcon = (type: Reference['type']) => {
    const props = { className: "w-4 h-4 mr-2 flex-shrink-0" };
    return type === '논문' ? <FileText {...props} /> : type === '기사' ? <Book {...props} /> : <Mic {...props} />;
  };

  return (
    <>
      {isFormVisible && <ReferenceForm currentProjectId={selectedProjectId} onSave={handleAddReference} onCancel={() => setIsFormVisible(false)} />}
      <div className="flex h-screen bg-gray-900 text-gray-200 font-sans">
        <aside className="w-80 bg-gray-800/60 flex flex-col p-5 border-r border-gray-700/50">
          <h1 className="text-2xl font-bold text-white mb-6">ResearchHub</h1>
          {!isManageMode.projects ? (
            <>
              <button onClick={handleAddProject} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg mb-4"><Plus size={18}/> 프로젝트 추가</button>
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-sm font-semibold text-gray-400 uppercase">PROJECTS</h2>
                <button onClick={() => toggleManageMode('projects')} className="p-1 text-gray-400 hover:text-white"><Pencil size={16} /></button>
              </div>
              <nav className="flex-grow overflow-y-auto pr-1">
                <ul>{activeProjects.map(p => <li key={p.id}><a href="#" onClick={(e) => { e.preventDefault(); setSelectedProjectId(p.id); }} className={`block p-2 rounded-lg truncate ${selectedProjectId === p.id ? 'bg-blue-600/80 text-white' : 'hover:bg-gray-700'}`}>{p.name}</a></li>)}</ul>
              </nav>
            </>
          ) : (
            <div className="flex flex-col h-full">
              <h2 className="text-lg font-bold text-white mb-3">프로젝트 관리</h2>
              <div className="flex-grow overflow-y-auto pr-2 space-y-2">{activeProjects.map(p => <div key={p.id} className="flex items-center gap-3"><input type="checkbox" id={`proj-${p.id}`} checked={selectedItems.projects.includes(p.id)} onChange={() => handleSelection('projects', p.id)} className="h-5 w-5 bg-gray-700 border-gray-600 text-red-500 rounded focus:ring-red-600 cursor-pointer"/><label htmlFor={`proj-${p.id}`} className="flex-grow cursor-pointer truncate">{p.name}</label></div>)}</div>
              <div className="mt-4 flex flex-col gap-2">
                <button onClick={() => handleDelete('projects')} disabled={selectedItems.projects.length === 0} className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg disabled:bg-gray-500"><Trash2 size={18}/> 선택 삭제 ({selectedItems.projects.length})</button>
                <button onClick={() => toggleManageMode('projects')} className="flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg"><X size={18}/> 취소</button>
              </div>
            </div>
          )}
          <div className="mt-auto pt-4 border-t border-gray-700/50"><a href="#" onClick={(e) => { e.preventDefault(); setSelectedProjectId(TRASH_ID); }} className={`flex items-center p-3 rounded-lg ${selectedProjectId === TRASH_ID ? 'bg-red-600/80 text-white' : 'hover:bg-gray-700'}`}><Trash2 className="w-5 h-5 mr-3" /> 휴지통</a></div>
        </aside>
        <main className="flex-1 p-8 overflow-y-auto">
          {selectedProjectId !== TRASH_ID ? (
            <>
              <header className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-bold text-white truncate" title={currentProjectName}>{currentProjectName}</h2>
                <div className="flex items-center gap-4 flex-shrink-0">
                  {activeProjects.length > 0 && <button onClick={() => setIsFormVisible(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-5 rounded-lg flex items-center"><Plus className="w-5 h-5 mr-2" /> 자료 추가</button>}
                  {!isManageMode.data ? <button onClick={() => toggleManageMode('data')} className="bg-gray-700 hover:bg-red-600 text-white font-bold py-2 px-5 rounded-lg flex items-center"><Trash2 className="w-5 h-5 mr-2" /> 자료 삭제</button> : <><button onClick={() => handleDelete('data')} disabled={selectedItems.data.length === 0} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-5 rounded-lg flex items-center disabled:bg-gray-500"><Trash2 className="w-5 h-5 mr-2" /> 선택 삭제 ({selectedItems.data.length})</button><button onClick={() => toggleManageMode('data')} className="bg-gray-600 hover:bg-gray-700 text-white p-2.5 rounded-lg"><X className="w-5 h-5" /></button></>}
                </div>
              </header>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredReferences.map(ref => (
                  <div key={ref.id} className={`bg-gray-800 rounded-lg p-5 flex flex-col relative transition-all duration-200 ${isManageMode.data && selectedItems.data.includes(ref.id) ? 'ring-2 ring-blue-500' : ''}`}>
                    {isManageMode.data && <input type="checkbox" checked={selectedItems.data.includes(ref.id)} onChange={() => handleSelection('data', ref.id)} className="absolute top-4 right-4 h-5 w-5 bg-gray-700 border-gray-600 rounded text-blue-500 focus:ring-blue-600 cursor-pointer" />}
                    <h3 className="text-lg font-bold text-white mb-2 pr-8 truncate">{ref.title}</h3>
                    <div className="flex items-center text-sm text-gray-400 mb-3">
                      {getTypeIcon(ref.type)} {ref.type} <span className="mx-2">|</span> <span className="mr-1.5">중요도:</span>
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map(i => (
                            <span key={i} className="text-lg" style={{ color: i <= ref.importance ? YELLOW_COLOR : GRAY_COLOR }}>★</span>
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm flex-grow min-h-[40px]">{ref.summary}</p>
                  </div>
                ))}
              </div>
              {filteredReferences.length === 0 && (activeProjects.length > 0 ? <div className="text-center py-20 text-gray-500">자료가 없습니다. '자료 추가' 버튼을 눌러 새 자료를 등록하세요.</div> : <div className="text-center py-20 text-gray-500">프로젝트가 없습니다. '프로젝트 추가' 버튼으로 시작하세요.</div>)}
            </>
          ) : (
            <div>
              <h2 className="text-3xl font-bold text-white mb-8">휴지통</h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-semibold text-gray-300 mb-3 pb-2 border-b border-gray-600">삭제된 프로젝트</h3>
                  {trashedProjects.length > 0 ? trashedProjects.map(p => <div key={p.id} className="bg-gray-800 rounded-md p-3 flex justify-between items-center mb-2"><span className="truncate">{p.name}</span><button onClick={() => handleRestore('project', p.id)} className="text-sm text-green-400 hover:text-green-300 flex items-center gap-1.5 flex-shrink-0 ml-4"><Undo size={16}/> 복구</button></div>) : <p className="text-gray-500">삭제된 프로젝트가 없습니다.</p>}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-300 mb-3 pb-2 border-b border-gray-600">삭제된 자료</h3>
                  {trashedItems.length > 0 ? trashedItems.map(item => <div key={item.id} className="bg-gray-800 rounded-md p-3 flex justify-between items-center mb-2"><div className="truncate"><span className="font-bold">{item.title}</span><span className="text-sm text-gray-400 ml-2">({projects.find(p => p.id === item.projectId)?.name || '미분류'})</span></div><button onClick={() => handleRestore('reference', item.id)} className="text-sm text-green-400 hover:text-green-300 flex items-center gap-1.5 flex-shrink-0 ml-4"><Undo size={16}/> 복구</button></div>) : <p className="text-gray-500">삭제된 자료가 없습니다.</p>}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
