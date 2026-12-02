/* eslint-disable @typescript-eslint/no-unused-vars */
import { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import pandaLoadingImg from './assets/panda01.png';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import HeroText from './components/HeroText';
import ActionButtons from './components/ActionButtons';
import CameraCapture from './components/CameraCapture';
import ResultCard from './components/ResultCard';
import ImageUploader from './components/ImageUploader';
import SplashScreen from './components/SplashScreen';
import VocabPage from './components/VocabPage';
import RealtimeLens from './components/RealtimeLens';

// 화면 상태 정의
type ViewState = 'HOME' | 'CAMERA' | 'UPLOAD' | 'LOADING' | 'RESULT' | 'VOCAB' | 'REALTIME';


// 1. 단어장 아이템 타입 정의 (이제 모든 파일에서 통일된 형식을 씀)
export interface VocabItem {
  word: string;
  meaning: string;
  pinyin: string; // ✨ pinyin 포함
}

// 2. 전체 분석 결과 타입 정의
interface AnalysisResult {
  original: string;
  pinyin: string;
  hanja_read: string;
  literary: VocabItem[]; // ✨ 위에서 정의한 VocabItem 배열로 연결
  colloquial: string;
  source?: "hf";
  translationStatus?: "pending" | "complete" | "error";
}

function App() {
  const reduceMotion = useReducedMotion();
  const [showSplash, setShowSplash] = useState(true);
  const [splashImageReady, setSplashImageReady] = useState(false);
  const [view, setView] = useState<ViewState>('HOME');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  // --- 0. 시작 화면 제어 로직 ---
  useEffect(() => {
    // 이미지가 표시된 뒤 최소 2초 동안 시작 화면을 유지합니다.
    if (!splashImageReady) return;
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [splashImageReady]);

  // 1. 화면 이동을 담당하는 통합 함수 (기록을 쌓으면서 이동)
  const navigateTo = (nextView: ViewState) => {
    // 현재 화면을 브라우저 기록에 저장
    window.history.pushState({ view: nextView }, '', '');
    setView(nextView);
  };

  // 2. 홈으로 돌아가기 (기록 초기화하며 이동)
  const goHome = () => {
    window.history.pushState({ view: 'HOME' }, '', ''); // 홈 기록 추가
    setView('HOME');
    // Keep the last result available when returning with browser Back.
    // 홈으로 올 때는 기록을 새로 깨끗하게 정리할 수도 있습니다.
  };

  // 3. 브라우저/폰의 뒤로가기 신호 감지 로직
  useEffect(() => {
    // 앱이 처음 켜질 때 현재 상태(HOME)를 기록에 한 번 박아줍니다.
    if (window.history.state === null) {
      window.history.replaceState({ view: 'HOME' }, '', '');
    }

    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.view) {
        // 폰의 뒤로가기를 누르면 브라우저 기록에 저장된 '이전 view'를 읽어서 보여줍니다.
        setView(event.state.view);
      } else {
        // 기록이 없으면 안전하게 홈으로 보냅니다.
        setView('HOME');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);


  const showHfResult = (data: AnalysisResult) => {
    const initial: AnalysisResult = { ...data, source: 'hf', translationStatus: 'pending' };
    setResult(initial);
    navigateTo('RESULT');
    // Replace only this result; a late translation must not overwrite a newer analysis.
    void axios.post('https://suny0731-hanyu-lens-fallback.hf.space/translate_text',
      { text: data.original }, { timeout: 25000 }).then(response => {
      if (response.data.status !== 'success' || !response.data.colloquial) throw new Error('Translation unavailable');
      setResult(current => current === initial
        ? { ...initial, colloquial: response.data.colloquial, translationStatus: 'complete' } : current);
    }).catch(() => {
      setResult(current => current === initial ? { ...initial, translationStatus: 'error' } : current);
    });
  };

  // 2. [핵심] 이중 서버 연결 함수 (메인 PC 서버 -> 실패 시 허깅페이스 비상 서버)
  const analyzeImage = async (file: File) => {
    setView('LOADING');

    const formData = new FormData();
    formData.append('file', file);

    // 환경 변수(메인)와 비상용 허깅페이스 주소
    const mainApi = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const fallbackApi = 'https://suny0731-hanyu-lens-fallback.hf.space';

    try {
      // 1순위: 내 PC 서버 시도
      const response = await axios.post(`${mainApi}/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data', 'ngrok-skip-browser-warning': '69420' },
        timeout: 40000 // 40초 대기
      });
      setResult(response.data);
      navigateTo('RESULT');
    } catch (_error) {
      console.warn("메인 서버 실패, 비상 서버로 전환합니다.");
      try {
        // 2순위: 내 PC 서버 실패 시 허깅페이스로 시도
         const fallbackRes = await axios.post(`${fallbackApi}/analyze?words_first=true`, formData);
      showHfResult(fallbackRes.data);
    } catch (e) {
      alert("서버 연결 실패");
      setView('HOME');
      }
    }
  };


  // 텍스트 분석 로직 추가 (이미지 없이 텍스트만 보내기)
const analyzeText = async (text: string) => {
  setPreviewUrl(null);
  setSelectedFile(null);
  setView('LOADING');

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

    // 텍스트 분석용 새로운 API 엔드포인트 호출 (/analyze_text)
    const fallbackApiUrl = 'https://suny0731-hanyu-lens-fallback.hf.space'; // 허깅페이스 주소

    try {
      // 1순위: 내 PC 메인 서버 시도
      const response = await axios.post(`${apiUrl}/analyze_text`, { text }, {
        headers: { 'ngrok-skip-browser-warning': '69420' },
        timeout: 5000 // 5초 기다림
      });

      setResult(response.data);
      navigateTo('RESULT');

    } catch (_error) {
      console.warn("메인 서버 실패, 비상 서버로 텍스트 분석 전환합니다.");
      try {
        // 2순위: 허깅페이스 비상 서버 시도
        const fallbackResponse = await axios.post(`${fallbackApiUrl}/analyze_text`, { text, words_first: true });
        showHfResult(fallbackResponse.data);
      } catch (_fallbackError) {
        alert("텍스트 분석 실패! 서버 연결을 확인해주세요.");
        setView('HOME');
      }
    }
  };

  // 3. [업로드 모드] 파일 선택 핸들러
  const handleFileSelect = (file: File | null) => {
    setSelectedFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  // 4. [업로드 모드] '분석하기' 버튼 클릭 시 실행
  const handleUploadAnalyze = () => {
    if (selectedFile) {
      analyzeImage(selectedFile);
    }
  };

  // 5. [카메라 모드] 촬영 완료 시 실행
  const handleCameraCapture = (file: File, croppedUrl: string) => {
    setSelectedFile(file);
    setPreviewUrl(croppedUrl);
    analyzeImage(file);
  };

  return (
    <div className="app-shell">
      {/* 시작 화면이 true일 때만 보여줌 */}
      <AnimatePresence>
        {showSplash && <SplashScreen key="splash" onImageReady={() => setSplashImageReady(true)} />}
      </AnimatePresence>

      {!showSplash && (
        <div className="animate-fade-in">
          {/* 헤더에 goHome 함수 연결 */}
          {view !== 'REALTIME' && view !== 'CAMERA' && <Header onLogoClick={goHome} />}

          <main className={['HOME', 'VOCAB', 'RESULT'].includes(view) ? 'with-bottom-nav' : 'utility-main'}>
            <motion.div key={view} initial={['HOME', 'VOCAB', 'UPLOAD'].includes(view) && !reduceMotion ? { x: view === 'HOME' ? -32 : 32, opacity: 0 } : false} animate={{ x: 0, opacity: 1 }} transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}>
            {/* === CASE 1: 홈 화면 === */}
            {view === 'HOME' && (
              <div className="home-page page-width animate-fade-in">
                <HeroText />
                <div>
                  {/* ActionButtons에 새로 추가된 속성들을 연결해줍니다 */}
                  <ActionButtons
                    onCameraClick={() => navigateTo('CAMERA')}
                    onUploadClick={() => navigateTo('UPLOAD')}
                    onRealtimeClick={() => navigateTo('REALTIME')}
                    onTextAnalyze={(text) => analyzeText(text)}
                  />
                </div>
              </div>
            )}

            {/* === 실시간 번역 화면 === */}
            {view === 'REALTIME' && (
              <RealtimeLens onClose={goHome} />
            )}

            {/* 단어장: 뒤로가기는 폰 버튼이 대신하므로 onBack은 goHome 혹은 간단히 처리 */}
            {view === 'VOCAB' && <VocabPage onBack={goHome} />}

            {/* 뒤로가기 버튼 (UPLOAD 모드에서만 표시) */}
            {(view === 'UPLOAD' ) && (
              <div className="max-w-2xl mx-auto px-6 mt-4 mb-2">
                <button
                  onClick={goHome}
                  className="flex items-center text-gray-500 hover:text-jade-600 font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft size={20} className="mr-1"/> 처음으로
                </button>
              </div>
            )}

            {/* === CASE 2: 기능 화면들 === */}
            {view === 'CAMERA' && (
              <CameraCapture
                onCapture={handleCameraCapture}
                onClose={goHome}
              />
            )}

            {view === 'UPLOAD' && (
              <div className="max-w-md mx-auto px-4 animate-slide-up mt-8">
                <h2 className="text-xl font-bold text-center mb-6 text-gray-800">이미지 업로드</h2>
                <ImageUploader onImageSelect={handleFileSelect} />

                <div className="mt-6">
                  <button
                    onClick={handleUploadAnalyze}
                    disabled={!selectedFile}
                    className={`w-full py-4 rounded-2xl font-bold text-white shadow-md transition-all ${
                      selectedFile
                        ? 'bg-jade-600 hover:bg-jade-700'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {selectedFile ? '이 이미지 분석하기' : '이미지를 선택해주세요'}
                  </button>
                </div>
              </div>
            )}

            {view === 'LOADING' && (
              <div className="loading-page flex flex-col items-center justify-center animate-fade-in">
                {/* 1. 판다 이미지를 상단에 배치 */}
                <div className="relative mb-10">
                  <div className="w-48 h-48 bg-white/50 rounded-full flex items-center justify-center backdrop-blur-sm shadow-xl shadow-jade-100 border-2 border-jade-100/50 relative overflow-hidden">
                    <img
                      src={pandaLoadingImg} // 변수 이름을 그대로 넣습니다.
                      width="160"
                      height="160"
                      alt="panda-loading"
                      className="object-contain"
                    />
                  </div>

                  {/* 2. 판다 주변을 빙글빙글 도는 로딩 스피너 */}
                  {/* 그라데이션 스피너 구현 (border 대신 svg 활용) */}
                  <div className="absolute -inset-6 animate-spin opacity-60">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <defs><linearGradient id="spinner-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#34D399" stopOpacity="1" /> {/* jade-400 */}
                          <stop offset="100%" stopColor="#34D399" stopOpacity="0" /> {/* 투명하게 사라짐 */}
                        </linearGradient></defs>
                      <circle
                        cx="50" cy="50" r="46"
                        stroke="url(#spinner-grad)"
                        strokeWidth="4"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray="200"
                      />
                    </svg>
                  </div>
                </div>

                {/* 3. 텍스트 정보 */}
                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-black text-gray-800 tracking-tight">중국어를 살펴보고 있어요</h3>
                  <p className="text-gray-500 font-medium">병음과 뜻을 차근차근 정리하고 있어요.</p>
                </div>

              </div>
            )}

            {/* 결과창: 여기서 단어장 갔다가 뒤로오면 다시 여기가 보임! */}
            {view === 'RESULT' && result && (
              <div className="result-page page-width animate-fade-in">
                <ResultCard
                  imageUrl={previewUrl}
                  result={result}
                  onRetry={goHome}

                />
              </div>
            )}
            </motion.div>
          </main>
          {(view === 'HOME' || view === 'VOCAB' || view === 'RESULT') && <BottomNav active={view} onHome={goHome} onScan={() => navigateTo('REALTIME')} onVocab={() => navigateTo('VOCAB')} />}
        </div>
      )}
    </div>
  );
}

export default App;
