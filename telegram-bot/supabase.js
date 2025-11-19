import { createClient } from '@supabase/supabase-js';
import { config } from './config.js';

export const supabase = createClient(
  config.supabase.url,
  config.supabase.anonKey
);

// Database helper functions
export const db = {
  // Check if user is banned
  async isUserBanned(telegramUserId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('is_banned')
      .eq('telegram_user_id', telegramUserId)
      .maybeSingle();

    if (error) {
      console.error('Error checking ban status:', error);
      return false;
    }

    return data?.is_banned || false;
  },

  // Get all active products
  async getActiveProducts() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching products:', error);
      return [];
    }

    return data || [];
  },

  // Get single product by product_id
  async getProductById(productId) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('product_id', productId)
      .eq('is_active', true)
      .single();

    if (error) {
      console.error('Error fetching product:', error);
      return null;
    }

    return data;
  },

  // Generate order string
  async generateOrderString() {
    const { data, error } = await supabase.rpc('generate_order_string');

    if (error) {
      console.error('Error generating order string:', error);
      return null;
    }

    return data;
  },

  // Create order
  async createOrder(orderData) {
    const { data, error } = await supabase
      .from('orders')
      .insert(orderData)
      .select()
      .single();

    if (error) {
      console.error('Error creating order:', error);
      return null;
    }

    return data;
  },

  // Upload payment screenshot
  async uploadPaymentScreenshot(fileBuffer, telegramUserId, fileName) {
    const filePath = `telegram_${telegramUserId}_${Date.now()}_${fileName}`;

    const { data, error } = await supabase.storage
      .from('payment-screenshots')
      .upload(filePath, fileBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) {
      console.error('Error uploading payment screenshot:', error);
      return null;
    }

    // Get public URL (or create signed URL for private buckets)
    const { data: urlData } = supabase.storage
      .from('payment-screenshots')
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  },

  // Listen to order updates
  subscribeToOrderUpdates(callback) {
    const channel = supabase
      .channel('order-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        callback
      )
      .subscribe();

    return channel;
  },
};
