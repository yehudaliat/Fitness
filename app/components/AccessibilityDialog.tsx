"use client";

import { useEffect, useRef, useState } from "react";
import AccessibilityText from "./AccessibilityText";

/**
 * קישור "הצהרת נגישות" שפותח חלון קופץ באותו דף, כך שהטופס והקבצים שנבחרו נשמרים.
 * <dialog> עם showModal: המיקוד נשאר בתוך החלון ו-Esc סוגר אותו.
 * המיקוד עובר לכפתור הסגירה בפתיחה, וחוזר לקישור בסגירה.
 */
export default function AccessibilityDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const openDialog = () => {
    const d = dialogRef.current;
    if (!d || d.open) return;
    d.showModal();
    setOpen(true);
    closeRef.current?.focus();
  };

  const closeDialog = () => dialogRef.current?.close();

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    // נקרא בכל סגירה: כפתור, Esc או לחיצה על הרקע
    const onClose = () => {
      setOpen(false);
      triggerRef.current?.focus();
    };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, []);

  // מונע גלילה של הדף שמאחור כשהחלון פתוח (חשוב ב-iOS)
  useEffect(() => {
    document.documentElement.classList.toggle("modal-open", open);
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="link-button"
        aria-haspopup="dialog"
        onClick={openDialog}
      >
        הצהרת נגישות
      </button>

      <dialog
        ref={dialogRef}
        className="a11y-dialog"
        aria-labelledby="a11y-dialog-title"
        onClick={(e) => {
          // לחיצה על הרקע (מחוץ לתוכן) סוגרת
          if (e.target === dialogRef.current) closeDialog();
        }}
      >
        <div className="a11y-dialog-body">
          <h2 id="a11y-dialog-title">הצהרת נגישות</h2>
          <AccessibilityText />
          <button ref={closeRef} type="button" className="btn a11y-close" onClick={closeDialog}>
            סגירה
          </button>
        </div>
      </dialog>
    </>
  );
}
