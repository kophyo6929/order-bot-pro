import { InlineKeyboard, Keyboard } from 'grammy';

// Main menu keyboard
export function getMainMenuKeyboard() {
  return new InlineKeyboard()
    .text('🛍️ Browse Products', 'browse_products')
    .row()
    .text('🛒 My Cart', 'view_cart')
    .row()
    .text('ℹ️ Help', 'help');
}

// Product list keyboard
export function getProductListKeyboard(products) {
  const keyboard = new InlineKeyboard();
  
  products.forEach((product) => {
    keyboard
      .text(`${product.name} - ${formatPrice(product.price)}`, `product_${product.product_id}`)
      .row();
  });
  
  keyboard.text('« Back to Menu', 'main_menu');
  
  return keyboard;
}

// Single product keyboard
export function getProductKeyboard(productId, inCart = false) {
  const keyboard = new InlineKeyboard();
  
  if (!inCart) {
    keyboard.text('➕ Add to Cart', `add_cart_${productId}`).row();
  } else {
    keyboard.text('✅ In Cart', `in_cart_${productId}`).row();
  }
  
  keyboard
    .text('🛍️ Browse More', 'browse_products')
    .text('🛒 View Cart', 'view_cart')
    .row()
    .text('« Back', 'main_menu');
  
  return keyboard;
}

// Cart keyboard
export function getCartKeyboard(hasItems = false) {
  const keyboard = new InlineKeyboard();
  
  if (hasItems) {
    keyboard
      .text('✅ Checkout', 'checkout')
      .row()
      .text('🗑️ Clear Cart', 'clear_cart');
  }
  
  keyboard
    .row()
    .text('🛍️ Continue Shopping', 'browse_products')
    .row()
    .text('« Back to Menu', 'main_menu');
  
  return keyboard;
}

// Delivery type keyboard
export function getDeliveryTypeKeyboard() {
  return new InlineKeyboard()
    .text('🚗 Express Cars', 'delivery_express_cars')
    .row()
    .text('📦 Delivery Company', 'delivery_company');
}

// Confirmation keyboard
export function getConfirmationKeyboard() {
  return new InlineKeyboard()
    .text('✅ Confirm Order', 'confirm_order')
    .row()
    .text('✏️ Edit Details', 'edit_details')
    .row()
    .text('❌ Cancel', 'cancel_order');
}

// Helper function (import from utils)
function formatPrice(price) {
  return `$${Number(price).toFixed(2)}`;
}
