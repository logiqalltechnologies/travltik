import { useState, useEffect, useCallback } from 'react';

interface TestInfo {
  id: string;
  title: string;
  type: string;
  section: string;
  durationMinutes: number;
}

interface QuestionItem {
  id: string;
  testId: string;
  questionText: string;
  passageText?: string | null;
  audioUrl?: string | null;
  options?: string[] | string | null;
  questionType: 'mcq' | 'fill_blank' | 'essay' | string;
}

interface IELTSTestEngineProps {
  test?: TestInfo;
  questions?: QuestionItem[];
  attemptId?: string;
}

function parseOptions(raw: string[] | string | null | undefined): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function IELTSTestEngine(props: IELTSTestEngineProps) {
  const [sessionData, setSessionData] = useState<{ test: TestInfo; questions: QuestionItem[]; attemptId: string } | null>(() => {
    if (props.test && props.questions && props.attemptId) {
      return { test: props.test, questions: props.questions, attemptId: props.attemptId };
    }
    return null;
  });

  const [timeLeft, setTimeLeft] = useState<number>((props.test?.durationMinutes || 20) * 60);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!sessionData && typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('ieltsTest');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.test && parsed?.questions && parsed?.attemptId) {
            setSessionData(parsed);
            setTimeLeft((parsed.test.durationMinutes || 20) * 60);
          }
        }
      } catch {}
    }
  }, [sessionData]);

  const handleSubmit = useCallback(async () => {
    if (!sessionData || isSubmitting || result) return;
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const formattedAnswers = sessionData.questions.map((q) => ({
        questionId: q.id,
        userAnswer: answers[q.id] || '',
      }));

      const res = await fetch('/api/ielts/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId: sessionData.attemptId, answers: formattedAnswers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data?.error || 'Failed to submit test');
      } else {
        setResult(data.score);
      }
    } catch {
      setSubmitError('Network error while submitting test. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  }, [sessionData, isSubmitting, result, answers]);

  useEffect(() => {
    if (!sessionData || timeLeft <= 0 || result) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionData, timeLeft, result]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!sessionData) {
    return (
      <div className="min-h-screen bg-[#fbf9fe] flex items-center justify-center p-6">
        <div className="bg-white rounded-[28px] border-[1.5px] border-[rgba(67,15,122,0.12)] p-8 max-w-md w-full text-center shadow-lg">
          <h2 className="text-xl font-black text-[#1b1233] mb-2">No Active IELTS Test Session</h2>
          <p className="text-sm text-[#64748b] mb-6">Select a mock test from the IELTS Practice Hub to begin.</p>
          <a href="/universities" className="inline-block px-6 py-3 bg-[#430f7a] text-white rounded-xl font-bold text-sm hover:bg-[#370c63] transition">
            Browse IELTS Mock Tests
          </a>
        </div>
      </div>
    );
  }

  const { test, questions } = sessionData;

  if (result) {
    const ai = result.aiScore;
    return (
      <div className="min-h-screen bg-[#fbf9fe] py-12 px-4">
        <div className="p-8 bg-white rounded-[28px] border-[1.5px] border-[rgba(67,15,122,0.12)] max-w-2xl mx-auto text-center shadow-[0_20px_50px_-15px_rgba(67,15,122,0.16)]">
          <span className="inline-block px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 mb-3">
            {test.section} Mock Complete
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#1b1233] mb-2">{test.title}</h2>
          <p className="text-sm text-[#64748b] mb-6">Your answers have been evaluated and saved to your profile.</p>

          {ai ? (
            <div className="bg-[#faf8fd] border border-[rgba(67,15,122,0.12)] rounded-2xl p-6 mb-6 text-left">
              <div className="flex items-center justify-between border-b border-[rgba(67,15,122,0.08)] pb-4 mb-4">
                <span className="text-sm font-extrabold text-[#1b1233] uppercase tracking-wider">Gemini AI Examiner Band Score</span>
                <span className="text-4xl font-black text-[#430f7a]">{ai.overallBand ?? '—'} <span className="text-base font-bold text-[#64748b]">/ 9.0</span></span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                  <div className="text-[11px] font-bold text-slate-500">Task Response</div>
                  <div className="text-lg font-black text-[#1b1233]">{ai.taskAchievement ?? '—'}</div>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                  <div className="text-[11px] font-bold text-slate-500">Coherence</div>
                  <div className="text-lg font-black text-[#1b1233]">{ai.coherence ?? '—'}</div>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                  <div className="text-[11px] font-bold text-slate-500">Lexical</div>
                  <div className="text-lg font-black text-[#1b1233]">{ai.lexicalResource ?? '—'}</div>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 text-center">
                  <div className="text-[11px] font-bold text-slate-500">Grammar</div>
                  <div className="text-lg font-black text-[#1b1233]">{ai.grammar ?? '—'}</div>
                </div>
              </div>
              {ai.feedback && <p className="text-sm text-[#334155] leading-relaxed">{ai.feedback}</p>}
            </div>
          ) : (
            <div className="bg-[#faf8fd] border border-[rgba(67,15,122,0.12)] rounded-2xl p-6 mb-6">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-1">Objective Score</div>
              <div className="text-5xl font-black text-[#430f7a]">
                {result.correctCount} / {result.objectiveTotal || result.total}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <a href="/universities" className="px-6 py-3 bg-[#430f7a] text-white rounded-xl font-bold text-sm hover:bg-[#370c63] transition">
              Back to Universities &amp; Training
            </a>
            <a href="/training/ielts" className="px-6 py-3 bg-white border border-[rgba(67,15,122,0.18)] text-[#1b1233] rounded-xl font-bold text-sm hover:bg-[#faf8fd] transition">
              More IELTS Practice
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen lg:h-screen bg-[#fbf9fe]">
      {/* Header with Timer */}
      <div className="flex flex-wrap justify-between items-center gap-3 px-4 sm:px-6 py-3.5 bg-white border-b border-[rgba(67,15,122,0.1)]">
        <div className="min-w-0">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#430f7a] bg-[#f4eff9] px-2.5 py-0.5 rounded-full">
            IELTS {test.section}
          </span>
          <h1 className="text-base sm:text-xl font-black text-[#1b1233] truncate mt-1">{test.title}</h1>
        </div>
        <div className="text-lg sm:text-xl font-mono font-black text-rose-600 bg-rose-50 border border-rose-200 px-4 py-2 rounded-xl shrink-0">
          ⏱ {formatTime(timeLeft)}
        </div>
      </div>

      {/* Main Split-Screen Area */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        {/* Left Side: Reading Passage, Audio, or Writing Prompt */}
        <div className="w-full lg:w-1/2 p-5 sm:p-6 overflow-y-auto border-b lg:border-b-0 lg:border-r border-[rgba(67,15,122,0.1)] bg-white">
          {test.section === 'reading' && questions[0]?.passageText && (
            <div className="max-w-none">
              <h3 className="font-black text-lg text-[#1b1233] mb-3">Reading Passage</h3>
              <div className="text-sm sm:text-[15px] text-[#334155] leading-relaxed whitespace-pre-line">
                {questions[0].passageText}
              </div>
            </div>
          )}

          {test.section === 'listening' && (
            <div className="space-y-4">
              {questions[0]?.audioUrl && (
                <div className="p-6 bg-[#f4eff9] border border-[rgba(67,15,122,0.14)] rounded-2xl text-center">
                  <p className="mb-3 font-extrabold text-[#1b1233] text-sm">Listen to the audio carefully</p>
                  <audio controls src={questions[0].audioUrl} className="w-full" />
                </div>
              )}
              {questions[0]?.passageText && (
                <div className="p-5 bg-[#faf8fd] border border-slate-200 rounded-2xl text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                  {questions[0].passageText}
                </div>
              )}
            </div>
          )}

          {test.section === 'writing' && (
            <div className="space-y-4">
              <h3 className="font-black text-lg text-[#1b1233]">Writing Task Prompt</h3>
              <p className="text-sm sm:text-[15px] text-[#1e293b] font-medium leading-relaxed bg-[#faf8fd] p-5 rounded-2xl border border-[rgba(67,15,122,0.12)]">
                {questions[0]?.questionText}
              </p>
              {questions[0]?.passageText && (
                <div className="text-xs sm:text-sm text-[#64748b] leading-relaxed whitespace-pre-line p-4 bg-white rounded-xl border border-slate-200">
                  {questions[0].passageText}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Questions */}
        <div className="w-full lg:w-1/2 p-5 sm:p-6 overflow-y-auto">
          {questions.map((q, idx) => {
            const opts = parseOptions(q.options);
            const wordCount = (answers[q.id] || '').trim() ? (answers[q.id] || '').trim().split(/\s+/).length : 0;
            return (
              <div key={q.id} className="mb-6 p-5 bg-white rounded-2xl border-[1.5px] border-[rgba(67,15,122,0.10)] shadow-xs">
                <p className="font-bold text-[#1b1233] mb-3 text-sm sm:text-[15px]">
                  <span className="text-[#430f7a] font-black mr-2">Q{idx + 1}.</span>
                  {q.questionText}
                </p>

                {q.questionType === 'mcq' && opts.length > 0 && (
                  <div className="space-y-2">
                    {opts.map((opt, i) => (
                      <label key={i} className="flex items-center p-3 border border-slate-200 rounded-xl hover:bg-[#faf8fd] cursor-pointer text-sm font-medium text-[#334155]">
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={answers[q.id] === opt}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          className="mr-3 accent-[#430f7a]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}

                {q.questionType === 'fill_blank' && (
                  <input
                    type="text"
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Type your exact answer..."
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#430f7a] outline-none text-sm font-medium"
                  />
                )}

                {q.questionType === 'essay' && (
                  <div>
                    <textarea
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="w-full h-56 p-3.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#430f7a] outline-none text-sm leading-relaxed"
                      placeholder="Write your essay here (aim for 250+ words)..."
                    />
                    <div className="text-right text-xs font-bold text-[#64748b] mt-1.5">
                      Word count: <span className="text-[#430f7a]">{wordCount}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {submitError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {submitError}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full py-4 bg-[#430f7a] text-white rounded-2xl font-extrabold text-base hover:bg-[#370c63] disabled:opacity-50 transition cursor-pointer shadow-md"
          >
            {isSubmitting ? 'Evaluating with AI...' : 'Submit Test'}
          </button>
        </div>
      </div>
    </div>
  );
}
