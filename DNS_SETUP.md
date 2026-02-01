# DNS Setup Guide for whythis.space

## Option 1: Standard DNS Configuration (Recommended)

### At Your Domain Provider (Namecheap, GoDaddy, Cloudflare, etc.):

1. Login to your domain provider's dashboard
2. Find DNS settings for `whythis.space`
3. Add these records:

```
Type: A
Host: @ (or leave blank for apex domain)
Value: 76.76.21.21
TTL: 3600 (or Auto)

Type: CNAME  
Host: www
Value: cname.vercel-dns.com.
TTL: 3600 (or Auto)
```

**Note:** Some providers don't allow CNAME for apex domains. Use A record as shown above.

---

## Option 2: Full Vercel DNS (Alternative)

If your provider doesn't work well with the above, you can let Vercel manage DNS entirely:

1. In Vercel Dashboard → Domains → whythis.space
2. Vercel will show nameserver addresses like:
   ```
   ns1.vercel-dns.com
   ns2.vercel-dns.com
   ```
3. Go to your domain provider
4. Change nameservers to Vercel's nameservers
5. Save (propagation takes 24-48 hours)

---

## Verification

### Check DNS Propagation:

```powershell
# Windows PowerShell
nslookup whythis.space

# Should show:
# Non-authoritative answer:
# Name: whythis.space
# Address: 76.76.21.21
```

### Online Tools:
- https://dnschecker.org/#A/whythis.space
- https://www.whatsmydns.net/#A/whythis.space

---

## Timeline

- **DNS Update:** 5-60 minutes (usually)
- **Full Propagation:** Up to 48 hours (rarely)
- **SSL Certificate:** Auto-provisioned by Vercel once DNS verified (5-10 minutes)

---

## Common Issues

### "Domain verification failed"
- Ensure DNS records are exact (no trailing dots unless specified)
- Wait longer (propagation can be slow)
- Clear your DNS cache: `ipconfig /flushdns` (Windows)

### "www doesn't work"
- Check CNAME record for www subdomain
- In Vercel, you can add www separately and set redirect

### "SSL not working"
- DNS must be verified first
- Vercel auto-provisions SSL (wait 5-10 min after DNS verification)
- Force refresh your browser (Ctrl+Shift+R)

---

## Provider-Specific Guides

### Namecheap:
1. Dashboard → Domain List → Manage
2. Advanced DNS tab
3. Add records as above

### GoDaddy:
1. My Products → DNS
2. Add records as above
3. Note: Use "@" for apex domain

### Cloudflare:
1. DNS tab
2. Add records as above
3. **IMPORTANT:** Set proxy status to "DNS only" (grey cloud, not orange)

---

## After DNS is Live

1. Visit https://whythis.space
2. Verify SSL certificate (padlock icon)
3. Update Supabase redirect URLs
4. Update Stripe webhook URL
5. Test the entire flow

---

## Need Help?

If DNS setup fails after 24 hours:
1. Check records one more time
2. Contact your domain provider support
3. Or switch to Vercel nameservers (Option 2)
