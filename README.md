# Santhosh Kumar C — portfolio

Open `index.html` in a browser (or serve the folder with any static server). GSAP and Google Fonts load from a CDN, so you need an internet connection.

- `css/style.css` — styles; the four palette colours are variables at the top
- `js/main.js` — preloader, laptop zoom intro, canvas blobs, cursor, horizontal gallery
- `images/` — Movie-Mate screenshots (other users' emails are blurred in the admin shot)
- `assets/Santhosh_Resume.pdf` — linked from the Résumé button

Fonts: Magnu and Insane are not on Google Fonts. The CSS uses them first if installed, then falls back to Anton (display) and Bebas Neue (labels). To use the real fonts, add `@font-face` rules for them in `css/style.css`. Body copy is Barlow Condensed.
