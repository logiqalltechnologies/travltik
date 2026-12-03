export const onRequest = async (context: any, next: any): Promise<Response> => {
  const url = new URL(context.request.url);
  const proto = context.request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
  const host = context.request.headers.get('host') || url.host;

  // Enforce HTTPS & apex-to-www canonical domain in production
  if (proto === 'http' && !host.includes('localhost') && !host.includes('127.0.0.1')) {
    const targetHost = host === 'abroadzen.com' ? 'www.abroadzen.com' : host;
    return context.redirect(`https://${targetHost}${url.pathname}${url.search}`, 301);
  }
  if (host === 'abroadzen.com') {
    return context.redirect(`https://www.abroadzen.com${url.pathname}${url.search}`, 301);
  }

  const response = await next();

  const path = url.pathname;

  // Routes that should NEVER be cached (private/dynamic)
  const NO_CACHE_ROUTES = [
    /^\/api\//,
    /^\/dashboard/,
    /^\/checkout/,
    /^\/settings/,
    /^\/auth/,
    /^\/admin/,
  ];

  // Routes that should be edge-cached (public static/informational)
  const CACHEABLE_ROUTES = [
    /^\/visa\/[^\/]+$/,
    /^\/visa-guide\/[^\/]+\/[^\/]+$/,
    /^\/countries\/[^\/]+$/,
    /^\/tools\/[^\/]+$/,
  ];

  if (NO_CACHE_ROUTES.some((r) => r.test(path))) {
    response.headers.set('Cache-Control', 'no-store, max-age=0');
  } else if (CACHEABLE_ROUTES.some((r) => r.test(path))) {
    response.headers.set(
      'Cache-Control',
      'public, s-maxage=3600, stale-while-revalidate=86400'
    );
    response.headers.set('CDN-Cache-Control', 'public, s-maxage=3600');
    response.headers.set('Vercel-CDN-Cache-Control', 'public, s-maxage=3600');
  }

  // Strict Production Security Headers
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Permissive COOP behavior so Google OAuth / Firebase Auth popups can communicate with window.opener
  response.headers.set('Cross-Origin-Opener-Policy', 'unsafe-none');
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://checkout.razorpay.com https://cdn.razorpay.com https://*.razorpay.com https://cdn.jsdelivr.net https://apis.google.com https://accounts.google.com https://*.firebaseapp.com https://*.googleapis.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.cdnfonts.com; " +
    "img-src 'self' data: https: blob:; " +
    "font-src 'self' data: https://fonts.gstatic.com https://fonts.cdnfonts.com; " +
    "connect-src 'self' https: wss: ws: http://localhost:*; " +
    "frame-src 'self' https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://accounts.google.com https://abroad-zen.firebaseapp.com https://travltik.firebaseapp.com https://visaformula-auth.firebaseapp.com https://*.firebaseapp.com;"
  );

  return response;
};
