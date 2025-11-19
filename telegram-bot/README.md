# Telegram Order Bot - JavaScript Implementation

Complete JavaScript/Node.js implementation of the Telegram order bot connected to Supabase.

## 📦 Prerequisites

- Node.js 18+ installed
- Telegram Bot Token from [@BotFather](https://t.me/botfather)
- Supabase project (already configured)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd telegram-bot
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` and add your bot token:

```env
BOT_TOKEN=your_bot_token_from_botfather
BOT_USERNAME=your_bot_username
```

### 3. Get Your Bot Token

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` command
3. Follow the prompts to create your bot
4. Copy the bot token and paste it in `.env`
5. Copy your bot username (without @) to `.env`

### 4. Start the Bot

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

You should see:
```
✅ Bot started successfully!
Bot username: @your_bot_username
```

## 📁 Project Structure

```
telegram-bot/
├── index.js           # Main bot logic and handlers
├── config.js          # Configuration and env validation
├── supabase.js        # Supabase client and database helpers
├── keyboards.js       # Telegram inline keyboards
├── utils.js           # Helper functions
├── package.json       # Dependencies
├── .env.example       # Environment template
└── README.md          # This file
```

## 🎯 Features Implemented

### ✅ User Features
- [x] Browse products from database
- [x] View product details with images
- [x] Add products to cart
- [x] View and manage cart
- [x] Checkout flow (name, phone, address)
- [x] Delivery type selection
- [x] Payment screenshot upload
- [x] Order confirmation
- [x] Real-time order status notifications
- [x] Deep link support for products
- [x] Ban check middleware

### ✅ Database Integration
- [x] Fetch active products
- [x] Check user ban status
- [x] Generate order strings
- [x] Create orders
- [x] Upload payment screenshots to Supabase Storage
- [x] Real-time order update subscriptions

## 🔗 Deep Links

To create a deep link for a specific product:

```
https://t.me/YOUR_BOT_USERNAME?start=PRODUCT_ID
```

Example:
```
https://t.me/your_bot_username?start=D1
```

When users click this link, they'll see the product details immediately.

## 🎮 Bot Commands

- `/start` - Start the bot (supports deep links)
- `/help` - Show help message

## 📱 User Flow

1. User starts bot or clicks deep link
2. Browses products
3. Adds items to cart
4. Proceeds to checkout
5. Enters name → phone → address
6. Selects delivery type
7. Uploads payment screenshot
8. Receives order confirmation
9. Gets notified when admin approves/rejects

## 🔔 Real-time Notifications

The bot listens for order status changes:

- **Order Approved**: User receives success message
- **Order Rejected**: User receives rejection reason

## 🛠️ Supabase Configuration

The bot connects to:
- **Database**: Products, orders, profiles tables
- **Storage**: payment-screenshots bucket
- **Realtime**: Order status updates

All configuration is already set up in the admin panel.

## 🧪 Testing

### Test Product Creation
1. Go to admin panel: `/admin`
2. Create a test product (e.g., product_id: "D1")
3. Note the product_id

### Test Deep Link
```
https://t.me/YOUR_BOT_USERNAME?start=D1
```

### Test Full Flow
1. Start bot: `/start`
2. Browse products
3. Add to cart
4. Checkout
5. Enter details
6. Upload payment screenshot
7. Check admin panel for pending order
8. Approve/reject from admin panel
9. Check bot for notification

## 📊 Session Management

The bot uses session middleware to store:
- Cart items
- Checkout data (name, phone, address, delivery type)
- Current state (for multi-step flows)

Sessions are stored in memory (reset on bot restart).

## 🔒 Security Features

- ✅ Banned user check on every interaction
- ✅ Input validation (phone, address format)
- ✅ Secure file upload to Supabase Storage
- ✅ RLS policies on Supabase tables
- ✅ Environment variables for sensitive data

## 🐛 Troubleshooting

### Bot doesn't respond
- Check if bot token is correct in `.env`
- Make sure bot is running (`npm start`)
- Check console for errors

### Products not showing
- Verify products exist in Supabase
- Check if `is_active = true`
- Check console for database errors

### Payment upload fails
- Verify storage bucket exists: `payment-screenshots`
- Check bucket permissions in Supabase
- Ensure RLS policies allow uploads

### Order creation fails
- Check if `generate_order_string()` function exists
- Verify all required fields are filled
- Check console for detailed errors

## 📝 Customization

### Change Phone Validation
Edit `utils.js`:
```javascript
export function isValidPhone(phone) {
  // Customize regex for your country
  const phoneRegex = /^(09|\+?959)\d{7,9}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}
```

### Change Address Format
Edit `utils.js`:
```javascript
export function parseAddress(addressString) {
  // Customize parsing logic
}
```

### Add More Products Info
Edit `keyboards.js` and `index.js` to add more product fields.

## 🚀 Deployment

### Option 1: Local Server
```bash
npm start
```
Keep the terminal running.

### Option 2: Cloud Hosting
Deploy to:
- **Heroku**: Add `Procfile` with `web: node index.js`
- **Railway**: Connect GitHub repo
- **DigitalOcean**: Use App Platform
- **AWS EC2**: Run as service with PM2

### Using PM2 (Recommended for VPS)
```bash
npm install -g pm2
pm2 start index.js --name telegram-bot
pm2 save
pm2 startup
```

## 📚 Resources

- [Grammy Documentation](https://grammy.dev/)
- [Telegram Bot API](https://core.telegram.org/bots/api)
- [Supabase JS Docs](https://supabase.com/docs/reference/javascript)
- [Admin Panel URL](https://your-domain.com/admin)

## 🆘 Support

For issues or questions:
- Check console logs for errors
- Review Supabase logs
- Check network requests
- Contact support: @yoursupport

## ✅ Pre-Launch Checklist

- [ ] Bot token configured
- [ ] Dependencies installed
- [ ] .env file configured
- [ ] Bot username set
- [ ] Test product created in admin panel
- [ ] Deep link tested
- [ ] Full checkout flow tested
- [ ] Payment upload working
- [ ] Order creation verified in admin panel
- [ ] Order approval notification tested
- [ ] Order rejection notification tested
- [ ] Error handling tested

## 🎉 You're Ready!

Start your bot and begin taking orders!

```bash
npm start
```

Visit the admin panel to manage orders, products, and users.
