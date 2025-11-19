import { Bot, session } from 'grammy';
import { config } from './config.js';
import { db, supabase } from './supabase.js';
import {
  getMainMenuKeyboard,
  getProductListKeyboard,
  getProductKeyboard,
  getCartKeyboard,
  getDeliveryTypeKeyboard,
  getConfirmationKeyboard,
} from './keyboards.js';
import {
  formatPrice,
  formatCartItems,
  calculateCartTotal,
  parseAddress,
  isValidPhone,
  sanitizePhone,
} from './utils.js';

// Initialize bot
const bot = new Bot(config.botToken);

// Session middleware
bot.use(
  session({
    initial: () => ({
      cart: [],
      checkoutData: {},
      state: 'idle',
    }),
  })
);

// Middleware to check if user is banned
bot.use(async (ctx, next) => {
  if (!ctx.from) return;

  const isBanned = await db.isUserBanned(ctx.from.id);
  
  if (isBanned) {
    await ctx.reply('⛔ You are banned from using this bot.');
    return;
  }

  await next();
});

// Start command with deep link support
bot.command('start', async (ctx) => {
  const startParam = ctx.match; // Get the parameter after /start

  // Check for deep link (product_id)
  if (startParam) {
    const productId = startParam.trim();
    const product = await db.getProductById(productId);

    if (product) {
      const isInCart = ctx.session.cart.some(
        (item) => item.product_id === product.product_id
      );

      let caption = `📦 *${product.name}*\n\n`;
      caption += product.description ? `${product.description}\n\n` : '';
      caption += `💰 Price: ${formatPrice(product.price)}\n`;
      caption += `📊 Stock: ${product.stock}\n`;

      if (product.image_url) {
        await ctx.replyWithPhoto(product.image_url, {
          caption,
          parse_mode: 'Markdown',
          reply_markup: getProductKeyboard(product.product_id, isInCart),
        });
      } else {
        await ctx.reply(caption, {
          parse_mode: 'Markdown',
          reply_markup: getProductKeyboard(product.product_id, isInCart),
        });
      }
      return;
    }
  }

  // Normal start without deep link
  const welcomeMessage = `👋 Welcome ${ctx.from.first_name}!\n\n` +
    `I'm your order bot. Browse products and place orders easily!\n\n` +
    `What would you like to do?`;

  await ctx.reply(welcomeMessage, {
    reply_markup: getMainMenuKeyboard(),
  });
});

// Help command
bot.command('help', async (ctx) => {
  const helpMessage = `ℹ️ *How to use this bot:*\n\n` +
    `1️⃣ Browse products and add items to your cart\n` +
    `2️⃣ Proceed to checkout when ready\n` +
    `3️⃣ Enter your delivery details\n` +
    `4️⃣ Upload payment screenshot\n` +
    `5️⃣ Wait for admin approval\n\n` +
    `📞 Need help? Contact: @yoursupport`;

  await ctx.reply(helpMessage, {
    parse_mode: 'Markdown',
    reply_markup: getMainMenuKeyboard(),
  });
});

// Browse products callback
bot.callbackQuery('browse_products', async (ctx) => {
  await ctx.answerCallbackQuery();

  const products = await db.getActiveProducts();

  if (products.length === 0) {
    await ctx.editMessageText('No products available at the moment.', {
      reply_markup: getMainMenuKeyboard(),
    });
    return;
  }

  await ctx.editMessageText('🛍️ *Available Products:*\n\nChoose a product to view details:', {
    parse_mode: 'Markdown',
    reply_markup: getProductListKeyboard(products),
  });
});

// View specific product
bot.callbackQuery(/^product_(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();

  const productId = ctx.match[1];
  const product = await db.getProductById(productId);

  if (!product) {
    await ctx.answerCallbackQuery('Product not found');
    return;
  }

  const isInCart = ctx.session.cart.some(
    (item) => item.product_id === product.product_id
  );

  let caption = `📦 *${product.name}*\n\n`;
  caption += product.description ? `${product.description}\n\n` : '';
  caption += `💰 Price: ${formatPrice(product.price)}\n`;
  caption += `📊 Stock: ${product.stock}\n`;

  if (product.image_url) {
    await ctx.editMessageMedia({
      type: 'photo',
      media: product.image_url,
      caption,
      parse_mode: 'Markdown',
    }, {
      reply_markup: getProductKeyboard(product.product_id, isInCart),
    });
  } else {
    await ctx.editMessageText(caption, {
      parse_mode: 'Markdown',
      reply_markup: getProductKeyboard(product.product_id, isInCart),
    });
  }
});

// Add to cart
bot.callbackQuery(/^add_cart_(.+)$/, async (ctx) => {
  const productId = ctx.match[1];
  const product = await db.getProductById(productId);

  if (!product) {
    await ctx.answerCallbackQuery('Product not found');
    return;
  }

  if (product.stock <= 0) {
    await ctx.answerCallbackQuery('⚠️ Out of stock');
    return;
  }

  // Check if already in cart
  const existingItem = ctx.session.cart.find(
    (item) => item.product_id === product.product_id
  );

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    ctx.session.cart.push({
      product_id: product.product_id,
      product_name: product.name,
      price: product.price,
      quantity: 1,
    });
  }

  await ctx.answerCallbackQuery('✅ Added to cart!');

  // Update keyboard to show "In Cart"
  await ctx.editMessageReplyMarkup({
    reply_markup: getProductKeyboard(product.product_id, true),
  });
});

// View cart
bot.callbackQuery('view_cart', async (ctx) => {
  await ctx.answerCallbackQuery();

  const cartMessage = formatCartItems(ctx.session.cart);

  await ctx.editMessageText(cartMessage, {
    parse_mode: 'Markdown',
    reply_markup: getCartKeyboard(ctx.session.cart.length > 0),
  });
});

// Clear cart
bot.callbackQuery('clear_cart', async (ctx) => {
  ctx.session.cart = [];
  await ctx.answerCallbackQuery('🗑️ Cart cleared');

  await ctx.editMessageText('Your cart is empty', {
    reply_markup: getCartKeyboard(false),
  });
});

// Start checkout
bot.callbackQuery('checkout', async (ctx) => {
  await ctx.answerCallbackQuery();

  if (ctx.session.cart.length === 0) {
    await ctx.answerCallbackQuery('Cart is empty');
    return;
  }

  ctx.session.state = 'awaiting_name';

  await ctx.editMessageText(
    '📝 *Checkout Process*\n\n' +
    'Please enter your full name:',
    { parse_mode: 'Markdown' }
  );
});

// Handle user input based on state
bot.on('message:text', async (ctx) => {
  const state = ctx.session.state;

  if (state === 'awaiting_name') {
    ctx.session.checkoutData.name = ctx.message.text;
    ctx.session.state = 'awaiting_phone';

    await ctx.reply(
      '📞 Please enter your phone number:\n' +
      '(Format: 09xxxxxxxxx)'
    );
  } else if (state === 'awaiting_phone') {
    const phone = sanitizePhone(ctx.message.text);

    if (!isValidPhone(phone)) {
      await ctx.reply('❌ Invalid phone number. Please try again.\n(Format: 09xxxxxxxxx)');
      return;
    }

    ctx.session.checkoutData.phone = phone;
    ctx.session.state = 'awaiting_address';

    await ctx.reply(
      '📍 Please enter your full address:\n\n' +
      'Format: House No, Street, Ward, Township, City\n' +
      'Example: 123, Main Street, Ward 1, Downtown, Yangon'
    );
  } else if (state === 'awaiting_address') {
    const address = parseAddress(ctx.message.text);

    if (!address) {
      await ctx.reply(
        '❌ Invalid address format. Please try again.\n\n' +
        'Format: House No, Street, Ward, Township, City\n' +
        'Example: 123, Main Street, Ward 1, Downtown, Yangon'
      );
      return;
    }

    ctx.session.checkoutData.address = address;
    ctx.session.state = 'awaiting_delivery_type';

    await ctx.reply('🚚 Choose delivery type:', {
      reply_markup: getDeliveryTypeKeyboard(),
    });
  }
});

// Handle delivery type selection
bot.callbackQuery(/^delivery_(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();

  const deliveryType = ctx.match[1];
  ctx.session.checkoutData.delivery_type = deliveryType;
  ctx.session.state = 'awaiting_payment';

  await ctx.editMessageText(
    '💳 *Payment*\n\n' +
    'Please upload your payment screenshot.\n\n' +
    '📸 Send the image now:',
    { parse_mode: 'Markdown' }
  );
});

// Handle payment screenshot upload
bot.on('message:photo', async (ctx) => {
  if (ctx.session.state !== 'awaiting_payment') {
    return;
  }

  await ctx.reply('⏳ Processing your order...');

  try {
    // Get the largest photo
    const photo = ctx.message.photo[ctx.message.photo.length - 1];
    const file = await ctx.api.getFile(photo.file_id);
    const fileUrl = `https://api.telegram.org/file/bot${config.botToken}/${file.file_path}`;

    // Download the file
    const response = await fetch(fileUrl);
    const buffer = await response.arrayBuffer();

    // Upload to Supabase
    const paymentUrl = await db.uploadPaymentScreenshot(
      Buffer.from(buffer),
      ctx.from.id,
      `payment.jpg`
    );

    if (!paymentUrl) {
      await ctx.reply('❌ Failed to upload payment screenshot. Please try again.');
      return;
    }

    // Generate order string
    const orderString = await db.generateOrderString();

    if (!orderString) {
      await ctx.reply('❌ Failed to generate order. Please try again.');
      return;
    }

    // Create order
    const orderData = {
      order_string: orderString,
      telegram_user_id: ctx.from.id,
      user_name: ctx.session.checkoutData.name,
      phone: ctx.session.checkoutData.phone,
      address: ctx.session.checkoutData.address,
      items: ctx.session.cart,
      total_cost: calculateCartTotal(ctx.session.cart),
      delivery_type: ctx.session.checkoutData.delivery_type,
      payment_image_url: paymentUrl,
      status: 'pending',
    };

    const order = await db.createOrder(orderData);

    if (!order) {
      await ctx.reply('❌ Failed to create order. Please try again.');
      return;
    }

    // Success message
    const successMessage =
      `✅ *Order Placed Successfully!*\n\n` +
      `📋 Order Number: \`${orderString}\`\n` +
      `💰 Total: ${formatPrice(calculateCartTotal(ctx.session.cart))}\n\n` +
      `Your order is pending approval.\n` +
      `You will be notified once it's approved!\n\n` +
      `Thank you for your order! 🎉`;

    await ctx.reply(successMessage, {
      parse_mode: 'Markdown',
      reply_markup: getMainMenuKeyboard(),
    });

    // Reset session
    ctx.session.cart = [];
    ctx.session.checkoutData = {};
    ctx.session.state = 'idle';
  } catch (error) {
    console.error('Error processing order:', error);
    await ctx.reply('❌ An error occurred. Please try again.');
  }
});

// Main menu callback
bot.callbackQuery('main_menu', async (ctx) => {
  await ctx.answerCallbackQuery();

  await ctx.editMessageText('What would you like to do?', {
    reply_markup: getMainMenuKeyboard(),
  });
});

// Help callback
bot.callbackQuery('help', async (ctx) => {
  await ctx.answerCallbackQuery();

  const helpMessage = `ℹ️ *How to use this bot:*\n\n` +
    `1️⃣ Browse products and add items to your cart\n` +
    `2️⃣ Proceed to checkout when ready\n` +
    `3️⃣ Enter your delivery details\n` +
    `4️⃣ Upload payment screenshot\n` +
    `5️⃣ Wait for admin approval\n\n` +
    `📞 Need help? Contact: @yoursupport`;

  await ctx.editMessageText(helpMessage, {
    parse_mode: 'Markdown',
    reply_markup: getMainMenuKeyboard(),
  });
});

// Subscribe to order updates
db.subscribeToOrderUpdates(async (payload) => {
  const order = payload.new;
  const telegramUserId = order.telegram_user_id;

  if (order.status === 'approved') {
    await bot.api.sendMessage(
      telegramUserId,
      `✅ *Order Approved!*\n\n` +
      `Your order \`${order.order_string}\` has been approved!\n` +
      `It will be delivered soon. 🚚\n\n` +
      `Thank you for your order!`,
      { parse_mode: 'Markdown' }
    );
  } else if (order.status === 'rejected') {
    const reason = order.rejection_reason || 'No reason provided';
    await bot.api.sendMessage(
      telegramUserId,
      `❌ *Order Rejected*\n\n` +
      `Your order \`${order.order_string}\` was rejected.\n\n` +
      `Reason: ${reason}\n\n` +
      `Please contact support if you have questions.`,
      { parse_mode: 'Markdown' }
    );
  }
});

// Error handler
bot.catch((err) => {
  console.error('Bot error:', err);
});

// Start bot
bot.start({
  onStart: () => {
    console.log('✅ Bot started successfully!');
    console.log(`Bot username: @${config.botUsername}`);
  },
});
