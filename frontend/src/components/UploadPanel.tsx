import { useState, useRef } from "react";
import { Upload, FileText, Image, Smartphone, MessageCircle, X, CheckCircle } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api } from "@/lib/api";

interface UploadedFile {
  id: string;
  name: string;
  size: string;
  type: string;
  status: "uploading" | "complete" | "error" | "parsing" | "parsed";
  reportId?: number;
  isPdf?: boolean;
}

interface UploadPanelProps {
  onParseComplete?: () => void;
  onSwitchToVitals?: () => void;
}

export function UploadPanel({ onParseComplete, onSwitchToVitals }: UploadPanelProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFiles = async (files: FileList) => {
    const fileArray = Array.from(files);
    
    for (const file of fileArray) {
      const fileId = `${Date.now()}-${Math.random()}`;
      const isPdf = file.type === 'application/pdf';
      const newFile: UploadedFile = {
        id: fileId,
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        type: file.type.split("/")[1]?.toUpperCase() || "FILE",
        status: "uploading" as const,
        isPdf,
      };

      setUploadedFiles(prev => [...prev, newFile]);

      try {
        const response = await api.uploadReport(file, {
          report_type: file.type.includes('pdf') ? 'blood_test' : undefined,
        });

        if (response.error) {
          setUploadedFiles(prev =>
            prev.map(f =>
              f.id === fileId ? { ...f, status: "error" as const } : f
            )
          );
          
          // Show detailed error message
          const error = response.error;
          const errorMsg = typeof error === 'string' 
            ? error 
            : (error && typeof error === 'object' && 'message' in error) ? (error as Record<string, unknown>).message : 'Upload failed';
          toast.error(`Failed to upload ${file.name}: ${errorMsg}`);
          console.error('Upload error details:', response);
        } else {
          const report = response.data?.report;
          setUploadedFiles(prev =>
            prev.map(f =>
              f.id === fileId 
                ? { ...f, status: "complete" as const, reportId: report?.id } 
                : f
            )
          );
          
          toast.success(`${file.name} uploaded successfully!`);
        }
      } catch (error) {
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === fileId ? { ...f, status: "error" as const } : f
          )
        );
        toast.error(`Failed to upload ${file.name}`);
        console.error('Upload error:', error);
      }
    }
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleParse = async (file: UploadedFile) => {
    if (!file.reportId || !file.isPdf) {
      toast.error('Only PDF files can be parsed');
      return;
    }

    setUploadedFiles(prev =>
      prev.map(f =>
        f.id === file.id ? { ...f, status: "parsing" as const } : f
      )
    );

    try {
      const response = await api.parseReport(file.reportId);
      
      if (response.error) {
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === file.id ? { ...f, status: "complete" as const } : f
          )
        );
        toast.error(`Failed to parse ${file.name}: ${response.error}`);
      } else {
        const vitalsCount = response.data?.vitalsCount || 0;
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === file.id ? { ...f, status: "parsed" as const } : f
          )
        );
        
        if (vitalsCount > 0) {
          toast.success(`Parsed ${file.name}! Found ${vitalsCount} vital${vitalsCount > 1 ? 's' : ''}.`);
          
          // Trigger vitals refresh
          window.dispatchEvent(new CustomEvent('vitals-updated'));
          
          // Switch to vitals tab after a short delay
          if (onSwitchToVitals) {
            setTimeout(() => {
              onSwitchToVitals();
            }, 1000);
          }
          
          if (onParseComplete) {
            onParseComplete();
          }
        } else {
          toast.info(`Parsed ${file.name}, but no vitals were found.`);
        }
      }
    } catch (error) {
      setUploadedFiles(prev =>
        prev.map(f =>
          f.id === file.id ? { ...f, status: "complete" as const } : f
        )
      );
      toast.error(`Failed to parse ${file.name}`);
      console.error('Parse error:', error);
    }
  };

  const handleDone = () => {
    // Parse all uploaded PDFs that haven't been parsed yet
    const pdfsToParse = uploadedFiles.filter(f => f.isPdf && f.status === 'complete' && f.reportId);
    
    if (pdfsToParse.length === 0) {
      toast.info('No PDF files to parse');
      return;
    }

    // Parse the first PDF (or all if you want)
    handleParse(pdfsToParse[0]);
  };

  const hasUnparsedPdfs = uploadedFiles.some(f => 
    f.isPdf && 
    f.status === 'complete' && 
    f.reportId
  );

  return (
    <div className="space-y-6">
      {/* Upload Methods */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          className={cn(
            "wallet-card rounded-xl p-6 text-center cursor-pointer transition-all duration-300 hover:scale-105",
            "opacity-0 animate-slide-up stagger-1"
          )}
          onClick={() => inputRef.current?.click()}
        >
          <div className="w-16 h-16 rounded-full bg-wallet-pink mx-auto flex items-center justify-center mb-4 shadow-button">
            <Upload className="w-7 h-7 text-wallet-rose" />
          </div>
          <h4 className="font-display text-foreground tracking-wide mb-2">Web Upload</h4>
          <p className="text-xs text-muted-foreground">
            Drag & drop or click to upload files
          </p>
        </div>

        <div className="wallet-card rounded-xl p-6 text-center opacity-0 animate-slide-up stagger-2">
          <div className="w-16 h-16 rounded-full bg-wallet-pink mx-auto flex items-center justify-center mb-4 shadow-button">
            <Smartphone className="w-7 h-7 text-wallet-rose" />
          </div>
          <h4 className="font-display text-foreground tracking-wide mb-2">Mobile App</h4>
          <p className="text-xs text-muted-foreground">
            Scan QR code to upload from phone
          </p>
        </div>

        <div className="wallet-card rounded-xl p-6 text-center opacity-0 animate-slide-up stagger-3">
          <div className="w-16 h-16 rounded-full bg-emerald-100 mx-auto flex items-center justify-center mb-4 shadow-button">
            <MessageCircle className="w-7 h-7 text-emerald-600" />
          </div>
          <h4 className="font-display text-foreground tracking-wide mb-2">WhatsApp</h4>
          <p className="text-xs text-muted-foreground">
            Send reports via WhatsApp
          </p>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        className={cn(
          "relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 opacity-0 animate-slide-up stagger-4",
          dragActive
            ? "border-primary bg-wallet-pink"
            : "border-border hover:border-primary hover:bg-wallet-pink/50"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        
        <div className="w-20 h-20 rounded-full bg-secondary mx-auto flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 text-wallet-rose" />
        </div>
        
        <h3 className="font-display text-lg text-foreground tracking-wide mb-2">
          Drop your reports here
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Supports PDF, JPG, PNG, DOC files
        </p>
        <Button variant="wallet">
          Browse Files
        </Button>
      </div>

      {/* Uploaded Files */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-foreground tracking-wide">
              Uploaded Files
            </h4>
            {hasUnparsedPdfs && (
              <Button
                onClick={handleDone}
                variant="wallet"
                className="gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Done & Parse
              </Button>
            )}
          </div>
          {uploadedFiles.map((file) => (
            <div
              key={file.id}
              className="wallet-card rounded-lg p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-wallet-pink flex items-center justify-center">
                  {file.type === "PDF" ? (
                    <FileText className="w-5 h-5 text-wallet-rose" />
                  ) : (
                    <Image className="w-5 h-5 text-wallet-rose" />
                  )}
                </div>
                <div>
                  <p className="text-sm text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {file.size} • {file.type}
                    {file.status === "parsing" && " • Parsing..."}
                    {file.status === "parsed" && " • Parsed"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {file.status === "uploading" && (
                  <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                )}
                {file.status === "complete" && (
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                )}
                {file.status === "parsing" && (
                  <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                )}
                {file.status === "parsed" && (
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                )}
                <button
                  onClick={() => removeFile(file.id)}
                  className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
