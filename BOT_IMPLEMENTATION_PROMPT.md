# Telegram Order Bot - Complete Implementation Prompt

## 📋 Bot Overview

Create a Python Telegram bot for product ordering with payment verification and admin approval system.

---

## 🎯 Core Features Required

### 1. **User Features**
- Browse products from database
- Add products to cart
- Enter delivery details (name, phone, address)
- Upload payment screenshot
- Receive order confirmation
- Get notified when order is approved/rejected
- Deep link support to view specific products

### 2. **Admin Features (via Web Panel)**
- View all orders with details
- Approve/reject orders
- View payment screenshots
- Manage products (CRUD operations)
- Send broadcast messages
- Ban/unban users
- Generate deep links for products

---

## 🗄️ Database Connection

### Supabase Credentials
```python
SUPABASE_URL = "https://dwaxejcqvtkeavngwrzk.supabase.co"
SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR3YXhlamNxdnRrZWF2bmd3cnprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM0NDY2NTIsImV4cCI6MjA3OTAyMjY1Mn0.o5kO7P4lpnQU8brNliTORSYBZPOwdt8anp9RvuCM6Uo"
```

### Python Setup
```bash
pip install python-telegram-bot supabase
```

### Initialize Client
```python
from supabase import create_client, Client
from telegram.ext import Application, CommandHandler, MessageHandler, ConversationHandler, filters

# Initialize Supabase
supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

# Initialize Telegram Bot
BOT_TOKEN = "YOUR_BOT_TOKEN_FROM_BOTFATHER"
application = Application.builder().token(BOT_TOKEN).build()
```

---

## 📊 Database Schema

### Tables to Use:

**1. products**
- `id` (uuid)
- `product_id` (text) - e.g., "D1", "D2"
- `name` (text)
- `description` (text)
- `price` (numeric)
- `stock` (integer)
- `image_url` (text)
- `is_active` (boolean)

**2. orders**
- `id` (uuid)
- `order_string` (text) - e.g., "ORD-20231118-001"
- `telegram_user_id` (bigint)
- `user_name` (text)
- `phone` (text)
- `address` (jsonb) - `{house_no, street, ward, township, city}`
- `items` (jsonb) - `[{product_id, product_name, quantity, price}]`
- `total_cost` (numeric)
- `delivery_type` (enum: 'express_cars' | 'delivery_company')
- `payment_image_url` (text)
- `status` (enum: 'pending' | 'approved' | 'rejected')
- `rejection_reason` (text)
- `approved_by` (uuid)
- `approved_at` (timestamp)

**3. profiles**
- `id` (uuid)
- `telegram_user_id` (bigint)
- `username` (text)
- `phone` (text)
- `is_banned` (boolean)

**4. broadcast_messages**
- `id` (uuid)
- `message` (text)
- `sent_by` (uuid)
- `recipient_count` (integer)
- `sent_at` (timestamp)

---

## 🔄 Complete User Flow

### Flow 1: Product Browsing via Deep Link
```
User clicks: https://t.me/yourbot?start=D1
    ↓
Bot receives /start D1
    ↓
Bot queries: SELECT * FROM products WHERE product_id = 'D1'
    ↓
Display product with image, name, price, stock
    ↓
Show buttons: [Add to Cart] [Browse All]
```

### Flow 2: Creating an Order
```
User selects "Create Order"
    ↓
Bot shows cart summary
    ↓
Bot asks for: Full Name → Phone → Address (step-by-step)
    ↓
Bot asks: "Choose delivery type"
    [Express Cars] or [Delivery Company]
    ↓
Bot asks: "Upload payment screenshot"
    ↓
User uploads image
    ↓
Bot uploads to Supabase Storage bucket: payment-screenshots
    ↓
Bot generates order_string: CALL generate_order_string()
    ↓
Bot inserts order into database with status='pending'
    ↓
Bot sends confirmation: "Order ORD-20231118-001 received!"
```

### Flow 3: Admin Approval (Web Panel)
```
Admin logs into web panel
    ↓
Views order in "Orders" tab
    ↓
Sees: user details, items, payment screenshot, delivery type
    ↓
Admin clicks [Approve] or [Reject]
    ↓
Database updates: status='approved' or status='rejected'
    ↓
Bot listens via Realtime or polling
    ↓
Bot sends notification to user's Telegram
```

---

## 💻 Bot Implementation Code Structure

### Main States
```python
from enum import Enum

class States(Enum):
    MAIN_MENU = 0
    BROWSING_PRODUCTS = 1
    VIEWING_PRODUCT = 2
    CART = 3
    CHECKOUT_NAME = 4
    CHECKOUT_PHONE = 5
    CHECKOUT_ADDRESS = 6
    CHECKOUT_DELIVERY = 7
    CHECKOUT_PAYMENT = 8
```

### Essential Functions

#### 1. Check if User is Banned
```python
async def is_user_banned(telegram_user_id: int) -> bool:
    response = supabase.table("profiles").select("is_banned").eq("telegram_user_id", telegram_user_id).maybe_single().execute()
    if response.data and response.data.get("is_banned"):
        return True
    return False
```

#### 2. Fetch Products
```python
async def get_active_products():
    response = supabase.table("products").select("*").eq("is_active", True).execute()
    return response.data
```

#### 3. Get Single Product (Deep Link)
```python
async def get_product_by_id(product_id: str):
    response = supabase.table("products").select("*").eq("product_id", product_id).single().execute()
    return response.data
```

#### 4. Upload Payment Screenshot
```python
async def upload_payment_screenshot(file_bytes, telegram_user_id: int, order_id: str):
    file_path = f"telegram_{telegram_user_id}_{order_id}.jpg"
    
    supabase.storage.from_("payment-screenshots").upload(
        file_path,
        file_bytes,
        {"content-type": "image/jpeg"}
    )
    
    # Get public URL (or signed URL if private)
    url = supabase.storage.from_("payment-screenshots").get_public_url(file_path)
    return url
```

#### 5. Create Order
```python
async def create_order(user_data: dict, cart_items: list, payment_url: str):
    # Generate order string
    order_string_response = supabase.rpc("generate_order_string").execute()
    order_string = order_string_response.data
    
    # Calculate total
    total_cost = sum(item['price'] * item['quantity'] for item in cart_items)
    
    # Insert order
    order_data = {
        "order_string": order_string,
        "telegram_user_id": user_data['telegram_user_id'],
        "user_name": user_data['name'],
        "phone": user_data['phone'],
        "address": user_data['address'],
        "items": cart_items,
        "total_cost": total_cost,
        "delivery_type": user_data['delivery_type'],
        "payment_image_url": payment_url,
        "status": "pending"
    }
    
    response = supabase.table("orders").insert(order_data).execute()
    return response.data[0] if response.data else None
```

#### 6. Listen for Order Updates (Realtime)
```python
def handle_order_update(payload):
    order = payload["new"]
    telegram_user_id = order["telegram_user_id"]
    
    if order["status"] == "approved":
        bot.send_message(
            telegram_user_id,
            f"✅ Your order {order['order_string']} has been approved!\n"
            f"It will be delivered soon."
        )
    elif order["status"] == "rejected":
        reason = order.get("rejection_reason", "No reason provided")
        bot.send_message(
            telegram_user_id,
            f"❌ Your order {order['order_string']} was rejected.\n"
            f"Reason: {reason}\n"
            f"Please contact support."
        )

# Subscribe to updates
supabase.table("orders").on("UPDATE", handle_order_update).subscribe()
```

---

## 🎨 Bot Conversation Flow Example

### /start Command Handler
```python
async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user = update.effective_user
    
    # Check if banned
    if await is_user_banned(user.id):
        await update.message.reply_text("⛔ You are banned from using this bot.")
        return ConversationHandler.END
    
    # Check for deep link (product_id)
    args = context.args
    if args and len(args) > 0:
        product_id = args[0]
        product = await get_product_by_id(product_id)
        
        if product:
            caption = (
                f"📦 *{product['name']}*\n\n"
                f"{product['description']}\n\n"
                f"💰 Price: ${product['price']}\n"
                f"📊 Stock: {product['stock']}\n"
            )
            
            keyboard = [
                [InlineKeyboardButton("🛒 Add to Cart", callback_data=f"add_cart_{product_id}")],
                [InlineKeyboardButton("📋 Browse All", callback_data="browse_all")]
            ]
            
            if product['image_url']:
                await update.message.reply_photo(
                    photo=product['image_url'],
                    caption=caption,
                    parse_mode='Markdown',
                    reply_markup=InlineKeyboardMarkup(keyboard)
                )
            else:
                await update.message.reply_text(
                    caption,
                    parse_mode='Markdown',
                    reply_markup=InlineKeyboardMarkup(keyboard)
                )
            return States.VIEWING_PRODUCT
    
    # Normal start without deep link
    keyboard = [
        [InlineKeyboardButton("🛍️ Browse Products", callback_data="browse_products")],
        [InlineKeyboardButton("🛒 My Cart", callback_data="view_cart")]
    ]
    
    await update.message.reply_text(
        f"Welcome {user.first_name}! 👋\n\n"
        f"Browse our products and place your order!",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )
    
    return States.MAIN_MENU
```

---

## 🔐 Security Checklist

✅ Check if user is banned before processing any action
✅ Validate all user inputs (phone, address, etc.)
✅ Use Supabase RLS policies (already configured)
✅ Store payment screenshots in private bucket
✅ Never expose service role key in bot code
✅ Handle errors gracefully with user-friendly messages

---

## 📱 Admin Web Panel URLs

After deploying the admin panel, admins can:

1. **Login**: `https://yourdomain.com/auth`
2. **Dashboard**: `https://yourdomain.com/admin`
3. **View Orders**: Navigate to "Orders" tab
4. **Manage Products**: Navigate to "Products" tab
5. **Send Broadcasts**: Navigate to "Broadcast" tab
6. **Manage Users**: Navigate to "Users" tab

---

## 🚀 Testing Flow

1. Get your bot token from [@BotFather](https://t.me/botfather)
2. Add bot token to your Python code
3. Create a test product in admin panel (e.g., product_id="D1")
4. Generate deep link: `https://t.me/YOUR_BOT_USERNAME?start=D1`
5. Click the link to test product display
6. Complete order flow with test payment
7. Check admin panel for pending order
8. Approve/reject from admin panel
9. Verify user receives notification

---

## 📞 Support Flow

When users need help:
```
User: Types /help
    ↓
Bot: "Contact support at @yoursupport or email support@example.com"
```

---

## 🎁 Bonus Features to Add Later

- Order history for users
- Product categories
- Discount codes
- Multiple payment methods
- Order tracking
- Review system
- Referral program

---

## 📚 Required Python Packages

```txt
python-telegram-bot==20.7
supabase==2.3.0
python-dotenv==1.0.0
```

---

## 🔗 Important Links

- **Supabase Dashboard**: https://supabase.com/dashboard/project/dwaxejcqvtkeavngwrzk
- **Products Table**: https://supabase.com/dashboard/project/dwaxejcqvtkeavngwrzk/editor
- **Storage**: https://supabase.com/dashboard/project/dwaxejcqvtkeavngwrzk/storage/buckets
- **Bot API Docs**: https://core.telegram.org/bots/api
- **Supabase Python Docs**: https://supabase.com/docs/reference/python/introduction

---

## ✅ Final Checklist

Before launching:
- [ ] Bot token configured
- [ ] Supabase connection working
- [ ] Test product created
- [ ] Deep link tested
- [ ] Order creation flow tested
- [ ] Payment upload working
- [ ] Admin panel accessible
- [ ] Order approval/rejection tested
- [ ] User notifications working
- [ ] Ban system tested
- [ ] Error handling implemented
- [ ] Logging configured

---

**Start building your bot with this prompt and refer to TELEGRAM_BOT_GUIDE.md for detailed code examples!**
