export default function Footer() {
  return (
    <footer className="p-4 flex justify-center border-t border-slate-200 dark:border-slate-800 shrink-0">
      <div className="flex flex-wrap justify-center gap-4 sm:gap-6 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-green-500 animate-pulse" />
          System Operational
        </span>
        <button className="hover:text-primary cursor-pointer transition-colors">
          Supported formats: PDF, DOCX, TXT
        </button>
        <button className="hover:text-primary cursor-pointer transition-colors">
          Privacy Policy
        </button>
      </div>
    </footer>
  );
}
