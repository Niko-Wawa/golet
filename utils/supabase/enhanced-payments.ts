import { createClient } from './client';
import type { Database } from '@/types_db';

type PaymentMethod = Database['public']['Tables']['payment_methods']['Row'];
type PaymentIntent = Database['public']['Tables']['payment_intents']['Row'];
type Invoice = Database['public']['Tables']['invoices']['Row'];

export async function addPaymentMethod(
  userId: string,
  stripePaymentMethodId: string,
  paymentMethodDetails: {
    type: string;
    card_brand?: string;
    card_last4?: string;
    card_exp_month?: number;
    card_exp_year?: number;
    billing_details?: Record<string, any>;
  },
  isDefault: boolean = false
) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('payment_methods')
    .insert({
      user_id: userId,
      stripe_payment_method_id: stripePaymentMethodId,
      ...paymentMethodDetails,
      is_default: isDefault
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserPaymentMethods(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('payment_methods')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function setDefaultPaymentMethod(userId: string, paymentMethodId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('payment_methods')
    .update({ is_default: true })
    .eq('id', paymentMethodId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deletePaymentMethod(userId: string, paymentMethodId: string) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('payment_methods')
    .delete()
    .eq('id', paymentMethodId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function createPaymentIntent(
  userId: string,
  amount: number,
  listingId?: string,
  applicationId?: string,
  description?: string
) {
  const supabase = createClient();
  
  // This would integrate with Stripe API to create payment intent
  const stripePaymentIntentId = `pi_${Date.now()}`;
  
  const { data, error } = await supabase
    .from('payment_intents')
    .insert({
      user_id: userId,
      listing_id: listingId,
      application_id: applicationId,
      stripe_payment_intent_id: stripePaymentIntentId,
      amount,
      currency: 'eur',
      status: 'requires_payment_method',
      description
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserPaymentIntents(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('payment_intents')
    .select('*, listing:listings(*), application:applications(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function createInvoice(
  userId: string,
  amount: number,
  listingId?: string,
  paymentId?: string,
  lineItems?: Array<any>
) {
  const supabase = createClient();
  
  const { data: invoiceNumber } = await supabase.rpc('generate_invoice_number');
  
  const { data, error } = await supabase
    .from('invoices')
    .insert({
      user_id: userId,
      listing_id: listingId,
      payment_id: paymentId,
      invoice_number: invoiceNumber,
      amount,
      currency: 'eur',
      status: 'draft',
      line_items: lineItems || []
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserInvoices(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('invoices')
    .select('*, listing:listings(*), payment:payments(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function updateInvoiceStatus(
  invoiceId: string,
  status: 'open' | 'paid' | 'void' | 'uncollectible'
) {
  const supabase = createClient();
  
  const updateData: any = { status };
  if (status === 'paid') {
    updateData.paid_at = new Date().toISOString();
  }
  
  const { data, error } = await supabase
    .from('invoices')
    .update(updateData)
    .eq('id', invoiceId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createRefund(
  paymentId: string,
  amount: number,
  reason?: string
) {
  const supabase = createClient();
  
  // This would integrate with Stripe API to create refund
  const stripeRefundId = `re_${Date.now()}`;
  
  const { data, error } = await supabase
    .from('refunds')
    .insert({
      payment_id: paymentId,
      stripe_refund_id: stripeRefundId,
      amount,
      currency: 'eur',
      status: 'pending',
      reason
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getPaymentRefunds(paymentId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('refunds')
    .select('*')
    .eq('payment_id', paymentId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}
