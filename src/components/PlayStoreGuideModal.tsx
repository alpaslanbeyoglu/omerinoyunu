import React, { useState } from 'react';
import { Check, Copy, Smartphone, X } from 'lucide-react';

interface PlayStoreGuideModalProps {
  onClose: () => void;
}

export const PlayStoreGuideModal: React.FC<PlayStoreGuideModalProps> = ({ onClose }) => {
  const [copiedType, setCopiedType] = useState<'apk' | 'aab' | null>(null);

  const manifestUrl =
    typeof window !== 'undefined'
      ? new URL('manifest.webmanifest', window.location.href).href
      : 'https://uygulama-adresiniz.com/manifest.webmanifest';

  const capacitorApkCmd = `npm install @capacitor/core @capacitor/cli @capacitor/android && npm run build && npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug`;
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest=${manifestUrl} && npx @bubblewrap/cli build`;

  const copyCommand = async (cmd: string, type: 'apk' | 'aab') => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playstore-guide-title"
    >
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-600/20 text-orange-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 id="playstore-guide-title" className="font-display text-xl font-bold text-white">
                Android Telefona Kurulum &amp; APK Üretme
              </h2>
              <p className="text-xs text-slate-400">
                Doğrudan Telefona Kurulum (PWA) · Capacitor .APK · Play Store .AAB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-slate-300 leading-relaxed">
          {/* Option 1: Instant Phone Install */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-4">
            <h3 className="font-display text-sm font-bold text-emerald-300">
              1. APK Olmadan Telefona Anında Kur (En Hızlı Yol)
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Bu uygulama çevrimdışı çalışan bir <strong>PWA</strong> olarak yapılandırılmıştır. Android telefonunuzda Google Chrome ile oyunun paylaşılan adresini açıp sağ üstteki <strong>&ldquo;Cihaza Yükle&rdquo;</strong> düğmesine (veya Chrome menüsünden <em>Ana ekrana ekle</em>) basarsanız tam ekran Android uygulaması gibi telefonunuza kurulur.
            </p>
          </div>

          {/* Option 2: Real APK via Capacitor */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-display text-sm font-bold text-orange-300">
                2. Gerçek .APK Dosyası Derleme (Capacitor)
              </span>
              <button
                type="button"
                onClick={() => copyCommand(capacitorApkCmd, 'apk')}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                {copiedType === 'apk' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedType === 'apk' ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-400">
              Projede <code>capacitor.config.json</code> (<code>com.catiparkuru.parkour3d</code>) hazırdır. Android SDK yüklü bilgisayarınızda bu komutu çalıştırdığınızda <code>android/app/build/outputs/apk/debug/app-debug.apk</code> üretilir; USB/WhatsApp ile telefona atıp kurabilirsiniz:
            </p>
            <pre className="overflow-x-auto font-mono-tabular text-xs text-orange-300 whitespace-pre-wrap break-all">
              {capacitorApkCmd}
            </pre>
          </div>

          {/* Option 3: Google Play Store .AAB */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-display text-sm font-bold text-sky-300">
                3. Google Play Store Paketi (.AAB - Bubblewrap TWA)
              </span>
              <button
                type="button"
                onClick={() => copyCommand(bubblewrapCmd, 'aab')}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                {copiedType === 'aab' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedType === 'aab' ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto font-mono-tabular text-xs text-sky-300 whitespace-pre-wrap break-all">
              {bubblewrapCmd}
            </pre>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-500"
          >
            Anladım
          </button>
        </div>
      </div>
    </div>
  );
};
