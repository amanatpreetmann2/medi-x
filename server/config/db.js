import dns from 'dns';
import mongoose from 'mongoose';

/**
 * Connect to MongoDB Atlas using Mongoose.
 * Expects MONGODB_URI in server/.env.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (
    !uri ||
    uri.includes('<username>') ||
    uri.includes('<password>') ||
    uri.includes('<db_password>') ||
    uri.includes('<cluster-url>')
  ) {
    console.error(
      '[MongoDB] MONGODB_URI in server/.env still contains placeholder values (e.g. <db_password>).'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000
    });
    console.log(
      `[MongoDB] Successfully connected to MongoDB Atlas: ${conn.connection.host} (DB: ${conn.connection.name})`
    );
    return true;
  } catch (error) {
    // Retry SRV lookup using public DNS servers if local DNS refuses SRV queries
    if (error.message && (error.message.includes('querySrv') || error.message.includes('ECONNREFUSED'))) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(uri, {
          serverSelectionTimeoutMS: 8000
        });
        console.log(
          `[MongoDB] Successfully connected to MongoDB Atlas (via fallback DNS): ${conn.connection.host} (DB: ${conn.connection.name})`
        );
        return true;
      } catch (retryErr) {
        console.error(`[MongoDB] Connection failed: ${retryErr.message}`);
        return false;
      }
    }

    console.error(`[MongoDB] Connection failed: ${error.message}`);
    return false;
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
