"use client";

import { useCallback, useState, useRef } from "react";
// Type-only import doesn't add to bundle - PDFDocumentProxy is only used for type checking
type PDFDocumentProxy = import("pdfjs-dist").PDFDocumentProxy;

interface ResumeUploaderProps {
  onImagesReady: (images: string[]) => void;
  onError: (error: string) => void;
  isProcessing: boolean;
}

export default function ResumeUploader({
  onImagesReady,
  onError,
  isProcessing,
}: ResumeUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [convertProgress, setConvertProgress] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      // Validate file type
      if (file.type !== "application/pdf") {
        onError("Please upload a PDF file. Other formats are not supported.");
        return;
      }

      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        onError("File is too large. Please upload a PDF under 10MB.");
        return;
      }

      setFileName(file.name);
      setConvertProgress("Reading PDF...");

      try {
        // Dynamically import pdfjs-dist to avoid SSR issues
        const pdfjsLib = await import("pdfjs-dist");
        
        // Configure PDF.js worker
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        }

        // Read file as ArrayBuffer
        const arrayBuffer = await file.arrayBuffer();

        // Load PDF document
        setConvertProgress("Loading document...");
        const pdf: PDFDocumentProxy = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const numPages = Math.min(pdf.numPages, 3); // Limit to 3 pages

        const images: string[] = [];

        // Render each page to canvas and convert to image
        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          setConvertProgress(`Converting page ${pageNum} of ${numPages}...`);

          const page = await pdf.getPage(pageNum);

          // Scale for good quality but reasonable size (1.5x for clarity)
          const scale = 1.5;
          const viewport = page.getViewport({ scale });

          // Create canvas
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Failed to create canvas context");
          }

          canvas.height = viewport.height;
          canvas.width = viewport.width;

          // Render page to canvas
          // @ts-expect-error - pdfjs-dist types are stricter than needed
          await page.render({
            canvasContext: context,
            viewport: viewport,
          }).promise;

          // Convert to JPEG data URL (smaller than PNG)
          const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
          images.push(dataUrl);
        }

        setConvertProgress(null);
        onImagesReady(images);
      } catch (err) {
        console.error("PDF processing error:", err);
        setConvertProgress(null);
        const errorMessage = err instanceof Error ? err.message : "Unknown error";
        onError(
          `Failed to process PDF: ${errorMessage}. Please ensure it's a valid PDF file and try again.`
        );
      }
    },
    [onImagesReady, onError]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        processFile(files[0]);
      }
    },
    [processFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        processFile(files[0]);
      }
    },
    [processFile]
  );

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const isConverting = convertProgress !== null;
  const isDisabled = isProcessing || isConverting;

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleFileInput}
        className="hidden"
        disabled={isDisabled}
      />

      <div
        onClick={!isDisabled ? handleClick : undefined}
        onDrop={!isDisabled ? handleDrop : undefined}
        onDragOver={!isDisabled ? handleDragOver : undefined}
        onDragLeave={!isDisabled ? handleDragLeave : undefined}
        className={`
          relative overflow-hidden rounded-xl border-2 border-dashed p-8 sm:p-12 text-center transition-all duration-200
          ${
            isDisabled
              ? "border-white/10 bg-white/[.02] cursor-not-allowed opacity-60"
              : isDragging
                ? "border-cyan-400 bg-cyan-400/10 scale-[1.02]"
                : "border-white/20 bg-white/[.03] hover:border-cyan-400/50 hover:bg-white/[.05] cursor-pointer"
          }
        `}
      >
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-4 left-4 text-6xl">📄</div>
          <div className="absolute bottom-4 right-4 text-6xl">🚀</div>
        </div>

        <div className="relative z-10">
          {isConverting ? (
            <>
              <div className="mb-4 text-4xl animate-pulse">⏳</div>
              <p className="text-lg font-medium text-white/90">{convertProgress}</p>
              <p className="mt-2 text-sm text-white/60">
                Converting PDF to images for AI analysis...
              </p>
            </>
          ) : isProcessing ? (
            <>
              <div className="mb-4 text-4xl animate-bounce">🔍</div>
              <p className="text-lg font-medium text-white/90">Analyzing your resume...</p>
              <p className="mt-2 text-sm text-white/60">
                AI is reviewing your resume for ATS compatibility and space industry fit
              </p>
            </>
          ) : (
            <>
              <div className="mb-4 text-5xl">
                {isDragging ? "📥" : "📄"}
              </div>
              <p className="text-lg font-medium text-white/90">
                {isDragging ? "Drop your resume here" : "Drop your resume here"}
              </p>
              <p className="mt-2 text-sm text-white/60">
                or <span className="text-cyan-400 underline">click to browse</span>
              </p>
              <p className="mt-4 text-xs text-white/40">
                PDF files only • Max 10MB • Up to 3 pages analyzed
              </p>
              {fileName && (
                <p className="mt-4 text-sm text-emerald-400">
                  ✓ Selected: {fileName}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
