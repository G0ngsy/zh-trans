import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import panda from '../assets/panda01.png';
import './SplashScreen.css';

const floatingTexts = [
  { text: '你好', kind: 'hanzi', x: -90, y: -65, delay: 0 },
  { text: 'nǐ hǎo', kind: 'pinyin', x: 15, y: -82, delay: 0.35 },
  { text: '学习', kind: 'hanzi', x: 80, y: -58, delay: 0.7 },
  { text: 'xué xí', kind: 'pinyin', x: -65, y: -95, delay: 1.05 },
  { text: '发现', kind: 'hanzi', x: 0, y: -72, delay: 1.4 },
  { text: 'fā xiàn', kind: 'pinyin', x: 75, y: -90, delay: 1.75 },
];
export default function SplashScreen({ onImageReady }: { onImageReady?: () => void }) {
  const reduced = useReducedMotion();
  const [appearances] = useState(() => {
    const shuffle = <T,>(items: T[]) => {
      const result = [...items];
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    const selected = [
      ...shuffle(floatingTexts.filter(item => item.kind === 'hanzi')).slice(0, 2),
      ...shuffle(floatingTexts.filter(item => item.kind === 'pinyin')).slice(0, 2),
    ];
    // Opposite corners keep both scripts mixed on each side.
    const diagonals = shuffle([
      [{ left: '18%', top: 0 }, { left: '78%', top: 42 }],
      [{ left: '70%', top: 0 }, { left: '32%', top: 42 }],
    ]);
    const slots = diagonals.flatMap(corners => shuffle(corners));
    return selected.map((item, index) => ({
      ...item,
      ...slots[index],
      delay: Math.random() * 0.8,
      duration: 2.4 + Math.random() * 1.4,
      pause: 0.5 + Math.random(),
    }));
  });
  return (
    <motion.div className="panda-splash" role="status" aria-label="한어렌즈를 시작하고 있어요" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="panda-splash__content">
        <div className="panda-splash__scene" aria-hidden="true">
          <div className="panda-splash__halo" />
          <div className="panda-splash__mascot">
            <div className="panda-splash__art">
              <img src={panda} alt="" width="677" height="369" fetchPriority="high" onLoad={onImageReady} onError={onImageReady} />
              <svg className="panda-splash__eyes" viewBox="0 0 677 369" fill="none">
                <g className="panda-splash__blink">
                  <ellipse cx="401" cy="166" rx="10" ry="12" fill="#67564e" />
                  <path d="M393 167 Q401 174 409 167" stroke="#39271f" strokeWidth="3" strokeLinecap="round" />
                </g>
              </svg>
            </div>
          </div>
          {appearances.map((item) => (
            <motion.span key={item.text} className={`panda-splash__floating panda-splash__floating--${item.kind}`}
              style={{ left: item.left, top: item.top }}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: reduced ? 0.8 : [0, 0.85, 0.85, 0] }}
              transition={reduced ? { duration: 0 } : { duration: item.duration, delay: item.delay, repeat: Infinity, repeatDelay: item.pause, times: [0, 0.35, 0.65, 1], ease: 'easeInOut' }}>
              {item.text}
            </motion.span>
          ))}
        </div>
        <h1 className="panda-splash__title">한어<span>렌즈</span></h1>
        <p className="panda-splash__english">HANYU LENS</p>
        <p className="panda-splash__caption">책 속의 중국어가, 나의 단어가 되는 순간</p>
        <div className="panda-splash__loading" aria-hidden="true"><i /></div>
      </div>
    </motion.div>
  );
}
