"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

interface DeleteMedicineDialogProps {
  medicineName: string;
  isOpen: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteMedicineDialog({
  medicineName,
  isOpen,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteMedicineDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors min-h-0"
          aria-label="Close"
        >
          <X className="w-4 h-4 text-slate-500" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-destructive-50 flex items-center justify-center mb-4">
            <AlertTriangle className="w-7 h-7 text-destructive-500" />
          </div>

          <h3 className="text-lg font-bold text-slate-900 mb-2">
            Delete Medicine?
          </h3>
          <p className="text-sm text-slate-500 mb-1">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-slate-700">{medicineName}</span>?
          </p>
          <p className="text-xs text-slate-400 mb-6">
            This will permanently remove the medicine and all its configured
            schedules. This action cannot be undone.
          </p>

          <div className="flex items-center gap-3 w-full">
            <button
              onClick={onClose}
              disabled={isDeleting}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isDeleting}
              className="flex-1 py-3 px-4 rounded-xl bg-destructive-600 text-white text-sm font-semibold hover:bg-destructive-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Delete
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
