# Changelog

All notable changes to AI Friend will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-02-01

### Changed
- **CRITICAL:** Migrated from local Ollama to OpenAI API for production deployment
- Enhanced chat route with full safety layer integration
- Improved error handling and response validation

### Added
- Production-ready OpenAI integration in chat API
- Full safety system (crisis detection, moderation, dependency prevention)
- Memory system integration (context retrieval and storage)
- Comprehensive system prompts with safety guidelines
- Security headers in Next.js configuration
- Image optimization (AVIF/WebP support)
- Production deployment configuration for Vercel
- Version tracking and changelog

### Fixed
- Removed localhost dependencies (Ollama)
- Fixed ESLint errors in auth actions
- Fixed ESLint errors in chat route
- Fixed unused imports in memory-eval route
- Configured ESLint to not block production builds
- Added missing openai package dependency

### Security
- Added HTTP security headers (HSTS, X-Frame-Options, CSP)
- Enhanced content moderation
- Crisis intervention system
- Dependency prevention mechanisms
- Response validation layer

## [1.0.0] - 2026-01-31

### Added
- Initial production release
- Next.js app with App Router
- Supabase authentication and database
- Stripe payment integration
- Basic chat functionality with local Ollama
- Memory system architecture
- Safety layer foundation
- Rate limiting
- Testing infrastructure

### Features
- User authentication (login/signup)
- Conversation management
- Message persistence
- Subscription management (free/pro tiers)
- Payment processing
- Crisis detection
- Dependency prevention
- Content moderation
