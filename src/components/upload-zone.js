'use client';

import { useCallback, useState, useRef } from 'react';
import { Upload, FileText, ClipboardPaste, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function UploadZone({ onUpload }) {
  const [mode, setMode] = useState('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [pasteContent, setPasteContent] = useState('');
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const processFile = useCallback(
    (file) => {
      if (!file.name.endsWith('.tex')) {
        setError('Only .tex files are accepted');
        return;
      }
      setError(null);
      const reader = new FileReader();
      reader.onload = (e) => onUpload(e.target.result, file.name);
      reader.onerror = () => setError('Failed to read file');
      reader.readAsText(file);
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handlePasteSubmit = useCallback(() => {
    const trimmed = pasteContent.trim();
    if (!trimmed) {
      setError('Please paste your LaTeX code first');
      return;
    }
    setError(null);
    onUpload(trimmed, 'pasted_resume.tex');
  }, [pasteContent, onUpload]);

  const tabs = [
    { key: 'upload', label: 'Upload File', icon: Upload },
    { key: 'paste', label: 'Paste Code', icon: ClipboardPaste },
  ];

  return (
    <div className="space-y-4">
      {/* Tab Switcher */}
      <div className="flex justify-center">
        <div className="inline-flex bg-slate-100 rounded-lg p-1 gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => { setMode(tab.key); setError(null); }}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all',
                mode === tab.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'upload' ? (
        /* Drag & Drop Zone */
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          className={cn(
            'relative border-2 border-dashed rounded-2xl p-16 text-center cursor-pointer transition-all duration-200',
            isDragging
              ? 'border-blue-400 bg-blue-50/60 scale-[1.01]'
              : 'border-slate-300 bg-white hover:border-blue-300 hover:bg-blue-50/20',
            'shadow-sm'
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".tex"
            onChange={(e) => {
              if (e.target.files?.[0]) processFile(e.target.files[0]);
            }}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-4">
            <div
              className={cn(
                'p-4 rounded-full transition-colors',
                isDragging ? 'bg-blue-100' : 'bg-slate-100'
              )}
            >
              {isDragging ? (
                <FileText className="w-8 h-8 text-blue-500" />
              ) : (
                <Upload className="w-8 h-8 text-slate-400" />
              )}
            </div>

            <div>
              <p className="font-semibold text-slate-700 text-lg">
                {isDragging ? 'Drop your file here' : 'Drag & drop your .tex file'}
              </p>
              <p className="text-sm text-slate-400 mt-1">or click to browse</p>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 font-medium">.tex files only</span>
            </div>
          </div>
        </div>
      ) : (
        /* Paste Code Zone */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <textarea
            value={pasteContent}
            onChange={(e) => setPasteContent(e.target.value)}
            placeholder={'Paste your LaTeX resume code here...\n\n\\documentclass[letterpaper,11pt]{article}\n...'}
            rows={16}
            className="w-full border border-slate-200 rounded-lg p-4 text-sm text-slate-700 font-mono placeholder:text-slate-400 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
          />
          <button
            onClick={handlePasteSubmit}
            disabled={!pasteContent.trim()}
            className={cn(
              'w-full py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all',
              !pasteContent.trim()
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow active:scale-[0.98]'
            )}
          >
            <Check className="w-4 h-4" />
            Use This LaTeX Code
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-500 font-medium text-center">{error}</p>}
    </div>
  );
}
