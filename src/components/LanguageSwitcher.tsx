import { useI18n, Language, languageNames, languageFlags } from "@/hooks/useI18n";
import { useState, useRef, useEffect } from "react";
import { Globe } from "lucide-react";

export default function LanguageSwitcher() {
  const { language, setLanguage } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 neon-glow"
      >
        <Globe className="w-3.5 h-3.5" />
        <span>{languageFlags[language]}</span>
        <span className="uppercase">{language}</span>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-44 glass-strong border border-white/10 rounded-xl shadow-2xl z-50 py-1 max-h-72 overflow-y-auto">
          {(Object.keys(languageNames) as Language[]).map((lang) => (
            <button
              key={lang}
              onClick={() => { setLanguage(lang); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors ${
                language === lang
                  ? "text-primary bg-primary/10"
                  : "text-foreground/80 hover:bg-white/5 hover:text-foreground"
              }`}
            >
              <span className="text-sm">{languageFlags[lang]}</span>
              <span className="font-medium">{languageNames[lang]}</span>
              <span className="ml-auto uppercase text-[9px] text-muted-foreground">{lang}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
