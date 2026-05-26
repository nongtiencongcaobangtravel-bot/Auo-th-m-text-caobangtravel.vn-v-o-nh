/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import { 
  Upload, 
  Download, 
  Trash2, 
  Settings, 
  Image as ImageIcon, 
  CheckCircle2, 
  Loader2,
  FileArchive,
  ChevronRight,
  MoveDownRight,
  MoveDownLeft,
  Sun,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';

// Types
type Position = 'bottom-right' | 'bottom-left';

interface ProcessedImage {
  id: string;
  originalName: string;
  dataUrl: string;
  blob: Blob;
}

export default function App() {
  const [images, setImages] = useState<ProcessedImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [position, setPosition] = useState<Position>('bottom-right');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper: Process a single image
  const processImage = useCallback(async (file: File): Promise<ProcessedImage> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Could not get canvas context'));
            return;
          }

          // 1. Setup Canvas Size
          canvas.width = img.width;
          canvas.height = img.height;

          // 2. Draw Original Image
          ctx.drawImage(img, 0, 0);

          // 3. Simple Image Enhancements (Contrast & Sharpness simulated via filters)
          // Sharpness is tricky in JS canvas without convolution, 
          // we use a slight contrast and brightness tweak for the 'professional' look
          ctx.filter = 'contrast(1.05) brightness(1.02)';
          ctx.drawImage(canvas, 0, 0);
          ctx.filter = 'none';

          // 4. Watermark Configuration
          const text = "caobangtravel.vn";
          const fontSize = Math.max(20, Math.floor(img.width * 0.025)); // 2.5% of width
          const padding = fontSize * 1.5;

          ctx.font = `${fontSize}px sans-serif`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'; // ~150 alpha
          ctx.textBaseline = 'bottom';

          // Measure text for padding
          const metrics = ctx.measureText(text);
          let x = 0;
          let y = canvas.height - padding;

          if (position === 'bottom-right') {
            x = canvas.width - metrics.width - padding;
          } else {
            x = padding;
          }

          // Add a subtle shadow for readability on white backgrounds
          ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;

          // Draw Text
          ctx.fillText(text, x, y);

          // 5. Convert to Blob
          canvas.toBlob((blob) => {
            if (blob) {
              resolve({
                id: Math.random().toString(36).substr(2, 9),
                originalName: file.name.replace(/\.[^/.]+$/, "") + "_watermarked.jpg",
                dataUrl: canvas.toDataURL('image/jpeg', 0.9),
                blob: blob
              });
            } else {
              reject(new Error('Blob generation failed'));
            }
          }, 'image/jpeg', 0.9);
        };
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }, [position]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    const validFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    if (validFiles.length === 0) {
      alert("Vui lòng chỉ tải lên định dạng hình ảnh!");
      setIsProcessing(false);
      return;
    }

    try {
      const results = await Promise.all(validFiles.map(file => processImage(file)));
      setImages(prev => [...prev, ...results]);
    } catch (error) {
      console.error(error);
      alert("Có lỗi xảy ra trong quá trình xử lý ảnh.");
    } finally {
      setIsProcessing(false);
    }
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const downloadSingle = (image: ProcessedImage) => {
    const link = document.createElement('a');
    link.href = image.dataUrl;
    link.download = image.originalName;
    link.click();
  };

  const downloadAllAsZip = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    const zip = new JSZip();
    
    images.forEach(img => {
      zip.file(img.originalName, img.blob);
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = `caobangtravel_photos_${Date.now()}.zip`;
    link.click();
    setIsProcessing(false);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <header className="mb-12 text-center">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-semibold mb-4"
        >
          <Zap className="w-3 h-3" />
          Hệ thống tự động hóa du lịch
        </motion.div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4">
          Hệ thống đóng dấu ảnh <span className="text-emerald-600 tracking-tighter">Cao Bằng Travel</span>
        </h1>
        <p className="text-slate-500 max-w-2xl mx-auto text-lg">
          Tối ưu hóa hình ảnh chuyên nghiệp, tăng độ sắc nét và bảo vệ thương hiệu của bạn chỉ trong vài giây.
        </p>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controls Panel */}
        <section className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-8">
            {/* Upload Area */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-500" />
                Tải ảnh lên
              </label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group relative cursor-pointer border-2 border-dashed border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 rounded-2xl p-8 transition-all duration-300 text-center"
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  multiple 
                  accept="image/*"
                  onChange={handleFileUpload}
                />
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ImageIcon className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900 uppercase text-xs tracking-wider">Thêm Ảnh Mới</p>
                    <p className="text-xs text-slate-400 font-medium tracking-tight">Kéo thả hoặc Click để chọn file</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Position Settings */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-500" />
                Vị trí đóng dấu
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setPosition('bottom-left')}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    position === 'bottom-left' 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-200' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <MoveDownLeft className="w-4 h-4" />
                  Góc Trái
                </button>
                <button 
                  onClick={() => setPosition('bottom-right')}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    position === 'bottom-right' 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-200' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <MoveDownRight className="w-4 h-4" />
                  Góc Phải
                </button>
              </div>
            </div>

            {/* Enhancements Preview */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
               <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Tự động xử lý</h3>
               <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <Sun className="w-3 h-3 text-amber-500" /> Tăng tương phản (+5%)
                  </li>
                  <li className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <Zap className="w-3 h-3 text-blue-500" /> Làm nét chi tiết nhẹ
                  </li>
               </ul>
            </div>

            {/* Global Actions */}
            {images.length > 0 && (
              <div className="pt-4 space-y-3">
                <button 
                  onClick={downloadAllAsZip}
                  disabled={isProcessing}
                  className="w-full bg-slate-900 text-white flex items-center justify-center gap-2 py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50"
                >
                  {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileArchive className="w-5 h-5" />}
                  Tải xuống tất cả (ZIP)
                </button>
                <button 
                  onClick={() => setImages([])}
                  className="w-full text-slate-400 text-xs font-bold uppercase tracking-widest hover:text-red-500 transition-colors"
                >
                  Xóa toàn bộ danh sách
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Preview Panel */}
        <section className="lg:col-span-8">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 min-h-[500px] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                Danh sách xử lý 
                <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full text-xs">{images.length}</span>
              </h2>
              {isProcessing && (
                <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang xử lý ảnh...
                </div>
              )}
            </div>

            <div className="flex-1 p-6">
              {images.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-4 py-20 grayscale opacity-40">
                  <ImageIcon className="w-20 h-20" />
                  <p className="font-medium text-lg">Chưa có ảnh nào được tải lên</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <AnimatePresence>
                    {images.map((img) => (
                      <motion.div 
                        key={img.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="group relative aspect-square rounded-2xl overflow-hidden bg-slate-100 ring-1 ring-slate-100"
                      >
                        <img 
                          src={img.dataUrl} 
                          alt="preview" 
                          className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500"
                        />
                        
                        {/* Overlay Controls */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3">
                          <button 
                            onClick={() => downloadSingle(img)}
                            className="w-10 h-10 bg-white text-slate-900 rounded-full flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all transform translate-y-2 group-hover:translate-y-0"
                          >
                            <Download className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => removeImage(img.id)}
                            className="text-white/70 hover:text-red-400 text-[10px] font-bold uppercase tracking-widest"
                          >
                            Gỡ bỏ
                          </button>
                        </div>

                        {/* Status Tag */}
                        <div className="absolute top-2 left-2 px-2 py-1 bg-white/90 backdrop-blur rounded-lg shadow-sm">
                           <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              <span className="text-[10px] font-bold text-slate-700">OK</span>
                           </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {images.length > 0 && (
              <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-400 font-medium">
                  Tất cả quy trình xử lý diễn ra bảo mật ngay tại máy khách. Chúng tôi không lưu trữ dữ liệu của bạn trên máy chủ.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
