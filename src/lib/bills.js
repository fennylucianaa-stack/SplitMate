import { supabase } from './supabase';

export async function createBill(bill) {

  const { data, error } = await supabase.rpc('create_bill', {

    p_name: bill.name,

    p_bill_data: bill,

  });

  if (error) throw error;

  return data;

}

export async function getSharedBill(shareToken) {

  const { data, error } = await supabase.rpc('get_shared_bill', {

    p_share_token: shareToken,

  });

  if (error) throw error;

  return data;

}

export async function updateBill(shareToken, editToken, bill) {

  const { data, error } = await supabase.rpc('update_bill', {

    p_share_token: shareToken,

    p_edit_token: editToken,

    p_name: bill.name,

    p_bill_data: bill,

  });

  if (error) throw error;

  return data;

}

export async function deleteBill(shareToken, editToken) {

  const { data, error } = await supabase.rpc('delete_bill', {

    p_share_token: shareToken,

    p_edit_token: editToken,

  });

  if (error) throw error;

  return data;

}
 
