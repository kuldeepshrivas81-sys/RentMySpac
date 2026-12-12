import React from 'react';
import { Printer, X } from 'lucide-react';
import { PaymentRecord } from '@/src/types';
import { formatTimestamp } from '@/src/services/firebase/firestoreService';
import { useSettings } from '@/src/contexts/SettingsContext';

interface ReceiptModalProps {
  payment: PaymentRecord | null;
  onClose: () => void;
}

export function ReceiptModal({ payment, onClose }: ReceiptModalProps) {
  const { settings } = useSettings();
  if (!payment) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between no-print">
          <h3 className="font-display text-base font-bold text-slate-900">Payment Receipt</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 text-sm">
          <div className="flex items-start justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="font-display text-lg font-extrabold text-slate-900">
                {settings.brandName || 'RentMySpace'}
              </p>
              <p className="text-xs text-slate-500">Madhya Pradesh Rental Marketplace</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Receipt No.</p>
              <p className="font-mono-num font-semibold text-slate-900">{payment.receiptNumber}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500">Status</p>
              <p className="font-semibold uppercase text-slate-900">{payment.status}</p>
            </div>
            <div>
              <p className="text-slate-500">Date</p>
              <p className="font-semibold text-slate-900">{formatTimestamp(payment.createdAt)}</p>
            </div>
            <div>
              <p className="text-slate-500">Razorpay Order ID</p>
              <p className="font-mono-num text-slate-800 break-all">{payment.razorpayOrderId}</p>
            </div>
            <div>
              <p className="text-slate-500">Razorpay Payment ID</p>
              <p className="font-mono-num text-slate-800 break-all">{payment.razorpayPaymentId || '—'}</p>
            </div>
            <div>
              <p className="text-slate-500">Plan ID</p>
              <p className="font-medium text-slate-800">{payment.planId}</p>
            </div>
            <div>
              <p className="text-slate-500">Property ID</p>
              <p className="font-mono-num text-slate-800 break-all">{payment.propertyId}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-slate-700">Total Amount Paid</span>
            <span className="text-xl font-extrabold text-blue-600 tabular-nums">
              ₹{Number(payment.amountInr).toLocaleString('en-IN')} INR
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
