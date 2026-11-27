import React, { useState } from 'react';
import { ExternalLink, CheckCircle2, Shield, Clock, BookOpen, ChevronRight, X, Sparkles, Layers } from 'lucide-react';
import { EXAM_PRESETS } from '../../data/examPresets';
import { ExamPreset, ExamStageConfig } from '../../types/exam';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ExamPatternViewProps {
  onSelectStageForTest: (exam: ExamPreset, stage: ExamStageConfig) => void;
}

export const ExamPatternView: React.FC<ExamPatternViewProps> = ({ onSelectStageForTest }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedExam, setSelectedExam] = useState<ExamPreset | null>(null);

  const categories = ['ALL', 'RAILWAY', 'BANKING', 'SSC', 'STATE_PSC'];

  const filteredExams =
    selectedCategory === 'ALL'
      ? EXAM_PRESETS
      : EXAM_PRESETS.filter((e) => e.category === selectedCategory);

  const getCategoryCount = (cat: string) => {
    if (cat === 'ALL') return EXAM_PRESETS.length;
    return EXAM_PRESETS.filter((e) => e.category === cat).length;
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-200/80 dark:border-navy-800 pb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2.5 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight">
              Exam Patterns &amp; Syllabi
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-navy-500 dark:text-navy-400">
            Officially verified marking schemes, negative penalties, and syllabus configurations for Indian competitive exams.
          </p>
        </div>

        <Badge variant="mint" size="md">
          <Shield className="w-4 h-4 mr-1.5" />
          Verified Official Notifications
        </Badge>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const count = getCategoryCount(cat);
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                isSelected
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                  : 'bg-white dark:bg-navy-900 text-navy-700 dark:text-navy-300 border border-navy-200/80 dark:border-navy-800 hover:bg-navy-50 dark:hover:bg-navy-850'
              }`}
            >
              <span>{cat.replace('_', ' ')}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Exam Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredExams.map((exam) => (
          <Card
            key={exam.id}
            hoverable
            className="p-6 flex flex-col justify-between space-y-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <Badge variant="brand" size="xs">
                  {exam.category.replace('_', ' ')}
                </Badge>
                <a
                  href={exam.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-navy-400 hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-1 transition"
                  title="Official Commission Portal"
                >
                  <span>Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <h2 className="text-lg font-extrabold text-navy-900 dark:text-white leading-tight">
                {exam.name}
              </h2>
              <p className="text-xs text-navy-500 dark:text-navy-400 mt-1 leading-relaxed">
                {exam.description}
              </p>

              {/* Stages Summary */}
              <div className="mt-4 pt-3 border-t border-navy-100 dark:border-navy-800/80 space-y-2">
                <span className="text-[11px] font-bold text-navy-400 uppercase tracking-wider">
                  Official Stages ({exam.stages.length})
                </span>
                <div className="space-y-1.5">
                  {exam.stages.map((stage) => (
                    <div
                      key={stage.id}
                      className="flex items-center justify-between text-xs p-2 rounded-xl bg-navy-50/60 dark:bg-navy-850/60 border border-navy-200/50 dark:border-navy-800/50 font-medium"
                    >
                      <span className="font-bold text-navy-900 dark:text-white">{stage.stageName}</span>
                      <span className="text-navy-500 text-[11px]">
                        {stage.totalQuestions} Qs &bull; {stage.durationMinutes}m &bull; +{stage.marksPerCorrect} / -{stage.negativeMarkPerWrong.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedExam(exam)}
              rightIcon={<ChevronRight className="w-4 h-4" />}
              className="w-full"
            >
              Inspect Complete Syllabus
            </Button>
          </Card>
        ))}
      </div>

      {/* Syllabus Inspection Modal */}
      {selectedExam && (
        <Modal
          isOpen={!!selectedExam}
          onClose={() => setSelectedExam(null)}
          maxWidth="2xl"
          title={`${selectedExam.name} Official Syllabus & Rules`}
          description={selectedExam.description}
        >
          <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
            {selectedExam.stages.map((stage) => (
              <div key={stage.id} className="space-y-4">
                <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200/80 dark:border-brand-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <h4 className="font-extrabold text-brand-900 dark:text-brand-200 text-sm">
                      {stage.stageName}
                    </h4>
                    <p className="text-navy-500 dark:text-navy-400 mt-0.5">{stage.sourceTitle}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="mint" size="xs">
                      Verified: {stage.verificationDate}
                    </Badge>
                    <span className="text-navy-400 text-[10px] block mt-1">{stage.notificationVersion}</span>
                  </div>
                </div>

                {/* Subjects */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                    Subject Allocation &amp; Topics
                  </h5>
                  {stage.subjects.map((sub) => (
                    <Card key={sub.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-bold text-navy-900 dark:text-white">
                        <span>{sub.name}</span>
                        <span className="text-brand-600 dark:text-brand-400 font-semibold">
                          {sub.questionCount} Questions ({sub.questionCount * sub.marksPerQuestion} Marks)
                          {sub.durationMinutes ? ` &bull; ${sub.durationMinutes}m limit` : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {sub.topics.map((topic, tIdx) => (
                          <span
                            key={tIdx}
                            className="bg-navy-50 dark:bg-navy-800 text-navy-700 dark:text-navy-300 text-[11px] px-2.5 py-1 rounded-lg border border-navy-200 dark:border-navy-700 font-medium"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const exam = selectedExam;
                      setSelectedExam(null);
                      onSelectStageForTest(exam, stage);
                    }}
                    leftIcon={<Sparkles className="w-4 h-4" />}
                  >
                    Start Mock Test for {stage.stageName}
                  </Button>
                </div>
              </div>
            ))}

            <div className="pt-4 flex justify-end border-t border-navy-100 dark:border-navy-800">
              <Button variant="outline" size="sm" onClick={() => setSelectedExam(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
