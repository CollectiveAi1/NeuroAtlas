import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { QUIZ_QUESTIONS, QUIZ_XP_PER_CORRECT } from '../data/quiz.js';

/** Deterministic-per-run shuffle so a reload gives a different order. */
function shuffle(items, seed) {
  const array = [...items];
  let state = seed || 1;
  for (let i = array.length - 1; i > 0; i -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const j = state % (i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export default function QuizView({ onCorrect, onComplete }) {
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const questions = useMemo(() => shuffle(QUIZ_QUESTIONS, seed), [seed]);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [history, setHistory] = useState([]);

  const question = questions[index];

  const handleAnswer = (choice) => {
    if (answered !== null) return;
    setAnswered(choice);
    const correct = choice === question.answer;
    if (correct) {
      setScore((s) => s + 1);
      onCorrect?.();
    }
    setHistory((h) => [...h, { id: question.id, correct }]);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      onComplete?.();
      return;
    }
    setIndex((i) => i + 1);
    setAnswered(null);
  };

  const restart = () => {
    setSeed(Date.now() % 100000);
    setIndex(0);
    setAnswered(null);
    setScore(0);
    setHistory([]);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="flex flex-1 items-center justify-center p-5 md:p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-center md:p-8"
        >
          <Trophy className="mx-auto text-amber-400" size={36} aria-hidden="true" />
          <h3 className="mt-4 text-2xl font-black tracking-tight">Run complete</h3>
          <p className="mt-2 text-sm text-white/60">
            {score} of {questions.length} correct · {pct}% · +{score * QUIZ_XP_PER_CORRECT} XP earned
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-1.5">
            {history.map((entry, i) => (
              <span
                key={`${entry.id}-${i}`}
                title={entry.correct ? 'Correct' : 'Missed'}
                className={`flex size-7 items-center justify-center rounded-lg ${
                  entry.correct ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {entry.correct ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={restart}
            className="focus-ring mt-7 inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-6 py-3 text-xs font-black uppercase tracking-widest text-slate-950 transition-colors hover:bg-cyan-400"
          >
            <RotateCcw size={14} aria-hidden="true" /> New run
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center p-5 md:p-8">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-6 md:p-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-400">
            Question {index + 1} of {questions.length}
          </span>
          <span className="flex items-center gap-3">
            <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-white/50">
              {question.difficulty}
            </span>
            <span className="text-xs font-bold text-emerald-400">Score {score}</span>
          </span>
        </div>

        <div className="mb-5 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-cyan-400"
            initial={false}
            animate={{ width: `${(index / questions.length) * 100}%` }}
          />
        </div>

        <h3 className="mb-6 text-lg font-bold leading-snug md:text-xl">{question.q}</h3>

        <div className="space-y-3" role="group" aria-label="Answer options">
          {question.options.map((option, optionIndex) => {
            const isCorrect = optionIndex === question.answer;
            const isSelected = answered === optionIndex;
            let style = 'border-white/10 bg-white/5 hover:bg-white/10';
            if (answered !== null) {
              if (isCorrect) style = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
              else if (isSelected) style = 'border-rose-400 bg-rose-500/20 text-rose-200';
              else style = 'border-white/5 bg-white/[0.02] text-white/40';
            }
            return (
              <button
                key={option}
                type="button"
                onClick={() => handleAnswer(optionIndex)}
                disabled={answered !== null}
                className={`focus-ring w-full rounded-2xl border p-4 text-left text-sm font-semibold transition-all ${style}`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {answered !== null && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed text-white/70">
              {question.explain}
            </p>
            <button
              type="button"
              onClick={next}
              className="focus-ring mt-4 w-full rounded-2xl bg-cyan-500 py-3.5 text-xs font-black uppercase tracking-widest text-slate-950 transition-colors hover:bg-cyan-400"
            >
              {index + 1 >= questions.length ? 'Finish run' : 'Next question'}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
