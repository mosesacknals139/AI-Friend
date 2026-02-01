/** @type {import('next').NextConfig} */
const nextConfig = {
    // Allow build despite ESLint warnings (fix lints separately)
    eslint: {
        ignoreDuringBuilds: true,
    },

    // TypeScript strict mode (optional - enable if you want stricter type checking)
    // typescript: {
    //   ignoreBuildErrors: false,
    // },

    // Enable React strict mode for better development experience
    reactStrictMode: true,

    // Optimize images
    images: {
        formats: ['image/avif', 'image/webp'],
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**.supabase.co',
            },
        ],
    },

    // Enable compression
    compress: true,

    // Disable source maps in production for smaller bundle size
    productionBrowserSourceMaps: false,

    // Security headers
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    {
                        key: 'X-DNS-Prefetch-Control',
                        value: 'on'
                    },
                    {
                        key: 'Strict-Transport-Security',
                        value: 'max-age=63072000; includeSubDomains; preload'
                    },
                    {
                        key: 'X-Frame-Options',
                        value: 'SAMEORIGIN'
                    },
                    {
                        key: 'X-Content-Type-Options',
                        value: 'nosniff'
                    },
                    {
                        key: 'X-XSS-Protection',
                        value: '1; mode=block'
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'origin-when-cross-origin'
                    },
                ]
            }
        ]
    },

    // Redirects (optional - add any URL redirects you need)
    // async redirects() {
    //   return [
    //     {
    //       source: '/home',
    //       destination: '/',
    //       permanent: true,
    //     },
    //   ]
    // },
};

module.exports = nextConfig;
