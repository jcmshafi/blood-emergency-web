# About page ? checkpoint 3A.2

`app/(public)/about/page.tsx` is a static Server Component with route metadata.
It shares the public layout and design tokens, describes the platform purpose,
three roles and privacy principles, and links only to existing destinations.
About is now available in the desktop/mobile header and footer. No additional
client boundary or API call is needed for this authored content.

## Manual test

Run `npm run dev` in client and open http://localhost:3000/about.

1. Check the purpose, roles and principles sections at 360, 768 and 1440px.
2. Confirm About is highlighted in the desktop and mobile navigation.
3. Use Tab/Enter to open the mobile menu. Escape should close it and return
   focus to the menu button.
4. Follow Join the community to /register, See current requests to /#requests,
   and Sign in to /login. Confirm the footer About link also opens /about.
5. Refresh /about directly and confirm the page title and content remain correct.

Verification: lint, TypeScript and isolated production build passed. Browser
checks verified metadata, heading, no horizontal overflow at the three target
widths, active navigation, keyboard menu/focus return and the three page actions.
A small lint-comment placement correction in the home preview is included so
its intentional document-reload retry link continues to pass lint after formatting.

Suggested manual commit: feat: add about page
