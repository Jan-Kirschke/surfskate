"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export function Sheet({ title, onClose, children, className = "" }: { title: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!; element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);
  return <dialog ref={dialog} aria-label={title} className={`sheet ${className}`} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <header className="sheet-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close / Schließen"><X size={20}/></button></header>
    {children}
  </dialog>;
}
