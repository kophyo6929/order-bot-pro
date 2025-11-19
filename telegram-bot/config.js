import dotenv from 'dotenv';

dotenv.config();

export const config = {
  botToken: process.env.BOT_TOKEN,
  botUsername: process.env.BOT_USERNAME,
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
  },
};

// Validate configuration
if (!config.botToken) {
  throw new Error('BOT_TOKEN is required in .env file');
}

if (!config.supabase.url || !config.supabase.anonKey) {
  throw new Error('Supabase configuration is required in .env file');
}
