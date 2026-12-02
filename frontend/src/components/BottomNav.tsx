import { House, ScanLine, NotebookPen } from 'lucide-react';
interface Props { active: 'HOME' | 'VOCAB' | 'RESULT'; onHome: () => void; onScan: () => void; onVocab: () => void }
export default function BottomNav({ active, onHome, onScan, onVocab }: Props) {
  const selected = active === 'VOCAB' ? 'vocab' : active === 'HOME' ? 'home' : 'scan';
  return <nav className="bottom-nav" data-selected={selected} aria-label="주요 메뉴"><div><span className="nav-selection" aria-hidden="true" />
    <button onClick={onHome} aria-current={active === 'HOME' ? 'page' : undefined}><span className="nav-icon"><House size={23}/></span><span>홈</span></button>
    <button onClick={onScan} className="scan-nav"><span className="nav-icon"><ScanLine size={27}/></span><span>스캔</span></button>
    <button onClick={onVocab} aria-current={active === 'VOCAB' ? 'page' : undefined}><span className="nav-icon"><NotebookPen size={23}/></span><span>단어장</span></button>
  </div></nav>;
}
