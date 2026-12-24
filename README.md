# Impact Grid website

The website for Impact Grid, an event photography and content team in Manchester: public pages, event galleries, booking, and the admin workstation.

Plain HTML, CSS and JavaScript with no build step. Hosted on Vercel at www.impactgridgroup.com. The backend is the separate `impactgrid-events-api` repository, on Render.

## Pages

| Who it is for | Files |
|---|---|
| Visitors | `review.html` (the one review link, /review), `index.html`, `about.html`, `services.html`, `portfolio.html`, `blog.html`, `social.html`, `book-us.html`, `leave-review.html`, `privacy.html`, `terms.html` |
| Gallery guests and owners | `event.html` (every gallery), `owner.html` |
| Clients | `proof.html` (pick photos), `register.html` (campaign registration), `client-dashboard.html` (campaigns) |
| Account holders | `join.html`, `login.html`, `reset-password.html`, `dashboard.html`, `accounts.html`, `settings.html` |
| Admin | `admin.html`, `storage-tools.html` |

## Shared files

| File | Purpose |
|---|---|
| `nav.js` | Navigation and footer |
| `shared.css`, `premium*.css` | Styling |
| `supabase-config.js` | Supabase connection (public key) |
| `ig-db.js` | Database calls, sent through the API |
| `plan-config.js` | Limits for each account plan |
| `consent.js` | Cookie consent |
| `christmas.js` | Seasonal decorations |
| `theme-init.js` | Light and dark theme |

## Where data lives

- **Logins and business data:** Supabase. Its row-level security rules decide what each user can see.
- **Events and galleries:** Firebase Firestore, reached only through the API.
- **Images:** Cloudinary. **Videos:** Google Drive links.

Payments are handled by invoice. There is no online card payment.

The Supabase key in `supabase-config.js` is the public "anon" key. Never put a service key or any other secret in this repository.

## Deploy

```
git push origin main
vercel --prod
```

Pushing alone does not update the live site.

To undo the last change: `git revert --no-edit HEAD`, then run the two commands above.

## Image sitemap

After adding portfolio photos, run `node scripts/generate-image-sitemap.js`, then commit and push `sitemap.xml`.
