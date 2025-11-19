// Format price
export function formatPrice(price) {
  return `$${Number(price).toFixed(2)}`;
}

// Format address object to string
export function formatAddress(address) {
  if (!address) return 'N/A';
  
  const { house_no, street, ward, township, city } = address;
  return `${house_no}, ${street}, ${ward}, ${township}, ${city}`;
}

// Parse address string to object
export function parseAddress(addressString) {
  const parts = addressString.split(',').map(s => s.trim());
  
  if (parts.length !== 5) {
    return null;
  }

  return {
    house_no: parts[0],
    street: parts[1],
    ward: parts[2],
    township: parts[3],
    city: parts[4],
  };
}

// Calculate cart total
export function calculateCartTotal(cartItems) {
  return cartItems.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);
}

// Format cart items for display
export function formatCartItems(cartItems) {
  if (!cartItems || cartItems.length === 0) {
    return 'Your cart is empty';
  }

  let message = '🛒 *Your Cart:*\n\n';
  
  cartItems.forEach((item, index) => {
    message += `${index + 1}. ${item.product_name}\n`;
    message += `   Qty: ${item.quantity} × ${formatPrice(item.price)} = ${formatPrice(item.quantity * item.price)}\n\n`;
  });

  message += `*Total: ${formatPrice(calculateCartTotal(cartItems))}*`;
  
  return message;
}

// Validate phone number (Myanmar format)
export function isValidPhone(phone) {
  // Basic validation for Myanmar phone numbers
  const phoneRegex = /^(09|\+?959)\d{7,9}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}

// Sanitize phone number
export function sanitizePhone(phone) {
  return phone.replace(/\s/g, '');
}
