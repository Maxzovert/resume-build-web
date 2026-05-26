'use client';

import { useState, useCallback } from 'react';
import {
  FileText,
  Loader2,
  Sparkles,
  RotateCcw,
  AlertCircle,
  FileDown,
  X,
} from 'lucide-react';
import UploadZone from '@/components/upload-zone';
import DiffViewer from '@/components/diff-viewer';
import { extractEditableContent, reinsertContent } from '@/lib/latex-parser';
import { optimizeWithGemini } from '@/lib/gemini';
import { cn } from '@/lib/utils';

export default function Home() {
  const [latexContent, setLatexContent] = useState(null);
  const [fileName, setFileName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [extractedItems, setExtractedItems] = useState([]);
  const [optimizedMap, setOptimizedMap] = useState(null);
  const [optimizedLatex, setOptimizedLatex] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState(null);

  const handleFileUpload = useCallback((content, name) => {
    setLatexContent(content);
    setFileName(name);
    const items = extractEditableContent(content);
    setExtractedItems(items);
    setOptimizedMap(null);
    setOptimizedLatex(null);
    setError(null);
  }, []);

  const handleReset = useCallback(() => {
    setLatexContent(null);
    setFileName('');
    setJobDescription('');
    setExtractedItems([]);
    setOptimizedMap(null);
    setOptimizedLatex(null);
    setError(null);
  }, []);

  const handleOptimize = useCallback(async () => {
    if (!latexContent || !jobDescription.trim()) return;

    setIsOptimizing(true);
    setError(null);

    try {
      const items = extractEditableContent(latexContent);
      setExtractedItems(items);

      const result = await optimizeWithGemini(items, jobDescription);
      setOptimizedMap(result);

      const newLatex = reinsertContent(latexContent, items, result);
      setOptimizedLatex(newLatex);
    } catch (err) {
      setError(err.message || 'Optimization failed. Please try again.');
    } finally {
      setIsOptimizing(false);
    }
  }, [latexContent, jobDescription]);

  const handleDownloadPdf = useCallback(async () => {
    if (!optimizedLatex) return;

    setIsCompiling(true);
    setError(null);

    try {
      const serverUrl =
        process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3001';
      const res = await fetch(`${serverUrl}/compile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latex: optimizedLatex }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'PDF compilation failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (fileName || 'resume.tex').replace('.tex', '_optimized.pdf');
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'PDF compilation failed');
    } finally {
      setIsCompiling(false);
    }
  }, [optimizedLatex, fileName]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-linear-to-r from-slate-900 via-slate-800 to-slate-900 text-white border-b border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg backdrop-blur-sm">
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                LaTeX Resume Optimizer
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                AI-powered ATS optimization &mdash; your template, perfected
              </p>
            </div>
          </div>
          {latexContent && (
            <button
              onClick={handleReset}
              className="text-sm text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Start Over</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Error Banner */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 animate-in fade-in">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <p className="flex-1 text-sm text-red-800">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!latexContent ? (
          /* Upload State */
          <div className="max-w-2xl mx-auto mt-8 sm:mt-16">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
                Add Your Resume Template
              </h2>
              <p className="text-slate-500 max-w-md mx-auto">
                Upload a .tex file or paste your LaTeX code, then optimize it
                for any job description while keeping your exact template design.
              </p>
            </div>
            <UploadZone onUpload={handleFileUpload} />
          </div>
        ) : (
          /* Editor State */
          <div className="space-y-6">
            {/* File Info Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 rounded-lg">
                  <FileText className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 text-sm">
                    {fileName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {extractedItems.length} editable item
                    {extractedItems.length !== 1 ? 's' : ''} detected
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setLatexContent(null);
                  setFileName('');
                  setOptimizedMap(null);
                  setOptimizedLatex(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2 transition-colors"
              >
                Change file
              </button>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Panel — Input */}
              <div className="space-y-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm lg:sticky lg:top-6">
                  <h3 className="font-semibold text-slate-900 mb-3">
                    Job Description
                  </h3>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the target job description here..."
                    rows={12}
                    className="w-full border border-slate-200 rounded-lg p-3 text-sm text-slate-700 placeholder:text-slate-400 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  />
                  <button
                    onClick={handleOptimize}
                    disabled={isOptimizing || !jobDescription.trim()}
                    className={cn(
                      'w-full mt-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all',
                      isOptimizing || !jobDescription.trim()
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow active:scale-[0.98]'
                    )}
                  >
                    {isOptimizing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Optimizing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Optimize Resume
                      </>
                    )}
                  </button>
                </div>

                {/* Download Card */}
                {optimizedLatex && (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                    <h3 className="font-semibold text-slate-900">Download</h3>
                    <button
                      onClick={handleDownloadPdf}
                      disabled={isCompiling}
                      className={cn(
                        'w-full py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition active:scale-[0.98]',
                        isCompiling
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                      )}
                    >
                      {isCompiling ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Compiling PDF...
                        </>
                      ) : (
                        <>
                          <FileDown className="w-4 h-4" />
                          Download PDF
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Right Panel — Results */}
              <div className="lg:col-span-2">
                {optimizedMap ? (
                  <DiffViewer
                    items={extractedItems}
                    optimizedMap={optimizedMap}
                  />
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 p-12 sm:p-16 text-center shadow-sm">
                    <div className="inline-flex p-4 bg-slate-50 rounded-full mb-4">
                      <Sparkles className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500 text-sm max-w-xs mx-auto">
                      Paste a job description and click{' '}
                      <span className="font-semibold text-slate-700">
                        Optimize
                      </span>{' '}
                      to see AI-powered suggestions
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <p className="text-xs text-slate-400 text-center">
            Your LaTeX template is stored in browser memory only &mdash; nothing
            is sent to any server except the Gemini API for optimization.
          </p>
        </div>
      </footer>
    </div>
  );
}
