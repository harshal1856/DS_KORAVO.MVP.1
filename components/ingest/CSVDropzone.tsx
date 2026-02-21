'use client';

import { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileSpreadsheet, Check, AlertCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface CSVDropzoneProps {
  onUpload: (files: FileList, tableType: string) => Promise<void>;
}

export function CSVDropzone({ onUpload }: CSVDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setError(null);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      (f) => f.type === 'text/csv' || f.name.endsWith('.csv')
    );

    if (droppedFiles.length === 0) {
      setError('Please drop CSV files only');
      return;
    }

    setFiles((prev) => [...prev, ...droppedFiles]);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    setSuccess(false);

    try {
      const dataTransfer = new DataTransfer();
      files.forEach((f) => dataTransfer.items.add(f));
      await onUpload(dataTransfer.files, 'auto');
      setSuccess(true);
      setFiles([]);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative border-2 border-dashed rounded-lg p-8 text-center transition-all',
          isDragging
            ? 'border-verd bg-verd/5'
            : 'border-ink-600 hover:border-ink-500',
          error && 'border-signal-red bg-signal-red/5'
        )}
      >
        <input
          type="file"
          accept=".csv"
          multiple
          onChange={handleFileSelect}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <motion.div
          animate={{ scale: isDragging ? 1.1 : 1 }}
          className="flex flex-col items-center gap-3"
        >
          <div
            className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center',
              isDragging ? 'bg-verd/20' : 'bg-ink-800'
            )}
          >
            <Upload
              size={24}
              className={isDragging ? 'text-verd' : 'text-cream-muted'}
            />
          </div>
          <div>
            <p className="text-cream font-medium">
              Drop CSV files here or click to browse
            </p>
            <p className="text-cream-muted text-sm mt-1">
              Drop all your CSVs at once — type is auto-detected from filename
            </p>
          </div>
        </motion.div>
      </div>

      {/* File List */}
      <AnimatePresence mode="popLayout">
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {files.map((file, i) => (
              <motion.div
                key={`${file.name}-${i}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center justify-between p-3 bg-ink-800 rounded-md"
              >
                <div className="flex items-center gap-3">
                  <FileSpreadsheet size={18} className="text-verd" />
                  <div>
                    <p className="text-cream text-sm">{file.name}</p>
                    <p className="text-cream-muted text-xs">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(i)}
                  className="p-1 hover:bg-white/5 rounded"
                >
                  <X size={16} className="text-cream-muted" />
                </button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error / Success Messages */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 p-3 bg-signal-red/10 border border-signal-red/20 rounded-md"
          >
            <AlertCircle size={16} className="text-signal-red" />
            <span className="text-signal-red text-sm">{error}</span>
          </motion.div>
        )}
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 p-3 bg-verd/10 border border-verd/20 rounded-md"
          >
            <Check size={16} className="text-verd" />
            <span className="text-verd text-sm">Files uploaded successfully!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Button */}
      {files.length > 0 && (
        <Button
          onClick={handleUpload}
          loading={uploading}
          className="w-full"
        >
          Add {files.length} file{files.length > 1 ? 's' : ''} to queue
        </Button>
      )}
    </div>
  );
}
