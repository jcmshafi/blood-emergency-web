# How It Works ? checkpoint 3A.3

`app/(public)/how-it-works/page.tsx` is a static Server Component with route
metadata. It describes the recipient and donor journeys, explains the admin
role and offers keyboard-accessible native details/summary FAQs. Header,
mobile menu and footer link to the page. No added client island or API call
is required for this authored content.

The two registration links open the existing registration form. Adjacent copy
explicitly tells users which role to select; the links do not claim to preselect
a role. Other links open login or the live home preview. Journey links scroll
to the matching section. No unfinished workspace actions are linked here.

## Manual test

With `npm run dev` running in client, open http://localhost:3000/how-it-works.

1. Review both journeys at 360, 768 and 1440px and confirm no horizontal overflow.
2. Activate I need a donor and I want to donate; each should scroll to its section.
3. Tab to a FAQ summary and press Enter to expand/collapse its answer.
4. Open the mobile menu with Enter, verify the active How it works link, then
   press Escape and confirm focus returns to the menu button.
5. Follow both Create account links to /register. Choose the indicated role.
   Follow Sign in to /login and See current requests to /#requests.
6. Follow the footer link and refresh the page directly; check the title/content.

Verification: lint and isolated production build passed, with /how-it-works
prerendered. Browser checks passed for metadata, heading, three target widths,
role links, journey anchors, keyboard FAQs, active navigation and menu focus.

Suggested manual commit: feat: add how-it-works page
