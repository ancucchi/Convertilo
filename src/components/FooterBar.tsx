import { APP_VERSION, BUILD_DATE, GITHUB_URL, KEYBOARD_SHORTCUTS } from "../constants";
import { GitHubIcon } from "./Icons";

interface FooterBarProps {
  showShortcuts?: boolean;
}

export function FooterBar({ showShortcuts = true }: FooterBarProps) {
  return (
    <footer className="mt-auto border-t border-[#262C38] bg-[#101319]">
      {/* Dedicated Keyboard Shortcuts Bar */}
      {showShortcuts && (
        <div
          aria-label="Scorciatoie da tastiera"
          className="border-b border-[#1E232E] bg-[#0E1117] px-6 py-2.5"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
            {KEYBOARD_SHORTCUTS.map((item) => (
              <div key={item.keys} className="flex items-center gap-2 whitespace-nowrap">
                <kbd className="rounded border border-[#2F3748] bg-[#171B24] px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                  {item.keys}
                </kbd>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Version & Credits Footer */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-2 px-6 py-3.5 text-xs italic text-slate-400 sm:grid-cols-3">
        <div className="flex justify-center sm:justify-start">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-slate-200 transition-colors hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <GitHubIcon className="h-4 w-4 shrink-0" />
            <span>GitHub</span>
          </a>
        </div>

        <div className="text-center">
          Versione {APP_VERSION} - Realizzata il {BUILD_DATE}
        </div>

        <div className="text-center sm:text-right">
          Made by Ancucchi
        </div>
      </div>
    </footer>
  );
}
