import { useEffect, useState } from 'react';
import { RotateCw, Smartphone } from 'lucide-react';

interface OrientationGuardProps {
  active: boolean;
}

function checkIsCompactPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerHeight > window.innerWidth &&
    Math.min(window.innerWidth, window.innerHeight) < 620
  );
}

export function OrientationGuard({ active }: OrientationGuardProps) {
  const [isPortrait, setIsPortrait] = useState<boolean>(() => checkIsCompactPortrait());
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const update = () => {
      const portrait = checkIsCompactPortrait();
      setIsPortrait(portrait);
      if (!portrait) {
        setDismissed(false);
      }
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  if (!active || !isPortrait || dismissed) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#070505]/96 backdrop-blur-sm touch-zone safe-area-hud"
      role="dialog"
      aria-modal="true"
      aria-label="Rotate device to landscape"
    >
      <div className="w-full max-w-sm bo2-metal-plate bg-[#120d0c]/98 border-2 border-[#070505] ring-1 ring-[#5a3b2c] shadow-[8px_8px_0_#070505,0_0_48px_rgba(242,100,25,0.28)] overflow-hidden text-center">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#dc2626] via-[#f26419] to-[#f4b942]" />

        <div className="p-6 flex flex-col items-center gap-4">
          <div className="text-[11px] font-bo2 font-bold uppercase tracking-[0.22em] text-[#f26419]">
            LOCKDOWN · IRONWOOD PENITENTIARY
          </div>

          <div className="relative flex items-center justify-center w-20 h-20 bg-[#1a1210] border-2 border-[#070505] ring-1 ring-[#f26419]/60 shadow-[4px_4px_0_#070505]">
            <Smartphone
              className="w-10 h-10 text-[#f4b942] -rotate-90 transition-transform"
              aria-hidden="true"
            />
            <RotateCw
              className="w-5 h-5 text-[#f26419] absolute -top-2 -right-2 bg-[#0d0a09] p-0.5 border border-[#070505]"
              aria-hidden="true"
            />
          </div>

          <div>
            <h2 className="font-bo2 text-2xl font-bold uppercase tracking-[0.14em] text-[#f0e8dd] leading-tight drop-shadow-[2px_2px_0_#070505]">
              ROTATE DEVICE TO LANDSCAPE
            </h2>
            <p className="mt-1.5 font-bo2 text-sm font-bold uppercase tracking-[0.1em] text-[#b8a79a]">
              Tourne ton téléphone en mode paysage pour jouer
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="mt-1 px-4 py-1.5 bg-[#191210] hover:bg-[#241916] border border-[#3b2820] text-[#9e9086] hover:text-[#f0e8dd] font-bo2 text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            Continue in Portrait
          </button>
        </div>
      </div>
    </div>
  );
}
