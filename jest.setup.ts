import '@testing-library/jest-dom';

// TextEncoder/TextDecoder polyfill
if (typeof global.TextEncoder === 'undefined') {
    const { TextEncoder, TextDecoder } = require('util');
    global.TextEncoder = TextEncoder;
    global.TextDecoder = TextDecoder;
}

// Request/Response polyfill for Next.js 13+ App Router tests
if (typeof global.Request === 'undefined') {
    // Basic mock for Request
    global.Request = class Request {
        public url!: string;
        public method: string;
        public headers: Headers;
        public body: any;

        constructor(input: string | Request, init: any = {}) {
            let urlVal = '';
            if (typeof input === 'string') {
                urlVal = input;
            } else {
                urlVal = input.url || '';
            }
            Object.defineProperty(this, 'url', {
                value: urlVal,
                writable: false,
                enumerable: true,
                configurable: true
            });

            this.method = init.method || 'GET';
            this.headers = new Headers(init.headers);
            this.body = init.body;
        }

        async json() {
            return JSON.parse(this.body);
        }

        async text() {
            return this.body;
        }
    } as any;
}

if (typeof global.Response === 'undefined') {
    global.Response = class Response {
        public status: number;
        public statusText: string;
        public headers: Headers;
        public body: any;

        constructor(body?: any, init: any = {}) {
            this.body = body;
            this.status = init.status || 200;
            this.statusText = init.statusText || 'OK';
            this.headers = new Headers(init.headers);
        }

        static json(data: any, init: any = {}) {
            const body = JSON.stringify(data);
            const headers = new Headers(init?.headers);
            headers.set('content-type', 'application/json');
            return new Response(body, {
                ...init,
                headers
            });
        }

        async json() {
            return JSON.parse(this.body);
        }
    } as any;
}

if (typeof global.Headers === 'undefined') {
    global.Headers = class Headers extends Map {
        constructor(init?: any) {
            super();
            if (init) {
                Object.keys(init).forEach(key => this.set(key, init[key]));
            }
        }
        append(key: string, value: string) { this.set(key, value); }
    } as any;
}

// Mock scrollIntoView
window.HTMLElement.prototype.scrollIntoView = jest.fn();

// Set dummy API keys for tests
process.env.OPENAI_API_KEY = 'sk-test-dummy-key';
process.env.STRIPE_SECRET_KEY = 'sk_test_123';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_123';
process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_123';
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'public-anon-key';
