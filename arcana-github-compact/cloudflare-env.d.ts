declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    AUTH_SETUP_KEY?: string;
    AUTH_SETUP_EXPIRES_AT?: string;
  }
}
