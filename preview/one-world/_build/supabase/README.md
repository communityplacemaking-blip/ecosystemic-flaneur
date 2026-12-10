# Gifts straight to the site (Supabase)

With `config.json` here (`{"url": "...", "publishable_key": "..."}`), the gift form on /participate/ sends gifts and photos
straight to Supabase, the gallery on /gifts/ reads approved gifts, and the team approves on /gifts/admin/ (noindex, unlinked).
Without it, the forms keep drafting an email.

Setup, once:
1. In the Supabase SQL editor run `gifts.sql`, then add the admin's sign-in email:
   `insert into public.gift_admins (email) values ('...');` (in the editor only, never in this repository).
2. Authentication → URL Configuration: Site URL `https://ecosystemicflaneur.com`, redirect URL `https://ecosystemicflaneur.com/gifts/admin/`.
3. Put the project URL and the publishable (anon) key in `config.json`, run `python3 preview/one-world/_build/build.py --live`.
   The publishable key is public by design; never put a secret / service_role key here.
4. After the admin has signed in once, you may turn off "Allow new users to sign up" (Authentication → Providers → Email).

What the public can do: insert a pending gift (only its own columns) and upload a photo to the private bucket; read the `gallery` view.
Photos are resized in the browser (max 1600px, JPEG), which drops their metadata (incl. GPS location).
