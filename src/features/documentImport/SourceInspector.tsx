import React, { useState, useRef } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Eye, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { DocumentPage, QuestionDraftItem } from './types';

interface SourceInspectorProps {
  pages: DocumentPage[];
  questions: QuestionDraftItem[];
  selectedQuestionId: string | null;
  onSelectQuestion: (questionId: string) => void;
}

export const SourceInspector: React.FC<SourceInspectorProps> = ({
  pages,
  questions,
  selectedQuestionId,
  onSelectQuestion,
}) => {
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentPage = pages.find((p) => p.pageNumber === currentPageNum) || pages[0];
  const pageQuestions = questions.filter((q) => q.sourcePage === currentPageNum);

  const selectedQuestion = questions.find((q) => q.id === selectedQuestionId);

  // Switch to question's page when selection changes externally
  React.useEffect(() => {
    if (selectedQuestion && selectedQuestion.sourcePage !== currentPageNum) {
      setCurrentPageNum(selectedQuestion.sourcePage);
    }
  }, [selectedQuestionId]);

  const pWidth = currentPage?.width || 800;
  const pHeight = currentPage?.height || 1130;

  return (
    <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] flex flex-col h-[650px] overflow-hidden shadow-xs">
      {/* Top Toolbar */}
      <div className="p-3 border-b border-[#e8ecf4] dark:border-[#2e3c52] flex flex-wrap items-center justify-between gap-2 bg-[#f8fafc] dark:bg-[#111827]">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#5147da] dark:text-[#938afa]" />
          <span className="font-extrabold text-xs text-[#16203b] dark:text-[#eff2ff]">
            Visual Source Inspector
          </span>
          <span className="text-[10px] text-[#8490a9] dark:text-[#99a9c2]">
            ({pageQuestions.length} questions on this page)
          </span>
        </div>

        {/* Page Switcher Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-xs">
          {pages.map((p) => (
            <button
              key={p.pageNumber}
              type="button"
              onClick={() => setCurrentPageNum(p.pageNumber)}
              className={`px-2 py-1 rounded-[6px] text-[11px] font-bold transition ${
                currentPageNum === p.pageNumber
                  ? 'bg-[#5147da] text-white shadow-xs'
                  : 'bg-white dark:bg-[#26344a] text-[#8490a9] hover:text-[#16203b] dark:hover:text-[#eff2ff]'
              }`}
            >
              P{p.pageNumber}
            </button>
          ))}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(0.6, z - 0.15))}
            className="p-1 rounded bg-white dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-[#8490a9] hover:text-[#16203b]"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-bold text-[#8490a9] px-1">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(2.0, z + 0.15))}
            className="p-1 rounded bg-white dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-[#8490a9] hover:text-[#16203b]"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(1.0)}
            className="p-1 rounded bg-white dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-[#8490a9] hover:text-[#16203b]"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas / Image Viewport */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-4 bg-slate-100 dark:bg-slate-900/60 flex justify-center items-start relative select-none"
      >
        {currentPage?.imageUrl ? (
          <div
            className="relative bg-white shadow-md rounded border border-slate-200 transition-transform origin-top"
            style={{
              width: `${pWidth * zoomLevel}px`,
              height: `${pHeight * zoomLevel}px`,
            }}
          >
            {/* Rendered page image */}
            <img
              src={currentPage.imageUrl}
              alt={`Page ${currentPageNum}`}
              className="w-full h-full object-contain pointer-events-none"
            />

            {/* Bounding Box Overlays */}
            {pageQuestions.map((q) => {
              const bbox = q.evidence?.bbox || [20, 20, 300, 150];
              const [x1, y1, x2, y2] = bbox;
              const isSelected = q.id === selectedQuestionId;
              const hasIssues = q.issueFlags.length > 0;

              return (
                <div
                  key={q.id}
                  onClick={() => onSelectQuestion(q.id)}
                  style={{
                    left: `${(x1 / pWidth) * 100}%`,
                    top: `${(y1 / pHeight) * 100}%`,
                    width: `${((x2 - x1) / pWidth) * 100}%`,
                    height: `${((y2 - y1) / pHeight) * 100}%`,
                  }}
                  className={`absolute rounded cursor-pointer transition-all ${
                    isSelected
                      ? 'border-2 border-[#5147da] bg-[#5147da]/15 ring-2 ring-[#5147da]/40 z-20'
                      : hasIssues
                      ? 'border border-amber-500/80 bg-amber-500/10 hover:bg-amber-500/20 z-10'
                      : 'border border-emerald-500/80 bg-emerald-500/10 hover:bg-emerald-500/20'
                  }`}
                >
                  <span
                    className={`absolute -top-3 left-1 px-1.5 py-0.2 rounded text-[9px] font-black uppercase shadow-xs ${
                      isSelected
                        ? 'bg-[#5147da] text-white'
                        : hasIssues
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    Q{q.sourceQuestionNumber}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-[#8490a9] max-w-sm m-auto">
            <FileText className="w-8 h-8 text-[#8490a9] mx-auto mb-2 opacity-50" />
            <p className="font-bold text-[#16203b] dark:text-[#eff2ff]">
              Text Extracted (Canvas image disabled)
            </p>
            <div className="mt-3 text-left p-3 rounded bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] font-mono text-[11px] whitespace-pre-wrap max-h-80 overflow-y-auto">
              {currentPage?.text || 'No text content available on this page.'}
            </div>
          </div>
        )}
      </div>

      {/* Selected Question Details Footer */}
      {selectedQuestion && (
        <div className="p-3 border-t border-[#e8ecf4] dark:border-[#2e3c52] bg-white dark:bg-[#1b2536] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-[#5147da] dark:text-[#938afa]">
              Q.{selectedQuestion.sourceQuestionNumber}
            </span>
            <span className="text-[#8490a9] dark:text-[#99a9c2] truncate max-w-md">
              {selectedQuestion.normalizedText.slice(0, 70)}...
            </span>
          </div>

          <div className="flex items-center gap-3">
            {selectedQuestion.correctAnswer !== null ? (
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Ans: Option {String.fromCharCode(65 + selectedQuestion.correctAnswer)}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Missing Answer</span>
              </span>
            )}
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#f2f4fa] dark:bg-[#26344a] text-[#8490a9]">
              Confidence: {Math.round(selectedQuestion.confidenceBreakdown.overallConfidence * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
