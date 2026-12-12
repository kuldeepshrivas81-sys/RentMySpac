import { SubscriptionPlan } from '@/src/types';
import {
  activateFreeSubscriptionPlan,
  createPendingContactUnlockPayment,
  createPendingSubscriptionAndPayment,
  finalizeVerifiedContactUnlockPayment,
  finalizeVerifiedSubscriptionPayment,
  markStandalonePaymentFailed,
  markSubscriptionPaymentFailed,
} from '@/src/services/firebase/firestoreService';

export interface RazorpayConfigStatus {
  configured: boolean;
  mode: 'test' | 'live' | 'unconfigured';
  keyId: string | null;
  supportedMethods: string[];
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

export async function fetchPaymentGatewayStatus(): Promise<RazorpayConfigStatus> {
  try {
    const res = await fetch('/api/payments/config');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { configured: false, mode: 'unconfigured', keyId: null, supportedMethods: [] };
    }
    return res.json();
  } catch {
    return { configured: false, mode: 'unconfigured', keyId: null, supportedMethods: [] };
  }
}

export async function startSubscriptionCheckout(params: {
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string;
  propertyId: string;
  propertyTitle: string;
  plan: SubscriptionPlan;
  includeTopBoost?: boolean;
  topBoostExtraInr?: number;
  brandName: string;
}): Promise<{ ok: boolean; message: string }> {
  const boostCharge = params.includeTopBoost ? Math.max(0, Number(params.topBoostExtraInr || 0)) : 0;
  const totalAmountInr = Math.max(0, Number(params.plan.priceInr || 0) + boostCharge);

  // Zero-cost Free Basic Plan activation (no Top Boost add-on)
  if (totalAmountInr === 0 && (params.plan.isFree || params.plan.priceInr === 0)) {
    await activateFreeSubscriptionPlan({
      ownerId: params.ownerId,
      propertyId: params.propertyId,
      plan: params.plan,
    });
    return {
      ok: true,
      message: `${params.plan.name} (₹0 / ${params.plan.durationDays} Days) activated successfully for "${params.propertyTitle}".`,
    };
  }

  const receiptNumber = `RMS-${Date.now().toString().slice(-8)}`;
  const orderRes = await fetch('/api/payments/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amountInr: totalAmountInr,
      planId: params.plan.planId,
      propertyId: params.propertyId,
      ownerId: params.ownerId,
      purpose: 'subscription',
      receiptNumber,
    }),
  });

  const contentType = orderRes.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      message:
        'Payment server endpoint (/api/payments/create-order) is not running on static-only hosting. Deploy server.ts on Node.js (e.g. cPanel Node.js App or Cloud Run) with RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET configured.',
    };
  }

  const orderData = await orderRes.json();
  if (!orderRes.ok || !orderData.configured) {
    return {
      ok: false,
      message:
        orderData.error ||
        'Razorpay is not configured yet. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment secrets.',
    };
  }

  if (!window.Razorpay) {
    return {
      ok: false,
      message: 'Razorpay Checkout SDK could not be loaded. Check network connectivity and refresh.',
    };
  }

  const { subscriptionId, paymentId } = await createPendingSubscriptionAndPayment({
    ownerId: params.ownerId,
    propertyId: params.propertyId,
    plan: params.plan,
    totalAmountInr,
    topBoostIncluded: Boolean(params.includeTopBoost && boostCharge > 0),
    topBoostChargeInr: boostCharge,
    razorpayOrderId: orderData.orderId,
  });

  return new Promise((resolve) => {
    const boostLabel = params.includeTopBoost && boostCharge > 0 ? ' + Top Website Featured' : '';
    const rzp = new window.Razorpay!({
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: params.brandName || 'RentMySpace',
      description: `${params.plan.name} Plan${boostLabel} (${params.plan.durationDays} Days) — ${params.propertyTitle}`,
      order_id: orderData.orderId,
      prefill: {
        name: params.ownerName,
        email: params.ownerEmail,
        contact: params.ownerPhone || '',
      },
      theme: { color: '#2563EB' },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified) {
            await markSubscriptionPaymentFailed({
              paymentId,
              subscriptionId,
              status: 'failed',
            });
            resolve({ ok: false, message: verifyData.error || 'Signature verification failed.' });
            return;
          }

          await finalizeVerifiedSubscriptionPayment({
            ownerId: params.ownerId,
            propertyId: params.propertyId,
            subscriptionId,
            paymentId,
            planId: params.plan.planId,
            durationDays: params.plan.durationDays,
            topBoostIncluded: Boolean(params.includeTopBoost && boostCharge > 0),
            topBoostChargeInr: boostCharge,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resolve({
            ok: true,
            message: `Payment verified! ${params.plan.name}${boostLabel} is now active.`,
          });
        } catch (err) {
          resolve({
            ok: false,
            message: err instanceof Error ? err.message : 'Payment verification error.',
          });
        }
      },
      modal: {
        ondismiss: async () => {
          await markSubscriptionPaymentFailed({
            paymentId,
            subscriptionId,
            status: 'cancelled',
          });
          resolve({ ok: false, message: 'Payment window closed before completion.' });
        },
      },
    });

    rzp.on('payment.failed', async () => {
      await markSubscriptionPaymentFailed({
        paymentId,
        subscriptionId,
        status: 'failed',
      });
      resolve({ ok: false, message: 'Payment failed at gateway.' });
    });

    rzp.open();
  });
}

export async function startContactUnlockCheckout(params: {
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone?: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  feeInr: number;
  brandName: string;
}): Promise<{ ok: boolean; message: string }> {
  const amountInr = Math.max(1, Number(params.feeInr || 49));
  const receiptNumber = `RMS-C-${Date.now().toString().slice(-7)}`;

  const orderRes = await fetch('/api/payments/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amountInr,
      planId: 'contact_unlock',
      propertyId: params.propertyId,
      ownerId: params.tenantId,
      purpose: 'contact_unlock',
      receiptNumber,
    }),
  });

  const contentType = orderRes.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      message:
        'Payment server endpoint (/api/payments/create-order) is not running on static-only hosting. Deploy server.ts on Node.js with RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET configured.',
    };
  }

  const orderData = await orderRes.json();
  if (!orderRes.ok || !orderData.configured) {
    return {
      ok: false,
      message:
        orderData.error ||
        'Razorpay is not configured yet. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment secrets.',
    };
  }

  if (!window.Razorpay) {
    return {
      ok: false,
      message: 'Razorpay Checkout SDK could not be loaded. Refresh and try again.',
    };
  }

  const { paymentId } = await createPendingContactUnlockPayment({
    tenantId: params.tenantId,
    propertyId: params.propertyId,
    amountInr,
    razorpayOrderId: orderData.orderId,
  });

  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: params.brandName || 'RentMySpace',
      description: `Unlock Direct Owner Contact — ${params.propertyTitle}`,
      order_id: orderData.orderId,
      prefill: {
        name: params.tenantName,
        email: params.tenantEmail,
        contact: params.tenantPhone || '',
      },
      theme: { color: '#2563EB' },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified) {
            await markStandalonePaymentFailed(paymentId, 'failed');
            resolve({ ok: false, message: verifyData.error || 'Signature verification failed.' });
            return;
          }

          await finalizeVerifiedContactUnlockPayment({
            tenantId: params.tenantId,
            propertyId: params.propertyId,
            propertyTitle: params.propertyTitle,
            ownerId: params.ownerId,
            amountInr,
            paymentId,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resolve({ ok: true, message: 'Owner direct contact unlocked successfully!' });
        } catch (err) {
          resolve({
            ok: false,
            message: err instanceof Error ? err.message : 'Unable to finalize contact unlock.',
          });
        }
      },
      modal: {
        ondismiss: async () => {
          await markStandalonePaymentFailed(paymentId, 'cancelled');
          resolve({ ok: false, message: 'Payment window closed before completion.' });
        },
      },
    });

    rzp.on('payment.failed', async () => {
      await markStandalonePaymentFailed(paymentId, 'failed');
      resolve({ ok: false, message: 'Payment failed at gateway.' });
    });

    rzp.open();
  });
}
